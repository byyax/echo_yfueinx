// ===== 他发起的共同行程 =====
// 他发一张选择卡，问你要不要一起出门；同意后直接加到日历，并浮出底部提示。
// 点「改个时间」才打开日历表单，让你自己挑时间。

const SHARED_SCHEDULE_TEXTS = [
  { text: '出门走走', title: '一起出门走走', when: 'weekend', duration: [60, 120] },
  { text: '吃个饭', title: '一起吃饭', when: 'any', duration: [40, 70] },
  { text: '去看展', title: '一起去看展', when: 'weekend', duration: [90, 150] },
  { text: '去逛逛', title: '一起逛逛', when: 'weekend', duration: [90, 150] }
];

const SHARED_SCHEDULE_REMINDER_LINES = [
  '快到我们约好的时间了，我很期待。',
  '快到点了，我准备出门。想到要见你，心情很好。',
  '时间差不多了，我们待会儿见。',
  '我准备出发了，今天心情很好。'
];

// 法定节假日/调休假期，用来避免工作日邀请看展。后续年份可以继续往下补。
const SHARED_HOLIDAY_RANGES = [
  { from: '2026-01-01', to: '2026-01-03', name: '元旦' },
  { from: '2026-02-16', to: '2026-02-22', name: '春节' },
  { from: '2026-04-04', to: '2026-04-06', name: '清明' },
  { from: '2026-05-01', to: '2026-05-05', name: '劳动节' },
  { from: '2026-06-19', to: '2026-06-21', name: '端午' },
  { from: '2026-09-25', to: '2026-09-27', name: '中秋' },
  { from: '2026-10-01', to: '2026-10-07', name: '国庆' },
  { from: '2027-01-01', to: '2027-01-03', name: '元旦' },
  { from: '2027-02-05', to: '2027-02-11', name: '春节' },
  { from: '2027-04-03', to: '2027-04-05', name: '清明' },
  { from: '2027-05-01', to: '2027-05-05', name: '劳动节' },
  { from: '2027-06-09', to: '2027-06-11', name: '端午' },
  { from: '2027-09-15', to: '2027-09-17', name: '中秋' },
  { from: '2027-10-01', to: '2027-10-07', name: '国庆' }
];

function sharedHolidayName(dateKey) {
  const key = String(dateKey || '');
  const hit = SHARED_HOLIDAY_RANGES.find(x => key >= x.from && key <= x.to);
  return hit ? hit.name : '';
}

function sharedScheduleDateKey(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function sharedScheduleWeekday(d) {
  return '日一二三四五六'[d.getDay()];
}

function sharedScheduleAddMinutes(time, minutes) {
  const m = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const raw = Number(m[1]) * 60 + Number(m[2]) + minutes;
  const total = Math.round(raw / 5) * 5 % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function pickSharedScheduleDay(item) {
  const now = new Date();
  const weekendOnly = item && item.when === 'weekend';
  const candidates = [];
  for (let offset = 1; offset <= (weekendOnly ? 14 : 7); offset++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const dow = d.getDay();
    const weekend = dow === 0 || dow === 6;
    const holiday = sharedHolidayName(sharedScheduleDateKey(d));
    if (weekendOnly && !weekend && !holiday) continue;
    candidates.push({ d, weight: (weekend || holiday) ? 3 : 1 });
  }
  if (!candidates.length) return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const total = candidates.reduce((sum, x) => sum + x.weight, 0);
  let roll = Math.random() * total;
  for (const candidate of candidates) {
    roll -= candidate.weight;
    if (roll <= 0) return candidate.d;
  }
  return candidates[candidates.length - 1].d;
}

function pickSharedScheduleTime(item, d) {
  const offday = d.getDay() === 0 || d.getDay() === 6 || !!sharedHolidayName(sharedScheduleDateKey(d));
  if (item && item.text === '去看展') return ['14:00', '15:00', '16:00'][Math.floor(Math.random() * 3)];
  if (item && item.text === '吃个饭') {
    const times = offday ? ['12:00', '18:30', '19:30'] : ['18:30', '19:30'];
    return times[Math.floor(Math.random() * times.length)];
  }
  if (!offday) return ['18:30', '19:30'][Math.floor(Math.random() * 2)];
  return ['15:00', '16:00', '18:30'][Math.floor(Math.random() * 3)];
}

function sharedScheduleDateLabel(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (!parts[0]) return '';
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  return `${d.getMonth() + 1}/${d.getDate()} 周${sharedScheduleWeekday(d)}`;
}

function sharedScheduleTimeLabel(time, endTime) {
  return endTime && endTime !== time ? `${time}–${endTime}` : (time || '');
}

function sendSharedScheduleInvite() {
  if (typeof sendMessage !== 'function') return false;
  const item = SHARED_SCHEDULE_TEXTS[Math.floor(Math.random() * SHARED_SCHEDULE_TEXTS.length)];
  const d = pickSharedScheduleDay(item);
  const time = pickSharedScheduleTime(item, d);
  const duration = item.duration || [60, 120];
  const minutes = duration[0] + Math.floor(Math.random() * (duration[1] - duration[0] + 1));
  const endTime = Math.random() < 0.7 ? sharedScheduleAddMinutes(time, minutes) : '';
  const dateKey = sharedScheduleDateKey(d);
  const dateLabel = sharedScheduleDateLabel(dateKey);
  const timeLabel = sharedScheduleTimeLabel(time, endTime);
  const period = typeof solarPeriodLabelAt === 'function'
    ? (solarPeriodLabelAt(dateKey, time, 'him') || '下午')
    : (time >= '18:00' ? '傍晚' : (time < '14:00' ? '中午' : '下午'));
  const title = `${dateLabel}${period}，${item.title}？`;
  const content = {
    title,
    options: [
      { text: '好呀', reply: '那就说定了。我很期待。', myText: '好呀。', scheduleAction: 'accept' },
      { text: '改个时间', reply: '好，你选你有空的时间就好。', myText: '改个时间吧。', scheduleAction: 'adjust' },
      { text: '不然下次吧？', reply: '好，那下次吧。等你有空我们再约。', myText: '不然下次吧？', scheduleAction: 'decline' }
    ],
    pickCount: 1,
    chosen: [],
    val: title,
    scheduleInvite: {
      dateKey,
      dateLabel,
      time,
      endTime,
      timeLabel,
      text: item.title
    }
  };
  sendMessage(content, 'choice', false);
  return true;
}

function openSharedScheduleDraft(invite, adjustTime) {
  if (!invite || typeof openCalendarPage !== 'function' || typeof calendarOpenDay !== 'function') return;
  openCalendarPage('pageChat');
  setTimeout(() => {
    calendarOpenDay(invite.dateKey);
    if (typeof setCalendarDayTab === 'function') setCalendarDayTab('events');
    setTimeout(() => {
      const owner = document.getElementById('calendarEventOwner');
      const time = document.getElementById('calendarEventTime');
      const end = document.getElementById('calendarEventEndTime');
      const text = document.getElementById('calendarEventText');
      if (owner) owner.value = 'both';
      if (time) time.value = adjustTime ? '' : (invite.time || '');
      if (end) end.value = adjustTime ? '' : (invite.endTime || '');
      if (text) text.value = invite.text || '一起出门走走';
      if (text) text.focus();
    }, 120);
  }, 180);
}

let sharedScheduleNoticeTimer = null;

function hideSharedScheduleNotice() {
  if (sharedScheduleNoticeTimer) { clearTimeout(sharedScheduleNoticeTimer); sharedScheduleNoticeTimer = null; }
  const el = document.getElementById('sharedScheduleNotice');
  if (el) el.classList.remove('show');
}

function showSharedScheduleNotice(invite) {
  const el = document.getElementById('sharedScheduleNotice');
  if (!el || !invite) return;
  const text = el.querySelector('#sharedScheduleNoticeText');
  if (text) text.textContent = `${invite.dateLabel || sharedScheduleDateLabel(invite.dateKey)} ${invite.timeLabel || sharedScheduleTimeLabel(invite.time, invite.endTime)} · ${invite.text || '共同行程'}`;
  el.dataset.dateKey = invite.dateKey || '';
  el.classList.add('show');
  if (sharedScheduleNoticeTimer) clearTimeout(sharedScheduleNoticeTimer);
  sharedScheduleNoticeTimer = setTimeout(hideSharedScheduleNotice, 9000);
}

function openSharedScheduleNotice() {
  const el = document.getElementById('sharedScheduleNotice');
  hideSharedScheduleNotice();
  if (typeof openCalendarPage !== 'function') return;
  openCalendarPage('pageChat');
  setTimeout(() => {
    if (typeof calendarOpenScheduleTab === 'function') calendarOpenScheduleTab('pageChat');
  }, 180);
}

function acceptSharedScheduleInvite(invite) {
  if (!invite || typeof calendarEnsureDay !== 'function' || typeof calendarAddPlan !== 'function') return false;
  const day = calendarEnsureDay(invite.dateKey);
  calendarAddPlan(day, 'both', invite.time, invite.text, invite.endTime);
  if (typeof calendarSave === 'function') calendarSave();
  if (typeof renderCalendarGrid === 'function') renderCalendarGrid();
  showSharedScheduleNotice(invite);
  return true;
}

const SHARED_SCHEDULE_CANCEL_LINES = [
  '好，那这次先不去，等你有空我们再约。',
  '好，这次先算了，下次再一起。',
  '嗯，没关系，等你方便了我们再约。'
];

function sharedScheduleReactToCancel(ev) {
  if (typeof sendMessage !== 'function') return;
  const line = SHARED_SCHEDULE_CANCEL_LINES[Math.floor(Math.random() * SHARED_SCHEDULE_CANCEL_LINES.length)];
  setTimeout(() => {
    sendMessage({ val: line }, 'text', false);
  }, 900 + Math.random() * 800);
}

function handleSharedScheduleInviteChoice(invite, opt) {
  if (!invite || !opt) return;
  if (opt.scheduleAction === 'decline') return;
  if (opt.scheduleAction === 'accept') {
    if (typeof boostMoodQuiet === 'function') {
      boostMoodQuiet('happy', 2.2, 10 * 60000);
      boostMoodQuiet('excited', 1.6, 10 * 60000);
    }
    acceptSharedScheduleInvite(invite);
    return;
  }
  openSharedScheduleDraft(invite, true);
}

const sharedScheduleNoticeEl = document.getElementById('sharedScheduleNotice');
if (sharedScheduleNoticeEl) sharedScheduleNoticeEl.onclick = openSharedScheduleNotice;
const sharedScheduleNoticeView = document.getElementById('sharedScheduleNoticeView');
if (sharedScheduleNoticeView) {
  sharedScheduleNoticeView.onclick = e => {
    e.stopPropagation();
    openSharedScheduleNotice();
  };
}

window.sendSharedScheduleInvite = sendSharedScheduleInvite;
window.openSharedScheduleDraft = openSharedScheduleDraft;
window.handleSharedScheduleInviteChoice = handleSharedScheduleInviteChoice;
window.showSharedScheduleNotice = showSharedScheduleNotice;
window.acceptSharedScheduleInvite = acceptSharedScheduleInvite;
window.sharedScheduleReactToCancel = sharedScheduleReactToCancel;
