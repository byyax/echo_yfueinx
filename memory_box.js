// ===== 回忆盲盒：他抽一张旧回忆，你拆开 =====
const MEMORY_BOX_SEEN_KEY = 'echo_memory_box_seen';
const MEMORY_BOX_NEXT_KEY = 'echo_memory_box_next';
const MEMORY_BOX_SEEN_MAX = 20;
const MEMORY_BOX_UNOPENED_GRACE = 7 * 86400000;

function memoryBoxSeen() {
  try {
    const list = JSON.parse(localStorage.getItem(MEMORY_BOX_SEEN_KEY) || '[]');
    return Array.isArray(list) ? list.slice(-MEMORY_BOX_SEEN_MAX) : [];
  } catch (e) { return []; }
}

function memoryBoxRemember(key) {
  const list = memoryBoxSeen().filter(x => x !== key);
  list.push(key);
  try { localStorage.setItem(MEMORY_BOX_SEEN_KEY, JSON.stringify(list.slice(-MEMORY_BOX_SEEN_MAX))); } catch (e) {}
}

function memoryBoxHasWords(value) {
  return /[一-龥A-Za-z0-9]/.test(String(value == null ? '' : value));
}

function memoryBoxContentHash(value) {
  const full = typeof value === 'string' ? value : JSON.stringify(value || {});
  const text = full.length > 4000
    ? full.slice(0, 2000) + full.slice(-2000) + ':' + full.length
    : full;
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function memoryBoxDate(time) {
  const d = new Date(time || Date.now());
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

function memoryBoxHtmlText(html) {
  const box = document.createElement('div');
  box.innerHTML = String(html || '');
  return String(box.textContent || '').replace(/\s+/g, ' ').trim();
}

function memoryBoxMemoryContent(entry) {
  let text = String(entry && entry.text || '').trim();
  const images = [];
  const addImage = src => {
    const value = String(src || '');
    if (value && !images.includes(value)) images.push(value);
  };
  if (entry) {
    addImage(entry.image);
    addImage(entry.cover);
  }
  const page = entry && entry.page;
  // 纪念日收进回忆录后会被包装成一页 HTML，里面有按钮和重复文字；
  // 这里直接用回忆录条目本身的标题/正文/封面，不再从 HTML 里抠字。
  if (page && !entry.anniversaryId) {
    (Array.isArray(page.rows) ? page.rows : []).forEach(row => {
      (Array.isArray(row && row.cells) ? row.cells : []).forEach(cell => {
        if (!cell || cell.hidden) return;
        if (cell.type === 'text') {
          const value = memoryBoxHtmlText(cell.html);
          if (value) text = text ? text + '\n' + value : value;
        } else if (cell.type === 'photo') {
          (Array.isArray(cell.photos) ? cell.photos : []).forEach(photo => {
            if (photo && !photo.hidden) addImage(photo.src);
          });
        }
      });
    });
  }
  return { text, images };
}

function memoryBoxMemoryChatHtml(entry) {
  const rows = entry && entry.page && Array.isArray(entry.page.rows) ? entry.page.rows : [];
  for (const row of rows) {
    for (const cell of (Array.isArray(row && row.cells) ? row.cells : [])) {
      if (!cell || cell.type !== 'text' || cell.hidden) continue;
      if (!String(cell.html || '').includes('mem-chat-log')) continue;
      const holder = document.createElement('div');
      holder.innerHTML = String(cell.html || '');
      const log = holder.querySelector('.mem-chat-log');
      if (log) return log.outerHTML;
    }
  }
  return '';
}

function memoryBoxMemoryScore(entry) {
  const content = memoryBoxMemoryContent(entry);
  let score = content.text.length + content.images.length * 600;
  const rows = entry && entry.page && Array.isArray(entry.page.rows) ? entry.page.rows : [];
  rows.forEach(row => {
    (Array.isArray(row && row.cells) ? row.cells : []).forEach(cell => {
      if (!cell || cell.hidden) return;
      if (cell.type === 'text') {
        score += String(cell.html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length;
      }
      if (cell.type === 'photo') score += (Array.isArray(cell.photos) ? cell.photos.length : 0) * 600;
    });
  });
  return score;
}

function memoryBoxCandidates(ignoreSeen) {
  const seen = ignoreSeen ? null : new Set(memoryBoxSeen());
  const cutoff = Date.now() - 7 * 86400000;
  const chats = [];
  (Array.isArray(chatHistory) ? chatHistory : []).forEach(m => {
    if (!m || !m.time || m.time > cutoff || !m.content) return;
    if (m.role !== 'me' && m.role !== 'other') return;
    if (['text', 'image', 'musicshare', 'gift'].includes(m.type)) {
      if (m.type === 'text' && !memoryBoxHasWords(m.content.val)) return;
      const hash = memoryBoxContentHash(m.content);
      chats.push({
        kind: 'chat',
        key: 'chat:' + m.time + ':' + hash,
        time: m.time,
        role: m.role,
        type: m.type,
        hash
      });
    }
  });
  const memoryMap = new Map();
  (typeof memoryBookEntries === 'function' ? memoryBookEntries() : []).forEach(e => {
    if (!e) return;
    const content = memoryBoxMemoryContent(e);
    if (!memoryBoxHasWords(content.text) && !content.images.length) return;
    const key = e.anniversaryId ? 'anniv:' + e.anniversaryId : 'mem:' + e.id;
    const score = memoryBoxMemoryScore(e);
    const old = memoryMap.get(key);
    if (!old || score > old.score) memoryMap.set(key, { key, entry: e, score });
  });
  const mems = [...memoryMap.values()]
    .map(item => ({ kind: 'memory', key: 'mem:' + item.entry.id, memId: item.entry.id }));
  const favs = (typeof favorites !== 'undefined' && Array.isArray(favorites) ? favorites : [])
    .filter(f => f && ['text', 'lyric', 'image', 'card', 'chat'].includes(f.kind || 'text'))
    .filter(f => ['image', 'card', 'chat'].includes(f.kind) || memoryBoxHasWords(f.kind === 'lyric' ? (f.lyric || f.text) : f.text))
    .map(f => ({ kind: 'favorite', key: 'fav:' + f.id, favId: f.id }));
  return {
    chat: chats.filter(x => !seen || !seen.has(x.key)),
    memory: mems.filter(x => !seen || !seen.has(x.key)),
    favorite: favs.filter(x => !seen || !seen.has(x.key))
  };
}

function memoryBoxPickItem(force, kind) {
  const pool = memoryBoxCandidates(!!force);
  const groups = [
    { items: pool.chat, weight: 70, kind: 'chat' },
    { items: pool.memory, weight: 15, kind: 'memory' },
    { items: pool.favorite, weight: 15, kind: 'favorite' }
  ].filter(g => g.items.length && (!kind || g.kind === kind));
  if (!groups.length) return null;
  let total = groups.reduce((s, g) => s + g.weight, 0);
  let roll = Math.random() * total;
  for (const g of groups) {
    roll -= g.weight;
    if (roll <= 0) return g.items[Math.floor(Math.random() * g.items.length)];
  }
  return groups[0].items[0];
}

function memoryBoxChatLine(m) {
  if (!m || !m.content) return null;
  const c = m.content;
  let text = '';
  let image = '';
  if (m.type === 'text') text = String(c.val || '').trim();
  else if (m.type === 'image') image = String(c.val || '');
  else if (m.type === 'musicshare') text = '分享了一首歌《' + String(c.name || '') + '》';
  else if (m.type === 'gift') text = '送了一个礼物：' + String(c.name || '礼物');
  if (!text && !image) return null;
  return { who: m.role === 'me' ? '你' : '他', text, image, isMe: m.role === 'me' };
}

function memoryBoxChatExcerpt(anchor) {
  const all = (Array.isArray(chatHistory) ? chatHistory : []).filter(m =>
    m && m.time && m.content && (m.role === 'me' || m.role === 'other'));
  const index = all.findIndex(m => m === anchor || (m.time === anchor.time && m.content === anchor.content));
  if (index < 0) return [];
  const lines = [];
  for (let i = Math.max(0, index - 2); i <= Math.min(all.length - 1, index + 2); i++) {
    const m = all[i];
    if (Math.abs(m.time - anchor.time) > 30 * 60000) continue;
    const line = memoryBoxChatLine(m);
    if (!line) continue;
    line.anchor = m === anchor || (m.time === anchor.time && m.content === anchor.content);
    lines.push(line);
  }
  return lines;
}

function memoryBoxDateKey(key) {
  const parts = String(key || '').split('-');
  if (parts.length < 3) return '';
  return Number(parts[1]) + '月' + Number(parts[2]) + '日';
}

function memoryBoxResolve(item) {
  if (!item) return null;
  if (item.kind === 'chat') {
    const m = (Array.isArray(chatHistory) ? chatHistory : []).find(x => x && x.time === item.time && x.content &&
      (!item.role || x.role === item.role) &&
      (!item.type || x.type === item.type) &&
      (!item.hash || memoryBoxContentHash(x.content) === item.hash));
    if (!m) return null;
    const lines = memoryBoxChatExcerpt(m);
    if (!lines.length) return null;
    return {
      kind: 'chat',
      when: memoryBoxDate(m.time),
      head: `他翻到了 ${memoryBoxDate(m.time)} 的一段聊天`,
      lines,
      time: m.time
    };
  }
  if (item.kind === 'memory') {
    const e = (typeof memoryBookEntries === 'function' ? memoryBookEntries() : []).find(x => x && x.id === item.memId);
    if (!e) return null;
    const when = memoryBoxDateKey(e.date);
    const content = memoryBoxMemoryContent(e);
    if (!memoryBoxHasWords(content.text) && !content.images.length) return null;
    const chatHtml = memoryBoxMemoryChatHtml(e);
    return {
      kind: 'memory',
      when,
      head: when ? `他从回忆录里翻到 ${when} 的一页` : '他从回忆录里翻到一页',
      title: chatHtml ? '' : String(e.title || ''),
      emoji: String(e.emoji || ''),
      anniversary: !!e.anniversaryId,
      text: chatHtml ? '' : content.text,
      images: chatHtml ? [] : content.images,
      chatHtml,
      memId: e.id
    };
  }
  if (item.kind === 'favorite') {
    const f = (typeof favorites !== 'undefined' && Array.isArray(favorites) ? favorites : []).find(x => x && x.id === item.favId);
    if (!f) return null;
    const date = memoryBoxDate(f.time);
    if (f.kind === 'chat') {
      const lines = (Array.isArray(f.messages) ? f.messages : []).map(m => {
        if (!m) return null;
        const isMe = m.role === 'me';
        const quote = m.quoteText ? '「' + String(m.quoteText) + '」\n' : '';
        const text = quote + String(m.text || '').trim();
        const image = String((typeof resolveFavoriteChatMedia === 'function' ? resolveFavoriteChatMedia(m) : '') || m.image || '');
        if (!text && !image) return null;
        return { who: isMe ? '你' : '他', text, image, isMe };
      }).filter(Boolean);
      if (lines.length) {
        return { kind: 'favorite', when: date, head: `他翻到了你收藏的 ${date} 一段聊天`, lines, favId: f.id };
      }
    }
    const kindLabel = f.kind === 'lyric' ? '一段歌词' : (f.kind === 'image' ? '一张图' : (f.kind === 'card' ? '一张贺卡' : '一段'));
    return {
      kind: 'favorite',
      when: date,
      head: `他翻到了你收藏的 ${date} ${kindLabel}`,
      who: '他翻到了你收藏的',
      text: f.kind === 'lyric' ? String(f.lyric || f.text || '') : String(f.text || ''),
      images: (f.kind === 'image' || f.kind === 'card')
        ? [String((typeof resolveFavoriteMedia === 'function' ? resolveFavoriteMedia(f) : '') || f.image || f.src || '')].filter(Boolean)
        : [],
      favId: f.id
    };
  }
  return null;
}

function memoryBoxAvatarEl(isMe) {
  const box = document.createElement('span');
  box.className = 'memorybox-avatar' + (isMe ? ' is-me' : '');
  const settings = typeof chatSettings !== 'undefined' && chatSettings ? chatSettings : {};
  const url = isMe ? settings.myAvatar : settings.otherAvatar;
  if (url) {
    const img = document.createElement('img');
    img.src = url;
    img.alt = '';
    box.appendChild(img);
  } else if (!isMe) {
    const img = document.createElement('img');
    img.src = 'icons/icon-heart-192.png';
    img.className = 'default-heart-avatar';
    img.alt = '';
    box.appendChild(img);
  } else {
    box.textContent = String(settings.myName || '我').charAt(0);
  }
  return box;
}

function memoryBoxRenderInto(host, content) {
  if (!host) return;
  const item = memoryBoxResolve(content.item);
  host.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'memorybox-card' + (content.opened ? ' is-open' : '');
  if (!content.opened) {
    const sealEmoji = content.item && content.item.kind === 'memory' ? '📖'
      : (content.item && content.item.kind === 'favorite' ? '💝' : '💬');
    card.innerHTML = `<div class="memorybox-shine"></div>
      <div class="memorybox-cardicon"><span>${sealEmoji}</span></div>
      <div class="memorybox-title">他翻到了一点以前的东西</div>
      <div class="memorybox-sub">拆开看看</div>
      <div class="memorybox-tag">MEMORY BOX</div>`;
    card.onclick = () => {
      content.opened = true;
      if (typeof saveAllData === 'function') saveAllData();
      memoryBoxRenderInto(host, content);
    };
  } else if (!item) {
    card.innerHTML = `<div class="memorybox-open-head">这条回忆找不到了</div>`;
  } else {
    const head = document.createElement('div');
    head.className = 'memorybox-open-head';
    head.textContent = item.head || '他翻到了一点以前的东西';
    card.appendChild(head);
    const body = document.createElement('div');
    body.className = 'memorybox-content';
    if (item.lines && item.lines.length) {
      body.classList.add('is-lines');
      item.lines.forEach(line => {
        const row = document.createElement('div');
        row.className = 'memorybox-line' + (line.isMe ? ' is-me' : '') + (line.anchor ? ' is-anchor' : '');
        row.appendChild(memoryBoxAvatarEl(line.isMe));
        const bubble = document.createElement('span');
        bubble.className = 'memorybox-line-bubble';
        if (line.image) {
          const img = document.createElement('img');
          img.className = 'memorybox-line-img';
          img.src = line.image;
          img.alt = '';
          img.loading = 'lazy';
          img.onclick = (e) => {
            e.stopPropagation();
            document.getElementById('previewImg').src = line.image;
            document.getElementById('imagePreviewModal').classList.add('show');
          };
          bubble.appendChild(img);
        } else {
          bubble.textContent = line.text;
        }
        row.appendChild(bubble);
        body.appendChild(row);
      });
    } else if (item.chatHtml) {
      body.classList.add('is-page-chat');
      body.innerHTML = item.chatHtml;
    } else {
      if (item.anniversary) {
        const badge = document.createElement('div');
        badge.className = 'memorybox-mem-badge';
        badge.textContent = '纪念日卡片';
        body.appendChild(badge);
      }
      if (item.title) {
        const title = document.createElement('div');
        title.className = 'memorybox-mem-title';
        title.textContent = (item.emoji ? item.emoji + ' ' : '') + item.title;
        body.appendChild(title);
      }
      if (item.text) body.appendChild(document.createTextNode(item.text));
      const images = [];
      (Array.isArray(item.images) ? item.images : []).forEach(src => {
        if (src && !images.includes(src)) images.push(src);
      });
      if (item.image && !images.includes(item.image)) images.push(item.image);
      if (images.length) {
        const gallery = document.createElement('div');
        gallery.className = 'memorybox-gallery' + (images.length === 1 ? ' is-single' : '');
        images.forEach(src => {
          const img = document.createElement('img');
          img.src = src;
          img.alt = '';
          img.loading = 'lazy';
          img.onclick = (e) => {
            e.stopPropagation();
            document.getElementById('previewImg').src = src;
            document.getElementById('imagePreviewModal').classList.add('show');
          };
          gallery.appendChild(img);
        });
        body.appendChild(gallery);
      }
      if (!item.title && !item.text && !images.length && item.emoji) {
        body.classList.add('is-emoji');
        body.textContent = item.emoji;
      } else if (item.music) {
        body.textContent = '《' + item.music + '》';
      } else if (item.gift) {
        body.textContent = '🎁 ' + item.gift;
      }
    }
    card.appendChild(body);
    if (item.kind === 'chat' && item.time) {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'memorybox-go';
      go.textContent = '去看看';
      go.onclick = (e) => {
        e.stopPropagation();
        const page = document.getElementById('pageChat');
        if (typeof switchPage === 'function' && (!page || !page.classList.contains('active'))) switchPage('pageChat');
        setTimeout(() => {
          if (typeof scrollToMessage === 'function') scrollToMessage(item.time);
        }, 80);
      };
      card.appendChild(go);
    } else if (item.kind === 'favorite') {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'memorybox-go';
      go.textContent = '去收藏夹';
      go.onclick = (e) => {
        e.stopPropagation();
        if (typeof openFavoritesPage === 'function') openFavoritesPage(item.favId, 'pageChat');
      };
      card.appendChild(go);
    } else if (item.kind === 'memory') {
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'memorybox-go';
      go.textContent = '去回忆录';
      go.onclick = (e) => { e.stopPropagation(); if (typeof openMemoryBook === 'function') openMemoryBook('pageChat', item.memId); };
      card.appendChild(go);
    }
  }
  host.appendChild(card);
}

function memoryBoxLast() {
  let last = null;
  (Array.isArray(chatHistory) ? chatHistory : []).forEach(m => {
    if (m && m.type === 'memorybox' && m.role === 'other') last = m;
  });
  return last;
}

function maybeSendMemoryBox(force, kind) {
  if (!force && document.hidden) return false;
  const chatPage = document.getElementById('pageChat');
  if (!force && (!chatPage || !chatPage.classList.contains('active'))) return false;
  if (!force && (pendingReplyCount > 0 || document.getElementById('typingIndicator'))) return false;
  const last = memoryBoxLast();
  if (!force && last && last.content && !last.content.opened &&
      Date.now() - last.time < MEMORY_BOX_UNOPENED_GRACE) return false;
  let nextAt = 0;
  try { nextAt = Number(localStorage.getItem(MEMORY_BOX_NEXT_KEY)) || 0; } catch (e) {}
  if (!force && last && Date.now() - last.time < 36 * 3600000) return false;
  if (!force && nextAt && Date.now() < nextAt) return false;
  const item = memoryBoxPickItem(force, kind);
  if (!item) return false;
  memoryBoxRemember(item.key);
  const cooldown = (36 + Math.random() * 16) * 3600000;
  try { localStorage.setItem(MEMORY_BOX_NEXT_KEY, String(Date.now() + cooldown)); } catch (e) {}
  sendMessage({ opened: false, item }, 'memorybox', false);
  return true;
}

function memoryBoxReset() {
  try {
    localStorage.removeItem(MEMORY_BOX_NEXT_KEY);
    localStorage.removeItem(MEMORY_BOX_SEEN_KEY);
  } catch (e) {}
}

window.addEventListener('app-revealed', () => setTimeout(() => maybeSendMemoryBox(false), 12000), { once: true });
setInterval(() => maybeSendMemoryBox(false), 10 * 60 * 1000);
window.maybeSendMemoryBox = maybeSendMemoryBox;
window.memoryBoxReset = memoryBoxReset;
window.memoryBoxRenderInto = memoryBoxRenderInto;
