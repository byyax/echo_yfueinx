// ===== 不在网站时的离线补写 =====
// 静态网页没开时不能真的后台运行，所以下次打开时按离开时长补：
// 1. 补他错过的每日心情和日程；
// 2. 按聊天设置里的「我不在时他的消息」补几条消息。
const ABSENCE_LAST_KEY = 'echo_last_visit_at';

function absenceDateKey(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function absenceMessageCount(gapMs) {
  const level = (typeof chatSettings !== 'undefined' && chatSettings.absenceMsg) || 'low';
  if (level === 'off' || typeof contents === 'undefined') return 0;
  const hours = gapMs / 3600000;
  if (hours < 1) return 0;
  if (level === 'low') return hours >= 6 && Math.random() < 0.6 ? 1 : 0;
  if (level === 'high') {
    // 按离开时长连续增长，不再 6 小时以后一直只有 4～5 条。
    return Math.min(14, Math.max(2, Math.round(hours * 1.1) + Math.floor(Math.random() * 3)));
  }
  return Math.min(9, Math.max(1, Math.round(hours * 0.55) + Math.floor(Math.random() * 2)));
}

function absenceSendMessages(count, lastAt, now) {
  if (!count || typeof sendMessage !== 'function') return;
  const pool = contents.filter(c => c && c.type === 'text' && String(c.val || '').trim());
  if (!pool.length) return;
  const end = Number(now) || Date.now();
  const start = Number(lastAt) || (end - 6 * 3600000);
  const span = Math.max(10 * 60000, end - start - 5 * 60000);
  const times = [];
  for (let i = 0; i < count; i++) {
    times.push(start + span * ((i + 0.5) / count) + (Math.random() - 0.5) * 6 * 60000);
  }
  times.sort((a, b) => a - b);
  const used = new Set();
  times.forEach(time => {
    let card = null;
    for (let tries = 0; tries < 8 && !card; tries++) {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      if (candidate && !used.has(candidate.id)) card = candidate;
    }
    if (!card) card = pool[Math.floor(Math.random() * pool.length)];
    used.add(card.id);
    sendMessage({ val: card.val, cardId: card.id }, 'text', false, null, Math.max(start, Math.min(end, time)));
  });
  if (typeof showToast === 'function') showToast(`你不在的时候，他给你发了 ${count} 条消息`);
}

function absenceFillCalendar(lastAt, now) {
  if (typeof calendarEnsureDay !== 'function') return;
  const last = new Date(lastAt);
  const today = new Date(now);
  last.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const gapDays = Math.floor((today - last) / 86400000);
  const days = Math.min(6, Math.max(0, gapDays));
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
  for (let i = 0; i <= days; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = absenceDateKey(d);
    try {
      calendarEnsureDay(key);
      if (typeof ensureHisSchedule === 'function') ensureHisSchedule(key);
    } catch (e) {}
  }
  if (typeof calendarSave === 'function') calendarSave();
}

function absenceRunOnReturn() {
  let lastAt = 0;
  try { lastAt = parseInt(localStorage.getItem(ABSENCE_LAST_KEY) || '0', 10) || 0; } catch (e) {}
  const now = Date.now();
  try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
  if (!lastAt) return;
  const gap = now - lastAt;
  if (gap < 60 * 60 * 1000) return;
  absenceFillCalendar(lastAt, now);
  const count = absenceMessageCount(gap);
  if (count) absenceSendMessages(count, lastAt, now);
}

window.addEventListener('app-revealed', () => setTimeout(absenceRunOnReturn, 4200), { once: true });
window.addEventListener('beforeunload', () => {
  try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
  }
});
setInterval(() => {
  if (!document.hidden) {
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
  }
}, 5 * 60 * 1000);
