// ===== 日程提醒：聊天里的引用消息 =====
// 我的日程：到点前 10 分钟，他引用“我的日程”并提醒我。
// 他的日程：到点前 10 分钟，他引用“他的日程”，说自己要去忙了。
// 弹窗仍然由 calendar.js 负责；这里只负责聊天消息，避免文案和逻辑挤在一起。

const SCHEDULE_CHAT_REMIND_KEY = 'echo_schedule_chat_reminded';
const SCHEDULE_CHAT_WINDOW_MIN = 10;
const SCHEDULE_CHAT_KEEP_MS = 30 * 86400000;

function scheduleChatStore() {
  let store = {};
  try {
    const raw = JSON.parse(localStorage.getItem(SCHEDULE_CHAT_REMIND_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
  } catch (e) {}
  return store;
}

function scheduleChatSave(store) {
  const cutoff = Date.now() - SCHEDULE_CHAT_KEEP_MS;
  Object.keys(store).forEach(key => { if (!(store[key] > cutoff)) delete store[key]; });
  try { localStorage.setItem(SCHEDULE_CHAT_REMIND_KEY, JSON.stringify(store)); } catch (e) {}
}

function scheduleChatSeen(key) {
  const store = scheduleChatStore();
  return !!(store[key] > 0);
}

function scheduleChatMark(key) {
  const store = scheduleChatStore();
  store[key] = Date.now();
  scheduleChatSave(store);
}

function scheduleChatEventKey(kind, dayKey, ev) {
  return kind + '|' + dayKey + '|' + (ev.id || ((ev.time || '') + '|' + (ev.text || ev.title || '')));
}

function scheduleChatPick(lines) {
  return lines[Math.floor(Math.random() * lines.length)] || '';
}

function scheduleChatQuote(sender, time, text, side, endTime, endDate) {
  const range = time
    ? (typeof calendarPlanTimeLabel === 'function'
      ? calendarPlanTimeLabel(time, endTime, endDate)
      : (endTime && endTime !== time ? `${time}–${endTime}` : time))
    : '';
  return {
    sender,
    text: `${range} ${text || ''}`.trim(),
    time: Date.now(),
    kind: 'schedule',
    scheduleSide: side === 'me' ? 'me' : (side === 'shared' ? 'shared' : 'his'),
    scheduleTime: time || '',
    scheduleEndTime: endTime || '',
    scheduleEndDate: endDate || '',
    scheduleTitle: text || ''
  };
}

function sendMyScheduleChatReminder(dayKey, ev, force) {
  if (typeof sendMessage !== 'function' || !ev || !ev.time || ev.done) return false;
  const key = scheduleChatEventKey('me', dayKey, ev);
  if (!force && scheduleChatSeen(key)) return false;
  const line = scheduleChatPick(MY_SCHEDULE_REMINDER_LINES);
  sendMessage({ val: line }, 'text', false, scheduleChatQuote('我的日程', ev.time, ev.text, 'me', ev.endTime, ev.endDate));
  scheduleChatMark(key);
  return true;
}

function sendHisScheduleChatReminder(dayKey, ev, force) {
  if (typeof sendMessage !== 'function' || !ev || !ev.time) return false;
  const key = scheduleChatEventKey('his', dayKey, ev);
  if (!force && scheduleChatSeen(key)) return false;
  const kind = typeof hisScheduleKind === 'function' ? hisScheduleKind(ev) : (ev.kind || ev.type || 'default');
  const transport = typeof hisScheduleTransport === 'function' ? hisScheduleTransport(ev) : (ev.transport || '');
  const transportPool = HIS_TRANSPORT_REMINDER_LINES[transport];
  const pool = ev.shared && typeof SHARED_SCHEDULE_REMINDER_LINES !== 'undefined'
    ? SHARED_SCHEDULE_REMINDER_LINES
    : ((kind === 'trip' || kind === 'travel') && transportPool
      ? transportPool
      : (HIS_SCHEDULE_REMINDER_LINES[kind] || HIS_SCHEDULE_REMINDER_LINES.default));
  const line = scheduleChatPick(pool);
  sendMessage({ val: line }, 'text', false, scheduleChatQuote(ev.shared ? '共同行程' : '他的日程', ev.time, ev.title, ev.shared ? 'shared' : 'his', ev.endTime, ev.endDate));
  scheduleChatMark(key);
  return true;
}

function scheduleChatMinutes(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : -1;
}

function checkScheduleChatReminders() {
  if (document.hidden) return;
  const today = calendarTodayKey();
  const day = calendarData[today];
  if (!day) return;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  (Array.isArray(day.events) ? day.events : []).forEach(ev => {
    if (!ev || ev.done || ev.shared || ev.owner === 'both') return;
    const start = scheduleChatMinutes(ev.time);
    if (start < 0) return;
    const diff = start - nowMin;
    if (diff >= 0 && diff <= SCHEDULE_CHAT_WINDOW_MIN) {
      sendMyScheduleChatReminder(today, ev, false);
    }
  });

  const hisItems = typeof ensureHisSchedule === 'function' ? ensureHisSchedule(today) : [];
  hisItems.forEach(ev => {
    const start = scheduleChatMinutes(ev.time);
    if (start < 0) return;
    const diff = start - nowMin;
    if (diff >= 0 && diff <= SCHEDULE_CHAT_WINDOW_MIN) {
      sendHisScheduleChatReminder(today, ev, false);
    }
  });
}

setInterval(checkScheduleChatReminders, 30 * 1000);
window.addEventListener('app-revealed', () => setTimeout(checkScheduleChatReminders, 1800), { once: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) setTimeout(checkScheduleChatReminders, 900);
});

window.checkScheduleChatReminders = checkScheduleChatReminders;
window.sendMyScheduleChatReminder = sendMyScheduleChatReminder;
window.sendHisScheduleChatReminder = sendHisScheduleChatReminder;
