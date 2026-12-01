// ===== 他的日程 =====
// 只记录“例外安排”：会议、饭局、家宴、出差、朋友聚会、体检这类需要挪出时间的事。
// 不写起床、通勤、吃饭、健身、打游戏、铲猫砂这种日常流程。
// 日程跟随日历记录一起保存在 echo_calendar 里，不额外占 localStorage 键。

const HIS_SCHEDULE_LIBRARY = [
  // 工作：他负责集团里一个独立项目，不用每天打卡，但该到的场合要到。
  { time: '09:30', title: '集团周会', type: 'work', icon: '📋', days: 'weekday', weight: 4 },
  { time: '14:00', title: '项目进度汇报', type: 'work', icon: '📊', days: 'weekday', weight: 3 },
  { time: '16:00', title: '和合作方碰面', type: 'work', icon: '🤝', days: 'weekday', weight: 2 },
  { time: '18:30', title: '客户饭局', type: 'work', icon: '🍽️', days: 'weekday', weight: 2, evening: true },
  { time: '10:00', title: '去新项目现场看看', type: 'work', icon: '🏗️', days: 'weekday', weight: 2, outdoor: true },
  { time: '15:00', title: '季度复盘会', type: 'work', icon: '📈', days: 'weekday', weight: 1 },
  { time: '11:00', title: '集团临时会议', type: 'work', icon: '📋', days: 'weekday', weight: 2 },
  { time: '20:00', title: '和供应商吃饭', type: 'work', icon: '🍽️', days: 'weekday', weight: 1, evening: true },
  { time: '13:30', title: '面试项目负责人', type: 'work', icon: '🧾', days: 'weekday', weight: 1 },
  { time: '17:30', title: '去店里看新一季陈列', type: 'work', icon: '🛍️', weight: 1, outdoor: true },

  // 家里：频率低，一个月一两次，属于“需要回去一趟”的例外。
  { time: '18:30', title: '回家吃家宴', type: 'family', icon: '🏠', weight: 1, evening: true },
  { time: '19:00', title: '陪长辈吃饭', type: 'family', icon: '🏡', weight: 1, evening: true },
  { time: '10:00', title: '家族聚会', type: 'family', icon: '🏠', days: 'weekend', weight: 1 },
  { time: '15:00', title: '陪母亲去趟画廊', type: 'family', icon: '🖼️', days: 'weekend', weight: 1, outdoor: true },

  // 朋友和社交：周末更常见。
  { time: '20:00', title: '朋友生日局', type: 'social', icon: '🎂', days: 'weekend', weight: 2, evening: true },
  { time: '17:00', title: '朋友婚礼', type: 'social', icon: '💐', days: 'weekend', weight: 1, evening: true },
  { time: '19:30', title: '画展预展', type: 'social', icon: '🖼️', weight: 1, evening: true },
  { time: '14:30', title: '拍卖预展', type: 'social', icon: '🔨', weight: 1 },
  { time: '21:00', title: '私人俱乐部小聚', type: 'social', icon: '🥃', days: 'weekend', weight: 1, evening: true },
  { time: '19:35', title: '去看球赛', type: 'social', icon: '🏟️', days: 'weekend', weight: 2, evening: true },
  { time: '18:30', title: '朋友新店开业', type: 'social', icon: '🎉', weight: 1, evening: true },
  { time: '12:00', title: '和大学同学吃饭', type: 'social', icon: '🍜', days: 'weekend', weight: 1 },
  { time: '19:00', title: '朋友组的局', type: 'social', icon: '🥂', days: 'weekend', weight: 1, evening: true },

  // 个人事务：偶尔需要专门跑一趟。
  { time: '10:00', title: '体检', type: 'personal', icon: '🩺', days: 'weekday', weight: 1 },
  { time: '15:30', title: '牙医复诊', type: 'personal', icon: '🦷', weight: 1 },
  { time: '11:00', title: '去试西装', type: 'personal', icon: '🤵', weight: 1 },
  { time: '14:00', title: '把车送去保养', type: 'personal', icon: '🚗', weight: 1 },
  { time: '09:30', title: '去签证中心', type: 'personal', icon: '🛂', days: 'weekday', weight: 1 },
  { time: '16:00', title: '理疗预约', type: 'personal', icon: '🧘', weight: 1 },
  { time: '15:00', title: '去取改好的衣服', type: 'personal', icon: '🧵', weight: 1 },

  // 休闲：不是日常健身，而是和朋友约好的活动。
  { time: '14:00', title: '电影点映', type: 'leisure', icon: '🎬', days: 'weekend', weight: 1 },
  { time: '19:30', title: '去看演出', type: 'leisure', icon: '🎵', days: 'weekend', weight: 1, evening: true },
  { time: '10:00', title: '和朋友去打球', type: 'leisure', icon: '🏀', days: 'weekend', weight: 2, outdoor: true },
  { time: '16:00', title: '和朋友去攀岩', type: 'leisure', icon: '🧗', days: 'weekend', weight: 1 },
  { time: '11:00', title: '去逛家居店', type: 'leisure', icon: '🪑', days: 'weekend', weight: 1 },
  { time: '15:00', title: '去书店待一会儿', type: 'leisure', icon: '📚', days: 'weekend', weight: 1 },

  // 少数提前一周定下来的远行。
  { time: '08:30', title: '出差 · 去上海', type: 'trip', icon: '✈️', rare: true, weight: 1 },
  { time: '09:00', title: '出差 · 去深圳', type: 'trip', icon: '✈️', rare: true, weight: 1 },
  { time: '07:50', title: '出差 · 去北京', type: 'trip', icon: '✈️', rare: true, weight: 1 },
  { time: '08:00', title: '短途旅行 · 去杭州', type: 'travel', icon: '🧳', rare: true, weight: 1 },
  { time: '10:00', title: '自驾去周边住一晚', type: 'travel', icon: '🚙', rare: true, weight: 1, outdoor: true },
  { time: '18:00', title: '去外地参加朋友婚礼', type: 'social', icon: '💐', rare: true, weight: 1, evening: true }
];

const HIS_SCHEDULE_RAIN = ['rain', 'thunderstorm', 'snow', 'sleet'];

// 给每条日程细分“到底是什么事”，提醒文案才能对得上。
// 旧存档没有 kind 时，也按标题反查一次。
const HIS_SCHEDULE_KIND_BY_TITLE = {
  '集团周会': 'meeting',
  '项目进度汇报': 'project',
  '和合作方碰面': 'meeting',
  '客户饭局': 'client_dinner',
  '去新项目现场看看': 'site',
  '季度复盘会': 'meeting',
  '集团临时会议': 'meeting',
  '和供应商吃饭': 'client_dinner',
  '面试项目负责人': 'interview',
  '去店里看新一季陈列': 'site',
  '回家吃家宴': 'family_home',
  '陪长辈吃饭': 'family_home',
  '家族聚会': 'family_home',
  '陪母亲去趟画廊': 'family_out',
  '朋友生日局': 'social',
  '朋友婚礼': 'social',
  '画展预展': 'social',
  '拍卖预展': 'social',
  '私人俱乐部小聚': 'social',
  '去看球赛': 'leisure',
  '朋友新店开业': 'social',
  '和大学同学吃饭': 'social',
  '朋友组的局': 'social',
  '体检': 'personal',
  '牙医复诊': 'personal',
  '去试西装': 'personal',
  '把车送去保养': 'personal',
  '去签证中心': 'personal',
  '理疗预约': 'personal',
  '去取改好的衣服': 'personal',
  '电影点映': 'leisure',
  '去看演出': 'leisure',
  '和朋友去打球': 'sport',
  '和朋友去攀岩': 'sport',
  '去逛家居店': 'leisure',
  '去书店待一会儿': 'leisure',
  '出差 · 去上海': 'trip',
  '出差 · 去深圳': 'trip',
  '出差 · 去北京': 'trip',
  '短途旅行 · 去杭州': 'travel',
  '自驾去周边住一晚': 'travel',
  '去外地参加朋友婚礼': 'social'
};

const HIS_SCHEDULE_TRANSPORT_BY_TITLE = {
  '出差 · 去上海': 'flight',
  '出差 · 去深圳': 'flight',
  '出差 · 去北京': 'flight',
  '短途旅行 · 去杭州': 'train',
  '自驾去周边住一晚': 'car',
  '去外地参加朋友婚礼': 'train'
};

function hisScheduleKind(ev) {
  return (ev && ev.kind) || HIS_SCHEDULE_KIND_BY_TITLE[(ev && ev.title) || ''] || (ev && ev.type) || 'default';
}

function hisScheduleTransport(ev) {
  return (ev && ev.transport) || HIS_SCHEDULE_TRANSPORT_BY_TITLE[(ev && ev.title) || ''] || '';
}

function hsWeightedPick(pool) {
  if (!pool.length) return null;
  const total = pool.reduce((sum, item) => sum + Math.max(0.01, Number(item.weight) || 1), 0);
  let roll = Math.random() * total;
  for (const item of pool) {
    roll -= Math.max(0.01, Number(item.weight) || 1);
    if (roll <= 0) return item;
  }
  return pool[pool.length - 1];
}

function hsDayDiff(key) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = calendarParseKey(key);
  day.setHours(0, 0, 0, 0);
  return Math.round((day - today) / 86400000);
}

function hsNearbyRare(key, range) {
  const base = calendarParseKey(key);
  for (let offset = -range; offset <= range; offset++) {
    if (!offset) continue;
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    const rec = calendarData[calDateKey(d)];
    if (!rec || !Array.isArray(rec.hisSchedule)) continue;
    if (rec.hisSchedule.some(item => item.rare)) return true;
  }
  return false;
}

function hsEnsureDayRecord(key) {
  let day = calendarData[key];
  if (!day) {
    // 只看未来日程时，不提前生成那一天的他的心情，避免日历上出现“未来心情”。
    day = calendarData[key] = {
      weather: calendarSimulateWeather(calendarParseKey(key)),
      me: null,
      him: null,
      events: [],
      createdAt: Date.now()
    };
    calendarSave();
  } else {
    if (!day.weather) day.weather = calendarSimulateWeather(calendarParseKey(key));
    if (!Array.isArray(day.events)) day.events = [];
  }
  return day;
}

function hsRecentTitles(key, days) {
  const base = calendarParseKey(key);
  const titles = new Set();
  for (let offset = 1; offset <= days; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const rec = calendarData[calDateKey(d)];
    if (!rec || !Array.isArray(rec.hisSchedule)) continue;
    rec.hisSchedule.forEach(item => titles.add(item.title));
  }
  return titles;
}

function hsAllowed(item, weekday, wet, lead, recentTitles) {
  if (item.days === 'weekday' && !weekday) return false;
  if (item.days === 'weekend' && weekday) return false;
  if (item.outdoor && wet) return false;
  if (recentTitles.has(item.title)) return false;
  // 远行只当作已经定下来的计划，不提前太早出现。
  if (item.rare && (lead < 0 || lead > 10)) return false;
  return true;
}

function ensureHisSchedule(key, force) {
  const dateKey = key || calendarTodayKey();
  const day = hsEnsureDayRecord(dateKey);
  if (day.hisScheduleGenerated && !force) return Array.isArray(day.hisSchedule) ? day.hisSchedule : [];
  const date = calendarParseKey(dateKey);
  const dow = date.getDay();
  const weekday = dow > 0 && dow < 6;
  const wet = HIS_SCHEDULE_RAIN.includes(day.weather && day.weather.key);
  const lead = hsDayDiff(dateKey);
  const recentTitles = hsRecentTitles(dateKey, 5);
  const pool = HIS_SCHEDULE_LIBRARY.filter(item => !item.rare && hsAllowed(item, weekday, wet, lead, recentTitles));
  const rarePool = HIS_SCHEDULE_LIBRARY.filter(item => item.rare && hsAllowed(item, weekday, wet, lead, recentTitles));
  const picked = [];

  // 大约每周一次“需要提前定下来”的远行；当天/前一天概率更低，附近已有就不重复。
  const rareChance = lead <= 1 ? 0.018 : 0.075;
  if (rarePool.length && !hsNearbyRare(dateKey, 6) && Math.random() < rareChance) {
    const rare = hsWeightedPick(rarePool);
    if (rare) picked.push(rare);
  }

  if (!picked.length) {
    const roll = Math.random();
    const count = weekday
      ? (roll < 0.48 ? 0 : roll < 0.88 ? 1 : 2)
      : (roll < 0.52 ? 0 : roll < 0.9 ? 1 : 2);
    for (let i = 0; i < count; i++) {
      const remaining = pool.filter(item =>
        !picked.some(x => x.title === item.title) &&
        !recentTitles.has(item.title) &&
        (i === 0 || item.evening || item.type === 'work')
      );
      const pick = hsWeightedPick(remaining);
      if (!pick) break;
      // 第二项只安排在傍晚第一项结束后，避免同日时间打架。
      if (i > 0 && picked[0]) {
        const firstMinutes = hsTimeMinutes(picked[0].time);
        if (hsTimeMinutes(pick.time) <= firstMinutes + 90) continue;
      }
      picked.push(pick);
    }
  }

  day.hisSchedule = picked
    .map(item => ({
      time: item.time,
      title: item.title,
      type: item.type,
      kind: item.kind || HIS_SCHEDULE_KIND_BY_TITLE[item.title] || item.type,
      transport: item.transport || HIS_SCHEDULE_TRANSPORT_BY_TITLE[item.title] || '',
      icon: item.icon,
      rare: !!item.rare
    }))
    .sort((a, b) => hsTimeMinutes(a.time) - hsTimeMinutes(b.time));
  day.hisScheduleGenerated = true;
  day.hisScheduleAt = Date.now();
  calendarSave();
  return day.hisSchedule;
}

function hsTimeMinutes(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

function ensureHisScheduleRange(count) {
  const list = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const key = calDateKey(d);
    list.push({ key, items: ensureHisSchedule(key) });
  }
  return list;
}

function regenerateHisSchedule(key) {
  const dateKey = key || calendarTodayKey();
  return ensureHisSchedule(dateKey, true);
}

window.ensureHisSchedule = ensureHisSchedule;
window.ensureHisScheduleRange = ensureHisScheduleRange;
window.regenerateHisSchedule = regenerateHisSchedule;
window.hisScheduleKind = hisScheduleKind;
window.hisScheduleTransport = hisScheduleTransport;
