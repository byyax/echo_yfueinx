// ===== 日历 / 心情随记 =====
// 每个日期一条记录：天气、我的心情、他的心情、随记、当天日程。
const CALENDAR_KEY = 'echo_calendar';
const CALENDAR_POPUP_KEY = 'echo_calendar_popup_date';
const CALENDAR_REMIND_KEY = 'echo_calendar_reminded';
const ANNIVERSARY_POPUP_KEY = 'echo_calendar_anniv_popup';
const ANNIVERSARY_REMIND_KEY = 'echo_calendar_anniv_remind';

let calendarData = {};
try {
  const saved = JSON.parse(localStorage.getItem(CALENDAR_KEY));
  if (saved && typeof saved === 'object') calendarData = saved;
} catch (e) {}

// 不再保留“未区分生日”：旧数据统一归到「其他纪念日」。
if (Array.isArray(calendarData.__anniversaries)) {
  let migrated = false;
  calendarData.__anniversaries.forEach(item => {
    if (item && item.category === 'birthday') {
      item.category = 'custom';
      migrated = true;
    }
  });
  if (migrated) {
    try { localStorage.setItem(CALENDAR_KEY, JSON.stringify(calendarData)); } catch (e) {}
  }
}

let calendarView = new Date();
let calendarReturnPage = 'pageManager';
let calendarSelectedDate = '';
let calendarDraft = null;
let calendarDraftOriginalShared = null;
let scheduleReminderQueue = [];
let scheduleReminderOpen = false;
let anniversaryRemindTimer = null;

const CALENDAR_MOOD_ORDER = ['intimate', 'touched', 'excited', 'happy', 'lovesick', 'clingy', 'shy', 'soft', 'proud', 'playful', 'eager', 'waiting', 'lonely', 'amused', 'relieved', 'content', 'calm', 'lazy', 'thoughtful', 'guilty', 'nervous', 'embarrassed', 'restrained', 'jealous', 'anxious', 'sad', 'flustered', 'anxiety', 'sulky', 'sleepy', 'irritated', 'vulnerable'];
const CALENDAR_MOOD_PAGE_SIZE = 16;
let moodTrendRange = 7;
let moodTrendSide = 'him';
let monthSummaryOffset = 0;
const MOOD_VALENCE = {
  calm: 58, happy: 82, excited: 86, intimate: 74, jealous: 24, irritated: 20,
  sad: 22, anxious: 32, anxiety: 28, restrained: 36, waiting: 48, sleepy: 55,
  clingy: 68, playful: 76, proud: 78, thoughtful: 52, shy: 70, soft: 73,
  sulky: 28, touched: 80, flustered: 30, lonely: 38, lazy: 55, guilty: 33,
  amused: 84, nervous: 34, relieved: 72, eager: 78, vulnerable: 18, content: 75,
  lovesick: 72, embarrassed: 35
};
const MOOD_TONE_COLORS = {
  'mood-calm': '#9dbe8a',
  'mood-happy': '#d8a63a',
  'mood-excited': '#d97a45',
  'mood-intimate': '#d57495',
  'mood-jealous': '#9678b8',
  'mood-irritated': '#c9604e',
  'mood-sad': '#7d95c4',
  'mood-anxious': '#c47a62',
  'mood-anxiety': '#b6844e',
  'mood-restrained': '#7c8b99',
  'mood-waiting': '#c2a04e'
};
// 纵轴顺序：从最兴奋/开心到最难受。吃醋、别扭等放在偏下但不垫底。
const MOOD_SCALE_ORDER = [
  'intimate', 'touched', 'excited', 'happy', 'lovesick', 'clingy', 'shy', 'soft',
  'proud', 'playful', 'eager', 'waiting', 'lonely', 'amused', 'relieved', 'content',
  'calm', 'lazy', 'thoughtful', 'guilty', 'nervous', 'embarrassed', 'restrained',
  'jealous', 'anxious', 'sad', 'flustered', 'anxiety', 'sulky', 'sleepy', 'irritated',
  'vulnerable'
];
// 折线和详情专用：32 档各用一个不重复的 emoji，避免纵轴出现重复图标。
const MOOD_AXIS_EMOJI = {
  intimate: '💓', touched: '🥹', excited: '🤩', happy: '😄', lovesick: '💌',
  clingy: '🫂', shy: '😳', soft: '🥺', proud: '😌', playful: '😜',
  eager: '⏳', waiting: '👀', lonely: '🌙', amused: '😆', relieved: '😮‍💨',
  content: '🍵', calm: '☕', lazy: '🛋️', thoughtful: '💭', guilty: '😅',
  nervous: '😬', embarrassed: '🫣', restrained: '😶', jealous: '😒',
  anxious: '😰', sad: '😔', flustered: '😵‍💫', anxiety: '😟',
  sulky: '😤', sleepy: '😴', irritated: '😡', vulnerable: '🌧️'
};
let moodTrendExpanded = false;
let moodTrendSelectedKey = '';
let moodTrendShowJournal = false;
let calendarTripBandToken = 0;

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

// 上海实际的月份权重：冬天有雪但不会天天下，夏天没有雪。
const CALENDAR_MONTH_WEATHER = {
  1: { sunny: 0.18, overcast: 0.25, rain: 0.21, windy: 0.14, sleet: 0.09, snow: 0.13 },
  2: { sunny: 0.20, overcast: 0.24, rain: 0.26, windy: 0.12, sleet: 0.08, snow: 0.10 },
  3: { sunny: 0.25, overcast: 0.22, rain: 0.35, windy: 0.18 },
  4: { sunny: 0.28, overcast: 0.20, rain: 0.38, windy: 0.14 },
  5: { sunny: 0.27, overcast: 0.18, rain: 0.38, thunderstorm: 0.09, windy: 0.08 },
  6: { sunny: 0.25, overcast: 0.16, rain: 0.36, thunderstorm: 0.18, windy: 0.05 },
  7: { sunny: 0.32, overcast: 0.12, rain: 0.30, thunderstorm: 0.22, windy: 0.04 },
  8: { sunny: 0.32, overcast: 0.12, rain: 0.30, thunderstorm: 0.22, windy: 0.04 },
  9: { sunny: 0.28, overcast: 0.18, rain: 0.32, thunderstorm: 0.08, windy: 0.14 },
  10: { sunny: 0.31, overcast: 0.20, rain: 0.25, windy: 0.24 },
  11: { sunny: 0.26, overcast: 0.24, rain: 0.24, windy: 0.22, sleet: 0.04 },
  12: { sunny: 0.21, overcast: 0.25, rain: 0.22, windy: 0.15, sleet: 0.08, snow: 0.09 }
};

// 他出差/旅行时，按目的地给天气权重做简单修正。
// 只做个人网站够用的几座城市，不接真实天气接口。
const CALENDAR_PLACE_WEATHER = {
  '上海': {},
  '北京': { sunny: 1.22, rain: 0.55, snow: 2.1, sleet: 1.5, windy: 0.9 },
  '深圳': { sunny: 1.05, rain: 1.16, thunderstorm: 1.2, snow: 0, sleet: 0 },
  '杭州': { rain: 1.05, snow: 1.25, sleet: 1.3 },
  '云南': { sunny: 1.45, rain: 0.7, thunderstorm: 1.1, snow: 0, sleet: 0 },
  '周边': { rain: 0.95 },
  '外地': {}
};

function calendarPlaceForWeather(dateKey) {
  let place = '上海';
  try {
    if (typeof hsFindActiveTrip === 'function') {
      const trip = hsFindActiveTrip(dateKey);
      if (trip && trip.place) place = trip.place;
    }
    if (place === '上海' && typeof calendarData === 'object' && calendarData) {
      const rec = calendarData[dateKey];
      const list = rec && Array.isArray(rec.hisSchedule) ? rec.hisSchedule : [];
      const ev = list.find(item => item && item.endDate && typeof hsTripType === 'function' && hsTripType(item));
      if (ev) place = (typeof hsTripPlace === 'function' && hsTripPlace(ev)) || place;
    }
  } catch (e) {}
  return place;
}

function calendarWeatherWeights(date, place) {
  const month = date.getMonth() + 1;
  const base = CALENDAR_MONTH_WEATHER[month] || CALENDAR_SEASON_WEATHER[calendarSeason(month)];
  const profile = CALENDAR_PLACE_WEATHER[place] || CALENDAR_PLACE_WEATHER['上海'];
  const weights = {};
  Object.keys(base).forEach(key => {
    weights[key] = (Number(base[key]) || 0) * (key in profile ? Number(profile[key]) : 1);
  });
  return weights;
}

function calPad(n) { return String(n).padStart(2, '0'); }
function calendarTimeMinutes(time) {
  const match = String(time || '').match(/^(\d{1,2}):(\d{2})$/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}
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
  const memories = calendarData.__memories;
  const trash = calendarData.__memoryTrash;
  if (window.__memoryStoreReady && typeof memoryStoreSave === 'function') {
    memoryStoreSave(memories, trash).then(ok => {
      if (ok) return;
      try { localStorage.setItem(CALENDAR_KEY, JSON.stringify(calendarData)); } catch (e) {}
    });
    const light = Object.assign({}, calendarData, { __memories: [], __memoryTrash: [] });
    try { localStorage.setItem(CALENDAR_KEY, JSON.stringify(light)); } catch (e) {}
    return;
  }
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

const ANNIVERSARY_CATEGORY_LABEL = {
  birthday: '生日', birthday_me: '我的生日', birthday_his: '他的生日',
  together: '在一起', custom: '纪念日', countdown: '倒数日'
};
const ANNIVERSARY_ICONS = { birthday: '🎂', birthday_me: '🎂', birthday_his: '🎂', together: '💞', custom: '✨', countdown: '⏳' };
const ANNIVERSARY_LINES = {
  birthday: [
    '生日快乐，今天要开开心心的。',
    '又长大一岁，许个愿吧。',
    '今天你最大，想要什么都可以说。',
    '蛋糕我记住了，等你来吃。',
    '希望这一年也比上一年更开心。',
    '寿星今天不许皱眉。'
  ],
  birthday_me: [
    '生日快乐，今天你是寿星。',
    '又长大一岁，想要什么都可以说。',
    '蛋糕和礼物都准备好了，等你来。',
    '今天不许皱眉，要开开心心的。',
    '希望新的一岁，我也还在你身边。',
    '许愿的时候，可以顺便想我一下。'
  ],
  birthday_his: [
    '今天是我的生日，但更想和你一起过。',
    '又长大一岁，想把这一天留给你。',
    '生日愿望里，有一个和你有关。',
    '今天收到的最好的礼物，是你还在。',
    '晚上陪我吃个蛋糕吧。',
    '这一岁也想继续和你一起走。'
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
// 纪念日当天他引用纪念日发来的话：按类型分，开场和临近结束各一组。
const ANNIVERSARY_CHAT_OPEN = {
  together: [
    '今天是我们在一起的第 {days} 天。我还是想认真说一次，很高兴是你。',
    '又到这个日子了。谢谢你今年也在我身边。',
    '今天想早点见到你，一起把这一天过完。',
    '这种日子我记性很好，尤其是和你有关的。',
    '不用做什么特别的，和你待在一起就很好。',
    '以后每一个今天，都想和你一起过。'
  ],
  birthday_me: [
    '生日快乐。今天你是寿星，可以任性一点。',
    '又长大一岁，希望你今年也比去年更开心。',
    '蛋糕我记着了，晚上一起吃。',
    '今天不许皱眉，想要的都可以跟我说。',
    '新的一岁，也让我继续陪着你吧。',
    '许愿的时候，可以顺便想我一下。'
  ],
  birthday_his: [
    '今天是我的生日，但更想和你一起过。',
    '又长大一岁，想把这一天留给你。',
    '生日愿望里，有一个和你有关。',
    '今天收到的最好的礼物，是你还在。',
    '晚上陪我吃个蛋糕吧，就我们两个。',
    '这一岁也想继续和你一起走。'
  ],
  custom: [
    '今天是个值得记住的日子，我替你记着。',
    '这种小日子，也想和你一起过。',
    '不用做什么，记得就好。',
    '今天要顺顺利利的。',
    '能一起过就很好。',
    '我把今天留出来了，想见你。'
  ],
  birthday: [
    '生日快乐，今天要开开心心的。',
    '又长大一岁，许个愿吧。',
    '今天你最大，想要什么都可以说。',
    '蛋糕我记住了，等你来吃。',
    '希望这一年也比上一年更开心。',
    '今天想多陪你一会儿。'
  ]
};

const ANNIVERSARY_CHAT_LATE = {
  together: [
    '今天快结束了。还好这一年的今天，也是和你一起过的。',
    '快到十二点了。今天很开心，谢谢你陪我。',
    '今天要过完了，有点不想结束。',
    '睡前想和你说一句：今天很好，因为你在。',
    '这个日子过完，我们就又多了一年。晚安。',
    '今天最后几分钟，也想留给你。'
  ],
  birthday_me: [
    '今天快结束了。寿星今天开心吗？',
    '快到十二点了，再和你说一次生日快乐。',
    '今天过完你就又长大一岁了，有点舍不得。',
    '睡前许个愿吧，我陪你。',
    '今天很开心，谢谢你让我参与。晚安。',
    '生日要过完了，但我想陪你到更晚。'
  ],
  birthday_his: [
    '今天快结束了。谢谢你来陪我过生日。',
    '快到十二点了，这个生日我很开心。',
    '今天要过完了，有点不想结束。',
    '睡前想和你说：今天是我今年很好的一天。',
    '生日过完了，但想和你继续待着。晚安。',
    '今天最后几分钟，也想和你一起。'
  ],
  custom: [
    '今天快结束了。这个日子还好有你一起。',
    '快到十二点了，今天过得很好。',
    '今天要过完了，有点不想结束。',
    '睡前和你说一句：今天很开心。',
    '这个日子记下来了，明年也一起过吧。',
    '今天最后几分钟，也想留给你。'
  ],
  birthday: [
    '今天快结束了。今天开心吗？',
    '快到十二点了，再和你说一次生日快乐。',
    '今天要过完了，有点不想结束。',
    '睡前许个愿吧，我陪你。',
    '今天很开心，谢谢你让我参与。晚安。',
    '生日要过完了，但我想陪你到更晚。'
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
  birthday_me: ['🎂', '🎁', '🥳'],
  birthday_his: ['🎂', '🕯️', '💞'],
  together: ['💞', '🥰', '✨'],
  custom: ['✨', '🌿', '💫'],
  countdown: ['⏳', '✨', '🎈']
};

function calendarAnniversaryCategory(item) {
  if (!item) return 'custom';
  if (item.category === 'birthday_me' || item.category === 'birthday_his') return 'birthday';
  if (item.category === 'birthday') return 'custom';
  if (item.category === 'together') return 'together';
  if (item.kind === 'countdown') return 'countdown';
  return 'custom';
}

// 文案用更细的类型：区分我的生日 / 他的生日。
function calendarAnniversaryOccasion(item) {
  if (!item) return 'custom';
  if (item.category === 'birthday_me') return 'birthday_me';
  if (item.category === 'birthday_his') return 'birthday_his';
  if (item.category === 'birthday') return 'custom';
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

function calendarAnniversaryIsSpecial(item) {
  if (!item) return false;
  const cat = calendarAnniversaryCategory(item);
  return !!item.special || !!item.pinned || cat === 'birthday' || cat === 'together';
}

function calendarRecentAnniversary(key) {
  if (!key) return null;
  const base = calendarParseKey(key);
  const anns = calendarAnniversaries();
  for (let offset = 0; offset <= 2; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const k = calDateKey(d);
    const hit = anns.find(item => calendarAnniversaryMatches(item, k));
    if (hit) return hit;
  }
  return null;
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
    const occasion = calendarAnniversaryOccasion(item);
    const today = info.days === 0;
    const past = info.days < 0;
    let num;
    let unit;
    let meta;
    if (cat === 'birthday' || cat === 'countdown') {
      num = today ? '今天' : Math.abs(info.days);
      unit = today ? '' : (past ? '天前' : '天');
      meta = `${ANNIVERSARY_CATEGORY_LABEL[occasion] || (cat === 'countdown' ? '倒数日' : '生日')} · ${info.dateLabel}`;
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
        <div class="anniv-name">${calEscape(item.name || '纪念日')}${item.pinned ? ' <span class="anniv-pin-mark">置顶</span>' : ''}</div>
        <div class="anniv-meta">${calEscape(meta)}</div>
      </div>
      <div class="anniv-actions">
        <button type="button" class="anniv-preview" data-anniv-preview="${calEscape(item.id)}" title="预览贺卡">贺卡</button>
        <button type="button" class="anniv-del" data-anniv-del="${calEscape(item.id)}" title="删除">×</button>
      </div>
    </div>`;
  }).join('');

  box.querySelectorAll('[data-anniv-id]').forEach(card => {
    card.onclick = () => calendarOpenAnniversaryDetail(card.dataset.annivId);
  });
  box.querySelectorAll('[data-anniv-preview]').forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const item = calendarAnniversaries().find(x => x.id === btn.dataset.annivPreview);
      if (item) showAnniversaryPopup(item, true);
    };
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
// 贺卡编辑预览、背景裁剪、导出图片统一用这个比例。
const ANNIVERSARY_CARD_W = 800;
const ANNIVERSARY_CARD_H = 1080;
// 贺卡在手机上的实际外框接近方形，背景裁剪按这个比例，不再改贺卡本身的高度。
const ANNIVERSARY_BG_CROP_RATIO = 1;
let anniversaryCoverDraft = '';
let anniversaryStyleDraft = 'paper';
let anniversaryIconDraft = '';
let anniversaryDecorDraft = '';
let anniversaryAssetDraft = '';
let anniversaryBgDraft = '';

function calendarUpdateAnniversaryAssetUi() {
  const asset = typeof decorAssetById === 'function' ? decorAssetById(anniversaryAssetDraft) : null;
  const current = document.getElementById('anniversaryAssetCurrent');
  if (current) current.textContent = asset ? asset.name : '未选择';
  const clear = document.getElementById('anniversaryAssetClear');
  if (clear) clear.classList.toggle('is-disabled', !asset);
  const host = document.getElementById('anniversaryEditAssets');
  if (host && typeof decorAssetRenderCard === 'function') decorAssetRenderCard(host, anniversaryAssetDraft);
}

function calendarUpdateAnniversaryLivePreview() {
  const card = document.getElementById('anniversaryEditCard');
  if (!card) return;
  ['paper', 'rose', 'sage'].forEach(style => card.classList.remove('card-style-' + style));
  card.classList.add('card-style-' + (['paper', 'rose', 'sage'].includes(anniversaryStyleDraft) ? anniversaryStyleDraft : 'paper'));
  const special = !!(document.getElementById('anniversarySpecial') || {}).checked;
  card.classList.toggle('is-special', special);
  const iconEl = document.getElementById('anniversaryEditIcon');
  const nameEl = document.getElementById('anniversaryEditName');
  const dateEl = document.getElementById('anniversaryEditDate');
  const quoteEl = document.getElementById('anniversaryEditQuote');
  const kickerEl = document.getElementById('anniversaryEditKicker');
  const decorEl = document.getElementById('anniversaryEditDecor');
  const name = ((document.getElementById('anniversaryName') || {}).value || '').trim();
  const rawDate = (document.getElementById('anniversaryDate') || {}).value || '';
  const dateMatch = rawDate.match(/^\d{4}-(\d{2})-(\d{2})$/);
  const front = ((document.getElementById('anniversaryPopupFront') || {}).value || '').trim();
  const note = ((document.getElementById('anniversaryNote') || {}).value || '').trim();
  const cat = (document.getElementById('anniversaryCategory') || {}).value || 'custom';
  if (iconEl) iconEl.textContent = anniversaryIconDraft || ANNIVERSARY_ICONS[cat] || '✨';
  if (nameEl) nameEl.textContent = name || '纪念日';
  if (dateEl) dateEl.textContent = dateMatch ? `${Number(dateMatch[1])}月${Number(dateMatch[2])}日` : '选一个日期';
  if (quoteEl) quoteEl.textContent = front || note || '今天也想认真记住你。';
  if (kickerEl) kickerEl.textContent = anniversaryKind === 'countdown' ? '倒数日' : (ANNIVERSARY_CATEGORY_LABEL[cat] || '纪念日');
  if (decorEl) {
    decorEl.className = 'anniv-card-decor';
    if (anniversaryDecorDraft) decorEl.classList.add('decor-' + anniversaryDecorDraft);
  }
  calendarUpdateAnniversaryAssetUi();
  if (anniversaryBgDraft) card.style.setProperty('--anniv-wallpaper', `url("${anniversaryBgDraft}")`);
  else card.style.removeProperty('--anniv-wallpaper');
  const inline = document.getElementById('anniversaryInlinePreview');
  if (inline && inline.style.display && inline.style.display !== 'none') calendarRenderInlineAnniversaryPreview();
}

function calendarUpdateAnniversaryBgPreview() {
  const box = document.getElementById('anniversaryBgPreview');
  if (!box) return;
  if (anniversaryBgDraft) {
    box.style.backgroundImage = `url("${anniversaryBgDraft}")`;
    box.classList.add('has-bg');
  } else {
    box.style.backgroundImage = '';
    box.classList.remove('has-bg');
  }
}

function calendarSetAnniversaryBg(file) {
  if (!file || typeof openPhotoEditor !== 'function') return;
  openPhotoEditor(file, (dataUrl) => {
    anniversaryBgDraft = dataUrl;
    calendarUpdateAnniversaryBgPreview();
    calendarUpdateAnniversaryLivePreview();
  }, ANNIVERSARY_BG_CROP_RATIO, { lockRatio: true, title: '裁剪贺卡背景' });
}

function calendarSyncAnniversaryCardPickers() {
  document.querySelectorAll('[data-anniv-style]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.annivStyle === anniversaryStyleDraft);
  });
  document.querySelectorAll('[data-anniv-icon]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.annivIcon === anniversaryIconDraft);
  });
  document.querySelectorAll('[data-anniv-decor]').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.annivDecor || '') === anniversaryDecorDraft);
  });
  calendarUpdateAnniversaryLivePreview();
}
let anniversaryDetailId = null;

function calendarSetAnniversaryKind(kind) {
  anniversaryKind = kind === 'countdown' ? 'countdown' : 'annual';
  document.querySelectorAll('[data-anniv-kind]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.annivKind === anniversaryKind);
  });
  const wrap = document.getElementById('anniversaryCategoryWrap');
  if (wrap) wrap.style.display = 'block';
  calendarUpdateAnniversaryLivePreview();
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
let coverCropTarget = 'cover';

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
  if (coverCropTarget === 'bg') {
    anniversaryBgDraft = canvas.toDataURL('image/jpeg', 0.82);
    calendarUpdateAnniversaryBgPreview();
    calendarUpdateAnniversaryLivePreview();
  } else if (coverCropTarget === 'mjphoto') {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (typeof memoryEditorReceivePhoto === 'function') memoryEditorReceivePhoto(dataUrl);
  } else if (coverCropTarget === 'mnote') {
    memoryDiaryPhotoDraft = canvas.toDataURL('image/jpeg', 0.82);
    memoryBookUpdatePhotoPreview();
  } else {
    anniversaryCoverDraft = canvas.toDataURL('image/jpeg', 0.8);
    calendarUpdateAnniversaryCoverPreview();
  }
  coverCropTarget = 'cover';
  calendarCloseCoverCrop();
}

function calendarToggleSpecialFields() {
  const on = document.getElementById('anniversarySpecial');
  const actions = document.getElementById('anniversarySpecialActions');
  const inline = document.getElementById('anniversaryInlinePreview');
  const checked = !!(on && on.checked);
  if (actions) actions.style.display = checked ? 'flex' : 'none';
  if (!checked && inline) inline.style.display = 'none';
}

function calendarOpenAnniversary(id, opts) {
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
  if (catEl) {
    const catValue = item && item.category && item.category !== 'birthday' ? item.category : 'custom';
    catEl.value = catValue;
  }
  const noteEl = document.getElementById('anniversaryNote');
  if (noteEl) noteEl.value = item ? (item.note || '') : '';
  const cat = item ? calendarAnniversaryCategory(item) : 'custom';
  const special = document.getElementById('anniversarySpecial');
  if (special) special.checked = item ? item.special !== false : (cat === 'birthday' || cat === 'together');
  calendarToggleSpecialFields();
  const popupFront = document.getElementById('anniversaryPopupFront');
  if (popupFront) popupFront.value = item ? (item.popupFront || '') : '';
  const popupMine = document.getElementById('anniversaryPopupMine');
  if (popupMine) popupMine.value = item ? (item.popupMine || '') : '';
  const popupHis = document.getElementById('anniversaryPopupHis');
  if (popupHis) popupHis.value = item ? (item.popupHis || '') : '';
  const popupWallpaper = document.getElementById('anniversaryPopupWallpaper');
  if (popupWallpaper) popupWallpaper.checked = item ? item.popupWallpaper !== false : true;
  anniversaryStyleDraft = (item && item.cardStyle) || 'paper';
  anniversaryIconDraft = (item && item.cardIcon) || '';
  anniversaryDecorDraft = (item && item.cardDecor) || '';
  anniversaryAssetDraft = (item && item.cardAsset) || '';
  anniversaryBgDraft = (item && item.popupBg) || '';
  calendarUpdateAnniversaryBgPreview();
  calendarSyncAnniversaryCardPickers();
  anniversaryCoverDraft = item ? (item.cover || '') : '';
  calendarRenderAnniversaryCovers();
  const pinned = document.getElementById('anniversaryPinned');
  if (pinned) pinned.checked = !!(item && item.pinned);
  const showCardCover = document.getElementById('anniversaryShowCardCover');
  if (showCardCover) showCardCover.checked = !!(item && item.showCardCover);
  const remind = item ? calendarAnniversaryRemind(item) : [1];
  document.querySelectorAll('[data-anniv-remind]').forEach(el => {
    el.checked = remind.includes(Number(el.dataset.annivRemind));
  });
  const modal = document.getElementById('anniversaryModal');
  if (modal && !(opts && opts.hideModal)) modal.classList.add('show');
  if (!(opts && opts.skipFocus)) setTimeout(() => { if (name) name.focus(); }, 80);
}

function calendarCloseAnniversary() {
  const modal = document.getElementById('anniversaryModal');
  if (modal) modal.classList.remove('show');
  anniversaryEditingId = null;
}

function calendarRenderInlineAnniversaryPreview() {
  const box = document.getElementById('anniversaryInlinePreview');
  const card = document.getElementById('anniversaryEditCard');
  if (!box || !card) return;
  const clone = card.cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  box.innerHTML = '';
  box.appendChild(clone);
}

function calendarToggleAnniversaryInlinePreview() {
  const box = document.getElementById('anniversaryInlinePreview');
  if (!box) return;
  const show = box.style.display === 'none' || !box.style.display;
  if (show) {
    calendarUpdateAnniversaryLivePreview();
    calendarRenderInlineAnniversaryPreview();
    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    box.style.display = 'none';
  }
}

let annivCardEditorSource = 'anniversary';

function calendarOpenAnnivCardEditor(id, source) {
  annivCardEditorSource = source === 'calendar' ? 'calendar' : (source === 'memory' ? 'memory' : 'anniversary');
  const baseModal = document.getElementById('anniversaryModal');
  if (annivCardEditorSource === 'calendar' || annivCardEditorSource === 'memory') {
    // 从心情手账/回忆录进来：只编辑贺卡，不打开、也不返回纪念日编辑弹窗。
    calendarOpenAnniversary(id || anniversaryEditingId || null, { hideModal: true, skipFocus: true });
    if (baseModal) baseModal.classList.remove('show');
  } else {
    if (id) {
      if (!baseModal || !baseModal.classList.contains('show') || anniversaryEditingId !== id) {
        calendarOpenAnniversary(id);
      }
    } else if (!baseModal || !baseModal.classList.contains('show')) {
      calendarOpenAnniversary(anniversaryEditingId || null);
    }
  }
  calendarUpdateAnniversaryLivePreview();
  const modal = document.getElementById('annivCardEditorModal');
  if (!modal) return;
  modal.classList.add('show');
  const box = modal.querySelector('.anniv-card-editor');
  if (box) {
    box.classList.toggle('single-column', modal.clientWidth < 860);
    box.scrollTop = 0;
  }
}

function calendarCloseAnnivCardEditor() {
  const modal = document.getElementById('annivCardEditorModal');
  if (modal) modal.classList.remove('show');
  const baseModal = document.getElementById('anniversaryModal');
  if (annivCardEditorSource === 'calendar') {
    if (baseModal) baseModal.classList.remove('show');
    if (typeof calendarRenderAnnivCardTab === 'function' && calendarSelectedDate) {
      calendarRenderAnnivCardTab(calendarSelectedDate);
    }
  } else if (annivCardEditorSource === 'memory') {
    if (baseModal) baseModal.classList.remove('show');
    if (typeof memoryBookRender === 'function') memoryBookRender();
  } else if (baseModal) {
    baseModal.classList.add('show');
  }
  calendarUpdateAnniversaryLivePreview();
}

function calendarSaveCardEditor(save) {
  if (save) {
    const get = id => ((document.getElementById(id) || {}).value || '');
    const item = calendarAnniversaries().find(x => x.id === anniversaryEditingId);
    if (item) {
      const list = calendarAnniversaries().map(x => x.id === item.id
        ? Object.assign({}, x, {
          popupFront: get('anniversaryPopupFront'),
          popupMine: get('anniversaryPopupMine'),
          popupHis: get('anniversaryPopupHis'),
          popupWallpaper: !!(document.getElementById('anniversaryPopupWallpaper') || {}).checked,
          popupBg: anniversaryBgDraft || '',
          cardStyle: anniversaryStyleDraft || 'paper',
          cardIcon: anniversaryIconDraft || '',
          cardDecor: anniversaryDecorDraft || '',
          cardAsset: anniversaryAssetDraft || ''
        })
        : x);
      calendarSaveAnniversaries(list);
      if (annivCardEditorSource === 'memory') {
        const updated = list.find(x => x.id === item.id);
        const entries = memoryBookEntries().map(entry => {
          if (!entry || entry.kind !== 'anniversary' || entry.refId !== item.id) return entry;
          return Object.assign({}, entry, {
            title: updated.name || '纪念日',
            emoji: updated.cardIcon || entry.emoji,
            text: String(updated.popupMine || updated.note || updated.popupFront || '').trim()
          });
        });
        memoryBookSave(entries);
      }
    }
  }
  calendarCloseAnnivCardEditor();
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
    special: !!(document.getElementById('anniversarySpecial') || {}).checked,
    popupFront: (document.getElementById('anniversaryPopupFront') || {}).value || '',
    popupMine: (document.getElementById('anniversaryPopupMine') || {}).value || '',
    popupHis: (document.getElementById('anniversaryPopupHis') || {}).value || '',
    popupWallpaper: !!(document.getElementById('anniversaryPopupWallpaper') || {}).checked,
    cardStyle: anniversaryStyleDraft || 'paper',
    cardIcon: anniversaryIconDraft || '',
    cardDecor: anniversaryDecorDraft || '',
    cardAsset: anniversaryAssetDraft || '',
    popupBg: anniversaryBgDraft || '',
    showCardCover: !!(document.getElementById('anniversaryShowCardCover') || {}).checked,
    pinned: !!(document.getElementById('anniversaryPinned') || {}).checked,
    remind: Array.from(document.querySelectorAll('[data-anniv-remind]'))
      .filter(el => el.checked)
      .map(el => Number(el.dataset.annivRemind))
      .filter(d => [7, 3, 1].includes(d))
  };
  const list = calendarAnniversaries().slice();
  const idx = list.findIndex(x => x.id === item.id);
  if (idx >= 0) list[idx] = item; else list.push(item);
  calendarSaveAnniversaries(list);
  calendarCloseAnniversary();
  const dayModal = document.getElementById('calendarDayModal');
  if (dayModal && dayModal.classList.contains('show')) calendarRenderAnnivCardTab(calendarSelectedDate);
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

function calendarAnniversaryRemind(item) {
  if (!item) return [];
  const list = Array.isArray(item.remind) ? item.remind : [1];
  return [7, 3, 1].filter(d => list.map(Number).includes(d));
}

function anniversaryRemindStore() {
  let store = {};
  try {
    const raw = JSON.parse(localStorage.getItem(ANNIVERSARY_REMIND_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) store = raw;
  } catch (e) {}
  return store;
}

function anniversaryRemindMark(key) {
  const store = anniversaryRemindStore();
  const cutoff = Date.now() - 90 * 86400000;
  store[key] = Date.now();
  Object.keys(store).forEach(k => { if (!(store[k] > cutoff)) delete store[k]; });
  try { localStorage.setItem(ANNIVERSARY_REMIND_KEY, JSON.stringify(store)); } catch (e) {}
}

function calendarCheckAnniversaryReminders() {
  if (document.hidden) return;
  if (anniversaryRemindTimer) {
    clearTimeout(anniversaryRemindTimer);
    anniversaryRemindTimer = null;
  }
  // 等今日贺卡、确认框等弹窗关了再提醒，避免叠在一起。
  if (document.querySelector('.modal.show')) {
    anniversaryRemindTimer = setTimeout(calendarCheckAnniversaryReminders, 4000);
    return;
  }
  const today = calendarTodayKey();
  const store = anniversaryRemindStore();
  const due = [];
  calendarAnniversaries().forEach(item => {
    const info = calendarAnniversaryInfo(item);
    if (!info || info.days < 0) return;
    if (!calendarAnniversaryRemind(item).includes(info.days)) return;
    const key = `${today}|${item.id}|${info.days}`;
    if (store[key]) return;
    due.push({ item, info, key });
  });
  if (!due.length) return;
  due.forEach(x => anniversaryRemindMark(x.key));
  showAnniversaryReminder(due);
}

function showAnniversaryReminder(due) {
  const modal = document.getElementById('anniversaryReminderModal');
  const list = document.getElementById('annivReminderList');
  const title = document.getElementById('annivReminderTitle');
  const icon = document.getElementById('annivReminderIcon');
  if (!modal || !list || !title) {
    const lines = (due || []).map(x => `「${x.item.name || '纪念日'}」还有 ${x.info.days} 天（${x.info.dateLabel}）`).join('；');
    showConfirm('纪念日快到了', `${lines}。要现在去日历看看吗？`, () => openCalendarPage());
    return;
  }
  const first = due && due[0];
  const cat = first ? calendarAnniversaryCategory(first.item) : 'custom';
  const allToday = due.every(x => Number(x.info.days) === 0);
  if (icon) icon.textContent = allToday ? (cat === 'birthday' ? '🎂' : cat === 'together' ? '💞' : '✉️')
    : (cat === 'birthday' ? '🎂' : cat === 'together' ? '💞' : cat === 'countdown' ? '⏳' : '✉️');
  if (title) {
    title.textContent = allToday
      ? (due.length === 1 ? `今天是「${first.item.name || '纪念日'}」` : `今天有 ${due.length} 个纪念日`)
      : (due.length === 1
        ? `「${first.item.name || '纪念日'}」还有 ${first.info.days} 天`
        : `${due.length} 个纪念日快到了`);
  }
  list.innerHTML = due.map(x => `
    <div class="anniv-reminder-row">
      <span>${calEscape(x.item.name || '纪念日')}</span>
      <small>${Number(x.info.days) === 0 ? '今天' : calEscape(x.info.dateLabel) + ' · 还有 ' + x.info.days + ' 天'}</small>
    </div>
  `).join('');
  modal.classList.add('show');
  if (typeof window.petSyncReminder === 'function') {
    window.petSyncReminder({
      tone: 'remind',
      icon: (icon && icon.textContent) || '💞',
      title: title ? title.textContent : '纪念日快到了',
      sub: due.length > 1 ? '共 ' + due.length + ' 个纪念日提醒' : '纪念日提醒'
    }, '[纪念日提醒] ' + (title ? title.textContent : ''));
  }
}

function closeAnniversaryReminder(goCalendar) {
  const modal = document.getElementById('anniversaryReminderModal');
  if (modal) modal.classList.remove('show');
  if (goCalendar) openCalendarPage();
}

(function bindAnniversaryReminder() {
  const later = document.getElementById('annivReminderLater');
  const open = document.getElementById('annivReminderOpen');
  const modal = document.getElementById('anniversaryReminderModal');
  if (later) later.onclick = () => closeAnniversaryReminder(false);
  if (open) open.onclick = () => closeAnniversaryReminder(true);
  if (modal) modal.onclick = e => { if (e.target === modal) closeAnniversaryReminder(false); };
})();

function calendarAnniversaryExtra() {
  const cards = (Array.isArray(contents) ? contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim() && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(c)))
    .map(c => String(c.val).trim())
    .filter(t => t.length <= 40);
  if (!cards.length || Math.random() > 0.55) return '';
  return cards[Math.floor(Math.random() * cards.length)];
}

let anniversaryPopupFlipped = false;
let anniversaryPopupPreview = false;
let anniversaryPopupItemId = null;
let anniversaryPopupCurrent = null;

function anniversaryAvatarInner(src, fallback) {
  if (src) return `<img src="${src}" alt="">`;
  return `<img src="${fallback || 'icons/icon-heart-192.png'}" class="default-heart-avatar" alt="">`;
}

function anniversaryBuildConfetti(host, special) {
  if (!host) return;
  host.innerHTML = '';
  host.classList.toggle('show', !!special);
  if (!special) return;
  const colors = ['#f6c86e', '#f0a3b5', '#a8d8c8', '#b8b3ec', '#f3dfa8', '#e58b8b'];
  for (let i = 0; i < 42; i++) {
    const bit = document.createElement('i');
    const left = Math.random() * 100;
    const delay = Math.random() * 1.4;
    const duration = 2.6 + Math.random() * 2.2;
    const drift = (Math.random() * 2 - 1) * 60;
    bit.style.left = left + '%';
    bit.style.background = colors[i % colors.length];
    bit.style.animationDelay = delay + 's';
    bit.style.animationDuration = duration + 's';
    bit.style.setProperty('--drift', drift + 'px');
    bit.style.width = (5 + Math.random() * 5) + 'px';
    bit.style.height = (8 + Math.random() * 8) + 'px';
    bit.style.borderRadius = Math.random() > 0.55 ? '50%' : '2px';
    host.appendChild(bit);
  }
}

let anniversaryFlipTimer = null;

function anniversaryBuildFireworks(host, special, layer) {
  if (!host) return;
  host.innerHTML = '';
  host.classList.toggle('show', !!special);
  if (!special) return;
  const spots = layer === 'back'
    ? [
        { left: '7%', top: '8%' },
        { left: '93%', top: '8%' },
        { left: '7%', top: '90%' },
        { left: '93%', top: '90%' }
      ]
    : [
        { left: '18%', top: '16%' },
        { left: '82%', top: '16%' },
        { left: '18%', top: '74%' },
        { left: '82%', top: '74%' }
      ];
  const colors = ['#f0a3b5', '#a8d8c8', '#b8b3ec', '#f6c86e', '#e58b8b', '#9fc0e2'];
  spots.forEach((spot, bi) => {
    const burst = document.createElement('span');
    burst.className = 'anniv-firework';
    burst.style.left = spot.left;
    burst.style.top = spot.top;
    for (let i = 0; i < 11; i++) {
      const bit = document.createElement('i');
      const angle = (360 / 11) * i + Math.random() * 12;
      const dist = 24 + Math.random() * 26;
      bit.style.setProperty('--a', angle + 'deg');
      bit.style.setProperty('--d', dist + 'px');
      bit.style.background = colors[(i + bi) % colors.length];
      bit.style.color = colors[(i + bi) % colors.length];
      bit.style.animationDelay = (bi * 0.16 + Math.random() * 0.12) + 's';
      burst.appendChild(bit);
    }
    host.appendChild(burst);
  });
}

function anniversaryPopupSetFlip(flip) {
  const panel = document.getElementById('anniversaryPopupPanel');
  const btn = document.getElementById('anniversaryPopupFlip');
  const wrap = panel ? panel.querySelector('.anniv-flip-inner') : null;
  if (!panel) return;
  const shareMenu = document.getElementById('annivShareMenu');
  const shareBtn = document.getElementById('anniversaryPopupShare');
  if (shareMenu) shareMenu.classList.remove('show');
  if (shareBtn) { shareBtn.classList.remove('is-open'); shareBtn.setAttribute('aria-expanded', 'false'); }
  if (anniversaryPopupFlipped === !!flip) {
    if (btn) btn.textContent = anniversaryPopupFlipped ? '翻回正面' : '翻到背面';
    return;
  }
  anniversaryPopupFlipped = !!flip;
  if (btn) btn.textContent = anniversaryPopupFlipped ? '翻回正面' : '翻到背面';
  panel.classList.add('anniv-card-flipping');
  if (!wrap) {
    panel.classList.toggle('flipped', anniversaryPopupFlipped);
    setTimeout(() => panel.classList.remove('anniv-card-flipping'), 220);
    return;
  }
  if (anniversaryFlipTimer) clearTimeout(anniversaryFlipTimer);
  wrap.classList.add('is-flipping');
  anniversaryFlipTimer = setTimeout(() => {
    panel.classList.toggle('flipped', anniversaryPopupFlipped);
    setTimeout(() => {
      wrap.classList.remove('is-flipping');
      panel.classList.remove('anniv-card-flipping');
    }, 30);
    anniversaryFlipTimer = null;
  }, 260);
}

function showAnniversaryPopup(item, preview) {
  const cat = calendarAnniversaryCategory(item);
  const panel = document.getElementById('anniversaryPopupPanel');
  const modal = document.getElementById('anniversaryPopupModal');
  if (!modal || !panel) return;
  anniversaryPopupOpen = true;
  anniversaryPopupPreview = !!preview;
  anniversaryPopupItemId = item.id || null;
  anniversaryPopupCurrent = item;
  const shareBtn = document.getElementById('anniversaryPopupShare');
  const shareMenu = document.getElementById('annivShareMenu');
  if (shareMenu) shareMenu.classList.remove('show');
  if (shareBtn) {
    shareBtn.classList.remove('is-open');
    shareBtn.setAttribute('aria-expanded', 'false');
    const today = calendarAnniversaryMatches(item, calendarTodayKey());
    shareBtn.style.display = (today || preview) ? '' : 'none';
  }
  const goBtn = document.getElementById('anniversaryPopupGo');
  const flipBtn = document.getElementById('anniversaryPopupFlip');
  if (goBtn) {
    goBtn.textContent = '去看看';
    goBtn.style.display = preview ? 'none' : '';
  }
  const special = item.special === false ? false : calendarAnniversaryIsSpecial(item);
  const stage = document.getElementById('annivStage');
  if (stage) {
    stage.classList.toggle('with-envelope', special);
    stage.classList.remove('envelope-open');
    if (special) {
      void stage.offsetWidth;
      stage.classList.add('envelope-open');
    }
  }
  if (flipBtn) flipBtn.style.display = special ? '' : 'none';
  const popupActions = panel.querySelector('.anniversary-popup-actions');
  if (popupActions) popupActions.style.display = (special || !preview) ? '' : 'none';
  panel.classList.toggle('birthday', cat === 'birthday');
  panel.classList.toggle('special-anniv-popup', special);
  panel.classList.toggle('ordinary-anniv-popup', !special);
  ['paper', 'rose', 'sage'].forEach(style => panel.classList.remove('card-style-' + style));
  panel.classList.add('card-style-' + (['paper', 'rose', 'sage'].includes(item.cardStyle) ? item.cardStyle : 'paper'));
  panel.style.removeProperty('--anniv-wallpaper');
  anniversaryBuildConfetti(document.getElementById('anniversaryConfetti'), special);
  anniversaryBuildFireworks(document.getElementById('annivFireworks'), special);
  anniversaryBuildFireworks(document.getElementById('annivFireworksBack'), special, 'back');
  if (anniversaryFlipTimer) { clearTimeout(anniversaryFlipTimer); anniversaryFlipTimer = null; }
  anniversaryPopupFlipped = false;
  panel.classList.remove('flipped');
  const flipWrap = panel.querySelector('.anniv-flip-inner');
  if (flipWrap) flipWrap.classList.remove('is-flipping');
  if (flipBtn) flipBtn.textContent = '翻到背面';
  const decor = document.getElementById('anniversaryPopupDecor');
  if (decor) {
    decor.className = 'anniv-card-decor';
    const d = ['tape', 'flower', 'stars', 'ribbon', 'bow', 'bow3d', 'seal', 'stamp', 'leaf', 'music'].includes(item.cardDecor) ? item.cardDecor : '';
    if (d) decor.classList.add('decor-' + d);
  }
  const assets = document.getElementById('anniversaryPopupAssets');
  if (assets && typeof decorAssetRenderCard === 'function') decorAssetRenderCard(assets, item.cardAsset || '');
  const icon = document.getElementById('anniversaryPopupIcon');
  if (icon) icon.textContent = item.cardIcon || ANNIVERSARY_ICONS[cat] || '✨';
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
  const occasion = calendarAnniversaryOccasion(item);
  const pool = ANNIVERSARY_LINES[occasion] || ANNIVERSARY_LINES[cat] || ANNIVERSARY_LINES.custom;
  let line = String(item.popupFront || item.note || '').trim();
  if (!line) {
    line = pool[Math.floor(Math.random() * pool.length)];
    if (Math.random() < 0.3) {
      const emojis = ANNIVERSARY_EMOJIS[cat] || ANNIVERSARY_EMOJIS.custom;
      line += ' ' + emojis[Math.floor(Math.random() * emojis.length)];
    }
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
    avatar.innerHTML = anniversaryAvatarInner(src);
  }
  const backName = document.getElementById('anniversaryPopupBackName');
  if (backName) backName.textContent = (item.name || '纪念日') + ' · 写给你的祝愿';
  const mineAvatar = document.getElementById('anniversaryPopupMineAvatar');
  if (mineAvatar) {
    const src = (typeof chatSettings !== 'undefined' && chatSettings.myAvatar) ? chatSettings.myAvatar : '';
    mineAvatar.innerHTML = anniversaryAvatarInner(src);
  }
  const hisAvatar = document.getElementById('anniversaryPopupHisAvatar');
  if (hisAvatar) {
    const src = (typeof chatSettings !== 'undefined' && chatSettings.otherAvatar) ? chatSettings.otherAvatar : '';
    hisAvatar.innerHTML = anniversaryAvatarInner(src);
  }
  const mineText = document.getElementById('anniversaryPopupMineText');
  if (mineText) {
    const v = String(item.popupMine || '').trim();
    mineText.textContent = v || '还没写下想说的话。';
    mineText.classList.toggle('is-empty', !v);
  }
  const hisText = document.getElementById('anniversaryPopupHisText');
  if (hisText) {
    const v = String(item.popupHis || '').trim();
    hisText.textContent = v || '还没写下想说的话。';
    hisText.classList.toggle('is-empty', !v);
  }
  const customBg = item.popupBg || '';
  const chatBg = (item.popupWallpaper !== false && typeof chatSettings !== 'undefined' && chatSettings.wallpaper) ? chatSettings.wallpaper : '';
  const bg = customBg || chatBg;
  panel.classList.toggle('has-custom-bg', !!customBg);
  if (special && bg) panel.style.setProperty('--anniv-wallpaper', `url("${bg}")`);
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

function anniversaryPopupCurrentItem() {
  if (anniversaryPopupCurrent && anniversaryPopupCurrent.id === anniversaryPopupItemId) return anniversaryPopupCurrent;
  return calendarAnniversaries().find(item => item && item.id === anniversaryPopupItemId) || null;
}

function anniversaryCanvasRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function anniversaryCanvasWrap(ctx, text, x, y, maxWidth, lineHeight, maxLines, align) {
  const chars = Array.from(String(text || ''));
  const lines = [];
  let line = '';
  for (const ch of chars) {
    if (ch === '\n') {
      lines.push(line);
      line = '';
      if (lines.length >= maxLines) break;
      continue;
    }
    const test = line + ch;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  ctx.textAlign = align || 'left';
  lines.forEach((row, index) => ctx.fillText(row, x, y + index * lineHeight));
  return y + Math.max(1, lines.length) * lineHeight;
}

function anniversaryCanvasImage(src) {
  return new Promise(resolve => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function anniversaryCardCanvas(forceFront, itemOverride, layoutMode) {
  const item = itemOverride || anniversaryPopupCurrentItem();
  if (!item) return null;
  const favorite = layoutMode === 'favorite';
  const back = favorite ? false : (forceFront ? false : anniversaryPopupFlipped);
  const cat = calendarAnniversaryCategory(item);
  const W = ANNIVERSARY_CARD_W;
  const H = ANNIVERSARY_CARD_H;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) {}
  }
  const styleName = ['paper', 'rose', 'sage'].includes(item.cardStyle) ? item.cardStyle : 'paper';
  const palettes = {
    paper: ['#fffdf7', '#f7f0e5', '#b9868c'],
    rose: ['#fdf7f4', '#f7ebe7', '#c08c95'],
    sage: ['#f8faf4', '#eef3e8', '#8fa58a']
  };
  const [paper, paper2, accent] = palettes[styleName];
  const bg = await anniversaryCanvasImage(item.popupBg);
  const mineAvatar = await anniversaryCanvasImage(chatSettings.myAvatar);
  const hisAvatar = await anniversaryCanvasImage(chatSettings.otherAvatar);

  const paperGrad = ctx.createLinearGradient(0, 0, W, H);
  paperGrad.addColorStop(0, paper);
  paperGrad.addColorStop(1, paper2);
  ctx.fillStyle = paperGrad;
  anniversaryCanvasRoundRect(ctx, 24, 24, W - 48, H - 48, 34);
  ctx.fill();

  if (bg) {
    ctx.save();
    anniversaryCanvasRoundRect(ctx, 24, 24, W - 48, H - 48, 34);
    ctx.clip();
    const ratio = Math.max((W - 48) / bg.width, (H - 48) / bg.height);
    const bw = bg.width * ratio;
    const bh = bg.height * ratio;
    ctx.drawImage(bg, (W - bw) / 2, (H - bh) / 2, bw, bh);
    ctx.fillStyle = 'rgba(255,252,244,.70)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(196,154,73,.52)';
  ctx.lineWidth = 2;
  anniversaryCanvasRoundRect(ctx, 42, 42, W - 84, H - 84, 22);
  ctx.stroke();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(196,154,73,.28)';
  ctx.lineWidth = 1;
  anniversaryCanvasRoundRect(ctx, 54, 54, W - 108, H - 108, 16);
  ctx.stroke();
  ctx.setLineDash([]);

  // 金色小星星
  ctx.fillStyle = 'rgba(196,154,73,.62)';
  [[76, 82, 10], [W - 90, 94, 8], [86, H - 94, 7], [W - 78, H - 110, 11]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + 2, y - 2, x + r, y);
    ctx.quadraticCurveTo(x + 2, y + 2, x, y + r);
    ctx.quadraticCurveTo(x - 2, y + 2, x - r, y);
    ctx.quadraticCurveTo(x - 2, y - 2, x, y - r);
    ctx.fill();
  });

  const drawAvatar = (img, x, y, r, name) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      const ratio = Math.max((r * 2) / img.width, (r * 2) / img.height);
      const iw = img.width * ratio;
      const ih = img.height * ratio;
      ctx.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = '#fff';
      ctx.font = `600 ${Math.round(r)}px "Noto Serif SC", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(name || ' ').charAt(0), x, y + 1);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(196,154,73,.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  };

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  if (favorite) {
    ctx.fillStyle = 'rgba(255,250,238,.82)';
    ctx.beginPath();
    ctx.arc(W / 2, 132, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,154,73,.40)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '44px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(item.cardIcon || ANNIVERSARY_ICONS[cat] || '✨', W / 2, 149);
    ctx.fillStyle = '#a97b28';
    ctx.font = '18px "Noto Serif SC", serif';
    ctx.fillText(cat === 'birthday' ? '生日快乐' : (cat === 'together' ? '今天是想记住的日子' : '今天是特别的日子'), W / 2, 214);
    ctx.fillStyle = '#574840';
    ctx.font = '600 44px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(item.name || '纪念日', W / 2, 270);
    ctx.fillStyle = '#a1834c';
    ctx.font = '19px "Noto Serif SC", serif';
    ctx.fillText(`${item.month}月${item.day}日`, W / 2, 306);
    ctx.strokeStyle = 'rgba(196,154,73,.30)';
    ctx.beginPath();
    ctx.moveTo(270, 330);
    ctx.lineTo(W - 270, 330);
    ctx.stroke();

    const quote = String(item.popupFront || item.note || '今天也想认真记住你。').trim();
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    anniversaryCanvasRoundRect(ctx, 100, 350, 600, 178, 16);
    ctx.fill();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(196,154,73,.24)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#574840';
    ctx.font = '27px "Noto Serif SC", "Kaiti SC", serif';
    ctx.fillText('“', 124, 402);
    anniversaryCanvasWrap(ctx, quote, W / 2, 438, 500, 42, 3, 'center');
    ctx.fillText('”', W - 124, 500);

    const drawBlessing = (y, img, name, title, text) => {
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      anniversaryCanvasRoundRect(ctx, 90, y, 620, 218, 16);
      ctx.fill();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(196,154,73,.24)';
      ctx.stroke();
      ctx.setLineDash([]);
      drawAvatar(img, 144, y + 50, 24, name);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a97b28';
      ctx.font = '19px "Noto Serif SC", serif';
      ctx.fillText(title, 184, y + 56);
      ctx.fillStyle = '#574840';
      ctx.font = '25px "Noto Serif SC", "Kaiti SC", serif';
      ctx.fillText('“', 116, y + 132);
      anniversaryCanvasWrap(ctx, text || '还没写下想说的话。', 146, y + 132, 500, 38, 2, 'left');
      ctx.fillText('”', W - 146, y + 170);
      ctx.textAlign = 'center';
    };
    drawBlessing(556, mineAvatar, chatSettings.myName, '我的祝愿', item.popupMine);
    drawBlessing(794, hisAvatar, chatSettings.otherName, '他的祝愿', item.popupHis);
  } else if (!back) {
    ctx.fillStyle = 'rgba(255,250,238,.82)';
    ctx.beginPath();
    ctx.arc(W / 2, 160, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(196,154,73,.40)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = '56px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(item.cardIcon || ANNIVERSARY_ICONS[cat] || '✨', W / 2, 181);

    ctx.fillStyle = '#a97b28';
    ctx.font = '18px "Noto Serif SC", serif';
    ctx.fillText(cat === 'birthday' ? '生日快乐' : (cat === 'together' ? '今天是想记住的日子' : '今天是特别的日子'), W / 2, 260);
    ctx.fillStyle = '#574840';
    ctx.font = '600 50px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(item.name || '纪念日', W / 2, 326);
    ctx.fillStyle = '#a1834c';
    ctx.font = '20px "Noto Serif SC", serif';
    ctx.fillText(`${item.month}月${item.day}日`, W / 2, 366);

    ctx.strokeStyle = 'rgba(196,154,73,.30)';
    ctx.beginPath();
    ctx.moveTo(260, 394);
    ctx.lineTo(W - 260, 394);
    ctx.stroke();
    ctx.fillStyle = 'rgba(196,154,73,.58)';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('✦   ⋆   ♡   ⋆   ✦', W / 2, 426);

    const quote = String(item.popupFront || item.note || '今天也想认真记住你。').trim();
    ctx.fillStyle = 'rgba(255,255,255,.46)';
    anniversaryCanvasRoundRect(ctx, 90, 466, 620, 300, 18);
    ctx.fill();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(196,154,73,.24)';
    ctx.stroke();
    ctx.setLineDash([]);
    drawAvatar(hisAvatar, 144, 532, 25, chatSettings.otherName);
    ctx.fillStyle = '#574840';
    ctx.font = '30px "Noto Serif SC", "Kaiti SC", serif';
    ctx.fillText('“', 116, 632);
    const quoteEndY = anniversaryCanvasWrap(ctx, quote, 146, 632, 500, 46, 4, 'left');
    ctx.fillText('”', W - 146, quoteEndY - 8);
  } else {
    ctx.fillStyle = '#a97b28';
    ctx.font = '18px "Noto Serif SC", serif';
    ctx.fillText('纪念日 · 卡片背面', W / 2, 150);
    ctx.fillStyle = '#574840';
    ctx.font = '600 44px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText(`${item.name || '纪念日'} · 写给你的祝愿`, W / 2, 214);
    ctx.fillStyle = 'rgba(196,154,73,.58)';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('✦   ⋆   ♡   ⋆   ✦', W / 2, 252);

    const drawBlessing = (y, img, name, title, text) => {
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      anniversaryCanvasRoundRect(ctx, 90, y, 620, 250, 18);
      ctx.fill();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = 'rgba(196,154,73,.24)';
      ctx.stroke();
      ctx.setLineDash([]);
      drawAvatar(img, 146, y + 54, 24, name);
      ctx.fillStyle = '#a97b28';
      ctx.font = '20px "Noto Serif SC", serif';
      ctx.textAlign = 'left';
      ctx.fillText(title, 186, y + 61);
      ctx.fillStyle = '#574840';
      ctx.font = '26px "Noto Serif SC", "Kaiti SC", serif';
      ctx.fillText('“', 116, y + 150);
      const endY = anniversaryCanvasWrap(ctx, text || '还没写下想说的话。', 146, y + 150, 500, 40, 3, 'left');
      ctx.fillText('”', W - 146, endY - 8);
    };
    drawBlessing(306, mineAvatar, chatSettings.myName, '我的祝愿', item.popupMine);
    drawBlessing(586, hisAvatar, chatSettings.otherName, '他的祝愿', item.popupHis);
  }

  if (back) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(196,154,73,.55)';
    ctx.fillRect(W / 2 - 38, H - 168, 76, 1);
    ctx.fillStyle = 'rgba(120,100,80,.68)';
    ctx.font = 'italic 20px Georgia, "Noto Serif SC", serif';
    ctx.fillText('With love, always.', W / 2, H - 126);
  }
  return canvas;
}

async function anniversaryDownloadCard() {
  const item = anniversaryPopupCurrentItem();
  if (!item) return false;
  const canvas = await anniversaryCardCanvas();
  if (!canvas) { showToast('这张贺卡暂时保存不了'); return false; }
  const link = document.createElement('a');
  link.download = `${item.name || '纪念日'}-${item.month || ''}-${item.day || ''}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('贺卡图片已保存');
  return true;
}

async function anniversaryFavoriteCard() {
  const item = anniversaryPopupCurrentItem();
  if (!item) return false;
  // 收藏只保存正面，避免把翻到背面时的状态混进来。
  const canvas = await anniversaryCardCanvas(true, null, 'favorite');
  if (!canvas) { showToast('这张贺卡暂时收藏不了'); return false; }
  const time = Date.now();
  favorites.unshift({
    id: 'fav_card_' + time + '_' + Math.random().toString(36).slice(2, 6),
    role: 'other',
    time,
    createdAt: time,
    type: 'card',
    kind: 'card',
    anniversaryId: item.id || '',
    text: item.name || '纪念日',
    sub: `${item.month}月${item.day}日`,
    image: canvas.toDataURL('image/png'),
    note: ''
  });
  if (typeof saveFavorites === 'function') saveFavorites();
  if (typeof renderFavoritesPage === 'function') renderFavoritesPage();
  showToast('贺卡已收进收藏');
  return true;
}

function anniversaryToMemory() {
  const item = anniversaryPopupCurrentItem();
  if (!item) return false;
  return typeof memoryBookCollectAnniversary === 'function'
    ? memoryBookCollectAnniversary(item)
    : false;
}

function closeAnniversaryPopup(go) {
  const modal = document.getElementById('anniversaryPopupModal');
  if (modal) modal.classList.remove('show');
  anniversaryPopupOpen = false;
  if (anniversaryPopupPreview) go = false;
  anniversaryPopupPreview = false;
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

function anniversaryChatSentKey(date, id, phase) {
  return `echo_anniversary_chat|${date}|${id}|${phase}`;
}

function anniversaryChatSent(date, id, phase) {
  try { return !!localStorage.getItem(anniversaryChatSentKey(date, id, phase)); } catch (e) { return false; }
}

function anniversaryChatMark(date, id, phase) {
  try { localStorage.setItem(anniversaryChatSentKey(date, id, phase), String(Date.now())); } catch (e) {}
}

function anniversaryChatCardLine(item, phase) {
  const occasion = calendarAnniversaryOccasion(item);
  const source = phase === 'late' ? ANNIVERSARY_CHAT_LATE : ANNIVERSARY_CHAT_OPEN;
  const pool = source[occasion] || source[calendarAnniversaryCategory(item)] || source.custom;
  let line = pool[Math.floor(Math.random() * pool.length)] || '今天是我们的纪念日，我记着呢。';
  if (line.includes('{days}') && item && item.year) {
    line = line.replace('{days}', String(Math.max(1, calendarDaysSince(item.year, item.month, item.day))));
  }
  return line;
}

function anniversaryChatQuote(item, date) {
  return {
    sender: '纪念日',
    text: `${item.name || '纪念日'} · ${item.month}月${item.day}日`,
    time: Date.now(),
    kind: 'anniversary',
    anniversaryId: item.id
  };
}

function calendarAnniversaryChatCheck() {
  if (document.hidden || typeof sendMessage !== 'function') return;
  const today = calendarTodayKey();
  const now = new Date();
  const late = now.getHours() >= 23;
  calendarAnniversaries().forEach(item => {
    if (!item || !calendarAnniversaryMatches(item, today)) return;
    const keyId = item.id || item.name || 'anniv';
    if (!anniversaryChatSent(today, keyId, 'open')) {
      sendMessage(anniversaryChatCardLine(item, 'open'), 'text', false, anniversaryChatQuote(item, today));
      anniversaryChatMark(today, keyId, 'open');
    }
    if (late && !anniversaryChatSent(today, keyId, 'late')) {
      const lateText = anniversaryChatCardLine(item, 'late');
      setTimeout(() => {
        sendMessage(lateText, 'text', false, anniversaryChatQuote(item, today));
        anniversaryChatMark(today, keyId, 'late');
      }, 1200);
    }
  });
}

function calendarShowTodayReminder(due) {
  if (!due || !due.length) return;
  if (document.querySelector('.modal.show')) {
    setTimeout(() => calendarShowTodayReminder(due), 1200);
    return;
  }
  showAnniversaryReminder(due);
}

function calendarCheckAnniversaryPopup() {
  if (document.hidden) return;
  calendarAnniversaryChatCheck();
  const cardEditor = document.getElementById('annivCardEditorModal');
  if (cardEditor && cardEditor.classList.contains('show')) return;
  const today = calendarTodayKey();
  const plainDue = [];
  calendarAnniversaries().forEach(item => {
    if (!calendarAnniversaryMatches(item, today)) return;
    const key = today + '|' + item.id;
    if (anniversaryPopupSeen(key)) return;
    if (anniversaryPopupQueue.some(x => x.key === key)) return;
    if (item.special === false) {
      // 没开贺卡的纪念日：走普通提醒弹窗，不弹贺卡。
      anniversaryPopupMark(key);
      plainDue.push({ item, info: { days: 0, dateLabel: '今天' } });
      return;
    }
    anniversaryPopupQueue.push({ item, key, preview: false });
  });
  calendarShowNextAnniversaryPopup();
  if (plainDue.length) setTimeout(() => calendarShowTodayReminder(plainDue), 900);
  setTimeout(calendarCheckAnniversaryReminders, 1200);
}

function calendarAnniversaryPreview(kind) {
  const cat = ['birthday', 'birthday_me', 'birthday_his', 'together', 'custom', 'countdown'].includes(kind) ? kind : 'birthday';
  const now = new Date();
  const names = { birthday: '生日', birthday_me: '我的生日', birthday_his: '他的生日', together: '在一起', custom: '纪念日', countdown: '旅行' };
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
  const collect = document.getElementById('annivDetailCollect');
  if (collect) collect.style.display = calendarAnniversaryMatches(item, calendarTodayKey()) ? '' : 'none';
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

function calendarSimulateWeather(date, place) {
  const dateKey = calDateKey(date);
  const spot = place || calendarPlaceForWeather(dateKey);
  const weights = calendarWeatherWeights(date, spot);
  const key = calendarWeightedPick(weights);
  return Object.assign({ key, place: spot !== '上海' ? spot : '' }, CALENDAR_WEATHER[key] || CALENDAR_WEATHER.overcast);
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
    .filter(c => c && c.type === 'text' && String(c.val || '').trim() && (typeof isTextCardEnabled !== 'function' || isTextCardEnabled(c)))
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

function calendarIsFutureKey(key) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = calendarParseKey(key);
  date.setHours(0, 0, 0, 0);
  return date > today;
}

function calendarEmptyHim() {
  return { mood: '', label: '', emoji: '', note: '', auto: false };
}

function calendarMakeDay(key) {
  const date = calendarParseKey(key);
  const future = calendarIsFutureKey(key);
  const his = future ? null : calendarRandomMood();
  return {
    date: key,
    weather: future ? null : calendarSimulateWeather(date),
    me: { mood: '', label: '', emoji: '', note: '' },
    him: his ? { mood: his.mood, label: his.label, emoji: his.emoji, note: calendarHisNote(his.mood), auto: true } : calendarEmptyHim(),
    events: [],
    createdAt: Date.now()
  };
}

const calendarHisMoodTimers = new Map();

function calendarScheduleHisMood(key, day) {
  if (!day || calendarIsFutureKey(key) || day.hisMoodDebugHold) return;
  if (day.him && (day.him.mood || day.him.label || day.him.emoji)) return;
  if (!day.hisMoodDue) {
    // 每次打开时如果还没记录，就安排一个 0~10 分钟内的随机记录时间。
    day.hisMoodDue = Date.now() + Math.floor(Math.random() * 10 * 60 * 1000);
    calendarSave();
  }
  if (calendarHisMoodTimers.has(key)) return;
  const wait = Math.max(0, Number(day.hisMoodDue) - Date.now());
  const timer = setTimeout(() => {
    calendarHisMoodTimers.delete(key);
    const current = calendarData[key];
    if (!current) return;
    if (current.him && (current.him.mood || current.him.label || current.him.emoji)) return;
    const his = calendarRandomMood();
    current.him = { mood: his.mood, label: his.label, emoji: his.emoji, note: calendarHisNote(his.mood), auto: true };
    const tellMe = !!current.hisMoodRemindRequested;
    delete current.hisMoodDue;
    delete current.hisMoodRemindRequested;
    calendarSave();
    if (typeof refreshMoodQuoteCards === 'function') refreshMoodQuoteCards(key);
    if (tellMe && typeof sendMoodFilledChat === 'function') sendMoodFilledChat(current.him, key);
    if (calendarDraft && calendarSelectedDate === key) {
      calendarDraft.him = JSON.parse(JSON.stringify(current.him));
      const noteEl = document.getElementById('calendarHisNote');
      if (noteEl) noteEl.value = current.him.note || '';
      if (typeof calendarMoodPicker === 'function') calendarMoodPicker('hisMoodPicker', 'him');
      calendarUpdateHisMoodHint();
    }
    if (document.getElementById('calendarDayModal') && document.getElementById('calendarDayModal').classList.contains('show')) {
      showToast('他记录了今天的心情');
    }
  }, wait);
  calendarHisMoodTimers.set(key, timer);
}

function calendarUpdateHisMoodHint() {
  const hint = document.getElementById('calendarHisMoodHint');
  if (!hint) return;
  const day = calendarData[calendarSelectedDate] || null;
  const missing = !!(day && (!day.him || !(day.him.mood || day.him.label || day.him.emoji)));
  hint.innerHTML = missing
    ? '他还没记录今天的心情。<button type="button" id="calendarHisMoodRemindBtn">提醒他记录</button>'
    : '<button type="button" id="calendarHisMoodRemindBtn" disabled>他今天已经记录了</button>';
  hint.style.display = '';
  const btn = document.getElementById('calendarHisMoodRemindBtn');
  if (btn && missing) btn.onclick = calendarRemindHisMood;
}

function calendarRemindHisMood() {
  const key = calendarSelectedDate || calendarTodayKey();
  const day = calendarData[key] || calendarEnsureDay(key);
  if (!day || (day.him && (day.him.mood || day.him.label || day.him.emoji))) {
    calendarUpdateHisMoodHint();
    return;
  }
  if (!day.him) day.him = calendarEmptyHim();
  day.hisMoodDebugHold = false;
  day.hisMoodRemindRequested = true;
  day.hisMoodDue = Date.now() + Math.floor(Math.random() * 10 * 60 * 1000);
  const timer = calendarHisMoodTimers.get(key);
  if (timer) clearTimeout(timer);
  calendarHisMoodTimers.delete(key);
  calendarSave();
  calendarScheduleHisMood(key, day);
  if (typeof sendMoodReminderChat === 'function') sendMoodReminderChat(key);
  showToast('已经提醒他了，他会在这十分钟内记录');
  calendarUpdateHisMoodHint();
}

function calendarEnsureDay(key) {
  const k = key || calendarTodayKey();
  const future = calendarIsFutureKey(k);
  if (!calendarData[k]) {
    calendarData[k] = calendarMakeDay(k);
    calendarSave();
  } else {
    const day = calendarData[k];
    if (future) {
      // 未来的天气不可提前知道，顺手清掉旧版本提前写进去的天气。
      if (day.weather) { day.weather = null; calendarSave(); }
    } else if (!day.weather || !day.weather.label) {
      day.weather = calendarSimulateWeather(calendarParseKey(k));
      calendarSave();
    }
    if (!day.me) day.me = { mood: '', label: '', emoji: '', note: '' };
    if (!future && (!day.him || !(day.him.mood || day.him.label || day.him.emoji))) {
      // 每日首次进入就要有他的心情、天气和一句话，不能等 0~10 分钟。
      const his = calendarRandomMood();
      day.him = { mood: his.mood, label: his.label, emoji: his.emoji, note: calendarHisNote(his.mood), auto: true };
      delete day.hisMoodDue;
      calendarSave();
    } else if (future && day.him.auto) {
      // 修掉旧版本可能提前写进未来日期的“他的心情”。
      day.him = calendarEmptyHim();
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

function calendarMoodEditable(side) {
  if (side === 'him') return false;
  if (!calendarSelectedDate) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = calendarParseKey(calendarSelectedDate);
  day.setHours(0, 0, 0, 0);
  const diff = Math.floor((today - day) / 86400000);
  if (diff < 0) return false; // 未来的日期不能提前写心情
  return diff <= 6; // 今天和之前 6 天可改；更早的只读
}

function calendarQuickTag(me) {
  if (!me) return '';
  if (me.quickTag) return me.quickTag;
  return me.period ? 'period' : '';
}

function calendarPeriodDayNumber(key, draft) {
  if (!key) return 0;
  let d = calendarParseKey(key);
  let count = 0;
  for (let i = 0; i < 60; i++) {
    const rec = i === 0 && draft ? draft : calendarData[calDateKey(d)];
    if (!rec || !rec.me || !rec.me.period) break;
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

function calendarUpdateQuickTags() {
  const wrap = document.getElementById('calendarQuickTags');
  const label = document.getElementById('calendarPeriodLabel');
  if (!wrap || !calendarDraft || !calendarDraft.me) return;
  const active = calendarQuickTag(calendarDraft.me);
  const editable = calendarMoodEditable('me');
  wrap.querySelectorAll('[data-quick-tag]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.quickTag === active);
    btn.disabled = !editable;
  });
  if (label) {
    const n = calendarDraft.me.period ? calendarPeriodDayNumber(calendarSelectedDate, calendarDraft) : 0;
    label.textContent = n ? `经期 · 连续第 ${n} 天` : '';
    label.style.display = n ? 'block' : 'none';
  }
}

function calendarBindQuickTags() {
  const wrap = document.getElementById('calendarQuickTags');
  if (!wrap || wrap.dataset.bound) return;
  wrap.dataset.bound = '1';
  wrap.addEventListener('click', e => {
    const btn = e.target.closest('[data-quick-tag]');
    if (!btn || !calendarDraft || !calendarDraft.me || !calendarMoodEditable('me')) return;
    const tag = btn.dataset.quickTag;
    if (calendarQuickTag(calendarDraft.me) === tag) {
      calendarDraft.me.quickTag = '';
      if (tag === 'period') calendarDraft.me.period = false;
    } else {
      calendarDraft.me.quickTag = tag;
      calendarDraft.me.period = tag === 'period';
    }
    calendarUpdateQuickTags();
  });
}

function calendarMoodPicker(containerId, side) {
  const box = document.getElementById(containerId);
  if (!box || !calendarDraft) return;
  const current = (calendarDraft[side] && calendarDraft[side].mood) || '';
  const editable = calendarMoodEditable(side);
  if (!editable) {
    const info = current ? calendarMoodInfo(current) : { emoji: '💭', label: '未记录' };
    const oldMe = side === 'me' && calendarSelectedDate && !calendarIsFutureKey(calendarSelectedDate);
    box.innerHTML = `<div class="calendar-mood-readonly"><span>${info.emoji}</span><small>${calEscape(info.label)}</small>${oldMe ? '<em>只能修改最近 7 天的心情</em>' : ''}</div>`;
    const pager = calendarMoodPagerEl(box);
    if (pager) { pager.innerHTML = ''; pager.style.display = 'none'; }
    return;
  }
  box.innerHTML = '';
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
  if (!calendarDraft) return;
  const hisBox = document.getElementById('calendarHisEvents');
  const sharedBox = document.getElementById('calendarSharedEvents');
  const box = document.getElementById('calendarEvents');
  const hisList = (Array.isArray(calendarDraft.hisSchedule) ? calendarDraft.hisSchedule : [])
    .filter(ev => ev && !ev.shared && ev.owner !== 'both');
  const myList = (Array.isArray(calendarDraft.events) ? calendarDraft.events : [])
    .filter(ev => ev && !ev.shared && ev.owner !== 'both');
  const sharedList = calendarScheduleSharedItems(calendarDraft);

  const renderHisBox = (container, list, emptyText) => {
    if (!container) return;
    container.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'calendar-events-empty';
      empty.textContent = emptyText;
      container.appendChild(empty);
      return;
    }
    list.forEach(ev => {
      const row = document.createElement('div');
      row.className = 'calendar-event-row his-event' + (ev.rare ? ' rare' : '') + (ev.shared ? ' shared' : '');
      const icon = document.createElement('span');
      icon.className = 'calendar-his-event-icon';
      icon.textContent = ev.icon || '🗓';
      const time = document.createElement('span');
      time.className = 'calendar-event-time';
      time.textContent = ev.time ? calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate) : '';
      const text = document.createElement('span');
      text.className = 'calendar-event-text';
      text.textContent = ev.title || '';
      row.appendChild(icon); row.appendChild(time); row.appendChild(text);
      if (ev.shared) {
        const badge = document.createElement('span');
        badge.className = 'schedule-shared-tag';
        badge.textContent = '共同';
        row.appendChild(badge);
      }
      if (ev.shared && calendarDraft.date === calendarTodayKey()) {
        const mem = document.createElement('button');
        mem.type = 'button';
        mem.className = 'calendar-event-memory';
        mem.title = '收进回忆录';
        mem.textContent = memoryBookHas('schedule', memoryBookScheduleRef(calendarDraft.date, ev)) ? '★' : '☆';
        mem.onclick = e => {
          e.stopPropagation();
          if (memoryBookCollectSchedule(calendarDraft.date, ev)) calendarRenderEvents();
        };
        row.appendChild(mem);
      }
      if (ev.source === 'user' || ev.shared) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'calendar-event-del';
        del.textContent = '×';
        del.onclick = () => {
          calendarRemovePlanConfirmed(calendarDraft, ev.id, calendarRenderEvents);
        };
        row.appendChild(del);
      }
      container.appendChild(row);
    });
  };

  renderHisBox(hisBox, hisList, '这天他没什么特别安排');
  renderHisBox(sharedBox, sharedList, '这天没有共同安排');

  if (!box) return;
  box.innerHTML = '';
  if (!myList.length) {
    const empty = document.createElement('div');
    empty.className = 'calendar-events-empty';
    empty.textContent = '这一天还没有安排';
    box.appendChild(empty);
    return;
  }
  myList.forEach(ev => {
    const row = document.createElement('div');
    row.className = 'calendar-event-row' + (ev.done ? ' done' : '');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = !!ev.done;
    check.onchange = () => { ev.done = check.checked; calendarRenderEvents(); };
    const time = document.createElement('span');
    time.className = 'calendar-event-time';
    time.textContent = ev.time ? calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate) : '';
    const text = document.createElement('span');
    text.className = 'calendar-event-text';
    text.textContent = ev.text || '';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'calendar-event-del';
    del.textContent = '×';
    del.onclick = () => {
      calendarRemovePlanConfirmed(calendarDraft, ev.id, calendarRenderEvents);
    };
    row.appendChild(check); row.appendChild(time); row.appendChild(text);
    row.appendChild(del);
    box.appendChild(row);
  });
}

function setCalendarDayTab(tab) {
  const annivTab = document.getElementById('calendarAnnivTab');
  if (tab === 'anniv' && annivTab && annivTab.style.display === 'none') tab = 'me';
  const name = (tab === 'him' || tab === 'events' || tab === 'anniv') ? tab : 'me';
  document.querySelectorAll('[data-caltab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.caltab === name);
  });
  const show = { me: 'calendarSectionMe', him: 'calendarSectionHim', events: 'calendarSectionEvents', anniv: 'calendarSectionAnniv' };
  Object.keys(show).forEach(k => {
    const el = document.getElementById(show[k]);
    if (el) el.style.display = k === name ? 'block' : 'none';
  });
  // 切回心情页时，把左右翻页的位置同步到当前心情所在的那一页
  if (name === 'me') calendarMoodSyncPage('myMoodPicker');
  if (name === 'him') calendarMoodSyncPage('hisMoodPicker');
}

let calendarAnnivCardItemId = null;

function calendarRenderAnnivCardTab(key) {
  const tabBtn = document.getElementById('calendarAnnivTab');
  const panel = document.getElementById('calendarAnnivCardPanel');
  const editBtn = document.getElementById('calendarAnnivCardEdit');
  const previewBtn = document.getElementById('calendarAnnivCardPreview');
  const collectBtn = document.getElementById('calendarAnnivCardCollect');
  const item = calendarRecentAnniversary(key);
  calendarAnnivCardItemId = item ? item.id : null;
  if (tabBtn) tabBtn.style.display = item ? '' : 'none';
  if (editBtn) editBtn.style.display = item ? '' : 'none';
  if (previewBtn) previewBtn.style.display = item ? '' : 'none';
  if (collectBtn) collectBtn.style.display = (item && key === calendarTodayKey()) ? '' : 'none';
  if (!panel) return;
  if (!item) {
    panel.innerHTML = '<div class="calendar-anniv-empty">这一天没有纪念日卡片。</div>';
    return;
  }
  const cat = calendarAnniversaryCategory(item);
  const special = item.special === false ? false : calendarAnniversaryIsSpecial(item);
  const icon = item.cardIcon || ANNIVERSARY_ICONS[cat] || '✨';
  const front = String(item.popupFront || item.note || '').trim();
  const mine = String(item.popupMine || '').trim();
  const his = String(item.popupHis || '').trim();
  const safe = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  panel.innerHTML = `
    <div class="calendar-anniv-card ${special ? 'is-special' : 'is-ordinary'}">
      <div class="calendar-anniv-card-top">
        <span class="calendar-anniv-card-icon">${icon}</span>
        <div>
          <b>${safe(item.name || '纪念日')}</b>
          <span>${item.month}月${item.day}日 · ${special ? '特殊开场卡片' : '普通纪念日'}</span>
        </div>
      </div>
      <div class="calendar-anniv-card-front">${safe(front || '正面文案还没有写，可以在编辑里补上。')}</div>
      <div class="calendar-anniv-card-blessings">
        <div><b>我的祝愿</b><p>${safe(mine || '还没写下想说的话。')}</p></div>
        <div><b>他的祝愿</b><p>${safe(his || '还没写下想说的话。')}</p></div>
      </div>
      <div class="calendar-anniv-card-tip">${special ? '当天和之后两天都可以继续修改这张卡片。' : '普通纪念日不播放彩纸开场。'}</div>
    </div>`;
}

// ===== 回忆录 =====
function memoryBookEntries() {
  return Array.isArray(calendarData.__memories) ? calendarData.__memories : [];
}

function memoryBookId() {
  return 'mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

function memoryBookScheduleRef(dayKey, ev) {
  return String(dayKey || '') + '|' + (ev && ev.id ? ev.id : ((ev && ev.time || '') + '|' + (ev && ev.text || '')));
}

function memoryBookHas(kind, refId) {
  return memoryBookEntries().some(x => x && x.kind === kind && x.refId === refId);
}

function memoryBookSave(list) {
  calendarData.__memories = Array.isArray(list) ? list : [];
  calendarSave();
  memoryBookRender();
  requestAnimationFrame(calendarSyncInsightHeight);
}

function memoryTrashList() {
  return Array.isArray(calendarData.__memoryTrash) ? calendarData.__memoryTrash : [];
}

function memoryTrashPurge() {
  const cutoff = Date.now() - 30 * 86400000;
  const list = memoryTrashList().filter(item => item && item.deletedAt > cutoff && item.entry);
  if (list.length !== memoryTrashList().length) {
    calendarData.__memoryTrash = list;
    calendarSave();
  }
}

function memoryTrashAdd(entry) {
  if (!entry) return;
  const list = memoryTrashList().filter(item => item && item.entry && item.entry.id !== entry.id);
  list.unshift({ entry, deletedAt: Date.now() });
  calendarData.__memoryTrash = list;
  memoryTrashPurge();
}

function memoryTrashRestore(id) {
  const list = memoryTrashList();
  const item = list.find(x => x && x.entry && x.entry.id === id);
  if (!item) return false;
  calendarData.__memoryTrash = list.filter(x => x !== item);
  memoryBookSave([item.entry].concat(memoryBookEntries().filter(x => x.id !== item.entry.id)));
  showToast('已从回收站恢复');
  return true;
}

function memoryBookAdd(entry) {
  if (!entry) return false;
  const list = memoryBookEntries().slice();
  if (entry.kind !== 'note' && entry.refId) {
    const exists = list.some(x => x && x.kind === entry.kind && x.refId === entry.refId);
    if (exists) { showToast('已经在回忆录里了'); return false; }
  }
  list.unshift(Object.assign({ id: memoryBookId(), createdAt: Date.now(), kind: 'note', title: '未命名的一页', date: calendarTodayKey(), text: '' }, entry));
  memoryBookSave(list);
  showToast('已收进回忆录');
  return true;
}

function memoryAnniversaryPageDoc(entry) {
  const emoji = entry.emoji || '✨';
  const title = entry.title || '纪念日';
  const text = String(entry.text || '').trim();
  const cover = entry.cover || entry.image || '';
  const id = calEscape(entry.refId || '');
  const html = `<div class="mem-anniv-page"><article class="memory-notes-entry kind-anniversary">
    <div class="memory-notes-stamp"><span class="memory-notes-entry-icon">${calEscape(emoji)}</span></div>
    <div class="memory-notes-entry-title">${calEscape(title)}</div>
    ${text ? `<div class="memory-notes-entry-text">${calEscape(text)}</div>` : ''}
    ${cover ? `<div class="memory-notes-photo" style="background-image:url('${calEscape(cover)}')"></div>` : ''}
    <div class="memory-notes-entry-foot">
      <button type="button" data-anniv-mem-open="${id}">看贺卡</button>
      <button type="button" data-anniv-mem-edit="${id}">编辑贺卡</button>
      <button type="button" data-anniv-mem-del="${id}">移出</button>
    </div>
  </article></div>`;
  return {
    layout: 'text',
    paper: 'cream',
    paperStyle: 'plain',
    titleFont: 'default',
    bodyFont: 'default',
    fontVersion: 2,
    weather: '',
    rows: [{ cells: [{ type: 'text', html }] }],
    stickers: []
  };
}

function memoryUpgradeAnniversaryPages() {
  const entries = memoryBookEntries();
  let changed = false;
  const next = entries.map(entry => {
    if (!entry) return entry;
    if (entry.kind === 'anniversary' && !entry.page) {
      changed = true;
      return Object.assign({}, entry, {
        kind: 'page',
        anniversaryId: entry.refId || '',
        page: memoryAnniversaryPageDoc(entry)
      });
    }
    // 已有的回忆录页面一律不动。
    // 以前这里会因为页面里没有「看贺卡」按钮就把整页替换成自动摘要，
    // 会把用户自己加的封面、文字和排版一起覆盖掉。
    return entry;
  });
  if (changed) {
    calendarData.__memories = next;
    calendarSave();
  }
}

function memoryBookCollectAnniversary(item) {
  if (!item) return false;
  const today = calendarTodayKey();
  if (!calendarAnniversaryMatches(item, today)) {
    showToast('只有纪念日当天才能收进回忆录');
    return false;
  }
  const exists = memoryBookEntries().some(entry => entry && entry.refId === item.id &&
    (entry.kind === 'anniversary' || entry.anniversaryId === item.id));
  if (exists) {
    showToast('已经在回忆录里了');
    return false;
  }
  const cat = calendarAnniversaryCategory(item);
  const entry = {
    kind: 'page',
    anniversaryId: item.id,
    refId: item.id,
    title: item.name || '纪念日',
    date: today,
    emoji: item.cardIcon || ANNIVERSARY_ICONS[cat] || '✨',
    text: String(item.popupMine || item.note || item.popupFront || '').trim(),
    cover: item.cover || ''
  };
  entry.page = memoryAnniversaryPageDoc(entry);
  return memoryBookAdd(entry);
}

function memoryBookCollectSchedule(dayKey, ev) {
  if (!ev) return false;
  if (dayKey !== calendarTodayKey()) {
    showToast('只能收录今天发生的安排');
    return false;
  }
  return memoryBookAdd({
    kind: 'schedule',
    refId: memoryBookScheduleRef(dayKey, ev),
    title: ev.text || ev.title || '共同行程',
    date: dayKey,
    time: ev.time || '',
    endTime: ev.endTime || '',
    endDate: ev.endDate || '',
    emoji: ev.icon || '♥',
    text: ''
  });
}

function memoryBookDateLabel(date) {
  const m = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[2])}月${Number(m[3])}日` : (date || '');
}

let memoryViewMonth = '';
let memoryEditingNoteId = null;
let memoryDiaryPhotoDraft = '';

function memoryMonthList() {
  const set = new Set();
  memoryBookEntries().forEach(item => {
    if (item && /^\d{4}-\d{2}-\d{2}$/.test(item.date || '')) set.add(item.date.slice(0, 7));
  });
  set.add(calendarTodayKey().slice(0, 7));
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

function memoryBookUpdatePhotoPreview() {
  const box = document.getElementById('memoryDiaryPhotoPreview');
  if (!box) return;
  if (memoryDiaryPhotoDraft) {
    box.style.backgroundImage = `url("${memoryDiaryPhotoDraft}")`;
    box.classList.add('has-photo');
  } else {
    box.style.backgroundImage = '';
    box.classList.remove('has-photo');
  }
}

function memoryBookReadPhoto(file) {
  if (!file || typeof openPhotoEditor !== 'function') return;
  openPhotoEditor(file, (dataUrl) => {
    memoryDiaryPhotoDraft = dataUrl;
    memoryBookUpdatePhotoPreview();
  }, 4 / 3);
}

function memoryBookOpenNoteForm(entry) {
  const form = document.getElementById('memoryDiaryForm');
  if (!form) return;
  memoryEditingNoteId = entry ? entry.id : null;
  const date = entry ? (entry.date || calendarTodayKey()) : calendarTodayKey();
  const title = document.getElementById('memoryDiaryTitle');
  const text = document.getElementById('memoryDiaryText');
  const dateEl = document.getElementById('memoryDiaryDate');
  const dateLabel = document.getElementById('memoryDiaryDateLabel');
  if (title) title.value = entry ? (entry.title || '') : '';
  if (text) text.value = entry ? (entry.text || '') : '';
  memoryDiaryPhotoDraft = entry ? (entry.image || '') : '';
  memoryBookUpdatePhotoPreview();
  if (dateEl) dateEl.value = date;
  if (dateLabel) dateLabel.textContent = memoryBookDateLabel(date);
  if (!entry) {
    memoryViewMonth = calendarTodayKey().slice(0, 7);
    memoryBookRender();
  }
  form.style.display = 'block';
  if (text) text.focus();
}

let memoryBookSheetIndex = -1;
let memoryBookReturnPage = 'pageCalendar';

function memoryBookSheets() {
  memoryUpgradeAnniversaryPages();
  const all = memoryBookEntries().slice().sort((a, b) =>
    String(a.date || '').localeCompare(String(b.date || '')) || (a.createdAt || 0) - (b.createdAt || 0));
  const sheets = [];
  const legacy = new Map();
  all.forEach(item => {
    if (!item) return;
    if (item.kind === 'page' && item.page) {
      sheets.push({ type: 'page', date: item.date || calendarTodayKey(), createdAt: item.createdAt || 0, entry: item });
    } else {
      const date = item.date || calendarTodayKey();
      if (!legacy.has(date)) legacy.set(date, []);
      legacy.get(date).push(item);
    }
  });
  legacy.forEach((entries, date) => {
    sheets.push({ type: 'legacy', date, createdAt: entries[0] && entries[0].createdAt || 0, entries });
  });
  sheets.sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.createdAt || 0) - (b.createdAt || 0));
  if (!sheets.length) sheets.push({ type: 'empty', date: calendarTodayKey(), createdAt: 0 });
  return sheets;
}

function memoryLegacyEntryHtml(item) {
  const kind = item.kind && ['anniversary', 'schedule', 'note'].includes(item.kind) ? item.kind : 'note';
  const extras = [];
  if (item.time) extras.push(item.time + (item.endTime ? '–' + item.endTime : ''));
  if (item.endDate) extras.push('跨天');
  return `<article class="memory-notes-entry kind-${kind}" data-mem-id="${calEscape(item.id)}">
    <div class="memory-notes-stamp">
      ${extras.length ? `<span>${calEscape(extras.join(' · '))}</span>` : ''}
      <span class="memory-notes-entry-icon">${item.emoji || '✎'}</span>
    </div>
    <div class="memory-notes-entry-title">${calEscape(item.title || '一页回忆')}</div>
    ${item.text ? `<div class="memory-notes-entry-text">${calEscape(item.text)}</div>` : ''}
    ${(item.image || item.cover) ? `<div class="memory-notes-photo"${kind === 'anniversary' ? ` data-mem-open="${calEscape(item.id)}"` : ''} style="background-image:url('${calEscape(item.image || item.cover)}')"></div>` : ''}
    <div class="memory-notes-entry-foot">
      ${kind === 'anniversary' ? `<button type="button" data-mem-open="${calEscape(item.id)}">看贺卡</button><button type="button" data-mem-edit-anniv="${calEscape(item.id)}">编辑贺卡</button>` : ''}
      ${kind === 'schedule' ? `<button type="button" data-mem-day="${calEscape(item.date)}">看那一天</button>` : ''}
      ${kind === 'note' ? `<button type="button" data-mem-edit="${calEscape(item.id)}">改一改</button>` : ''}
      <button type="button" data-mem-del="${calEscape(item.id)}">移出</button>
    </div>
  </article>`;
}

function memoryBookRender() {
  const listEl = document.getElementById('memoryPageEntries');
  if (!listEl) return;
  const sheets = memoryBookSheets();
  if (memoryBookSheetIndex < 0 || memoryBookSheetIndex >= sheets.length) memoryBookSheetIndex = sheets.length - 1;
  const index = Math.max(0, Math.min(sheets.length - 1, memoryBookSheetIndex));
  const sheet = sheets[index];
  if (typeof memoryBookApplyPaperStyle === 'function') memoryBookApplyPaperStyle(sheet);
  const date = sheet.date || calendarTodayKey();
  const d = calendarParseKey(date);
  const yearEl = document.getElementById('memoryPageYear');
  const monthNumEl = document.getElementById('memoryMonthNum');
  const noEl = document.getElementById('memoryPageNo');
  const countEl = document.getElementById('memoryPageFootCount');
  if (yearEl) yearEl.textContent = `${d.getFullYear()} · 我们的回忆录`;
  if (monthNumEl) monthNumEl.textContent = String(d.getMonth() + 1).padStart(2, '0');
  if (noEl) noEl.textContent = `第 ${index + 1} / ${sheets.length} 页`;
  if (countEl) countEl.textContent = sheet.type === 'page' ? '手账页' : (sheet.type === 'legacy' ? `${sheet.entries.length} 条记录` : '空白的一页');

  if (sheet.type === 'page' && typeof memoryPageViewerHtml === 'function') {
    listEl.innerHTML = memoryPageViewerHtml(sheet.entry);
  } else if (sheet.type === 'legacy') {
    const legacyDateText = typeof memoryPageDateDisplay === 'function'
      ? memoryPageDateDisplay(date, {})
      : memoryBookDateLabel(date);
    listEl.innerHTML = `<div class="memory-sheet-page layout-text paper-cream">
      <div class="memory-sheet-date"><span class="memory-sheet-date-text">${legacyDateText}</span></div>
      <div class="memory-sheet-legacy">${sheet.entries.map(memoryLegacyEntryHtml).join('')}</div>
    </div>`;
  } else {
    listEl.innerHTML = '<div class="memory-notes-empty">这一页还空着。<br>点下面的「新的一页」，把今天放进去。</div>';
  }

  const bottomAddBtn = document.getElementById('memoryPageAddInline');
  if (bottomAddBtn) bottomAddBtn.textContent = memoryInlineEditingId ? '＋ 新增格子' : '＋ 新的一页';
  if (typeof memoryPageBindEntries === 'function') memoryPageBindEntries(listEl);
  listEl.querySelectorAll('[data-mem-open]').forEach(btn => {
    btn.onclick = () => {
      const entry = memoryBookEntries().find(x => x.id === btn.dataset.memOpen);
      const item = entry && calendarAnniversaries().find(x => x.id === entry.refId);
      if (!item) return;
      showAnniversaryPopup(item, true);
    };
  });
  listEl.querySelectorAll('[data-mem-edit-anniv]').forEach(btn => {
    btn.onclick = () => {
      const entry = memoryBookEntries().find(x => x.id === btn.dataset.memEditAnniv);
      const item = entry && calendarAnniversaries().find(x => x.id === entry.refId);
      if (item) calendarOpenAnnivCardEditor(item.id, 'memory');
    };
  });
  listEl.querySelectorAll('[data-anniv-mem-open]').forEach(btn => {
    btn.onclick = () => {
      const item = calendarAnniversaries().find(x => x.id === btn.dataset.annivMemOpen);
      if (item) showAnniversaryPopup(item, true);
    };
  });
  listEl.querySelectorAll('[data-anniv-mem-edit]').forEach(btn => {
    btn.onclick = () => {
      const item = calendarAnniversaries().find(x => x.id === btn.dataset.annivMemEdit);
      if (item) calendarOpenAnnivCardEditor(item.id, 'memory');
    };
  });
  listEl.querySelectorAll('[data-anniv-mem-del]').forEach(btn => {
    btn.onclick = () => {
      const annivId = btn.dataset.annivMemDel;
      const entry = memoryBookEntries().find(x => x && (x.anniversaryId === annivId || x.refId === annivId));
      if (!entry) return;
      const remove = () => {
        memoryTrashAdd(entry);
        memoryBookSave(memoryBookEntries().filter(x => x.id !== entry.id));
        showToast('已移入回收站，保留 30 天');
      };
      showConfirm('移出这一页', '该页已经编辑过，确定要移出吗？', remove);
    };
  });
  listEl.querySelectorAll('[data-mem-day]').forEach(btn => {
    btn.onclick = () => {
      switchPage('pageCalendar');
      openCalendarPage();
      calendarOpenDay(btn.dataset.memDay);
    };
  });
  listEl.querySelectorAll('[data-mem-edit]').forEach(btn => {
    btn.onclick = () => {
      const entry = memoryBookEntries().find(x => x.id === btn.dataset.memEdit);
      if (entry) memoryBookOpenNoteForm(entry);
    };
  });
  listEl.querySelectorAll('[data-mem-del]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.memDel;
      const entry = memoryBookEntries().find(x => x.id === id);
      const blankPage = entry && entry.kind === 'page' && !memoryPageHasContent(entry.page);
      const remove = () => {
        if (entry && entry.kind === 'page' && !blankPage) {
          memoryTrashAdd(entry);
          showToast('已移入回收站，保留 30 天');
        } else {
          showToast('已移出回忆录');
        }
        memoryBookSave(memoryBookEntries().filter(x => x.id !== id));
      };
      if (blankPage) {
        remove();
        return;
      }
      showConfirm('移出这一页', entry && entry.kind === 'page'
        ? '该页已经编辑过，确定要移出吗？'
        : '确定把这一条移出回忆录吗？', remove);
    };
  });
}

function memoryPageHasContent(page) {
  if (!page) return false;
  if (Array.isArray(page.stickers) && page.stickers.length) return true;
  return (Array.isArray(page.rows) ? page.rows : []).some(row =>
    (Array.isArray(row.cells) ? row.cells : []).some(cell => {
      if (!cell) return false;
      if (cell.type === 'photo') return !!(cell.photos && cell.photos.length);
      if (cell.type === 'text') return String(cell.html || '').replace(/<[^>]*>/g, '').trim().length > 0;
      return false;
    })
  );
}

const MEMORY_LAST_SHEET_KEY = 'echo_memory_last_sheet';

function memorySheetStorageKey(sheet) {
  if (!sheet) return '';
  if (sheet.type === 'page' && sheet.entry) return 'page:' + sheet.entry.id;
  if (sheet.type === 'legacy') return 'legacy:' + (sheet.date || '');
  return 'empty:' + (sheet.date || '');
}

function memorySaveLastSheet() {
  const sheet = memoryBookSheets()[memoryBookSheetIndex];
  if (!sheet) return;
  try { localStorage.setItem(MEMORY_LAST_SHEET_KEY, memorySheetStorageKey(sheet)); } catch (e) {}
}

function memoryRestoreLastSheet(sheets) {
  let saved = '';
  try { saved = localStorage.getItem(MEMORY_LAST_SHEET_KEY) || ''; } catch (e) {}
  if (!saved) return -1;
  return (sheets || []).findIndex(sheet => memorySheetStorageKey(sheet) === saved);
}

function memoryBookLatest() {
  if (document.querySelector('.memory-sheet-page.is-editing')) {
    showToast('先点「完成」，再翻页');
    return;
  }
  if (typeof memoryInlineCommit === 'function') memoryInlineCommit();
  const sheets = memoryBookSheets();
  if (!sheets.length) return;
  const current = memoryBookSheetIndex < 0 ? 0 : memoryBookSheetIndex;
  const next = sheets.length - 1;
  if (next === current) {
    memoryBookRender();
    return;
  }
  memoryBookAnimateTo(next, next > current ? 1 : -1);
}

window.addEventListener('beforeunload', () => {
  if (memoryBookSheetIndex >= 0) memorySaveLastSheet();
});

function memoryBookOpenDateMenu() {
  const menu = document.getElementById('memoryDateMenu');
  if (!menu) return;
  if (typeof memoryInlineCommit === 'function') memoryInlineCommit();
  const sheets = memoryBookSheets();
  const trash = memoryTrashList();
  menu.innerHTML = sheets.map((sheet, index) => {
    const kind = sheet.type === 'page' ? '手账页' : (sheet.type === 'legacy' ? `${sheet.entries.length} 条记录` : '空白页');
    return `<button type="button" data-mem-date-index="${index}" class="${index === memoryBookSheetIndex ? 'current' : ''}">
      <span>${memoryBookDateLabel(sheet.date)}</span><small>${kind}</small>
    </button>`;
  }).join('') + (trash.length ? `<div class="memory-trash-head">回收站 · 30 天内</div>` + trash.map(item => `
    <button type="button" class="memory-trash-item" data-mem-restore="${calEscape(item.entry.id)}">
      <span>${calEscape(item.entry.title || '手账页')}</span><small>${memoryBookDateLabel(item.entry.date)} · 恢复</small>
    </button>`).join('') : '');
  menu.classList.toggle('show');
  menu.querySelectorAll('[data-mem-date-index]').forEach(btn => {
    btn.onclick = () => {
      memoryBookSheetIndex = Number(btn.dataset.memDateIndex) || 0;
      menu.classList.remove('show');
      memorySaveLastSheet();
      memoryBookRender();
    };
  });
  menu.querySelectorAll('[data-mem-restore]').forEach(btn => {
    btn.onclick = () => {
      menu.classList.remove('show');
      memoryTrashRestore(btn.dataset.memRestore);
    };
  });
}

function memoryTrashModal() {
  let modal = document.getElementById('memoryTrashModal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'memoryTrashModal';
  modal.className = 'modal';
  modal.innerHTML = `<div class="modal-card memory-trash-card">
    <div class="memory-trash-card-head">
      <div><small>MEMORY TRASH</small><h3>回收站</h3></div>
      <button type="button" class="memory-trash-close" aria-label="关闭">×</button>
    </div>
    <div class="memory-trash-card-body">
      <div class="memory-trash-list" id="memoryTrashList"></div>
      <div class="memory-trash-preview" id="memoryTrashPreview"></div>
    </div>
  </div>`;
  document.body.appendChild(modal);
  modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
  modal.querySelector('.memory-trash-close').onclick = () => modal.classList.remove('show');
  return modal;
}

function memoryTrashPreviewHtml(entry) {
  if (!entry) return '<div class="memory-trash-empty">选择左边的条目查看预览</div>';
  if (entry.page && typeof memoryPageViewerHtml === 'function') {
    const holder = document.createElement('div');
    holder.innerHTML = memoryPageViewerHtml(entry);
    holder.querySelectorAll('button, [data-mem-page-edit], [data-mem-del]').forEach(el => el.remove());
    return holder.innerHTML;
  }
  const text = String(entry.text || '').trim();
  const image = String(entry.image || entry.cover || '');
  return `<div class="memory-trash-simple">
    <h4>${calEscape(entry.title || '一页回忆')}</h4>
    <small>${calEscape(memoryBookDateLabel(entry.date))}</small>
    ${text ? `<p>${calEscape(text)}</p>` : ''}
    ${image ? `<img src="${calEscape(image)}" alt="">` : ''}
  </div>`;
}

function memoryBookOpenTrash() {
  if (typeof memoryInlineCommit === 'function') memoryInlineCommit();
  memoryTrashPurge();
  const modal = memoryTrashModal();
  const list = document.getElementById('memoryTrashList');
  const preview = document.getElementById('memoryTrashPreview');
  const trash = memoryTrashList();
  if (!list || !preview) return;
  list.innerHTML = trash.length ? trash.map(item => `
    <button type="button" class="memory-trash-row" data-trash-id="${calEscape(item.entry.id)}">
      <b>${calEscape(item.entry.title || '手账页')}</b>
      <small>${calEscape(memoryBookDateLabel(item.entry.date))} · ${calEscape(memoryBookDateLabel(calDateKey(new Date(item.deletedAt))))} 删除</small>
      <span data-trash-restore="${calEscape(item.entry.id)}">恢复</span>
    </button>`).join('') : '<div class="memory-trash-empty">回收站是空的。</div>';
  const show = id => {
    const item = trash.find(x => x && x.entry && x.entry.id === id);
    if (item) preview.innerHTML = memoryTrashPreviewHtml(item.entry);
  };
  list.querySelectorAll('[data-trash-id]').forEach(row => {
    row.onclick = e => {
      const restore = e.target.closest('[data-trash-restore]');
      if (restore) {
        e.stopPropagation();
        memoryTrashRestore(restore.dataset.trashRestore);
        memoryBookOpenTrash();
        return;
      }
      list.querySelectorAll('.memory-trash-row').forEach(x => x.classList.toggle('active', x === row));
      show(row.dataset.trashId);
    };
  });
  const first = list.querySelector('[data-trash-id]');
  if (first) { first.classList.add('active'); show(first.dataset.trashId); }
  else preview.innerHTML = '<div class="memory-trash-empty">回收站是空的。</div>';
  modal.classList.add('show');
}

function memoryBookAnimateTo(next, direction) {
  const sheets = memoryBookSheets();
  if (!sheets.length) return;
  next = Math.max(0, Math.min(sheets.length - 1, next));
  memoryBookSheetIndex = next;
  memorySaveLastSheet();
  const diary = document.getElementById('memoryDiary');
  const listEl = document.getElementById('memoryPageEntries');
  direction = direction > 0 ? 1 : -1;
  let snapshot = null;
  if (diary && listEl && listEl.innerHTML.trim()) {
    const bookRect = diary.getBoundingClientRect();
    const listRect = listEl.getBoundingClientRect();
    snapshot = document.createElement('div');
    snapshot.className = 'memory-page-snapshot';
    snapshot.style.left = (listRect.left - bookRect.left) + 'px';
    snapshot.style.top = (listRect.top - bookRect.top) + 'px';
    snapshot.style.width = listRect.width + 'px';
    snapshot.style.height = listRect.height + 'px';
    const oldStyle = getComputedStyle(diary);
    snapshot.style.setProperty('--paper-pattern', oldStyle.getPropertyValue('--paper-pattern'));
    snapshot.style.setProperty('--paper-base', oldStyle.getPropertyValue('--paper-base'));
    snapshot.innerHTML = listEl.innerHTML;
    diary.appendChild(snapshot);
    snapshot.scrollTop = listEl.scrollTop;
  }
  memoryBookRender();
  if (snapshot) {
    requestAnimationFrame(() => {
      snapshot.classList.add(direction > 0 ? 'slide-out-left' : 'slide-out-right');
      if (listEl) listEl.classList.add(direction > 0 ? 'page-in-right' : 'page-in-left');
    });
    setTimeout(() => {
      snapshot.remove();
      if (listEl) listEl.classList.remove('page-in-right', 'page-in-left');
    }, 430);
  }
}

function memoryBookGo(delta) {
  // 正在编辑这一页时锁住翻页，避免手机上滑一下就误翻到下一页。
  if (document.querySelector('.memory-sheet-page.is-editing')) {
    showToast('先点「完成」，再翻页');
    return;
  }
  if (typeof memoryInlineCommit === 'function') memoryInlineCommit();
  const sheets = memoryBookSheets();
  if (!sheets.length) return;
  let index = memoryBookSheetIndex < 0 ? sheets.length - 1 : memoryBookSheetIndex;
  const next = Math.max(0, Math.min(sheets.length - 1, index + delta));
  if (next === index) return;
  memoryBookAnimateTo(next, delta > 0 ? 1 : -1);
}

function memoryBookEntryRichness(entry) {
  if (!entry) return 0;
  let score = String(entry.text || '').length + (entry.cover ? 500 : 0) + (entry.image ? 500 : 0);
  const rows = entry.page && Array.isArray(entry.page.rows) ? entry.page.rows : [];
  rows.forEach(row => {
    (Array.isArray(row && row.cells) ? row.cells : []).forEach(cell => {
      if (!cell || cell.hidden) return;
      if (cell.type === 'text') {
        score += String(cell.html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length;
      }
      if (cell.type === 'photo') score += (Array.isArray(cell.photos) ? cell.photos.length : 0) * 700;
    });
  });
  return score;
}

function openMemoryBook(returnPage, focusEntryId) {
  memoryBookReturnPage = (returnPage === 'pageManager' || returnPage === 'pageChat') ? returnPage : 'pageCalendar';
  if (focusEntryId && typeof memoryInlineReset === 'function') memoryInlineReset();
  memoryEditingNoteId = null;
  memoryTrashPurge();
  let targetFocusId = focusEntryId;
  if (focusEntryId) {
    const target = memoryBookEntries().find(entry => entry && entry.id === focusEntryId);
    const key = target && (target.anniversaryId || target.refId);
    if (key) {
      const same = memoryBookEntries().filter(entry => entry &&
        (entry.anniversaryId === key || entry.refId === key));
      if (same.length > 1) {
        same.sort((a, b) => memoryBookEntryRichness(b) - memoryBookEntryRichness(a));
        targetFocusId = same[0].id;
      }
    }
  }
  const sheets = memoryBookSheets();
  const focusIndex = targetFocusId ? sheets.findIndex(sheet => sheet && (
    (sheet.entry && sheet.entry.id === targetFocusId) ||
    (Array.isArray(sheet.entries) && sheet.entries.some(entry => entry && entry.id === targetFocusId))
  )) : -1;
  // 从盲盒定位到某一页时，不要顺带恢复上次未保存的草稿：
  // 旧草稿可能早于后来加的封面/文字，离开时会被自动保存，反而把当前页面覆盖回去。
  let draft = focusEntryId ? null : (typeof memoryLoadDraft === 'function' ? memoryLoadDraft() : null);
  let draftIndex = -1;
  if (draft) {
    draftIndex = sheets.findIndex(sheet => sheet && sheet.type === 'page' &&
      sheet.entry && sheet.entry.id === draft.entryId);
    if (draftIndex < 0) {
      if (typeof memoryDraftClear === 'function') memoryDraftClear();
      draft = null;
    }
  }
  const restored = memoryRestoreLastSheet(sheets);
  memoryBookSheetIndex = focusIndex >= 0 ? focusIndex : (draft ? draftIndex : (restored >= 0 ? restored : sheets.length - 1));
  const form = document.getElementById('memoryDiaryForm');
  if (form) form.style.display = 'none';
  memoryBookRender();
  if (draft && typeof memoryInlineStart === 'function') {
    memoryInlineStart(draft.entryId, draft.page);
  } else if (typeof memoryPrepareIntro === 'function') {
    memoryPrepareIntro();
  }
  switchPage('pageMemory');
  if (targetFocusId) {
    setTimeout(() => {
      const entryEl = document.querySelector(`[data-mem-id="${targetFocusId}"]`);
      if (!entryEl) return;
      entryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      entryEl.classList.add('memory-focus');
      setTimeout(() => entryEl.classList.remove('memory-focus'), 1600);
    }, 180);
  }
  const diary = document.getElementById('memoryDiary');
  if (diary) {
    diary.classList.remove('book-opening');
    void diary.offsetWidth;
    diary.classList.add('book-opening');
    setTimeout(() => diary.classList.remove('book-opening'), 800);
  }
  if (draft) {
    showToast('已恢复上次未保存的编辑');
  } else {
    setTimeout(() => {
      if (typeof memoryPlayIntro === 'function') memoryPlayIntro();
    }, 380);
  }
}

function memoryBookClose() {
  if (typeof memoryInlineCommit === 'function') memoryInlineCommit();
  memorySaveLastSheet();
  memoryEditingNoteId = null;
  switchPage(memoryBookReturnPage || 'pageCalendar');
}

function memoryBookToday() {
  memoryBookSheetIndex = memoryBookSheets().length - 1;
  memoryBookRender();
}

function memoryBookShowLast() {
  memoryBookSheetIndex = memoryBookSheets().length - 1;
  memorySaveLastSheet();
  memoryBookRender();
}

function calendarOpenDay(key) {
  const k = key || calendarTodayKey();
  calendarSelectedDate = k;
  if (typeof ensureHisSchedule === 'function') ensureHisSchedule(k);
  calendarDraft = JSON.parse(JSON.stringify(calendarEnsureDay(k)));
  calendarDraftOriginalShared = new Map(
    (Array.isArray(calendarDraft.hisSchedule) ? calendarDraft.hisSchedule : [])
      .filter(ev => ev && ev.shared && ev.id)
      .map(ev => [ev.id, Object.assign({}, ev)])
  );
  const date = calendarParseKey(k);
  const title = document.getElementById('calendarDayTitle');
  if (title) title.textContent = `${date.getMonth() + 1}月${date.getDate()}日 · 周${calendarWeekday(k)}`;
  const sub = document.getElementById('calendarDaySub');
  if (sub) {
    sub.innerHTML = '';
    if (calendarDraft.weather) {
      const chip = document.createElement('span');
      chip.className = 'calendar-weather-chip';
      chip.textContent = `${calendarDraft.weather.emoji || ''} ${calendarDraft.weather.label || ''}`.trim();
      sub.appendChild(chip);
    }
    const tag = document.createElement('span');
    tag.className = 'calendar-day-tag';
    tag.textContent = k === calendarTodayKey() ? '今天' : (calendarIsFutureKey(k) ? '日程' : '心情记录');
    sub.appendChild(tag);
  }
  const myNote = document.getElementById('calendarMyNote');
  const hisNote = document.getElementById('calendarHisNote');
  if (myNote) {
    myNote.value = (calendarDraft.me && calendarDraft.me.note) || '';
    myNote.readOnly = !calendarMoodEditable('me');
    myNote.classList.toggle('readonly', myNote.readOnly);
  }
  if (hisNote) {
    hisNote.value = (calendarDraft.him && calendarDraft.him.note) || '';
    hisNote.readOnly = true;
    hisNote.classList.add('readonly');
  }
  calendarBindQuickTags();
  calendarUpdateQuickTags();
  calendarMoodPicker('myMoodPicker', 'me');
  calendarMoodPicker('hisMoodPicker', 'him');
  calendarUpdateHisMoodHint();
  calendarRenderEvents();
  calendarRenderAnnivCardTab(k);
  setCalendarDayTab('me');
  const modal = document.getElementById('calendarDayModal');
  if (modal) modal.classList.add('show');
}

function calendarCloseDay() {
  const modal = document.getElementById('calendarDayModal');
  if (modal) modal.classList.remove('show');
  calendarDraft = null;
  calendarDraftOriginalShared = null;
}

function calendarAddEvent() {
  if (!calendarDraft) return;
  const ownerEl = document.getElementById('calendarEventOwner');
  const timeEl = document.getElementById('calendarEventTime');
  const endEl = document.getElementById('calendarEventEndTime');
  const textEl = document.getElementById('calendarEventText');
  const text = textEl ? textEl.value.trim() : '';
  if (!text) return showToast('先写一下要做什么');
  const owner = ownerEl ? ownerEl.value : 'me';
  const start = timeEl ? timeEl.value : '';
  const end = endEl ? endEl.value : '';
  if (start && end && end <= start) return showToast('预计结束要晚于开始时间');
  calendarAddPlan(calendarDraft, owner, start, text, end);
  if (textEl) textEl.value = '';
  if (endEl) endEl.value = '';
  if (ownerEl) ownerEl.value = 'me';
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
  if (time) time.textContent = calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate);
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
  if (typeof window.petSyncReminder === 'function') {
    window.petSyncReminder({
      tone: 'remind',
      icon: '⏰',
      title: ev.text || '日程提醒',
      sub: (diff <= 0 ? '就是现在' : '还有 ' + diff + ' 分钟') + ' · ' + calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate)
    }, '[日程提醒] ' + (ev.text || ''));
  }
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

function calendarSharedEndMs(dayKey, ev) {
  if (!ev || !ev.time) return 0;
  const endKey = ev.endDate || dayKey;
  const d = calendarParseKey(endKey);
  if (!ev.endTime && ev.endDate) {
    d.setHours(23, 59, 0, 0);
    return d.getTime();
  }
  const m = String(ev.time).match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return 0;
  const startMinutes = Number(m[1]) * 60 + Number(m[2]);
  let minutes = startMinutes + 90;
  if (ev.endTime) {
    const em = String(ev.endTime).match(/^(\d{1,2}):(\d{2})$/);
    if (em) {
      minutes = Number(em[1]) * 60 + Number(em[2]);
      if (minutes <= startMinutes) minutes += 24 * 60;
    }
  }
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d.getTime();
}

function calendarCheckSharedCompletion() {
  const now = Date.now();
  const today = calendarTodayKey();
  let completed = 0;
  Object.keys(calendarData).forEach(key => {
    if (key > today) return;
    const day = calendarData[key];
    if (!day || !Array.isArray(day.hisSchedule)) return;
    day.hisSchedule.forEach(ev => {
      if (!ev || !ev.shared || ev.moodBoosted || !ev.time) return;
      const endAt = calendarSharedEndMs(key, ev);
      if (!endAt || endAt > now) return;
      ev.moodBoosted = true;
      completed++;
      if (Array.isArray(day.events)) {
        const mine = day.events.find(x => x && x.id === ev.id);
        if (mine) mine.moodBoosted = true;
      }
    });
  });
  if (completed) {
    calendarSave();
    if (typeof boostPositiveMoods === 'function') boostPositiveMoods(1.18, 15 * 60000);
  }
  return completed;
}

function calendarCheckReminders() {
  if (document.hidden) return;
  calendarCheckSharedCompletion();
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
  const currentSharedIds = new Set(
    (Array.isArray(calendarDraft.hisSchedule) ? calendarDraft.hisSchedule : [])
      .filter(ev => ev && ev.shared && ev.id)
      .map(ev => ev.id)
  );
  const removedShared = [];
  if (calendarDraftOriginalShared) {
    calendarDraftOriginalShared.forEach((ev, id) => {
      if (!currentSharedIds.has(id)) removedShared.push(ev);
    });
  }
  calendarData[calendarSelectedDate] = calendarDraft;
  calendarSave();
  if (typeof refreshMoodQuoteCards === 'function') refreshMoodQuoteCards(calendarSelectedDate);
  calendarCloseDay();
  renderCalendarGrid();
  showToast('这一天已保存');
  calendarCheckReminders();
  removedShared.forEach(ev => {
    if (typeof sharedScheduleReactToCancel === 'function') sharedScheduleReactToCancel(ev);
  });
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
    const hisPlans = typeof ensureHisSchedule === 'function' ? ensureHisSchedule(calendarTodayKey()) : [];
    const myCount = Array.isArray(day.events) ? day.events.length : 0;
    const ev = `他 ${hisPlans.length} 项 · 我 ${myCount} 项`;
    meta.textContent = `${w} · ${me} · ${his} · ${ev}`;
  }
}

function calendarMoodAxisEmoji(tier) {
  return MOOD_AXIS_EMOJI[tier] || (calendarMoodInfo(tier).emoji || '💭');
}

function calendarMoodToneColor(tier) {
  const pool = (typeof MOOD_POOLS !== 'undefined') ? MOOD_POOLS[tier] : null;
  return (pool && MOOD_TONE_COLORS[pool.tone]) || '#b8a0a8';
}

function calendarMoodScore(tier) {
  return typeof MOOD_VALENCE[tier] === 'number' ? MOOD_VALENCE[tier] : 50;
}

function calendarDateKey(d) {
  return `${d.getFullYear()}-${calPad(d.getMonth() + 1)}-${calPad(d.getDate())}`;
}

function calendarMoodDayRecord(key) {
  const day = calendarData[key] || {};
  const meTier = day.me && day.me.mood && MOOD_POOLS[day.me.mood] ? day.me.mood : '';
  const tracked = (typeof moodDailyGet === 'function') ? moodDailyGet(key) : null;
  let himTier = '', himScore = null, himAvg = null, himCount = 0, himSource = '';
  if (tracked && Object.keys(tracked).length) {
    let total = 0, sum = 0, best = '', bestN = 0;
    Object.keys(tracked).forEach(t => {
      const n = Number(tracked[t]) || 0;
      if (!n || !MOOD_POOLS[t]) return;
      total += n;
      sum += calendarMoodScore(t) * n;
      if (n > bestN) { bestN = n; best = t; }
    });
    if (total > 0) {
      himTier = best;
      himScore = calendarMoodScore(best);
      himAvg = sum / total;
      himCount = total;
      himSource = 'pool';
    }
  }
  if (!himTier && day.him && day.him.mood && MOOD_POOLS[day.him.mood]) {
    himTier = day.him.mood;
    himScore = calendarMoodScore(himTier);
    himAvg = himScore;
    himCount = 1;
    himSource = 'calendar';
  }
  const meInfo = meTier ? calendarMoodInfo(meTier) : null;
  const himInfo = himTier ? calendarMoodInfo(himTier) : null;
  return {
    me: { tier: meTier, score: meTier ? calendarMoodScore(meTier) : null, label: meInfo ? meInfo.label : '', emoji: meInfo ? meInfo.emoji : '' },
    him: { tier: himTier, score: himScore, avgScore: himAvg, label: himInfo ? himInfo.label : '', emoji: himInfo ? himInfo.emoji : '', count: himCount, source: himSource },
    tracked
  };
}

function calendarMoodRangeDates(range) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dates = [];
  if (range === 'month') {
    const y = calendarView.getFullYear();
    const m = calendarView.getMonth();
    const isCurrent = y === today.getFullYear() && m === today.getMonth();
    const endDay = isCurrent ? today.getDate() : new Date(y, m + 1, 0).getDate();
    for (let d = 1; d <= endDay; d++) {
      dates.push(`${y}-${calPad(m + 1)}-${calPad(d)}`);
    }
    return dates;
  }
  const count = range === 30 ? 30 : 7;
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(calendarDateKey(d));
  }
  return dates;
}

function calendarMoodTopFromDates(dates, side) {
  const counts = {};
  dates.forEach(key => {
    const rec = calendarMoodDayRecord(key);
    if (side === 'him' && rec.tracked) {
      Object.keys(rec.tracked).forEach(t => {
        const n = Number(rec.tracked[t]) || 0;
        if (n && MOOD_POOLS[t]) counts[t] = (counts[t] || 0) + n;
      });
      return;
    }
    const tier = rec[side] && rec[side].tier;
    if (tier) counts[tier] = (counts[tier] || 0) + 1;
  });
  return Object.keys(counts)
    .map(tier => ({ tier, count: counts[tier], ...calendarMoodInfo(tier) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

function calendarMoodStreak(dates, side) {
  let start = dates.length - 1;
  // 末尾几天还没记录时，从最近一次记录开始算，避免一打开就显示 0 天。
  while (start >= 0) {
    const rec = calendarMoodDayRecord(dates[start]);
    if (rec[side] && rec[side].tier) break;
    start--;
  }
  let count = 0;
  for (let i = start; i >= 0; i--) {
    const rec = calendarMoodDayRecord(dates[i]);
    if (!rec[side] || !rec[side].tier) break;
    count++;
  }
  return count;
}

function calendarMoodRank(tier) {
  const index = MOOD_SCALE_ORDER.indexOf(tier);
  return index < 0 ? Math.floor(MOOD_SCALE_ORDER.length / 2) : index;
}

function calendarMoodTrendSvg(series, journalSeries) {
  const expanded = moodTrendExpanded;
  const W = 360;
  const H = expanded ? 460 : 170;
  const padL = expanded ? 76 : 12;
  const padR = 12;
  const padT = expanded ? 12 : 12;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const step = series.length > 1 ? plotW / (series.length - 1) : 0;
  const yFor = tier => padT + (calendarMoodRank(tier) / (MOOD_SCALE_ORDER.length - 1)) * plotH;

  const bottom = padT + plotH;
  let grid = '';
  let axis = '';
  if (expanded) {
    const third = plotH / 3;
    grid += `<rect class="mood-trend-zone zone-high" x="${padL}" y="${padT}" width="${plotW}" height="${third}" rx="5"/>`;
    grid += `<rect class="mood-trend-zone zone-mid" x="${padL}" y="${(padT + third).toFixed(1)}" width="${plotW}" height="${third}" rx="5"/>`;
    grid += `<rect class="mood-trend-zone zone-low" x="${padL}" y="${(padT + third * 2).toFixed(1)}" width="${plotW}" height="${third}" rx="5"/>`;
    const tickEvery = series.length <= 10 ? 1 : (series.length <= 15 ? 2 : 5);
    series.forEach((p, i) => {
      if (i % tickEvery !== 0 && i !== series.length - 1) return;
      const x = (padL + i * step).toFixed(1);
      grid += `<line class="mood-trend-vgrid" x1="${x}" y1="${padT}" x2="${x}" y2="${bottom.toFixed(1)}"/>`;
    });
    MOOD_SCALE_ORDER.forEach((tier, i) => {
      const info = calendarMoodInfo(tier);
      const y = padT + (i / (MOOD_SCALE_ORDER.length - 1)) * plotH;
      const calm = tier === 'calm';
      axis += `<text class="mood-trend-y${calm ? ' calm' : ''}" x="${padL - 7}" y="${(y + 3.2).toFixed(1)}" text-anchor="end">${calendarMoodAxisEmoji(tier)} ${calEscape(info.label)}</text>`;
      if (calm) {
        grid += `<line class="mood-trend-calmline" x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"/>`;
      } else if (i % 4 === 0) {
        grid += `<line class="mood-trend-grid" x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}"/>`;
      }
    });
    grid += `<line class="mood-trend-yaxis" x1="${padL}" y1="${padT}" x2="${padL}" y2="${bottom.toFixed(1)}"/>`;
  } else {
    [0, 0.5, 1].forEach(part => {
      const y = (padT + part * plotH).toFixed(1);
      grid += `<line class="mood-trend-grid" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}"/>`;
    });
  }

  // 分类情绪用直线段最忠实：能准确看出从哪一档跳到哪一档，也不会因为平滑曲线冲出纵轴。
  const smoothPath = points => {
    if (!points.length) return '';
    return `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
      + points.slice(1).map(p => ` L${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  };

  let path = '';
  let area = '';
  let dots = '';
  let segment = [];
  let selectedX = null;
  const flushArea = () => {
    if (segment.length) {
      path += smoothPath(segment);
      if (segment.length > 1) {
        const first = segment[0];
        const last = segment[segment.length - 1];
        area += `<path class="mood-trend-area" d="${smoothPath(segment)} L${last.x.toFixed(1)} ${bottom.toFixed(1)} L${first.x.toFixed(1)} ${bottom.toFixed(1)} Z"/>`;
      }
    }
    segment = [];
  };
  series.forEach((p, i) => {
    if (!p.tier) { flushArea(); return; }
    const x = padL + i * step;
    const y = yFor(p.tier);
    segment.push({ x, y });
    const r = series.length > 14 ? 2.4 : 3.4;
    const selected = p.key === moodTrendSelectedKey ? ' selected' : '';
    if (selected) selectedX = x;
    const tone = calendarMoodToneColor(p.tier);
    dots += `<circle class="mood-trend-halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(selected ? r + 6 : r + 4).toFixed(1)}" fill="${tone}"/>`
      + `<circle class="mood-trend-dot${selected}" data-key="${p.key}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${selected ? r + 1.4 : r}" fill="${tone}"><title>${p.short} · ${calEscape(p.label || '')}</title></circle>`;
  });
  flushArea();
  const guide = selectedX == null ? '' : `<line class="mood-trend-selguide" x1="${selectedX.toFixed(1)}" y1="${padT}" x2="${selectedX.toFixed(1)}" y2="${bottom.toFixed(1)}"/>`;

  let journalPath = '';
  let journalDots = '';
  if (journalSeries && journalSeries.length) {
    let open = false;
    journalSeries.forEach((p, i) => {
      if (!p.tier) { open = false; return; }
      const x = padL + i * step;
      const y = yFor(p.tier);
      journalPath += (open ? ' L' : ' M') + x.toFixed(1) + ' ' + y.toFixed(1);
      open = true;
      journalDots += `<circle class="mood-trend-journal-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4"><title>${p.short} · 当日心情：${calEscape(p.label || '')}</title></circle>`;
    });
  }

  // 横轴按天数自适应：7 天每天标，8～16 天隔一天，更长的范围每 5 天标一次。
  const labelEvery = series.length <= 8 ? 1 : (series.length <= 16 ? 2 : 5);
  const labelIdx = [];
  for (let i = 0; i < series.length; i += labelEvery) labelIdx.push(i);
  if (!labelIdx.includes(series.length - 1)) labelIdx.push(series.length - 1);
  const labels = labelIdx.map(i => {
    const p = series[i];
    if (!p) return '';
    const x = padL + i * step;
    const anchor = i === 0 ? 'start' : (i === series.length - 1 ? 'end' : 'middle');
    return `<text class="mood-trend-axis" x="${x.toFixed(1)}" y="${H - 6}" text-anchor="${anchor}">${calEscape(p.short)}</text>`;
  }).join('');

  return `<div class="mood-trend-chart${expanded ? ' expanded' : ''}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="心情趋势">${grid}${area}${guide}${journalPath ? `<path class="mood-trend-journal-line" d="${journalPath.trim()}"/>` : ''}<path class="mood-trend-line" d="${path.trim()}"/>${journalDots}${dots}${axis}${labels}</svg></div>`;
}

let moodTrendClickTimer = null;

function calendarMoodRangeLabel() {
  return moodTrendRange === 'month' ? '本月' : `近 ${moodTrendRange} 天`;
}

function calendarMoodChips(rows, unit, clickable) {
  if (!rows.length) return '<span class="mood-trend-none">没有记录</span>';
  return rows.map(x => clickable
    ? `<button type="button" class="mood-trend-chip mood-pool-chip" data-mood-tier="${calEscape(x.tier)}" title="点击查看来源">${calendarMoodAxisEmoji(x.tier)} ${calEscape(x.label)} <b>${x.count}</b>${unit}</button>`
    : `<span class="mood-trend-chip">${calendarMoodAxisEmoji(x.tier)} ${calEscape(x.label)} <b>${x.count}</b>${unit}</span>`).join('');
}

function calendarMoodStatsHtml(dates) {
  const side = moodTrendSide;
  const selected = moodTrendSelectedKey || calendarTodayKey();
  const rec = calendarMoodDayRecord(selected);
  const d = calendarParseKey(selected);
  const dateLabel = `${d.getMonth() + 1}月${d.getDate()}日`;
  const streak = calendarMoodStreak(dates, side);

  // 我的页面只有手账，不显示情绪池统计。
  if (side === 'me') {
    const item = rec.me || {};
    const chip = item.tier
      ? `<span class="mood-trend-chip">${calendarMoodAxisEmoji(item.tier)} ${calEscape(item.label)}</span>`
      : '<span class="mood-trend-none">这一天没有记录</span>';
    return `<div class="mood-trend-section-title">${dateLabel} · 我的当日心情</div>
      <div class="mood-trend-meta">${chip}</div>
      <div class="mood-trend-streak">我最近连续记录 ${streak} 天 · 每个点位是当天手账记录的心情</div>`;
  }

  const top = calendarMoodTopFromDates(dates, side);
  let html = `<div class="mood-trend-section-title">${calendarMoodRangeLabel()}他最常出现</div>`;
  html += `<div class="mood-trend-meta">${calendarMoodChips(top, ' 次')}</div>`;
  html += `<div class="mood-trend-streak">他最近连续记录 ${streak} 天 · 每个点位是当天即时情绪里出现最多的一项</div>`;

  let poolRows = [];
  let poolTotal = 0;
  if (rec.tracked) {
    poolRows = Object.keys(rec.tracked)
      .filter(t => MOOD_POOLS[t] && Number(rec.tracked[t]) > 0)
      .map(t => ({ tier: t, count: Number(rec.tracked[t]), ...calendarMoodInfo(t) }))
      .sort((a, b) => b.count - a.count);
    poolTotal = Object.keys(rec.tracked).reduce((sum, t) => sum + (Number(rec.tracked[t]) || 0), 0);
  } else if (rec.him && rec.him.tier) {
    poolRows = [{ tier: rec.him.tier, count: 1, ...calendarMoodInfo(rec.him.tier) }];
    poolTotal = 1;
  }
  html += `<div class="mood-trend-pool"><div class="mood-trend-pool-head"><span class="mood-trend-pool-title">${dateLabel} · ${rec.tracked ? '情绪池' : '当天记录'}</span><span class="mood-trend-pool-total">${poolTotal ? '共 ' + poolTotal + ' 次 · 点情绪看来源' : ''}</span></div>`;
  html += `<div class="mood-trend-meta">${calendarMoodChips(poolRows, ' 次', true)}</div>`;
  if (!rec.tracked) {
    html += '<div class="mood-trend-note">这一天只有手账记录，没有情绪池计数；聊天时他的情绪气泡出现后才会累计。</div>';
  }
  html += '</div>';
  return html;
}

const MOOD_SOURCE_LABELS = {
  card: '字卡', interact: '互动/游戏', music: '音乐', location: '位置', chat: '聊天', wait: '等待', other: '其他'
};

function openMoodSourceDetail(tier) {
  if (!tier || typeof MOOD_POOLS === 'undefined' || !MOOD_POOLS[tier]) return;
  const key = moodTrendSelectedKey || calendarTodayKey();
  const day = typeof moodDailyGet === 'function' ? moodDailyGet(key) : null;
  const total = (day && Number(day[tier])) || 0;
  const src = (day && day._src && day._src[tier]) || null;
  let modal = document.getElementById('moodSourceModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'moodSourceModal';
    modal.className = 'modal';
    modal.innerHTML = '<div class="panel mood-source-panel"><div class="mood-source-head"><b id="moodSourceTitle">情绪来源</b><button type="button" class="mood-source-x">×</button></div><div class="mood-source-body" id="moodSourceBody"></div><div class="btns"><button class="btn-save" id="moodSourceClose">知道了</button></div></div>';
    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
    modal.querySelector('.mood-source-x').onclick = () => modal.classList.remove('show');
    modal.querySelector('#moodSourceClose').onclick = () => modal.classList.remove('show');
  }
  const info = calendarMoodInfo(tier);
  const d = calendarParseKey(key);
  modal.querySelector('#moodSourceTitle').textContent = `${info.emoji} ${info.label} · ${d.getMonth() + 1}月${d.getDate()}日`;
  const body = modal.querySelector('#moodSourceBody');
  if (!total) {
    body.innerHTML = '<p class="mood-source-empty">这一天没有这档情绪的计数。</p>';
  } else if (!src || !Object.keys(src).length) {
    body.innerHTML = `<p class="mood-source-total">共 ${total} 次</p><p class="mood-source-empty">这条记录来自旧版本，没有来源明细；之后的新记录会自动统计。</p>`;
  } else {
    const rows = Object.keys(src)
      .filter(k => Number(src[k]) > 0)
      .map(k => ({ key: k, n: Number(src[k]) }))
      .sort((a, b) => b.n - a.n);
    const sum = rows.reduce((s, r) => s + r.n, 0) || total;
    body.innerHTML = `<p class="mood-source-total">共 ${total} 次</p>` + rows.map(r => {
      const pct = Math.round((r.n / sum) * 100);
      return `<div class="mood-source-row"><span>${MOOD_SOURCE_LABELS[r.key] || r.key}</span><div class="mood-source-bar"><i style="width:${pct}%"></i></div><b>${r.n} 次 · ${pct}%</b></div>`;
    }).join('');
  }
  modal.classList.add('show');
}

function selectMoodTrendDay(key) {
  moodTrendSelectedKey = key;
  document.querySelectorAll('.mood-trend-dot[data-key]').forEach(dot => {
    dot.classList.toggle('selected', dot.dataset.key === key);
  });
  const stats = document.getElementById('moodTrendStats');
  if (stats) stats.innerHTML = calendarMoodStatsHtml(calendarMoodRangeDates(moodTrendRange));
}

function renderMoodTrend() {
  const body = document.getElementById('moodTrendBody');
  if (!body) return;
  document.querySelectorAll('[data-moodside]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.moodside === moodTrendSide);
  });
  document.querySelectorAll('[data-moodrange]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.moodrange === String(moodTrendRange));
  });
  const expandBtn = document.getElementById('moodTrendExpand');
  if (expandBtn) {
    expandBtn.textContent = moodTrendExpanded ? '收起大图' : '查看大图';
    expandBtn.classList.toggle('active', moodTrendExpanded);
  }
  const journalToggle = document.getElementById('moodTrendJournalToggle');
  if (journalToggle) {
    journalToggle.style.display = moodTrendSide === 'him' ? 'inline-flex' : 'none';
    journalToggle.classList.toggle('active', moodTrendSide === 'him' && moodTrendShowJournal);
  }
  const dates = calendarMoodRangeDates(moodTrendRange);
  const series = dates.map(key => {
    const rec = calendarMoodDayRecord(key);
    const item = rec[moodTrendSide] || {};
    const d = calendarParseKey(key);
    return {
      key,
      short: `${d.getMonth() + 1}/${d.getDate()}`,
      tier: item.tier || '',
      label: item.label || '',
      emoji: item.emoji || ''
    };
  });
  let journalSeries = null;
  if (moodTrendSide === 'him' && moodTrendShowJournal) {
    journalSeries = dates.map(key => {
      const day = calendarData[key] || {};
      const tier = day.him && day.him.mood && MOOD_POOLS[day.him.mood] ? day.him.mood : '';
      const info = tier ? calendarMoodInfo(tier) : null;
      const d = calendarParseKey(key);
      return {
        key,
        short: `${d.getMonth() + 1}/${d.getDate()}`,
        tier,
        label: info ? info.label : ''
      };
    });
  }
  const hasData = series.some(p => p.tier);
  if (!hasData) {
    body.innerHTML = '<div class="mood-trend-empty">这段还没有心情记录。<br>聊天时他的情绪气泡会按天计数，记下来就会出现在这里。</div>';
    requestAnimationFrame(calendarSyncInsightHeight);
    return;
  }
  const selectedPoint = series.find(p => p.key === moodTrendSelectedKey);
  if (!selectedPoint || !selectedPoint.tier) {
    const last = series.slice().reverse().find(p => p.tier);
    moodTrendSelectedKey = last ? last.key : dates[dates.length - 1];
  }
  const caption = moodTrendSide === 'him' && moodTrendShowJournal
    ? '单击即时情绪圆点切换日期，双击看详情 · 浅色线是当日心情'
    : '单击圆点切换日期，双击看详情。';
  body.innerHTML = `<div class="mood-trend-caption">${caption}</div>`
    + calendarMoodTrendSvg(series, journalSeries)
    + `<div id="moodTrendStats">${calendarMoodStatsHtml(dates)}</div>`;
  // 这个容器每次重绘都会被替换，点击委托必须重新挂。
  const statsEl = document.getElementById('moodTrendStats');
  if (statsEl) statsEl.onclick = event => {
    const chip = event.target.closest('[data-mood-tier]');
    if (chip) openMoodSourceDetail(chip.dataset.moodTier);
  };

  body.querySelectorAll('.mood-trend-dot[data-key]').forEach(dot => {
    dot.addEventListener('click', () => {
      if (moodTrendClickTimer) clearTimeout(moodTrendClickTimer);
      moodTrendClickTimer = setTimeout(() => {
        moodTrendClickTimer = null;
        selectMoodTrendDay(dot.dataset.key);
      }, 230);
    });
    dot.addEventListener('dblclick', (e) => {
      e.preventDefault();
      if (moodTrendClickTimer) { clearTimeout(moodTrendClickTimer); moodTrendClickTimer = null; }
      selectMoodTrendDay(dot.dataset.key);
      openMoodTrendDetail(dot.dataset.key);
    });
  });
  requestAnimationFrame(calendarSyncInsightHeight);
}

function openMoodTrendDetail(key) {
  const modal = document.getElementById('moodTrendDetailModal');
  const body = document.getElementById('moodTrendDetailBody');
  const title = document.getElementById('moodTrendDetailDate');
  if (!modal || !body) return;
  const rec = calendarMoodDayRecord(key);
  const day = calendarData[key] || {};
  const side = moodTrendSide;
  const d = calendarParseKey(key);
  if (title) title.textContent = `${d.getMonth() + 1}月${d.getDate()}日 · 周${calendarWeekday(key)}`;
  const item = rec[side] || {};
  const rows = [];
  if (side === 'him' && rec.tracked) {
    Object.keys(rec.tracked).forEach(t => {
      const n = Number(rec.tracked[t]) || 0;
      if (n > 0 && MOOD_POOLS[t]) rows.push({ tier: t, count: n, ...calendarMoodInfo(t) });
    });
    rows.sort((a, b) => b.count - a.count);
  } else if (item.tier) {
    rows.push({ tier: item.tier, count: 1, ...calendarMoodInfo(item.tier) });
  }
  const max = rows.length ? rows[0].count : 1;
  const source = side === 'him' && rec.him.source === 'pool' ? '情绪池统计' : '手账记录';
  const me = day.me || {};
  const him = day.him || {};
  const isMe = side === 'me';
  const rowsHtml = isMe ? '' : `
    <div class="mood-detail-section-title">出现最多的情绪</div>
    <div class="mood-detail-rows">
      ${rows.slice(0, 3).map(x => `<div class="mood-detail-row"><span class="mood-detail-row-emoji">${calendarMoodAxisEmoji(x.tier)}</span><span class="mood-detail-row-label">${calEscape(x.label)}</span><span class="mood-detail-row-count">${x.count} 次</span><span class="mood-detail-row-bar"><i style="width:${Math.max(5, Math.round(x.count / max * 100))}%"></i></span></div>`).join('') || '<div class="mood-trend-none">没有详细计数</div>'}
    </div>`;
  const manualHtml = isMe
    ? `<div class="mood-detail-manual"><div><span>我</span>${me.emoji || '·'} ${calEscape(me.label || '未记录')}${me.note ? ` · ${calEscape(me.note)}` : ''}</div></div>`
    : `<div class="mood-detail-manual">
        <div><span>我</span>${me.emoji || '·'} ${calEscape(me.label || '未记录')}${me.note ? ` · ${calEscape(me.note)}` : ''}</div>
        <div><span>他</span>${him.emoji || '·'} ${calEscape(him.label || '未记录')}${him.note ? ` · ${calEscape(him.note)}` : ''}</div>
      </div>`;
  body.innerHTML = `
    <div class="mood-detail-hero">
      <div class="mood-detail-emoji">${item.tier ? calendarMoodAxisEmoji(item.tier) : '💭'}</div>
      <div class="mood-detail-hero-copy">
        <div class="mood-detail-source">${source}</div>
        <div class="mood-detail-name">${calEscape(item.label || '没有记录')}</div>
        <div class="mood-detail-total">${isMe ? (item.tier ? '当天手账心情' : '这一天没有记录') : (rows.length ? '共出现 ' + rows.reduce((s, x) => s + x.count, 0) + ' 次' : '这一天还没有情绪计数')}</div>
      </div>
    </div>
    ${rowsHtml}
    <div class="mood-detail-section-title">当天手账</div>
    ${manualHtml}`;
  modal.classList.add('show');
}

function closeMoodTrendDetail() {
  const modal = document.getElementById('moodTrendDetailModal');
  if (modal) modal.classList.remove('show');
}

function calendarMonthDates(y, m) {
  const dates = [];
  const days = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= days; d++) dates.push(`${y}-${calPad(m + 1)}-${calPad(d)}`);
  return dates;
}

// 月度小结只统计手账里的“当日心情”，不混入情绪池计数。
function calendarJournalMoodTop(dates, side) {
  const counts = {};
  dates.forEach(key => {
    const day = calendarData[key];
    const tier = day && day[side] && day[side].mood;
    if (tier && MOOD_POOLS[tier]) counts[tier] = (counts[tier] || 0) + 1;
  });
  return Object.keys(counts)
    .map(tier => ({ tier, count: counts[tier], ...calendarMoodInfo(tier) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
}

function renderMonthSummary() {
  const body = document.getElementById('monthSummaryBody');
  const title = document.getElementById('monthSummaryTitle');
  if (!body) return;
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + monthSummaryOffset);
  const y = base.getFullYear();
  const m = base.getMonth();
  if (title) title.textContent = `${y}年${m + 1}月`;
  const dates = calendarMonthDates(y, m);
  let recorded = 0;
  dates.forEach(key => {
    const day = calendarData[key];
    const rec = calendarMoodDayRecord(key);
    const hasDay = day && ((day.me && (day.me.mood || day.me.note)) ||
      (day.him && (day.him.mood || day.him.note)) ||
      (Array.isArray(day.events) && day.events.length));
    if (hasDay || rec.me.tier || rec.him.tier || (rec.tracked && Object.keys(rec.tracked).length)) recorded++;
  });

  let msgCount = 0;
  const cardCounts = {};
  const cardTexts = new Set((Array.isArray(contents) ? contents : [])
    .filter(c => c && c.type === 'text' && c.val)
    .map(c => String(c.val).replace(/\s+/g, ' ').trim()));
  (Array.isArray(chatHistory) ? chatHistory : []).forEach(msg => {
    if (!msg || !msg.time) return;
    const d = new Date(msg.time);
    if (d.getFullYear() !== y || d.getMonth() !== m) return;
    msgCount++;
    if (msg.role === 'other' && msg.type === 'text' && msg.content && msg.content.val) {
      const text = String(msg.content.val).replace(/\s+/g, ' ').trim();
      const isCard = !!(msg.content.cardId || cardTexts.has(text));
      if (text && isCard) cardCounts[text] = (cardCounts[text] || 0) + 1;
    }
  });
  const topCards = Object.keys(cardCounts)
    .map(text => ({ text, count: cardCounts[text] }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);
  const meTop = calendarJournalMoodTop(dates, 'me');
  const himTop = calendarJournalMoodTop(dates, 'him');
  const annivCount = calendarAnniversaries().filter(item => {
    if (!item || !item.month) return false;
    return calendarAnniversaryRepeats(item)
      ? item.month === m + 1
      : (item.year || y) === y && item.month === m + 1;
  }).length;

  const tile = (label, value, detail) => `<div class="month-stat"><div class="month-stat-label">${label}</div><div class="month-stat-value">${value}</div>${detail ? `<div class="month-stat-detail">${detail}</div>` : ''}</div>`;
  const moodText = list => list.length ? `${calendarMoodAxisEmoji(list[0].tier)} ${calEscape(list[0].label)}` : '—';
  const moodDetail = list => list.length ? list.slice(0, 3).map(x => `${calEscape(x.label)} ${x.count} 天`).join(' · ') : '还没有记录';
  const cardRankHtml = topCards.length
    ? `<div class="month-card-rank">${topCards.map((x, i) => `<div class="month-card-row"><span class="month-card-rank-num">${i + 1}</span><span class="month-card-rank-text">${calEscape(x.text.length > 18 ? x.text.slice(0, 18) + '…' : x.text)}</span><span class="month-card-rank-count">${x.count} 次</span></div>`).join('')}</div>`
    : '<div class="month-stat-detail">这个月还没有字卡消息</div>';

  const moodHalf = (label, list) => `<div class="month-mood-half"><div class="month-stat-label">${label}</div><div class="month-stat-value">${moodText(list)}</div><div class="month-stat-detail">${moodDetail(list)}</div></div>`;
  body.innerHTML = `<div class="month-summary-grid">
    ${tile('一起记录', recorded + ' 天', recorded ? '有心情、随记或日程的天数' : '这个月还没有记录')}
    ${tile('聊天消息', msgCount + ' 条', msgCount ? '包含文字、图片和互动' : '这个月还没有聊天')}
    <div class="month-stat month-stat-wide"><div class="month-stat-label">最常发字卡</div>${cardRankHtml}</div>
    <div class="month-stat month-mood-pair">${moodHalf('我的心情', meTop)}${moodHalf('他的心情', himTop)}</div>
    <div class="month-stat month-stat-wide"><div class="month-stat-label">本月纪念日</div><div class="month-stat-value">${annivCount} 个</div><div class="month-stat-detail">${annivCount ? '生日、纪念日和倒数日' : '这个月没有纪念日'}</div></div>
  </div>`;
  requestAnimationFrame(calendarSyncInsightHeight);
}

function calendarSyncInsightHeight() {
  const track = document.getElementById('calendarInsightsTrack');
  if (!track) return;
  const panels = track.querySelectorAll('.calendar-insight-panel');
  if (!panels.length || track.clientWidth <= 0) return;
  const index = Math.max(0, Math.min(panels.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
  track.style.height = panels[index].offsetHeight + 'px';
}

function calendarScheduleDefaultTime(key) {
  const today = calendarTodayKey();
  if (key !== today) return '09:00';
  const now = new Date();
  now.setMinutes(now.getMinutes() + 30);
  const h = Math.ceil(now.getMinutes() / 30) * 30;
  const hour = (now.getHours() + (h >= 60 ? 1 : 0)) % 24;
  return `${calPad(hour)}:${calPad(h % 60)}`;
}

function calendarNewPlanId() {
  return 'cal_ev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
}

function calendarShortDate(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[2])}/${Number(m[3])}` : '';
}

function calendarPlanTimeLabel(start, end, endDate) {
  const s = String(start || '').trim();
  const e = String(end || '').trim();
  const d = calendarShortDate(endDate);
  if (!s) return '全天';
  if (d) return `${s} → ${d}`;
  return e && e !== s ? `${s}–${e}` : s;
}

function calendarAddPlan(day, owner, time, text, endTime) {
  if (!day || !text) return null;
  const id = calendarNewPlanId();
  const who = owner === 'him' ? 'him' : (owner === 'both' ? 'both' : 'me');
  const end = String(endTime || '').trim();
  if (!Array.isArray(day.events)) day.events = [];
  if (who === 'me' || who === 'both') {
    day.events.push({ id, time, endTime: end, text, done: false, owner: who, shared: who === 'both' });
  }
  if (who === 'him' || who === 'both') {
    if (!Array.isArray(day.hisSchedule)) day.hisSchedule = [];
    day.hisSchedule.push({
      id,
      time,
      endTime: end,
      title: text,
      type: 'custom',
      kind: 'custom',
      icon: who === 'both' ? '💞' : '🗓',
      source: 'user',
      owner: who,
      shared: who === 'both'
    });
    day.hisSchedule.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
  }
  return id;
}

function calendarRemovePlan(day, id) {
  if (!day || !id) return;
  if (Array.isArray(day.events)) day.events = day.events.filter(ev => ev.id !== id);
  if (Array.isArray(day.hisSchedule)) day.hisSchedule = day.hisSchedule.filter(ev => ev.id !== id);
}

function calendarRemovePlanConfirmed(day, id, after, react) {
  const ev = (Array.isArray(day && day.hisSchedule) ? day.hisSchedule.find(x => x && x.id === id) : null)
    || (Array.isArray(day && day.events) ? day.events.find(x => x && x.id === id) : null);
  const shared = !!(ev && (ev.shared || ev.owner === 'both'));
  const remove = () => {
    calendarRemovePlan(day, id);
    if (typeof after === 'function') after();
    if (shared) {
      showToast('已取消共同行程');
      if (react && typeof sharedScheduleReactToCancel === 'function') sharedScheduleReactToCancel(ev);
    }
  };
  if (shared) showConfirm('取消共同行程', '这段共同行程会同时从他和你那边删除，确定取消吗？', remove);
  else remove();
}

function calendarScheduleMyItemsHtml(list) {
  const events = Array.isArray(list)
    ? list.slice().sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
    : [];
  if (!events.length) return '<span class="schedule-empty">没有安排</span>';
  return events.map(ev => `<div class="schedule-item${ev.done ? ' done' : ''}${ev.owner === 'both' ? ' shared' : ''}">
    <span class="schedule-item-time">${calEscape(calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate))}</span>
    <span class="schedule-item-text">${calEscape(ev.text || '')}</span>
    ${ev.owner === 'both' ? '<span class="schedule-shared-tag">共同</span>' : ''}
    <button type="button" class="schedule-item-del" data-schedule-del="${calEscape(ev.id || '')}" aria-label="删除">×</button>
  </div>`).join('');
}

function calendarScheduleSharedItems(day) {
  const items = (day && Array.isArray(day.hisSchedule)) ? day.hisSchedule : [];
  const shared = items.filter(ev => ev && (ev.shared || ev.owner === 'both'));
  const seen = new Set(shared.map(ev => ev.id).filter(Boolean));
  const events = (day && Array.isArray(day.events)) ? day.events : [];
  events.forEach(ev => {
    if (!ev || (ev.owner !== 'both' && !ev.shared)) return;
    if (ev.id && seen.has(ev.id)) return;
    shared.push({
      id: ev.id,
      time: ev.time,
      endTime: ev.endTime,
      endDate: ev.endDate,
      title: ev.text,
      icon: '💞',
      shared: true,
      source: 'user',
      owner: 'both'
    });
  });
  return shared;
}

function calendarScheduleHisItemsHtml(items) {
  if (!items || !items.length) return '<span class="schedule-empty">没什么特别安排</span>';
  return items.map(ev => `<div class="schedule-item his${ev.rare ? ' rare' : ''}${ev.shared ? ' shared' : ''}">
    <span class="schedule-item-icon">${ev.icon || '🗓'}</span>
    <span class="schedule-item-time">${calEscape(calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate))}</span>
    <span class="schedule-item-text">${calEscape(ev.title || '')}</span>
    ${(ev.source === 'user' || ev.shared) ? `<button type="button" class="schedule-item-del" data-schedule-his-del="${calEscape(ev.id || '')}" aria-label="删除">×</button>` : ''}
  </div>`).join('');
}

function calendarScheduleTimelineHtml(day) {
  const rows = [];
  const sharedItems = calendarScheduleSharedItems(day);
  const sharedIds = new Set(sharedItems.map(ev => ev.id).filter(Boolean));
  (Array.isArray(day && day.hisSchedule) ? day.hisSchedule : []).forEach(ev => {
    if (!ev || ev.shared || ev.owner === 'both') return;
    rows.push({ kind: 'him', ev, text: ev.title || '' });
  });
  (Array.isArray(day && day.events) ? day.events : []).forEach(ev => {
    if (!ev || ev.shared || ev.owner === 'both' || (ev.id && sharedIds.has(ev.id))) return;
    rows.push({ kind: 'me', ev, text: ev.text || '' });
  });
  sharedItems.forEach(ev => rows.push({ kind: 'shared', ev, text: ev.title || '' }));
  if (!rows.length) return '<span class="schedule-empty">没有安排</span>';
  rows.sort((a, b) => String(a.ev.time || '99:99').localeCompare(String(b.ev.time || '99:99')));
  return rows.map(({ kind, ev, text }) => {
    const who = kind === 'him' ? '他' : (kind === 'me' ? '我' : '♥');
    const del = kind === 'me'
      ? `<button type="button" class="schedule-item-del" data-schedule-del="${calEscape(ev.id || '')}" aria-label="删除">×</button>`
      : ((kind === 'shared' || ev.source === 'user')
        ? `<button type="button" class="schedule-item-del" data-schedule-his-del="${calEscape(ev.id || '')}" aria-label="删除">×</button>`
        : '');
    return `<div class="schedule-timeline-row ${kind}${ev.done ? ' done' : ''}">
      <span class="schedule-timeline-who ${kind}">${who}</span>
      <span class="schedule-timeline-time">${calEscape(calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate))}</span>
      <span class="schedule-timeline-text">${calEscape(text)}</span>
      ${del}
    </div>`;
  }).join('');
}

function renderCalendarSchedule() {
  const body = document.getElementById('calendarScheduleBody');
  if (!body) return;
  const now = new Date();
  const today = calendarTodayKey();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const key = calDateKey(d);
    if (typeof ensureHisSchedule === 'function') ensureHisSchedule(key);
    const day = calendarData[key] || calendarEnsureDay(key);
    const items = Array.isArray(day.hisSchedule) ? day.hisSchedule : [];
    const events = Array.isArray(day.events) ? day.events : [];
    const emptyDay = !items.length && !events.length;
    const date = calendarParseKey(key);
    days.push(`<div class="schedule-day${key === today ? ' today' : ''}${emptyDay ? ' empty' : ''}" data-schedule-day="${key}">
      <div class="schedule-day-head">
        <div class="schedule-day-date">
          <b>${date.getMonth() + 1}/${date.getDate()}</b>
          <span>周${calendarWeekday(key)}</span>
          ${key === today ? '<em>今天</em>' : ''}
        </div>
        <button type="button" class="schedule-add-btn" data-schedule-add="${key}">＋ 安排</button>
      </div>
      <div class="schedule-timeline">${calendarScheduleTimelineHtml(day)}</div>
      <div class="schedule-add-form" data-schedule-form="${key}" hidden>
        <select class="schedule-owner-select" data-schedule-owner>
          <option value="me">我</option>
          <option value="him">他</option>
          <option value="both">共同</option>
        </select>
        <input type="time" data-schedule-time value="${calendarScheduleDefaultTime(key)}" title="开始时间">
        <input type="time" data-schedule-end title="预计结束（可不填）">
        <input type="text" data-schedule-text placeholder="要做什么？">
        <button type="button" class="btn-small-outline primary" data-schedule-save="${key}">添加</button>
      </div>
    </div>`);
  }
  body.innerHTML = days.join('');
  body.onclick = event => {
    const add = event.target.closest('[data-schedule-add]');
    if (add) {
      const card = add.closest('.schedule-day');
      const form = card && card.querySelector('[data-schedule-form]');
      if (!form) return;
      form.hidden = !form.hidden;
      if (!form.hidden) {
        const input = form.querySelector('[data-schedule-text]');
        if (input) input.focus();
      }
      return;
    }
    const save = event.target.closest('[data-schedule-save]');
    if (save) {
      const card = save.closest('.schedule-day');
      const ownerEl = card && card.querySelector('[data-schedule-owner]');
      const timeEl = card && card.querySelector('[data-schedule-time]');
      const endEl = card && card.querySelector('[data-schedule-end]');
      const textEl = card && card.querySelector('[data-schedule-text]');
      const text = textEl ? textEl.value.trim() : '';
      if (!text) return showToast('先写一下要做什么');
      const key = save.dataset.scheduleSave;
      let day = calendarData[key];
      if (!day) {
        day = calendarData[key] = {
          weather: calendarIsFutureKey(key) ? null : calendarSimulateWeather(calendarParseKey(key)),
          me: null,
          him: null,
          events: [],
          hisSchedule: [],
          createdAt: Date.now()
        };
      }
      if (!Array.isArray(day.events)) day.events = [];
      if (!Array.isArray(day.hisSchedule)) day.hisSchedule = [];
      const owner = ownerEl ? ownerEl.value : 'me';
      const start = timeEl ? timeEl.value : '';
      const end = endEl ? endEl.value : '';
      if (start && end && end <= start) return showToast('预计结束要晚于开始时间');
      calendarAddPlan(day, owner, start, text, end);
      calendarSave();
      renderCalendarGrid();
      showToast(owner === 'him' ? '已加到他的安排' : (owner === 'both' ? '已加为共同行程' : '已加到我的安排'));
      return;
    }
    const hisDel = event.target.closest('[data-schedule-his-del]');
    if (hisDel) {
      const id = hisDel.dataset.scheduleHisDel;
      const card = hisDel.closest('.schedule-day');
      const dayKey = card ? card.dataset.scheduleDay : '';
      if (!dayKey) return;
      const day = calendarData[dayKey];
      if (!day) return;
      calendarRemovePlanConfirmed(day, id, () => {
        calendarSave();
        renderCalendarGrid();
      }, true);
      return;
    }
    const del = event.target.closest('[data-schedule-del]');
    if (del) {
      const id = del.dataset.scheduleDel;
      const card = del.closest('.schedule-day');
      const dayKey = card ? card.dataset.scheduleDay : '';
      if (!dayKey) return;
      const day = calendarData[dayKey];
      if (!day) return;
      calendarRemovePlanConfirmed(day, id, () => {
        calendarSave();
        renderCalendarGrid();
      }, true);
    }
  };
}

function calendarOpenScheduleTab(returnPage) {
  openCalendarPage(returnPage === 'pageChat' ? 'pageChat' : undefined);
  setTimeout(() => {
    const btn = document.querySelector('[data-insight="1"]');
    if (btn) btn.click();
  }, 80);
}

function calendarClearFutureAutoMoods() {
  let changed = false;
  Object.keys(calendarData).forEach(key => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !calendarIsFutureKey(key)) return;
    const day = calendarData[key];
    if (!day) return;
    if (day.weather) {
      day.weather = null;
      changed = true;
    }
    if (day.him && day.him.auto && (day.him.mood || day.him.label || day.him.emoji)) {
      day.him = calendarEmptyHim();
      changed = true;
    }
  });
  if (changed) calendarSave();
}

function calendarTripSpanInfo(key) {
  const info = { active: false, start: false, end: false, title: '' };
  Object.keys(calendarData).forEach(startKey => {
    const day = calendarData[startKey];
    if (!day || !Array.isArray(day.hisSchedule)) return;
    day.hisSchedule.forEach(ev => {
      if (!ev || !ev.endDate || (ev.type !== 'trip' && ev.type !== 'travel')) return;
      if (key < startKey || key > ev.endDate) return;
      info.active = true;
      if (key === startKey) info.start = true;
      if (key === ev.endDate) info.end = true;
      info.title = ev.title || '出差 / 旅行';
    });
  });
  return info;
}

function calendarDayHatchClass(key, trip) {
  if (trip && trip.active) return 'hatch-full';
  const day = calendarData[key];
  if (!day) return '';
  const ranges = [];
  const seen = new Set();
  const add = (ev, fallback) => {
    if (!ev || !ev.time || ev.type === 'trip' || ev.type === 'travel' || ev.endDate) return;
    if (ev.id) {
      if (seen.has(ev.id)) return;
      seen.add(ev.id);
    }
    const start = Math.max(7 * 60, calendarTimeMinutes(ev.time));
    let end = ev.endTime ? calendarTimeMinutes(ev.endTime) : start + fallback;
    if (end <= start) end = start + fallback;
    end = Math.min(24 * 60, end);
    if (start >= end) return;
    ranges.push([start, end]);
  };
  (Array.isArray(day.events) ? day.events : []).forEach(ev => add(ev, 60));
  (Array.isArray(day.hisSchedule) ? day.hisSchedule : []).forEach(ev => add(ev, 90));
  if (!ranges.length) return '';
  ranges.sort((a, b) => a[0] - b[0]);
  const merged = [];
  ranges.forEach(r => {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  });
  const total = merged.reduce((sum, r) => sum + (r[1] - r[0]), 0);
  const minStart = merged[0][0];
  const maxEnd = merged[merged.length - 1][1];
  if (total >= 8 * 60) {
    if (minStart < 12 * 60 && maxEnd > 18 * 60) return 'hatch-full';
    return minStart < 12 * 60 ? 'hatch-top2' : 'hatch-bottom2';
  }
  const startThird = Math.max(0, Math.min(2, Math.floor((minStart - 7 * 60) / 340)));
  const endThird = Math.max(0, Math.min(2, Math.floor((maxEnd - 1 - 7 * 60) / 340)));
  if (startThird === 0 && endThird === 0) return 'hatch-top';
  if (startThird === 0 && endThird === 1) return 'hatch-top2';
  if (startThird === 0 && endThird === 2) return 'hatch-full';
  if (startThird === 1 && endThird === 1) return 'hatch-mid';
  if (startThird === 1 && endThird === 2) return 'hatch-bottom2';
  return 'hatch-bottom';
}

function calendarTripBandsForMonth(y, m, firstDay, days) {
  const bands = [];
  const monthStart = new Date(y, m, 1);
  const monthEnd = new Date(y, m, days);
  Object.keys(calendarData).forEach(startKey => {
    const day = calendarData[startKey];
    if (!day || !Array.isArray(day.hisSchedule)) return;
    day.hisSchedule.forEach(ev => {
      if (!ev || !ev.endDate || (ev.type !== 'trip' && ev.type !== 'travel')) return;
      const start = calendarParseKey(startKey);
      const end = calendarParseKey(ev.endDate);
      if (!start || !end || end < monthStart || start > monthEnd) return;
      const from = start < monthStart ? monthStart : start;
      const to = end > monthEnd ? monthEnd : end;
      let group = null;
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        const idx = firstDay + d.getDate() - 1;
        const row = Math.floor(idx / 7);
        const key = calDateKey(d);
        if (!group || group.row !== row) {
          group = { row, first: key, last: key };
          bands.push(group);
        } else {
          group.last = key;
        }
      }
    });
  });
  // 同一行里重叠的行程合成一条，避免两条渐变叠在一起看起来断断续续。
  const merged = [];
  bands.forEach(b => {
    const hit = merged.find(x => x.row === b.row && !(b.last < x.first || b.first > x.last));
    if (hit) {
      if (b.first < hit.first) hit.first = b.first;
      if (b.last > hit.last) hit.last = b.last;
    } else {
      merged.push({ row: b.row, first: b.first, last: b.last });
    }
  });
  return merged;
}

function calendarRenderTripBands(grid, y, m, firstDay, days) {
  if (!grid) return;
  grid.querySelectorAll('.calendar-trip-band').forEach(el => el.remove());
  const bands = calendarTripBandsForMonth(y, m, firstDay, days);
  const legend = document.getElementById('calendarTripLegend');
  if (legend) legend.hidden = !bands.length;
  const gridRect = grid.getBoundingClientRect();
  bands.forEach(b => {
    const first = grid.querySelector(`[data-cal-date="${b.first}"]`);
    const last = grid.querySelector(`[data-cal-date="${b.last}"]`);
    if (!first || !last) return;
    const fr = first.getBoundingClientRect();
    const lr = last.getBoundingClientRect();
    const band = document.createElement('span');
    band.className = 'calendar-trip-band';
    band.style.left = `${fr.left - gridRect.left}px`;
    band.style.top = `${fr.bottom - gridRect.top - 8}px`;
    band.style.width = `${lr.right - fr.left}px`;
    grid.appendChild(band);
  });
}

function renderCalendarGrid() {
  const grid = document.getElementById('calendarGrid');
  if (!grid) return;
  calendarClearFutureAutoMoods();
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
    const trip = calendarTripSpanInfo(key);
    const holiday = typeof sharedHolidayName === 'function' ? sharedHolidayName(key) : '';
    const future = calendarIsFutureKey(key);
    const hasMood = !!(day && ((me.mood) || (him.mood) || (me.note) || (him.note)));
    const hasPeriod = !!(day && me.period);
    const weather = !future && hasMood && day && day.weather ? day.weather.emoji : '';
    const hasAnniv = anns.some(a => calendarAnniversaryMatches(a, key));
    const hasSpecialAnniv = anns.some(a => calendarAnniversaryMatches(a, key) && calendarAnniversaryIsSpecial(a));
    const moods = `${me.emoji || ''}${him.emoji || ''}`;
    const tripClass = trip.active ? ` trip-span${trip.start ? ' trip-start' : ''}${trip.end ? ' trip-end' : ''}` : '';
    const holidayClass = holiday ? ' holiday' : '';
    const hatchClass = calendarDayHatchClass(key, trip);
    const tip = [trip.active ? trip.title : '', holiday].filter(Boolean).join(' · ');
    cells.push(`<button class="calendar-day${key === today ? ' today' : ''}${future ? ' future' : ''}${hasMood ? ' has-entry' : ''}${hasAnniv ? ' has-anniv' : ''}${hasSpecialAnniv ? ' special-anniv' : ''}${tripClass}${holidayClass}${hatchClass ? ' ' + hatchClass : ''}" data-cal-date="${key}"${tip ? ` title="${calEscape(tip)}"` : ''}>
      <span class="calendar-day-num">${d}</span>
      <span class="calendar-day-weather">${weather}</span>
      <span class="calendar-day-moods">${moods}</span>
      ${hasPeriod ? '<span class="calendar-day-period" title="经期"></span>' : ''}
      ${holiday ? '<span class="calendar-day-holiday">休</span>' : ''}
      ${hasAnniv ? '<span class="calendar-day-anniv">✦</span>' : ''}
    </button>`);
  }
  while (cells.length % 7 !== 0) cells.push('<div class="calendar-day blank"></div>');
  grid.innerHTML = cells.join('');
  const tripBandToken = ++calendarTripBandToken;
  calendarRenderTripBands(grid, y, m, firstDay, days);
  requestAnimationFrame(() => {
    if (tripBandToken === calendarTripBandToken) calendarRenderTripBands(grid, y, m, firstDay, days);
  });
  setTimeout(() => {
    if (tripBandToken === calendarTripBandToken) calendarRenderTripBands(grid, y, m, firstDay, days);
  }, 380);
  grid.querySelectorAll('[data-cal-date]').forEach(btn => {
    btn.onclick = () => calendarOpenDay(btn.dataset.calDate);
  });
  renderMoodTrend();
  renderMonthSummary();
  renderCalendarSchedule();
  requestAnimationFrame(calendarSyncInsightHeight);
}

function openCalendarPage(returnPage) {
  if (returnPage === 'pageChat' || returnPage === 'pageManager') calendarReturnPage = returnPage;
  if (typeof closePanels === 'function') closePanels();
  if (typeof switchPage === 'function') switchPage('pageCalendar');
  const page = document.getElementById('pageCalendar');
  if (page) page.scrollTop = 0;
  calendarView = new Date();
  // 先把他未来 7 天的可能性铺开：可能有本地安排，也可能有一段还没写细节的远行。
  if (typeof ensureHisScheduleRange === 'function') ensureHisScheduleRange(7);
  renderCalendarGrid();
}

function maybeShowCalendarPopup(force) {
  if (document.hidden && !force) return;
  const annivCardEditor = document.getElementById('annivCardEditorModal');
  if (annivCardEditor && annivCardEditor.classList.contains('show')) return;
  if (document.querySelector('#memoryEditorModal.show, #photoEditorModal.show, #memoryLayoutModal.show')) return;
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
  const schedule = document.getElementById('calendarPopupSchedule');
  const dateEl = document.getElementById('calendarPopupDate');
  if (dateEl) dateEl.textContent = `${date.getMonth() + 1}月${date.getDate()}日 · 周${calendarWeekday(today)}`;
  if (emoji) emoji.textContent = day.him.emoji || '💭';
  if (mood) mood.textContent = day.him.label || '今天';
  if (weather) weather.textContent = day.weather ? `${day.weather.emoji || ''} ${day.weather.label || ''}`.trim() : '';
  if (note) note.textContent = day.him.note || '今天没有写什么。';

  if (schedule) {
    const hisItems = typeof ensureHisSchedule === 'function' ? ensureHisSchedule(today) : [];
    const hisRows = hisItems.length
      ? hisItems.map(ev => `<div class="calendar-popup-schedule-item${ev.rare ? ' rare' : ''}">
          <span>${ev.icon || '🗓'}</span><em>${calEscape(calendarPlanTimeLabel(ev.time, ev.endTime, ev.endDate))}</em><b>${calEscape(ev.title || '')}</b>
        </div>`).join('')
      : '<div class="calendar-popup-schedule-empty">今天没什么特别安排。</div>';
    schedule.innerHTML = `<div class="calendar-popup-schedule-head">
      <span>他今天的安排</span>
      <button type="button" id="calendarPopupScheduleBtn">看日程 ›</button>
    </div>${hisRows}`;
  }

  if (events) {
    const mine = (Array.isArray(day.events) ? day.events : [])
      .filter(ev => ev && !ev.done && ev.text)
      .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const next = mine.find(ev => calendarTimeMinutes(ev.time) >= nowMin) || mine[0];
    events.innerHTML = next
      ? `🗓 我的下一项：${calEscape(calendarPlanTimeLabel(next.time, next.endTime, next.endDate))} ${calEscape(next.text || '')}`
      : '☁️ 我今天没有别的安排';
  }
  const modal = document.getElementById('calendarPopupModal');
  if (modal) modal.classList.add('show');
}

function bindCalendarUI() {
  const back = document.getElementById('backFromCalendar');
  if (back) back.onclick = () => switchPage(calendarReturnPage === 'pageChat' ? 'pageChat' : 'pageManager');
  const todayCard = document.getElementById('calendarTodayCard');
  if (todayCard) todayCard.onclick = () => calendarOpenDay(calendarTodayKey());
  const prev = document.getElementById('calendarPrevBtn');
  if (prev) prev.onclick = () => { calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() - 1, 1); renderCalendarGrid(); };
  const next = document.getElementById('calendarNextBtn');
  if (next) next.onclick = () => { calendarView = new Date(calendarView.getFullYear(), calendarView.getMonth() + 1, 1); renderCalendarGrid(); };
  const today = document.getElementById('calendarTodayBtn');
  if (today) today.onclick = () => { calendarView = new Date(); renderCalendarGrid(); calendarOpenDay(calendarTodayKey()); };
  document.querySelectorAll('[data-moodside]').forEach(btn => {
    btn.onclick = () => { moodTrendSide = btn.dataset.moodside === 'me' ? 'me' : 'him'; renderMoodTrend(); };
  });
  document.querySelectorAll('[data-moodrange]').forEach(btn => {
    btn.onclick = () => {
      moodTrendRange = btn.dataset.moodrange === 'month' ? 'month' : (btn.dataset.moodrange === '30' ? 30 : 7);
      renderMoodTrend();
    };
  });
  const moodTrendExpand = document.getElementById('moodTrendExpand');
  if (moodTrendExpand) moodTrendExpand.onclick = () => { moodTrendExpanded = !moodTrendExpanded; renderMoodTrend(); };
  const moodTrendJournal = document.getElementById('moodTrendJournalToggle');
  if (moodTrendJournal) moodTrendJournal.onclick = () => { moodTrendShowJournal = !moodTrendShowJournal; renderMoodTrend(); };
  const closeMoodDetail = document.getElementById('closeMoodTrendDetail');
  if (closeMoodDetail) closeMoodDetail.onclick = closeMoodTrendDetail;
  const moodStatsBox = document.getElementById('moodTrendStats');
  if (moodStatsBox) {
    moodStatsBox.onclick = event => {
      const chip = event.target.closest('[data-mood-tier]');
      if (chip) openMoodSourceDetail(chip.dataset.moodTier);
    };
  }
  const summaryPrev = document.getElementById('monthSummaryPrev');
  if (summaryPrev) summaryPrev.onclick = () => { monthSummaryOffset--; renderMonthSummary(); };
  const summaryNext = document.getElementById('monthSummaryNext');
  if (summaryNext) summaryNext.onclick = () => { monthSummaryOffset++; renderMonthSummary(); };
  const insightTrack = document.getElementById('calendarInsightsTrack');
  const insightBtns = Array.from(document.querySelectorAll('[data-insight]'));
  if (insightTrack && insightBtns.length) {
    const syncInsightTabs = index => {
      insightBtns.forEach(btn => btn.classList.toggle('active', Number(btn.dataset.insight) === index));
    };
    insightBtns.forEach(btn => {
      btn.onclick = () => {
        const index = Math.max(0, Math.min(insightBtns.length - 1, Number(btn.dataset.insight) || 0));
        insightTrack.scrollTo({ left: index * insightTrack.clientWidth, behavior: 'smooth' });
        syncInsightTabs(index);
        setTimeout(calendarSyncInsightHeight, 260);
      };
    });
    insightTrack.onscroll = () => {
      if (insightTrack.clientWidth <= 0) return;
      const index = Math.max(0, Math.min(insightBtns.length - 1, Math.round(insightTrack.scrollLeft / insightTrack.clientWidth)));
      syncInsightTabs(index);
      calendarSyncInsightHeight();
    };
    // 纪念日变多、月度小结文字换行时，自动把轨道高度改成当前页高度。
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => calendarSyncInsightHeight());
      insightTrack.querySelectorAll('.calendar-insight-panel').forEach(p => ro.observe(p));
    }
  }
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
  const popupSchedule = document.getElementById('calendarPopupSchedule');
  if (popupSchedule) popupSchedule.onclick = event => {
    if (!event.target.closest('#calendarPopupScheduleBtn')) return;
    document.getElementById('calendarPopupModal').classList.remove('show');
    calendarOpenScheduleTab();
  };
  const reminderLater = document.getElementById('scheduleReminderLater');
  if (reminderLater) reminderLater.onclick = () => closeScheduleReminder(false);
  const reminderOpen = document.getElementById('scheduleReminderOpen');
  if (reminderOpen) reminderOpen.onclick = () => closeScheduleReminder(true);
  const addAnniv = document.getElementById('calendarAddAnniversaryBtn');
  if (addAnniv) addAnniv.onclick = () => calendarOpenAnniversary(null);
  const calendarMemoryBtn = document.getElementById('calendarMemoryBtn');
  if (calendarMemoryBtn) calendarMemoryBtn.onclick = openMemoryBook;
  const backFromMemory = document.getElementById('backFromMemory');
  if (backFromMemory) backFromMemory.onclick = memoryBookClose;
  const memoryPageAdd = document.getElementById('memoryPageAdd');
  if (memoryPageAdd) memoryPageAdd.onclick = () => {
    if (typeof memoryBookOpenTrash === 'function') memoryBookOpenTrash();
  };
  const memoryPageAddInline = document.getElementById('memoryPageAddInline');
  if (memoryPageAddInline) memoryPageAddInline.onclick = () => {
    if (memoryInlineEditingId && typeof memoryInlineAddRow === 'function') memoryInlineAddRow();
    else if (typeof memoryCreateNewPage === 'function') memoryCreateNewPage();
  };
  const memoryDateJump = document.getElementById('memoryDateJump');
  if (memoryDateJump) memoryDateJump.onclick = memoryBookOpenDateMenu;
  const memoryPageLatest = document.getElementById('memoryPageLatest');
  if (memoryPageLatest) memoryPageLatest.onclick = memoryBookLatest;
  document.addEventListener('click', e => {
    const menu = document.getElementById('memoryDateMenu');
    if (!menu || !menu.classList.contains('show')) return;
    if (menu.contains(e.target) ||
        (memoryDateJump && memoryDateJump.contains(e.target)) ||
        (e.target.closest && e.target.closest('#memoryPageAdd'))) return;
    menu.classList.remove('show');
  });
  const memoryPagePrev = document.getElementById('memoryPagePrev');
  if (memoryPagePrev) memoryPagePrev.onclick = () => memoryBookGo(-1);
  const memoryPageNext = document.getElementById('memoryPageNext');
  if (memoryPageNext) memoryPageNext.onclick = () => memoryBookGo(1);
  const memoryDiaryEl = document.getElementById('memoryDiary');
  if (memoryDiaryEl) {
    let touchX = 0;
    let touchY = 0;
    memoryDiaryEl.addEventListener('touchstart', e => {
      if (document.querySelector('.memory-sheet-page.is-editing')) return;
      if (!e.touches || e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    memoryDiaryEl.addEventListener('touchend', e => {
      if (document.querySelector('.memory-sheet-page.is-editing')) return;
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        memoryBookGo(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }
  const memoryDiaryPhoto = document.getElementById('memoryDiaryPhoto');
  const memoryDiaryPhotoBtn = document.getElementById('memoryDiaryPhotoBtn');
  if (memoryDiaryPhoto && memoryDiaryPhotoBtn) {
    memoryDiaryPhotoBtn.onclick = () => memoryDiaryPhoto.click();
    memoryDiaryPhoto.onchange = () => {
      const file = memoryDiaryPhoto.files && memoryDiaryPhoto.files[0];
      if (file) memoryBookReadPhoto(file);
      memoryDiaryPhoto.value = '';
    };
  }
  const memoryDiaryPhotoClear = document.getElementById('memoryDiaryPhotoClear');
  if (memoryDiaryPhotoClear) memoryDiaryPhotoClear.onclick = () => {
    memoryDiaryPhotoDraft = '';
    memoryBookUpdatePhotoPreview();
  };
  const memoryDiaryForm = document.getElementById('memoryDiaryForm');
  const memoryDiaryCancel = document.getElementById('memoryDiaryCancel');
  if (memoryDiaryCancel && memoryDiaryForm) memoryDiaryCancel.onclick = () => {
    memoryDiaryForm.style.display = 'none';
    memoryEditingNoteId = null;
    memoryDiaryPhotoDraft = '';
    memoryBookUpdatePhotoPreview();
  };
  const memoryDiarySave = document.getElementById('memoryDiarySave');
  if (memoryDiarySave && memoryDiaryForm) memoryDiarySave.onclick = () => {
    const titleEl = document.getElementById('memoryDiaryTitle');
    const textEl = document.getElementById('memoryDiaryText');
    const dateEl = document.getElementById('memoryDiaryDate');
    const title = titleEl ? titleEl.value.trim() : '';
    const text = textEl ? textEl.value.trim() : '';
    if (!title && !text) return showToast('先写一点内容');
    const date = (dateEl && dateEl.value) || calendarTodayKey();
    if (memoryEditingNoteId) {
      const list = memoryBookEntries().map(x => x.id === memoryEditingNoteId
        ? Object.assign({}, x, { title: title || '未命名的一页', text, date, image: memoryDiaryPhotoDraft || '' })
        : x);
      memoryBookSave(list);
    } else {
      memoryBookAdd({
        kind: 'note',
        refId: '',
        title: title || '未命名的一页',
        text,
        date,
        emoji: '✎',
        image: memoryDiaryPhotoDraft || ''
      });
    }
    memoryViewMonth = date.slice(0, 7);
    memoryEditingNoteId = null;
    memoryDiaryForm.style.display = 'none';
    if (titleEl) titleEl.value = '';
    if (textEl) textEl.value = '';
    memoryDiaryPhotoDraft = '';
    memoryBookUpdatePhotoPreview();
    memoryBookRender();
  };
  const annivCardEdit = document.getElementById('calendarAnnivCardEdit');
  if (annivCardEdit) annivCardEdit.onclick = () => {
    if (calendarAnnivCardItemId) calendarOpenAnnivCardEditor(calendarAnnivCardItemId, 'calendar');
  };
  const annivCardEditBtn = document.getElementById('anniversaryCardEditBtn');
  if (annivCardEditBtn) annivCardEditBtn.onclick = () => calendarOpenAnnivCardEditor(anniversaryEditingId || null, 'anniversary');
  const annivCardPreviewBtn = document.getElementById('anniversaryCardPreviewBtn');
  if (annivCardPreviewBtn) annivCardPreviewBtn.onclick = calendarToggleAnniversaryInlinePreview;
  const backFromAnnivCard = document.getElementById('backFromAnnivCard');
  if (backFromAnnivCard) backFromAnnivCard.onclick = () => calendarSaveCardEditor(false);
  const annivCardPageSave = document.getElementById('annivCardPageSave');
  if (annivCardPageSave) annivCardPageSave.onclick = () => calendarSaveCardEditor(true);
  const annivCardPreview = document.getElementById('calendarAnnivCardPreview');
  if (annivCardPreview) annivCardPreview.onclick = () => {
    const item = calendarAnniversaries().find(x => x.id === calendarAnnivCardItemId);
    if (item) showAnniversaryPopup(item, true);
  };
  const annivCardCollect = document.getElementById('calendarAnnivCardCollect');
  if (annivCardCollect) annivCardCollect.onclick = () => {
    const item = calendarAnniversaries().find(x => x.id === calendarAnnivCardItemId);
    if (item) memoryBookCollectAnniversary(item);
  };
  const closeAnniv = document.getElementById('closeAnniversaryBtn');
  if (closeAnniv) closeAnniv.onclick = calendarCloseAnniversary;
  const cancelAnniv = document.getElementById('anniversaryCancel');
  if (cancelAnniv) cancelAnniv.onclick = calendarCloseAnniversary;
  const saveAnniv = document.getElementById('anniversarySave');
  if (saveAnniv) saveAnniv.onclick = calendarSaveAnniversary;
  document.querySelectorAll('[data-anniv-kind]').forEach(btn => {
    btn.onclick = () => calendarSetAnniversaryKind(btn.dataset.annivKind);
  });
  ['anniversaryName', 'anniversaryDate', 'anniversaryNote', 'anniversaryPopupFront'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', calendarUpdateAnniversaryLivePreview);
  });
  const annivSpecialEl = document.getElementById('anniversarySpecial');
  if (annivSpecialEl) annivSpecialEl.onchange = () => {
    calendarToggleSpecialFields();
    calendarUpdateAnniversaryLivePreview();
  };
  const bgPick = document.getElementById('anniversaryBgPick');
  const bgUpload = document.getElementById('anniversaryBgUpload');
  if (bgPick && bgUpload) {
    bgPick.onclick = () => bgUpload.click();
    bgUpload.onchange = () => {
      const file = bgUpload.files && bgUpload.files[0];
      if (file) calendarSetAnniversaryBg(file);
      bgUpload.value = '';
    };
  }
  const bgClear = document.getElementById('anniversaryBgClear');
  if (bgClear) bgClear.onclick = () => {
    anniversaryBgDraft = '';
    calendarUpdateAnniversaryBgPreview();
    calendarUpdateAnniversaryLivePreview();
  };
  document.querySelectorAll('[data-anniv-style]').forEach(btn => {
    btn.onclick = () => { anniversaryStyleDraft = btn.dataset.annivStyle || 'paper'; calendarSyncAnniversaryCardPickers(); };
  });
  document.querySelectorAll('[data-anniv-icon]').forEach(btn => {
    btn.onclick = () => {
      anniversaryIconDraft = btn.dataset.annivIcon || '';
      calendarSyncAnniversaryCardPickers();
    };
  });
  document.querySelectorAll('[data-anniv-decor]').forEach(btn => {
    btn.onclick = () => {
      anniversaryDecorDraft = btn.dataset.annivDecor || '';
      calendarSyncAnniversaryCardPickers();
    };
  });
  const annivAssetOpen = document.getElementById('anniversaryAssetOpen');
  if (annivAssetOpen) annivAssetOpen.onclick = () => {
    if (typeof openDecorAssetPicker !== 'function') return;
    openDecorAssetPicker({
      selected: anniversaryAssetDraft,
      allowNone: true,
      onPick: asset => {
        anniversaryAssetDraft = asset ? asset.id : '';
        calendarSyncAnniversaryCardPickers();
      }
    });
  };
  const annivAssetClear = document.getElementById('anniversaryAssetClear');
  if (annivAssetClear) annivAssetClear.onclick = () => {
    anniversaryAssetDraft = '';
    calendarSyncAnniversaryCardPickers();
  };
  const annivCategoryEl = document.getElementById('anniversaryCategory');
  if (annivCategoryEl) annivCategoryEl.onchange = () => {
    const specialEl = document.getElementById('anniversarySpecial');
    if (specialEl && (annivCategoryEl.value === 'birthday' || annivCategoryEl.value === 'together')) {
      specialEl.checked = true;
    }
    calendarToggleSpecialFields();
    calendarUpdateAnniversaryLivePreview();
  };
  const annivPopupFlip = document.getElementById('anniversaryPopupFlip');
  if (annivPopupFlip) annivPopupFlip.onclick = () => anniversaryPopupSetFlip(!anniversaryPopupFlipped);
  const annivPopupClose = document.getElementById('anniversaryPopupClose');
  if (annivPopupClose) annivPopupClose.onclick = () => closeAnniversaryPopup(false);
  const annivPopupGo = document.getElementById('anniversaryPopupGo');
  if (annivPopupGo) annivPopupGo.onclick = () => closeAnniversaryPopup(true);
  const annivShare = document.getElementById('anniversaryPopupShare');
  const annivShareMenu = document.getElementById('annivShareMenu');
  if (annivShare && annivShareMenu) annivShare.onclick = e => {
    e.stopPropagation();
    const open = !annivShareMenu.classList.contains('show');
    annivShareMenu.classList.toggle('show', open);
    annivShare.classList.toggle('is-open', open);
    annivShare.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  if (annivShareMenu) {
    annivShareMenu.onclick = e => {
      const action = e.target.closest('[data-anniv-save-image],[data-anniv-favorite],[data-anniv-memory]');
      if (!action) return;
      e.stopPropagation();
      annivShareMenu.classList.remove('show');
      if (annivShare) { annivShare.classList.remove('is-open'); annivShare.setAttribute('aria-expanded', 'false'); }
      if (action.hasAttribute('data-anniv-save-image')) anniversaryDownloadCard();
      else if (action.hasAttribute('data-anniv-favorite')) anniversaryFavoriteCard();
      else anniversaryToMemory();
    };
  }
  document.addEventListener('click', e => {
    if (!annivShareMenu || !annivShareMenu.classList.contains('show')) return;
    if (annivShareMenu.contains(e.target) || (annivShare && annivShare.contains(e.target))) return;
    annivShareMenu.classList.remove('show');
    if (annivShare) { annivShare.classList.remove('is-open'); annivShare.setAttribute('aria-expanded', 'false'); }
  });
  const detailClose = document.getElementById('annivDetailClose');
  if (detailClose) detailClose.onclick = calendarCloseAnniversaryDetail;
  const detailEdit = document.getElementById('annivDetailEdit');
  if (detailEdit) detailEdit.onclick = calendarEditAnniversaryFromDetail;
  const detailCollect = document.getElementById('annivDetailCollect');
  if (detailCollect) detailCollect.onclick = () => {
    const item = calendarAnniversaries().find(x => x.id === anniversaryDetailId);
    if (item) memoryBookCollectAnniversary(item);
  };
  const coverUploadBtn = document.getElementById('anniversaryCoverUploadBtn');
  const coverUpload = document.getElementById('anniversaryCoverUpload');
  if (coverUploadBtn && coverUpload) {
    coverUploadBtn.onclick = () => coverUpload.click();
    coverUpload.onchange = () => {
      const file = coverUpload.files && coverUpload.files[0];
      if (file) {
        coverCropTarget = 'cover';
        calendarOpenCoverCrop(file);
      }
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
setInterval(calendarAnniversaryChatCheck, 30 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(calendarCheckAnniversaryPopup, 900); });
window.addEventListener('resize', () => setTimeout(calendarSyncInsightHeight, 120));

// 数据管理用
function collectCalendarLocalState() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (key === CALENDAR_POPUP_KEY || key === CALENDAR_REMIND_KEY ||
          key === ANNIVERSARY_POPUP_KEY || key === ANNIVERSARY_REMIND_KEY ||
          key === MEMORY_LAST_SHEET_KEY || key.indexOf('echo_anniversary_chat|') === 0 ||
          key.indexOf('echo_mood_my_remind|') === 0) {
        out[key] = localStorage.getItem(key);
      }
    }
  } catch (e) {}
  return out;
}

function importCalendarLocalState(obj) {
  if (!obj || typeof obj !== 'object') return;
  Object.keys(obj).forEach(key => {
    if (key === CALENDAR_POPUP_KEY || key === CALENDAR_REMIND_KEY ||
        key === ANNIVERSARY_POPUP_KEY || key === ANNIVERSARY_REMIND_KEY ||
        key === MEMORY_LAST_SHEET_KEY || key.indexOf('echo_anniversary_chat|') === 0 ||
        key.indexOf('echo_mood_my_remind|') === 0) {
      try { localStorage.setItem(key, String(obj[key] == null ? '' : obj[key])); } catch (e) {}
    }
  });
}

function exportMemoryBook() {
  return {
    memories: Array.isArray(calendarData.__memories) ? calendarData.__memories : [],
    trash: Array.isArray(calendarData.__memoryTrash) ? calendarData.__memoryTrash : [],
    lastSheet: (() => { try { return localStorage.getItem(MEMORY_LAST_SHEET_KEY) || ''; } catch (e) { return ''; } })()
  };
}

function importMemoryBook(obj) {
  if (!obj) return;
  const source = Array.isArray(obj) ? { memories: obj, trash: [] } : obj;
  calendarData.__memories = Array.isArray(source.memories) ? source.memories : [];
  calendarData.__memoryTrash = Array.isArray(source.trash) ? source.trash : [];
  if (source.lastSheet) {
    try { localStorage.setItem(MEMORY_LAST_SHEET_KEY, String(source.lastSheet)); } catch (e) {}
  }
  calendarSave();
  if (typeof memoryBookRender === 'function') memoryBookRender();
}

function calendarCheckMyMoodReminder() {
  if (document.hidden) return;
  const now = new Date();
  const today = calendarTodayKey();
  const day = calendarEnsureDay(today);
  if (day && day.me && (day.me.mood || day.me.note)) return;
  const mins = now.getHours() * 60 + now.getMinutes();
  const slots = [12, 18, 21, 23];
  for (const slot of slots) {
    const diff = mins - slot * 60;
    if (diff < -10 || diff > 10) continue;
    const key = `echo_mood_my_remind|${today}|${slot}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) {}
    if (typeof sendMyMoodReminderChat === 'function') sendMyMoodReminderChat(today);
    return;
  }
}

setTimeout(calendarCheckMyMoodReminder, 4000);
setInterval(calendarCheckMyMoodReminder, 5 * 60 * 1000);
window.addEventListener('app-revealed', () => setTimeout(calendarCheckMyMoodReminder, 3000), { once: true });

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
window.exportMemoryBook = exportMemoryBook;
window.importMemoryBook = importMemoryBook;
window.importCalendar = importCalendar;
window.clearCalendar = clearCalendar;
window.openCalendarPage = openCalendarPage;
window.calendarOpenScheduleTab = calendarOpenScheduleTab;
window.renderCalendarSchedule = renderCalendarSchedule;
window.calendarOpenDay = calendarOpenDay;
window.maybeShowCalendarPopup = maybeShowCalendarPopup;
window.calendarToday = calendarToday;
window.calendarCheckReminders = calendarCheckReminders;
window.calendarCheckSharedCompletion = calendarCheckSharedCompletion;
window.calendarReminderPreview = calendarReminderPreview;
window.calendarCheckAnniversaryPopup = calendarCheckAnniversaryPopup;
window.calendarCheckAnniversaryReminders = calendarCheckAnniversaryReminders;
window.calendarAnniversaryRemind = calendarAnniversaryRemind;
window.calendarAnniversaryPreview = calendarAnniversaryPreview;
