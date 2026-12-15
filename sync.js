// ===== 手机 → 桌宠实时同步（只读旁路，不改聊天数据）=====
// 手机继续用网站聊天；他在手机上发文字消息时，通过 WebRTC 推给电脑上的小霏。
// 不写入聊天记录、不触发回复、不存任何服务器。
(function () {
  if (typeof Peer === 'undefined') return;

  const CODE_KEY = 'echo_pet_sync_code';
  let peer = null;
  let conn = null;
  let pollTimer = null;
  let retryTimer = null;
  let enabled = false;
  let lastMsgId = null;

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

  function checkNew() {
    if (!enabled) return;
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
      const text = previewOf(m);
      if (text) send({ type: 'message', text, time: m.time || Date.now() });
    });
  }

  function scheduleRetry(code) {
    if (!enabled) return;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => { if (enabled) connect(code); }, 4000);
  }

  function connect(code) {
    disconnect(false);
    code = String(code || '').trim();
    if (!code) { setStatus('未连接'); return; }
    try { localStorage.setItem(CODE_KEY, code); } catch (e) {}
    enabled = true;
    setStatus('连接中…', '#d6ad55');
    const id = petIdFromCode(code);
    try {
      peer = new Peer(null, { debug: 0 });
    } catch (e) {
      enabled = false;
      setStatus('连接失败', '#d56b78');
      return;
    }
    peer.on('open', () => {
      if (!enabled) return;
      try {
        conn = peer.connect(id, { reliable: true });
        conn.on('open', () => {
          setStatus('已连接', '#6fbf73');
          lastMsgId = lastId();
          send({ type: 'history', items: snapshot() });
        });
        conn.on('close', () => {
          if (!enabled) return;
          setStatus('连接断开，重连中…', '#d6ad55');
          scheduleRetry(code);
        });
        conn.on('error', () => {});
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
})();
