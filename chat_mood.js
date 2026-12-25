// ===== 情绪池：他此刻的状态，做成一个小气泡挂在最新一条消息下面 =====
// 15 档情绪数据在 mood_pools.js；这里只负责抽签、权重、事件和渲染。
// 第一格永远是情绪，第二、三格是进一步状态 / 通用补充 / 另一条情绪。

// ===== 每日情绪计数：只存每天每档出现次数，不记录事件流 =====
// 一天最多 32 个整数，保留 120 天；不跑定时器，只在情绪气泡真正出现/切换时 +1。
const MOOD_DAILY_KEY = 'echo_mood_daily';
const MOOD_DAILY_KEEP_DAYS = 120;
let moodDailyData = null;
let moodDailySaveTimer = null;

function moodDayKey(date) {
  const d = date || new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function moodDailyStore() {
  if (moodDailyData) return moodDailyData;
  let data = {};
  try {
    const raw = JSON.parse(localStorage.getItem(MOOD_DAILY_KEY));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) data = raw;
  } catch (e) {}
  moodDailyData = data;
  return data;
}

function moodDailyPrune(data) {
  const cutoff = moodDayKey(new Date(Date.now() - MOOD_DAILY_KEEP_DAYS * 86400000));
  Object.keys(data).forEach(k => { if (k < cutoff) delete data[k]; });
}

function moodDailyFlush() {
  if (moodDailySaveTimer) { clearTimeout(moodDailySaveTimer); moodDailySaveTimer = null; }
  if (!moodDailyData) return;
  moodDailyPrune(moodDailyData);
  try { localStorage.setItem(MOOD_DAILY_KEY, JSON.stringify(moodDailyData)); } catch (e) {}
}

function moodDailySaveSoon() {
  if (moodDailySaveTimer) return;
  moodDailySaveTimer = setTimeout(moodDailyFlush, 1500);
}

// 记录这次情绪变化大概是被什么触发的，只在计数里多存一个来源。
let moodSourceHint = 'chat';
function moodSetSource(source) { moodSourceHint = source || 'chat'; }

function moodDailyCount(tier, source) {
  if (!tier || typeof MOOD_POOLS === 'undefined' || !MOOD_POOLS[tier]) return;
  const key = moodDayKey(new Date());
  const data = moodDailyStore();
  const day = data[key] || (data[key] = {});
  day[tier] = (day[tier] || 0) + 1;
  const src = source || moodSourceHint || 'chat';
  if (!day._src || typeof day._src !== 'object') day._src = {};
  if (!day._src[tier] || typeof day._src[tier] !== 'object') day._src[tier] = {};
  day._src[tier][src] = (day._src[tier][src] || 0) + 1;
  moodDailySaveSoon();
}

function moodDailyGet(key) {
  const day = moodDailyStore()[key];
  return day && typeof day === 'object' ? Object.assign({}, day) : null;
}

function exportMoodDaily() {
  const data = moodDailyStore();
  moodDailyPrune(data);
  return data;
}

function importMoodDaily(obj) {
  const data = {};
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    Object.keys(obj).forEach(key => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !obj[key] || typeof obj[key] !== 'object') return;
      const day = {};
      Object.keys(obj[key]).forEach(tier => {
        if (typeof MOOD_POOLS === 'undefined' || !MOOD_POOLS[tier]) return;
        const n = Math.floor(Number(obj[key][tier]));
        if (n > 0) day[tier] = n;
      });
      if (Object.keys(day).length) data[key] = day;
    });
  }
  moodDailyData = data;
  moodDailyPrune(moodDailyData);
  try { localStorage.setItem(MOOD_DAILY_KEY, JSON.stringify(moodDailyData)); } catch (e) {}
}

window.moodDailyGet = moodDailyGet;
window.moodDailyFlush = moodDailyFlush;
window.exportMoodDaily = exportMoodDaily;
window.importMoodDaily = importMoodDaily;
window.addEventListener('pagehide', moodDailyFlush);
document.addEventListener('visibilitychange', () => { if (document.hidden) moodDailyFlush(); });

// 消息里的情绪关键词。先匹配到什么就用什么。
const MOOD_SENTIMENT = [
  {
    tier: 'intimate',
    pairs: [['心跳', '快了'], ['耳热', '想靠近']],
    words: ['亲亲', '抱抱', '想抱', '想亲', '吻', '贴贴', '想要你', '赖着你', '爱你', '阿昀', '小霏', '宝宝', '宝贝', '老公', '男朋友', '牵手', '抱一下', '亲一下', '牵着你', '蹭蹭', '靠着你'],
    emoji: /[😘💋💕💗💞🥰]/
  },
  {
    tier: 'jealous',
    pairs: [['泛酸', '装没事'], ['吃醋', '不说']],
    words: ['吃醋', '嫉妒', '她是谁', '那个女生', '谁啊', '凭什么', '谁发的'],
    emoji: /[😒😑🙄]/
  },
  {
    tier: 'happy',
    pairs: [['开心', '在线'], ['雀跃', '看你聊天'], ['满足', '偷笑']],
    words: ['开心', '高兴', '哈哈', '嘿嘿', '嘿嘿嘿', '嘻嘻', '太好了', '好耶', '快乐', '舒服', '幸福', '喜欢你', '想你', '么么', '好棒', '满意', '可爱'],
    emoji: /[😀😁😄😊😆🥰😍🤗😘💕❤🥳✨]/
  },
  {
    tier: 'excited',
    pairs: [['激动', '想见你'], ['兴奋', '睡不着']],
    words: ['好想见你', '激动', '兴奋', '等不及', '期待', '好期待', '终于'],
    emoji: /[🤩😆🥳]/
  },
  {
    tier: 'anxiety',
    pairs: [['焦虑', '睡不着'], ['焦躁', '静不下来'], ['心神不宁', '想太多']],
    words: ['焦虑', '压力', '熬夜', '睡不着', '失眠', '心神不宁', '静不下来', '紧张', '害怕', '担心', '慌', '来不及', '怎么办'],
    emoji: /[😟😖😵‍💫😰😨]/
  },
  {
    tier: 'sleepy',
    pairs: [['困倦', '揉眼睛'], ['发困', '打了个哈欠'], ['困', '想睡']],
    words: ['好困', '困了', '困死', '想睡', '睡觉', '晚安', '没睡醒', '打哈欠', '困成狗', '眯一会', '要睡了', '睡觉了', '失眠'],
    emoji: /[😴🥱😪]/
  },
  {
    tier: 'playful',
    pairs: [['手痒', '想逗你'], ['坏笑', '打什么主意'], ['想闹', '等你接招']],
    words: ['无聊', '陪我玩', '陪我', '一起玩', '打游戏', '逗你', '逗你的', '开玩笑', '玩吗', '出来玩', '在干嘛'],
    emoji: /[😜🤪😏]/
  },
  {
    tier: 'thoughtful',
    pairs: [['惦记', '你在干嘛'], ['走神', '想起你'], ['出神', '盯着聊天框']],
    words: ['忙吗', '注意安全', '早点睡', '早点休息', '什么时候回来', '到家了吗', '到家说一声', '吃了吗', '多喝水', '盖好被子', '别着凉', '带伞', '路上小心'],
    emoji: /[💭🤔]/
  },
  {
    tier: 'sad',
    pairs: [['低落', '安静'], ['委屈', '想被哄'], ['难过', '不说话']],
    words: ['难过', '伤心', '委屈', '想哭', '掉眼泪', '哭了', '好累', '心累', '疲惫', '失望', '孤独', '无助', '崩溃', '破防', '难受', '不开心', '不高兴', '不快乐', '好emo', 'emo了', '不想说话', '低落'],
    emoji: /[😭😢🥺😞😔😣💔]/
  },
  {
    tier: 'irritated',
    pairs: [['烦躁', '不想说话'], ['生气', '别惹我']],
    words: ['着急', '急死', '快点', '怎么还不', '生气', '讨厌', '气死', '气炸', '不理你', '烦死了', '好烦', '烦人', '无语', '服了', '受不了', '别烦我', '哼'],
    emoji: /[😤😡🤬😠]/
  }
];
// 说这几句的时候，大概率不是真的没事
const MOOD_DENIAL_WORDS = ['没事', '还好', '没关系', '随便', '算了吧', '不想说', '无所谓'];

let moodSlotEl = null;
let moodTier = null;
let moodPair = null;
let moodShownAt = 0;
let moodEvent = null; // { tier, pair, until, kind }
let moodBootReady = false; // 启动页完全退出前不画情绪，避免动画被启动页吃掉

// ===== 久别回来：记录上次在线时间 =====
const MOOD_SEEN_KEY = 'echo_mood_seen_at';
const MOOD_RETURN_KEY = 'echo_mood_return_at';

function readMoodStamp(key) {
  try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; }
}
function writeMoodStamp(key, v) {
  try { localStorage.setItem(key, String(v)); } catch (e) {}
}
const moodSeenAtBoot = readMoodStamp(MOOD_SEEN_KEY);
function markMoodSeen() { writeMoodStamp(MOOD_SEEN_KEY, Date.now()); }

// ===== 临时热度：事件把某个情绪顶上去，随后按剩余时间衰减 =====
const moodBoosts = {}; // tier -> { mul, start, until }

function boostMood(tier, mul, ms) {
  if (!MOOD_POOLS[tier]) return;
  const now = Date.now();
  const dur = ms || 5 * 60000;
  const capped = Math.min(8, Math.max(1, mul));
  const old = moodBoosts[tier];
  if (old && old.until > now) {
    old.mul = Math.min(8, Math.max(old.mul, capped));
    old.until = Math.max(old.until, now + dur);
    old.start = now;
  } else {
    moodBoosts[tier] = { mul: capped, start: now, until: now + dur };
  }
  refreshMood(true);
}

// 共同行程完成后用：平静及以上的正向情绪一起加权，不立刻强制切换。
const MOOD_POSITIVE_TIERS = [
  'intimate', 'touched', 'excited', 'happy', 'lovesick', 'clingy', 'shy', 'soft',
  'proud', 'playful', 'eager', 'waiting', 'lonely', 'amused', 'relieved', 'content', 'calm'
];

function boostPositiveMoods(mul, ms) {
  MOOD_POSITIVE_TIERS.forEach(tier => boostMoodQuiet(tier, mul || 1.15, ms || 15 * 60000));
}
window.boostPositiveMoods = boostPositiveMoods;

// 只加权重，不立刻刷新当前情绪；给“拒绝游戏邀请”这类场景用。
function boostMoodQuiet(tier, mul, ms) {
  if (!MOOD_POOLS[tier]) return;
  const now = Date.now();
  const dur = ms || 5 * 60000;
  const capped = Math.min(8, Math.max(1, mul));
  const old = moodBoosts[tier];
  if (old && old.until > now) {
    old.mul = Math.min(8, Math.max(old.mul, capped));
    old.until = Math.max(old.until, now + dur);
    old.start = now;
  } else {
    moodBoosts[tier] = { mul: capped, start: now, until: now + dur };
  }
}

const MOOD_JEALOUS_WORDS = ['吃醋', '嫉妒', '占有', '泛酸', '醋'];
const MOOD_INTIMATE_WORDS = ['亲密', '亲亲', '亲吻', '拥抱', '抱抱', '贴贴', '暧昧', '性爱', 'sex', '🍎', '性'];

// 他随机抽到字卡时调用：看这张卡的标签和内容
function boostMoodFromCard(card) {
  if (!card) return;
  moodSetSource('card');
  let tagName = '';
  if (card.tagId && typeof tags !== 'undefined') {
    const t = tags.find(x => x && x.id === card.tagId);
    if (t) tagName = t.name || '';
  }
  const text = String((card.val || '') + ' ' + tagName);
  if (MOOD_JEALOUS_WORDS.some(w => text.indexOf(w) >= 0)) {
    boostMood('jealous', 4, 5 * 60000);
  }
  if (MOOD_INTIMATE_WORDS.some(w => text.indexOf(w) >= 0)) {
    boostMood('intimate', 3, 3 * 60000);
    boostMood('excited', 1.5, 3 * 60000);
  }
}

// 点开他推荐的歌播放：正向情绪短暂升高。
function moodAfterRecommendPlay() {
  if (chatSettings.moodEnabled === false) return;
  moodSetSource('music');
  if (Math.random() < 0.8) {
    boostMood('happy', 2.3, 4 * 60000);
    boostMood('intimate', 1.5, 4 * 60000);
    boostMood('excited', 1.2, 4 * 60000);
  }
}

// 位置语义：靠近、忙碌、日常休息会分别影响不同的情绪强度。
function boostMoodFromLocation(text) {
  const t = String(text || '');
  if (!t) return;
  moodSetSource('location');
  if (/在你身边|来找你|飞奔|马上到|楼下|门口|接你/.test(t)) {
    boostMood('intimate', 2.4, 3 * 60000);
    boostMood('happy', 1.5, 3 * 60000);
    return;
  }
  if (/在忙|工作|加班|开会|外出|出差|赶路/.test(t)) {
    boostMood('waiting', 1.2, 3 * 60000);
    boostMood('thoughtful', 1.0, 3 * 60000);
    return;
  }
  if (/在家|休息|睡|吃饭|奶茶|咖啡|超市|散步|公园/.test(t)) {
    boostMood('calm', 1.3, 2 * 60000);
    boostMood('happy', 0.9, 2 * 60000);
    return;
  }
  if (Math.random() < 0.35) boostMood('calm', 1.3, 2 * 60000);
}

// 金额/价位越高，拆开时的正向情绪越强；红包的彩蛋金额再额外加一点。
const MOOD_LUCKY_AMOUNTS = [
  5.2, 6.66, 8.88, 9.99, 13.14, 52, 66, 88, 99, 100, 200,
  520, 521, 666, 710, 888, 999, 1000, 1112, 1314, 2000,
  5200, 8888, 9999, 13140, 52000
];
function moodMoneyStrength(amount) {
  const v = Math.abs(Number(amount) || 0);
  if (v < 50) return 1;
  if (v < 200) return 1.35;
  if (v < 1000) return 1.8;
  if (v < 5000) return 2.4;
  return 3;
}
function isLuckyMoodAmount(amount) {
  const v = Math.abs(Number(amount) || 0);
  return MOOD_LUCKY_AMOUNTS.some(x => Math.abs(x - v) < 0.01);
}
function moodGiftStrength(price) {
  const v = Math.abs(Number(price) || 0);
  if (v < 50) return 1;
  if (v < 300) return 1.5;
  if (v < 1000) return 2;
  if (v < 3000) return 2.6;
  return 3.2;
}

function applyMoodBoosts(w) {
  const now = Date.now();
  for (const tier in moodBoosts) {
    const b = moodBoosts[tier];
    if (!b || b.until <= now) { delete moodBoosts[tier]; continue; }
    const span = Math.max(1, b.until - (b.start || b.until));
    const remain = Math.max(0, Math.min(1, (b.until - now) / span));
    const factor = 1 + (b.mul - 1) * remain;
    w[tier] = (typeof w[tier] === 'number' ? w[tier] : 2) * factor;
  }
  return w;
}

function lastRealMsg() {
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (m && m.role && m.role !== 'system') return m;
  }
  return null;
}

// 他发来但还没被处理的特殊卡片：红包、礼物、互动、一起听、选择
function unopenedCardFromHim() {
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || m.role !== 'other' || !m.content) continue;
    if (m.type === 'choice') {
      if (!m.content.chosen || !m.content.chosen.length) return m;
      continue;
    }
    if (m.type === 'redpacket' || m.type === 'gift' || m.type === 'interact' || m.type === 'musicinvite') {
      if (!m.content.isOpened) return m;
    }
  }
  return null;
}

// 我发出去、还没被回应的互动 / 一起听 / 选择卡：等待和期待会略升高。
function pendingCardFromMe() {
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (!m || m.role !== 'me' || !m.content) continue;
    if (m.type === 'choice') {
      if (!m.content.chosen || !m.content.chosen.length) return m;
      continue;
    }
    if (m.type === 'interact' || m.type === 'musicinvite') {
      if (!m.content.isOpened) return m;
    }
  }
  return null;
}

// ===== 权重：基础权重 + 临时热度 + 衰减 =====
function periodMoodActiveToday() {
  try {
    if (typeof calendarData === 'undefined' || typeof calendarTodayKey !== 'function') return false;
    const day = calendarData[calendarTodayKey()];
    return !!(day && day.me && day.me.period);
  } catch (e) {
    return false;
  }
}

// 低频脆弱：一天最多一次，强度随时长慢慢退；不会一下子恢复正常。
const MOOD_LOW_KEY = 'echo_mood_low_state';
let moodLowCache = null;

function moodLowState() {
  if (moodLowCache) return moodLowCache;
  try {
    const raw = JSON.parse(localStorage.getItem(MOOD_LOW_KEY));
    if (raw && typeof raw === 'object') moodLowCache = raw;
  } catch (e) {}
  if (!moodLowCache) moodLowCache = {};
  return moodLowCache;
}

function moodLowSave() {
  try { localStorage.setItem(MOOD_LOW_KEY, JSON.stringify(moodLowCache || {})); } catch (e) {}
}

// 返回 0～1 的脆弱强度；0 表示今天正常。
function moodLowFactor() {
  const st = moodLowState();
  const today = moodDayKey();
  const now = Date.now();
  if (st.date !== today) {
    st.date = today;
    st.start = 0;
    st.strength = 0;
    st.rolled = false;
    st.lastRoll = 0;
    moodLowSave();
  }
  if (!st.rolled) {
    st.rolled = true;
    let chance = 0.03;
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 3) chance += 0.05;
    try {
      const key = (typeof calendarTodayKey === 'function') ? calendarTodayKey() : '';
      const w = key && calendarData[key] && calendarData[key].weather;
      if (w && /雨|阴/.test(String(w.label || ''))) chance += 0.03;
    } catch (e) {}
    if (Math.random() < chance) {
      st.start = now;
      st.strength = (hour >= 0 && hour < 3) ? 0.7 : 1;
      st.lastRoll = now;
      moodLowSave();
    }
  }
  if (!st.start) return 0;
  const hours = (now - st.start) / 3600000;
  // 前 3 小时不退；之后每小时有越来越高的概率恢复，最多持续 10 小时。
  if (hours > 3 && now - (st.lastRoll || 0) > 3600000) {
    st.lastRoll = now;
    const p = Math.min(0.45, (hours - 2) * 0.06);
    if (Math.random() < p || hours > 10) {
      st.start = 0;
      st.strength = 0;
      moodLowSave();
      return 0;
    }
    moodLowSave();
  }
  const decay = Math.max(0, 1 - hours / 10);
  return Math.max(0, Math.min(1, (st.strength || 1) * decay));
}

function moodWeights() {
  const now = Date.now();
  const w = Object.assign({}, MOOD_BASE_WEIGHTS);
  if (periodMoodActiveToday()) {
    w.soft += 4;
    w.touched += 3;
    w.thoughtful += 3;
    w.anxious += 2;
    w.calm += 2;
  }

  // 未处理的卡片：等待、不安、吃醋上升，但平静不会被完全压掉
  const card = unopenedCardFromHim();
  if (card) {
    const waited = now - (card.time || now);
    const pressure = waited < 30000 ? 0.6 : (waited < 60000 ? 1 : (waited < 180000 ? 1.4 : 1.8));
    w.waiting += 7 * pressure;
    w.anxious += 5 * pressure;
    w.jealous += 3 * pressure;
    w.calm = Math.max(10, w.calm - 4 * pressure);
    if (card.type === 'interact') {
      w.sad += 2.2 * pressure;
      w.restrained += 1.2 * pressure;
    }
  }

  // 我发出的互动、邀请或选择卡还没被回应：期待/不安轻微上升。
  const minePending = pendingCardFromMe();
  const mineWait = minePending ? now - (minePending.time || now) : 0;
  if (minePending && mineWait < 5 * 60000) {
    const pressure = mineWait < 15000 ? 0.5 : (mineWait < 45000 ? 0.9 : 1.3);
    w.waiting += 4 * pressure;
    w.anxious += 2.5 * pressure;
    w.calm = Math.max(10, w.calm - 2 * pressure);
  }

  const last = lastRealMsg();
  const since = Math.max(lastInteractionTime || 0, last ? (last.time || 0) : 0);
  const idle = now - since;
  const patience = Math.max(60000, (chatSettings.replyDelay || 0.5) * 60000 * 1.5);
  const hisLast = !!last && last.role === 'other';

  if (hisLast) {
    if (idle < 25000) {
      w.waiting += 4; w.anxious += 3; w.happy += 2;
    } else if (idle < patience) {
      w.waiting += 8; w.anxious += 6; w.jealous += 3;
      w.calm = Math.max(12, w.calm - 3);
    } else if (idle < 5 * 60000) {
      w.waiting += 6; w.anxious += 8; w.jealous += 3; w.thoughtful += 2;
      w.calm = Math.max(12, w.calm - 2);
    } else if (idle < 15 * 60000) {
      w.waiting += 3; w.anxious += 4; w.thoughtful += 4;
      w.calm += 3;
    } else {
      // 久了会平静，但等待/惦记保留，不会归零
      w.waiting += 2; w.thoughtful += 5; w.calm += 8;
    }
  } else {
    w.calm += 2; w.happy += 2;
  }

  applyMoodBoosts(w);
  // 低频脆弱：有原因或偶尔没来由的低落，强度随时间退。
  const low = moodLowFactor();
  if (low > 0) {
    w.vulnerable += 5 * low;
    w.sleepy += 3 * low;
    w.soft += 3 * low;
    w.thoughtful += 2 * low;
    w.lonely += 1.5 * low;
    w.calm = Math.max(8, w.calm - 3 * low);
    w.happy = Math.max(2, w.happy - 2 * low);
  }
  // 平静永远不压过一切
  if (w.calm > 32) w.calm = 32;
  if (w.waiting < 2) w.waiting = 2;
  return w;
}

function pickMoodTier(w) {
  let total = 0;
  for (const k in w) total += w[k];
  if (total <= 0) return 'calm';
  let r = Math.random() * total;
  for (const k in w) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'calm';
}

function pickFrom(list) { return list[Math.floor(Math.random() * list.length)]; }

// ===== 情绪路径：第一格情绪，第二、三格按分支生成 =====
const MOOD_REPEAT_PLUS_CHANCE = 0.04;  // 字面重复 开心+
const MOOD_EMOJI_CHANCE = 0.12;        // 第三格换成 emoji

function pickOtherTier(source, excludes) {
  const blocked = new Set(Array.isArray(excludes) ? excludes : [excludes]);
  blocked.add(source);
  const keys = Object.keys(MOOD_POOLS).filter(k => !blocked.has(k));
  if (!keys.length) return 'calm';
  const map = MOOD_TRANSITIONS[source] || {};
  let total = 0;
  const weights = keys.map(k => {
    const v = typeof map[k] === 'number' ? map[k] : 0.45;
    total += v;
    return v;
  });
  let r = Math.random() * total;
  for (let i = 0; i < keys.length; i++) {
    r -= weights[i];
    if (r <= 0) return keys[i];
  }
  return keys[keys.length - 1];
}

function pickMoodDepth() {
  const r = Math.random();
  if (r < 0.30) return 1;
  if (r < 0.70) return 2;
  return 3;
}

function buildMoodParts(tier, opts) {
  const options = opts || {};
  const pool = MOOD_POOLS[tier] || MOOD_POOLS.calm;
  const depth = options.depth || pickMoodDepth();
  const first = pickFrom(pool.first) || '平静';
  const parts = [first];
  let secondSame = false;
  let secondTier = null;
  let repeatBase = '';

  // 刷新不一定三层都有：先决定这次要显示 1 / 2 / 3 段
  if (depth === 1) return parts;

  // 第二格
  const r2 = Math.random();
  if (r2 < 0.45) {
    secondSame = true;
    if (Math.random() < MOOD_REPEAT_PLUS_CHANCE) {
      repeatBase = first;
      parts.push(first + '+');
    } else {
      parts.push(pickFrom(pool.second));
    }
  } else if (r2 < 0.75) {
    parts.push(pickFrom(MOOD_SUPPLEMENTS));
  } else if (r2 < 0.90) {
    secondTier = pickOtherTier(tier);
    parts.push(pickFrom(MOOD_POOLS[secondTier].first));
  } else if (!options.refreshed) {
    let newTier = pickMoodTier(moodWeights());
    if (newTier === tier) newTier = pickOtherTier(tier);
    return buildMoodParts(newTier, { refreshed: true, depth: pickMoodDepth() });
  } else {
    parts.push(pickFrom(MOOD_SUPPLEMENTS));
  }

  if (depth === 2) return parts;

  // 第三格
  const r3 = Math.random();
  let thirdTier = null;
  if (secondSame) {
    if (r3 < 0.50) {
      if (repeatBase && Math.random() < 0.45) parts.push(repeatBase + '++');
      else parts.push(pickFrom(pool.third));
    } else if (r3 < 0.75) {
      parts.push(pickFrom(MOOD_SUPPLEMENTS));
    } else if (r3 < 0.95) {
      thirdTier = pickOtherTier(tier);
      parts.push(pickFrom(MOOD_POOLS[thirdTier].first));
    }
  } else if (secondTier) {
    if (r3 < 0.55) {
      parts.push(pickFrom(MOOD_POOLS[secondTier].second));
    } else if (r3 < 0.75) {
      parts.push(pickFrom(MOOD_SUPPLEMENTS));
    } else if (r3 < 0.90) {
      thirdTier = pickOtherTier(secondTier, [tier]);
      parts.push(pickFrom(MOOD_POOLS[thirdTier].first));
    }
  } else {
    if (r3 < 0.55) parts.push(pickFrom(pool.third));
    else if (r3 < 0.80) parts.push(pickFrom(MOOD_SUPPLEMENTS));
  }

  // emoji 只作为第三格候补，不绑定字面重复
  if (parts.length >= 2 && Math.random() < MOOD_EMOJI_CHANCE) {
    const emojiTier = thirdTier || secondTier || tier;
    const emojiPool = (MOOD_POOLS[emojiTier] || pool).emoji || [];
    if (emojiPool.length) {
      const em = pickFrom(emojiPool);
      if (parts.length >= 3) parts[2] = em;
      else parts.push(em);
    }
  }
  return parts;
}

function tierOfFirstText(text) {
  for (const k in MOOD_POOLS) {
    if (MOOD_POOLS[k].first.includes(text)) return k;
  }
  return null;
}

// 待机时给已有情绪加一格：只追加，不重画前面的内容
function nextMoodPart(tier, parts) {
  const pool = MOOD_POOLS[tier];
  if (!pool || !parts || parts.length >= 3) return null;
  if (parts.length === 1) {
    const r = Math.random();
    if (r < 0.45) {
      const first = parts[0];
      return Math.random() < MOOD_REPEAT_PLUS_CHANCE ? first + '+' : pickFrom(pool.second);
    }
    if (r < 0.75) return pickFrom(MOOD_SUPPLEMENTS);
    return pickFrom(MOOD_POOLS[pickOtherTier(tier)].first);
  }

  const p2 = parts[1];
  const base = p2.replace(/\+{1,2}$/, '');
  if (/\+{1,2}$/.test(p2)) {
    const r = Math.random();
    if (r < 0.45) return p2.endsWith('++') ? pickFrom(pool.third) : base + '++';
    if (r < 0.80) return pickFrom(pool.third);
    return pickFrom(MOOD_POOLS[pickOtherTier(tier)].first);
  }
  if (pool.second.includes(p2) || pool.third.includes(p2)) {
    const r = Math.random();
    if (r < 0.50) return pickFrom(pool.third);
    if (r < 0.75) return pickFrom(MOOD_SUPPLEMENTS);
    return pickFrom(MOOD_POOLS[pickOtherTier(tier)].first);
  }
  if (MOOD_SUPPLEMENTS.includes(p2)) {
    const r = Math.random();
    if (r < 0.55) return pickFrom(pool.third);
    if (r < 0.80) return pickFrom(MOOD_SUPPLEMENTS);
    return null;
  }
  const otherTier = tierOfFirstText(p2);
  if (otherTier) {
    const r = Math.random();
    if (r < 0.55) return pickFrom(MOOD_POOLS[otherTier].second);
    if (r < 0.75) return pickFrom(MOOD_SUPPLEMENTS);
    return pickFrom(MOOD_POOLS[pickOtherTier(otherTier, [tier])].first);
  }
  return Math.random() < 0.55 ? pickFrom(pool.third) : null;
}

function appendMoodPart(part) {
  const slot = ensureMoodSlot();
  const b = slot && slot.querySelector('.mood-bubble');
  if (!b || !part) return false;
  // 升档只追加新段：整颗气泡横向“长出来”，新段单独弹入，颜色保持不变。
  b.querySelectorAll('.mood-new').forEach(el => el.classList.remove('mood-new'));
  b.insertAdjacentHTML('beforeend', `<span class="mood-sep">|</span>` + moodPartHTML(part));
  let added = [];
  let last = b.lastElementChild;
  if (last && last.classList.contains('mood-anim')) {
    added.push(last);
    last = last.previousElementSibling;
  }
  if (last && last.classList.contains('mood-part')) added.push(last);
  const sep = last && last.previousElementSibling;
  if (sep && sep.classList.contains('mood-sep')) added.push(sep);
  added.forEach(el => el.classList.add('mood-new'));
  b.classList.remove('mood-pop', 'mood-switch', 'mood-upgrade');
  void b.offsetWidth;
  b.classList.add('mood-upgrade');
  placeMoodSlot(slot);
  scheduleMoodSync();
  return true;
}

// ===== 事件：通话 / 消息情绪，短暂压过概率 =====
function pushMoodEvent(tier, pair, ms, kind) {
  if (chatSettings.moodEnabled === false) return;
  moodEvent = {
    tier,
    pair: pair || buildMoodParts(tier),
    until: Date.now() + (ms || 180000),
    kind: kind || 'chat'
  };
  refreshMood(true);
}

function activeMoodEvent() {
  if (moodEvent && moodEvent.until <= Date.now()) { moodEvent = null; moodTier = null; }
  return moodEvent;
}

// 我说话时他的反应（只是有可能，不代表一定）
const MY_MOOD_REACTION = {
  happy:      { tier: 'happy',      pairs: [['开心', '被你感染'], ['放心', '看你开心'], ['雀跃', '跟着你一起开心'], ['心情好', '嘴角压不住'], ['满足', '听你说话就开心']] },
  excited:    { tier: 'excited',    pairs: [['激动', '被你说得'], ['坐不住', '等你继续说'], ['精神了', '被你说得']] },
  intimate:   { tier: 'intimate',   pairs: [['心跳', '快了'], ['耳热', '被你撩到'], ['心软', '想抱你'], ['脸热', '被你叫到'], ['想靠近', '想牵你的手'], ['心跳', '漏了一拍']] },
  jealous:    { tier: 'jealous',    pairs: [['泛酸', '不承认'], ['吃味', '假装不在意'], ['闷闷的', '等你解释']] },
  sad:        { tier: 'waiting',    pairs: [['担心', '想哄你'], ['心疼', '不知道怎么哄'], ['坐不住', '想马上到你身边'], ['心疼', '看你难过我也难受']] },
  irritated:  { tier: 'restrained', pairs: [['忍着', '不跟你吵'], ['忍着', '先深呼吸'], ['闷着', '不跟你计较']] },
  anxious:    { tier: 'waiting',    pairs: [['忐忑', '怕你生气'], ['小心', '在哄你'], ['不安', '怕自己说错话']] },
  anxiety:    { tier: 'waiting',    pairs: [['担心', '想让你放松'], ['心疼', '别熬太晚'], ['担心', '你别一个人扛着'], ['心疼', '想替你分担']] },
  sleepy:     { tier: 'sleepy',     pairs: [['困倦', '听你声音就犯困'], ['打哈欠', '被你传染'], ['软绵绵', '想靠着你睡']] },
  playful:    { tier: 'playful',    pairs: [['手痒', '想逗你'], ['坏笑', '陪你闹'], ['想闹', '等你接招'], ['精神了', '想跟你玩']] },
  thoughtful: { tier: 'thoughtful', pairs: [['心里暖暖的', '被惦记'], ['惦记', '你到家了吗'], ['走神', '想着你刚才的话'], ['出神', '在等你的消息']] }
};

// 命中关键词，但前面紧挨着否定词（不开心 / 没生气 / 不困 / 别担心）就不算。
// “特别开心”里的“别”不是否定，单独放过。
function moodWordHit(t, w) {
  if (!w) return false;
  let from = 0;
  while (true) {
    const i = t.indexOf(w, from);
    if (i < 0) return false;
    const before = t.slice(Math.max(0, i - 4), i);
    const notNeg = /(?:特别|分别|告别|区别)$/.test(before);
    const negated = !notNeg && /(?:不|没|别|未)$/.test(before)
      || /(?:不太|不怎么|不是很|不是|没有|并不|毫不|从不|不再|不用)$/.test(before);
    if (!negated) return true;
    from = i + w.length;
  }
}

// 读一句话的情绪。关键词只是"可能"代表心情，所以每次都要掷一次骰子。
function analyzeMoodFromText(text, fromMe) {
  const t = String(text || '');
  if (!t) return;
  const denial = MOOD_DENIAL_WORDS.some(w => t.indexOf(w) >= 0);
  // 同一个词可能同时属于几种情绪（比如“失眠”既是焦虑也是困），
  // 命中多种时随机挑一种，不让排在前面的永远盖住后面的。
  const hits = MOOD_SENTIMENT.filter(s => s.words.some(w => moodWordHit(t, w)) || (s.emoji && s.emoji.test(t)));
  const hit = hits.length ? hits[Math.floor(Math.random() * hits.length)] : null;

  if (fromMe) {
    // 我说"没事"，他可能会多想，但不是每次都当真
    if (denial && Math.random() < 0.45) {
      pushMoodEvent('anxious', ['不安', '是不是我说错话'], 2 * 60000);
      return;
    }
    if (!hit) return;
    // 我发个哭脸也可能只是开玩笑，所以他只有四成会跟着担心
    if (Math.random() > 0.4) return;
    const react = MY_MOOD_REACTION[hit.tier];
    if (!react) return;
    pushMoodEvent(react.tier, pickFrom(react.pairs), 2.5 * 60000);
    return;
  }

  // 他说话：口是心非
  if (denial && Math.random() < 0.55) {
    pushMoodEvent('restrained', ['嘴硬', '其实在意'], 3 * 60000);
    return;
  }
  if (!hit) return;
  // 关键词命中也只是"更可能"变，可能只是随口一说或者开玩笑
  if (Math.random() > 0.55) return;
  // 少量例外：嘴上开心，心里却拧着
  if (Math.random() < 0.12) {
    pushMoodEvent('restrained', ['嘴硬', '不太开心'], 2 * 60000);
    return;
  }
  pushMoodEvent(hit.tier, pickFrom(hit.pairs), 2.5 * 60000);
}

// ===== 一条消息 / 一次互动对心情的影响 =====
function moodEmojiOnly(text) {
  if (!text) return false;
  try {
    return /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}‍️\s]+$/u.test(text)
      && /[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(text);
  } catch (e) { return false; }
}

// 网络差/离线时连发消息：等待和焦虑会随着消息数量上升。
function noteBadConnectionMessages() {
  const offline = typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线';
  const slow = typeof getOtherNetworkMode === 'function' && getOtherNetworkMode() === '2G';
  if (!offline && !slow) return;
  const n = (typeof countMyMessageStreak === 'function') ? countMyMessageStreak() : 0;
  if (!n) return;
  window.__badConnectionMoodPending = true;
  const base = offline ? 1.1 : 0.7;
  boostMood('anxious', Math.min(6, base + n * 0.72), 10 * 60000);
  boostMood('waiting', Math.min(5, 0.4 + n * 0.58), 10 * 60000);
  if (n >= 4) boostMood('sad', Math.min(2.6, 0.8 + n * 0.18), 8 * 60000);
  if (offline && n >= 3) boostMood('restrained', 1.15, 7 * 60000);
}

// 离线回来：连着发了几条，决定他回来时更偏等待、担心还是慌。
function moodAfterOfflineReturn(count) {
  if (!count || chatSettings.moodEnabled === false) return;
  let tier = 'waiting';
  let pair;
  if (count >= 5) {
    tier = 'anxious';
    pair = pickFrom([
      ['焦急', '怎么发了这么多'],
      ['担心', '是不是出什么事了'],
      ['慌', '我刚刚没看到']
    ]);
    boostMood('anxious', 3.4, 10 * 60000);
    boostMood('waiting', 2.2, 8 * 60000);
    boostMood('sad', 1.5, 8 * 60000);
  } else if (count >= 2) {
    tier = 'waiting';
    pair = pickFrom([
      ['担心', '等很久了吧'],
      ['不安', '怎么突然发这么多'],
      ['心虚', '刚看到']
    ]);
    boostMood('waiting', 2.4, 8 * 60000);
    boostMood('anxious', 2.0, 8 * 60000);
  } else {
    pair = pickFrom([
      ['抱歉', '刚看到'],
      ['心虚', '没及时回你']
    ]);
    boostMood('waiting', 1.4, 6 * 60000);
  }
  pushMoodEvent(tier, pair, 4 * 60000, 'return');
}

// 2G 恢复：如果网络差的时候你连发了好几条，他会从等待/焦急转成抱歉或松一口气。
function moodAfterNetworkRecover(count) {
  if (!count || chatSettings.moodEnabled === false) return;
  let tier = 'calm';
  let pair;
  if (count >= 4) {
    tier = 'anxious';
    pair = pickFrom([
      ['焦急', '网络怎么这么差'],
      ['担心', '你等急了吧'],
      ['无奈', '卡了半天']
    ]);
    boostMood('anxious', 2.6, 7 * 60000);
    boostMood('waiting', 1.8, 6 * 60000);
    boostMood('sad', 1.1, 6 * 60000);
  } else if (count >= 2) {
    tier = 'waiting';
    pair = pickFrom([
      ['抱歉', '让你等这么久'],
      ['无奈', '刚才一直转圈'],
      ['心虚', '消息才看到']
    ]);
    boostMood('waiting', 2.0, 6 * 60000);
    boostMood('anxious', 1.4, 6 * 60000);
  } else {
    tier = 'calm';
    pair = pickFrom([
      ['松口气', '终于不卡了'],
      ['抱歉', '刚才卡住了'],
      ['安心', '现在好了']
    ]);
    boostMood('calm', 1.5, 5 * 60000);
  }
  pushMoodEvent(tier, pair, 3 * 60000, 'network');
}

// 聊天不是每句都换心情：普通消息按概率轻刷，特殊互动掷中才加权
function moodAfterMessage(isMe, type, content) {
  moodSetSource('chat');
  const text = (content && content.val != null) ? String(content.val) : '';

  if (isMe) noteBadConnectionMessages();
  else if (window.__badConnectionMoodPending) {
    // 2G/离线期间连发后，他终于回复时把等待/焦虑的情绪显示出来。
    window.__badConnectionMoodPending = false;
    refreshMood(true);
  }
  if (type === 'text') analyzeMoodFromText(text, isMe);

  if (type === 'gift' || type === 'redpacket' || type === 'transfer') {
    if (Math.random() < 0.65) {
      boostMood('happy', 2.2, 3 * 60000);
      boostMood('excited', 1.5, 3 * 60000);
      if (!isMe) boostMood('waiting', 1.6, 3 * 60000);
    }
    return;
  }
  if (type === 'musicshare' || type === 'musicinvite') {
    if (Math.random() < 0.6) {
      boostMood('happy', 1.8, 4 * 60000);
      boostMood('intimate', 2.2, 4 * 60000);
      boostMood('excited', 1.5, 4 * 60000);
    }
    return;
  }
  if (type === 'interact') {
    if (Math.random() < 0.6) {
      const strong = /抱|贴|亲|吻|靠/.test((content && content.name) || '');
      boostMood('intimate', strong ? 3 : 1.8, 3 * 60000);
      if (strong) boostMood('excited', 1.4, 3 * 60000);
    }
    return;
  }
  if (type === 'location') {
    boostMoodFromLocation(content && content.val);
    return;
  }
  if (type === 'choice') {
    if (Math.random() < 0.55) {
      boostMood('playful', 2, 3 * 60000);
      boostMood('thoughtful', 1.6, 3 * 60000);
    }
    return;
  }

  let p = 0.3;
  if (type === 'text') p = isMe ? 0.3 : 0.42;
  else if (type === 'image' || type === 'audio') p = 0.2;
  if (type === 'text' && moodEmojiOnly(text)) p = 0.55;
  if (Math.random() < p) refreshMood(false);
}

function moodAfterInteractReject(content) {
  const name = (content && content.name) || '互动';
  const strong = /抱|贴|亲|吻|靠/.test(name);
  pushMoodEvent('sad', strong ? ['失落', '被拒绝了'] : ['委屈', '不想理我'], 4 * 60000, 'interact');
  boostMood('sad', strong ? 2.4 : 1.7, 8 * 60000);
  boostMood('restrained', 1.3, 6 * 60000);
  boostMood('waiting', 1.1, 5 * 60000);
}

// 拆红包 / 接受互动 / 接受一起听
function moodAfterOpen(type, content) {
  moodSetSource(type === 'musicinvite' ? 'music' : (type === 'interact' || type === 'gameinvite' ? 'interact' : 'card'));
  if (type === 'musicinvite') {
    if (Math.random() < 0.7) { boostMood('intimate', 2, 4 * 60000); boostMood('happy', 1.6, 4 * 60000); }
    return;
  }
  if (type === 'interact') {
    if (Math.random() < 0.6) boostMood('intimate', 2, 3 * 60000);
    return;
  }
  if (type === 'gameinvite') {
    if (Math.random() < 0.7) { boostMood('playful', 1.8, 3 * 60000); boostMood('happy', 1.2, 3 * 60000); }
    return;
  }
  if (type === 'gift' || type === 'redpacket' || type === 'transfer') {
    let strength = 1;
    if (type === 'gift') strength = moodGiftStrength(content && content.price);
    else strength = moodMoneyStrength(content && content.amount);
    if (type === 'redpacket' && isLuckyMoodAmount(content && content.amount)) strength += 0.6;
    if (Math.random() < 0.65) {
      boostMood('happy', 1.2 * strength, 3 * 60000);
      boostMood('excited', 0.9 * strength, 3 * 60000);
      if (strength >= 1.8) boostMood('intimate', 0.55 * strength, 4 * 60000);
    }
    return;
  }
  refreshMood(false);
}

// 久别回来：隔了很久再打开，他更容易是开心/想你
function maybeReunionMood() {
  if (chatSettings.moodEnabled === false) return;
  if (!moodSeenAtBoot) return; // 第一次来，不装作久别重逢
  const now = Date.now();
  const last = lastRealMsg();
  const away = now - moodSeenAtBoot;
  const silence = last ? now - (last.time || now) : 0;
  const gap = Math.max(away, silence);
  if (gap < 30 * 60000) return;

  // 同一段久别只触发一次，2 小时内不重复
  const lastReturn = readMoodStamp(MOOD_RETURN_KEY);
  if (lastReturn && now - lastReturn < 2 * 3600000) return;

  let p = 0.5, tier = 'happy';
  let pairs = [['开心', '回来啦'], ['雀跃', '终于上线']];
  if (gap >= 12 * 3600000) {
    p = 0.88;
    tier = 'intimate';
    pairs = [['想你', '终于来了'], ['心跳', '见到你了'], ['眷恋', '别走了']];
  } else if (gap >= 3 * 3600000) {
    p = 0.7;
    tier = 'excited';
    pairs = [['激动', '可算来了'], ['开心', '等你半天']];
  }
  if (Math.random() > p) return;

  // 超过两天，偶尔嘴硬一下
  if (gap >= 48 * 3600000 && Math.random() < 0.2) {
    pushMoodEvent('restrained', ['嘴硬', '才不想你'], 4 * 60000, 'return');
  } else {
    pushMoodEvent(tier, pickFrom(pairs), 4 * 60000, 'return');
  }
  writeMoodStamp(MOOD_RETURN_KEY, now);
}

// ===== 熬夜：深夜登录 / 深夜长时间停留 =====
const LATE_NIGHT_KEY = 'echo_late_night_at';
let lateNightSince = 0;
let lastLateNightLongAt = 0;

function triggerLateNightMood() {
  const roll = Math.random();
  let tier = 'anxious';
  let pair;
  if (roll < 0.50) {
    tier = 'anxious';
    pair = pickFrom([
      ['担心', '你又在熬夜'],
      ['不安', '快去睡'],
      ['担心', '身体会吃不消']
    ]);
  } else if (roll < 0.80) {
    tier = 'anxiety';
    pair = pickFrom([
      ['焦虑', '熬夜不好'],
      ['焦躁', '几点了']
    ]);
  } else {
    tier = 'irritated';
    pair = pickFrom([
      ['生气', '你又不睡'],
      ['烦躁', '快去睡觉']
    ]);
  }
  boostMood('anxious', 2.4, 10 * 60000);
  boostMood('anxiety', 2.0, 10 * 60000);
  if (tier === 'irritated') boostMood('irritated', 1.8, 8 * 60000);
  pushMoodEvent(tier, pair, 5 * 60000, 'late');
}

// 深夜第一次进来：一晚最多一次
function maybeLateNightMood() {
  if (chatSettings.moodEnabled === false || !isLateNightHour()) return;
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let last = '';
  try { last = localStorage.getItem(LATE_NIGHT_KEY) || ''; } catch (e) {}
  if (last === key) return;
  try { localStorage.setItem(LATE_NIGHT_KEY, key); } catch (e) {}
  if (Math.random() < 0.75) triggerLateNightMood();
}

// 深夜在界面里停留超过 45 分钟：每隔一段时间再掷一次
function checkLateNightStay() {
  if (!isLateNightHour()) { lateNightSince = 0; return; }
  if (!lateNightSince) lateNightSince = Date.now();
  if (Date.now() - lateNightSince < 45 * 60000) return;
  if (Date.now() - lastLateNightLongAt < 45 * 60000) return;
  if (Math.random() < 0.35) {
    lastLateNightLongAt = Date.now();
    triggerLateNightMood();
  }
}

// 通话结束后他的心情：大部分会有反应，也留一点"没什么反应"的余地
function moodAfterCall(state, who) {
  if (Math.random() < 0.22) return;
  const dir = (typeof callDirection !== 'undefined') ? callDirection : 'out';
  const secs = (typeof callSeconds !== 'undefined') ? callSeconds : 0;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const boost = (tier, mul, ms) => { if (typeof boostMood === 'function') boostMood(tier, mul, ms); };

  if (state === 'completed') {
    if (secs >= 60) {
      pushMoodEvent('happy', pick([['开心', '刚聊完'], ['满足', '还回味'], ['雀跃', '想再打']]), 4 * 60000, 'call');
      boost('happy', 1.45, 8 * 60000);
      boost('intimate', 1.25, 6 * 60000);
    } else {
      pushMoodEvent('waiting', pick([['舍不得', '挂太快'], ['疑惑', '这就挂了']]), 2 * 60000, 'call');
      boost('waiting', 1.2, 5 * 60000);
    }
  } else if (state === 'rejected') {
    if (who === 'me') {
      // 他打给我，我没接就挂了：他更容易失落、委屈
      pushMoodEvent('sad', pick([['失落', '被挂了'], ['委屈', '不接我电话']]), 4 * 60000, 'call');
      boost('sad', 1.4, 8 * 60000);
      boost('restrained', 1.15, 6 * 60000);
    } else {
      // 我打给他，他没接就挂了：他偏为难、心虚
      pushMoodEvent('waiting', pick([['为难', '先不接'], ['心虚', '没敢接']]), 3 * 60000, 'call');
      boost('waiting', 1.25, 6 * 60000);
      boost('anxious', 1.2, 6 * 60000);
    }
  } else if (state === 'unanswered') {
    if (dir === 'in') {
      // 他打给我，我没接到：他惦记、等你回拨
      pushMoodEvent('waiting', pick([['惦记', '等你回拨'], ['失落', '没接到你']]), 4 * 60000, 'call');
      boost('waiting', 1.45, 8 * 60000);
      boost('anxious', 1.3, 8 * 60000);
    } else {
      // 我打给他，他没接到：他抱歉、心虚
      pushMoodEvent('sad', pick([['抱歉', '在忙'], ['心虚', '没接到']]), 3 * 60000, 'call');
      boost('sad', 1.25, 6 * 60000);
      boost('anxious', 1.15, 5 * 60000);
    }
  } else if (state === 'cancelled') {
    pushMoodEvent('waiting', pick([['疑惑', '怎么挂了'], ['错愕', '刚接通就挂']]), 2 * 60000, 'call');
    boost('waiting', 1.2, 5 * 60000);
  }
}

// ===== 渲染 =====
function shouldShowMood(ev) {
  // 对方离线时连人都不在，不显示情绪气泡；回来后再恢复。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return false;
  if (ev) return true; // 通话/情绪事件，就算最后一条是你发的也照显示
  const last = lastRealMsg();
  if (!last || last.role !== 'other') return false;
  const chatEl = document.getElementById('chat');
  if (!chatEl) return true;
  const lastEl = Array.from(chatEl.children)
    .filter(el => el !== moodSlotEl && !el.classList.contains('mood-slot'))
    .pop();
  // 拍一拍是系统灰字：普通情绪先藏着，等下一次真实消息
  if (lastEl && lastEl.classList.contains('sys')) return false;
  return true;
}

function ensureMoodSlot() {
  const chatEl = document.getElementById('chat');
  if (!chatEl) return null;
  if (moodSlotEl && moodSlotEl.isConnected && moodSlotEl.parentElement === chatEl) return moodSlotEl;
  moodSlotEl = document.createElement('div');
  moodSlotEl.id = 'moodSlot';
  moodSlotEl.className = 'mood-slot hide';
  chatEl.appendChild(moodSlotEl);
  return moodSlotEl;
}

function placeMoodSlot(slot) {
  const chatEl = document.getElementById('chat');
  if (!chatEl || !slot) return;
  const nearBottom = chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 180;
  const lastEl = Array.from(chatEl.children).filter(el => el !== slot).pop();
  // 事件情绪如果出现在拍一拍之后，居中放在系统灰字下面
  slot.classList.toggle('pat-mode', !!(lastEl && lastEl.classList.contains('sys')));
  if (chatEl.lastElementChild !== slot) chatEl.appendChild(slot);
  if (nearBottom) chatEl.scrollTop = chatEl.scrollHeight;
}

function moodPartHTML(part) {
  const text = (typeof part === 'string') ? part : ((part && part.text) || '');
  if (!text) return '';
  const plus = text.match(/^(.*?)(\+{1,2})$/);
  const isEmoji = /^\p{Extended_Pictographic}/u.test(text);
  let label = text;
  if (plus) {
    label = `${plus[1]}<span class="mood-plus">${plus[2]}</span>`;
  }
  let html = `<span class="mood-part${isEmoji ? ' mood-emoji' : ''}">${label}</span>`;
  const anim = MOOD_ANIM_BY_TEXT[text];
  if (anim) html += `<span class="mood-anim mood-${anim}"></span>`;
  return html;
}

// ===== 同步给桌宠：把当前显示的情绪气泡（显示状态/档位/颜色/文字段）推给电脑端 =====
let moodSyncTimer = null;
let lastMoodSyncKey = '';
function buildMoodSyncPayload() {
  const slot = moodSlotEl;
  const enabled = !(typeof chatSettings !== 'undefined' && chatSettings && chatSettings.moodEnabled === false);
  const visible = !!(enabled && slot && !slot.classList.contains('hide') && moodTier && moodPair && moodPair.length);
  if (!visible) return { type: 'mood', visible: false };
  const pool = MOOD_POOLS[moodTier] || MOOD_POOLS.calm;
  return {
    type: 'mood',
    visible: true,
    tier: moodTier,
    tone: String(pool.tone || 'mood-calm').replace(/^mood-/, ''),
    parts: moodPair.slice(0, 3).map(x => String(x || '')).filter(Boolean)
  };
}
function syncMoodToPet(force) {
  let payload;
  try { payload = buildMoodSyncPayload(); } catch (e) { return; }
  const key = payload.visible ? [payload.tier, payload.tone, (payload.parts || []).join('|')].join('~') : 'hidden';
  if (!force && key === lastMoodSyncKey) return;
  if (typeof window.petSyncMood !== 'function') return;
  lastMoodSyncKey = key;
  try { window.petSyncMood(payload); } catch (e) {}
}
function scheduleMoodSync() {
  if (moodSyncTimer) return;
  moodSyncTimer = setTimeout(() => {
    moodSyncTimer = null;
    syncMoodToPet(false);
  }, 40);
}
window.syncMoodToPetNow = function () { lastMoodSyncKey = ''; syncMoodToPet(true); };

function paintMoodBubble(tier, pair, mode) {
  const pool = MOOD_POOLS[tier] || MOOD_POOLS.calm;
  moodDailyCount(pool === MOOD_POOLS[tier] ? tier : 'calm');
  const slot = ensureMoodSlot();
  if (!slot) return;
  let b = slot.querySelector('.mood-bubble');
  if (!b) {
    b = document.createElement('div');
    slot.appendChild(b);
  }
  b.className = 'mood-bubble ' + pool.tone;
  const parts = (pair || []).filter(Boolean)
    .map(moodPartHTML)
    .filter(Boolean)
    .join(`<span class="mood-sep">|</span>`);
  b.innerHTML = `<span class="mood-dot"></span>` + parts;
  b.querySelectorAll('.mood-part, .mood-sep, .mood-anim').forEach((el, i) => {
    el.style.animationDelay = (i * 0.07).toFixed(3) + 's';
  });
  b.classList.remove('mood-pop', 'mood-switch', 'mood-upgrade');
  void b.offsetWidth;
  // 切情绪：颜色和整颗气泡一起明显切换；同情绪刷新用较轻的 pop；首次出现用初始动画。
  if (mode === 'switch') b.classList.add('mood-switch');
  else if (mode === 'appear') b.classList.add('mood-pop');
  else b.classList.add('mood-pop');
  slot.classList.remove('hide');
  placeMoodSlot(slot);
  scheduleMoodSync();
}

// force=true：有新消息/通话/事件时立刻重抽；false：定期轻刷，同档位不闪
function refreshMood(force, idle) {
  scheduleMoodSync();
  if (!moodBootReady) return;
  const slot = ensureMoodSlot();
  if (!slot) return;
  if (chatSettings.moodEnabled === false) {
    moodEvent = null;
    slot.classList.add('hide');
    return;
  }

  let ev = activeMoodEvent();
  // 红包一直没领的时候，情绪让位给"等待/着急"；久别重逢和通话优先级更高
  if (ev && ev.kind !== 'call' && ev.kind !== 'return' && ev.kind !== 'late' && ev.kind !== 'network') {
    const card = unopenedCardFromHim();
    if (card && Date.now() - (card.time || 0) > 60000) ev = null;
  }
  if (!shouldShowMood(ev)) { slot.classList.add('hide'); return; }

  const now = Date.now();
  if (ev) {
    if (!force && moodTier === ev.tier && moodPair === ev.pair) {
      slot.classList.remove('hide');
      placeMoodSlot(slot);
      return;
    }
    const prevTier = moodTier;
    moodTier = ev.tier;
    moodPair = ev.pair;
    moodShownAt = now;
    paintMoodBubble(ev.tier, ev.pair, prevTier ? (prevTier === ev.tier ? 'refresh' : 'switch') : 'appear');
    return;
  }

  // 情绪要有惯性：不是新消息/事件触发时，至少停留约 40 秒，避免七上八下
  if (!force && moodTier && (now - moodShownAt) < MOOD_MIN_HOLD) {
    slot.classList.remove('hide');
    placeMoodSlot(slot);
    return;
  }

  // 待机刷新：可能升一档，也可能切换情绪，也可能保持不变
  if (!force && idle && moodTier && moodPair) {
    const roll = Math.random();
    if (roll < 0.45) {
      const nextPart = nextMoodPart(moodTier, moodPair);
      if (nextPart && appendMoodPart(nextPart)) {
        moodPair = moodPair.concat(nextPart);
        moodShownAt = now;
        return;
      }
      // 已经三格或无法继续：保持现状
      moodShownAt = now;
      slot.classList.remove('hide');
      placeMoodSlot(slot);
      return;
    }
    if (roll < 0.70) {
      // 保持不变，只让它安静地待着
      moodShownAt = now;
      slot.classList.remove('hide');
      placeMoodSlot(slot);
      return;
    }
    // roll >= 0.70：切换情绪，走下面的重新抽取
  }

  const prevTier = moodTier;
  const tier = pickMoodTier(moodWeights());
  const pair = buildMoodParts(tier);
  moodTier = tier;
  moodPair = pair;
  moodShownAt = now;
  paintMoodBubble(tier, pair, prevTier ? (prevTier === tier ? 'refresh' : 'switch') : 'appear');
}

// 新消息插到末尾时，把情绪气泡重新挪到最后
(function watchChat() {
  const chatEl = document.getElementById('chat');
  if (!chatEl || !window.MutationObserver) return;
  new MutationObserver(() => {
    if (!moodSlotEl || !moodSlotEl.isConnected) return;
    if (moodSlotEl.classList.contains('hide')) return;
    if (chatEl.lastElementChild !== moodSlotEl) chatEl.appendChild(moodSlotEl);
  }).observe(chatEl, { childList: true });
})();

// ===== 刷新节奏：聊天靠消息触发，干等时越等越慢 =====
// 不是"到点必换"，每个 tick 只掷一次概率，更像真人：心情会停一会儿，再慢慢变。
const MOOD_MIN_HOLD = 40000; // 非事件情绪至少停留 40 秒

function moodIdleMs() {
  const last = lastRealMsg();
  const since = Math.max(lastInteractionTime || 0, last ? (last.time || 0) : 0);
  return Date.now() - since;
}

function moodTickDelay() {
  if (activeMoodEvent()) return 15000;
  const last = lastRealMsg();
  if (!last || last.role !== 'other') return 30000; // 最后一条是我发的：气泡本来就藏着
  const idle = moodIdleMs();
  if (idle < 60000) return 20000;       // 刚发完：20 秒考虑一次
  if (idle < 300000) return 40000;      // 1~5 分钟
  if (idle < 900000) return 60000;      // 5~15 分钟
  return 90000;                          // 15 分钟以上
}

function moodTickChance() {
  const last = lastRealMsg();
  if (!last || last.role !== 'other') return 0;
  const idle = moodIdleMs();
  if (idle < 60000) return 0.30;
  if (idle < 300000) return 0.25;
  if (idle < 900000) return 0.18;
  return 0.12;
}

let moodTickTimer = null;
function scheduleMoodTick() {
  if (moodTickTimer) clearTimeout(moodTickTimer);
  moodTickTimer = setTimeout(() => {
    if (Math.random() < moodTickChance()) refreshMood(false, true);
    scheduleMoodTick();
  }, moodTickDelay());
}
scheduleMoodTick();

markMoodSeen();

// 等启动页完全退出后再画第一枚情绪气泡，
// 这样进入页面时能看到“出现动画”，而不是动画已经在启动页后面播完了。
function startInitialMood() {
  if (moodBootReady) return;
  moodBootReady = true;
  maybeReunionMood();
  maybeLateNightMood();
  refreshMood(true);
}
(function waitForMoodBoot() {
  const splash = document.getElementById('bootScreen');
  if (window.__appRevealed || !splash || splash.style.display === 'none') {
    startInitialMood();
    return;
  }
  window.addEventListener('app-revealed', startInitialMood, { once: true });
  // 启动页脚本异常或被手动移除时的兜底
  const startedAt = Date.now();
  const timer = setInterval(() => {
    if (moodBootReady) { clearInterval(timer); return; }
    if (window.__appRevealed || !splash.isConnected || splash.style.display === 'none' || Date.now() - startedAt > 15000) {
      clearInterval(timer);
      startInitialMood();
    }
  }, 500);
})();

lateNightSince = isLateNightHour() ? Date.now() : 0;
setInterval(checkLateNightStay, 5 * 60000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) lateNightSince = 0;
  else if (isLateNightHour()) lateNightSince = Date.now();
});

// ===== 调试入口（只在 Console 使用，不影响正常聊天） =====
window.debugMoodSample = function(tier, count) {
  const key = MOOD_POOLS[tier] ? tier : 'happy';
  const n = Math.max(1, Math.min(2000, parseInt(count, 10) || 100));
  const rows = [];
  const lengths = { 1: 0, 2: 0, 3: 0 };
  let plus = 0, triplePlus = 0, emoji = 0;
  for (let i = 0; i < n; i++) {
    const parts = buildMoodParts(key);
    rows.push(parts);
    lengths[parts.length] = (lengths[parts.length] || 0) + 1;
    const text = parts.join('|');
    if (/\+{1}(?!\+)/.test(text)) plus++;
    if (/\+\+/.test(text)) triplePlus++;
    if (parts.some(p => /^\p{Extended_Pictographic}/u.test(p))) emoji++;
  }
  console.log(`[mood] ${key} 样本 ${n} 次`, { lengths, plus, triplePlus, emoji });
  console.table(rows.slice(0, 30).map((parts, i) => ({ '#': i + 1, 情绪: parts.join(' | ') })));
  return { rows, lengths, plus, triplePlus, emoji };
};
window.debugMoodWeights = function() {
  const w = moodWeights();
  console.table(Object.keys(w).map(k => ({ 情绪: k, 权重: Number(w[k].toFixed(2)) })));
  return w;
};
window.debugLateNightMood = triggerLateNightMood;

// 手动看特效：Console 里调用，不影响正常概率
window.debugMoodUpgrade = function() {
  if (!moodBootReady) return '启动页还没结束';
  if (!moodTier) refreshMood(true);
  if (!moodTier) return '当前没有显示情绪';
  const next = nextMoodPart(moodTier, moodPair || []);
  if (!next) return '当前已经是三格，无法继续升档';
  if (!appendMoodPart(next)) return '升档失败';
  moodPair = (moodPair || []).concat(next);
  return { tier: moodTier, pair: moodPair };
};
window.debugMoodSwitch = function(tier) {
  if (!moodBootReady) return '启动页还没结束';
  const from = moodTier;
  let key = MOOD_POOLS[tier] ? tier : '';
  if (!key) {
    const list = Object.keys(MOOD_POOLS).filter(k => k !== from);
    key = list[Math.floor(Math.random() * list.length)];
  }
  const pair = buildMoodParts(key);
  moodTier = key;
  moodPair = pair;
  moodShownAt = Date.now();
  paintMoodBubble(key, pair, 'switch');
  return { from, to: key, pair };
};

// 在线时每分钟续一次；离开页面后，时间就停在那一刻
setInterval(() => { if (!document.hidden) markMoodSeen(); }, 60000);
window.addEventListener('pagehide', markMoodSeen);
