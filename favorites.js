// ===== 收藏与歌词本 =====
// 收藏只保存一条消息的快照/引用，不复制原图数据；原消息删除后显示占位。
const FAVORITES_KEY = 'echo_favorites';
let favorites = [];
try {
  const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
  if (Array.isArray(saved)) favorites = saved;
} catch (e) {}

let currentFavoriteTab = 'all';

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

function favoritePreview(f) {
  const quoteOpen = '<span class="fav-qmark">“</span>';
  const quoteClose = '<span class="fav-qmark close">”</span>';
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
  return `<div class="fav-quote">${quoteOpen}${favEscape(f.text || '')}${quoteClose}</div>
    ${f.sub ? `<div class="fav-sub">${favEscape(f.sub)}</div>` : ''}`;
}

function favoriteSourceLabel(f) {
  if (f.kind === 'lyric') return '歌词';
  if (f.kind === 'image') return '图片';
  if (f.role === 'me') return '我发的';
  return '他发的';
}

function favoriteAvatar(f) {
  const isMe = f.role === 'me';
  const src = isMe ? (chatSettings.myAvatar || '') : (chatSettings.otherAvatar || '');
  const name = isMe ? (chatSettings.myName || '我') : (chatSettings.otherName || '他');
  if (src) return `<img src="${favEscape(src)}" alt="">`;
  if (!isMe) return '<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">';
  return `<span>${favEscape(String(name).charAt(0))}</span>`;
}

function renderFavoritesPage() {
  const list = document.getElementById('favoritesList');
  if (!list) return;
  const tab = currentFavoriteTab;
  const rows = favorites.filter(f => {
    if (tab === 'lyric') return f.kind === 'lyric';
    if (tab === 'image') return f.kind === 'image';
    if (tab === 'text') return f.kind !== 'lyric' && f.kind !== 'image';
    return true;
  });
  const counts = {
    all: favorites.length,
    text: favorites.filter(f => f.kind !== 'lyric' && f.kind !== 'image').length,
    image: favorites.filter(f => f.kind === 'image').length,
    lyric: favorites.filter(f => f.kind === 'lyric').length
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
      : tab === 'text' ? '还没有收藏文字。'
      : '还没有收藏。长按聊天里的文字、图片或歌词卡，点「收藏」。';
    list.innerHTML = `<div class="fav-empty">${empty}</div>`;
    return;
  }
  list.innerHTML = rows.map(f => {
    const date = new Date(f.createdAt || f.time);
    const dateStr = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    return `<div class="fav-card fav-kind-${favEscape(f.kind || 'text')}" data-fav-id="${favEscape(f.id)}">
      <div class="fav-avatar">${favoriteAvatar(f)}</div>
      <div class="fav-main">
        <div class="fav-head"><span class="fav-source">${favoriteSourceLabel(f)}</span><span class="fav-date">${dateStr}</span></div>
        <div class="fav-body">${favoritePreview(f)}</div>
        <textarea class="fav-note" data-fav-note="${favEscape(f.id)}" rows="2" placeholder="写一句备注...">${favEscape(f.note || '')}</textarea>
        <div class="fav-actions"><button class="btn-small-outline danger" data-fav-del="${favEscape(f.id)}">取消收藏</button></div>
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

function openFavoritesPage() {
  if (typeof switchPage === 'function') switchPage('pageFavorites');
  currentFavoriteTab = 'all';
  renderFavoritesPage();
}

function bindFavoritesPage() {
  document.querySelectorAll('[data-favtab]').forEach(btn => {
    btn.onclick = () => {
      currentFavoriteTab = btn.dataset.favtab || 'all';
      renderFavoritesPage();
    };
  });
  const back = document.getElementById('backFromFavorites');
  if (back) back.onclick = () => switchPage('pageManager');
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
