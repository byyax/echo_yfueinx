// ===== 收藏与歌词本 =====
// 收藏只保存一条消息的快照/引用，不复制原图数据；原消息删除后显示占位。
const FAVORITES_KEY = 'echo_favorites';
let favorites = [];
try {
  const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
  if (Array.isArray(saved)) favorites = saved;
} catch (e) {}

let currentFavoriteTab = 'all';
const expandedChatFavorites = new Set();
const refreshedCardFavorites = new Set();

function favEscape(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function saveFavorites() {
  try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)); } catch (e) {}
  updateFavoriteBadge();
}

function favoriteKey(role, time, type) {
  return `${role}|${time}|${type}`;
}

function findFavorite(role, time, type) {
  const key = favoriteKey(role, time, type);
  return favorites.find(f => favoriteKey(f.role, f.time, f.type) === key) || null;
}

function favoriteCount() {
  return favorites.length;
}

function updateFavoriteBadge() {
  // 收藏不再显示红点/数量角标；信箱才保留未读提示。
  const card = document.getElementById('menuFavorites');
  if (!card) return;
  const badge = card.querySelector('.manager-badge');
  if (badge) badge.remove();
}

function adjacentMessage(ctx, dir) {
  if (!Array.isArray(chatHistory)) return null;
  const role = ctx.isMe ? 'me' : 'other';
  const idx = chatHistory.findIndex(m => m && m.time === ctx.time && m.role === role && m.type === ctx.type);
  if (idx < 0) return null;
  const m = chatHistory[idx + dir];
  if (!m || m.role !== role) return null;
  if (Math.abs((m.time || 0) - (ctx.time || 0)) > 2 * 60 * 1000) return null;
  return m;
}

function imageSource(msg) {
  const val = msg && msg.content && msg.content.val ? msg.content.val : '';
  return /^data:/i.test(val) ? '' : val;
}

function favoriteSnapshot(ctx) {
  const raw = ctx.content;
  const c = (typeof raw === 'string') ? { val: raw } : (raw || {});
  const role = ctx.isMe ? 'me' : 'other';
  const base = {
    id: 'fav_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    role,
    time: ctx.time,
    sourceTime: ctx.time,
    type: ctx.type,
    createdAt: Date.now(),
    note: ''
  };

  if (ctx.type === 'musicshare' && c.noPlay && (c.lyric || c.name)) {
    return Object.assign(base, {
      kind: 'lyric',
      name: c.name || '',
      artist: c.artist || '',
      lyric: c.lyric || '',
      text: c.lyric || c.name || ''
    });
  }

  if (ctx.type === 'image') {
    const val = c.val || '';
    const next = adjacentMessage(ctx, 1);
    const paired = (next && next.type === 'text' && next.content && next.content.val)
      ? String(next.content.val)
      : '';
    return Object.assign(base, {
      kind: 'image',
      text: c.caption || c.text || paired || '图片',
      caption: c.caption || paired || '',
      image: /^data:/i.test(val) ? '' : val,
      hasMediaData: /^data:/i.test(val)
    });
  }

  if (ctx.type === 'gift') {
    return Object.assign(base, {
      kind: 'text',
      text: c.name || c.val || '礼物',
      sub: c.price ? `¥${c.price}` : ''
    });
  }
  if (ctx.type === 'redpacket' || ctx.type === 'transfer') {
    return Object.assign(base, {
      kind: 'text',
      text: c.note || (ctx.type === 'redpacket' ? '红包' : '转账'),
      sub: c.amount ? `¥${c.amount}` : ''
    });
  }
  if (ctx.type === 'location') {
    return Object.assign(base, { kind: 'text', text: c.val || '位置' });
  }
  if (ctx.type === 'interact') {
    return Object.assign(base, { kind: 'text', text: c.val || c.name || '互动' });
  }
  if (ctx.type === 'call') {
    return Object.assign(base, { kind: 'text', text: c.val || '通话' });
  }
  // 收藏文字时，如果紧挨着上一条是他发的图片，就把图片一起绑定进来。
  const prev = adjacentMessage(ctx, -1);
  if (prev && prev.type === 'image') {
    const prevContent = prev.content || {};
    return Object.assign(base, {
      kind: 'image',
      text: c.val || c.name || c.note || '',
      caption: c.val || '',
      image: imageSource(prev),
      imageTime: prev.time,
      imageRole: prev.role,
      hasMediaData: /^data:/i.test(String(prevContent.val || '')),
      bound: true
    });
  }
  return Object.assign(base, {
    kind: 'text',
    text: c.val || c.name || c.note || ''
  });
}

function toggleFavorite(ctx) {
  if (!ctx || !ctx.time) return;
  const role = ctx.isMe ? 'me' : 'other';
  const existing = findFavorite(role, ctx.time, ctx.type);
  if (existing) {
    favorites = favorites.filter(f => f !== existing);
    saveFavorites();
    renderFavoritesPage();
    showToast('已取消收藏');
    return;
  }
  const fav = favoriteSnapshot(ctx);
  if (!fav.text && !fav.image && !fav.name) {
    showToast('这条内容没有可收藏的文字');
    return;
  }
  favorites.unshift(fav);
  saveFavorites();
  renderFavoritesPage();
  showToast(fav.kind === 'lyric' ? '已收藏这句歌词' : '已收藏');
}

function resolveFavoriteMedia(f) {
  if (f.image) return f.image;
  const time = f.imageTime || f.time;
  const role = f.imageRole || f.role;
  const msg = Array.isArray(chatHistory)
    ? chatHistory.find(m => m && m.time === time && m.role === role && m.type === 'image')
    : null;
  return msg && msg.content && msg.content.val ? msg.content.val : '';
}

function resolveFavoriteChatMedia(m) {
  if (!m) return '';
  if (m.image) return m.image;
  const msg = Array.isArray(chatHistory)
    ? chatHistory.find(x => x && x.time === m.time && x.role === m.role && x.type === 'image')
    : null;
  return msg && msg.content && msg.content.val ? msg.content.val : '';
}

function favoriteChatPreview(f) {
  const list = Array.isArray(f.messages) ? f.messages : [];
  const expanded = expandedChatFavorites.has(f.id);
  let shown = expanded ? list : list.slice(0, 2);
  if (!expanded && list.length > 2) {
    const last = list[list.length - 1];
    if (shown.length && shown.every(m => m.role === shown[0].role) && last.role !== shown[0].role) {
      shown = shown.concat([{ __ellipsis: true }, last]);
    }
  }
  const rows = shown.map(m => {
    if (m.__ellipsis) return '<div class="fav-chat-ellipsis">···</div>';
    const isMe = m.role === 'me';
    const who = isMe ? (chatSettings.myName || '我') : (chatSettings.otherName || '他');
    const src = resolveFavoriteChatMedia(m);
    const img = src ? `<img class="fav-chat-img" src="${favEscape(src)}" alt="">` : '';
    const text = favEscape(m.text || '').replace(/\n/g, '<br>');
    const quote = m.quoteText
      ? `<span class="fav-chat-quote">${favEscape((m.quoteSender ? m.quoteSender + '：' : '') + m.quoteText)}</span>`
      : '';
    return `<div class="fav-chatline${isMe ? ' me' : ''}">
      <span class="fav-chat-avatar">${favoriteAvatar({ role: m.role })}</span>
      <div class="fav-chat-content">
        <div class="fav-chatmeta">${favEscape(who)} · ${favEscape(getTimeStr(m.time))}</div>
        <div class="fav-chatbubble">${quote}${text}${img || (m.hasMediaData ? '<span class="fav-chat-missing">[图片]</span>' : '')}</div>
      </div>
    </div>`;
  }).join('');
  const toggle = list.length > 2
    ? `<button type="button" class="fav-chat-toggle" data-fav-chat-toggle="${favEscape(f.id)}">${expanded ? '收起' : `展开全部 ${list.length} 条`}</button>`
    : '';
  return `<div class="fav-chatlog${expanded ? ' is-expanded' : ''}">${rows}${toggle}</div>`;
}

function favoritePreview(f) {
  const quoteOpen = '<span class="fav-qmark">“</span>';
  const quoteClose = '<span class="fav-qmark close">”</span>';
  if (f.kind === 'chat') return favoriteChatPreview(f);
  if (f.kind === 'lyric') {
    return `<div class="fav-quote">${quoteOpen}${favEscape(f.lyric || f.text)}${quoteClose}</div>
      <div class="fav-sub">${favEscape(f.name || '')}${f.artist ? ' · ' + favEscape(f.artist) : ''}</div>`;
  }
  if (f.kind === 'image') {
    const src = resolveFavoriteMedia(f);
    const caption = f.caption || (f.text && f.text !== '图片' ? f.text : '');
    const img = src
      ? `<img class="fav-image" src="${favEscape(src)}" alt="">`
      : '<div class="fav-missing">原图已删除</div>';
    return img + (caption ? `<div class="fav-caption">${favEscape(caption)}</div>` : '');
  }
  if (f.kind === 'card') {
    const img = f.image
      ? `<img class="fav-image fav-card-image" src="${favEscape(f.image)}" alt="" data-fav-open-card="${favEscape(f.id)}">`
      : '<div class="fav-missing">贺卡图片已丢失</div>';
    return img + `<div class="fav-sub">${favEscape(f.text || '纪念日')}${f.sub ? ' · ' + favEscape(f.sub) : ''}</div>`;
  }
  return `<div class="fav-quote">${quoteOpen}${favEscape(f.text || '')}${quoteClose}</div>
    ${f.sub ? `<div class="fav-sub">${favEscape(f.sub)}</div>` : ''}`;
}

function favoriteSourceLabel(f) {
  if (f.kind === 'lyric') return '歌词';
  if (f.kind === 'image') return '图片';
  if (f.kind === 'card') return '纪念日贺卡';
  if (f.kind === 'chat') return `聊天记录 · ${(f.messages || []).length} 条`;
  if (f.role === 'me') return '我发的';
  return '他发的';
}

function favoriteAvatar(f) {
  if (f && f.kind === 'chat') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h15v10H9l-4.5 3.8z"/><path d="M8 9.2h8M8 12.2h5"/></svg>';
  }
  if (f && f.kind === 'card') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/><path d="M12 15.3s-3.2-1.9-3.2-4.2a1.9 1.9 0 0 1 3.2-1.3 1.9 1.9 0 0 1 3.2 1.3c0 2.3-3.2 4.2-3.2 4.2z"/></svg>';
  }
  const isMe = f.role === 'me';
  const src = isMe ? (chatSettings.myAvatar || '') : (chatSettings.otherAvatar || '');
  const name = isMe ? (chatSettings.myName || '我') : (chatSettings.otherName || '他');
  if (src) return `<img src="${favEscape(src)}" alt="">`;
  if (!isMe) return '<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">';
  return `<span>${favEscape(String(name).charAt(0))}</span>`;
}

function favoriteCardSourceItem(f) {
  if (!f || typeof calendarAnniversaries !== 'function') return null;
  const items = calendarAnniversaries();
  if (f.anniversaryId) {
    const hit = items.find(x => x && x.id === f.anniversaryId);
    if (hit) return hit;
  }
  const dateMatch = String(f.sub || '').match(/(\d{1,2})月(\d{1,2})日/);
  return items.find(x => x && String(x.name || '') === String(f.text || '') &&
    (!dateMatch || (Number(x.month) === Number(dateMatch[1]) && Number(x.day) === Number(dateMatch[2])))) || null;
}

async function refreshFavoriteCardImage(f) {
  if (!f || f.kind !== 'card' || typeof anniversaryCardCanvas !== 'function') return;
  const item = favoriteCardSourceItem(f);
  if (!item) return;
  const canvas = await anniversaryCardCanvas(true, item, 'favorite');
  if (!canvas) return;
  f.image = canvas.toDataURL('image/png');
  f.anniversaryId = item.id || f.anniversaryId || '';
  saveFavorites();
  const img = document.querySelector(`[data-fav-open-card="${f.id}"]`);
  if (img) img.src = f.image;
}

function openFavoriteCard(f) {
  if (!f) return;
  const item = f.anniversaryId && typeof calendarAnniversaries === 'function'
    ? calendarAnniversaries().find(x => x && x.id === f.anniversaryId)
    : null;
  if (item && typeof showAnniversaryPopup === 'function') {
    showAnniversaryPopup(item, true);
    return;
  }
  if (f.image) {
    const img = document.getElementById('previewImg');
    if (img) img.src = f.image;
    const modal = document.getElementById('imagePreviewModal');
    if (modal) modal.classList.add('show');
  }
}

function renderFavoritesPage() {
  const list = document.getElementById('favoritesList');
  if (!list) return;
  const tab = currentFavoriteTab;
  const rows = favorites.filter(f => {
    if (tab === 'lyric') return f.kind === 'lyric';
    if (tab === 'image') return f.kind === 'image';
    if (tab === 'card') return f.kind === 'card';
    if (tab === 'chat') return f.kind === 'chat';
    if (tab === 'text') return f.kind !== 'lyric' && f.kind !== 'image' && f.kind !== 'card' && f.kind !== 'chat';
    return true;
  });
  const counts = {
    all: favorites.length,
    text: favorites.filter(f => f.kind !== 'lyric' && f.kind !== 'image' && f.kind !== 'card' && f.kind !== 'chat').length,
    image: favorites.filter(f => f.kind === 'image').length,
    lyric: favorites.filter(f => f.kind === 'lyric').length,
    card: favorites.filter(f => f.kind === 'card').length,
    chat: favorites.filter(f => f.kind === 'chat').length
  };
  document.querySelectorAll('[data-favtab]').forEach(btn => {
    const key = btn.dataset.favtab || 'all';
    if (!btn.dataset.label) btn.dataset.label = btn.textContent.trim();
    btn.textContent = btn.dataset.label + (counts[key] ? ' ' + counts[key] : '');
    btn.classList.toggle('active', key === tab);
  });
  if (!rows.length) {
    const empty = tab === 'lyric' ? '还没有收藏歌词。'
      : tab === 'image' ? '还没有收藏图片。'
      : tab === 'card' ? '还没有收藏贺卡。纪念日当天打开贺卡，点右上角下载按钮里的「收进收藏」。'
      : tab === 'chat' ? '还没有收藏聊天记录。长按消息进入多选，再点星星。'
      : tab === 'text' ? '还没有收藏文字。'
      : '还没有收藏。长按聊天里的文字、图片或歌词卡，点「收藏」。';
    list.innerHTML = `<div class="fav-empty">${empty}</div>`;
    return;
  }
  list.innerHTML = rows.map(f => {
    const date = new Date(f.sourceTime || f.time || f.createdAt);
    const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    return `<div class="fav-card fav-kind-${favEscape(f.kind || 'text')}" data-fav-id="${favEscape(f.id)}">
      <div class="fav-avatar">${favoriteAvatar(f)}</div>
      <div class="fav-main">
        <div class="fav-head"><span class="fav-source">${favoriteSourceLabel(f)}</span><span class="fav-date">${dateStr}</span></div>
        <div class="fav-body">${favoritePreview(f)}</div>
        <textarea class="fav-note" data-fav-note="${favEscape(f.id)}" rows="2" placeholder="写一句备注...">${favEscape(f.note || '')}</textarea>
        <div class="fav-actions">
          ${f.kind === 'card' ? `<button class="btn-small-outline" data-fav-open-card="${favEscape(f.id)}">查看贺卡</button>` : ''}
          <button class="btn-small-outline danger" data-fav-del="${favEscape(f.id)}">取消收藏</button>
        </div>
      </div>
    </div>`;
  }).join('');

  list.querySelectorAll('[data-fav-note]').forEach(el => {
    el.oninput = () => {
      const f = favorites.find(x => x.id === el.dataset.favNote);
      if (!f) return;
      f.note = el.value;
      saveFavorites();
    };
  });
  list.querySelectorAll('[data-fav-open-card]').forEach(el => {
    el.onclick = e => {
      e.stopPropagation();
      openFavoriteCard(favorites.find(x => x.id === el.dataset.favOpenCard));
    };
  });
  rows.filter(f => f.kind === 'card' && !refreshedCardFavorites.has(f.id)).forEach(f => {
    refreshedCardFavorites.add(f.id);
    refreshFavoriteCardImage(f).catch(() => {});
  });
  list.querySelectorAll('[data-fav-chat-toggle]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.favChatToggle;
      if (expandedChatFavorites.has(id)) expandedChatFavorites.delete(id);
      else expandedChatFavorites.add(id);
      renderFavoritesPage();
    };
  });
  list.querySelectorAll('[data-fav-del]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.favDel;
      const f = favorites.find(x => x.id === id);
      if (!f) return;
      showConfirm('取消收藏', '确定取消这条收藏和备注吗？', () => {
        favorites = favorites.filter(x => x.id !== id);
        saveFavorites();
        renderFavoritesPage();
        showToast('已取消收藏');
      });
    };
  });
}

let favoritesReturnPage = 'pageManager';

function openFavoritesPage(focusId, returnPage) {
  favoritesReturnPage = returnPage === 'pageChat' ? 'pageChat' : 'pageManager';
  if (typeof switchPage === 'function') switchPage('pageFavorites');
  const page = document.getElementById('pageFavorites');
  if (page) page.scrollTop = 0;
  currentFavoriteTab = 'all';
  if (focusId) expandedChatFavorites.add(focusId);
  renderFavoritesPage();
  if (!focusId) return;
  setTimeout(() => {
    const card = document.querySelector(`[data-fav-id="${focusId}"]`);
    if (!card) return;
    const list = document.getElementById('favoritesList');
    if (list) {
      const listRect = list.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      list.scrollTo({
        top: Math.max(0, list.scrollTop + cardRect.top - listRect.top - 12),
        behavior: 'smooth'
      });
    } else {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    card.classList.add('fav-focus');
    setTimeout(() => card.classList.remove('fav-focus'), 1600);
  }, 80);
}

function bindFavoritesPage() {
  document.querySelectorAll('[data-favtab]').forEach(btn => {
    btn.onclick = () => {
      currentFavoriteTab = btn.dataset.favtab || 'all';
      renderFavoritesPage();
    };
  });
  const back = document.getElementById('backFromFavorites');
  if (back) back.onclick = () => switchPage(favoritesReturnPage === 'pageChat' ? 'pageChat' : 'pageManager');
  updateFavoriteBadge();
}
bindFavoritesPage();

// 数据管理用
function exportFavorites() { return favorites.slice(); }
function importFavorites(arr) {
  if (!Array.isArray(arr)) return;
  favorites = arr.filter(Boolean);
  saveFavorites();
  renderFavoritesPage();
}
function clearFavorites() {
  favorites = [];
  saveFavorites();
  renderFavoritesPage();
}

window.exportFavorites = exportFavorites;
window.importFavorites = importFavorites;
window.clearFavorites = clearFavorites;
