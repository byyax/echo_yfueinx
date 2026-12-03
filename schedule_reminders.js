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

// ===== 提前一天主动提一句明天的安排 =====
// 不是提醒，只是他顺手告诉你一声；不覆盖日常会议，只挑家里、朋友、饭局和出行。
const HIS_PLAN_MENTION_KEY = 'echo_his_plan_mentioned';

const HIS_PLAN_MENTION_LINES = {
  family_home: ['明天回主宅吃饭，可能晚一点回你。', '明天家里叫我回去一趟，先跟你说一声。'],
  family_brother: ['明天我哥过来，晚上一起吃个饭。', '明天和我哥见一面，晚点回来。'],
  friend_home: ['明天朋友来家里，我可能要晚点回你。', '明天家里有朋友过来，先跟你说一声。'],
  invited_out: ['明天朋友约我出去，先跟你说一声。', '明天可能被朋友叫出去，晚点再聊。'],
  client_dinner: ['明天有个饭局，可能会晚一点回来。', '明天晚上要应酬一下，别等我。'],
  trip: ['明天要出趟门，晚点收拾东西。', '明天一早就走，今晚早点睡。'],
  travel: ['明天准备出去走走，先跟你说一声。', '明天不在家，回来给你带东西。']
};

function hisPlanMentionStore() {
  let store = {};
  try {
    const raw = JSON.parse(localStorage.getItem(HIS_PLAN_MENTION_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
  } catch (e) {}
  return store;
}

function hisPlanMentionMark(key) {
  const store = hisPlanMentionStore();
  const cutoff = Date.now() - 45 * 86400000;
  store[key] = Date.now();
  Object.keys(store).forEach(k => { if (!(store[k] > cutoff)) delete store[k]; });
  try { localStorage.setItem(HIS_PLAN_MENTION_KEY, JSON.stringify(store)); } catch (e) {}
}

function mentionTomorrowPlan() {
  if (document.hidden || typeof sendMessage !== 'function') return;
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
  const now = new Date();
  const hour = now.getHours();
  if (hour < 9 || hour > 23) return;
  if (typeof hsDateKeyAfter !== 'function' || typeof calendarTodayKey !== 'function') return;
  const tomorrow = hsDateKeyAfter(calendarTodayKey(), 1);
  const items = typeof ensureHisSchedule === 'function' ? ensureHisSchedule(tomorrow) : [];
  const store = hisPlanMentionStore();
  const candidates = items.filter(ev => {
    if (!ev || !ev.time) return false;
    const kind = typeof hisScheduleKind === 'function' ? hisScheduleKind(ev) : (ev.kind || ev.type);
    if (!HIS_PLAN_MENTION_LINES[kind]) return false;
    return !store['plan|' + tomorrow + '|' + (ev.id || ev.time + '|' + ev.title)];
  });
  if (!candidates.length) return;
  if (Math.random() > 0.5) return;
  const ev = candidates[Math.floor(Math.random() * candidates.length)];
  const kind = typeof hisScheduleKind === 'function' ? hisScheduleKind(ev) : (ev.kind || ev.type);
  const pool = HIS_PLAN_MENTION_LINES[kind] || [];
  if (!pool.length) return;
  const line = scheduleChatPick(pool);
  sendMessage({ val: line }, 'text', false, scheduleChatQuote('他的日程', ev.time, ev.title, 'his', ev.endTime, ev.endDate));
  hisPlanMentionMark('plan|' + tomorrow + '|' + (ev.id || ev.time + '|' + ev.title));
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
window.addEventListener('app-revealed', () => setTimeout(mentionTomorrowPlan, 7000), { once: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) setTimeout(checkScheduleChatReminders, 900);
});

window.checkScheduleChatReminders = checkScheduleChatReminders;
window.sendMyScheduleChatReminder = sendMyScheduleChatReminder;
window.sendHisScheduleChatReminder = sendHisScheduleChatReminder;
