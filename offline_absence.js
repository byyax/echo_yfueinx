// ===== 不在网站时的离线补写 =====
// 静态网页没开时不能真的后台运行，所以下次打开时按离开时长补：
// 1. 补他错过的每日心情和日程；
// 2. 按聊天设置里的「我不在时他的消息」补几条消息。
const ABSENCE_LAST_KEY = 'echo_last_visit_at';
const ABSENCE_HIDDEN_KEY = 'echo_hidden_at';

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
  const pool = contents.filter(c => c && c.type === 'text' && String(c.val || '').trim() && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(c)));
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

// 生活片段现在存放在状态库「生活片段」页（life_library.js），
// 这里只负责按时间向它要一条，并在归来记录里排布。

function absenceTimeLabel(time) {
  const d = new Date(time);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

function absenceEscape(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// 这一天是否在某段出差/旅行里；出发当天用当天记录里的行程。
// 除了标准的出差/旅行，带地点和结束日期的外地婚礼、探亲也算在外。
function absenceTripForDay(key) {
  try {
    const rec = calendarData && calendarData[key];
    if (rec && Array.isArray(rec.hisSchedule)) {
      const own = rec.hisSchedule.find(ev => ev && ev.endDate && String(ev.endDate) >= key
        && ((typeof hsTripType === 'function' && hsTripType(ev)) || ev.place));
      if (own) {
        return {
          ev: own,
          type: (typeof hsTripType === 'function' && hsTripType(own)) || 'travel',
          place: typeof hsTripPlace === 'function' ? hsTripPlace(own) : (own.place || ''),
          startKey: key
        };
      }
    }
    if (typeof hsFindActiveTrip === 'function') {
      const active = hsFindActiveTrip(key);
      if (active) return active;
    }
    // 标准行程没认出来时，再看前两周有没有带地点的跨天安排。
    const base = calendarParseKey(key);
    for (let offset = 1; offset <= 14; offset++) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
      const prevKey = calDateKey(d);
      const prev = calendarData && calendarData[prevKey];
      if (!prev || !Array.isArray(prev.hisSchedule)) continue;
      for (const ev of prev.hisSchedule) {
        if (!ev || !ev.endDate || String(ev.endDate) < key || !ev.place) continue;
        return {
          startKey: prevKey,
          ev: ev,
          type: (typeof hsTripType === 'function' && hsTripType(ev)) || 'travel',
          place: typeof hsTripPlace === 'function' ? hsTripPlace(ev) : (ev.place || '')
        };
      }
    }
  } catch (e) {}
  return null;
}

// 行程里的那天，居家安排（家宴、朋友局、理发之类）不该再出现在归来记录里。
// 出发当天只保留出门前的安排；用户自己加的、共同行程不动。
function absenceEventConflictsTrip(ev, trip, key) {
  if (!trip || !ev) return false;
  if (ev.tripPart) return false;
  if (typeof hsTripType === 'function' && hsTripType(ev)) return false;
  if (ev.source === 'user' || ev.shared) return false;
  if (trip.startKey && key === trip.startKey) {
    const dep = String((trip.ev && trip.ev.time) || '').match(/^(\d{1,2}):(\d{2})$/);
    const at = String(ev.time || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!dep || !at) return false;
    return (Number(at[1]) * 60 + Number(at[2])) >= (Number(dep[1]) * 60 + Number(dep[2]));
  }
  return true;
}

function absenceBuildEvents(lastAt, now) {
  const start = Number(lastAt) || (now - 6 * 3600000);
  const end = Number(now) || Date.now();
  const schedule = [];
  const first = new Date(start);
  first.setHours(0, 0, 0, 0);
  const last = new Date(end);
  last.setHours(0, 0, 0, 0);
  const tripByDay = new Map();
  for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
    const key = absenceDateKey(d);
    try {
      if (typeof calendarEnsureDay === 'function') calendarEnsureDay(key);
      const list = typeof ensureHisSchedule === 'function' ? ensureHisSchedule(key) : [];
      const trip = absenceTripForDay(key);
      if (trip) tripByDay.set(key, trip);
      (Array.isArray(list) ? list : []).forEach(ev => {
        if (!ev || !ev.time) return;
        if (absenceEventConflictsTrip(ev, trip, key)) return;
        const match = String(ev.time).match(/^(\d{1,2}):(\d{2})$/);
        if (!match) return;
        const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Number(match[1]), Number(match[2]), 0, 0).getTime();
        if (at < start || at > end) return;
        schedule.push({
          time: at,
          title: ev.title || '有事出门',
          icon: ev.icon || '🗓️',
          source: 'schedule'
        });
      });
    } catch (e) {}
  }

  const life = [];
  const hours = Math.max(1, (end - start) / 3600000);
  // 离开越久，片段越多；在外旅行/出差时最多 8 条，居家还是原来的 4 条。
  const maxWant = tripByDay.size ? 8 : 4;
  const want = Math.min(maxWant, Math.max(1, Math.round(hours / 2)));
  const used = new Set();
  const lifeSpan = Math.max(1, end - start - 15 * 60000);
  for (let i = 0; i < want; i++) {
    // 均匀铺在这段时间里，再抖一点，避免全挤在同一天同一时段。
    const base = start + 10 * 60000 + (i + 0.5) * lifeSpan / want;
    const at = Math.max(start + 5 * 60000, Math.min(end - 5 * 60000, base + (Math.random() - 0.5) * 30 * 60000));
    let picked = null;
    const trip = tripByDay.get(absenceDateKey(new Date(at)));
    for (let tries = 0; tries < 4 && !picked; tries++) {
      const sample = (trip && typeof lifeTripPickAt === 'function')
        ? lifeTripPickAt(at, trip)
        : (typeof lifePickAt === 'function' ? lifePickAt(at) : null);
      if (sample && !used.has(sample.text)) picked = sample;
    }
    if (!picked) continue;
    used.add(picked.text);
    life.push({ time: at, title: picked.text, icon: picked.icon, source: 'life' });
  }

  schedule.sort((a, b) => a.time - b.time);
  life.sort((a, b) => a.time - b.time);
  const seen = new Set();
  const unique = list => list.filter(ev => {
    const key = String(ev.title || '').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const uniqueSchedule = unique(schedule);
  const uniqueLife = unique(life);
  return {
    startAt: start,
    endAt: end,
    hours,
    schedule: uniqueSchedule,
    life: uniqueLife,
    events: uniqueSchedule.concat(uniqueLife).sort((a, b) => a.time - b.time)
  };
}

function returnLogRender(host, content, expanded) {
  if (!host) return;
  const sourceEvents = Array.isArray(content && content.events) ? content.events : [];
  const seenTitles = new Set();
  const events = sourceEvents.filter(ev => {
    const key = String(ev && ev.title || '').trim();
    if (!key || seenTitles.has(key)) return false;
    seenTitles.add(key);
    return true;
  });
  // 跨天时加日期小标题；只有一天就只显示时刻，免得啰嗦。
  const multiDay = events.length > 1 && absenceDateKey(new Date(events[0].time)) !== absenceDateKey(new Date(events[events.length - 1].time));
  const limit = 5;
  const showAll = expanded || events.length <= limit;
  const visible = showAll ? events : events.slice(0, limit);
  host.innerHTML = '';
  const back = document.createElement('div');
  back.className = 'returnlog-back';
  host.appendChild(back);
  const card = document.createElement('div');
  card.className = 'returnlog-card';
  const deco = document.createElement('span');
  deco.className = 'returnlog-deco';
  deco.textContent = '✧';
  card.appendChild(deco);
  const motes = document.createElement('span');
  motes.className = 'returnlog-motes';
  motes.innerHTML = '<i></i><i></i><i></i><i></i>';
  card.appendChild(motes);
  const binding = document.createElement('div');
  binding.className = 'returnlog-binding';
  for (let i = 0; i < 4; i++) binding.appendChild(document.createElement('i'));
  card.appendChild(binding);
  const holes = document.createElement('div');
  holes.className = 'returnlog-holes';
  for (let i = 0; i < 4; i++) holes.appendChild(document.createElement('i'));
  card.appendChild(holes);
  const head = document.createElement('div');
  head.className = 'returnlog-head';
  const title = document.createElement('b');
  title.textContent = '归来记录';
  const sub = document.createElement('small');
  sub.textContent = `你不在的 ${Math.max(1, Math.round(Number(content && content.hours) || 1))} 小时`;
  head.appendChild(title); head.appendChild(sub);
  card.appendChild(head);
  const list = document.createElement('div');
  list.className = 'returnlog-list';
  let lastDay = '';
  visible.forEach(ev => {
    const day = absenceDateKey(new Date(ev.time));
    if (multiDay && day !== lastDay) {
      lastDay = day;
      const dayEl = document.createElement('div');
      dayEl.className = 'returnlog-day';
      const d = new Date(ev.time);
      dayEl.textContent = `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
      list.appendChild(dayEl);
    }
    const row = document.createElement('div');
    row.className = 'returnlog-row';
    const time = document.createElement('span');
    time.textContent = absenceTimeLabel(ev.time);
    const icon = document.createElement('em');
    icon.textContent = ev.icon || '·';
    const text = document.createElement('span');
    text.textContent = ev.title;
    row.appendChild(time); row.appendChild(icon); row.appendChild(text);
    list.appendChild(row);
  });
  if (!events.length) {
    const empty = document.createElement('div');
    empty.className = 'returnlog-empty';
    empty.textContent = '这次没有留下什么特别的记录。';
    list.appendChild(empty);
  }
  card.appendChild(list);
  if (events.length > limit) {
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'returnlog-more';
    more.textContent = showAll ? '收起' : `还有 ${events.length - limit} 件 · 展开`;
    more.onclick = () => returnLogRender(host, content, !showAll);
    card.appendChild(more);
  }
  host.appendChild(card);
}

function absenceSendReturnRecord(lastAt, now, events) {
  if (typeof sendMessage !== 'function') return;
  const data = events || absenceBuildEvents(lastAt, now);
  if (!data.events.length) return;
  sendMessage({
    events: data.events,
    startAt: data.startAt,
    endAt: data.endAt,
    hours: data.hours
  }, 'returnlog', false);
}

function absenceResetSchedules(lastAt, now) {
  const from = new Date(lastAt);
  from.setDate(from.getDate() - 10);
  from.setHours(0, 0, 0, 0);
  const to = new Date(now);
  to.setDate(to.getDate() + 1);
  to.setHours(0, 0, 0, 0);
  for (let d = new Date(from); d < to; d.setDate(d.getDate() + 1)) {
    const key = absenceDateKey(d);
    try {
      const day = typeof calendarEnsureDay === 'function' ? calendarEnsureDay(key) : null;
      if (!day) continue;
      day.hisSchedule = [];
      day.hisScheduleGenerated = false;
      delete day.hisScheduleAt;
      delete day.tripItineraryDone;
    } catch (e) {}
  }
  if (typeof calendarSave === 'function') calendarSave();
}

function absencePreviewOpen(hours, resetSchedules, startHour) {
  const h = Math.max(1, Math.min(48, Number(hours) || 6));
  let now = Date.now();
  if (startHour != null && startHour !== '') {
    const base = new Date();
    base.setHours(Math.max(0, Math.min(23, Number(startHour) || 0)), 0, 0, 0);
    now = base.getTime() + h * 3600000;
  }
  const lastAt = now - h * 3600000;
  if (resetSchedules) absenceResetSchedules(lastAt, now);
  absenceFillCalendar(lastAt, now);
  const data = absenceBuildEvents(lastAt, now);
  let modal = document.getElementById('lifePreviewModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lifePreviewModal';
    modal.className = 'modal';
    modal.innerHTML = `<div class="modal-card life-preview-card">
      <div class="life-preview-head"><div><small>LIFE PREVIEW</small><h3>离线模拟</h3></div><button type="button" class="life-preview-close">×</button></div>
      <div class="life-preview-body">
        <section><h4>他的行程</h4><div id="lifePreviewSchedule"></div></section>
        <section><h4>生活片段</h4><div id="lifePreviewLife"></div></section>
        <section><h4>归来记录</h4><div id="lifePreviewCard"></div></section>
      </div>
      <div class="life-preview-foot"><button type="button" data-life-reroll title="会清空这段时间内他的旧行程并重新生成">重置行程并重抽</button><button type="button" data-life-write>写入聊天</button><span id="lifePreviewMeta"></span></div>
    </div>`;
    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
    modal.querySelector('.life-preview-close').onclick = () => modal.classList.remove('show');
  }
  const schedule = document.getElementById('lifePreviewSchedule');
  const life = document.getElementById('lifePreviewLife');
  const preview = document.getElementById('lifePreviewCard');
  const meta = document.getElementById('lifePreviewMeta');
  const rows = list => list.length ? list.map(ev => `<div class="life-preview-row"><span>${absenceTimeLabel(ev.time)}</span><em>${absenceEscape(ev.icon || '·')}</em><b>${absenceEscape(ev.title)}</b></div>`).join('') : '<div class="life-preview-empty">这次没有记录。</div>';
  if (schedule) schedule.innerHTML = rows(data.schedule);
  if (life) life.innerHTML = rows(data.life);
  if (preview) {
    // 必须带上 returnlog-wrap：背面斜纸是绝对定位，裸 div 会让它按整个弹窗铺开。
    preview.className = 'returnlog-wrap';
    returnLogRender(preview, { hours: data.hours, events: data.events });
  }
  if (meta) meta.textContent = `${new Date(data.startAt).toLocaleString()} → ${new Date(data.endAt).toLocaleTimeString()}`;
  const reroll = modal.querySelector('[data-life-reroll]');
  const write = modal.querySelector('[data-life-write]');
  if (reroll) reroll.onclick = () => absencePreviewOpen(h, true, startHour);
  if (write) write.onclick = () => {
    absenceSendReturnRecord(lastAt, now, data);
    if (typeof switchPage === 'function') switchPage('pageChat');
    modal.classList.remove('show');
  };
  modal.classList.add('show');
  return data;
}

// 同一次打开里息屏/切后台后回来：按隐藏时长结算。
// 超过 1 小时按正式离线补消息和归来记录；不足 1 小时只补一轮自动回复。
function absenceIsPc() {
  try {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  } catch (e) { return false; }
}

// 电脑挂机：按自动回复周期补这期间本来会发的消息。
function absenceAutoBackfill(from, to, maxCount) {
  const interval = (typeof chatSettings !== 'undefined' ? Number(chatSettings.autoReplyTime) : 0) || 0;
  if (interval <= 0) return 0;
  const per = typeof autoReplyEffectiveCount === 'function' ? autoReplyEffectiveCount() : 1;
  const cycles = Math.floor((to - from) / (interval * 60000));
  let total = cycles * per;
  if (!total) return 0;
  // 后台期间浏览器可能已经真的发过一些，扣掉，避免重复。
  let already = 0;
  (chatHistory || []).forEach(m => {
    if (m && m.role === 'other' && m.time >= from && m.time <= to) already++;
  });
  total = Math.max(0, total - already);
  if (!total) return 0;
  if (maxCount) total = Math.min(maxCount, total);
  const cards = (typeof contents !== 'undefined' ? contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim() && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(c)));
  const pool = cards.length ? cards : null;
  const span = Math.max(60000, to - from);
  window.__autoMsgSending = true;
  for (let i = 0; i < total; i++) {
    const at = from + span * ((i + 0.5) / total);
    if (pool) {
      const card = pool[Math.floor(Math.random() * pool.length)];
      sendMessage({ val: card.val, cardId: card.id }, 'text', false, null, at);
    } else {
      sendMessage('在忙什么？', 'text', false, null, at);
    }
  }
  window.__autoMsgSending = false;
  return total;
}

function absenceSettleSession() {
  let hiddenAt = 0;
  try { hiddenAt = parseInt(localStorage.getItem(ABSENCE_HIDDEN_KEY) || '0', 10) || 0; } catch (e) {}
  try { localStorage.removeItem(ABSENCE_HIDDEN_KEY); } catch (e) {}
  if (!hiddenAt) return;
  const now = Date.now();
  const gap = now - hiddenAt;
  if (gap < 10 * 60 * 1000) return;
  // 电脑：页面开着就算挂机，自动回复优先；长时间再补归来记录。
  if (absenceIsPc() && !window.__absenceSessionSettling) {
    window.__absenceSessionSettling = true;
    try {
      const longAway = gap >= 60 * 60 * 1000;
      absenceFillCalendar(hiddenAt, now);
      absenceAutoBackfill(hiddenAt, now, longAway ? 14 : 0);
      if (longAway && (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false)) {
        const data = absenceBuildEvents(hiddenAt, now);
        if (data.events.length) setTimeout(() => absenceSendReturnRecord(hiddenAt, now, data), 900);
      }
      try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
      if (typeof lastInteractionTime !== 'undefined') lastInteractionTime = now;
      if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
    } finally {
      setTimeout(() => { window.__absenceSessionSettling = false; }, 1500);
    }
    return;
  }
  if (gap >= 60 * 60 * 1000) {
    if (window.__absenceSessionSettling) return;
    window.__absenceSessionSettling = true;
    try {
      absenceFillCalendar(hiddenAt, now);
      const count = absenceMessageCount(gap);
      if (count) absenceSendMessages(count, hiddenAt, now);
      if (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false) {
        const data = absenceBuildEvents(hiddenAt, now);
        if (data.events.length) {
          setTimeout(() => absenceSendReturnRecord(hiddenAt, now, data), 900);
        }
      }
      try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
      if (typeof lastInteractionTime !== 'undefined') lastInteractionTime = now;
    } finally {
      setTimeout(() => { window.__absenceSessionSettling = false; }, 1500);
    }
    return;
  }
  // 手机：10 分钟～1 小时只补一轮自动回复。
  if (typeof autoReplyCatchUpRound === 'function') {
    autoReplyCatchUpRound();
    if (typeof lastInteractionTime !== 'undefined') lastInteractionTime = now;
  }
}

// 陪睡结束后按挂机/离线结算：复用现有补写，不改原来的完全退出逻辑。
function absenceSettleSleep(from, to) {
  const start = Number(from) || 0;
  const now = Number(to) || Date.now();
  if (!start || now - start < 10 * 60 * 1000) return false;
  if (window.__absenceSessionSettling) return false;
  window.__absenceSessionSettling = true;
  try {
    const gap = now - start;
    absenceFillCalendar(start, now);
    if (absenceIsPc()) {
      const longAway = gap >= 60 * 60 * 1000;
      absenceAutoBackfill(start, now, longAway ? 14 : 0);
      if (longAway && (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false)) {
        const data = absenceBuildEvents(start, now);
        if (data.events.length) setTimeout(() => absenceSendReturnRecord(start, now, data), 900);
      }
    } else if (gap >= 60 * 60 * 1000) {
      const count = absenceMessageCount(gap);
      if (count) absenceSendMessages(count, start, now);
      if (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false) {
        const data = absenceBuildEvents(start, now);
        if (data.events.length) setTimeout(() => absenceSendReturnRecord(start, now, data), 900);
      }
    } else if (typeof autoReplyCatchUpRound === 'function') {
      autoReplyCatchUpRound();
    }
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
    try { localStorage.removeItem(ABSENCE_HIDDEN_KEY); } catch (e) {}
    if (typeof lastInteractionTime !== 'undefined') lastInteractionTime = now;
    if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
  } finally {
    setTimeout(() => { window.__absenceSessionSettling = false; }, 1500);
  }
  return true;
}
window.absenceSettleSleep = absenceSettleSleep;

function absenceRunOnReturn() {
  let lastAt = 0;
  try { lastAt = parseInt(localStorage.getItem(ABSENCE_LAST_KEY) || '0', 10) || 0; } catch (e) {}
  const now = Date.now();
  try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
  try { localStorage.removeItem(ABSENCE_HIDDEN_KEY); } catch (e) {}
  if (!lastAt) return;
  const gap = now - lastAt;
  if (gap < 60 * 60 * 1000) return;
  absenceFillCalendar(lastAt, now);
  const count = absenceMessageCount(gap);
  if (count) absenceSendMessages(count, lastAt, now);
  if (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false) {
    const data = absenceBuildEvents(lastAt, now);
    if (data.events.length) {
      setTimeout(() => absenceSendReturnRecord(lastAt, now, data), 900);
    }
  }
}

// 这次是重新打开页面：旧会话的隐藏时间交给 absenceRunOnReturn，别在同一次可见时重复结算。
try { localStorage.removeItem(ABSENCE_HIDDEN_KEY); } catch (e) {}
window.addEventListener('app-revealed', () => setTimeout(absenceRunOnReturn, 4200), { once: true });
window.addEventListener('beforeunload', () => {
  try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
    try { localStorage.setItem(ABSENCE_HIDDEN_KEY, String(Date.now())); } catch (e) {}
    window.__sleepPendingFrom = 0;
    pcIdleAt = 0;
  } else {
    absenceSettleSession();
  }
});
setInterval(() => {
  if (!document.hidden && !window.__companionSleeping && !window.__sleepPendingFrom) {
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(Date.now())); } catch (e) {}
  }
}, 5 * 60 * 1000);

// ===== 电脑：页面一直开着但人不在，也算挂机 =====
// 记录最后一次真实操作；超过 10 分钟没操作算挂机，回来时按挂机时长结算。
let pcIdleAt = 0;
let pcLastAction = Date.now();
function pcMarkAction() {
  const now = Date.now();
  pcLastAction = now;
  if (window.__sleepPendingFrom || window.__companionSleeping) { pcIdleAt = 0; return; }
  if (!pcIdleAt) return;
  const idleFrom = pcIdleAt;
  pcIdleAt = 0;
  const gap = now - idleFrom;
  if (!absenceIsPc() || gap < 60 * 60 * 1000) return;
  if (window.__absenceSessionSettling) return;
  window.__absenceSessionSettling = true;
  try {
    absenceFillCalendar(idleFrom, now);
    absenceAutoBackfill(idleFrom, now, 14);
    if (typeof chatSettings === 'undefined' || chatSettings.returnLog !== false) {
      const data = absenceBuildEvents(idleFrom, now);
      if (data.events.length) setTimeout(() => absenceSendReturnRecord(idleFrom, now, data), 900);
    }
    try { localStorage.setItem(ABSENCE_LAST_KEY, String(now)); } catch (e) {}
    if (typeof lastInteractionTime !== 'undefined') lastInteractionTime = now;
    if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
  } finally {
    setTimeout(() => { window.__absenceSessionSettling = false; }, 1500);
  }
}
if (absenceIsPc()) {
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, pcMarkAction, { passive: true });
  });
  setInterval(() => {
    if (document.hidden || !absenceIsPc()) return;
    if (window.__sleepPendingFrom || window.__companionSleeping) return;
    pcLastAction = Math.max(pcLastAction, 0);
    if (!pcIdleAt && Date.now() - pcLastAction > 10 * 60 * 1000) {
      pcIdleAt = pcLastAction;
    }
  }, 30000);
}
