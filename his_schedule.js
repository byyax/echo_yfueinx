// ===== 他的日程 =====
// 他定居在上海，日程时间按上海当地（北京时间）的作息排。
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
  { time: '19:00', title: '公司项目对接', type: 'work', icon: '💻', weight: 2, evening: true },

  // 研究生：一边读研一边参与公司项目，学校在理工科方向。
  { time: '09:00', title: '研究生组会', type: 'study', icon: '🎓', days: 'weekday', weight: 2 },
  { time: '14:00', title: '实验室项目讨论', type: 'study', icon: '🔬', days: 'weekday', weight: 2 },
  { time: '16:00', title: '和导师见面', type: 'study', icon: '📖', days: 'weekday', weight: 2 },
  { time: '10:30', title: '去学校交材料', type: 'study', icon: '🎓', days: 'weekday', weight: 1 },
  { time: '13:30', title: '研究生课程', type: 'study', icon: '📚', days: 'weekday', weight: 1 },
  { time: '13:00', title: '去合作实验室', type: 'study', icon: '🧪', weight: 1, outdoor: true },
  { time: '19:30', title: '赶论文和实验报告', type: 'study', icon: '📝', weight: 1, evening: true },
  { time: '20:00', title: '和同学讨论课题', type: 'study', icon: '☕', weight: 1, evening: true },

  // 家里：频率低，一个月一两次，属于“需要回去一趟”的例外。
  { time: '18:30', title: '回家吃家宴', type: 'family', icon: '🏠', weight: 1, evening: true },
  { time: '19:00', title: '陪长辈吃饭', type: 'family', icon: '🏡', weight: 1, evening: true },
  { time: '10:00', title: '家族聚会', type: 'family', icon: '🏠', days: 'weekend', weight: 1 },
  { time: '15:00', title: '陪母亲去趟画廊', type: 'family', icon: '🖼️', days: 'weekend', weight: 1, outdoor: true },
  { time: '18:30', title: '回主宅和家人吃饭', type: 'family', icon: '🏡', weight: 1, evening: true },
  { time: '12:30', title: '和家人吃顿便饭', type: 'family', icon: '🍚', weight: 1 },
  { time: '19:00', title: '和哥哥见面', type: 'family', icon: '👬', weight: 1, evening: true },
  { time: '17:30', title: '哥哥来家里坐坐', type: 'family', icon: '🛋️', weight: 1, evening: true },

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
  { time: '19:00', title: '朋友来家里吃饭', type: 'social', icon: '🍲', weight: 1, evening: true },
  { time: '16:30', title: '朋友来家里坐坐', type: 'social', icon: '☕', weight: 1, evening: true },
  { time: '18:00', title: '被朋友叫出去', type: 'social', icon: '🚪', weight: 1, evening: true },
  { time: '20:00', title: '朋友约去新开的店', type: 'social', icon: '🛍️', weight: 1, evening: true },

  // 个人事务：偶尔需要专门跑一趟。
  { time: '10:00', title: '体检', type: 'personal', icon: '🩺', days: 'weekday', weight: 1 },
  { time: '15:30', title: '牙医复诊', type: 'personal', icon: '🦷', weight: 1 },
  { time: '11:00', title: '去试西装', type: 'personal', icon: '🤵', weight: 1 },
  { time: '14:00', title: '把车送去保养', type: 'personal', icon: '🚗', weight: 1 },
  { time: '09:30', title: '去签证中心', type: 'personal', icon: '🛂', days: 'weekday', weight: 1 },
  { time: '16:00', title: '理疗预约', type: 'personal', icon: '🧘', weight: 1 },
  { time: '15:00', title: '去理发', type: 'personal', icon: '💈', weight: 1 },
  { time: '15:00', title: '去取改好的衣服', type: 'personal', icon: '🧵', weight: 1 },

  // 休闲：不是日常健身，而是和朋友约好的活动。
  { time: '14:00', title: '电影点映', type: 'leisure', icon: '🎬', days: 'weekend', weight: 1 },
  { time: '19:30', title: '去看演出', type: 'leisure', icon: '🎵', days: 'weekend', weight: 1, evening: true },
  { time: '10:00', title: '和朋友去打球', type: 'leisure', icon: '🏀', days: 'weekend', weight: 2, outdoor: true },
  { time: '16:00', title: '和朋友去攀岩', type: 'leisure', icon: '🧗', days: 'weekend', weight: 1 },
  { time: '11:00', title: '去逛家居店', type: 'leisure', icon: '🪑', days: 'weekend', weight: 1 },
  { time: '15:00', title: '去书店待一会儿', type: 'leisure', icon: '📚', days: 'weekend', weight: 1 },

  // 少数提前一周定下来的远行。
  { time: '14:00', title: '临时出差 · 去深圳', type: 'trip', icon: '✈️', rare: true, urgent: true, weight: 1, place: '深圳' },
  { time: '09:00', title: '临时出差 · 去上海', type: 'trip', icon: '✈️', rare: true, urgent: true, weight: 1, place: '上海' },
  { time: '08:30', title: '出差 · 去上海', type: 'trip', icon: '✈️', rare: true, weight: 1, place: '上海' },
  { time: '09:00', title: '出差 · 去深圳', type: 'trip', icon: '✈️', rare: true, weight: 1, place: '深圳' },
  { time: '07:50', title: '出差 · 去北京', type: 'trip', icon: '✈️', rare: true, weight: 1, place: '北京' },
  { time: '08:00', title: '短途旅行 · 去杭州', type: 'travel', icon: '🧳', rare: true, weight: 1, place: '杭州' },
  { time: '07:40', title: '短途旅行 · 去苏州', type: 'travel', icon: '🧳', rare: true, weight: 1, place: '苏州' },
  { time: '08:10', title: '短途旅行 · 去南京', type: 'travel', icon: '🧳', rare: true, weight: 1, place: '南京' },
  { time: '08:20', title: '旅行 · 去青岛', type: 'travel', icon: '🧳', rare: true, weight: 0.8, place: '青岛', months: [12, 1, 2] },
  { time: '08:30', title: '旅行 · 去威海', type: 'travel', icon: '🧳', rare: true, weight: 0.7, place: '威海', months: [12, 1, 2] },
  { time: '09:00', title: '旅行 · 去哈尔滨', type: 'travel', icon: '🧳', rare: true, weight: 0.6, place: '哈尔滨', months: [11, 12, 1, 2, 3] },
  { time: '09:10', title: '旅行 · 去长白山', type: 'travel', icon: '🧳', rare: true, weight: 0.5, place: '长白山', months: [11, 12, 1, 2, 3] },
  { time: '09:30', title: '长途旅行 · 去云南', type: 'travel', icon: '🧳', rare: true, weight: 0.7, place: '云南' },
  { time: '08:50', title: '旅行 · 去东京', type: 'travel', icon: '🧳', rare: true, weight: 0.55, place: '东京' },
  { time: '09:20', title: '旅行 · 去北海道', type: 'travel', icon: '🧳', rare: true, weight: 0.45, place: '北海道', months: [12, 1, 2, 3] },
  { time: '09:00', title: '旅行 · 去首尔', type: 'travel', icon: '🧳', rare: true, weight: 0.7, place: '首尔' },
  { time: '09:15', title: '旅行 · 去济州岛', type: 'travel', icon: '🧳', rare: true, weight: 0.6, place: '济州岛' },
  { time: '08:40', title: '旅行 · 去桂林', type: 'travel', icon: '🧳', rare: true, weight: 0.8, place: '桂林' },
  { time: '08:35', title: '旅行 · 去南宁', type: 'travel', icon: '🧳', rare: true, weight: 0.9, place: '南宁' },
  { time: '09:05', title: '旅行 · 去三亚', type: 'travel', icon: '🧳', rare: true, weight: 0.7, place: '三亚', months: [11, 12, 1, 2, 3, 4] },
  { time: '08:45', title: '旅行 · 去厦门', type: 'travel', icon: '🧳', rare: true, weight: 0.75, place: '厦门' },
  // 没定去哪的旅行：只知道出去了几天，生活片段也写得笼统一点。
  { time: '09:00', title: '旅行 · 出去几天', type: 'travel', icon: '🧳', rare: true, weight: 0.9 },
  { time: '10:00', title: '自驾去周边住一晚', type: 'travel', icon: '🚙', rare: true, weight: 1, outdoor: true, place: '周边' },
  { time: '18:00', title: '去外地参加朋友婚礼', type: 'social', icon: '💐', rare: true, weight: 1, evening: true, place: '外地' }
];

const HIS_SCHEDULE_RAIN = ['rain', 'thunderstorm', 'snow', 'sleet'];
const HIS_SCHEDULE_END_CHANCE = 0.7;

// 预计时长：同一天的事写结束时间，出差/旅行写结束日期。
// 值可以是 [最少分钟, 最多分钟]，也可以是 { days: [最少天, 最多天] }。
const HIS_SCHEDULE_DURATION_BY_TITLE = {
  '集团周会': [60, 90],
  '项目进度汇报': [90, 120],
  '和合作方碰面': [60, 90],
  '客户饭局': [120, 180],
  '去新项目现场看看': [120, 180],
  '季度复盘会': [90, 120],
  '集团临时会议': [60, 90],
  '和供应商吃饭': [120, 180],
  '面试项目负责人': [60, 90],
  '去店里看新一季陈列': [90, 150],
  '公司项目对接': [90, 150],
  '研究生组会': [90, 150],
  '实验室项目讨论': [120, 180],
  '和导师见面': [45, 90],
  '去学校交材料': [60, 120],
  '研究生课程': [90, 120],
  '去合作实验室': [120, 180],
  '赶论文和实验报告': [120, 210],
  '和同学讨论课题': [90, 150],
  '回家吃家宴': [150, 180],
  '陪长辈吃饭': [120, 180],
  '家族聚会': [180, 240],
  '陪母亲去趟画廊': [120, 180],
  '回主宅和家人吃饭': [120, 180],
  '和家人吃顿便饭': [60, 90],
  '和哥哥见面': [120, 180],
  '哥哥来家里坐坐': [90, 150],
  '朋友生日局': [180, 240],
  '朋友婚礼': [180, 240],
  '画展预展': [120, 180],
  '拍卖预展': [120, 180],
  '私人俱乐部小聚': [150, 210],
  '去看球赛': [120, 180],
  '朋友新店开业': [120, 180],
  '和大学同学吃饭': [90, 150],
  '朋友组的局': [180, 240],
  '朋友来家里吃饭': [150, 210],
  '朋友来家里坐坐': [90, 150],
  '被朋友叫出去': [120, 180],
  '朋友约去新开的店': [120, 180],
  '体检': [90, 120],
  '牙医复诊': [45, 60],
  '去试西装': [60, 90],
  '把车送去保养': [90, 120],
  '去签证中心': [90, 120],
  '理疗预约': [90, 120],
  '去理发': [60, 90],
  '去取改好的衣服': [30, 45],
  '电影点映': [120, 150],
  '去看演出': [120, 150],
  '和朋友去打球': [90, 120],
  '和朋友去攀岩': [90, 120],
  '去逛家居店': [90, 150],
  '去书店待一会儿': [60, 120],
  '临时出差 · 去深圳': { days: [1, 3] },
  '临时出差 · 去上海': { days: [1, 3] },
  '出差 · 去上海': { days: [2, 6] },
  '出差 · 去深圳': { days: [2, 6] },
  '出差 · 去北京': { days: [2, 6] },
  '短途旅行 · 去杭州': { days: [2, 5] },
  '短途旅行 · 去苏州': { days: [2, 3] },
  '短途旅行 · 去南京': { days: [2, 4] },
  '旅行 · 去青岛': { days: [3, 5] },
  '旅行 · 去威海': { days: [3, 5] },
  '旅行 · 去哈尔滨': { days: [4, 6] },
  '旅行 · 去长白山': { days: [3, 5] },
  '长途旅行 · 去云南': { days: [5, 8] },
  '旅行 · 去东京': { days: [4, 7] },
  '旅行 · 去北海道': { days: [5, 8] },
  '旅行 · 去首尔': { days: [3, 6] },
  '旅行 · 去济州岛': { days: [4, 6] },
  '旅行 · 去桂林': { days: [3, 5] },
  '旅行 · 去南宁': { days: [3, 5] },
  '旅行 · 去三亚': { days: [4, 6] },
  '旅行 · 去厦门': { days: [3, 5] },
  '旅行 · 出去几天': { days: [2, 5] },
  '自驾去周边住一晚': { days: [2, 3] },
  '去外地参加朋友婚礼': { days: [2, 3] }
};
const HIS_SCHEDULE_DURATION_BY_TYPE = {
  work: [60, 120],
  study: [90, 150],
  family: [120, 180],
  social: [150, 240],
  personal: [60, 120],
  leisure: [90, 180],
  sport: [90, 120],
  trip: { days: [1, 2] },
  travel: { days: [2, 4] }
};

function hsRoundTime(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const total = Math.min(23 * 60 + 55, Math.max(0, Math.round((Number(match[1]) * 60 + Number(match[2])) / 5) * 5));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function hsAddMinutes(time, minutes) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const raw = Number(match[1]) * 60 + Number(match[2]) + minutes;
  const total = Math.min(23 * 60 + 55, Math.max(0, Math.round(raw / 5) * 5));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function hsDateKeyAfter(key, days) {
  const parts = String(key || '').split('-').map(Number);
  const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  d.setDate(d.getDate() + days);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hsEstimateSpan(item, key) {
  let rule = HIS_SCHEDULE_DURATION_BY_TITLE[item.title] || HIS_SCHEDULE_DURATION_BY_TYPE[item.type];
  if (!rule) return {};
  if (Array.isArray(rule)) {
    if (Math.random() > HIS_SCHEDULE_END_CHANCE) return {};
    const [min, max] = rule;
    const minutes = min + Math.floor(Math.random() * (max - min + 1));
    return { endTime: hsAddMinutes(item.time, minutes) };
  }
  if (rule.days) {
    const [min, max] = rule.days;
    const days = min + Math.floor(Math.random() * (max - min + 1));
    return { endDate: hsDateKeyAfter(key, days), durationDays: days };
  }
  return {};
}

// ===== 跨天连续行程里的具体安排 =====
// 出差/旅行不是一整块空白：中途也可以开会、吃饭、逛街、看景点。
// 这些子安排挂在行程覆盖的每一天上，允许和行程本身时间重叠。
function hsTripType(ev) {
  if (!ev) return '';
  const kind = hisScheduleKind(ev);
  if (kind === 'trip') return 'trip';
  if (kind === 'travel') return 'travel';
  if (ev.type === 'trip') return 'trip';
  if (ev.type === 'travel') return 'travel';
  return '';
}

function hsTripPlace(ev) {
  if (!ev) return '';
  if (ev.place) return ev.place;
  const m = String(ev.title || '').match(/去([^·\s]+)/);
  return m ? m[1] : '';
}

function hsFindActiveTrip(key) {
  const base = calendarParseKey(key);
  for (let offset = 1; offset <= 14; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const prevKey = calDateKey(d);
    const rec = calendarData[prevKey];
    if (!rec || !Array.isArray(rec.hisSchedule)) continue;
    for (const ev of rec.hisSchedule) {
      if (!ev || !ev.endDate || ev.endDate < key) continue;
      const type = hsTripType(ev);
      if (!type) continue;
      return { startKey: prevKey, ev, type, place: hsTripPlace(ev), dayIndex: offset + 1 };
    }
  }
  return null;
}

function hsTripSubEvent(dayKey, spec) {
  const ev = {
    time: spec.time,
    title: spec.title,
    type: spec.type || 'work',
    kind: spec.kind || spec.type || 'default',
    icon: spec.icon || '🗓',
    tripPart: true,
    durationChecked: true
  };
  if (spec.endTime) {
    ev.endTime = spec.endTime;
  } else {
    // 子安排不能继承 trip 的“跨天”时长，否则会被当成另一段行程。
    const estimateType = spec.type === 'trip' ? 'work' : (spec.type || 'work');
    Object.assign(ev, hsEstimateSpan({ title: spec.title, type: estimateType }, dayKey));
    ev.durationChecked = true;
  }
  return ev;
}

function hsTripDayItinerary(dayKey, trip) {
  const list = [];
  const business = trip.type === 'trip';
  const dayIndex = trip.dayIndex || 2;
  const endDiff = Math.round((calendarParseKey(trip.ev.endDate) - calendarParseKey(dayKey)) / 86400000);
  const isLast = endDiff <= 0;
  // 大计划已经定下来，但当天不一定已经排好细节；有些天就是空白的。
  if (Math.random() < 0.40) return list;
  if (business) {
    // 工作日的细节也不是固定的：有时开会，有时只是自己安排。
    if (Math.random() < 0.62) {
      list.push(hsTripSubEvent(dayKey, { time: '09:00', endTime: '12:00', title: '和当地团队开会', type: 'work', kind: 'meeting', icon: '📋' }));
    }
    if (!isLast && Math.random() < 0.42) {
      list.push(hsTripSubEvent(dayKey, { time: '14:30', title: '去附近走走', type: 'leisure', kind: 'trip_leisure', icon: '🚶' }));
    }
    if (!isLast && Math.random() < 0.58) {
      const dinner = Math.random() < 0.68
        ? { title: '客户饭局', icon: '🍽️' }
        : { title: '和当地同事吃个便饭', icon: '🍱' };
      list.push(hsTripSubEvent(dayKey, { time: '18:30', title: dinner.title, type: 'work', kind: 'client_dinner', icon: dinner.icon }));
    }
    if (isLast && Math.random() < 0.55) {
      list.push(hsTripSubEvent(dayKey, { time: '15:30', title: '收拾一下准备返程', type: 'work', kind: 'trip_return', icon: '🧳' }));
    }
  } else {
    // 旅行：有可能这一天只安排一件，也有可能什么都不写。
    const sights = [
      { title: '去景点走走', icon: '📷', kind: 'trip_leisure' },
      { title: '在附近逛街', icon: '🛍️', kind: 'trip_leisure' },
      { title: '去买点纪念品', icon: '🎁', kind: 'trip_leisure' },
      { title: '找家当地小店吃饭', icon: '🍜', kind: 'trip_meal' }
    ];
    const first = sights[Math.floor(Math.random() * sights.length)];
    list.push(hsTripSubEvent(dayKey, { time: '10:30', title: first.title, type: 'leisure', kind: first.kind, icon: first.icon }));
    if (Math.random() < 0.5) {
      const second = sights[Math.floor(Math.random() * sights.length)];
      list.push(hsTripSubEvent(dayKey, { time: '15:00', title: second.title, type: 'leisure', kind: second.kind, icon: second.icon }));
    }
    if (Math.random() < 0.45) {
      list.push(hsTripSubEvent(dayKey, { time: '18:30', title: '找家当地小店吃饭', type: 'leisure', kind: 'trip_meal', icon: '🍜' }));
    }
  }
  return list;
}

function hsAppendTripStartExtras(events, dayKey) {
  const trip = events.find(ev => ev && ev.endDate && hsTripType(ev));
  if (!trip || trip._tripExtras) return;
  trip._tripExtras = true;
  // 出发当天也可能只是先出发，落地后的事情还没定。
  if (Math.random() < 0.45) return;
  const start = hsTimeMinutes(trip.time);
  const business = hsTripType(trip) === 'trip';
  if (business) {
    if (start <= 12 * 60) {
      events.push(hsTripSubEvent(dayKey, { time: '16:00', title: '到分公司碰个头', type: 'work', kind: 'meeting', icon: '🏢' }));
    } else {
      events.push(hsTripSubEvent(dayKey, { time: '19:00', title: '和当地同事吃个便饭', type: 'work', kind: 'client_dinner', icon: '🍽️' }));
    }
  } else {
    events.push(hsTripSubEvent(dayKey, { time: '15:30', title: '去附近走走', type: 'leisure', kind: 'trip_leisure', icon: '🚶' }));
  }
}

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
  '公司项目对接': 'project',
  '研究生组会': 'study',
  '实验室项目讨论': 'lab',
  '和导师见面': 'mentor',
  '去学校交材料': 'study',
  '研究生课程': 'study',
  '去合作实验室': 'lab',
  '赶论文和实验报告': 'study',
  '和同学讨论课题': 'study',
  '回家吃家宴': 'family_home',
  '陪长辈吃饭': 'family_home',
  '家族聚会': 'family_home',
  '陪母亲去趟画廊': 'family_out',
  '回主宅和家人吃饭': 'family_home',
  '和家人吃顿便饭': 'family_home',
  '和哥哥见面': 'family_brother',
  '哥哥来家里坐坐': 'family_brother',
  '朋友生日局': 'social',
  '朋友婚礼': 'social',
  '画展预展': 'social',
  '拍卖预展': 'social',
  '私人俱乐部小聚': 'social',
  '去看球赛': 'leisure',
  '朋友新店开业': 'social',
  '和大学同学吃饭': 'social',
  '朋友组的局': 'social',
  '朋友来家里吃饭': 'friend_home',
  '朋友来家里坐坐': 'friend_home',
  '被朋友叫出去': 'invited_out',
  '朋友约去新开的店': 'invited_out',
  '体检': 'personal',
  '牙医复诊': 'personal',
  '去试西装': 'personal',
  '把车送去保养': 'personal',
  '去签证中心': 'personal',
  '理疗预约': 'personal',
  '去理发': 'personal',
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
  '临时出差 · 去深圳': 'trip',
  '临时出差 · 去上海': 'trip',
  '短途旅行 · 去杭州': 'travel',
  '短途旅行 · 去苏州': 'travel',
  '短途旅行 · 去南京': 'travel',
  '旅行 · 去青岛': 'travel',
  '旅行 · 去威海': 'travel',
  '旅行 · 去哈尔滨': 'travel',
  '旅行 · 去长白山': 'travel',
  '长途旅行 · 去云南': 'travel',
  '旅行 · 去东京': 'travel',
  '旅行 · 去北海道': 'travel',
  '旅行 · 去首尔': 'travel',
  '旅行 · 去济州岛': 'travel',
  '旅行 · 去桂林': 'travel',
  '旅行 · 去南宁': 'travel',
  '旅行 · 去三亚': 'travel',
  '旅行 · 去厦门': 'travel',
  '旅行 · 出去几天': 'travel',
  '自驾去周边住一晚': 'travel',
  '去外地参加朋友婚礼': 'social'
};

const HIS_SCHEDULE_TRANSPORT_BY_TITLE = {
  '出差 · 去上海': 'flight',
  '出差 · 去深圳': 'flight',
  '出差 · 去北京': 'flight',
  '临时出差 · 去深圳': 'flight',
  '临时出差 · 去上海': 'flight',
  '短途旅行 · 去杭州': 'train',
  '短途旅行 · 去苏州': 'train',
  '短途旅行 · 去南京': 'train',
  '旅行 · 去青岛': 'train',
  '旅行 · 去威海': 'train',
  '旅行 · 去哈尔滨': 'flight',
  '旅行 · 去长白山': 'flight',
  '长途旅行 · 去云南': 'flight',
  '旅行 · 去东京': 'flight',
  '旅行 · 去北海道': 'flight',
  '旅行 · 去首尔': 'flight',
  '旅行 · 去济州岛': 'flight',
  '旅行 · 去桂林': 'flight',
  '旅行 · 去南宁': 'flight',
  '旅行 · 去三亚': 'flight',
  '旅行 · 去厦门': 'train',
  '旅行 · 出去几天': 'train',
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

// 纯旅行之间至少隔一段时间，出差不受这个限制。
function hsNearbyTravel(key, range) {
  const base = calendarParseKey(key);
  for (let offset = -range; offset <= range; offset++) {
    if (!offset) continue;
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    const rec = calendarData[calDateKey(d)];
    if (!rec || !Array.isArray(rec.hisSchedule)) continue;
    if (rec.hisSchedule.some(item => {
      if (!item || !item.rare) return false;
      const kind = hsTripType(item);
      return kind === 'travel' || (!kind && item.place);
    })) return true;
  }
  return false;
}

function hsEnsureDayRecord(key) {
  let day = calendarData[key];
  if (!day) {
    // 只看未来日程时，不提前生成那一天的他的心情，也不提前知道天气。
    day = calendarData[key] = {
      weather: calendarIsFutureKey(key) ? null : calendarSimulateWeather(calendarParseKey(key)),
      me: null,
      him: null,
      events: [],
      createdAt: Date.now()
    };
    calendarSave();
  } else {
    if (calendarIsFutureKey(key)) {
      if (day.weather) { day.weather = null; calendarSave(); }
    } else if (!day.weather) {
      day.weather = calendarSimulateWeather(calendarParseKey(key));
    }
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

function hsAllowed(item, weekday, wet, lead, recentTitles, month) {
  if (item.days === 'weekday' && !weekday) return false;
  if (item.days === 'weekend' && weekday) return false;
  if (item.outdoor && wet) return false;
  if (item.months && item.months.indexOf(month) < 0) return false;
  if (recentTitles.has(item.title)) return false;
  // 普通出差/旅行提前 2～10 天定；临时出差只提前 1～2 天。
  if (item.rare) {
    if (item.urgent) return lead >= 1 && lead <= 2;
    return lead >= 2 && lead <= 10;
  }
  return true;
}

function ensureHisSchedule(key, force) {
  const dateKey = key || calendarTodayKey();
  const day = hsEnsureDayRecord(dateKey);
  if (day.hisScheduleGenerated && !force) {
    // 旧存档没有预计结束时间：给系统生成的条目补一次，用户自己加的不猜。
    // 显示与否是随机的，但只判一次，避免每次打开都变。
    let enriched = false;
    (Array.isArray(day.hisSchedule) ? day.hisSchedule : []).forEach(ev => {
      if (!ev || ev.source === 'user' || ev.shared || ev.durationChecked) return;
      // 已有结束日期/结束时间的旧数据只做取整，不改掉原来的跨天范围。
      if (ev.endDate) {
        ev.durationChecked = true;
        enriched = true;
        return;
      }
      if (ev.endTime) {
        ev.endTime = hsRoundTime(ev.endTime);
        ev.durationChecked = true;
        enriched = true;
        return;
      }
      const span = hsEstimateSpan(ev, dateKey);
      if (span.endTime) ev.endTime = span.endTime;
      if (span.endDate) {
        ev.endDate = span.endDate;
        ev.durationDays = span.durationDays;
      }
      ev.durationChecked = true;
      enriched = true;
    });
    if (!Array.isArray(day.hisSchedule)) day.hisSchedule = [];
    // 旧数据：跨天行程出发当天还没有落地后的安排，补一次。
    if (day.hisSchedule.some(ev => ev && ev.endDate && hsTripType(ev) && !ev._tripExtras)) {
      hsAppendTripStartExtras(day.hisSchedule, dateKey);
      day.hisSchedule.sort((a, b) => hsTimeMinutes(a.time) - hsTimeMinutes(b.time));
      enriched = true;
    }
    // 旧数据：跨天行程后面的日期还没有具体安排，补一次。
    const activeTrip = hsFindActiveTrip(dateKey);
    if (activeTrip && !day.tripItineraryDone) {
      const extras = hsTripDayItinerary(dateKey, activeTrip);
      if (extras.length) day.hisSchedule.push(...extras);
      day.tripItineraryDone = true;
      enriched = true;
    }
    if (enriched) calendarSave();
    return Array.isArray(day.hisSchedule) ? day.hisSchedule : [];
  }
  const date = calendarParseKey(dateKey);
  const dow = date.getDay();
  const weekday = dow > 0 && dow < 6;
  const wet = HIS_SCHEDULE_RAIN.includes(day.weather && day.weather.key);
  const lead = hsDayDiff(dateKey);
  const recentTitles = hsRecentTitles(dateKey, 5);
  // 已经在某段跨天行程里：只排当天的具体安排，不再另起一段行程。
  const activeTrip = hsFindActiveTrip(dateKey);
  if (activeTrip) {
    day.hisSchedule = hsTripDayItinerary(dateKey, activeTrip).sort((a, b) => hsTimeMinutes(a.time) - hsTimeMinutes(b.time));
    day.tripItineraryDone = true;
    day.hisScheduleGenerated = true;
    day.hisScheduleAt = Date.now();
    calendarSave();
    return day.hisSchedule;
  }
  const month = date.getMonth() + 1;
  const pool = HIS_SCHEDULE_LIBRARY.filter(item => !item.rare && hsAllowed(item, weekday, wet, lead, recentTitles, month));
  const rarePool = HIS_SCHEDULE_LIBRARY.filter(item => item.rare && hsAllowed(item, weekday, wet, lead, recentTitles, month));
  const picked = [];

  // 大约每周一次“需要提前定下来”的远行；当天/前一天概率更低，附近已有就不重复。
  const rareChance = lead <= 1 ? 0.018 : 0.075;
  if (rarePool.length && !hsNearbyRare(dateKey, 6) && Math.random() < rareChance) {
    const rare = hsWeightedPick(rarePool);
    if (rare) {
      const kind = hsTripType(rare);
      const leisure = kind === 'travel' || (!kind && rare.place);
      // 出差可以照常；纯旅行最快三周一次。
      if (!leisure || !hsNearbyTravel(dateKey, 21)) picked.push(rare);
    }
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
    .map(item => Object.assign({
      time: item.time,
      title: item.title,
      type: item.type,
      kind: item.kind || HIS_SCHEDULE_KIND_BY_TITLE[item.title] || item.type,
      transport: item.transport || HIS_SCHEDULE_TRANSPORT_BY_TITLE[item.title] || '',
      icon: item.icon,
      rare: !!item.rare,
      place: item.place || '',
      durationChecked: true
    }, hsEstimateSpan(item, dateKey)));
  // 出发当天也塞一件落地后的具体安排，别让跨天行程只有一条“出发”。
  hsAppendTripStartExtras(day.hisSchedule, dateKey);
  day.hisSchedule.sort((a, b) => hsTimeMinutes(a.time) - hsTimeMinutes(b.time));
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
