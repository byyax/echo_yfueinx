const chatEl = document.getElementById('chat');
const CHAT_BOTTOM_GAP = 80;

function chatScrollNearBottom() {
  if (!chatEl) return true;
  return chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < CHAT_BOTTOM_GAP;
}

function setChatJumpVisible(show) {
  const btn = document.getElementById('chatJumpBottom');
  if (btn) btn.classList.toggle('show', !!show);
}

if (chatEl) {
  chatEl.addEventListener('scroll', () => {
    setChatJumpVisible(!chatScrollNearBottom());
  });
}
const chatJumpBtn = document.getElementById('chatJumpBottom');
if (chatJumpBtn) {
  chatJumpBtn.onclick = () => {
    setChatJumpVisible(false);
    if (chatEl) chatEl.scrollTo({ top: chatEl.scrollHeight, behavior: 'smooth' });
  };
}
const CHAT_DRAFT_KEY = 'echo_chat_draft';
const msgInput = document.getElementById('msgInput');
try {
  const draft = localStorage.getItem(CHAT_DRAFT_KEY);
  if (draft && msgInput && !msgInput.value) msgInput.value = draft;
} catch (e) {}
const chatExpandBtn = document.getElementById('chatExpandBtn');
const chatLongEditor = document.getElementById('chatLongEditor');
const chatLongText = document.getElementById('chatLongText');

function chatInputGrow() {
  if (!msgInput) return;
  msgInput.style.height = 'auto';
  const max = 178;
  const next = Math.min(Math.max(40, msgInput.scrollHeight), max);
  msgInput.style.height = next + 'px';
  msgInput.style.overflowY = msgInput.scrollHeight > max ? 'auto' : 'hidden';
  const lines = Math.ceil(Math.max(0, msgInput.scrollHeight - 18) / 20);
  const showExpand = !!msgInput.value.trim() && lines >= 3;
  if (chatExpandBtn) chatExpandBtn.classList.toggle('show', showExpand);
}

let chatLongOpening = false;
let chatLongSyncTimer = null;

function chatLongSyncToMain() {
  if (!chatLongText || !msgInput) return;
  msgInput.value = chatLongText.value;
  chatInputGrow();
  saveChatDraft();
}
function chatLongOpen() {
  if (!chatLongEditor || !chatLongText || !msgInput) return;
  if (chatLongOpening || chatLongEditor.classList.contains('show')) return;
  chatLongOpening = true;
  chatLongText.value = msgInput.value;
  chatLongEditor.classList.add('show');
  chatLongEditor.setAttribute('aria-hidden', 'false');
  setTimeout(() => {
    chatLongOpening = false;
    if (!chatLongEditor.classList.contains('show')) return;
    try {
      chatLongText.focus({ preventScroll: true });
      const len = chatLongText.value.length;
      chatLongText.setSelectionRange(len, len);
    } catch (e) {}
  }, 80);
}

function chatLongClose(sync) {
  if (!chatLongEditor) return;
  if (sync !== false && chatLongText && msgInput) {
    msgInput.value = chatLongText.value;
    saveChatDraft();
    chatInputGrow();
  }
  chatLongEditor.classList.remove('show');
  chatLongEditor.setAttribute('aria-hidden', 'true');
  chatLongOpening = false;
  if (chatLongSyncTimer) { clearTimeout(chatLongSyncTimer); chatLongSyncTimer = null; }
}

function saveChatDraft() {
  if (!msgInput) return;
  try {
    const value = msgInput.value;
    if (value.trim()) localStorage.setItem(CHAT_DRAFT_KEY, value);
    else localStorage.removeItem(CHAT_DRAFT_KEY);
  } catch (e) {}
}

let chatDraftTimer = null;
if (msgInput) {
  msgInput.addEventListener('input', () => {
    if (chatDraftTimer) clearTimeout(chatDraftTimer);
    chatDraftTimer = setTimeout(saveChatDraft, 250);
  });
}
window.addEventListener('beforeunload', saveChatDraft);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveChatDraft(); });
let currentQuote = null;
let isTyping = false; // 正在输入状态
let typingLabelTimer = null;
let offlineAutoReplyTimer = null;
let offlineReturnTimer = null;
let offlineReturnDue = 0;

function refreshAvatarDOM() {
  document.querySelectorAll('.avatar.other').forEach(av => {
    if (chatSettings.otherAvatar) {
      av.classList.remove('heart-avatar');
      av.innerHTML = `<img src="${chatSettings.otherAvatar}">`;
    } else {
      av.classList.add('heart-avatar');
      av.innerHTML = `<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">`;
    }
  });
  document.querySelectorAll('.avatar.me').forEach(av => {
    if (chatSettings.myAvatar) av.innerHTML = `<img src="${chatSettings.myAvatar}">`;
    else av.textContent = chatSettings.myName.charAt(0);
  });
}

// 个性签名：短签名跟着字数自然变宽；偏长先缩小字号；仍然放不下才缓慢左右滚动。
function setSignatureText(text) {
  const el = document.getElementById('signatureBar');
  if (!el || el.classList.contains('lyric-bubble')) return;
  const value = String(text == null ? '' : text).trim() || '这个人很懒，什么都没留下';
  el.classList.remove('sig-long', 'sig-xlong', 'sig-scroll');
  el.style.removeProperty('--sig-shift');
  el.style.removeProperty('--sig-marquee-dur');
  el.title = value;
  el.textContent = '';
  const span = document.createElement('span');
  span.className = 'signature-text';
  span.textContent = value;
  el.appendChild(span);

  const overflows = () => span.scrollWidth > span.clientWidth + 1;
  if (overflows()) el.classList.add('sig-long');
  if (overflows()) el.classList.add('sig-xlong');
  if (overflows()) {
    el.classList.add('sig-scroll');
    const shift = Math.max(8, span.scrollWidth - span.clientWidth + 4);
    el.style.setProperty('--sig-shift', `-${shift}px`);
    el.style.setProperty('--sig-marquee-dur', `${Math.min(14, Math.max(7, 4 + shift / 26))}s`);
  }
}

let _sigMeasureTimer = null;
function remeasureSignatureSoon() {
  if (_sigMeasureTimer) clearTimeout(_sigMeasureTimer);
  _sigMeasureTimer = setTimeout(() => {
    _sigMeasureTimer = null;
    setSignatureText(chatSettings.signature);
  }, 120);
}
window.addEventListener('resize', remeasureSignatureSoon);
window.addEventListener('app-revealed', remeasureSignatureSoon);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(remeasureSignatureSoon).catch(() => {});
}

function applyChatSettings() {
  const titleEl = document.getElementById('chatTitle'); if(titleEl) titleEl.textContent = (typeof displayNameFor === 'function' ? displayNameFor('other') : chatSettings.otherName);
  // 壁纸挂在整页上：播放器/工具面板开合只推动气泡，背景不会跟着放大缩小
  const pageEl = document.getElementById('pageChat');
  if (pageEl) pageEl.style.backgroundImage = chatSettings.wallpaper ? `url(${chatSettings.wallpaper})` : 'none';
  if (chatEl) chatEl.style.backgroundImage = 'none';
  const sigEl = document.getElementById('signatureBar');
  if (sigEl && !sigEl.classList.contains('lyric-bubble')) setSignatureText(chatSettings.signature);
  refreshTimeLabels();
  refreshAvatarDOM();
}

function getTimeStr(time) {
  const d = new Date(time);
  let h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const s = d.getSeconds().toString().padStart(2, '0');
  const useSec = chatSettings.timeFormat === 'hms';
  if (chatSettings.hourFormat === '12') {
    const ap = h < 12 ? 'am' : 'pm';
    let h12 = h % 12; if (h12 === 0) h12 = 12;
    const hh = h12.toString().padStart(2, '0');
    return useSec ? `${hh}:${m}:${s}${ap}` : `${hh}:${m}${ap}`;
  }
  const hh = h.toString().padStart(2, '0');
  return useSec ? `${hh}:${m}:${s}` : `${hh}:${m}`;
}

// 改了时间格式后，把已经画出来的时间就地重刷，不用重新进页面
function refreshTimeLabels() {
  if (!chatEl) return;
  chatEl.querySelectorAll('.bubble').forEach(b => {
    const t = Number(b.dataset.msgTime || 0);
    if (!t) return;
    if (!b.parentElement) return;
    const label = b.parentElement.querySelector('.bubble-time');
    if (label) label.textContent = getTimeStr(t);
  });
}

// ===== 气泡菜单相关 =====
let bubbleMenuCtx = null;

function getQuoteDisplayText(content, type) {
  if (type === 'image') {
    const caption = content && content.caption ? ' ' + content.caption : '';
    return '[图片]' + caption;
  }
  if (type === 'redpacket') return '[红包] ' + (content.note || '');
  if (type === 'musicshare') return '[歌曲] ' + (content.name || '');
  if (type === 'musicinvite') return '[一起听歌] ' + (content.name || '');
  if (type === 'transfer') return '[转账] ¥' + (content.amount || '0.00') + (content.note ? ' ' + content.note : '');
  if (type === 'gift') return '[礼物] ' + (content.name || content.val || '');
  if (type === 'interact') return '[互动] ' + (content.name || '');
  if (type === 'location') return '[位置] ' + (content.val || '');
  if (type === 'audio') return '[语音]';
  if (type === 'call') return '[通话] ' + (content.val || '');
  return (content && content.val !== undefined && content.val !== null) ? String(content.val) : '';
}

// 礼物图标映射：优先用礼物自带的图标，否则按名字关键词猜，自定义礼物固定蝴蝶结
function getGiftIcon(content) {
  if (content && content.icon) return content.icon;
  const name = (content && (content.name || content.val)) || '';
  const map = [
    ['奶茶', '🧋'], ['蛋糕', '🍰'], ['玫瑰', '🌹'], ['花束', '💐'], ['巧克力', '🍫'],
    ['毛绒', '🧸'], ['玩具', '🧸'], ['蜡烛', '🕯️'], ['香薰', '🕯️'], ['糖', '🍬'],
    ['发圈', '🎀'], ['果茶', '🍵'], ['贴纸', '🏷️'], ['润唇', '💄'], ['香水', '🧴'],
    ['手链', '📿'], ['咖啡', '☕'], ['围巾', '🧣'], ['画册', '📚'], ['门票', '🎫'],
    ['耳机', '🎧'], ['腰痛', '🔥'], ['钢笔', '🖋️'], ['披肩', '🧥'], ['相机', '📷'],
    ['吊坠', '💎'], ['腕表', '⌚'], ['包包', '👜'], ['首饰', '💍'], ['民宿', '🏖️'],
    ['西餐', '🍝'], ['火锅', '🍲'], ['刺身', '🍣'], ['沐浴', '🧴'], ['眼罩', '😴'],
    ['保温杯', '🥤'], ['亲亲', '😘'], ['夜宵', '🍜']
  ];
  for (const [k, v] of map) { if (name.includes(k)) return v; }
  return (content && content.custom) ? '🎀' : '🎁';
}

// 歌词卡片：在标点符号后换行，保留原标点。
function formatLyricLines(text) {
  const src = String(text == null ? '' : text);
  const lines = [];
  let buf = '';
  const marks = '，。！？；：,.!?;/／';
  for (const ch of src) {
    if (ch === '\n' || ch === '\r') {
      if (buf.trim()) lines.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
    if (marks.includes(ch)) {
      if (buf.trim()) lines.push(buf.trim());
      buf = '';
    }
  }
  if (buf.trim()) lines.push(buf.trim());
  return lines;
}

// 气泡“复制”：文字消息复制原文，其他卡片复制可读的占位描述。
function getCopyText(content, type) {
  if (!content) return '';
  if (type === 'text' || type === 'pat') {
    return content.val === undefined || content.val === null ? '' : String(content.val);
  }
  return getQuoteDisplayText(content, type);
}

function legacyCopyToClipboard(value) {
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error('copy-failed'));
    } catch (e) { reject(e); }
  });
}

function copyTextToClipboard(text) {
  const value = String(text == null ? '' : text);
  if (!value) return Promise.reject(new Error('empty'));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(value).catch(() => legacyCopyToClipboard(value));
  }
  return legacyCopyToClipboard(value);
}

function showBubbleMenu(x, y, content, isMe, type, time, rowEl) {
  bubbleMenuCtx = { content, isMe, type, time, rowEl };
  const menu = document.getElementById('bubbleMenu');
  if (!menu) return;
  const lyricCard = type === 'musicshare' && content && content.noPlay;
  const songBtn = document.getElementById('bubbleCopySongBtn');
  const artistBtn = document.getElementById('bubbleCopyArtistBtn');
  const lyricBtn = document.getElementById('bubbleCopyLyricBtn');
  if (songBtn) songBtn.style.display = lyricCard && content.name ? 'flex' : 'none';
  if (artistBtn) artistBtn.style.display = lyricCard && content.artist ? 'flex' : 'none';
  if (lyricBtn) lyricBtn.style.display = lyricCard && content.lyric ? 'flex' : 'none';
  const favBtn = document.getElementById('bubbleFavoriteBtn');
  if (favBtn) {
    const exists = typeof findFavorite === 'function' && findFavorite(isMe ? 'me' : 'other', time, type);
    favBtn.textContent = exists ? '⭐ 已收藏' : '⭐ 收藏';
  }
  menu.classList.add('show');
  const rect = menu.getBoundingClientRect();
  const menuW = rect.width || 140;
  const menuH = rect.height || 92;
  let left = x, top = y;
  if (left + menuW > window.innerWidth - 10) left = window.innerWidth - menuW - 10;
  if (top + menuH > window.innerHeight - 10) top = window.innerHeight - menuH - 10;
  if (left < 10) left = 10;
  if (top < 10) top = 10;
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
}

function hideBubbleMenu() {
  const menu = document.getElementById('bubbleMenu');
  if (menu) menu.classList.remove('show');
  bubbleMenuCtx = null;
}

// ===== 聊天记录多选 =====
let chatMultiActive = false;
const chatMultiSelected = new Map();

function chatMultiContextFromBubble(bubble) {
  if (!bubble) return null;
  const time = Number(bubble.dataset.msgTime || 0);
  const row = bubble.closest('.row');
  const isMe = !!(row && row.classList.contains('me'));
  const type = bubble.dataset.msgType || 'text';
  const msg = chatHistory.find(m => m && m.time === time && m.role === (isMe ? 'me' : 'other') && m.type === type);
  if (!msg) return null;
  return { content: msg.content, isMe, type, time, rowEl: row };
}

function chatMultiContextFromRow(row) {
  if (!row) return null;
  const bubble = row.querySelector('.bubble');
  return bubble ? chatMultiContextFromBubble(bubble) : null;
}

function chatMultiKey(ctx) {
  return `${ctx.time}|${ctx.isMe ? 'me' : 'other'}|${ctx.type}`;
}

function chatMultiUpdateBar() {
  const bar = document.getElementById('chatMultiBar');
  const count = document.getElementById('chatMultiCount');
  if (count) count.textContent = chatMultiSelected.size ? `已选 ${chatMultiSelected.size} 条` : '点击消息多选';
  if (bar) bar.classList.toggle('show', chatMultiActive);
  const page = document.getElementById('pageChat');
  if (page) page.classList.toggle('multi-select', chatMultiActive);
}

function chatMultiClearHighlight() {
  document.querySelectorAll('.row.multi-selected').forEach(el => el.classList.remove('multi-selected'));
}

function chatMultiTopVisibleRow() {
  if (!chatEl) return null;
  const box = chatEl.getBoundingClientRect();
  const rows = chatEl.querySelectorAll('.row');
  for (const row of rows) {
    const rect = row.getBoundingClientRect();
    if (rect.bottom > box.top + 1 && rect.top < box.bottom) return { row, top: rect.top };
  }
  return null;
}

function chatMultiStart(ctx) {
  if (!ctx) return;
  if (typeof hideBubbleMenu === 'function') hideBubbleMenu();
  // 进入多选会改变行高。只记住 scrollTop 不够：上面每一行变高一点，累计起来就会跳回旧消息。
  // 改成记住屏幕上第一条可见消息的位置，布局变化后再把它放回原处。
  const keepScroll = chatEl ? chatEl.scrollTop : 0;
  const anchor = chatMultiTopVisibleRow();
  chatMultiActive = true;
  chatMultiSelected.clear();
  chatMultiClearHighlight();
  const page = document.getElementById('pageChat');
  if (page) page.classList.add('multi-select');
  if (ctx.rowEl) {
    const next = chatMultiContextFromRow(ctx.rowEl) || ctx;
    chatMultiSelected.set(chatMultiKey(next), next);
    ctx.rowEl.classList.add('multi-selected');
  }
  chatMultiUpdateBar();
  if (chatEl) {
    const restore = () => {
      if (anchor && anchor.row && anchor.row.isConnected) {
        const delta = anchor.row.getBoundingClientRect().top - anchor.top;
        if (Math.abs(delta) > 0.5) chatEl.scrollTop += delta;
      } else {
        chatEl.scrollTop = keepScroll;
      }
    };
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(restore);
    });
  }
}

function chatMultiToggleRow(row) {
  if (!chatMultiActive || !row) return;
  const ctx = chatMultiContextFromRow(row);
  if (!ctx) return;
  const key = chatMultiKey(ctx);
  if (chatMultiSelected.has(key)) {
    chatMultiSelected.delete(key);
    row.classList.remove('multi-selected');
  } else {
    chatMultiSelected.set(key, ctx);
    row.classList.add('multi-selected');
  }
  chatMultiUpdateBar();
}

function chatMultiCancel() {
  chatMultiActive = false;
  chatMultiSelected.clear();
  chatMultiClearHighlight();
  const page = document.getElementById('pageChat');
  if (page) page.classList.remove('multi-select');
  chatMultiUpdateBar();
}

function chatMultiCopySelected() {
  const ctxs = Array.from(chatMultiSelected.values()).sort((a, b) => a.time - b.time);
  if (!ctxs.length) return;
  const text = ctxs.map(ctx => {
    const who = ctx.isMe ? (chatSettings.myName || '我') : (chatSettings.otherName || '他');
    return `${who} ${getTimeStr(ctx.time)}：${getCopyText(ctx.content, ctx.type) || ''}`;
  }).filter(Boolean).join('\n');
  copyTextToClipboard(text).then(() => showToast('已复制这段聊天记录')).catch(() => showToast('复制失败'));
}

function chatMultiEscape(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function chatMultiSnapshot(ctx) {
  const raw = ctx.content;
  const c = (typeof raw === 'string') ? { val: raw } : (raw || {});
  const role = ctx.isMe ? 'me' : 'other';
  const text = getCopyText(c, ctx.type) || '';
  const snap = {
    role,
    isMe: ctx.isMe,
    type: ctx.type,
    time: ctx.time,
    text
  };
  if (ctx.type === 'image' && c.val) {
    snap.image = /^data:/i.test(c.val) ? '' : c.val;
    snap.hasMediaData = /^data:/i.test(c.val);
  }
  if (c.quote) {
    const q = c.quote;
    snap.quoteText = String(q.text || q.val || q.name || '').trim();
    snap.quoteSender = q.sender || q.name || '';
  }
  return snap;
}

function chatMultiFavoriteSelected() {
  const ctxs = Array.from(chatMultiSelected.values()).sort((a, b) => a.time - b.time);
  if (!ctxs.length) return;
  const sig = ctxs.map(chatMultiKey).join(',');
  const exists = favorites.some(f => f.kind === 'chat' && f.sig === sig);
  if (exists) {
    showToast('这段聊天记录已经在收藏里了');
    return;
  }
  const messages = ctxs.map(chatMultiSnapshot);
  const first = new Date(ctxs[0].time);
  const pickedKeys = new Set(ctxs.map(chatMultiKey));
  // 这段记录整体收藏后，不再保留其中某一条的单独收藏，避免出现两份。
  favorites = favorites.filter(f => f.kind === 'chat' || !pickedKeys.has(`${f.role}|${f.time}|${f.type}`));
  favorites.unshift({
    id: 'fav_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    kind: 'chat',
    role: messages[0] ? messages[0].role : 'other',
    type: 'chat',
    time: ctxs[0].time,
    sourceTime: ctxs[0].time,
    createdAt: Date.now(),
    note: '',
    sig,
    text: `聊天记录 · ${messages.length} 条`,
    sub: `${first.getMonth() + 1}/${first.getDate()} ${getTimeStr(ctxs[0].time)}`,
    messages
  });
  saveFavorites();
  renderFavoritesPage();
  showToast(`已把这段聊天记录收进收藏（${messages.length} 条）`);
}

function chatMultiMemoryAvatarHtml(isMe) {
  const url = isMe ? chatSettings.myAvatar : chatSettings.otherAvatar;
  if (url) return `<span class="mem-chat-avatar"><img src="${chatMultiEscape(url)}" alt=""></span>`;
  if (!isMe) return `<span class="mem-chat-avatar"><img class="default-heart-avatar" src="icons/icon-heart-192.png" alt=""></span>`;
  const name = String(chatSettings.myName || '我');
  return `<span class="mem-chat-avatar is-letter">${chatMultiEscape(name.charAt(0))}</span>`;
}

function chatMultiMemorySpecialCard(ctx, c) {
  let icon = '', title = '', colorClass = '', subTitle = '', bottomText = '';
  const type = ctx.type;
  if (type === 'location') { icon = '📍'; title = c.val || '位置'; colorClass = 'loc'; subTitle = '位置信息'; bottomText = '位置信息'; }
  if (type === 'redpacket') {
    icon = '🧧'; title = c.isOpened ? `¥${c.amount || '0.00'}` : '恭喜发财';
    colorClass = c.isOpened ? 'grey' : 'red'; subTitle = '红包'; bottomText = c.isOpened ? '已领取' : '点击拆开';
  }
  if (type === 'transfer') {
    icon = c.isOpened ? '✅' : '💰'; title = `¥${c.amount || '0.00'}`;
    colorClass = c.isOpened ? 'grey' : 'trans'; subTitle = c.isOpened ? '已收款' : '转账';
    bottomText = c.isOpened ? '已收款' : '未收款';
  }
  if (type === 'interact') {
    icon = c.icon || '💞'; title = c.name || '互动';
    colorClass = c.isOpened ? 'grey' : 'interact';
    subTitle = c.isRejected ? '已拒绝' : (c.isOpened ? '已接受' : '互动请求');
    bottomText = c.isRejected ? '已拒绝' : (c.isOpened ? '已接受' : '互动');
  }
  if (type === 'gift') {
    let gName = c.name || c.val || '神秘礼物';
    if (!ctx.isMe && !c.isOpened) gName = '神秘礼物';
    icon = c.isOpened ? (typeof getGiftIcon === 'function' ? getGiftIcon(c) : '🎁') : '🎁';
    title = c.isOpened ? gName : '礼物'; colorClass = c.isOpened ? 'grey' : 'gift';
    subTitle = '礼物'; bottomText = c.isOpened ? '已拆开' : (ctx.isMe ? '等待对方查看' : '点击拆开');
  }
  if (type === 'musicshare') {
    icon = '🎵'; title = c.name || '一首歌'; colorClass = 'music'; subTitle = c.artist || '分享歌曲';
    bottomText = c.noPlay ? '分享歌曲' : (c.isOpened ? '已播放' : '点击播放');
  }
  if (type === 'musicinvite') {
    icon = '🎧'; title = '一起听歌'; colorClass = 'music';
    subTitle = c.name ? `想和你听《${c.name}》` : '想和你一起听';
    bottomText = c.isOpened ? '已接受' : '等待回应';
  }
  if (type === 'choice') {
    const opts = c.options || [];
    const pickN = Math.min(Math.max(1, c.pickCount || 1), opts.length || 1);
    icon = c.scheduleInvite ? '🗓️' : '☑️'; title = c.title || '帮我选一下'; colorClass = 'choice';
    subTitle = c.scheduleInvite ? '共同行程邀请' : `${opts.length}选${pickN}`;
    bottomText = Array.isArray(c.chosen) && c.chosen.length ? '已选择' : '待选择';
  }
  if (type === 'gameinvite') {
    icon = '🎲'; title = c.gameName || '小游戏'; colorClass = 'interact';
    subTitle = c.isRejected ? '下次再玩' : '想和你玩一局';
    bottomText = c.isOpened ? (c.isRejected ? '下次再玩' : '已接受') : '游戏邀请';
  }
  return `<div class="mem-chat-card"><div class="mem-chat-card-top">
      <span class="mem-chat-card-icon ${chatMultiEscape(colorClass)}">${chatMultiEscape(icon)}</span>
      <span class="mem-chat-card-info"><b>${chatMultiEscape(title)}</b><small>${chatMultiEscape(subTitle)}</small></span>
    </div><div class="mem-chat-card-foot">${chatMultiEscape(bottomText)}</div></div>`;
}

function chatMultiMemoryBody(ctx) {
  const raw = ctx.content;
  const c = (typeof raw === 'string') ? { val: raw } : (raw || {});
  let body = '';
  if (ctx.type === 'image') {
    const src = c.val || '';
    body = src
      ? `<img class="mem-chat-img" src="${chatMultiEscape(src)}" alt="">`
      : '<span class="mem-chat-missing">[图片]</span>';
    if (c.caption) body += `<div class="mem-chat-caption">${chatMultiEscape(c.caption)}</div>`;
  } else if (ctx.type === 'audio') {
    const dur = Math.max(1, Math.round(Number(c.dur) || 0));
    body = `<span class="mem-chat-voice">▶ ${'·'.repeat(5)} ${dur}″</span>`;
  } else if (ctx.type === 'call') {
    body = `<span class="mem-chat-call">📞 ${chatMultiEscape(c.val || '通话记录')}</span>`;
  } else if (['location', 'redpacket', 'transfer', 'gift', 'interact', 'musicshare', 'musicinvite', 'choice', 'gameinvite'].includes(ctx.type)) {
    body = chatMultiMemorySpecialCard(ctx, c);
  } else {
    body = chatMultiEscape(getCopyText(c, ctx.type) || '').replace(/\n/g, '<br>');
  }
  if (c.quote) {
    const q = c.quote;
    const qText = String(q.text || q.val || q.name || '').trim();
    if (qText) {
      body = `<span class="mem-chat-quote">${chatMultiEscape((q.sender ? q.sender + '：' : '') + qText)}</span>` + body;
    }
  }
  return body || '<span class="mem-chat-missing">[内容]</span>';
}

function chatMultiMemoryHtml(ctxs) {
  const lines = ctxs.map(ctx => {
    const c = (typeof ctx.content === 'string') ? { val: ctx.content } : (ctx.content || {});
    const read = ctx.isMe && c.read !== false ? ' · 已读' : '';
    return `<div class="mem-chat-line${ctx.isMe ? ' me' : ''}">
      ${chatMultiMemoryAvatarHtml(ctx.isMe)}
      <div class="mem-chat-main">
        <div class="mem-chat-bubble">${chatMultiMemoryBody(ctx)}</div>
        <div class="mem-chat-meta">${getTimeStr(ctx.time)}${read}</div>
      </div>
    </div>`;
  }).join('');
  return `<div class="mem-chat-log"><div class="mem-chat-title">聊天记录 <small>${ctxs.length} 条</small></div>${lines}</div>`;
}

function chatMultiToMemory() {
  const ctxs = Array.from(chatMultiSelected.values()).sort((a, b) => a.time - b.time);
  if (!ctxs.length) return;
  if (typeof memoryBookAdd !== 'function') { showToast('回忆录没有加载'); return; }
  const html = chatMultiMemoryHtml(ctxs);
  const page = {
    layout: 'text',
    paper: 'cream',
    paperStyle: 'plain',
    titleFont: 'default',
    bodyFont: 'default',
    fontVersion: 2,
    weather: '',
    rows: [{ cells: [{ type: 'text', html }] }],
    stickers: []
  };
  const first = new Date(ctxs[0].time);
  memoryBookAdd({
    kind: 'page',
    refId: 'chat_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    title: '聊天记录',
    date: calDateKey(first),
    emoji: '💬',
    page
  });
  showToast(`已把这段聊天记录收进回忆录（${ctxs.length} 条，${first.getMonth() + 1}/${first.getDate()}）`);
}

// 滚动定位到引用的消息：整行短促闪一下
function scrollToMessage(time, retried) {
  const targetTime = Number(time);
  let target = document.querySelector(`.bubble[data-msg-time="${targetTime}"]`);
  // 首屏只渲染最近 200 条，旧消息可能还没进 DOM。先扩到能包住它，再定位。
  if (!target && !retried && Array.isArray(chatHistory)) {
    const index = chatHistory.findIndex(m => m && m.time === targetTime);
    if (index >= 0 && index < chatRenderStart) {
      const needed = chatHistory.length - index + 20;
      renderChatHistoryWindow(Math.min(chatHistory.length, Math.max(CHAT_RENDER_INITIAL, needed)), { preserveScroll: false });
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToMessage(targetTime, true)));
      return;
    }
  }
  if (!target) return;
  const row = target.closest('.row') || target;
  if (chatEl) {
    const box = chatEl.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    const top = chatEl.scrollTop + rect.top - box.top - chatEl.clientHeight / 2 + rect.height / 2;
    if (typeof chatEl.scrollTo === 'function') chatEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    else chatEl.scrollTop = Math.max(0, top);
  } else {
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  row.classList.remove('flash-row');
  void row.offsetWidth;
  row.classList.add('flash-row');
  setTimeout(() => row.classList.remove('flash-row'), 700);
}

// ===== 自动接收我发出的红包/转账/礼物 =====
function autoReceiveMyCard(time) {
  // 离线时不要“自动已收”，等他上线后再处理。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
    if (typeof whenOtherOnline === 'function') whenOtherOnline(() => autoReceiveMyCard(time));
    return;
  }
  const msg = chatHistory.find(m => m.time === time && m.role === 'me');
  if (!msg || !msg.content || msg.content.isOpened) return;
  msg.content.isOpened = true;
  saveAllData();
  if (typeof moodAfterOpen === 'function') moodAfterOpen(msg.type, msg.content);
  else if (typeof refreshMood === 'function') refreshMood();

  const bubble = document.querySelector(`.bubble[data-msg-time="${time}"]`);
  if (!bubble) return;
  
  bubble.classList.add('opened');
  
  const bottom = bubble.querySelector('.card-bottom');
  const icon = bubble.querySelector('.card-icon');
  const title = bubble.querySelector('.card-info h4');
  const subtitle = bubble.querySelector('.card-info p');

  if (msg.type === 'transfer') {
    if (icon) { icon.textContent = '✅'; icon.className = 'card-icon grey'; }
    if (subtitle) subtitle.textContent = '已收款';
    if (bottom) bottom.textContent = '已收款';
  } else if (msg.type === 'redpacket') {
    if (icon) { icon.textContent = '🧧'; icon.className = 'card-icon grey'; }
    if (title) title.textContent = `¥${msg.content.amount || '0.00'}`;
    if (bottom) bottom.textContent = '已领取';
  } else if (msg.type === 'gift') {
    if (icon) { icon.textContent = getGiftIcon(msg.content); icon.className = 'card-icon grey'; }
    if (title) title.textContent = msg.content.name || '礼物';
    if (bottom) bottom.textContent = '已拆开';
  } else if (msg.type === 'interact') {
    if (icon) { icon.textContent = msg.content.icon || '💞'; icon.className = 'card-icon grey'; }
    if (subtitle) subtitle.textContent = '已接受';
    if (bottom) bottom.textContent = '已接受';
  }
}

// ===== 点击收取对方卡片 =====
function openOtherCard(time, type) {
  const msg = chatHistory.find(m => m.time === time && m.role === 'other');
  if (!msg || !msg.content || msg.content.isOpened) return;
  
  const modal = document.getElementById('giftOpenModal');
  const mIcon = document.getElementById('giftOpenIcon');
  const mTitle = document.getElementById('giftOpenTitle');
  const mName = document.getElementById('giftOpenName');
  const mAmount = document.getElementById('giftOpenAmount');
  const btn = document.getElementById('confirmOpenGiftBtn');
  const closeBtn = document.getElementById('closeGiftOpenBtn');
  
  mAmount.style.display = 'none';
  const isMoney = (type === 'redpacket' || type === 'transfer');
  mTitle.style.color = isMoney ? '#fa5151' : 'var(--primary-dark)';
  // 红包/转账保留红色；礼物、互动、一起听等按钮跟随主题色。
  btn.classList.toggle('danger', isMoney);
  btn.textContent = '拆开';
  closeBtn.style.display = 'block';
  closeBtn.textContent = '暂时不领';

  closeBtn.onclick = () => modal.classList.remove('show');
  
  if (type === 'redpacket') {
    mTitle.textContent = '🧧 恭喜发财';
    mIcon.textContent = '🧧';
    mName.textContent = msg.content.note || '给你发了一个红包';
    btn.onclick = () => {
      mIcon.textContent = '💰';
      mAmount.textContent = `¥${msg.content.amount || '0.00'}`;
      mAmount.style.display = 'block';
      btn.textContent = '开心收下';
      closeBtn.style.display = 'none';
      btn.onclick = () => finishOpenCard(time, type);
    };
  } else if (type === 'gift') {
    mTitle.textContent = '🎁 收到礼物';
    mIcon.textContent = '🎁';
    mName.textContent = '对方送了你一个神秘礼物';
    btn.onclick = () => {
      const giftName = msg.content.name || msg.content.val || '神秘礼物';
      const giftEmoji = getGiftIcon(msg.content);
      mIcon.textContent = giftEmoji;
      mName.textContent = giftName;
      btn.textContent = '开心收下';
      closeBtn.style.display = 'none';
      btn.onclick = () => finishOpenCard(time, type);
    };
  } else if (type === 'transfer') {
    finishOpenCard(time, type);
    return;
  } else if (type === 'interact') {
    mTitle.textContent = `${msg.content.icon || '💞'} ${msg.content.name || '互动请求'}`;
    mIcon.textContent = msg.content.icon || '💞';
    mName.textContent = `对方想要${msg.content.name || '互动'}`;
    btn.textContent = '接受';
    btn.onclick = () => finishOpenCard(time, type);
    closeBtn.textContent = '拒绝';
    closeBtn.onclick = () => {
      modal.classList.remove('show');
      rejectOtherInteraction(msg);
    };
  } else if (type === 'musicinvite') {
    mTitle.textContent = '🎧 一起听歌';
    mIcon.textContent = '🎧';
    mName.textContent = msg.content.name ? `想和你一起听《${msg.content.name}》` : '想和你一起听首歌';
    btn.textContent = '好呀';
    closeBtn.textContent = '下次吧';
    btn.onclick = () => {
      finishOpenCard(time, type);
      let title = msg.content.name;
      // 没指定歌名就是"一起听歌"，随手放一首
      if (!title && typeof pickRandomSong === 'function') {
        const s = pickRandomSong();
        title = s && s.title;
      }
      if (!title || typeof playSongByTitle !== 'function') return;
      // 已经在听同一首就不重播，只把播放器叫出来
      const same = typeof findSongIndexByTitle === 'function'
        && typeof musicIndex !== 'undefined'
        && findSongIndexByTitle(title) === musicIndex;
      if (same && typeof musicPlaying !== 'undefined' && musicPlaying) {
        openMusicBar();
        updateMusicBarUI();
        return;
      }
      playSongByTitle(title);
    };
  } else if (type === 'gameinvite') {
    mTitle.textContent = '🎲 小游戏邀请';
    mIcon.textContent = '🎲';
    const inviteName = (typeof gameMyNickname === 'function') ? gameMyNickname() : (chatSettings.myName || '你');
    mName.textContent = `${inviteName}，你有没有空陪我玩游戏？`;
    btn.textContent = '好呀';
    closeBtn.textContent = '下次吧';
    btn.onclick = () => {
      const game = msg.content.game || 'guess';
      finishOpenCard(time, type);
      if (typeof scheduleGameInviteReply === 'function') scheduleGameInviteReply('accept', game);
      if (typeof openGameModal === 'function') openGameModal(game);
    };
    closeBtn.onclick = () => {
      modal.classList.remove('show');
      rejectGameInvite(msg);
    };
  }
  
  modal.classList.add('show');
}

function finishOpenCard(time, type) {
  document.getElementById('giftOpenModal').classList.remove('show');
  const msg = chatHistory.find(m => m.time === time && m.role === 'other');
  if (msg) { msg.content.isOpened = true; saveAllData(); }
  if (typeof moodAfterOpen === 'function') moodAfterOpen(type, msg && msg.content);
  else if (typeof refreshMood === 'function') refreshMood();
  
  const bubble = document.querySelector(`.bubble[data-msg-time="${time}"]`);
  if (bubble) {
    bubble.classList.add('opened');
    const bottom = bubble.querySelector('.card-bottom');
    const icon = bubble.querySelector('.card-icon');
    const title = bubble.querySelector('.card-info h4');
    const subtitle = bubble.querySelector('.card-info p');
    
    if (type === 'transfer') {
      if (icon) { icon.textContent = '✅'; icon.className = 'card-icon grey'; }
      if (subtitle) subtitle.textContent = '已收款';
      if (bottom) bottom.textContent = '已收款';
    } else if (type === 'redpacket') {
      if (icon) { icon.textContent = '🧧'; icon.className = 'card-icon grey'; }
      if (title) title.textContent = `¥${msg.content.amount || '0.00'}`;
      if (bottom) bottom.textContent = '已领取';
    } else if (type === 'interact') {
      if (icon) { icon.textContent = msg.content.icon || '💞'; icon.className = 'card-icon grey'; }
      if (subtitle) subtitle.textContent = '已接受';
      if (bottom) bottom.textContent = '已接受';
    } else if (type === 'musicinvite') {
      if (icon) { icon.textContent = '🎧'; icon.className = 'card-icon grey'; }
      if (bottom) bottom.textContent = '已接受';
    } else if (type === 'gameinvite') {
      if (icon) { icon.textContent = '🎲'; icon.className = 'card-icon grey'; }
      if (subtitle) subtitle.textContent = '已接受';
      if (bottom) bottom.textContent = '已接受';
    } else if (type === 'gift') {
      const giftName = msg.content.name || '礼物';
      const giftEmoji = getGiftIcon(msg.content);
      if (icon) { icon.textContent = giftEmoji; icon.className = 'card-icon grey'; }
      if (title) title.textContent = giftName;
      if (bottom) bottom.textContent = '已拆开';
    }
  }
  if (type === 'interact') scheduleInteractionResultReply('accept', msg && msg.content);
  showToast(type === 'gameinvite' ? '开始玩吧' : '已收取');
}

function rejectOtherInteraction(msg) {
  if (!msg || !msg.content) return;
  msg.content.isOpened = true;
  msg.content.isRejected = true;
  saveAllData();
  if (typeof moodAfterInteractReject === 'function') moodAfterInteractReject(msg.content);
  else if (typeof refreshMood === 'function') refreshMood();
  const bubble = document.querySelector(`.bubble[data-msg-time="${msg.time}"]`);
  if (bubble) {
    bubble.classList.add('opened');
    const subtitle = bubble.querySelector('.card-info p');
    const bottom = bubble.querySelector('.card-bottom');
    if (subtitle) subtitle.textContent = '已拒绝';
    if (bottom) bottom.textContent = '已拒绝';
  }
  scheduleInteractionResultReply('reject', msg.content);
  showToast('已拒绝这次互动');
}

// 游戏邀请被拒绝：只提高失落权重，不强行触发失落情绪。
function rejectGameInvite(msg) {
  if (!msg || !msg.content) return;
  msg.content.isOpened = true;
  msg.content.isRejected = true;
  saveAllData();
  if (typeof boostMoodQuiet === 'function') boostMoodQuiet('sad', 1.25, 4 * 60000);
  else if (typeof boostMood === 'function') boostMood('sad', 1.25, 4 * 60000);
  if (typeof scheduleGameInviteReply === 'function') scheduleGameInviteReply('reject', msg.content.game);
  const bubble = document.querySelector(`.bubble[data-msg-time="${msg.time}"]`);
  if (bubble) {
    bubble.classList.add('opened');
    const subtitle = bubble.querySelector('.card-info p');
    const bottom = bubble.querySelector('.card-bottom');
    if (subtitle) subtitle.textContent = '下次再玩';
    if (bottom) bottom.textContent = '下次再玩';
  }
  showToast('下次再玩');
}

// kind = accept / reject；content.name 是他这次主动发起的动作名。
// 接受：我允许他碰/抱/举之后，他的反应；拒绝：他被我拒绝后的反应。
function scheduleInteractionResultReply(kind, content) {
  const table = kind === 'reject' ? INTERACT_REJECT_REPLIES : INTERACT_ACCEPT_REPLIES;
  const name = content && content.name ? String(content.name) : '';
  const pool = (name && Array.isArray(table[name]) && table[name].length)
    ? table[name]
    : table.default;
  const delay = 1000 + Math.random() * 1400;
  setTimeout(() => {
    const send = () => {
      const markDone = () => {
        try {
          const lm = chatHistory[chatHistory.length - 1];
          if (lm && lm.role === 'other') lm.interactDone = { kind: kind || 'accept', name: name || '', dir: 'his' };
        } catch (e) {}
      };
      if (Math.random() < INTERACT_RESULT_CARD_RATE &&
          typeof sendRandomTextCardReply === 'function' &&
          sendRandomTextCardReply({ quoteChance: 0.1 })) { markDone(); return; }
      const line = pool[Math.floor(Math.random() * pool.length)];
      sendMessage(line, 'text', false);
      markDone();
    };
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线' &&
        typeof whenOtherOnline === 'function') {
      whenOtherOnline(send);
      return;
    }
    if (typeof enqueueOnlineReply === 'function') enqueueOnlineReply(send);
    else send();
  }, delay);
}

// 语音消息播放：同一条再点一次是暂停/继续，换一条才重新播放。
let _voiceAudio = null;
let _voiceEl = null;
function playVoice(el, src) {
  const icon = el.querySelector('.voice-play');
  // 点正在播放的同一条：暂停；再点：从暂停位置继续。
  if (_voiceAudio && _voiceEl === el) {
    if (_voiceAudio.paused) {
      const p = _voiceAudio.play();
      if (icon) icon.textContent = '⏸';
      if (p && p.catch) p.catch(() => { if (icon) icon.textContent = '▶'; });
    } else {
      _voiceAudio.pause();
      if (icon) icon.textContent = '▶';
    }
    return;
  }
  // 换一条：先停掉上一条。
  if (_voiceAudio) { try { _voiceAudio.pause(); } catch (e) {} }
  const oldIcon = _voiceEl && _voiceEl.querySelector('.voice-play');
  if (oldIcon) oldIcon.textContent = '▶';
  _voiceAudio = null;
  _voiceEl = null;
  if (!src) return;
  const audio = new Audio(src);
  _voiceAudio = audio;
  _voiceEl = el;
  if (icon) icon.textContent = '⏸';
  audio.onplay = () => { if (icon) icon.textContent = '⏸'; };
  audio.onpause = () => { if (icon && !audio.ended) icon.textContent = '▶'; };
  audio.onended = () => {
    if (icon) icon.textContent = '▶';
    if (_voiceAudio === audio) { _voiceAudio = null; _voiceEl = null; }
  };
  audio.onerror = () => {
    if (icon) icon.textContent = '▶';
    if (_voiceAudio === audio) { _voiceAudio = null; _voiceEl = null; }
    showToast('这段语音放不出来');
  };
  const p = audio.play();
  if (p && p.catch) p.catch(() => {
    if (icon) icon.textContent = '▶';
    if (_voiceAudio === audio) { _voiceAudio = null; _voiceEl = null; }
  });
}

// 首屏只渲染最近一部分消息；向上加载时每次多补一批，避免手机一次性创建几千条 DOM。
const CHAT_RENDER_INITIAL = 200;
const CHAT_RENDER_STEP = 200;
let chatRenderStart = 0;

function renderChatHistoryWindow(limit, opts) {
  if (!chatEl || typeof chatHistory === 'undefined') return;
  const preserveScroll = !!(opts && opts.preserveScroll);
  const oldHeight = chatEl.scrollHeight;
  const oldTop = chatEl.scrollTop;
  const total = chatHistory.length;
  const size = Math.max(0, Math.min(total, limit || CHAT_RENDER_INITIAL));
  const start = Math.max(0, total - size);
  chatRenderStart = start;

  chatEl.innerHTML = '<div class="sys">你已添加对方为好友，现在可以开始聊天了</div>';
  if (start > 0) {
    const earlier = document.createElement('button');
    earlier.type = 'button';
    earlier.className = 'load-earlier';
    earlier.textContent = `加载更早的 ${start} 条消息`;
    earlier.onclick = () => {
      const visibleCount = chatHistory.length - chatRenderStart;
      renderChatHistoryWindow(visibleCount + CHAT_RENDER_STEP, { preserveScroll: true });
    };
    chatEl.appendChild(earlier);
  }

  window.__deferChatScroll = true;
  try {
    chatHistory.slice(start).forEach(msg => {
      addMessageDOM(msg.content, msg.role === 'me', msg.role === 'system' ? 'sys' : msg.type, msg.time);
    });
  } finally {
    window.__deferChatScroll = false;
    if (preserveScroll) chatEl.scrollTop = oldTop + (chatEl.scrollHeight - oldHeight);
    else chatEl.scrollTop = chatEl.scrollHeight;
  }
  // 重绘会移除情绪槽；这里补回来，避免「加载更早」或清空/导入后情绪池失踪。
  if (typeof refreshMood === 'function') refreshMood(false);
}

function moodQuoteDisplay(date, who) {
  const side = who === 'me' ? 'me' : 'him';
  let data = null;
  try { data = calendarData && calendarData[date] && calendarData[date][side]; } catch (e) {}
  const has = !!(data && (data.mood || data.label || data.emoji));
  const m = String(date || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
  return {
    who: side,
    title: side === 'me' ? '我的心情' : '他的心情',
    emoji: has ? (data.emoji || '💭') : '☁️',
    label: has ? (data.label || '今天的心情') : '未记录',
    note: has ? (data.note || '') : '今天还没有记录',
    dateLabel: m ? `${Number(m[1])}月${Number(m[2])}日` : ''
  };
}

function renderMoodQuoteCard(el, date, who) {
  if (!el) return;
  const info = moodQuoteDisplay(date, who);
  el.innerHTML = `<span class="quote-mood-icon">${chatMultiEscape(info.emoji)}</span>
    <span class="quote-mood-copy"><small>${info.title}${info.dateLabel ? ' · ' + info.dateLabel : ''}</small><b>${chatMultiEscape(info.label)}</b><em>${chatMultiEscape(info.note)}</em></span>
    <span class="quote-schedule-arrow">›</span>`;
}

function refreshMoodQuoteCards(date) {
  document.querySelectorAll(`[data-mood-quote-date="${date}"]`).forEach(el => {
    renderMoodQuoteCard(el, date, el.dataset.moodQuoteWho || 'him');
  });
}

function addMessageDOM(content, isMe, type = 'text', time = Date.now()) {
  try {
    if(!chatEl) return;
    const wasNearBottom = chatScrollNearBottom();
    // 系统提示（拍一拍、旧版拍一拍数据）：居中的灰色小字，不做成气泡
    if (type === 'sys' || type === 'pat') {
      const sys = document.createElement('div');
      sys.className = 'sys';
      sys.textContent = (content && content.val != null) ? content.val : '';
      chatEl.appendChild(sys);
      if (!window.__deferChatScroll) {
        if (wasNearBottom) chatEl.scrollTop = chatEl.scrollHeight;
        else setChatJumpVisible(true);
      }
      return;
    }
    if (type === 'returnlog') {
      const box = document.createElement('div');
      box.className = 'returnlog-wrap';
      if (typeof returnLogRender === 'function') returnLogRender(box, content);
      chatEl.appendChild(box);
      if (!window.__deferChatScroll) {
        if (wasNearBottom) chatEl.scrollTop = chatEl.scrollHeight;
        else setChatJumpVisible(true);
      }
      return;
    }
    const row = document.createElement('div'); row.className = 'row' + (isMe ? ' me' : '');
    // 多选时整行都是选择区：点气泡、头像、时间或空白处都能切换选中。
    row.addEventListener('click', e => {
      if (!chatMultiActive) return;
      e.preventDefault();
      e.stopPropagation();
      chatMultiToggleRow(row);
    }, true);
    row.addEventListener('contextmenu', e => {
      if (chatMultiActive) e.preventDefault();
    }, true);
    const multiCheck = document.createElement('span');
    multiCheck.className = 'chat-multi-check';
    multiCheck.setAttribute('aria-hidden', 'true');
    multiCheck.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5.5 12.5 10 17l8.5-9"/></svg>';
    row.appendChild(multiCheck);
    const avatar = document.createElement('div'); avatar.className = 'avatar ' + (isMe ? 'me' : 'other');
    const avatarUrl = isMe ? chatSettings.myAvatar : chatSettings.otherAvatar;
    if (avatarUrl) {
      avatar.innerHTML = `<img src="${avatarUrl}">`;
    } else if (!isMe) {
      // 对方没有上传头像时，用像素爱心作为默认头像，并跟随当前配色
      avatar.classList.add('heart-avatar');
      avatar.innerHTML = `<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">`;
    } else {
      avatar.textContent = chatSettings.myName.charAt(0);
    }
    avatar.ondblclick = () => { if (!isMe) triggerPat(true); };
    
    const wrap = document.createElement('div'); wrap.className = 'bubble-wrap';
    const bubble = document.createElement('div'); bubble.className = 'bubble';
    bubble.dataset.msgTime = time;
    bubble.dataset.msgType = type;

    if (content.quote) {
      const quoteDiv = document.createElement('div');
      if (content.quote.kind === 'mood') {
        const date = content.quote.date || '';
        const who = content.quote.who === 'me' ? 'me' : 'him';
        quoteDiv.className = 'quote-box quote-mood';
        quoteDiv.dataset.moodQuoteDate = date;
        quoteDiv.dataset.moodQuoteWho = who;
        renderMoodQuoteCard(quoteDiv, date, who);
        const openMood = (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (typeof calendarOpenDay === 'function') calendarOpenDay(date);
          if (typeof setCalendarDayTab === 'function') setCalendarDayTab(who);
        };
        quoteDiv.onclick = openMood;
        quoteDiv.ondblclick = openMood;
        quoteDiv.title = '查看他的心情';
      } else if (content.quote.kind === 'schedule') {
        const side = (content.quote.scheduleSide === 'shared' || content.quote.sender === '共同行程')
          ? 'shared'
          : (content.quote.scheduleSide === 'me' ? 'me' : 'his');
        const mine = side === 'me';
        quoteDiv.className = 'quote-box quote-schedule ' + (side === 'me' ? 'mine' : side);
        quoteDiv.innerHTML = `<span class="quote-schedule-icon">${side === 'me' ? '🗓️' : (side === 'shared' ? '♥' : '📅')}</span><span class="quote-schedule-copy"><small></small><b></b></span><span class="quote-schedule-arrow">›</span>`;
        quoteDiv.querySelector('small').textContent = content.quote.sender || (mine ? '我的日程' : (side === 'shared' ? '共同行程' : '他的日程'));
        quoteDiv.querySelector('b').textContent = content.quote.text || '';
        const openSchedule = (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (typeof calendarOpenScheduleTab === 'function') calendarOpenScheduleTab('pageChat');
          else showToast('先去日历页看看日程');
        };
        quoteDiv.onclick = openSchedule;
        quoteDiv.ondblclick = openSchedule;
        quoteDiv.title = '查看日程';
      } else if (content.quote.anniversaryId) {
        quoteDiv.className = 'quote-box quote-anniversary';
        quoteDiv.innerHTML = `<span class="quote-anniv-icon">💞</span><span><b>${content.quote.sender || '纪念日'}:</b> ${content.quote.text || ''}</span><span class="quote-schedule-arrow">›</span>`;
        const openAnniversary = e => {
          e.stopPropagation();
          e.preventDefault();
          const item = (typeof calendarAnniversaries === 'function' ? calendarAnniversaries() : [])
            .find(x => x && x.id === content.quote.anniversaryId);
          if (item && typeof showAnniversaryPopup === 'function') showAnniversaryPopup(item, false);
          else showToast('找不到这个纪念日了');
        };
        quoteDiv.onclick = openAnniversary;
        quoteDiv.ondblclick = openAnniversary;
        quoteDiv.title = '打开纪念日贺卡';
      } else {
        quoteDiv.className = 'quote-box';
        quoteDiv.innerHTML = `<b>${content.quote.sender}:</b> ${content.quote.text}`;
        // 单击/双击引用框都回溯到原消息（双向通用；老数据没时间戳就按发送者+文本反查）
        const jumpToQuote = (e) => {
          e.stopPropagation();
          e.preventDefault();
          let t = content.quote.time;
          if (!t) {
            const wantOther = content.quote.sender === chatSettings.otherName;
            const found = chatHistory.find(m => (m.role === 'other') === wantOther && m.content && String(m.content.val || '') === String(content.quote.text || ''));
            if (found) t = found.time;
          }
          if (t) scrollToMessage(t);
          else showToast('找不到原消息了');
        };
        quoteDiv.onclick = jumpToQuote;
        quoteDiv.ondblclick = jumpToQuote;
      }
      bubble.appendChild(quoteDiv);
    }

    const bodyDiv = document.createElement('div');
    if (type === 'image') {
      bubble.classList.add('img-bubble');
      const img = document.createElement('img');
      // 历史里的图片先不全部解码：手机上几十张 base64 图片同时解码会卡住首屏。
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = content.val;
      img.onclick = () => { document.getElementById('previewImg').src = content.val; document.getElementById('imagePreviewModal').classList.add('show'); };
      bodyDiv.appendChild(img);
      if (content.caption) {
        // 内置图片卡：图片下面带一句随机文案，样式和普通聊天气泡一致。
        bodyDiv.className = 'img-card has-caption';
        const captionEl = document.createElement('div');
        captionEl.className = 'img-caption';
        captionEl.textContent = content.caption;
        bodyDiv.appendChild(captionEl);
      }
    } else if (type === 'audio') {
      bubble.classList.add('voice-bubble');
      const dur = Math.max(1, Math.round(content.dur || 0));
      bodyDiv.className = 'voice-body';
      bodyDiv.innerHTML = `<span class="voice-play">▶</span><span class="voice-wave">${'<i></i>'.repeat(5)}</span><span class="voice-dur">${dur}″</span>`;
      bodyDiv.onclick = (e) => { e.stopPropagation(); playVoice(bodyDiv, content.val); };
    } else if (type === 'call') {
      // 通话记录：电话图标 + 结果文字，保留普通气泡的归属（我/对方）
      bubble.classList.add('call-bubble');
      const st = String(content.callState || '');
      const kind = st.indexOf('missed') === 0 ? 'missed'
        : st.indexOf('rejected') === 0 ? 'rejected'
        : st === 'cancelled' ? 'cancelled' : 'completed';
      bodyDiv.className = 'call-log ' + kind;
      const icon = document.createElement('span');
      icon.className = 'call-log-icon';
      icon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.49a1 1 0 0 1 1 1c0 1.24.2 2.45.57 3.57a1 1 0 0 1-.24 1.02l-2.2 2.2z"/></svg>';
      const label = document.createElement('span');
      label.className = 'call-log-text';
      label.textContent = content.val || '';
      bodyDiv.appendChild(icon);
      bodyDiv.appendChild(label);
    } else if (type === 'memorybox') {
      bubble.classList.add('memorybox-bubble');
      if (typeof memoryBoxRenderInto === 'function') memoryBoxRenderInto(bodyDiv, content);
    } else if (type === 'location' || type === 'redpacket' || type === 'transfer' || type === 'gift' || type === 'interact' || type === 'musicshare' || type === 'musicinvite' || type === 'choice' || type === 'gameinvite') {
      bubble.classList.add('special-card');
      if (type === 'location') bubble.classList.add('location-card');
      if (content.isOpened) bubble.classList.add('opened');
      
      let icon = '', title = '', colorClass = '', subTitle = '';
      if(type === 'location') { icon = '📍'; title = content.val || '位置'; colorClass = 'loc'; subTitle = '位置信息'; }
      if(type === 'redpacket') {
        icon = content.isOpened ? '🧧' : '🧧';
        title = content.isOpened ? `¥${content.amount || '0.00'}` : '恭喜发财';
        colorClass = content.isOpened ? 'grey' : 'red';
        subTitle = '红包';
      }
      if(type === 'transfer') { 
        icon = content.isOpened ? '✅' : '💰'; 
        title = `¥${content.amount || '0.00'}`; 
        colorClass = content.isOpened ? 'grey' : 'trans'; 
        subTitle = content.isOpened ? '已收款' : '转账'; 
      }
      if(type === 'interact') {
        icon = content.icon || '💞';
        title = content.name || '互动';
        colorClass = content.isOpened ? 'grey' : 'interact';
        subTitle = content.isRejected ? '已拒绝' : (content.isOpened ? '已接受' : '互动请求');
      }
      if(type === 'gift') {
        let gName = content.name || content.val || '神秘礼物';
        if (!isMe && !content.isOpened) gName = '神秘礼物'; // 对方送的一开始不暴露

        const gEmoji = content.isOpened ? getGiftIcon(content) : '🎁';

        icon = gEmoji;
        title = content.isOpened ? gName : '礼物';
        colorClass = content.isOpened ? 'grey' : 'gift'; // 礼物跟配色走，红包才保留红色
        subTitle = '礼物';
      }
      if (type === 'musicshare') {
        icon = '🎵';
        title = content.name || '一首歌';
        colorClass = 'music';
        if (content.noPlay) {
          subTitle = content.artist || '分享歌曲';
        } else {
          subTitle = content.artist ? content.artist : '分享歌曲';
        }
      }
      if (type === 'musicinvite') {
        icon = '🎧';
        title = '一起听歌';
        colorClass = 'music';
        subTitle = content.name ? `想和你听《${content.name}》` : '想和你一起听';
      }
      if (type === 'choice') {
        const opts = content.options || [];
        const pickN = Math.min(Math.max(1, content.pickCount || 1), opts.length || 1);
        const bouquetSvg = `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M9 19c.5 8 4 12 11 15 7-3 10.5-7 11-15Z" fill="#ead6b0" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M12.5 21c2 5 4 8 7.5 10M27.5 21c-2 5-4 8-7.5 10" stroke="currentColor" stroke-width=".8" opacity=".45"/>
          <ellipse cx="8.5" cy="16" rx="4.4" ry="2.4" transform="rotate(-35 8.5 16)" fill="#7fb887" stroke="currentColor" stroke-width=".9"/>
          <ellipse cx="31.5" cy="16" rx="4.4" ry="2.4" transform="rotate(35 31.5 16)" fill="#7fb887" stroke="currentColor" stroke-width=".9"/>
          <ellipse cx="20" cy="17" rx="3.2" ry="4.5" transform="rotate(18 20 17)" fill="#92c59a" stroke="currentColor" stroke-width=".8"/>
          <g fill="#f2a28f" stroke="currentColor" stroke-width=".8">
            <circle cx="13" cy="7.8" r="2.6"/><circle cx="16" cy="10" r="2.6"/><circle cx="14.8" cy="13.4" r="2.6"/><circle cx="11.2" cy="13.4" r="2.6"/><circle cx="10" cy="10" r="2.6"/>
          </g>
          <circle cx="13" cy="11" r="1.5" fill="#f4c95d" stroke="currentColor" stroke-width=".7"/>
          <g fill="#ef8fa3" stroke="currentColor" stroke-width=".8">
            <circle cx="20" cy="4.6" r="2.7"/><circle cx="23" cy="6.8" r="2.7"/><circle cx="21.8" cy="10.2" r="2.7"/><circle cx="18.2" cy="10.2" r="2.7"/><circle cx="17" cy="6.8" r="2.7"/>
          </g>
          <circle cx="20" cy="7.8" r="1.5" fill="#f4c95d" stroke="currentColor" stroke-width=".7"/>
          <g fill="#b9a7e8" stroke="currentColor" stroke-width=".8">
            <circle cx="27" cy="7.8" r="2.6"/><circle cx="30" cy="10" r="2.6"/><circle cx="28.8" cy="13.4" r="2.6"/><circle cx="25.2" cy="13.4" r="2.6"/><circle cx="24" cy="10" r="2.6"/>
          </g>
          <circle cx="27" cy="11" r="1.5" fill="#f4c95d" stroke="currentColor" stroke-width=".7"/>
          <path d="M20 31c-4-3-7-1-5 2 1.2 1.4 3 .6 5-1.4M20 31c4-3 7-1 5 2-1.2 1.4-3 .6-5-1.4" fill="#f0a8b8" stroke="currentColor" stroke-width="1"/>
          <circle cx="20" cy="31.5" r="1.1" fill="#f7c5ce" stroke="currentColor" stroke-width=".7"/>
        </svg>`;
        icon = content.special ? '💐' : (content.scheduleInvite ? '🗓️' : '☑️');
        title = content.title || '帮我选一下';
        colorClass = content.special ? 'special' : 'choice';
        subTitle = content.special ? '他留给你的选择' : (content.scheduleInvite ? '共同行程邀请' : `${opts.length}选${pickN}`);
      }
      if (type === 'gameinvite') {
        icon = '🎲';
        title = content.gameName || '小游戏';
        colorClass = 'interact';
        subTitle = content.isRejected ? '下次再玩' : '想和你玩一局';
      }

      let bottomText = '';
      if (type === 'location') bottomText = '位置信息';
      else if (type === 'choice') {
        const hasChoice = Array.isArray(content.chosen) && content.chosen.length > 0;
        bottomText = hasChoice ? '已选择 · 点击展开' : (isMe ? '等待对方选择 · 点击展开' : '点击展开');
      }
      else if (type === 'musicshare') bottomText = content.noPlay ? '分享歌曲' : (content.isOpened ? '已播放' : '点击播放');
      else if (type === 'musicinvite') bottomText = content.isOpened ? '已接受' : (isMe ? '等待对方回应' : '点击接受');
      else if (type === 'gameinvite') bottomText = content.isOpened ? (content.isRejected ? '下次再玩' : '已接受') : (isMe ? '等待对方回应' : '点击查看');
      else if (type === 'transfer') bottomText = content.isOpened ? '已收款' : '未收款';
      else if (content.isOpened) {
        if (type === 'redpacket') bottomText = '已领取';
        else if (type === 'gift') bottomText = '已拆开';
        else if (type === 'interact') bottomText = content.isRejected ? '已拒绝' : '已接受';
      } else if (!isMe) {
        bottomText = type === 'interact' ? '点击接受' : '点击拆开';
      } else {
        bottomText = type === 'interact' ? '等待对方回应' : '等待对方查看';
      }
      
      bodyDiv.innerHTML = `<div class="card-top"><div class="card-icon ${colorClass}">${icon}</div><div class="card-info"><h4>${title}</h4><p>${subTitle}</p></div></div><div class="card-bottom">${bottomText}</div>`;

      if (type === 'musicshare' && content.noPlay && content.lyric) {
        const info = bodyDiv.querySelector('.card-info');
        const lines = formatLyricLines(content.lyric);
        if (info && lines.length) {
          const lyricEl = document.createElement('div');
          lyricEl.className = 'music-lyric';
          lines.forEach((line, idx) => {
            if (idx) lyricEl.appendChild(document.createElement('br'));
            lyricEl.appendChild(document.createTextNode(line));
          });
          info.appendChild(lyricEl);
          if (lines.length > 10) {
            const more = document.createElement('div');
            more.className = 'music-lyric-more';
            more.textContent = '↕ 上下滑动查看';
            info.appendChild(more);
          }
        }
      }

      // 推荐歌曲 / 红包 / 转账：卡片里带一句备注
      if ((type === 'musicshare' || type === 'redpacket' || type === 'transfer') && content.note) {
        const noteEl = document.createElement('div');
        noteEl.className = 'card-note';
        noteEl.textContent = content.note;
        const bottom = bodyDiv.querySelector('.card-bottom');
        if (bottom) bodyDiv.insertBefore(noteEl, bottom); else bodyDiv.appendChild(noteEl);
      }

      // 选择卡：我发出的默认收起；他发来的直接展开，点选项就是回答。
      if (type === 'choice') {
        bubble.classList.add('choice-card');
        if (content.special) bubble.classList.add('special-choice');
        if (!isMe) bubble.classList.add('incoming-choice', 'expanded');
        const optsBox = document.createElement('div');
        optsBox.className = 'choice-options';
        const chosen = Array.isArray(content.chosen) ? content.chosen : [];
        const pickN = Math.min(Math.max(1, content.pickCount || 1), (content.options || []).length || 1);
        const multi = !isMe && pickN > 1;
        (content.options || []).forEach((opt, i) => {
          const rowEl = document.createElement('div');
          rowEl.className = 'choice-opt' + (chosen.indexOf(opt.text) >= 0 ? ' picked' : '');
          const num = document.createElement('span');
          num.className = 'num';
          num.textContent = String(i + 1);
          const txt = document.createElement('span');
          txt.textContent = opt.text;
          rowEl.appendChild(num); rowEl.appendChild(txt);
          if (!isMe) {
            rowEl.onclick = (e) => {
              e.stopPropagation();
              e.preventDefault();
              if (content.__choiceAnswered || content.picked) return;
              if (multi) {
                const list = Array.isArray(content.chosen) ? content.chosen.slice() : [];
                const hit = list.indexOf(opt.text);
                if (hit >= 0) list.splice(hit, 1);
                else if (list.length < pickN) list.push(opt.text);
                content.chosen = list;
                if (typeof saveAllData === 'function') saveAllData();
                optsBox.querySelectorAll('.choice-opt').forEach(item => {
                  const text = item.querySelector('span:last-child');
                  item.classList.toggle('picked', !!(text && list.includes(text.textContent)));
                });
                refreshChoiceBottom();
                return;
              }
              if (Array.isArray(content.chosen) && content.chosen.length) return;
              content.chosen = [opt.text];
              if (typeof saveAllData === 'function') saveAllData();
              optsBox.querySelectorAll('.choice-opt').forEach(item => {
                item.classList.toggle('picked', item === rowEl);
              });
              refreshChoiceBottom();
              if (typeof handleIncomingChoicePick === 'function') {
                handleIncomingChoicePick(content, opt, time);
              }
            };
          }
          optsBox.appendChild(rowEl);
        });
        const bottomEl = bodyDiv.querySelector('.card-bottom');
        if (bottomEl) bodyDiv.insertBefore(optsBox, bottomEl); else bodyDiv.appendChild(optsBox);
        if (!isMe && content.scheduleInvite) {
          const inv = content.scheduleInvite;
          const preview = document.createElement('div');
          preview.className = 'choice-schedule-preview';
          preview.innerHTML = '<span class="choice-schedule-preview-icon">🗓️</span><span class="choice-schedule-preview-copy"><small>共同行程</small><b></b></span>';
          const copy = preview.querySelector('b');
          if (copy) copy.textContent = `${inv.dateLabel || inv.dateKey || ''} ${inv.timeLabel || inv.time || ''} · ${inv.text || ''}`.trim();
          bodyDiv.insertBefore(preview, optsBox);
        }
        const refreshChoiceBottom = () => {
          if (!bottomEl) return;
          const list = Array.isArray(content.chosen) ? content.chosen : [];
          const hasChoice = list.length > 0;
          if (!isMe) {
            if (multi) {
              bottomEl.textContent = list.length >= pickN
                ? '选好了'
                : `再选 ${pickN - list.length} 个`;
              return;
            }
            bottomEl.textContent = hasChoice ? '已选择' : '选一个';
            return;
          }
          const expanded = bubble.classList.contains('expanded');
          const base = hasChoice ? '已选择' : '等待对方选择';
          bottomEl.textContent = (base ? base + ' · ' : '') + (expanded ? '点击收起' : '点击展开');
        };
        if (multi && bottomEl) {
          bottomEl.style.cursor = 'pointer';
          bottomEl.onclick = (e) => {
            e.stopPropagation();
            if (content.__choiceAnswered || content.picked) return;
            const list = Array.isArray(content.chosen) ? content.chosen.slice() : [];
            if (list.length !== pickN) return;
            const picked = (content.options || []).filter(item => list.includes(item.text));
            if (typeof handleIncomingChoicePick === 'function') {
              handleIncomingChoicePick(content, picked, time);
            }
          };
        }
        if (isMe) {
          bodyDiv.onclick = () => {
            bubble.classList.toggle('expanded');
            refreshChoiceBottom();
          };
        }
        refreshChoiceBottom();
      }

      if (type === 'musicshare') {
        bodyDiv.onclick = () => {
          if (content.noPlay) {
            showToast('希望你喜欢这首歌，希望你喜欢这句词^^✨');
            return;
          }
          if (typeof playSongByTitle === 'function') playSongByTitle(content.name);
          if (!content.isOpened) {
            content.isOpened = true;
            saveAllData();
            const bottom = bodyDiv.querySelector('.card-bottom');
            if (bottom) bottom.textContent = '已播放';
          }
          if (typeof moodAfterRecommendPlay === 'function') moodAfterRecommendPlay();
        };
      } else if (type !== 'choice' && !isMe && !content.isOpened && type !== 'location') {
        bodyDiv.onclick = () => openOtherCard(time, type);
      }
    } else {
      const textVal = (content.val === undefined || content.val === null) ? '' : String(content.val);
      if (content.autoReply) {
        const tag = document.createElement('span');
        tag.className = 'auto-reply-tag';
        tag.textContent = '[自动回复] ';
        bodyDiv.appendChild(tag);
        bodyDiv.appendChild(document.createTextNode(textVal));
      } else {
        bodyDiv.textContent = textVal;
      }
      
      // 只有"纯表情"才放大去气泡：数字/字母/中文都算正常消息，别被 \p{Emoji} 误吞
      const emojiOnly = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}‍️\s]+$/u.test(textVal)
        && /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(textVal);
      if (textVal.length <= 12 && emojiOnly) {
        bubble.style.fontSize = '30px'; bubble.style.background = 'transparent'; bubble.style.padding = '0'; bubble.style.boxShadow = 'none';
        // 引用长消息时气泡会被引用框撑宽，表情单独回复也要靠自己这一侧。
        bodyDiv.style.textAlign = isMe ? 'right' : 'left';
      }
    }
    
    bubble.appendChild(bodyDiv);

    bubble.oncontextmenu = (e) => {
      e.preventDefault();
      if (chatMultiActive) return;
      showBubbleMenu(e.clientX, e.clientY, content, isMe, type, time, row);
    };
    let bubblePressTimer = null;
    bubble.addEventListener('touchstart', (e) => {
      if (chatMultiActive) return;
      const t = e.touches[0];
      const cx = t ? t.clientX : 0, cy = t ? t.clientY : 0;
      bubblePressTimer = setTimeout(() => {
        if (chatMultiActive) return;
        window._suppressNextClick = true;
        setTimeout(() => { window._suppressNextClick = false; }, 500);
        showBubbleMenu(cx, cy, content, isMe, type, time, row);
        if (navigator.vibrate) navigator.vibrate(20);
      }, 550);
    }, { passive: true });
    bubble.addEventListener('touchend', () => clearTimeout(bubblePressTimer));
    bubble.addEventListener('touchmove', () => clearTimeout(bubblePressTimer));
    bubble.addEventListener('touchcancel', () => clearTimeout(bubblePressTimer));
    bubble.ondblclick = (e) => {
      if (chatMultiActive) return;
      if (e.target.closest && e.target.closest('.quote-box')) return; // 双击引用框是回溯，不是发起新引用
      startQuote(content, isMe ? chatSettings.myName : chatSettings.otherName, getQuoteDisplayText(content, type), time);
    };

    const timeStr = document.createElement('div'); timeStr.className = 'bubble-time'; timeStr.textContent = getTimeStr(time);
    if (chatSettings.readReceipts === true) {
      const unread = isMe ? (content.read === false) : (content.readByMe === false);
      const status = document.createElement('span');
      status.className = 'read-status' + (unread ? ' unread' : '');
      status.textContent = unread ? '未读' : '已读';
      timeStr.appendChild(status);
    }
    wrap.appendChild(bubble); wrap.appendChild(timeStr);
    row.appendChild(avatar); row.appendChild(wrap); chatEl.appendChild(row);
    // 批量重绘历史时先不逐条滚动，否则每条消息都会强制一次布局，手机端会明显卡顿。
    if (!window.__deferChatScroll) {
      if (isMe || wasNearBottom) {
        chatEl.scrollTop = chatEl.scrollHeight;
        setChatJumpVisible(false);
      } else {
        setChatJumpVisible(true);
      }
    }
  } catch (err) { console.error("渲染错误", err); }
}

function startQuote(contentObj, sender, text, timeVal) {
  currentQuote = { sender, text, time: timeVal || (contentObj && contentObj.time) };
  document.getElementById('quotePreview').style.display = 'flex';
  document.getElementById('quoteSender').textContent = `回复 ${sender}:`;
  document.getElementById('quoteText').textContent = text;
  document.getElementById('msgInput').focus();
}
document.getElementById('cancelQuoteBtn').onclick = () => {
  currentQuote = null;
  document.getElementById('quotePreview').style.display = 'none';
};

function markMyMessagesRead() {
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
  let changed = false;
  chatHistory.forEach(m => {
    if (m && m.role === 'me' && m.content && m.content.read === false) {
      m.content.read = true;
      changed = true;
    }
  });
  if (changed) saveAllData();
  refreshReadReceiptUI();
}

function markHisMessagesRead() {
  let changed = false;
  chatHistory.forEach(m => {
    if (m && m.role === 'other' && m.content && m.content.readByMe === false) {
      m.content.readByMe = true;
      changed = true;
    }
  });
  if (changed) saveAllData();
  refreshReadReceiptUI();
}

function refreshReadReceiptUI() {
  document.querySelectorAll('.bubble[data-msg-time]').forEach(bubble => {
    const row = bubble.closest('.row');
    if (!row) return;
    const timeEl = bubble.parentElement && bubble.parentElement.querySelector('.bubble-time');
    if (!timeEl) return;
    let status = timeEl.querySelector('.read-status');
    if (chatSettings.readReceipts !== true) {
      if (status) status.remove();
      return;
    }
    const time = Number(bubble.dataset.msgTime);
    const isMine = row.classList.contains('me');
    const msg = chatHistory.find(m => m && m.time === time && (isMine ? m.role === 'me' : m.role === 'other'));
    if (!msg) {
      if (status) status.remove();
      return;
    }
    if (!status) {
      status = document.createElement('span');
      status.className = 'read-status';
      timeEl.appendChild(status);
    }
    const unread = isMine
      ? !!(msg.content && msg.content.read === false)
      : !!(msg.content && msg.content.readByMe === false);
    status.textContent = unread ? '未读' : '已读';
    status.classList.toggle('unread', unread);
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && chatSettings.readReceipts === true) markHisMessagesRead();
});
window.addEventListener('focus', () => {
  if (chatSettings.readReceipts === true) markHisMessagesRead();
});

function sendMessage(val, type = 'text', isMe = true, customQuote = null, forcedTime = null) {
  const time = forcedTime ? Number(forcedTime) : Date.now();
  // 他发来消息时收起“正在输入”；但如果还有普通回复在抽字卡，先留着，
  // 让特殊消息插队出现，而不是把那条还没发出来的回复视觉上砍掉。
  if (!isMe && (typeof pendingReplyCount === 'undefined' || pendingReplyCount <= 0) &&
      typeof hideTypingIndicator === 'function') hideTypingIndicator();
  // 我发消息时，如果对方仍处于 2G 或离线，每 5 秒提醒一次当前连接状态。
  if (isMe && typeof notifyConnectionState === 'function') notifyConnectionState(false);
  // 记录这段 2G 期间我确实发过消息；网络恢复时才有必要补一句“刚才太卡了”。
  if (isMe && typeof getOtherNetworkMode === 'function' && getOtherNetworkMode() === '2G' &&
      !(typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线')) {
    window.__slowNetworkHadUserMsg = true;
  }
  const isObj = val && typeof val === 'object';
  const content = isObj
    ? Object.assign({}, val, { val: val.val !== undefined ? val.val : '', isOpened: !!val.isOpened, quote: customQuote })
    : { val, isOpened: false, quote: customQuote };
  if (isObj && content.val === '' && content.name) content.val = content.name;
  if (chatSettings.readReceipts === true) {
    if (isMe) content.read = false;
    else content.readByMe = !document.hidden && document.hasFocus();
  }
  // 先写历史再画 DOM：即使某个气泡渲染出错，消息也不会从存档里消失。
  chatHistory.push({ id: 'm_' + time + '_' + Math.random().toString(36).slice(2, 8), role: isMe ? 'me' : 'other', type, content, time });
  saveAllData();
  addMessageDOM(content, isMe, type, time);
  if (!isMe) markMyMessagesRead();
  if (!isMe && typeof notifyIncomingMessage === 'function') notifyIncomingMessage(content, type);
  lastInteractionTime = Date.now();
  // 任何一条真实消息都重置自动回复周期；自动消息自己不算。
  if (!window.__autoMsgSending && typeof scheduleAutoCycle === 'function') scheduleAutoCycle();

  // 他还在输入时插话/插特殊消息：把输入提示留在最下面，避免被挤到消息上方。
  if (chatEl) {
    const typing = document.getElementById('typingIndicator');
    if (typing && typing.parentElement === chatEl) chatEl.appendChild(typing);
  }

  // 音效：收发消息一声轻响；他发来红包/礼物/转账换成两声铃
  if (isMe) {
    if (typeof playSfx === 'function') playSfx('send');
  } else if ((type === 'redpacket' || type === 'gift' || type === 'transfer') && typeof playReceiveChime === 'function') {
    playReceiveChime();
  } else {
    if (typeof playSfx === 'function') playSfx('send');
  }

  // 心情：普通消息按概率轻刷，关键词/特殊互动按各自概率触发
  if (typeof moodAfterMessage === 'function') moodAfterMessage(isMe, type, content);

  // 自己发言后，最后一条真实消息变成了“我”：普通情绪要立即收起。
  // 否则“对方正在输入”或新 DOM 插入时，watchChat 会把旧情绪气泡挪到我的消息下面。
  if (isMe && typeof refreshMood === 'function') refreshMood(false);

  // 互动的接受由 sendInteract()/finishMyInteraction() 负责；
  // 这里只自动处理红包、转账、礼物，避免离线时互动被“自动已接受”。
  if (isMe && (type === 'redpacket' || type === 'transfer' || type === 'gift')) {
    const delay = 2000 + Math.random() * 3000;
    setTimeout(() => autoReceiveMyCard(time), delay);
  }
}

// ===== 拍一拍 =====
function triggerPat(isMePatting) {
  let patText = '';
  let targetAvatar = null;

  if (isMePatting) {
    const action = (chatSettings.myPatAction || '拍了拍').trim();
    const suffix = (chatSettings.myPatSuffix || '').trim();
    patText = `${myCallName()} ${action} ${chatSettings.otherName}${suffix ? ' ' + suffix : ''}`;
    const others = document.querySelectorAll('.avatar.other');
    if (others.length > 0) targetAvatar = others[others.length - 1];
  } else {
    if (pokeLibrary.length === 0) {
      patText = `${chatSettings.otherName} 拍了拍 ${myCallName()}`;
    } else {
      const poke = pokeLibrary[Math.floor(Math.random() * pokeLibrary.length)].val
        .replace(/\[我\]/g, myCallName())
        .replace(/\[他\]/g, chatSettings.otherName);
      patText = `${chatSettings.otherName} ${poke}`;
    }
    const mines = document.querySelectorAll('.avatar.me');
    if (mines.length > 0) targetAvatar = mines[mines.length - 1];
  }

  if (targetAvatar) {
    targetAvatar.classList.add('shake');
    setTimeout(() => targetAvatar.classList.remove('shake'), 500);
  }

  const patTime = Date.now();
  chatHistory.push({ id: 'm_' + patTime + '_' + Math.random().toString(36).slice(2, 8), role: 'system', type: 'text', content: { val: patText }, time: patTime });
  saveAllData();
  const sys = document.createElement('div'); 
  sys.className = 'sys'; 
  sys.textContent = patText; 
  if(chatEl) {
    const wasNearBottom = chatScrollNearBottom();
    chatEl.appendChild(sys);
    if (wasNearBottom) chatEl.scrollTop = chatEl.scrollHeight;
    else setChatJumpVisible(true);
  }
  // 普通情绪先藏起来，等下一次真实消息；事件情绪会居中显示
  if (typeof refreshMood === 'function') refreshMood(true);
  if (isMePatting) {
    const react = () => {
      const reactions = ['干嘛呀~', '嘿嘿', '怎么啦？', '戳我干嘛', '我在呢'];
      sendMessage(reactions[Math.floor(Math.random() * reactions.length)], 'text', false);
    };
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
      if (typeof noteOfflineNudge === 'function') noteOfflineNudge(1);
      if (typeof scheduleOfflineReturn === 'function') scheduleOfflineReturn();
      if (typeof whenOtherOnline === 'function') whenOtherOnline(react);
    } else {
      // 2G 下不能秒回：模拟网络慢时“拍一拍”的回应也要等一会儿。
      const slow = typeof getOtherNetworkMode === 'function' && getOtherNetworkMode() === '2G';
      const delay = slow ? 8000 + Math.random() * 4000 : 1000;
      setTimeout(react, delay);
    }
  }
}

function lastMyMessage() {
  if (typeof chatHistory === 'undefined' || !Array.isArray(chatHistory)) return null;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    if (chatHistory[i] && chatHistory[i].role === 'me') return chatHistory[i];
  }
  return null;
}

function lastMyTextLength() {
  if (typeof chatHistory === 'undefined' || !Array.isArray(chatHistory)) return 0;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || m.role !== 'me') continue;
    const raw = m.content;
    const c = (typeof raw === 'string') ? { val: raw } : (raw || {});
    if (m.type === 'choice') {
      const title = String(c.title || '');
      const options = Array.isArray(c.options) ? c.options.map(String).join('') : '';
      return Array.from((title + options).replace(/\s+/g, '')).length;
    }
    if (m.type === 'text') {
      return Array.from(String(c.val || c.text || '').replace(/\s+/g, '')).length;
    }
  }
  return 0;
}

function getRandomDelay(withReading) {
  const minutes = Math.max(0.1, Number(chatSettings.replyDelay) || 1);
  const max = minutes * 60 * 1000;
  // 5 分钟设置就是“最多允许思考 5 分钟”，可以在任意时间回复，不强行拖到接近上限。
  let delay = Math.floor(max * Math.random());
  if (withReading !== false) {
    // 我这次给出的问题 + 选项越长，他至少需要越久阅读；上限 12 秒。
    const chars = lastMyTextLength();
    const readMin = Math.min(max, 700 + Math.min(12000, chars * 24));
    delay = Math.max(delay, readMin);
  } else {
    delay = Math.max(600, delay);
  }
  // 选择题：在原本思考时间上，按“问题 + 选项”的总字数逐步增加，最多 15 秒。
  const last = lastMyMessage();
  if (last && last.type === 'choice') {
    const chars = lastMyTextLength();
    const extra = Math.min(15000, Math.floor(chars * 30));
    const base = Math.max(3000, delay);
    delay = Math.min(Math.max(max, 15000), base + extra);
  }
  // 2G 在用户设置的随机延迟基础上额外加 10 秒，只做轻微拖慢。
  if (typeof getOtherNetworkMode === 'function' && getOtherNetworkMode() === '2G') delay += 10000;
  return delay;
}

// 当前这条消息之前（含当前）连续由我发出的消息数，用来判断“发了很多条”。
function countMyMessageStreak() {
  let count = 0;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || !m.role) continue;
    if (m.role === 'system') continue;
    if (m.role === 'me') count++;
    else break;
  }
  return count;
}

function showTypingIndicator(labelText, thinkingMode) {
  if(!chatEl) return;
  if (typeof window.petSyncTyping === 'function') window.petSyncTyping(true);
  const isThinkingLabel = text => /思考/.test(String(text || ''));
  const existing = document.getElementById('typingIndicator');
  if (existing) {
    const labelEl = existing.querySelector('.typing-label');
    const nextThinking = !!thinkingMode || isThinkingLabel(labelText);
    const currentThinking = existing.dataset.typingMode === 'thinking' ||
      isThinkingLabel(labelEl && labelEl.textContent);
    // 已经在“正在输入中”时，不要让另一条选择回复把它改成“思考中”。
    if (nextThinking && !currentThinking) return;
    if (labelEl) {
      labelEl.textContent = labelText || (nextThinking ? `${chatSettings.otherName} 思考中` : `${chatSettings.otherName} 正在输入中`);
    }
    existing.dataset.typingMode = nextThinking ? 'thinking' : 'typing';
    return;
  }
  const row = document.createElement('div');
  row.id = 'typingIndicator';
  row.className = 'row';
  const avatar = document.createElement('div'); avatar.className = 'avatar other';
  if (chatSettings.otherAvatar) {
    avatar.innerHTML = `<img src="${chatSettings.otherAvatar}">`;
  } else {
    avatar.classList.add('heart-avatar');
    avatar.innerHTML = `<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">`;
  }
  avatar.classList.add('typing-avatar');
  avatar.title = '戳一戳';
  avatar.onclick = () => triggerPat(true);
  const wrap = document.createElement('div'); wrap.className = 'bubble-wrap';
  const bubble = document.createElement('div'); bubble.className = 'bubble typing-bubble';
  const defaultLabel = thinkingMode ? `${chatSettings.otherName} 思考中` : `${chatSettings.otherName} 正在输入中`;
  const label = document.createElement('span'); label.className = 'typing-label'; label.textContent = labelText || defaultLabel;
  row.dataset.typingMode = (thinkingMode || isThinkingLabel(labelText)) ? 'thinking' : 'typing';
  bubble.appendChild(label);
  for (let i = 0; i < 3; i++) { const d = document.createElement('span'); d.className = 'typing-dot'; bubble.appendChild(d); }
  wrap.appendChild(bubble); row.appendChild(avatar); row.appendChild(wrap);
  const wasNearBottom = chatScrollNearBottom();
  chatEl.appendChild(row);
  if (wasNearBottom) chatEl.scrollTop = chatEl.scrollHeight;
  else setChatJumpVisible(true);
  if (typingLabelTimer) { clearInterval(typingLabelTimer); typingLabelTimer = null; }
}

function hideTypingIndicator() {
  if (typingLabelTimer) { clearInterval(typingLabelTimer); typingLabelTimer = null; }
  const typing = document.getElementById('typingIndicator');
  if (typing) typing.remove();
  if (typeof window.petSyncTyping === 'function') window.petSyncTyping(false);
}

// 有内置回复的场景：抽字卡的比例
const HYBRID_TEXT_CARD_RATE = 0.7;       // 通用兜底
const HYBRID_INTERACT_CARD_RATE = 0.5;   // 我发起的互动：五五开
const HYBRID_MUSIC_CARD_RATE = 0.6;      // 推荐歌曲：字卡略多
// 他主动发起、我接受/拒绝后的后续：70% 内置、30% 主字卡。
const INTERACT_RESULT_CARD_RATE = 0.3;

// 2G 网络：进入文字回复分支后，内置慢网短句与字卡库的混合比例。
// 55% 说“卡死了”这类话，45% 正常抽字卡；拍一拍、音乐、礼物等事件仍按原概率触发。
const SLOW_NETWORK_BUILTIN_RATE = 0.55;
const SLOW_NETWORK_REPLIES = [
  '卡死了',
  '卡死了，消息转了半天',
  '网太差了，刚刚那条才发出去',
  '我这边卡得不行',
  '等一下，我网络好慢',
  '消息一直转圈',
  '刚发出去，卡死了',
  '这网慢得我想砸手机'
];

// 网络从 2G 恢复后，可能补一句“刚才太卡了”。有冷却，避免来回切换时刷屏。
const NETWORK_RECOVERY_REPLIES = [
  '刚才太卡了，现在终于好了',
  '刚刚网络卡死了，现在好了',
  '终于不卡了',
  '刚才一直转圈，现在恢复了',
  '网终于好了，刚才消息都发不出去',
  '卡了半天，现在能好好说话了'
];
const NETWORK_RECOVERY_CHANCE = 0.65;
const NETWORK_RECOVERY_COOLDOWN = 90000;
const NETWORK_RECOVERY_MIN_MS = 10000;

// 从自己的字卡里抽一条回复（互动、推荐歌曲的“混合模式”共用）
// 返回 false 表示字卡库为空，调用方可以退回固定内置回复。
function sendRandomTextCardReply(opts) {
  const options = opts || {};
  const textCards = contents.filter(item => item && item.type === 'text' && item.val && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(item)));
  if (!textCards.length) return false;

  let quote = null;
  const quoteChance = options.quoteChance == null ? 0.2 : options.quoteChance;
  if (Math.random() < quoteChance) {
    const recent = chatHistory.slice(-20).filter(m => m.role === 'me' && m.type === 'text' && m.content);
    if (recent.length) {
      const target = recent[Math.floor(Math.random() * recent.length)];
      quote = { sender: chatSettings.myName, text: target.content.val, time: target.time };
    }
  }

  const picked = textCards[Math.floor(Math.random() * textCards.length)];
  if (typeof boostMoodFromCard === 'function') boostMoodFromCard(picked);
  let text = String(picked.val);
  const emojis = contents.filter(item => item && item.type === 'emoji' && item.val);
  if (emojis.length && Math.random() < 0.3) {
    text += ' ' + emojis[Math.floor(Math.random() * emojis.length)].val;
  }
  sendMessage({ val: text, autoReply: options.autoReply === true, cardId: picked.id }, 'text', false, quote);
  return true;
}

let lastEmptyCardPromptAt = 0;
function promptEmptyCardLibrary() {
  const now = Date.now();
  if (now - lastEmptyCardPromptAt < 15000) return;
  lastEmptyCardPromptAt = now;
  if (typeof showConfirm === 'function') {
    showConfirm('字卡库为空', '请进入「自定义回复」添加字卡。是否现在前往？', () => {
      const btn = document.getElementById('menuCards');
      if (btn) btn.click();
    });
  } else if (typeof showToast === 'function') {
    showToast('字卡库为空，请进入自定义回复添加字卡');
  }
}

// 随机回复分两层：
// 1. 字卡库 75%：主字卡 75%、拍一拍 15%、表情包 10%
//    主字卡仍然占绝对大头，拍一拍其次，表情包再次。
// 2. 特殊互动 25%：红包/礼物/转账 30%、肢体互动 25%、小游戏 15%、音乐 15%、主动选择 15%
const RANDOM_CARD_LIBRARY_CHANCE = 0.75;
const RANDOM_CARD_TEXT_RATIO = 0.75;
const RANDOM_CARD_PAT_RATIO = 0.15;
const RANDOM_CARD_IMAGE_RATIO = 0.10;
const RANDOM_SPECIAL_MONEY_RATIO = 0.20;
const RANDOM_SPECIAL_INTERACT_RATIO = 0.25;
const RANDOM_SPECIAL_GAME_RATIO = 0.15;
const RANDOM_SPECIAL_MUSIC_RATIO = 0.15;
const RANDOM_SPECIAL_CHOICE_RATIO = 0.15;
const RANDOM_MUSIC_INVITE_RATIO = 0.35; // 音乐事件中 35% 是邀请
const INCOMING_INTERACT_COOLDOWN = 5 * 60 * 1000;
const IMAGE_SVG_SHARE = 0.25; // 图片事件里约 25% 用内置 SVG，其余用本地上传的表情/图片
const MUSIC_EVENT_COOLDOWN = 8 * 60 * 1000;
let lastIncomingInteractAt = 0;

function sendRandomInteractionInvite() {
  if (typeof interactLibrary === 'undefined' || !Array.isArray(interactLibrary) || !interactLibrary.length) return false;
  const now = Date.now();
  if (now - lastIncomingInteractAt < INCOMING_INTERACT_COOLDOWN) return false;
  const pending = chatHistory.slice(-12).some(m => m && m.role === 'other' && m.type === 'interact' && m.content && !m.content.isOpened);
  if (pending) return false;
  const it = interactLibrary[Math.floor(Math.random() * interactLibrary.length)];
  if (!it || !it.name) return false;
  lastIncomingInteractAt = now;
  sendMessage({
    name: it.name,
    icon: it.icon || '💞',
    val: '想要' + it.name,
    isOpened: false,
    interact: true
  }, 'interact', false);
  return true;
}

function hasRecentMusicEvent() {
  const cutoff = Date.now() - MUSIC_EVENT_COOLDOWN;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || !m.time) continue;
    if (m.time < cutoff) break;
    // 只分享歌词的卡片不占用可播放歌曲的冷却。
    if (m.type === 'musicshare' && m.content && m.content.noPlay) continue;
    if (m.type === 'musicshare' || m.type === 'musicinvite') return true;
  }
  return false;
}

function sendSlowNetworkBuiltinReply() {
  let line = SLOW_NETWORK_REPLIES[Math.floor(Math.random() * SLOW_NETWORK_REPLIES.length)];
  // 慢网已经够烦了，偶尔带一个无奈 emoji。
  if (Math.random() < 0.3) {
    line += ' ' + (Math.random() < 0.5 ? '😮‍💨' : '😤');
  }
  sendMessage(line, 'text', false);
}

// 网络从 2G 恢复后调用；是否真的发由 router.js 判断冷却和时长。
function sendNetworkRecoveryLine() {
  let line = NETWORK_RECOVERY_REPLIES[Math.floor(Math.random() * NETWORK_RECOVERY_REPLIES.length)];
  if (Math.random() < 0.35) {
    line += ' ' + (Math.random() < 0.5 ? '😮‍💨' : '🥺');
  }
  sendMessage(line, 'text', false);
}

function randomReplyQuote() {
  if (Math.random() >= 0.2) return null;
  const recentMyMsgs = chatHistory.slice(-20).filter(m => m.role === 'me' && m.type === 'text');
  if (!recentMyMsgs.length) return null;
  const target = recentMyMsgs[Math.floor(Math.random() * recentMyMsgs.length)];
  return { sender: chatSettings.myName, text: target.content.val, time: target.time };
}

function sendRandomMusicReply() {
  // 可播放音乐 8 分钟内只出现一次，纯歌词分享不受限。
  const canPlayable = !hasRecentMusicEvent();
  const shareOnly = typeof pickShareOnlySong === 'function' ? pickShareOnlySong() : null;
  if (shareOnly && (!canPlayable || Math.random() < 0.45)) {
    sendMessage({
      name: shareOnly.title,
      artist: shareOnly.artist,
      lyric: shareOnly.lyric || '',
      noPlay: true,
      val: shareOnly.title
    }, 'musicshare', false);
    return true;
  }
  if (canPlayable && typeof pickRandomSong === 'function') {
    const song = pickRandomSong();
    if (song) {
      if (Math.random() >= RANDOM_MUSIC_INVITE_RATIO) {
        const notes = ['这首好听，听听看', '今天的单曲循环', '歌词写得很像我们', '心情不好就听这个', '突然想到你，就发你了'];
        sendMessage({
          name: song.title,
          artist: song.artist,
          val: song.title,
          note: notes[Math.floor(Math.random() * notes.length)]
        }, 'musicshare', false);
      } else {
        // 有时候只是想和你一起听歌，不指定哪一首
        const name = Math.random() < 0.5 ? song.title : '';
        sendMessage({ name, artist: song.artist }, 'musicinvite', false);
      }
      return true;
    }
  }
  return false;
}

const MONEY_COOLDOWN_WINDOW = 10 * 60 * 1000;
const MONEY_COOLDOWN_RATES = [0, 0.35, 0.65, 0.85, 0.95];

function recentMoneyEventCount() {
  const cutoff = Date.now() - MONEY_COOLDOWN_WINDOW;
  return (Array.isArray(chatHistory) ? chatHistory : []).filter(m =>
    m && m.time > cutoff && (m.type === 'gift' || m.type === 'redpacket' || m.type === 'transfer')).length;
}

function sendRandomMoneyReply() {
  // 10 分钟内每多一次钱包事件，本次降级成普通回复的概率就提高；超过 10 分钟重新从 0 计数。
  const recent = recentMoneyEventCount();
  const downgrade = MONEY_COOLDOWN_RATES[Math.min(recent, MONEY_COOLDOWN_RATES.length - 1)];
  if (Math.random() < downgrade) return false;
  // 送礼 50% / 红包 30% / 转账 20%：礼物略降，转账稍微多一点
  const tr = Math.random();
  const t = tr < 0.50 ? 'gift' : (tr < 0.80 ? 'redpacket' : 'transfer');
  if (t === 'gift') {
    const g = (typeof pickRandomGift === 'function') ? pickRandomGift() : null;
    if (g) {
      sendMessage({ name: g.name, icon: g.icon, price: g.price, val: `送了你${g.name}` }, 'gift', false);
    } else {
      sendMessage({ name: '神秘礼物', val: '送了你神秘礼物' }, 'gift', false);
    }
  } else if (t === 'redpacket') {
    sendMessage(typeof randomMoneyPayload === 'function' ? randomMoneyPayload('redpacket') : { amount: '52.00', note: '给你个小红包' }, 'redpacket', false);
  } else {
    sendMessage(typeof randomMoneyPayload === 'function' ? randomMoneyPayload('transfer') : { amount: '520.00', note: '拿去花' }, 'transfer', false);
  }
  return true;
}

function sendRandomImageReply(quote) {
  const canSvg = typeof sendRandomSvgImage === 'function';
  const preferSvg = canSvg && Math.random() < IMAGE_SVG_SHARE;
  if (preferSvg && sendRandomSvgImage({ quote })) return true;
  const imageCards = contents.filter(item => item.type === 'image');
  if (imageCards.length > 0) {
    sendMessage(imageCards[Math.floor(Math.random() * imageCards.length)].val, 'image', false, quote);
    return true;
  }
  return false;
}

function pickRandomTextCard() {
  const textCards = contents.filter(item => item.type === 'text' && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(item)));
  return textCards.length ? textCards[Math.floor(Math.random() * textCards.length)] : null;
}

function sendRandomTextReply(preparedCard) {
  const quote = randomReplyQuote();
  // 2G：文字回复不再全部抽字卡，先按比例说一句“卡死了”这类慢网短句。
  if (typeof getOtherNetworkMode === 'function' && getOtherNetworkMode() === '2G' &&
      Math.random() < SLOW_NETWORK_BUILTIN_RATE) {
    sendSlowNetworkBuiltinReply();
    return true;
  }
  const pickedCard = preparedCard || pickRandomTextCard();
  if (!pickedCard) { promptEmptyCardLibrary(); return true; }
  // 他抽到带"吃醋/嫉妒"或"亲密"标签的字卡时，接下来一段时间的心情会往那边偏
  if (typeof boostMoodFromCard === 'function') boostMoodFromCard(pickedCard);
  let replyText = pickedCard.val;
  const emojis = contents.filter(item => item.type === 'emoji');
  if (emojis.length > 0 && Math.random() < 0.3) {
    const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)].val;
    replyText = replyText + ' ' + randomEmoji;
  }
  sendMessage({ val: replyText, cardId: pickedCard.id }, 'text', false, quote);
  return true;
}

// 先在开始等待时定好这次走哪个大库；文字库会在等待期间持续重抽。
function buildReplyPlan() {
  if (Math.random() < RANDOM_CARD_LIBRARY_CHANCE) {
    const r = Math.random();
    if (r < RANDOM_CARD_TEXT_RATIO) return { kind: 'text', card: pickRandomTextCard() };
    if (r < RANDOM_CARD_TEXT_RATIO + RANDOM_CARD_PAT_RATIO) return { kind: 'pat' };
    return { kind: 'image' };
  }
  const s = Math.random();
  let cursor = RANDOM_SPECIAL_MONEY_RATIO;
  if (s < cursor) return { kind: 'money' };
  cursor += RANDOM_SPECIAL_INTERACT_RATIO;
  if (s < cursor) return { kind: 'interact' };
  cursor += RANDOM_SPECIAL_GAME_RATIO;
  if (s < cursor) return { kind: 'game' };
  cursor += RANDOM_SPECIAL_MUSIC_RATIO;
  if (s < cursor) return { kind: 'music' };
  cursor += RANDOM_SPECIAL_CHOICE_RATIO;
  if (s < cursor) return { kind: 'choice' };
  return { kind: 'text', card: pickRandomTextCard() };
}

function executeReplyPlan(plan) {
  if (!plan) { randomReply(); return; }
  if (plan.kind === 'text') { sendRandomTextReply(plan.card); return; }
  if (plan.kind === 'pat') { triggerPat(false); return; }
  if (plan.kind === 'image') {
    if (sendRandomImageReply(randomReplyQuote())) return;
    sendRandomTextReply(plan.card);
    return;
  }
  if (plan.kind === 'money') {
    if (!sendRandomMoneyReply()) sendRandomTextReply(plan.card);
    return;
  }
  if (plan.kind === 'interact' && sendRandomInteractionInvite()) return;
  if (plan.kind === 'game' && typeof sendRandomGameInvite === 'function' && sendRandomGameInvite()) return;
  if (plan.kind === 'music' && sendRandomMusicReply()) return;
  if (plan.kind === 'choice' && typeof sendProactiveChoice === 'function' && sendProactiveChoice(false)) return;
  sendRandomTextReply(plan.card);
}

function randomReply() {
  // 离线时不能从在线回复池里抽；改成离线自动回复并安排回来。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
    if (typeof sendOfflineAutoReply === 'function') sendOfflineAutoReply();
    if (typeof scheduleOfflineReturn === 'function') scheduleOfflineReturn();
    return;
  }

  // 第一层：字卡库。主字卡占大头，拍一拍其次，表情包再次。
  if (Math.random() < RANDOM_CARD_LIBRARY_CHANCE) {
    const r = Math.random();
    if (r < RANDOM_CARD_TEXT_RATIO) {
      sendRandomTextReply();
      return;
    }
    if (r < RANDOM_CARD_TEXT_RATIO + RANDOM_CARD_PAT_RATIO) {
      triggerPat(false);
      return;
    }
    if (sendRandomImageReply(randomReplyQuote())) return;
    sendRandomTextReply();
    return;
  }

  // 第二层：没抽到字卡库，才进入特殊互动；特殊互动内部再按大小分配。
  const s = Math.random();
  let cursor = RANDOM_SPECIAL_MONEY_RATIO;
  if (s < cursor) {
    if (!sendRandomMoneyReply()) sendRandomTextReply();
    return;
  }

  cursor += RANDOM_SPECIAL_INTERACT_RATIO;
  if (s < cursor) {
    if (sendRandomInteractionInvite()) return;
    sendRandomTextReply();
    return;
  }

  cursor += RANDOM_SPECIAL_GAME_RATIO;
  if (s < cursor) {
    if (typeof sendRandomGameInvite === 'function' && sendRandomGameInvite()) return;
    sendRandomTextReply();
    return;
  }

  cursor += RANDOM_SPECIAL_MUSIC_RATIO;
  if (s < cursor) {
    if (sendRandomMusicReply()) return;
    sendRandomTextReply();
    return;
  }

  cursor += RANDOM_SPECIAL_CHOICE_RATIO;
  if (s < cursor) {
    if (typeof sendProactiveChoice === 'function' && sendProactiveChoice(false)) return;
    sendRandomTextReply();
    return;
  }

  sendRandomTextReply();
}

// 离线自动回复：80% 内置句，20% 抽字卡库；都带 [自动回复] 标记。
const OFFLINE_AUTO_REPLIES = [
  '你要好好吃饭',
  '喝水了吗？记得多喝水',
  '睡不够就好好休息',
  '我马上就会回来了',
  '正在朝你飞奔而来...',
  '转人工'
];
const OFFLINE_AUTO_REPLY_DELAY = 2000;

function sendOfflineAutoReply() {
  if (typeof getOtherStatusMain !== 'function' || getOtherStatusMain() !== '离线') return;
  if (Math.random() < 0.2 && typeof sendRandomTextCardReply === 'function' &&
      sendRandomTextCardReply({ quoteChance: 0.08, autoReply: true })) return;
  const line = OFFLINE_AUTO_REPLIES[Math.floor(Math.random() * OFFLINE_AUTO_REPLIES.length)];
  sendMessage({ val: line, autoReply: true }, 'text', false);
}

// 你越主动找他（消息、互动、电话），他越容易提前上线；增幅有上限。
function noteOfflineNudge(weight) {
  window.__offlineNudges = Math.max(0, (window.__offlineNudges || 0) + (weight || 1));
}
function whenOtherOnline(callback, pollMs, maxMs) {
  const start = Date.now();
  const step = pollMs || 1500;
  const limit = maxMs || 15 * 60000;
  (function tick() {
    if (typeof getOtherStatusMain !== 'function' || getOtherStatusMain() !== '离线') { callback(); return; }
    if (Date.now() - start < limit) setTimeout(tick, step);
  })();
}

// 离线期间攒下的互动/邀请/选择卡，上线后按队列一条一条回应，避免同时弹出。
let onlineReplyQueue = [];
let onlineReplyBusy = false;
let onlineReplyBusySince = 0;
let onlineReplyDrainTimer = null;

function enqueueOnlineReply(task, priority) {
  if (typeof task !== 'function') return;
  if (priority) onlineReplyQueue.unshift(task);
  else onlineReplyQueue.push(task);
  drainOnlineReplyQueue();
}

function drainOnlineReplyQueue() {
  if (onlineReplyBusy || !onlineReplyQueue.length) return;
  const offline = typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线';
  const inCall = typeof callWidget !== 'undefined' && callWidget && callWidget.style.display === 'flex';
  if (offline || window.__offlineReturnGate || inCall) {
    if (onlineReplyDrainTimer) return;
    onlineReplyDrainTimer = setTimeout(() => {
      onlineReplyDrainTimer = null;
      drainOnlineReplyQueue();
    }, 1200);
    return;
  }
  onlineReplyBusy = true;
  onlineReplyBusySince = Date.now();
  const task = onlineReplyQueue.shift();
  try { task(); } catch (e) { console.error('[online-reply-queue]', e); }
  setTimeout(() => {
    onlineReplyBusy = false;
    onlineReplyBusySince = 0;
    drainOnlineReplyQueue();
  }, 1800 + Math.random() * 1600);
}

// 防止某次异常/后台挂起把互动队列永久卡住：超时后主动解锁再继续。
setInterval(() => {
  const now = Date.now();
  if (window.__offlineReturnGate && now - (window.__offlineReturnGateAt || 0) > 12000) {
    window.__offlineReturnGate = false;
    window.__offlineReturnGateAt = 0;
  }
  if (onlineReplyBusy && onlineReplyBusySince && now - onlineReplyBusySince > 15000) {
    onlineReplyBusy = false;
    onlineReplyBusySince = 0;
  }
  drainOnlineReplyQueue();
}, 5000);
function completeOfflineReturn() {
  if (typeof getOtherStatusMain !== 'function' || getOtherStatusMain() !== '离线') return;
  const reason = window.__offlineReason || 'generic';
  const streak = (typeof countMyMessageStreak === 'function') ? countMyMessageStreak() : 0;
  if (typeof moodAfterOfflineReturn === 'function') moodAfterOfflineReturn(streak);
  const pickLine = (typeof pickOfflineReturnLine === 'function') ? pickOfflineReturnLine : null;
  let line = pickLine ? pickLine(reason) : '';
  if (!line) {
    const lines = (typeof offlineReplyLines !== 'undefined' && offlineReplyLines.length) ? offlineReplyLines : ['刚看到消息！怎么啦'];
    line = lines[Math.floor(Math.random() * lines.length)];
  }
  const offlineCall = (typeof takeOfflineCallNote === 'function') ? takeOfflineCallNote() : null;
  const offlineCallLine = (offlineCall && typeof offlineCallNoteLine === 'function')
    ? offlineCallNoteLine(offlineCall) : '';
  window.__offlineReturnGate = true;
  window.__offlineReturnGateAt = Date.now();
  const gateAt = window.__offlineReturnGateAt;
  // 即使后面的发送/情绪逻辑抛错，也要把互动队列放出来。
  setTimeout(() => {
    if (window.__offlineReturnGateAt !== gateAt) return;
    window.__offlineReturnGate = false;
    window.__offlineReturnGateAt = 0;
    if (typeof drainOnlineReplyQueue === 'function') drainOnlineReplyQueue();
  }, 8000);
  if (typeof setOtherOnline === 'function') setOtherOnline();
  window.__offlineReason = '';
  markMyMessagesRead();
  if (Math.random() < 0.55) line += ' ' + (Math.random() < 0.5 ? '😭' : '🥺');
  sendMessage(line, 'text', false);
  setTimeout(() => {
    window.__offlineReturnGate = false;
    window.__offlineReturnGateAt = 0;
    if (offlineCallLine && typeof enqueueOnlineReply === 'function') {
      enqueueOnlineReply(() => sendMessage(offlineCallLine, 'text', false), true);
    }
    if (typeof drainOnlineReplyQueue === 'function') drainOnlineReplyQueue();
  }, 1800 + Math.random() * 1200);
  setTimeout(() => {
    // 有攒下来的互动时，先按队列一条条读，不再额外插一条随机回复。
    if (window.__offlineReturnGate) return;
    if (typeof onlineReplyQueue !== 'undefined' && onlineReplyQueue.length) return;
    randomReply();
  }, 1200 + Math.random() * 1500);
}
function scheduleOfflineReturn() {
  if (typeof getOtherStatusMain !== 'function' || getOtherStatusMain() !== '离线') return;
  const nudges = window.__offlineNudges || 0;
  // 最多把 90–240 秒缩短约 35%，仍然保留等待感。
  const reduction = Math.min(0.35, nudges * 0.05);
  const delay = Math.max(30000, (90000 + Math.random() * 150000) * (1 - reduction));
  const due = Date.now() + delay;
  if (offlineReturnTimer && due >= offlineReturnDue) return;
  if (offlineReturnTimer) clearTimeout(offlineReturnTimer);
  offlineReturnDue = due;
  offlineReturnTimer = setTimeout(() => {
    offlineReturnTimer = null;
    offlineReturnDue = 0;
    completeOfflineReturn();
  }, delay);
}
function resetOfflineReturnState() {
  if (offlineReturnTimer) { clearTimeout(offlineReturnTimer); offlineReturnTimer = null; }
  offlineReturnDue = 0;
  window.__offlineNudges = 0;
}

// 正在等待发出的普通回复数量；互动回复要排在它们后面，不能把回复吞掉。
let pendingReplyCount = 0;

function waitForPendingReplies(callback, maxWaitMs) {
  const started = Date.now();
  const limit = maxWaitMs || 20000;
  const tick = () => {
    if (pendingReplyCount <= 0 || Date.now() - started >= limit) {
      callback();
      return;
    }
    setTimeout(tick, 250);
  };
  tick();
}

// 处理正在输入的延迟
function simulateReplyWithDelay() {
  // 对方离线时：先固定几秒自动回复，再过一阵才真正回来。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
    if (offlineAutoReplyTimer) clearTimeout(offlineAutoReplyTimer);
    offlineAutoReplyTimer = setTimeout(() => {
      offlineAutoReplyTimer = null;
      sendOfflineAutoReply();
    }, OFFLINE_AUTO_REPLY_DELAY);

    noteOfflineNudge(1);
    scheduleOfflineReturn();
    return;
  }
  const delay = getRandomDelay(true);
  const typingOn = chatSettings.showTyping !== false;
  const plan = buildReplyPlan();
  pendingReplyCount++;
  let spinTimer = null;
  if (plan && plan.kind === 'text') {
    // 在等待期间持续在文字字卡库里重抽，时间到才停止并发送最后抽到的一张。
    spinTimer = setInterval(() => {
      const next = pickRandomTextCard();
      if (next) plan.card = next;
    }, 360);
  }
  if (chatSettings.readReceipts === true) {
    const typingAt = typingOn ? Math.min(1000, delay / 2) : delay;
    setTimeout(markMyMessagesRead, Math.max(0, typingAt - 500));
  }
  if (delay > 2000 && typingOn) {
    setTimeout(() => showTypingIndicator(null, false), Math.min(1000, delay / 2));
    setTimeout(() => {
      if (spinTimer) { clearInterval(spinTimer); spinTimer = null; }
      if (plan && plan.kind === 'text') {
        const last = pickRandomTextCard();
        if (last) plan.card = last;
      }
      pendingReplyCount = Math.max(0, pendingReplyCount - 1);
      if (pendingReplyCount <= 0) hideTypingIndicator();
      executeReplyPlan(plan);
    }, delay);
  } else {
    setTimeout(() => {
      if (spinTimer) { clearInterval(spinTimer); spinTimer = null; }
      pendingReplyCount = Math.max(0, pendingReplyCount - 1);
      if (pendingReplyCount <= 0) hideTypingIndicator();
      executeReplyPlan(plan);
    }, delay);
  }
}

// ===== 在线自动回复：一个周期内随机分布 N 条 =====
// 周期从最后一条人类消息开始；周期内任何一方发消息都会取消剩下的并重新计时。
let autoCycleTimers = [];
let autoCycleSeq = 0;

function autoReplyMaxFor(minutes) {
  const m = Number(minutes) || 0;
  if (m <= 0) return 0;
  if (m <= 5) return 3;
  if (m <= 10) return 4;
  if (m <= 20) return 6;
  if (m <= 30) return 8;
  return 10;
}

function autoReplyEffectiveCount() {
  const max = autoReplyMaxFor(chatSettings.autoReplyTime);
  if (!max) return 0;
  return Math.max(1, Math.min(Number(chatSettings.autoReplyCount) || 1, max));
}

function autoCyclePlan(intervalMs, count) {
  const first = Math.max(15000, Math.min(intervalMs * 0.4, intervalMs - 15000));
  const rest = Math.max(0, intervalMs - first);
  const gapMin = intervalMs <= 5 * 60000 ? 45000
    : intervalMs <= 10 * 60000 ? 60000
    : intervalMs <= 30 * 60000 ? 90000 : 150000;
  const offsets = [];
  for (let i = 0; i < count; i++) {
    let off = first + (count > 1 ? rest * (i / (count - 1)) : 0);
    if (i > 0) off = Math.max(off, offsets[i - 1] + gapMin);
    const jitter = Math.min(45000, (rest / Math.max(1, count)) * 0.25);
    off += (Math.random() - 0.5) * jitter;
    offsets.push(Math.max(5000, off));
  }
  return offsets;
}

function clearAutoCycle() {
  autoCycleTimers.forEach(t => clearTimeout(t));
  autoCycleTimers = [];
  autoCycleSeq++;
}

function scheduleAutoCycle() {
  clearAutoCycle();
  const intervalMin = Number(chatSettings.autoReplyTime) || 0;
  const count = autoReplyEffectiveCount();
  if (intervalMin <= 0 || count <= 0) return;
  const seq = autoCycleSeq;
  const offsets = autoCyclePlan(intervalMin * 60000, count);
  offsets.forEach((off, i) => {
    const timer = setTimeout(() => {
      if (seq !== autoCycleSeq) return;
      if (document.hidden) return;
      sendAutoMessage(i === offsets.length - 1);
    }, off);
    autoCycleTimers.push(timer);
  });
}

function sendAutoMessage(isLast) {
  if (window.__autoMsgSending) return;
  // 陪着我 / 睡前模式期间暂停在线自动消息。
  if (window.__companionOpen || window.__sleepPendingFrom) return;
  // 他离线时绝不走在线自动消息；离线回复由原来的 sendOfflineAutoReply 负责。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
  // 离线归来的门槛期内不要插在线自动消息，避免打乱原来的补写顺序。
  if (window.__offlineReturnGate) return;
  window.__autoMsgSending = true;
  const canType = !document.hidden &&
    (typeof pendingReplyCount === 'undefined' || pendingReplyCount <= 0) &&
    !document.getElementById('typingIndicator');
  const doSend = () => {
    try {
      let ok = false;
      if (typeof sendRandomTextCardReply === 'function') {
        ok = sendRandomTextCardReply({ quoteChance: 0.05 });
      }
      if (!ok) {
        const pool = (typeof offlineReplyLines !== 'undefined' && offlineReplyLines.length)
          ? offlineReplyLines : ['在忙什么？'];
        sendMessage(pool[Math.floor(Math.random() * pool.length)], 'text', false);
      }
    } finally {
      window.__autoMsgSending = false;
      if (isLast) {
        clearAutoCycle();
        scheduleAutoCycle();
      }
    }
  };
  if (canType) {
    showTypingIndicator(null, false);
    setTimeout(() => {
      hideTypingIndicator();
      doSend();
    }, 5000 + Math.random() * 7000);
  } else {
    doSend();
  }
}

// 补一轮：手机短时间息屏回来用，条数按当前设置，消息之间隔几秒。
function autoReplyCatchUpRound() {
  const count = autoReplyEffectiveCount();
  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      if (document.hidden) return;
      sendAutoMessage(i === count - 1);
    }, i * 9000);
  }
}

setTimeout(() => { if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle(); }, 3000);

// ===== 个性签名：进站概率换一条，之后 15~30 分钟大概率换 =====
let signatureTimer = null;

function pickDifferentSignature() {
  const lib = (typeof signatureLibrary !== 'undefined' && signatureLibrary) ? signatureLibrary : [];
  if (!lib.length) return '';
  const pool = lib.filter(s => s && s.val && s.val !== chatSettings.signature);
  const list = pool.length ? pool : lib;
  const item = list[Math.floor(Math.random() * list.length)];
  return item && item.val ? item.val : '';
}

function changeSignatureNow() {
  const next = pickDifferentSignature();
  if (!next || next === chatSettings.signature) return false;
  chatSettings.signature = next;
  saveAllData();
  const sigEl = document.getElementById('signatureBar');
  if (sigEl && sigEl.classList.contains('lyric-bubble')) {
    if (typeof savedSignatureText !== 'undefined') savedSignatureText = next;
  } else {
    applyChatSettings();
  }
  return true;
}

function scheduleSignatureChange(delayMs) {
  if (signatureTimer) clearTimeout(signatureTimer);
  const base = Math.max(15, Number(chatSettings.sigTimer) || 15);
  const wait = (typeof delayMs === 'number') ? delayMs : (base + Math.random() * base) * 60000;
  signatureTimer = setTimeout(() => {
    if (Math.random() < 0.85) {
      changeSignatureNow();
      scheduleSignatureChange();
    } else {
      // 偶尔这一次不换，5~10 分钟后再试
      scheduleSignatureChange((5 + Math.random() * 5) * 60000);
    }
  }, wait);
}

// 进站：40% 概率先换一条
setTimeout(() => {
  if (Math.random() < 0.4) changeSignatureNow();
}, 1600);
scheduleSignatureChange();

const sendBtn = document.getElementById('sendBtn');
if(sendBtn) sendBtn.onclick = () => {
  const text = msgInput.value.trim(); if (!text) return;
  sendMessage(text, 'text', true, currentQuote);
  msgInput.value = '';
  chatInputGrow();
  chatLongClose(false);
  if (chatLongText) chatLongText.value = '';
  try { localStorage.removeItem(CHAT_DRAFT_KEY); } catch (e) {}
  currentQuote = null;
  document.getElementById('quotePreview').style.display = 'none';
  closePanels(); simulateReplyWithDelay();
};
if (msgInput) {
  msgInput.addEventListener('input', () => {
    chatInputGrow();
    saveChatDraft();
    if (chatLongEditor && chatLongEditor.classList.contains('show') && chatLongText) chatLongText.value = msgInput.value;
  });
  chatInputGrow();
}
if (chatExpandBtn) {
  chatExpandBtn.addEventListener('pointerdown', e => e.stopPropagation());
  chatExpandBtn.onclick = e => {
    e.preventDefault();
    e.stopPropagation();
    chatLongOpen();
  };
}
if (chatLongText) chatLongText.oninput = () => {
  if (chatLongSyncTimer) clearTimeout(chatLongSyncTimer);
  chatLongSyncTimer = setTimeout(() => {
    chatLongSyncTimer = null;
    chatLongSyncToMain();
  }, 70);
};
const chatLongCloseBtn = document.getElementById('chatLongClose');
if (chatLongCloseBtn) chatLongCloseBtn.onclick = () => chatLongClose(true);
const chatLongSendBtn = document.getElementById('chatLongSend');
if (chatLongSendBtn) chatLongSendBtn.onclick = () => {
  if (chatLongText) msgInput.value = chatLongText.value;
  chatInputGrow();
  chatLongClose(false);
  if (sendBtn) sendBtn.click();
};
// 💌 让他主动发消息：按设置条数逐条发，每条都重新抽一次回复延迟。
// 后一条从前一条发完后 1 秒才开始计时，避免同一次点击里的消息挤成一团。
let proactiveReplyRemaining = 0;
function runProactiveReplyBatch() {
  if (proactiveReplyRemaining <= 0) return;
  const delay = getRandomDelay(false);
  const typingOn = chatSettings.showTyping !== false;
  const plan = buildReplyPlan();
  pendingReplyCount++;
  let spinTimer = null;
  if (plan && plan.kind === 'text') {
    spinTimer = setInterval(() => {
      const next = pickRandomTextCard();
      if (next) plan.card = next;
    }, 360);
  }
  if (typingOn && delay > 2000) {
    setTimeout(() => showTypingIndicator(null, false), Math.min(1000, delay / 2));
  }
  setTimeout(() => {
    if (spinTimer) { clearInterval(spinTimer); spinTimer = null; }
    if (plan && plan.kind === 'text') {
      const last = pickRandomTextCard();
      if (last) plan.card = last;
    }
    pendingReplyCount = Math.max(0, pendingReplyCount - 1);
    if (pendingReplyCount <= 0) hideTypingIndicator();
    lastInteractionTime = Date.now();
    executeReplyPlan(plan);
    proactiveReplyRemaining--;
    if (proactiveReplyRemaining > 0) {
      setTimeout(runProactiveReplyBatch, 1000);
    }
  }, delay);
}
const proactiveBtn = document.getElementById('proactiveBtn');
if(proactiveBtn) proactiveBtn.onclick = () => {
  if (proactiveReplyRemaining > 0) {
    showToast('他还在发消息，等一等');
    return;
  }
  lastInteractionTime = Date.now();
  proactiveReplyRemaining = Math.max(1, Math.min(5, Number(chatSettings.replyCount) || 1));
  runProactiveReplyBatch();
};
if(msgInput) msgInput.onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendBtn.click();
  }
};

function closePanels() { const tp = document.getElementById('toolPanel'); const sp = document.getElementById('stickerPanel'); if(tp) tp.classList.remove('show'); if(sp) sp.classList.remove('show'); }
const pageChatEl = document.getElementById('pageChat');
if(pageChatEl) pageChatEl.addEventListener('click', (e) => { if (!e.target.closest('.inputbar') && !e.target.closest('.tool-panel') && !e.target.closest('.sticker-panel') && !e.target.closest('.call-widget') && !e.target.closest('.bubble')) closePanels(); });

document.addEventListener('click', (e) => {
  if (window._suppressNextClick) { window._suppressNextClick = false; return; }
  const menu = document.getElementById('bubbleMenu');
  if (menu && menu.classList.contains('show') && !menu.contains(e.target)) hideBubbleMenu();
});

(function bindBubbleMenu() {
  const quoteBtn = document.getElementById('bubbleQuoteBtn');
  const favoriteBtn = document.getElementById('bubbleFavoriteBtn');
  const copyBtn = document.getElementById('bubbleCopyBtn');
  const delBtn = document.getElementById('bubbleDeleteBtn');
  const cancelDel = document.getElementById('cancelDeleteBubble');
  const confirmDel = document.getElementById('confirmDeleteBubble');

  const multiBtn = document.getElementById('bubbleMultiBtn');
  if (multiBtn) multiBtn.onclick = (e) => {
    e.stopPropagation();
    const ctx = bubbleMenuCtx;
    if (!ctx) return;
    hideBubbleMenu();
    chatMultiStart(ctx);
  };

  if (quoteBtn) quoteBtn.onclick = (e) => {
    e.stopPropagation();
    const ctx = bubbleMenuCtx;
    if (!ctx) return;
    startQuote(ctx.content, ctx.isMe ? chatSettings.myName : chatSettings.otherName, getQuoteDisplayText(ctx.content, ctx.type), ctx.time);
    hideBubbleMenu();
  };

  if (favoriteBtn) favoriteBtn.onclick = (e) => {
    e.stopPropagation();
    const ctx = bubbleMenuCtx;
    if (!ctx) return;
    if (typeof toggleFavorite === 'function') toggleFavorite(ctx);
    hideBubbleMenu();
  };

  if (copyBtn) copyBtn.onclick = (e) => {
    e.stopPropagation();
    const ctx = bubbleMenuCtx;
    if (!ctx) return;
    copyTextToClipboard(getCopyText(ctx.content, ctx.type)).then(() => {
      showToast('已复制');
    }).catch(() => {
      showToast('复制失败，请长按文字手动复制');
    });
    hideBubbleMenu();
  };

  const bindMusicCopy = (id, getValue, label) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.onclick = (e) => {
      e.stopPropagation();
      const ctx = bubbleMenuCtx;
      if (!ctx || !ctx.content) return;
      const value = String(getValue(ctx.content) || '');
      copyTextToClipboard(value).then(() => showToast(label)).catch(() => showToast('复制失败'));
      hideBubbleMenu();
    };
  };
  bindMusicCopy('bubbleCopySongBtn', c => c.name, '已复制歌名');
  bindMusicCopy('bubbleCopyArtistBtn', c => c.artist, '已复制作者');
  bindMusicCopy('bubbleCopyLyricBtn', c => c.lyric, '已复制歌词');

  if (delBtn) delBtn.onclick = (e) => {
    e.stopPropagation();
    if (!bubbleMenuCtx) return;
    const menu = document.getElementById('bubbleMenu');
    if (menu) menu.classList.remove('show');
    document.getElementById('deleteBubbleModal').classList.add('show');
  };

  if (cancelDel) cancelDel.onclick = () => {
    document.getElementById('deleteBubbleModal').classList.remove('show');
    bubbleMenuCtx = null;
  };

  if (confirmDel) confirmDel.onclick = () => {
    const ctx = bubbleMenuCtx;
    document.getElementById('deleteBubbleModal').classList.remove('show');
    if (ctx) {
      const idx = chatHistory.findIndex(m => m.time === ctx.time && m.role === (ctx.isMe ? 'me' : 'other'));
      if (idx > -1) { chatHistory.splice(idx, 1); window.__skipHistoryMerge = true; saveAllData(); }
      if (ctx.rowEl && ctx.rowEl.parentNode) ctx.rowEl.remove();
      showToast('已删除');
    }
    bubbleMenuCtx = null;
  };
})();

(function bindChatMultiBar() {
  const copy = document.getElementById('chatMultiCopy');
  const favorite = document.getElementById('chatMultiFavorite');
  const memory = document.getElementById('chatMultiMemory');
  const cancel = document.getElementById('chatMultiCancel');
  if (copy) copy.onclick = chatMultiCopySelected;
  if (favorite) favorite.onclick = chatMultiFavoriteSelected;
  if (memory) memory.onclick = chatMultiToMemory;
  if (cancel) cancel.onclick = chatMultiCancel;
  document.querySelectorAll('.chat-multi-actions button[data-tip]').forEach(btn => {
    let timer = null;
    const hide = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      btn.classList.remove('tip-show');
    };
    btn.addEventListener('pointerdown', () => {
      hide();
      timer = setTimeout(() => btn.classList.add('tip-show'), 380);
    });
    btn.addEventListener('pointerup', hide);
    btn.addEventListener('pointerleave', hide);
    btn.addEventListener('pointercancel', hide);
  });
})();