// ===== 日历 / 心情随记 =====
// 每个日期一条记录：天气、我的心情、他的心情、随记、当天日程。
const CALENDAR_KEY = 'echo_calendar';
const CALENDAR_POPUP_KEY = 'echo_calendar_popup_date';

let calendarData = {};
try {
  const saved = JSON.parse(localStorage.getItem(CALENDAR_KEY));
  if (saved && typeof saved === 'object') calendarData = saved;
} catch (e) {}

let calendarView = new Date();
let calendarSelectedDate = '';
let calendarDraft = null;

const CALENDAR_MOOD_ORDER = ['calm', 'happy', 'excited', 'intimate', 'jealous', 'irritated', 'sad', 'anxious', 'waiting', 'sleepy', 'playful', 'proud', 'thoughtful', 'restrained'];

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

function calendarMoodPicker(containerId, side) {
  const box = document.getElementById(containerId);
  if (!box || !calendarDraft) return;
  box.innerHTML = '';
  const current = (calendarDraft[side] && calendarDraft[side].mood) || '';
  CALENDAR_MOOD_ORDER.forEach(tier => {
    if (typeof MOOD_POOLS === 'undefined' || !MOOD_POOLS[tier]) return;
    const info = calendarMoodInfo(tier);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-mood-choice' + (current === tier ? ' active' : '');
    btn.dataset.mood = tier;
    btn.innerHTML = `<span>${info.emoji}</span><small>${info.label}</small>`;
    btn.onclick = () => {
      calendarDraft[side] = Object.assign({}, calendarDraft[side], info);
      calendarMoodPicker('myMoodPicker', 'me');
      calendarMoodPicker('hisMoodPicker', 'him');
    };
    box.appendChild(btn);
  });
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
    const moods = `${me.emoji || ''}${him.emoji || ''}`;
    cells.push(`<button class="calendar-day${key === today ? ' today' : ''}${day ? ' has-entry' : ''}" data-cal-date="${key}">
      <span class="calendar-day-num">${d}</span>
      <span class="calendar-day-weather">${weather}</span>
      <span class="calendar-day-moods">${moods}</span>
      ${hasEvents ? '<span class="calendar-day-dot"></span>' : ''}
    </button>`);
  }
  while (cells.length % 7 !== 0) cells.push('<div class="calendar-day blank"></div>');
  grid.innerHTML = cells.join('');
  grid.querySelectorAll('[data-cal-date]').forEach(btn => {
    btn.onclick = () => calendarOpenDay(btn.dataset.calDate);
  });
}

function openCalendarPage() {
  if (typeof switchPage === 'function') switchPage('pageCalendar');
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
}

bindCalendarUI();
calendarEnsureDay(calendarTodayKey());
window.addEventListener('app-revealed', () => setTimeout(maybeShowCalendarPopup, 700), { once: true });
setTimeout(maybeShowCalendarPopup, 4200);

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
