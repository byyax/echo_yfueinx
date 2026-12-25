// ===== 手机 → 桌宠实时同步（只读旁路，不改聊天数据）=====
// 手机继续用网站聊天；他在手机上发文字消息时，通过 WebRTC 推给电脑上的小霏。
// 不写入聊天记录、不触发回复、不存任何服务器。
(function () {
  if (typeof Peer === 'undefined') return;

  const CODE_KEY = 'echo_pet_sync_code';
  // 和桌宠端保持同一组 STUN；默认只有 Google 的，国内网络经常建连失败
  const PEER_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.qq.com:3478' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  };
  let peer = null;
  let conn = null;
  let pollTimer = null;
  let retryTimer = null;
  let heartbeatTimer = null;
  let lastPongAt = 0;
  let enabled = false;
  let lastMsgId = null;
  let lastMoodData = null;
  window.petSyncMood = function (data) {
    if (!data || typeof data !== 'object') return;
    const payload = {
      type: 'mood',
      visible: !!data.visible,
      tier: String(data.tier || ''),
      tone: String(data.tone || ''),
      parts: Array.isArray(data.parts) ? data.parts.slice(0, 3).map(x => String(x || '')).filter(Boolean) : []
    };
    lastMoodData = payload;
    sendFeature('mood', payload);
  };

  // 同步协议兼容：只发能力声明（hello），不做版本拦截。
  // 旧版小霏不发 hello 时，仍照常发送所有旧消息；以后新增功能用 sendFeature()，
  // 只有对方也声明支持时才发送，老版本自己继续用原来的功能，不会因为一边没更新而失效。
  const SYNC_PROTOCOL_VERSION = 2;
  const SYNC_LEGACY_FEATURES = ['message', 'card', 'image', 'image-chunk', 'theme', 'music', 'call', 'history', 'interact-done'];
  const SYNC_WEBSITE_FEATURES = SYNC_LEGACY_FEATURES.concat(['ping', 'typing', 'mood']);
  let remoteCaps = { pv: 1, features: SYNC_LEGACY_FEATURES.slice(), role: 'pet-legacy' };
  function remoteSupports(feature) {
    if (!remoteCaps || !Array.isArray(remoteCaps.features)) return SYNC_LEGACY_FEATURES.indexOf(feature) >= 0;
    return remoteCaps.features.indexOf(feature) >= 0 || SYNC_LEGACY_FEATURES.indexOf(feature) >= 0;
  }
  function sendFeature(feature, obj) {
    if (remoteSupports(feature)) send(obj);
  }
  function handlePeerData(data) {
    if (!data || typeof data !== 'object') return;
    try {
      if (data.type === 'pong') {
        lastPongAt = Date.now();
        return;
      }
      if (data.type === 'hello') {
        remoteCaps = {
          pv: Number(data.pv) || 1,
          role: typeof data.role === 'string' ? data.role : 'pet',
          features: Array.isArray(data.features) ? data.features.filter(x => typeof x === 'string') : SYNC_LEGACY_FEATURES.slice(),
          appVersion: typeof data.appVersion === 'string' ? data.appVersion : ''
        };
        if (remoteSupports('mood')) {
          if (typeof window.syncMoodToPetNow === 'function') window.syncMoodToPetNow();
          else if (lastMoodData) { try { send(Object.assign({}, lastMoodData)); } catch (e) {} }
        }
      }
    } catch (e) {}
  }
  window.petSyncSupports = remoteSupports;
  window.petSyncCaps = () => ({ protocol: SYNC_PROTOCOL_VERSION, features: SYNC_WEBSITE_FEATURES.slice(), remote: remoteCaps });

  function petIdFromCode(code) {
    let h = 5381;
    for (let i = 0; i < code.length; i++) h = (((h << 5) + h) + code.charCodeAt(i)) >>> 0;
    return 'echo-pet-' + h.toString(16).padStart(8, '0');
  }

  function setStatus(text, color) {
    const el = document.getElementById('petSyncStatus');
    if (!el) return;
    el.textContent = text;
    el.style.color = color || '#9aa3ad';
  }

  function lastId() {
    if (typeof chatHistory === 'undefined' || !Array.isArray(chatHistory) || !chatHistory.length) return null;
    return chatHistory[chatHistory.length - 1].id || null;
  }

  // 把各种消息折成一句短提示；文字直接显示原文。
  function previewOf(m) {
    if (!m) return '';
    const c = m.content || {};
    const type = m.type;
    if (type === 'text') return typeof c.val === 'string' ? c.val : '';
    if (type === 'image') return '[图片]';
    if (type === 'audio') return '[语音]';
    if (type === 'redpacket') return '[红包] ' + (c.note || '');
    if (type === 'transfer') return '[转账] ¥' + (c.amount || '0.00') + (c.note ? ' ' + c.note : '');
    if (type === 'gift') return '[礼物] ' + (c.name || c.val || '');
    if (type === 'interact') return '[互动] ' + (c.name || '');
    if (type === 'musicshare') return '[歌曲] ' + (c.name || '');
    if (type === 'musicinvite') return '[一起听歌] ' + (c.name || '');
    if (type === 'location') return '[位置] ' + (c.val || '');
    if (type === 'choice') return '[选择] ' + (c.title || '');
    if (type === 'gameinvite') return '[小游戏] ' + (c.name || c.title || '');
    if (type === 'call') return '[通话] ' + (c.val || '');
    return '';
  }

  // 特殊卡片的结构化信息，桌宠那边按这个画卡片。
  function cardInfoOf(m) {
    if (!m) return null;
    const c = m.content || {};
    const t = m.type;
    if (t === 'text' && c.quote) {
      const q = c.quote || {};
      const sender = q.sender || q.name || '';
      let qtext = q.text || q.val || '';
      if (q.kind === 'mood') qtext = qtext || '心情记录';
      if (String(qtext).length > 26) qtext = String(qtext).slice(0, 26) + '…';
      const icon = q.kind === 'mood' ? '💭' : (q.anniversaryId ? '💞' : (q.kind === 'schedule' ? '🗓️' : '💬'));
      return { tone: 'quote', icon, title: c.val || qtext || '引用回复', sub: '引用 ' + (sender ? sender + '：' : '') + qtext };
    }
    if (t === 'location') return { tone: 'loc', icon: '📍', title: c.val || '位置', sub: '位置信息' };
    if (t === 'redpacket') return { tone: c.isOpened ? 'grey' : 'red', icon: '🧧', title: c.isOpened ? '¥' + (c.amount || '0.00') : '恭喜发财', sub: '红包' + (c.note ? ' · ' + c.note : '') };
    if (t === 'transfer') return { tone: c.isOpened ? 'grey' : 'trans', icon: c.isOpened ? '✅' : '💰', title: '¥' + (c.amount || '0.00'), sub: (c.isOpened ? '已收款' : '转账') + (c.note ? ' · ' + c.note : '') };
    if (t === 'interact') return { tone: c.isOpened ? 'grey' : 'interact', icon: c.icon || '💞', title: c.name || '互动', sub: c.isRejected ? '已拒绝' : (c.isOpened ? '已接受' : '互动请求') };
    if (t === 'gift') {
      const gName = c.name || c.val || '神秘礼物';
      return { tone: c.isOpened ? 'grey' : 'gift', icon: c.isOpened ? (c.icon || '🎁') : '🎁', title: c.isOpened ? gName : '礼物', sub: '礼物' };
    }
    if (t === 'musicshare') return { tone: 'music', icon: '🎵', title: c.name || '一首歌', sub: c.artist || '分享歌曲' };
    if (t === 'musicinvite') return { tone: 'music', icon: '🎧', title: '一起听歌', sub: c.name ? '想和你听《' + c.name + '》' : '想和你一起听' };
    if (t === 'choice') {
      const opts = (Array.isArray(c.options) ? c.options : []).map(o => typeof o === 'string' ? o : (o && (o.label || o.text || o.val || ''))).filter(Boolean);
      return { tone: 'choice', icon: c.special ? '💐' : (c.scheduleInvite ? '🗓️' : '☑️'), title: c.title || '帮我选一下', sub: c.scheduleInvite ? '共同行程邀请' : opts.slice(0, 3).join(' / ') };
    }
    if (t === 'gameinvite') return { tone: 'game', icon: '🎮', title: c.name || c.title || '小游戏', sub: '游戏邀请' };
    return null;
  }

  async function resolveImage(v) {
    if (typeof v !== 'string' || !v) return '';
    if (v.indexOf('data:') === 0) return v;
    try {
      const abs = (v.indexOf('blob:') === 0 || v.indexOf('http') === 0) ? v : new URL(v, location.href).href;
      const res = await fetch(abs);
      const blob = await res.blob();
      return await new Promise(resolve => {
        const fr = new FileReader();
        fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : '');
        fr.onerror = () => resolve('');
        fr.readAsDataURL(blob);
      });
    } catch (e) {
      try { return new URL(v, location.href).href; } catch (err) { return ''; }
    }
  }

  // 每条控制在 12KB 以内，并留一点间隔，避免大图把数据通道塞爆。
  const IMG_CHUNK = 12000;
  let imgSeq = 0;
  function sendImage(data) {
    if (typeof data !== 'string' || !data) return;
    if (data.length <= IMG_CHUNK) { send({ type: 'image', data }); return; }
    const id = 'i' + Date.now() + '_' + (++imgSeq);
    const total = Math.ceil(data.length / IMG_CHUNK);
    let i = 0;
    const step = () => {
      if (i >= total || !conn || !conn.open) return;
      conn.send({ type: 'image-chunk', id, seq: i, total, data: data.slice(i * IMG_CHUNK, (i + 1) * IMG_CHUNK) });
      i++;
      setTimeout(step, 15);
    };
    step();
  }

  function snapshot() {
    const items = [];
    if (typeof chatHistory !== 'undefined' && Array.isArray(chatHistory)) {
      for (let i = chatHistory.length - 1; i >= 0 && items.length < 6; i--) {
        const m = chatHistory[i];
        if (!m || m.role !== 'other') continue;
        const text = previewOf(m);
        if (text) items.unshift({ text, time: m.time || 0 });
      }
    }
    return items;
  }

  function send(obj) {
    if (conn && conn.open) {
      try { conn.send(obj); } catch (e) {}
    }
  }

  let lastThemeKey = '';
  function currentTheme() {
    try {
      const cs = getComputedStyle(document.documentElement);
      const primary = cs.getPropertyValue('--primary').trim();
      if (!primary) return null;
      return { primary, dark: document.documentElement.getAttribute('data-theme') === 'dark' };
    } catch (e) { return null; }
  }
  function sendThemeIfChanged() {
    const th = currentTheme();
    if (!th) return;
    const key = th.primary + '|' + (th.dark ? 'd' : 'l');
    if (key === lastThemeKey) return;
    lastThemeKey = key;
    send({ type: 'theme', primary: th.primary, dark: th.dark });
  }

  function checkNew() {
    if (!enabled) return;
    sendThemeIfChanged();
    sendMusicIfChanged();
    if (typeof chatHistory === 'undefined' || !Array.isArray(chatHistory) || !chatHistory.length) return;
    const newest = chatHistory[chatHistory.length - 1];
    const newestId = newest && (newest.id || null);
    if (lastMsgId === null) { lastMsgId = newestId; return; }
    if (newestId === lastMsgId) return;
    let start = 0;
    for (let i = chatHistory.length - 1; i >= 0; i--) {
      if ((chatHistory[i].id || null) === lastMsgId) { start = i + 1; break; }
    }
    const fresh = chatHistory.slice(start);
    lastMsgId = newestId;
    fresh.forEach(m => {
      if (!m || m.role !== 'other') return;
      if (m.interactDone) {
        send({ type: 'interact-done', name: m.interactDone.name || '', kind: m.interactDone.kind || 'accept', text: previewOf(m), dir: m.interactDone.dir || '' });
      }
      if (m.type === 'image') {
        const v = m.content && typeof m.content.val === 'string' ? m.content.val : '';
        if (v) { resolveImage(v).then(url => { if (url) sendImage(url); }); return; }
      }
      const noLip = !!m.interactDone;
      const card = cardInfoOf(m);
      if (card) {
        send({ type: 'card', card, text: previewOf(m), noLip });
        return;
      }
      const text = previewOf(m);
      if (text) send({ type: 'message', text, time: m.time || Date.now(), noLip });
    });
  }

  // 音乐状态：手机播放器播放/暂停/切歌/进度推给小霏，用来飘音符和“正在听”卡片。
  let lastMusicKey = '';
  let lastMusicSentAt = 0;
  function sendMusicIfChanged() {
    let playing = false, title = '', artist = '', progress = 0, duration = 0, lyric = '', lyricSub = '';
    let lyricStart = 0, lyricEnd = 0;
    try {
      if (typeof musicPlaying !== 'undefined' && typeof currentSong === 'function') {
        const song = currentSong();
        if (song) {
          playing = !!musicPlaying;
          title = String(song.title == null ? '' : song.title);
          artist = String(song.artist == null ? '' : song.artist);
          if (typeof musicAudio !== 'undefined' && musicAudio) {
            progress = Number(musicAudio.currentTime) || 0;
            duration = Number(musicAudio.duration) || 0;
            if (!isFinite(progress) || progress < 0) progress = 0;
            if (!isFinite(duration) || duration < 0) duration = 0;
          }
          if (playing && typeof lyricIdx !== 'undefined' && typeof lyricLines !== 'undefined' && lyricIdx >= 0 && lyricLines[lyricIdx]) {
            const cur = lyricLines[lyricIdx];
            const next = lyricLines[lyricIdx + 1];
            const orig = String(cur.text || ''), trans = String(cur.tr || '');
            // 外文歌（原文是韩文/英文/日文等，不是中文）把原文发给小霏按元音唱，译文只作副行
            const origForeign = !!orig && (/[぀-ヿ가-힯]/.test(orig) || (!/[一-鿿]/.test(orig) && /[A-Za-zÀ-ɏЀ-ӿ]/.test(orig)));
            lyric = origForeign ? orig : (trans || orig);
            lyricSub = origForeign ? trans : (trans ? orig : '');
            lyricStart = Number(cur.t) || 0;
            lyricEnd = next ? (Number(next.t) || (lyricStart + 4.5)) : (lyricStart + 4.5);
          }
        }
      }
    } catch (e) {}
    const key = (playing ? '1' : '0') + '|' + title + '|' + artist;
    const now = Date.now();
    const changed = key !== lastMusicKey;
    if (!changed) {
      if (!playing) return;
      if (now - lastMusicSentAt < 1000) return; // 播放中每秒更新一次进度
    }
    lastMusicKey = key;
    lastMusicSentAt = now;
    send({ type: 'music', playing, title, artist, progress: Math.round(progress * 10) / 10, duration: Math.round(duration * 10) / 10, lyric, lyricSub, lyricStart: Math.round(lyricStart * 100) / 100, lyricEnd: Math.round(lyricEnd * 100) / 100 });
  }

  function scheduleRetry(code) {
    if (!enabled) return;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => { if (enabled) connect(code); }, 700);
  }
  let lastReconnectKick = 0;
  function reconnectNow() {
    if (!enabled) return;
    if (conn && conn.open && remoteSupports('ping') && Date.now() - lastPongAt > 5000) {
      try { conn.close(); } catch (e) {}
      conn = null;
    } else if (conn && conn.open) {
      return;
    }
    const now = Date.now();
    if (now - lastReconnectKick < 600) return;
    lastReconnectKick = now;
    let code = '';
    try { code = (input && input.value ? input.value.trim() : '') || localStorage.getItem(CODE_KEY) || ''; } catch (e) {}
    code = String(code || '').trim();
    if (!code) return;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    connect(code);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reconnectNow(); });
  window.addEventListener('focus', reconnectNow);
  window.addEventListener('online', reconnectNow);
  window.addEventListener('pageshow', reconnectNow);

  function connect(code) {
    disconnect(false);
    code = String(code || '').trim();
    if (!code) { setStatus('未连接'); return; }
    try { localStorage.setItem(CODE_KEY, code); } catch (e) {}
    enabled = true;
    setStatus('连接中…', '#d6ad55');
    const id = petIdFromCode(code);
    try {
      peer = new Peer(null, { debug: 0, config: PEER_CONFIG });
    } catch (e) {
      enabled = false;
      setStatus('连接失败', '#d56b78');
      return;
    }
    peer.on('open', () => {
      if (!enabled) return;
      try {
        const c = peer.connect(id, { reliable: true });
        conn = c;
        let opened = false;
        let watchdog = setTimeout(() => {
          if (!enabled || opened || conn !== c) return;
          setStatus('连接超时，重试中…', '#d6ad55');
          try { c.close(); } catch (e) {}
          scheduleRetry(code);
        }, 4500);
        c.on('open', () => {
          opened = true;
          clearTimeout(watchdog);
          setStatus('已连接', '#6fbf73');
          lastMsgId = lastId();
          lastMusicKey = '';
          lastTypingSent = null;
          lastPongAt = Date.now();
          if (heartbeatTimer) clearInterval(heartbeatTimer);
          heartbeatTimer = setInterval(() => {
            if (!enabled || conn !== c || !c.open) return;
            if (!remoteSupports('ping')) return;
            if (Date.now() - lastPongAt > 6500) {
              setStatus('连接超时，重连中…', '#d6ad55');
              try { c.close(); } catch (e) {}
              if (conn === c) conn = null;
              scheduleRetry(code);
              return;
            }
            send({ type: 'ping', t: Date.now() });
          }, 2000);
          // 先握手声明能力；旧版小霏会直接忽略 hello，不影响后续旧消息
          try {
            const appVersion = (typeof APP_VERSION_LABEL !== 'undefined') ? APP_VERSION_LABEL : '';
            c.send({ type: 'hello', role: 'website', pv: SYNC_PROTOCOL_VERSION, features: SYNC_WEBSITE_FEATURES, appVersion });
          } catch (e) {}
          send({ type: 'history', items: snapshot() });
          sendMusicIfChanged();
        });
        if (typeof c.on === 'function') c.on('data', handlePeerData);
        c.on('close', () => {
          clearTimeout(watchdog);
          if (conn === c) conn = null;
          if (!enabled) return;
          setStatus('连接断开，重连中…', '#d6ad55');
          scheduleRetry(code);
        });
        c.on('error', () => {});
        if (typeof c.on === 'function') {
          c.on('iceStateChanged', st => {
            if (st === 'failed' && !opened) {
              clearTimeout(watchdog);
              if (!enabled) return;
              setStatus('连接失败，重试中…', '#d6ad55');
              try { c.close(); } catch (e) {}
              scheduleRetry(code);
            }
          });
        }
      } catch (e) {
        scheduleRetry(code);
      }
    });
    peer.on('error', err => {
      if (!enabled) return;
      if (err && err.type === 'peer-unavailable') setStatus('等待小霏启动…', '#d6ad55');
      else setStatus('连接中…', '#d6ad55');
      scheduleRetry(code);
    });
    peer.on('disconnected', () => {
      if (enabled && peer && !peer.destroyed) {
        try { peer.reconnect(); } catch (e) {}
      }
    });
    if (!pollTimer) pollTimer = setInterval(checkNew, 1000);
  }

  function disconnect(clearSaved) {
    enabled = false;
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (conn) { try { conn.close(); } catch (e) {} conn = null; }
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    if (clearSaved) { try { localStorage.removeItem(CODE_KEY); } catch (e) {} }
    setStatus('未连接');
  }

  const input = document.getElementById('petSyncCode');
  const connectBtn = document.getElementById('petSyncConnect');
  const disconnectBtn = document.getElementById('petSyncDisconnect');
  if (connectBtn) {
    connectBtn.onclick = () => {
      const code = input ? input.value.trim() : '';
      if (!code) return setStatus('请先填配对码', '#d56b78');
      connect(code);
    };
  }
  if (disconnectBtn) {
    disconnectBtn.onclick = () => {
      if (input) input.value = '';
      disconnect(true);
    };
  }

  let saved = '';
  try { saved = localStorage.getItem(CODE_KEY) || ''; } catch (e) {}
  if (saved) {
    if (input) input.value = saved;
    connect(saved);
  }

  window.petSyncDisconnect = () => disconnect(true);
  // 他在手机上“正在输入 / 思考中”时通知小霏，让小霏从睡觉/打瞌睡里醒来
  let lastTypingSent = null;
  window.petSyncTyping = function(on) {
    on = !!on;
    if (lastTypingSent === on) return;
    lastTypingSent = on;
    if (remoteSupports('typing')) send({ type: 'typing', on });
  };
  // 手机来电时给桌宠一个提醒（incoming / accepted / ended）
  window.petSyncCallEvent = function(state) {
    send({ type: 'call', state: state || 'incoming', name: (typeof chatSettings !== 'undefined' && chatSettings.otherName) || '陆昀霏' });
  };
  // 日历日程 / 纪念日弹窗提醒同步给小霏
  window.petSyncReminder = function(card, text) {
    if (!card) return;
    send({ type: 'card', card, text: text || ('[' + (card.title || '提醒') + ']') });
  };
})();
