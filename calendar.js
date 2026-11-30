// ===== 日历 / 心情随记 =====
// 每个日期一条记录：天气、我的心情、他的心情、随记、当天日程。
const CALENDAR_KEY = 'echo_calendar';
const CALENDAR_POPUP_KEY = 'echo_calendar_popup_date';
const CALENDAR_REMIND_KEY = 'echo_calendar_reminded';
const ANNIVERSARY_POPUP_KEY = 'echo_calendar_anniv_popup';

let calendarData = {};
try {
  const saved = JSON.parse(localStorage.getItem(CALENDAR_KEY));
  if (saved && typeof saved === 'object') calendarData = saved;
} catch (e) {}

let calendarView = new Date();
let calendarSelectedDate = '';
let calendarDraft = null;
let scheduleReminderQueue = [];
let scheduleReminderOpen = false;

const CALENDAR_MOOD_ORDER = ['calm', 'happy', 'excited', 'intimate', 'jealous', 'irritated', 'sad', 'anxious', 'anxiety', 'waiting', 'sleepy', 'clingy', 'playful', 'proud', 'thoughtful', 'restrained', 'shy', 'soft', 'touched', 'flustered', 'lonely', 'lazy', 'sulky', 'guilty', 'amused', 'nervous', 'relieved', 'eager', 'vulnerable', 'content', 'lovesick', 'embarrassed'];
const CALENDAR_MOOD_PAGE_SIZE = 16;

const CALENDAR_WEATHER = {
  sunny: { label: '晴', emoji: '☀️' },
  overcast: { label: '阴', emoji: '☁️' },
  rain: { label: '雨', emoji: '🌧️' },
  thunderstorm: { label: '雷雨', emoji: '⛈️' },
  snow: { label: '雪', emoji: '❄️' },
  sleet: { label: '雨夹雪', emoji: '🌨️' },
  windy: { label: '风', emoji: '🍃' }
};

const CALENDAR_SEASON_WEATHER = {
  spring: { sunny: 0.3, overcast: 0.2, rain: 0.3, windy: 0.2 },
  summer: { sunny: 0.3, overcast: 0.15, rain: 0.25, thunderstorm: 0.2, windy: 0.1 },
  autumn: { sunny: 0.3, overcast: 0.2, rain: 0.25, windy: 0.25 },
  winter: { sunny: 0.25, overcast: 0.2, rain: 0.1, sleet: 0.1, snow: 0.25, windy: 0.1 }
};

function calPad(n) { return String(n).padStart(2, '0'); }
function calDateKey(d) { return `${d.getFullYear()}-${calPad(d.getMonth() + 1)}-${calPad(d.getDate())}`; }
function calendarTodayKey() { return calDateKey(new Date()); }
function calendarParseKey(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
}
function calendarWeekday(key) {
  return '日一二三四五六'[calendarParseKey(key).getDay()];
}
function calendarMonthTitle(d) { return `${d.getFullYear()}年${d.getMonth() + 1}月`; }

function calendarSave() {
  try { localStorage.setItem(CALENDAR_KEY, JSON.stringify(calendarData)); } catch (e) {}
}

function calEscape(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function calendarAnniversaries() {
  return Array.isArray(calendarData.__anniversaries) ? calendarData.__anniversaries : [];
}

const ANNIVERSARY_CATEGORY_LABEL = { birthday: '生日', together: '在一起', custom: '纪念日' };
const ANNIVERSARY_ICONS = { birthday: '🎂', together: '💞', custom: '✨', countdown: '⏳' };
const ANNIVERSARY_LINES = {
  birthday: [
    '生日快乐，今天要开开心心的。',
    '又长大一岁，许个愿吧。',
    '今天你最大，想要什么都可以说。',
    '蛋糕我记住了，等你来吃。',
    '希望这一年也比上一年更开心。',
    '寿星今天不许皱眉。'
  ],
  together: [
    '今天是我们的日子，我记着呢。',
    '又一起走过一年，之后也继续吧。',
    '这种日子，我不想忘。',
    '谢谢你还在我身边。',
    '今天想多陪你一会儿。',
    '以后也一起过吧。'
  ],
  custom: [
    '今天是个值得记住的日子。',
    '我替你记着呢。',
    '这种小日子，也想和你一起过。',
    '不用做什么，记得就好。',
    '今天要顺顺利利的。',
    '能一起过就很好。'
  ],
  countdown: [
    '到了，就是今天。',
    '等到了。',
    '今天终于到了。',
    '说好的日子，到了。',
    '记得今天。',
    '我陪你一起。'
  ]
};
const ANNIVERSARY_COVERS = [
  { src: 'image_svg/weather_spring_sunny_01.svg', label: '春天太阳' },
  { src: 'image_svg/dessert_cake_01.svg', label: '蛋糕' },
  { src: 'image_svg/bed_02.svg', label: '床' },
  { src: 'image_svg/drink_milktea_01.svg', label: '奶茶' },
  { src: 'image_svg/scenery_sunset_01.svg', label: '日落' },
  { src: 'image_svg/scenery_night_01.svg', label: '夜晚' },
  { src: 'image_svg/food_takeout_01.svg', label: '外卖' },
  { src: 'image_svg/cat_02.svg', label: '猫' }
];
const ANNIVERSARY_EMOJIS = {
  birthday: ['🎂', '🎉', '🥳'],
  together: ['💞', '🥰', '✨'],
  custom: ['✨', '🌿', '💫'],
  countdown: ['⏳', '✨', '🎈']
};

function calendarAnniversaryCategory(item) {
  if (!item) return 'custom';
  if (item.category === 'birthday' || ((!item.category || item.category === 'countdown') && String(item.name || '').includes('生日'))) return 'birthday';
  if (item.category === 'together') return 'together';
  if (item.kind === 'countdown') return 'countdown';
  return 'custom';
}

function calendarAnniversaryRepeats(item) {
  const cat = calendarAnniversaryCategory(item);
  return item.kind !== 'countdown' || cat === 'birthday' || cat === 'together';
}

function calendarDaysSince(year, month, day) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(year, month - 1, day);
  return Math.floor((today - start) / 86400000) + 1;
}

function calendarSaveAnniversaries(list) {
  calendarData.__anniversaries = Array.isArray(list) ? list : [];
  calendarSave();
  renderCalendarGrid();
}

function calendarDaysUntil(year, month, day) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(year, month - 1, day);
  return Math.round((target - today) / 86400000);
}

function calendarAnniversaryInfo(item) {
  if (!item || !item.month || !item.day) return null;
  const now = new Date();
  if (!calendarAnniversaryRepeats(item)) {
    const year = item.year || now.getFullYear();
    return {
      days: calendarDaysUntil(year, item.month, item.day),
      elapsed: 0,
      dateLabel: `${year}年${item.month}月${item.day}日`
    };
  }
  let year = now.getFullYear();
  let days = calendarDaysUntil(year, item.month, item.day);
  if (days < 0) {
    year += 1;
    days = calendarDaysUntil(year, item.month, item.day);
  }
  return {
    days,
    elapsed: item.year ? calendarDaysSince(item.year, item.month, item.day) : 0,
    dateLabel: `${item.month}月${item.day}日`
  };
}

function calendarUpdateDayDecor() {
  const today = calendarTodayKey();
  const has = calendarAnniversaries().some(item => calendarAnniversaryMatches(item, today));
  const app = document.querySelector('.app');
  if (app) app.classList.toggle('anniv-day', has);
}

function calendarAnniversaryMatches(item, key) {
  if (!item || !item.month || !item.day) return false;
  const m = String(item.month).padStart(2, '0');
  const d = String(item.day).padStart(2, '0');
  if (!calendarAnniversaryRepeats(item)) {
    return key === `${item.year || new Date().getFullYear()}-${m}-${d}`;
  }
  return key.slice(5) === `${m}-${d}`;
}

function calendarRenderAnniversaries() {
  const box = document.getElementById('anniversaryList');
  if (!box) return;
  const rows = calendarAnniversaries()
    .map(item => ({ item, info: calendarAnniversaryInfo(item) }))
    .filter(x => x.info)
    .sort((a, b) => {
      if (!!a.item.pinned !== !!b.item.pinned) return a.item.pinned ? -1 : 1;
      const sa = a.info.days >= 0 ? a.info.days : 100000 + Math.abs(a.info.days);
      const sb = b.info.days >= 0 ? b.info.days : 100000 + Math.abs(b.info.days);
      return sa - sb;
    });

  if (!rows.length) {
    box.innerHTML = '<div class="anniv-empty">还没有纪念日。<br>生日、在一起的日子、想倒数的事，都可以放在这里。</div>';
    return;
  }

  box.innerHTML = rows.map(({ item, info }) => {
    const cat = calendarAnniversaryCategory(item);
    const today = info.days === 0;
    const past = info.days < 0;
    let num;
    let unit;
    let meta;
    if (cat === 'birthday' || cat === 'countdown') {
      num = today ? '今天' : Math.abs(info.days);
      unit = today ? '' : (past ? '天前' : '天');
      meta = `${cat === 'countdown' ? '倒数日' : '生日'} · ${info.dateLabel}`;
    } else {
      const elapsed = info.elapsed || 0;
      num = elapsed || (today ? '今天' : Math.abs(info.days));
      unit = elapsed ? '天' : (today ? '' : (past ? '天前' : '天'));
      meta = `${ANNIVERSARY_CATEGORY_LABEL[cat]} · 第 ${elapsed || 1} 天`;
      if (today) meta += ' · 今天';
      else if (info.days > 0) meta += ` · 下次还有 ${info.days} 天`;
    }
    const withCover = !!(item.cover && item.showCardCover);
    return `<div class="anniv-card${item.pinned ? ' pinned' : ''}${withCover ? ' with-cover' : ''}" data-anniv-id="${calEscape(item.id)}">
      ${withCover ? `<div class="anniv-card-cover" style="background-image:url('${calEscape(item.cover)}')"></div>` : ''}
      <div class="anniv-days"><strong>${num}</strong><span>${unit}</span></div>
      <div class="anniv-copy">
        <div class="anniv-name">${calEscape(item.name || '纪念日')}${item.pinned ? ' <span class="anniv-pin-mark">★</span>' : ''}</div>
        <div class="anniv-meta">${calEscape(meta)}</div>
      </div>
      <button type="button" class="anniv-del" data-anniv-del="${calEscape(item.id)}" title="删除">×</button>
    </div>`;
  }).join('');

  box.querySelectorAll('[data-anniv-id]').forEach(card => {
    card.onclick = () => calendarOpenAnniversaryDetail(card.dataset.annivId);
  });
  box.querySelectorAll('[data-anniv-del]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const id = btn.dataset.annivDel;
      showConfirm('删除纪念日', '确定删除这个纪念日吗？', () => {
        calendarSaveAnniversaries(calendarAnniversaries().filter(x => x.id !== id));
        showToast('已删除纪念日');
      });
    };
  });
}

let anniversaryEditingId = null;
let anniversaryKind = 'annual';
let anniversaryCoverDraft = '';
let anniversaryDetailId = null;

function calendarSetAnniversaryKind(kind) {
  anniversaryKind = kind === 'countdown' ? 'countdown' : 'annual';
  document.querySelectorAll('[data-anniv-kind]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.annivKind === anniversaryKind);
  });
  const wrap = document.getElementById('anniversaryCategoryWrap');
  if (wrap) wrap.style.display = 'block';
}

function calendarUpdateAnniversaryCoverPreview() {
  const preview = document.getElementById('anniversaryCoverPreview');
  if (!preview) return;
  if (anniversaryCoverDraft) {
    preview.style.backgroundImage = `url("${anniversaryCoverDraft}")`;
    preview.classList.add('has-cover');
  } else {
    preview.style.backgroundImage = '';
    preview.classList.remove('has-cover');
  }
  document.querySelectorAll('[data-anniv-cover]').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.annivCover || '') === anniversaryCoverDraft);
  });
}

function calendarRenderAnniversaryCovers() {
  const grid = document.getElementById('anniversaryCoverGrid');
  if (!grid) return;
  const tiles = [{ src: '', label: '无封面' }].concat(ANNIVERSARY_COVERS);
  grid.innerHTML = tiles.map(c => {
    const style = c.src ? ` style="background-image:url('${c.src}')"` : '';
    return `<button type="button" class="anniv-cover-tile${c.src ? '' : ' none'}" data-anniv-cover="${c.src}" title="${c.label}"${style}><span>${c.label}</span></button>`;
  }).join('');
  grid.querySelectorAll('[data-anniv-cover]').forEach(btn => {
    btn.onclick = () => {
      anniversaryCoverDraft = btn.dataset.annivCover || '';
      calendarUpdateAnniversaryCoverPreview();
    };
  });
  calendarUpdateAnniversaryCoverPreview();
}

let coverCropSource = '';
let coverCropImage = null;
let coverCropZoom = 1;
let coverCropX = 0;
let coverCropY = 0;

function calendarUpdateCoverCropPreview() {
  if (!coverCropSource) return;
  const stage = document.getElementById('coverCropStage');
  const detail = document.getElementById('coverPreviewDetail');
  const card = document.getElementById('coverPreviewCard');
  const pos = `${50 + coverCropX * 50}% ${50 + coverCropY * 50}%`;
  [stage, detail].forEach(el => {
    if (!el) return;
    el.style.backgroundImage = `url("${coverCropSource}")`;
    el.style.backgroundSize = `${coverCropZoom * 100}% auto`;
    el.style.backgroundPosition = pos;
  });
  if (card) {
    card.style.backgroundImage = `url("${coverCropSource}")`;
    card.style.backgroundSize = 'cover';
    card.style.backgroundPosition = pos;
  }
}

function calendarOpenCoverCrop(file) {
  if (!file || !/^image\//.test(file.type)) return;
  const reader = new FileReader();
  reader.onload = () => {
    coverCropSource = String(reader.result || '');
    const img = new Image();
    img.onload = () => {
      coverCropImage = img;
      coverCropZoom = 1;
      coverCropX = 0;
      coverCropY = 0;
      const zoom = document.getElementById('coverCropZoom');
      const x = document.getElementById('coverCropX');
      const y = document.getElementById('coverCropY');
      if (zoom) zoom.value = '1';
      if (x) x.value = '0';
      if (y) y.value = '0';
      calendarUpdateCoverCropPreview();
      const modal = document.getElementById('coverCropModal');
      if (modal) modal.classList.add('show');
    };
    img.src = coverCropSource;
  };
  reader.readAsDataURL(file);
}

function calendarCloseCoverCrop() {
  const modal = document.getElementById('coverCropModal');
  if (modal) modal.classList.remove('show');
}

function calendarConfirmCoverCrop() {
  if (!coverCropImage) return;
  const img = coverCropImage;
  const aspect = 1;
  let cropH = img.height / coverCropZoom;
  let cropW = cropH * aspect;
  if (cropW > img.width) {
    cropW = img.width;
    cropH = cropW / aspect;
  }
  const maxX = Math.max(0, img.width - cropW);
  const maxY = Math.max(0, img.height - cropH);
  const sx = maxX * (0.5 + coverCropX * 0.5);
  const sy = maxY * (0.5 + coverCropY * 0.5);
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 840;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
  anniversaryCoverDraft = canvas.toDataURL('image/jpeg', 0.8);
  calendarUpdateAnniversaryCoverPreview();
  calendarCloseCoverCrop();
}

function calendarOpenAnniversary(id) {
  const item = id ? calendarAnniversaries().find(x => x.id === id) : null;
  anniversaryEditingId = item ? item.id : null;
  calendarSetAnniversaryKind(item ? item.kind : 'annual');
  const title = document.getElementById('anniversaryTitle');
  if (title) title.textContent = item ? '编辑纪念日' : '添加纪念日';
  const name = document.getElementById('anniversaryName');
  if (name) name.value = item ? (item.name || '') : '';
  const date = document.getElementById('anniversaryDate');
  if (date) {
    if (item) {
      const y = item.year || new Date().getFullYear();
      date.value = `${y}-${calPad(item.month)}-${calPad(item.day)}`;
    } else {
      date.value = calendarTodayKey();
    }
  }
  const catEl = document.getElementById('anniversaryCategory');
  if (catEl) catEl.value = item && item.category ? item.category : 'custom';
  const noteEl = document.getElementById('anniversaryNote');
  if (noteEl) noteEl.value = item ? (item.note || '') : '';
  anniversaryCoverDraft = item ? (item.cover || '') : '';
  calendarRenderAnniversaryCovers();
  const pinned = document.getElementById('anniversaryPinned');
  if (pinned) pinned.checked = !!(item && item.pinned);
  const showCardCover = document.getElementById('anniversaryShowCardCover');
  if (showCardCover) showCardCover.checked = !!(item && item.showCardCover);
  const modal = document.getElementById('anniversaryModal');
  if (modal) modal.classList.add('show');
  setTimeout(() => { if (name) name.focus(); }, 80);
}

function calendarCloseAnniversary() {
  const modal = document.getElementById('anniversaryModal');
  if (modal) modal.classList.remove('show');
  anniversaryEditingId = null;
}

function calendarSaveAnniversary() {
  const nameEl = document.getElementById('anniversaryName');
  const dateEl = document.getElementById('anniversaryDate');
  const name = nameEl ? nameEl.value.trim() : '';
  const raw = dateEl ? dateEl.value : '';
  if (!name) return showToast('先写一下名称');
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return showToast('选一个日期');
  const item = {
    id: anniversaryEditingId || ('anniv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    name,
    kind: anniversaryKind,
    category: anniversaryKind === 'countdown' ? 'countdown' : ((document.getElementById('anniversaryCategory') || {}).value || 'custom'),
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    note: (document.getElementById('anniversaryNote') || {}).value || '',
    cover: anniversaryCoverDraft || '',
    showCardCover: !!(document.getElementById('anniversaryShowCardCover') || {}).checked,
    pinned: !!(document.getElementById('anniversaryPinned') || {}).checked
  };
  const list = calendarAnniversaries().slice();
  const idx = list.findIndex(x => x.id === item.id);
  if (idx >= 0) list[idx] = item; else list.push(item);
  calendarSaveAnniversaries(list);
  calendarCloseAnniversary();
  showToast('纪念日已保存');
}

let anniversaryPopupQueue = [];
let anniversaryPopupOpen = false;

function anniversaryPopupStore() {
  let store = {};
  try {
    const raw = JSON.parse(localStorage.getItem(ANNIVERSARY_POPUP_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
  } catch (e) {}
  return store;
}

function anniversaryPopupSeen(key) {
  return !!anniversaryPopupStore()[key];
}

function anniversaryPopupMark(key) {
  const store = anniversaryPopupStore();
  const cutoff = Date.now() - 7 * 86400000;
  store[key] = Date.now();
  Object.keys(store).forEach(k => { if (!(store[k] > cutoff)) delete store[k]; });
  try { localStorage.setItem(ANNIVERSARY_POPUP_KEY, JSON.stringify(store)); } catch (e) {}
}

function calendarAnniversaryExtra() {
  const cards = (Array.isArray(contents) ? contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim())
    .map(c => String(c.val).trim())
    .filter(t => t.length <= 40);
  if (!cards.length || Math.random() > 0.55) return '';
  return cards[Math.floor(Math.random() * cards.length)];
}

function showAnniversaryPopup(item, preview) {
  const cat = calendarAnniversaryCategory(item);
  const panel = document.getElementById('anniversaryPopupPanel');
  const modal = document.getElementById('anniversaryPopupModal');
  if (!modal || !panel) return;
  anniversaryPopupOpen = true;
  panel.classList.toggle('birthday', cat === 'birthday');
  const icon = document.getElementById('anniversaryPopupIcon');
  if (icon) icon.textContent = ANNIVERSARY_ICONS[cat] || '✨';
  const kicker = document.getElementById('anniversaryPopupKicker');
  if (kicker) {
    kicker.textContent = cat === 'birthday' ? '生日快乐'
      : cat === 'together' ? '今天是想记住的日子'
      : cat === 'countdown' ? '倒数日到了'
      : '今天是特别的日子';
  }
  const name = document.getElementById('anniversaryPopupName');
  if (name) name.textContent = item.name || '纪念日';
  const date = document.getElementById('anniversaryPopupDate');
  if (date) {
    let text = `${item.month}月${item.day}日`;
    if ((cat === 'together' || cat === 'custom') && item.year) {
      text += ` · 第 ${calendarDaysSince(item.year, item.month, item.day)} 天`;
    }
    date.textContent = text;
  }
  const pool = ANNIVERSARY_LINES[cat] || ANNIVERSARY_LINES.custom;
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (Math.random() < 0.3) {
    const emojis = ANNIVERSARY_EMOJIS[cat] || ANNIVERSARY_EMOJIS.custom;
    line += ' ' + emojis[Math.floor(Math.random() * emojis.length)];
  }
  const text = document.getElementById('anniversaryPopupText');
  if (text) text.textContent = line;
  const extra = document.getElementById('anniversaryPopupExtra');
  if (extra) {
    const card = calendarAnniversaryExtra();
    extra.textContent = card ? `他还说：${card}` : '';
    extra.style.display = card ? 'block' : 'none';
  }
  const avatar = document.getElementById('anniversaryPopupAvatar');
  if (avatar) {
    const src = (typeof chatSettings !== 'undefined' && chatSettings.otherAvatar) ? chatSettings.otherAvatar : '';
    avatar.innerHTML = src
      ? `<img src="${src}" alt="">`
      : '<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">';
  }
  if (!preview) {
    if (cat === 'birthday') {
      if (typeof boostMood === 'function') {
        boostMood('happy', 1.4, 5 * 60000);
        boostMood('excited', 1.2, 4 * 60000);
      }
    } else if (cat === 'together') {
      if (typeof boostMoodQuiet === 'function') {
        boostMoodQuiet('intimate', 1.15, 5 * 60000);
        boostMoodQuiet('happy', 1.05, 4 * 60000);
      }
    } else if (typeof boostMoodQuiet === 'function') {
      boostMoodQuiet('happy', 1.03, 3 * 60000);
    }
  }
  modal.classList.add('show');
}

function closeAnniversaryPopup(go) {
  const modal = document.getElementById('anniversaryPopupModal');
  if (modal) modal.classList.remove('show');
  anniversaryPopupOpen = false;
  if (go) openCalendarPage();
  setTimeout(calendarShowNextAnniversaryPopup, 260);
}

function calendarShowNextAnniversaryPopup() {
  if (anniversaryPopupOpen) return;
  if (!anniversaryPopupQueue.length) return;
  if (document.querySelector('.modal.show')) {
    setTimeout(calendarShowNextAnniversaryPopup, 2200);
    return;
  }
  const next = anniversaryPopupQueue.shift();
  if (!next) return;
  if (!next.preview) anniversaryPopupMark(next.key);
  showAnniversaryPopup(next.item, next.preview);
}

function calendarCheckAnniversaryPopup() {
  if (document.hidden) return;
  const today = calendarTodayKey();
  calendarAnniversaries().forEach(item => {
    if (!calendarAnniversaryMatches(item, today)) return;
    const key = today + '|' + item.id;
    if (anniversaryPopupSeen(key)) return;
    if (anniversaryPopupQueue.some(x => x.key === key)) return;
    anniversaryPopupQueue.push({ item, key, preview: false });
  });
  calendarShowNextAnniversaryPopup();
}

function calendarAnniversaryPreview(kind) {
  const cat = ['birthday', 'together', 'custom', 'countdown'].includes(kind) ? kind : 'birthday';
  const now = new Date();
  const names = { birthday: '阿桃的生日', together: '在一起', custom: '纪念日', countdown: '旅行' };
  const item = {
    id: 'preview',
    name: names[cat],
    kind: cat === 'countdown' ? 'countdown' : 'annual',
    category: cat === 'countdown' ? 'countdown' : cat,
    month: now.getMonth() + 1,
    day: now.getDate(),
    year: cat === 'together' ? now.getFullYear() - 2 : now.getFullYear(),
    pinned: false
  };
  showAnniversaryPopup(item, true);
  return '已预览：' + cat;
}

function calendarOpenAnniversaryDetail(id) {
  const item = calendarAnniversaries().find(x => x.id === id);
  if (!item) return;
  anniversaryDetailId = id;
  const info = calendarAnniversaryInfo(item);
  const cat = calendarAnniversaryCategory(item);
  const modal = document.getElementById('anniversaryDetailModal');
  const cover = document.getElementById('annivDetailCover');
  if (cover) cover.style.backgroundImage = item.cover ? `url("${item.cover}")` : '';
  const fallback = document.getElementById('annivDetailFallback');
  if (fallback) {
    fallback.textContent = ANNIVERSARY_ICONS[cat] || '✨';
    fallback.style.display = item.cover ? 'none' : 'flex';
  }
  const kicker = document.getElementById('annivDetailKicker');
  if (kicker) kicker.textContent = cat === 'countdown' ? '倒数日' : ANNIVERSARY_CATEGORY_LABEL[cat];
  const name = document.getElementById('annivDetailName');
  if (name) name.textContent = item.name || '纪念日';
  const date = document.getElementById('annivDetailDate');
  if (date) date.textContent = info ? `${info.dateLabel}` : '';
  const days = document.getElementById('annivDetailDays');
  if (days) {
    if (cat === 'together' || cat === 'custom') {
      const elapsed = info ? (info.elapsed || 1) : 1;
      days.textContent = `第 ${elapsed} 天` + (info && info.days > 0 ? ` · 距离下一次还有 ${info.days} 天` : '');
    } else if (info && info.days === 0) {
      days.textContent = '就是今天';
    } else if (info && info.days > 0) {
      days.textContent = `还有 ${info.days} 天`;
    } else if (info) {
      days.textContent = `已经过去 ${Math.abs(info.days)} 天`;
    }
  }
  const note = document.getElementById('annivDetailNote');
  if (note) {
    note.textContent = item.note || '';
    note.style.display = item.note ? 'block' : 'none';
  }
  if (modal) modal.classList.add('show');
}

function calendarCloseAnniversaryDetail() {
  const modal = document.getElementById('anniversaryDetailModal');
  if (modal) modal.classList.remove('show');
  anniversaryDetailId = null;
}

function calendarEditAnniversaryFromDetail() {
  const id = anniversaryDetailId;
  calendarCloseAnniversaryDetail();
  if (id) calendarOpenAnniversary(id);
}

function calendarWeightedPick(weights) {
  const entries = Object.keys(weights);
  let total = 0;
  entries.forEach(k => { total += Math.max(0, Number(weights[k]) || 0); });
  if (!total) return entries[0];
  let r = Math.random() * total;
  for (const k of entries) {
    r -= Math.max(0, Number(weights[k]) || 0);
    if (r <= 0) return k;
  }
  return entries[entries.length - 1];
}

function calendarSeason(month) {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function calendarSimulateWeather(date) {
  const season = calendarSeason(date.getMonth() + 1);
  const key = calendarWeightedPick(CALENDAR_SEASON_WEATHER[season]);
  return Object.assign({ key }, CALENDAR_WEATHER[key] || CALENDAR_WEATHER.overcast);
}

function calendarMoodInfo(tier) {
  const pool = (typeof MOOD_POOLS !== 'undefined' && MOOD_POOLS[tier]) || (typeof MOOD_POOLS !== 'undefined' && MOOD_POOLS.calm) || {};
  return {
    mood: tier || 'calm',
    label: (pool.first && pool.first[0]) || '平静',
    emoji: (pool.emoji && pool.emoji[0]) || '💭'
  };
}

function calendarRandomMood() {
  let tier = 'calm';
  try {
    if (typeof pickMoodTier === 'function' && typeof moodWeights === 'function') {
      tier = pickMoodTier(moodWeights());
    }
  } catch (e) {}
  if (typeof MOOD_POOLS === 'undefined' || !MOOD_POOLS[tier]) tier = 'calm';
  return calendarMoodInfo(tier);
}

function calendarHisNote(tier) {
  const cards = (Array.isArray(contents) ? contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim())
    .map(c => String(c.val).trim());
  if (cards.length) {
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    const count = Math.min(cards.length, 1 + Math.floor(Math.random() * 2));
    return cards.slice(0, count).join(' ');
  }
  const pool = (typeof MOOD_POOLS !== 'undefined' && MOOD_POOLS[tier]) || {};
  const parts = [];
  if (pool.first && pool.first[0]) parts.push(pool.first[0]);
  if (pool.third && pool.third[0]) parts.push(pool.third[0]);
  return parts.join('，') || '今天也还好。';
}

function calendarMakeDay(key) {
  const date = calendarParseKey(key);
  const his = calendarRandomMood();
  return {
    date: key,
    weather: calendarSimulateWeather(date),
    me: { mood: '', label: '', emoji: '', note: '' },
    him: { mood: his.mood, label: his.label, emoji: his.emoji, note: calendarHisNote(his.mood), auto: true },
    events: [],
    createdAt: Date.now()
  };
}

function calendarEnsureDay(key) {
  const k = key || calendarTodayKey();
  if (!calendarData[k]) {
    calendarData[k] = calendarMakeDay(k);
    calendarSave();
  } else {
    const day = calendarData[k];
    if (!day.weather) day.weather = calendarSimulateWeather(calendarParseKey(k));
    if (!day.me) day.me = { mood: '', label: '', emoji: '', note: '' };
    if (!day.him) {
      const his = calendarRandomMood();
      day.him = { mood: his.mood, label: his.label, emoji: his.emoji, note: calendarHisNote(his.mood), auto: true };
    }
    if (!Array.isArray(day.events)) day.events = [];
  }
  return calendarData[k];
}

function calendarMoodPagerEl(box) {
  return document.getElementById(box.id.replace('MoodPicker', 'MoodPager'));
}

function calendarMoodUpdatePager(box) {
  const pager = calendarMoodPagerEl(box);
  if (!pager || box.clientWidth <= 0) return;
  const pages = box.querySelectorAll('.mood-page');
  if (pages.length < 2) return;
  const idx = Math.max(0, Math.min(pages.length - 1, Math.round(box.scrollLeft / box.clientWidth)));
  box.dataset.page = String(idx);
  pager.querySelectorAll('button').forEach((dot, i) => dot.classList.toggle('active', i === idx));
}

function calendarMoodSyncPage(containerId) {
  const box = document.getElementById(containerId);
  if (!box || box.clientWidth <= 0) return;
  const pages = box.querySelectorAll('.mood-page');
  if (pages.length < 2) return;
  const idx = Math.max(0, Math.min(pages.length - 1, Number(box.dataset.page) || 0));
  box.scrollLeft = idx * box.clientWidth;
  calendarMoodUpdatePager(box);
}

function calendarMoodPicker(containerId, side) {
  const box = document.getElementById(containerId);
  if (!box || !calendarDraft) return;
  box.innerHTML = '';
  const current = (calendarDraft[side] && calendarDraft[side].mood) || '';
  const tiers = CALENDAR_MOOD_ORDER.filter(tier => typeof MOOD_POOLS !== 'undefined' && MOOD_POOLS[tier]);
  const pageSize = CALENDAR_MOOD_PAGE_SIZE || 16;
  const pageCount = Math.max(1, Math.ceil(tiers.length / pageSize));

  tiers.forEach((tier, index) => {
    if (index % pageSize === 0) {
      const page = document.createElement('div');
      page.className = 'mood-page';
      page.dataset.page = String(Math.floor(index / pageSize));
      box.appendChild(page);
    }
    const page = box.lastElementChild;
    const info = calendarMoodInfo(tier);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-mood-choice' + (current === tier ? ' active' : '');
    btn.dataset.mood = tier;
    btn.innerHTML = `<span>${info.emoji}</span><small>${info.label}</small>`;
    btn.onclick = () => {
      calendarDraft[side] = Object.assign({}, calendarDraft[side], info);
      // 只切换当前选择器的选中态，不重建列表，避免选第二页时被弹回第一页。
      box.querySelectorAll('.calendar-mood-choice').forEach(item => {
        item.classList.toggle('active', item.dataset.mood === tier);
      });
    };
    page.appendChild(btn);
  });

  const pager = calendarMoodPagerEl(box);
  if (pager) {
    pager.innerHTML = '';
    pager.style.display = pageCount > 1 ? 'flex' : 'none';
    for (let i = 0; i < pageCount; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'mood-page-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `第 ${i + 1} 页心情`);
      dot.onclick = () => {
        box.scrollTo({ left: i * box.clientWidth, behavior: 'smooth' });
      };
      pager.appendChild(dot);
    }
  }

  const currentIndex = tiers.indexOf(current);
  box.dataset.page = String(currentIndex >= 0 ? Math.floor(currentIndex / pageSize) : 0);
  box.onscroll = () => calendarMoodUpdatePager(box);
  // PC：鼠标停在心情区时，垂直滚轮用来翻页；到第一/最后一页就放行，让弹窗正常滚动。
  box.onwheel = (e) => {
    const pages = box.querySelectorAll('.mood-page').length;
    if (pages < 2 || Math.abs(e.deltaY) < 6 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const currentPage = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
    const nextPage = Math.max(0, Math.min(pages - 1, currentPage + (e.deltaY > 0 ? 1 : -1)));
    if (nextPage === currentPage) return;
    e.preventDefault();
    const now = Date.now();
    if (now - (box.__moodWheelAt || 0) < 420) return;
    box.__moodWheelAt = now;
    box.scrollTo({ left: nextPage * box.clientWidth, behavior: 'smooth' });
  };
  requestAnimationFrame(() => calendarMoodSyncPage(containerId));
}

function calendarRenderEvents() {
  const box = document.getElementById('calendarEvents');
  if (!box || !calendarDraft) return;
  box.innerHTML = '';
  if (!calendarDraft.events.length) {
    const empty = document.createElement('div');
    empty.className = 'calendar-events-empty';
    empty.textContent = '这一天还没有安排';
    box.appendChild(empty);
    return;
  }
  calendarDraft.events.forEach(ev => {
    const row = document.createElement('div');
    row.className = 'calendar-event-row' + (ev.done ? ' done' : '');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!ev.done;
    check.onchange = () => { ev.done = check.checked; calendarRenderEvents(); };
    const text = document.createElement('span');
    text.className = 'calendar-event-text';
    text.textContent = (ev.time ? ev.time + ' ' : '') + (ev.text || '');
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'calendar-event-del';
    del.textContent = '×';
    del.onclick = () => {
      calendarDraft.events = calendarDraft.events.filter(x => x.id !== ev.id);
      calendarRenderEvents();
    };
    row.appendChild(check); row.appendChild(text); row.appendChild(del);
    box.appendChild(row);
  });
}

function setCalendarDayTab(tab) {
  const name = (tab === 'him' || tab === 'events') ? tab : 'me';
  document.querySelectorAll('[data-caltab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.caltab === name);
  });
  const show = { me: 'calendarSectionMe', him: 'calendarSectionHim', events: 'calendarSectionEvents' };
  Object.keys(show).forEach(k => {
    const el = document.getElementById(show[k]);
    if (el) el.style.display = k === name ? 'block' : 'none';
  });
  // 切回心情页时，把左右翻页的位置同步到当前心情所在的那一页
  if (name === 'me') calendarMoodSyncPage('myMoodPicker');
  if (name === 'him') calendarMoodSyncPage('hisMoodPicker');
}

function calendarOpenDay(key) {
  const k = key || calendarTodayKey();
  calendarSelectedDate = k;
  calendarDraft = JSON.parse(JSON.stringify(calendarEnsureDay(k)));
  const date = calendarParseKey(k);
  const title = document.getElementById('calendarDayTitle');
  if (title) title.textContent = `${date.getMonth() + 1}月${date.getDate()}日 · 周${calendarWeekday(k)}`;
  const sub = document.getElementById('calendarDaySub');
  if (sub) {
    sub.innerHTML = '';
    const chip = document.createElement('span');
    chip.className = 'calendar-weather-chip';
    chip.textContent = `${calendarDraft.weather.emoji || ''} ${calendarDraft.weather.label || ''}`.trim();
    sub.appendChild(chip);
    const tag = document.createElement('span');
    tag.className = 'calendar-day-tag';
    tag.textContent = k === calendarTodayKey() ? '今天' : '心情记录';
    sub.appendChild(tag);
  }
  const myNote = document.getElementById('calendarMyNote');
  const hisNote = document.getElementById('calendarHisNote');
  if (myNote) myNote.value = (calendarDraft.me && calendarDraft.me.note) || '';
  if (hisNote) hisNote.value = (calendarDraft.him && calendarDraft.him.note) || '';
  calendarMoodPicker('myMoodPicker', 'me');
  calendarMoodPicker('hisMoodPicker', 'him');
  calendarRenderEvents();
  setCalendarDayTab('me');
  const modal = document.getElementById('calendarDayModal');
  if (modal) modal.classList.add('show');
}

function calendarCloseDay() {
  const modal = document.getElementById('calendarDayModal');
  if (modal) modal.classList.remove('show');
  calendarDraft = null;
}

function calendarAddEvent() {
  if (!calendarDraft) return;
  const timeEl = document.getElementById('calendarEventTime');
  const textEl = document.getElementById('calendarEventText');
  const text = textEl ? textEl.value.trim() : '';
  if (!text) return showToast('先写一下要做什么');
  calendarDraft.events.push({
    id: 'cal_ev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    time: timeEl ? timeEl.value : '',
    text,
    done: false
  });
  if (textEl) textEl.value = '';
  calendarRenderEvents();
}

function calendarReminderKey(dayKey, ev) {
  return dayKey + '|' + (ev.id || ((ev.time || '') + '|' + (ev.text || '')));
}

function calendarReminderStore() {
  let store = {};
  try {
    const raw = JSON.parse(localStorage.getItem(CALENDAR_REMIND_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
  } catch (e) {}
  return store;
}

function calendarReminderSeen(key) {
  return !!calendarReminderStore()[key];
}

function calendarReminderMark(key) {
  const store = calendarReminderStore();
  const cutoff = Date.now() - 30 * 86400000;
  store[key] = Date.now();
  Object.keys(store).forEach(k => { if (!(store[k] > cutoff)) delete store[k]; });
  try { localStorage.setItem(CALENDAR_REMIND_KEY, JSON.stringify(store)); } catch (e) {}
}

const SCHEDULE_REMINDER_LINES = [
  '我怕你忘了，提前提醒你快到时间了。',
  '快到时间了，我先提醒你一声。',
  '别忘了看时间，快到点了。',
  '还有一会儿，记得留意时间。',
  '提前叫你一下，别错过时间。',
  '我怕你忙忘了，先来提醒你。'
];

function scheduleReminderShow(ev, diff) {
  const modal = document.getElementById('scheduleReminderModal');
  if (!modal) return;
  scheduleReminderOpen = true;
  const title = document.getElementById('scheduleReminderTitle');
  if (title) title.textContent = diff <= 0 ? '就是现在' : `还有 ${diff} 分钟`;
  const time = document.getElementById('scheduleReminderTime');
  if (time) time.textContent = ev.time || '';
  const text = document.getElementById('scheduleReminderText');
  if (text) text.textContent = ev.text || '安排';
  const note = document.getElementById('scheduleReminderNote');
  if (note) {
    note.textContent = SCHEDULE_REMINDER_LINES[Math.floor(Math.random() * SCHEDULE_REMINDER_LINES.length)];
  }
  const avatar = document.getElementById('scheduleReminderAvatar');
  if (avatar) {
    const src = (typeof chatSettings !== 'undefined' && chatSettings.otherAvatar) ? chatSettings.otherAvatar : '';
    avatar.innerHTML = src
      ? `<img src="${src}" alt="">`
      : '<img src="icons/icon-heart-192.png" class="default-heart-avatar" alt="">';
  }
  modal.classList.add('show');
}

function scheduleReminderNext() {
  if (scheduleReminderOpen) return;
  const next = scheduleReminderQueue.shift();
  if (!next) return;
  if (!next.preview) calendarReminderMark(next.key);
  scheduleReminderShow(next.ev, next.diff);
}

function closeScheduleReminder(goCalendar) {
  const modal = document.getElementById('scheduleReminderModal');
  if (!modal) return;
  modal.classList.remove('show');
  scheduleReminderOpen = false;
  if (goCalendar) {
    openCalendarPage();
    calendarOpenDay(calendarTodayKey());
    setCalendarDayTab('events');
  }
  setTimeout(scheduleReminderNext, 260);
}

function calendarCheckReminders() {
  if (document.hidden) return;
  const today = calendarTodayKey();
  const day = calendarData[today];
  if (!day || !Array.isArray(day.events) || !day.events.length) return;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  day.events.forEach(ev => {
    if (!ev || ev.done || !ev.time) return;
    const m = String(ev.time).match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return;
    const start = Number(m[1]) * 60 + Number(m[2]);
    const diff = start - nowMin;
    if (diff < 0 || diff > 10) return;
    const key = calendarReminderKey(today, ev);
    if (calendarReminderSeen(key)) return;
    if (scheduleReminderQueue.some(x => x.key === key)) return;
    scheduleReminderQueue.push({ ev, diff, key, preview: false });
  });
  scheduleReminderNext();
}

function calendarReminderPreview() {
  const d = new Date(Date.now() + 10 * 60000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  scheduleReminderQueue.push({
    ev: { time: `${hh}:${mm}`, text: '测试日程：记得喝水' },
    diff: 10,
    key: 'preview',
    preview: true
  });
  scheduleReminderNext();
  return '已显示日程提醒预览';
}

function calendarSaveDay() {
  if (!calendarDraft) return;
  const myNote = document.getElementById('calendarMyNote');
  const hisNote = document.getElementById('calendarHisNote');
  if (myNote) calendarDraft.me.note = myNote.value;
  if (hisNote) calendarDraft.him.note = hisNote.value;
  calendarData[calendarSelectedDate] = calendarDraft;
  calendarSave();
  calendarCloseDay();
  renderCalendarGrid();
  showToast('这一天已保存');
  calendarCheckReminders();
}

function renderCalendarTodayCard() {
  const day = calendarEnsureDay(calendarTodayKey());
  const emoji = document.getElementById('calendarTodayEmoji');
  const mood = document.getElementById('calendarTodayMood');
  const meta = document.getElementById('calendarTodayMeta');
  if (emoji) emoji.textContent = (day.him && day.him.emoji) || '💭';
  if (mood) mood.textContent = (day.him && day.him.label) || '今天';
  if (meta) {
    const me = (day.me && day.me.emoji) ? `我 ${day.me.emoji}` : '我未记录';
    const his = (day.him && day.him.emoji) ? `对方 ${day.him.emoji}` : '对方未记录';
    const w = day.weather ? `${day.weather.emoji || ''}${day.weather.label || ''}` : '';
    const ev = (day.events && day.events.length) ? `${day.events.length} 个安排` : '没有安排';
    meta.textContent = `${w} · ${me} · ${his} · ${ev}`;
  }
}

function renderCalendarGrid() {
  const grid = document.getElementById('calendarGrid');
  if (!grid) return;
  const y = calendarView.getFullYear();
  const m = calendarView.getMonth();
  const title = document.getElementById('calendarMonthTitle');
  if (title) title.textContent = calendarMonthTitle(calendarView);
  renderCalendarTodayCard();
  calendarRenderAnniversaries();
  calendarUpdateDayDecor();
  const anns = calendarAnniversaries();
  const firstDay = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const today = calendarTodayKey();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push('<div class="calendar-day blank"></div>');
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${calPad(m + 1)}-${calPad(d)}`;
    const day = calendarData[key];
    const me = day && day.me ? day.me : {};
    const him = day && day.him ? day.him : {};
    const weather = day && day.weather ? day.weather.emoji : '';
    const hasEvents = day && Array.isArray(day.events) && day.events.length;
    const hasAnniv = anns.some(a => calendarAnniversaryMatches(a, key));
    const moods = `${me.emoji || ''}${him.emoji || ''}`;
    cells.push(`<button class="calendar-day${key === today ? ' today' : ''}${day ? ' has-entry' : ''}${hasAnniv ? ' has-anniv' : ''}" data-cal-date="${key}">
      <span class="calendar-day-num">${d}</span>
      <span class="calendar-day-weather">${weather}</span>
      <span class="calendar-day-moods">${moods}</span>
      ${hasEvents ? '<span class="calendar-day-dot"></span>' : ''}
      ${hasAnniv ? '<span class="calendar-day-anniv"></span>' : ''}
    </button>`);
  }
  while (cells.length % 7 !== 0) cells.push('<div class="calendar-day blank"></div>');
  grid.innerHTML = cells.join('');
  grid.querySelectorAll('[data-cal-date]').forEach(btn => {
    btn.onclick = () => calendarOpenDay(btn.dataset.calDate);
  });
}

function openCalendarPage() {
  if (typeof closePanels === 'function') closePanels();
  if (typeof switchPage === 'function') switchPage('pageCalendar');
  const page = document.getElementById('pageCalendar');
  if (page) page.scrollTop = 0;
  calendarView = new Date();
  renderCalendarGrid();
}

function maybeShowCalendarPopup(force) {
  if (document.hidden && !force) return;
  const today = calendarTodayKey();
  let shown = '';
  try { shown = localStorage.getItem(CALENDAR_POPUP_KEY) || ''; } catch (e) {}
  if (shown === today && !force) return;
  const day = calendarEnsureDay(today);
  if (!day || !day.him) return;
  if (!force) { try { localStorage.setItem(CALENDAR_POPUP_KEY, today); } catch (e) {} }
  const date = calendarParseKey(today);
  const emoji = document.getElementById('calendarPopupEmoji');
  const mood = document.getElementById('calendarPopupMood');
  const weather = document.getElementById('calendarPopupWeather');
  const note = document.getElementById('calendarPopupNote');
  const events = document.getElementById('calendarPopupEvents');
  const dateEl = document.getElementById('calendarPopupDate');
  if (dateEl) dateEl.textContent = `${date.getMonth() + 1}月${date.getDate()}日 · 周${calendarWeekday(today)}`;
  if (emoji) emoji.textContent = day.him.emoji || '💭';
  if (mood) mood.textContent = day.him.label || '今天';
  if (weather) weather.textContent = `${day.weather.emoji || ''} ${day.weather.label || ''}`.trim();
  if (note) note.textContent = day.him.note || '今天没有写什么。';
  if (events) events.textContent = day.events && day.events.length
    ? `🗓 今天有 ${day.events.length} 个安排`
    : '☁️ 今天没有安排';
  const modal = document.getElementById('calendarPopupModal');
  if (modal) modal.classList.add('show');
}

function bindCalendarUI() {
  const back = document.getElementById('backFromCalendar');
  if (back) back.onclick = () => switchPage('pageManager');
  const todayCard = document.getElementById('calendarTodayCard');
  if (todayCard) todayCard.onclick = () => calendarOpenDay(calendarTodayKey());
  const prev = document.getElementById('calendarPrevBtn');
  if (prev) prev.onclick = () => { calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() - 1, 1); renderCalendarGrid(); };
  const next = document.getElementById('calendarNextBtn');
  if (next) next.onclick = () => { calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() + 1, 1); renderCalendarGrid(); };
  const today = document.getElementById('calendarTodayBtn');
  if (today) today.onclick = () => { calendarView = new Date(); renderCalendarGrid(); calendarOpenDay(calendarTodayKey()); };
  const closeDay = document.getElementById('closeCalendarDayBtn');
  if (closeDay) closeDay.onclick = calendarCloseDay;
  document.querySelectorAll('[data-caltab]').forEach(btn => {
    btn.onclick = () => setCalendarDayTab(btn.dataset.caltab);
  });
  const cancelDay = document.getElementById('calendarDayCancel');
  if (cancelDay) cancelDay.onclick = calendarCloseDay;
  const saveDay = document.getElementById('calendarDaySave');
  if (saveDay) saveDay.onclick = calendarSaveDay;
  const addEvent = document.getElementById('calendarAddEvent');
  if (addEvent) addEvent.onclick = calendarAddEvent;
  const popupClose = document.getElementById('calendarPopupClose');
  if (popupClose) popupClose.onclick = () => document.getElementById('calendarPopupModal').classList.remove('show');
  const popupGo = document.getElementById('calendarPopupGo');
  if (popupGo) popupGo.onclick = () => {
    document.getElementById('calendarPopupModal').classList.remove('show');
    openCalendarPage();
    calendarOpenDay(calendarTodayKey());
  };
  const reminderLater = document.getElementById('scheduleReminderLater');
  if (reminderLater) reminderLater.onclick = () => closeScheduleReminder(false);
  const reminderOpen = document.getElementById('scheduleReminderOpen');
  if (reminderOpen) reminderOpen.onclick = () => closeScheduleReminder(true);
  const addAnniv = document.getElementById('calendarAddAnniversaryBtn');
  if (addAnniv) addAnniv.onclick = () => calendarOpenAnniversary(null);
  const closeAnniv = document.getElementById('closeAnniversaryBtn');
  if (closeAnniv) closeAnniv.onclick = calendarCloseAnniversary;
  const cancelAnniv = document.getElementById('anniversaryCancel');
  if (cancelAnniv) cancelAnniv.onclick = calendarCloseAnniversary;
  const saveAnniv = document.getElementById('anniversarySave');
  if (saveAnniv) saveAnniv.onclick = calendarSaveAnniversary;
  document.querySelectorAll('[data-anniv-kind]').forEach(btn => {
    btn.onclick = () => calendarSetAnniversaryKind(btn.dataset.annivKind);
  });
  const annivPopupClose = document.getElementById('anniversaryPopupClose');
  if (annivPopupClose) annivPopupClose.onclick = () => closeAnniversaryPopup(false);
  const annivPopupGo = document.getElementById('anniversaryPopupGo');
  if (annivPopupGo) annivPopupGo.onclick = () => closeAnniversaryPopup(true);
  const detailClose = document.getElementById('annivDetailClose');
  if (detailClose) detailClose.onclick = calendarCloseAnniversaryDetail;
  const detailEdit = document.getElementById('annivDetailEdit');
  if (detailEdit) detailEdit.onclick = calendarEditAnniversaryFromDetail;
  const coverUploadBtn = document.getElementById('anniversaryCoverUploadBtn');
  const coverUpload = document.getElementById('anniversaryCoverUpload');
  if (coverUploadBtn && coverUpload) {
    coverUploadBtn.onclick = () => coverUpload.click();
    coverUpload.onchange = () => {
      const file = coverUpload.files && coverUpload.files[0];
      if (file) calendarOpenCoverCrop(file);
      coverUpload.value = '';
    };
  }
  ['coverCropZoom', 'coverCropX', 'coverCropY'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.oninput = () => {
      coverCropZoom = Number(document.getElementById('coverCropZoom')?.value || 1);
      coverCropX = Number(document.getElementById('coverCropX')?.value || 0);
      coverCropY = Number(document.getElementById('coverCropY')?.value || 0);
      calendarUpdateCoverCropPreview();
    };
  });
  const closeCrop = document.getElementById('closeCoverCropBtn');
  if (closeCrop) closeCrop.onclick = calendarCloseCoverCrop;
  const cancelCrop = document.getElementById('cancelCoverCropBtn');
  if (cancelCrop) cancelCrop.onclick = calendarCloseCoverCrop;
  const confirmCrop = document.getElementById('confirmCoverCropBtn');
  if (confirmCrop) confirmCrop.onclick = calendarConfirmCoverCrop;
}

bindCalendarUI();
calendarEnsureDay(calendarTodayKey());
calendarUpdateDayDecor();
window.addEventListener('app-revealed', () => setTimeout(maybeShowCalendarPopup, 700), { once: true });
setTimeout(maybeShowCalendarPopup, 4200);
setInterval(calendarCheckReminders, 30 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) calendarCheckReminders(); });
window.addEventListener('app-revealed', () => setTimeout(calendarCheckReminders, 1800), { once: true });
window.addEventListener('app-revealed', () => setTimeout(calendarCheckAnniversaryPopup, 2600), { once: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(calendarCheckAnniversaryPopup, 900); });

// 数据管理用
function exportCalendar() { return calendarData; }
function importCalendar(obj) {
  if (!obj || typeof obj !== 'object') return;
  calendarData = obj;
  calendarSave();
  renderCalendarGrid();
}
function clearCalendar() {
  calendarData = {};
  calendarSave();
  renderCalendarGrid();
}
function calendarToday() { return calendarData[calendarTodayKey()] || null; }

window.exportCalendar = exportCalendar;
window.importCalendar = importCalendar;
window.clearCalendar = clearCalendar;
window.openCalendarPage = openCalendarPage;
window.calendarOpenDay = calendarOpenDay;
window.maybeShowCalendarPopup = maybeShowCalendarPopup;
window.calendarToday = calendarToday;
window.calendarCheckReminders = calendarCheckReminders;
window.calendarReminderPreview = calendarReminderPreview;
window.calendarCheckAnniversaryPopup = calendarCheckAnniversaryPopup;
window.calendarAnniversaryPreview = calendarAnniversaryPreview;
