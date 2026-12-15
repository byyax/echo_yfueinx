// ===== 信箱 =====
// 信件只存文字；正文由文字字卡库抽取，称呼/开头/落款使用固定格式。
// 自动来信按真实时间排期；网站没开时，下次打开会补上错过的信（最多最近 3 封）。
const LETTERS_KEY = 'echo_letters';
const LETTER_META_KEY = 'echo_letter_meta';
const LETTER_REPLY_MIN_H = 12;
const LETTER_REPLY_MAX_H = 17;
const LETTER_AUTO_MIN_DAYS = 3;
const LETTER_AUTO_MAX_DAYS = 7;
const LETTER_AUTO_MAX_CATCHUP = 3;
const SPECIAL_LETTER_KEY = 'echo_special_letters';

let letters = [];
let specialLetterQueue = [];
let letterMeta = { nextAutoAt: 0 };
try {
  const saved = JSON.parse(localStorage.getItem(LETTERS_KEY));
  if (Array.isArray(saved)) letters = saved;
  const meta = JSON.parse(localStorage.getItem(LETTER_META_KEY));
  if (meta && typeof meta === 'object') letterMeta = Object.assign(letterMeta, meta);
  const specials = JSON.parse(localStorage.getItem(SPECIAL_LETTER_KEY));
  if (Array.isArray(specials)) specialLetterQueue = specials;
} catch (e) {}

let currentLetterTab = 'inbox';
let currentLetterId = null;
let composeReplyTo = null;
let letterTicker = null;
let letterNavStack = [];

const LETTER_DRAFT_PREFIX = 'echo_letter_draft_';
function letterDraftKey(replyTo) {
  return LETTER_DRAFT_PREFIX + (replyTo || 'new');
}
function saveLetterDraft() {
  const body = document.getElementById('letterBodyInput');
  const opening = document.getElementById('letterOpening');
  const to = document.getElementById('letterToName');
  const data = {
    to: to ? to.value : '',
    opening: opening ? opening.value : '',
    body: body ? body.value : ''
  };
  try {
    if (data.body.trim() || data.opening.trim()) {
      localStorage.setItem(letterDraftKey(composeReplyTo), JSON.stringify(data));
    } else {
      localStorage.removeItem(letterDraftKey(composeReplyTo));
    }
  } catch (e) {}
}
function loadLetterDraft(replyTo) {
  try {
    const raw = localStorage.getItem(letterDraftKey(replyTo));
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
function clearLetterDraft(replyTo) {
  try { localStorage.removeItem(letterDraftKey(replyTo)); } catch (e) {}
}

const LETTER_OPENINGS = [
  '见字如面。',
  '最近好吗？',
  '写这封信的时候，忽然很想和你说说话。',
  '不知道你那边天气怎么样。',
  '有些话在聊天里说不完，就写下来了。'
];

function letterEscape(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function saveLetters() {
  try { localStorage.setItem(LETTERS_KEY, JSON.stringify(letters)); } catch (e) {}
  try { localStorage.setItem(LETTER_META_KEY, JSON.stringify(letterMeta)); } catch (e) {}
  updateLetterBadge();
}

function randomLetterName(list, fallback) {
  const names = (list || []).map(x => String(x == null ? '' : x).trim()).filter(Boolean);
  if (!names.length) return fallback || '你';
  return names[Math.floor(Math.random() * names.length)];
}

function myLetterNames() {
  const nicknames = (Array.isArray(chatSettings.myNicknames) ? chatSettings.myNicknames : [])
    .map(n => String(n == null ? '' : n).trim())
    .filter(Boolean);
  if (nicknames.length) return nicknames;
  return [chatSettings.myName || '你'];
}
function hisLetterNames() {
  return [chatSettings.otherName].concat(Array.isArray(chatSettings.otherNicknames) ? chatSettings.otherNicknames : []).filter(Boolean);
}

function formatLetterDate(ts) {
  const d = new Date(ts || Date.now());
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function letterBodyFromCards() {
  const cards = (Array.isArray(contents) ? contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim() && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(c)))
    .map(c => String(c.val).trim());
  if (!cards.length) return '';
  // 打乱后取 15～25 条；每条后面补一个空格，避免字卡没有标点时粘在一起。
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const picked = cards.slice(0, Math.min(cards.length, 15 + Math.floor(Math.random() * 11)));
  // 每张字卡后面都补一个空格，哪怕它本身已经有标点，避免两张卡粘成一句。
  const sentences = picked.map(v => v + ' ');
  const paragraphs = [];
  for (let i = 0; i < sentences.length; i += 2) {
    paragraphs.push(sentences.slice(i, i + 2).join('').trim());
  }
  return paragraphs.join('\n\n');
}

function nextLetterReplyAt() {
  const min = LETTER_REPLY_MIN_H * 60 * 60 * 1000;
  const max = LETTER_REPLY_MAX_H * 60 * 60 * 1000;
  return Date.now() + min + Math.random() * (max - min);
}

function nextAutoLetterAtFrom(base) {
  const day = 24 * 60 * 60 * 1000;
  const from = Number(base) > 0 ? Number(base) : Date.now();
  return from + (LETTER_AUTO_MIN_DAYS + Math.random() * (LETTER_AUTO_MAX_DAYS - LETTER_AUTO_MIN_DAYS)) * day;
}

function nextAutoLetterAt() {
  return nextAutoLetterAtFrom(Date.now());
}

function saveSpecialLetters() {
  try { localStorage.setItem(SPECIAL_LETTER_KEY, JSON.stringify(specialLetterQueue)); } catch (e) {}
}

// 主动选择带来的信：独立排期，不占“我寄出的信”的回信位，也不改自动来信的 nextAutoAt。
function scheduleSpecialLetter(minMinutes, maxMinutes) {
  const min = (Number(minMinutes) || 60) * 60 * 1000;
  const max = (Number(maxMinutes) || 150) * 60 * 1000;
  specialLetterQueue.push({
    id: 'special_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    dueAt: Date.now() + min + Math.random() * Math.max(0, max - min)
  });
  saveSpecialLetters();
  return true;
}

function checkSpecialLetters(now) {
  if (!specialLetterQueue.length) return false;
  const time = Number(now) || Date.now();
  const due = specialLetterQueue.filter(item => item && item.dueAt <= time);
  if (!due.length) return false;
  specialLetterQueue = specialLetterQueue.filter(item => !item || item.dueAt > time);
  saveSpecialLetters();
  let changed = false;
  due.forEach(() => {
    const incoming = createIncomingLetter({ special: true });
    if (incoming) {
      changed = true;
      showLetterNotice(incoming.id);
    }
  });
  return changed;
}

function createIncomingLetter(opts = {}) {
  const body = opts.body || letterBodyFromCards();
  if (!body) return null;
  const now = Date.now();
  const createdAt = Number(opts.createdAt) > 0 ? Number(opts.createdAt) : now;
  const letter = {
    id: 'letter_' + now + '_' + Math.random().toString(36).slice(2, 7),
    from: 'him',
    salutation: opts.salutation || randomLetterName(myLetterNames(), '你'),
    opening: opts.opening || LETTER_OPENINGS[Math.floor(Math.random() * LETTER_OPENINGS.length)],
    body,
    signature: opts.signature || randomLetterName(hisLetterNames(), '我'),
    dateText: formatLetterDate(createdAt),
    createdAt,
    read: false,
    auto: !!opts.auto,
    special: !!opts.special,
    replyTo: opts.replyTo || null
  };
  letters.unshift(letter);
  if (typeof boostMoodQuiet === 'function') {
    boostMoodQuiet('happy', 1.04, 3 * 60000);
    boostMoodQuiet('intimate', 1.06, 4 * 60000);
  }
  return letter;
}

function letterPreview(l) {
  const text = String(l.body || '').replace(/\s+/g, ' ').trim();
  return text.length > 44 ? text.slice(0, 44) + '…' : text;
}

let letterNoticeTimer = null;

function hideLetterNotice() {
  if (letterNoticeTimer) { clearTimeout(letterNoticeTimer); letterNoticeTimer = null; }
  const el = document.getElementById('letterNotice');
  if (el) el.classList.remove('show');
}

function showLetterNotice(letterId) {
  if (document.getElementById('pageLetters') && document.getElementById('pageLetters').classList.contains('active')) return;
  const el = document.getElementById('letterNotice');
  if (!el) return;
  const title = document.getElementById('letterNoticeTitle');
  const unread = letters.filter(l => l.from === 'him' && !l.read).length;
  if (title) title.textContent = unread > 1 ? `对方寄来了 ${unread} 封信` : '对方寄来一封信';
  el.dataset.letterId = letterId || '';
  el.classList.add('show');
  if (letterNoticeTimer) clearTimeout(letterNoticeTimer);
  letterNoticeTimer = setTimeout(hideLetterNotice, 9000);
}

function updateLetterBadge() {
  const unread = letters.filter(l => l.from === 'him' && !l.read).length;
  const card = document.getElementById('menuLetters');
  if (!card) return;
  let badge = card.querySelector('.manager-badge');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'manager-badge';
    card.appendChild(badge);
  }
  badge.textContent = unread > 99 ? '99+' : String(unread);
  badge.style.display = unread ? 'inline-flex' : 'none';
}

function checkLetters() {
  const now = Date.now();
  let changed = false;
  if (checkSpecialLetters(now)) changed = true;

  // 我寄出的信，到时间后生成他的回信。
  letters.forEach(l => {
    if (l.from !== 'me' || l.replyReady || !l.replyAt || l.replyAt > now) return;
    const incoming = createIncomingLetter({ replyTo: l.id });
    if (incoming) {
      l.replyReady = true;
      changed = true;
      showLetterNotice(incoming.id);
    }
  });

  // 他自动寄信；即使有未读信也可以继续收到。
  // 没开网站时不能真的后台跑，所以下次打开时按错过的时间补；一次最多补 3 封，
  // 避免离开很久后一打开就收到一整摞信。
  if (!letterMeta.nextAutoAt) {
    letterMeta.nextAutoAt = nextAutoLetterAt();
    changed = true;
  } else if (now >= letterMeta.nextAutoAt) {
    // 先把错过的排期都算出来，只补最近 3 封；离开很久时不会先补最早那几封。
    const missed = [];
    let scheduled = letterMeta.nextAutoAt;
    for (let guard = 0; scheduled <= now && guard < 500; guard++) {
      missed.push(scheduled);
      scheduled = nextAutoLetterAtFrom(scheduled);
    }
    const chosen = missed.slice(-LETTER_AUTO_MAX_CATCHUP);
    let next = chosen.length ? nextAutoLetterAtFrom(chosen[chosen.length - 1]) : scheduled;
    if (next <= now) next = nextAutoLetterAt();
    letterMeta.nextAutoAt = next;
    changed = true;
    for (const scheduledAt of chosen) {
      const incoming = createIncomingLetter({ auto: true, createdAt: scheduledAt });
      if (!incoming) {
        letterMeta.nextAutoAt = nextAutoLetterAt();
        break;
      }
      showLetterNotice(incoming.id);
    }
  }

  if (changed) {
    saveLetters();
    if (document.getElementById('pageLetters') && document.getElementById('pageLetters').classList.contains('active')) {
      renderLettersPage();
    }
  }
  updateLetterBadge();
}

function startLetterTicker() {
  if (letterTicker) return;
  letterTicker = setInterval(checkLetters, 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkLetters();
  });
}

function quotedLetter(l) {
  if (!l || !l.replyTo) return null;
  return letters.find(x => x.id === l.replyTo) || null;
}

function renderLetterQuote(l, opts) {
  const prev = quotedLetter(l);
  if (!prev) return '';
  const text = String(prev.body || '').replace(/\s+/g, ' ').trim();
  const excerpt = text.length > 90 ? text.slice(0, 90) + '…' : text;
  const hint = (opts && opts.hint) ? opts.hint : '双击展开 · 长按跳转';
  return `<div class="letter-quote" data-letter-quote-id="${letterEscape(prev.id)}" data-quote-hint="${letterEscape(hint)}">
    <div class="letter-quote-head"><span>上一封信 · ${letterEscape(prev.signature || '')}</span><span class="letter-quote-hint">${letterEscape(hint)}</span></div>
    <div class="letter-quote-text">${letterEscape(prev.salutation || '')}：${letterEscape(excerpt)}</div>
    <div class="letter-quote-full">
      <div class="letter-quote-full-salutation">${letterEscape(prev.salutation || '你')}：</div>
      <div class="letter-quote-full-opening">${letterEscape(prev.opening || '见字如面。')}</div>
      <div class="letter-quote-full-body">${letterBodyHtml(prev.body)}</div>
      <div class="letter-quote-full-sign">${letterEscape(prev.signature || '')}<br>${letterEscape(prev.dateText || formatLetterDate(prev.createdAt))}</div>
    </div>
  </div>`;
}

function bindLetterQuoteLinks(container) {
  if (!container) return;
  const allowJump = container.id !== 'letterComposeQuote';
  container.querySelectorAll('[data-letter-quote-id]').forEach(el => {
    if (el.dataset.quoteBound) return;
    el.dataset.quoteBound = '1';
    const id = el.dataset.letterQuoteId;
    if (!id) return;
    const hintEl = el.querySelector('.letter-quote-hint');
    const baseHint = el.dataset.quoteHint || '双击展开 · 长按跳转';
    const toggle = () => {
      const expanded = el.classList.toggle('expanded');
      if (hintEl) hintEl.textContent = expanded ? '双击收起' : baseHint;
    };
    let timer = null;
    const clear = () => {
      if (timer) { clearTimeout(timer); timer = null; }
    };
    const jump = () => {
      clear();
      openLetter(id, { push: true });
    };
    el.ondblclick = e => { e.preventDefault(); toggle(); };
    if (allowJump) {
      el.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        clear();
        timer = setTimeout(jump, 550);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => el.addEventListener(ev, clear));
    }
  });
}

function letterBodyHtml(text) {
  const paragraphs = String(text || '')
    .split(/\n+/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!paragraphs.length) return '';
  return paragraphs.map(p => `<p class="letter-paragraph">${letterEscape(p)}</p>`).join('');
}

function renderLetterPaper(l) {
  return `<div class="letter-paper">
    <div class="letter-paper-top"><span>LETTER</span><span>${l.from === 'me' ? '寄出' : '来信'}</span></div>
    ${renderLetterQuote(l)}
    <div class="letter-salutation">${letterEscape(l.salutation || '你')}：</div>
    <div class="letter-opening">${letterEscape(l.opening || '见字如面。')}</div>
    <div class="letter-body">${letterBodyHtml(l.body)}</div>
    <div class="letter-sign">
      <div class="letter-sign-text">${letterEscape(l.signature || '')}<br>${letterEscape(l.dateText || formatLetterDate(l.createdAt))}</div>
      <svg class="letter-postmark" viewBox="0 0 190 72" aria-hidden="true">
        <circle cx="38" cy="36" r="29"/>
        <circle class="dashed" cx="38" cy="36" r="23"/>
        <text x="38" y="33" text-anchor="middle">POST</text>
        <text class="postmark-small" x="38" y="42" text-anchor="middle">MAIL</text>
        <g class="postmark-waves">
          <path d="M74 24 Q 82 19 90 24 T 106 24 T 122 24 T 138 24 T 154 24 T 170 24 T 186 24"/>
          <path d="M74 34 Q 82 29 90 34 T 106 34 T 122 34 T 138 34 T 154 34 T 170 34 T 186 34"/>
          <path d="M74 44 Q 82 39 90 44 T 106 44 T 122 44 T 138 44 T 154 44 T 170 44 T 186 44"/>
        </g>
      </svg>
    </div>
  </div>`;
}

function renderLettersPage() {
  const list = document.getElementById('lettersList');
  if (!list) return;
  document.querySelectorAll('[data-lettertab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.lettertab === currentLetterTab);
  });
  const rows = letters
    .filter(l => currentLetterTab === 'sent' ? l.from === 'me' : l.from === 'him')
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (!rows.length) {
    list.innerHTML = currentLetterTab === 'sent'
      ? '<div class="letter-empty">还没有寄出的信。<br>点右下角「＋ 写信」给他写一封。</div>'
      : '<div class="letter-empty">还没有收到信。<br>他过几天会主动寄来一封。</div>';
    return;
  }

  list.innerHTML = rows.map(l => {
    const unread = l.from === 'him' && !l.read;
    const status = l.from === 'me'
      ? (l.replyReady ? '已回信' : `等待回信 · ${formatLetterDate(l.replyAt)}`)
      : (l.replied ? '已回信' : (unread ? '未读' : '已读'));
    const dateText = String(l.dateText || '');
    return `<div class="letter-item ${unread ? 'unread' : ''}" data-letter-id="${letterEscape(l.id)}">
      <div class="letter-item-top">
        <span class="letter-item-title">${l.from === 'me' ? '寄给 ' + letterEscape(l.salutation || '') : letterEscape(l.signature || '他') + ' 的来信'}</span>
        <span class="letter-item-date">${letterEscape(dateText.replace(/^\d+年/, ''))}</span>
      </div>
      <div class="letter-item-preview">${letterEscape(letterPreview(l))}</div>
      <div class="letter-item-status">${letterEscape(status)}</div>
    </div>`;
  }).join('');

  list.querySelectorAll('[data-letter-id]').forEach(el => {
    el.onclick = () => openLetter(el.dataset.letterId);
  });
}

function updateLetterBackBtn() {
  const btn = document.getElementById('letterBackBtn');
  if (btn) btn.style.display = letterNavStack.length ? 'inline-flex' : 'none';
}

function openLetter(id, opts) {
  const options = opts || {};
  const l = letters.find(x => x.id === id);
  if (!l) return;
  if (options.push) {
    if (currentLetterId && currentLetterId !== id) letterNavStack.push(currentLetterId);
  } else if (!options.restore) {
    letterNavStack = [];
  }
  currentLetterId = id;
  if (l.from === 'him' && !l.read) {
    l.read = true;
    saveLetters();
    renderLettersPage();
  }
  const title = document.getElementById('letterDetailTitle');
  if (title) title.textContent = l.from === 'me' ? '我寄出的信' : '他寄来的信';
  const body = document.getElementById('letterDetailBody');
  if (body) body.innerHTML = renderLetterPaper(l);
  bindLetterQuoteLinks(body);
  const replyBtn = document.getElementById('replyLetterBtn');
  if (replyBtn) replyBtn.style.display = l.from === 'him' ? 'inline-flex' : 'none';
  updateLetterBackBtn();
  const modal = document.getElementById('letterDetailModal');
  if (modal) modal.classList.add('show');
}

function letterGoBack() {
  let prev = null;
  while (letterNavStack.length) {
    const id = letterNavStack.pop();
    if (letters.find(x => x.id === id)) { prev = id; break; }
  }
  if (prev) openLetter(prev, { restore: true });
  else updateLetterBackBtn();
}

function closeLetterDetail() {
  const modal = document.getElementById('letterDetailModal');
  if (modal) modal.classList.remove('show');
  currentLetterId = null;
  letterNavStack = [];
  updateLetterBackBtn();
}

function updateComposeFrame() {
  const nowText = formatLetterDate(Date.now());
  const dateEl = document.getElementById('letterComposeDate');
  if (dateEl) dateEl.textContent = nowText;
  const signEl = document.getElementById('letterComposeSign');
  if (signEl) signEl.innerHTML = letterEscape(chatSettings.myName || '我') + '<br>' + letterEscape(nowText);
  const quoteBox = document.getElementById('letterComposeQuote');
  if (quoteBox) {
    const prev = composeReplyTo ? letters.find(x => x.id === composeReplyTo) : null;
    if (prev) {
      quoteBox.innerHTML = renderLetterQuote({ replyTo: prev.id }, { hint: '双击展开' });
      quoteBox.style.display = 'block';
    } else {
      quoteBox.innerHTML = '';
      quoteBox.style.display = 'none';
    }
  }
}

function openCompose(replyTo) {
  composeReplyTo = replyTo || null;
  const select = document.getElementById('letterToName');
  if (select) {
    const names = hisLetterNames();
    select.innerHTML = names.map(n => `<option value="${letterEscape(n)}">${letterEscape(n)}</option>`).join('');
    const prev = composeReplyTo ? letters.find(x => x.id === composeReplyTo) : null;
    if (prev && names.includes(prev.signature)) select.value = prev.signature;
  }
  const opening = document.getElementById('letterOpening');
  if (opening) opening.value = '见字如面。';
  const body = document.getElementById('letterBodyInput');
  if (body) body.value = '';
  const draft = loadLetterDraft(composeReplyTo);
  if (draft) {
    if (select && draft.to) select.value = draft.to;
    if (opening && draft.opening) opening.value = draft.opening;
    if (body && draft.body) body.value = draft.body;
    if (draft.body && draft.body.trim()) showToast('已恢复上次草稿');
  }
  const title = document.getElementById('letterComposeTitle');
  if (title) title.textContent = replyTo ? '回信' : '写信';
  updateComposeFrame();
  bindLetterQuoteLinks(document.getElementById('letterComposeQuote'));
  const modal = document.getElementById('letterComposeModal');
  if (modal) modal.classList.add('show');
  setTimeout(() => { if (body) body.focus(); }, 80);
}

function closeCompose() {
  const modal = document.getElementById('letterComposeModal');
  if (modal) modal.classList.remove('show');
  composeReplyTo = null;
}

function sendLetter() {
  const salutation = (document.getElementById('letterToName') || {}).value || chatSettings.otherName;
  const opening = (document.getElementById('letterOpening') || {}).value.trim() || '见字如面。';
  const body = (document.getElementById('letterBodyInput') || {}).value.trim();
  if (!body) return showToast('先写一点正文吧');
  const letter = {
    id: 'letter_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    from: 'me',
    salutation,
    opening,
    body,
    signature: chatSettings.myName || '我',
    dateText: formatLetterDate(Date.now()),
    createdAt: Date.now(),
    read: true,
    auto: false,
    replyTo: composeReplyTo || null,
    replyAt: nextLetterReplyAt(),
    replyReady: false
  };
  letters.unshift(letter);
  if (composeReplyTo) {
    const src = letters.find(x => x.id === composeReplyTo);
    if (src) src.replied = true;
  }
  if (typeof boostMoodQuiet === 'function') boostMoodQuiet('intimate', 1.05, 4 * 60000);
  clearLetterDraft(composeReplyTo);
  saveLetters();
  closeCompose();
  currentLetterTab = 'sent';
  renderLettersPage();
  const info = document.getElementById('letterInfoText');
  if (info) info.textContent = `信已经寄出。对方大约会在 ${formatLetterDate(letter.replyAt)} 回信。`;
  const modal = document.getElementById('letterInfoModal');
  if (modal) modal.classList.add('show');
}

function deleteCurrentLetter() {
  if (!currentLetterId) return;
  const id = currentLetterId;
  showConfirm('删除信件', '确定删除这封信吗？删除后不能恢复。', () => {
    letters = letters.filter(l => l.id !== id);
    saveLetters();
    closeLetterDetail();
    renderLettersPage();
    showToast('已删除信件');
  });
}

function openLettersPage() {
  hideLetterNotice();
  if (typeof switchPage === 'function') switchPage('pageLetters');
  currentLetterTab = 'inbox';
  startLetterTicker();
  checkLetters();
  renderLettersPage();
}

function bindLettersPage() {
  document.querySelectorAll('[data-lettertab]').forEach(btn => {
    btn.onclick = () => {
      currentLetterTab = btn.dataset.lettertab || 'inbox';
      renderLettersPage();
    };
  });
  const back = document.getElementById('backFromLetters');
  if (back) back.onclick = () => switchPage('pageManager');
  const notice = document.getElementById('letterNotice');
  if (notice) notice.onclick = () => {
    const id = notice.dataset.letterId || '';
    hideLetterNotice();
    openLettersPage();
    if (id) openLetter(id);
  };
  ['letterToName', 'letterOpening', 'letterBodyInput'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', saveLetterDraft);
    el.addEventListener('change', saveLetterDraft);
  });
  const write = document.getElementById('writeLetterBtn');
  if (write) write.onclick = () => openCompose(null);
  const closeDetail = document.getElementById('closeLetterDetailBtn');
  if (closeDetail) closeDetail.onclick = closeLetterDetail;
  const backLetter = document.getElementById('letterBackBtn');
  if (backLetter) backLetter.onclick = letterGoBack;
  const reply = document.getElementById('replyLetterBtn');
  if (reply) reply.onclick = () => {
    const l = letters.find(x => x.id === currentLetterId);
    if (!l) return;
    closeLetterDetail();
    openCompose(l.id);
  };
  const del = document.getElementById('deleteLetterBtn');
  if (del) del.onclick = deleteCurrentLetter;
  const closeComposeBtn = document.getElementById('closeLetterComposeBtn');
  if (closeComposeBtn) closeComposeBtn.onclick = closeCompose;
  const cancelComposeBtn = document.getElementById('cancelLetterComposeBtn');
  if (cancelComposeBtn) cancelComposeBtn.onclick = closeCompose;
  const send = document.getElementById('sendLetterBtn');
  if (send) send.onclick = sendLetter;
  const infoOk = document.getElementById('letterInfoOk');
  if (infoOk) infoOk.onclick = () => document.getElementById('letterInfoModal').classList.remove('show');
  updateLetterBadge();
  startLetterTicker();
  checkLetters();
}
bindLettersPage();

// 数据管理用
function exportLetters() { return letters.slice(); }
function importLetters(arr) {
  if (!Array.isArray(arr)) return;
  letters = arr.filter(Boolean);
  saveLetters();
  renderLettersPage();
}
function clearLetters() {
  letters = [];
  letterMeta.nextAutoAt = nextAutoLetterAt();
  saveLetters();
  renderLettersPage();
}

// 调试：强制生成回信 / 自动来信
function forceLetterReply() {
  const target = letters.find(l => l.from === 'me' && !l.replyReady);
  if (!target) return '没有等待回信的信';
  const incoming = createIncomingLetter({ replyTo: target.id });
  if (!incoming) return '字卡库为空，生成不了回信';
  target.replyReady = true;
  saveLetters();
  renderLettersPage();
  showLetterNotice(incoming.id);
  return '已生成回信：' + incoming.salutation;
}
function forceAutoLetter() {
  const incoming = createIncomingLetter({ auto: true });
  if (!incoming) return '字卡库为空，生成不了信';
  letterMeta.nextAutoAt = nextAutoLetterAt();
  saveLetters();
  renderLettersPage();
  showLetterNotice(incoming.id);
  return '已收到自动来信：' + incoming.signature;
}
function listLetters() {
  return letters.map(l => ({
    id: l.id,
    from: l.from,
    salutation: l.salutation,
    signature: l.signature,
    createdAt: formatLetterDate(l.createdAt),
    read: l.read,
    replyReady: l.replyReady,
    replyAt: l.replyAt ? formatLetterDate(l.replyAt) : ''
  }));
}

window.scheduleSpecialLetter = scheduleSpecialLetter;
window.checkSpecialLetters = checkSpecialLetters;
window.exportLetters = exportLetters;
window.exportSpecialLetterQueue = () => specialLetterQueue.slice();
window.importSpecialLetterQueue = list => {
  if (!Array.isArray(list)) return;
  specialLetterQueue = list.filter(item => item && Number(item.dueAt) > 0);
  saveSpecialLetters();
};
window.importLetters = importLetters;
window.clearLetters = clearLetters;
window.checkLetters = checkLetters;
window.forceLetterReply = forceLetterReply;
window.forceAutoLetter = forceAutoLetter;
window.listLetters = listLetters;
