// ===== 生活片段库（状态库第四页）=====
// 用于「归来记录」：你不在的时候他做了什么。
// 四种固定分类：整句 / 动作 / 地点 / 细节。
// 整句直接出现；动作 + 地点拼成「去楼下买了早餐和咖啡」；细节作为句尾补充。
const LIFE_LIB_KEY = 'echo_life_library_v1';

const LIFE_KINDS = { whole: '整句', action: '动作', place: '地点', detail: '细节' };
const LIFE_KIND_ICONS = { whole: '🌙', action: '🏃', place: '📍', detail: '✧' };

// 设定包：不勾任何包 = 通用，永远参与抽取。
const LIFE_PACK_KEY = 'echo_life_packs_v1';
const LIFE_BUILTIN_PACKS = [
  { id: 'work', name: '工作', enabled: false },
  { id: 'grad', name: '读研', enabled: false },
  { id: 'abroad', name: '出国', enabled: false },
  { id: 'travel', name: '旅行 / 外地', enabled: true }
];
let lifePacks = (function () {
  try {
    const raw = JSON.parse(localStorage.getItem(LIFE_PACK_KEY));
    if (Array.isArray(raw) && raw.length) {
      return LIFE_BUILTIN_PACKS.map(b => {
        const hit = raw.find(x => x && x.id === b.id);
        return hit ? Object.assign({}, b, { name: hit.name || b.name, enabled: !!hit.enabled }) : b;
      });
    }
  } catch (e) {}
  return LIFE_BUILTIN_PACKS.map(b => Object.assign({}, b));
})();

function lifePackSave() {
  try { localStorage.setItem(LIFE_PACK_KEY, JSON.stringify(lifePacks)); } catch (e) {}
}
function lifePackById(id) { return lifePacks.find(p => p.id === id) || null; }
function lifePackName(id) { const p = lifePackById(id); return p ? p.name : ''; }
function lifeEntryActive(item) {
  if (!item || !Array.isArray(item.packs) || !item.packs.length) return true;
  return item.packs.some(id => { const p = lifePackById(id); return p && p.enabled; });
}

function lifeLibId(prefix) {
  return (prefix || 'l') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

// 只保留认识的分类，兼容旧数据里没有分类的纯字符串。
function lifeLibNormalize(list) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach(raw => {
    if (!raw) return;
    const item = typeof raw === 'string' ? { text: raw } : raw;
    const text = String(item.text || item.val || '').trim();
    if (!text) return;
    const kind = LIFE_KINDS[item.kind] ? item.kind : 'whole';
    const weight = Math.min(9, Math.max(1, parseInt(item.weight, 10) || 3));
    let windows = [];
    (Array.isArray(item.windows) ? item.windows : []).forEach(w => {
      const from = lifeLibTimeText(w && w.from);
      const to = lifeLibTimeText(w && w.to);
      if (!from || !to) return;
      windows.push({ from: from, to: to, weight: Math.min(9, Math.max(1, parseInt(w.weight, 10) || weight)) });
    });
    const from = lifeLibTimeText(item.from);
    const to = lifeLibTimeText(item.to);
    if (!windows.length && from && to) windows.push({ from: from, to: to, weight: weight });
    out.push({
      id: item.id || lifeLibId(kind.charAt(0)),
      kind: kind,
      text: text,
      val: text,
      icon: String(item.icon || LIFE_KIND_ICONS[kind] || '·').slice(0, 4),
      from: from,
      to: to,
      weight: weight,
      windows: windows,
      packs: Array.isArray(item.packs) ? item.packs.filter(id => lifePackById(id)) : [],
      places: Array.isArray(item.places) ? item.places.filter(Boolean) : []
    });
  });
  return out;
}

function lifeLibTimeText(v) {
  if (!v) return '';
  const m = String(v).match(/^(\d{1,2})[:：]?(\d{2})?$/);
  if (!m) return '';
  const h = Math.max(0, Math.min(23, Number(m[1]) || 0));
  const min = Math.max(0, Math.min(59, Number(m[2]) || 0));
  return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}

// 内置初始库：第一次打开时灌入，之后你可以随意改删。
function lifeLibSeed() {
  const whole = [
    ['☕', '去楼下买了早餐和咖啡', '06:00', '11:00', 4],
    ['🏃', '出门跑了一会儿步', '06:00', '10:00', 2],
    ['🧾', '在家处理了一会儿文件', '07:00', '11:00', 3],
    ['💻', '在书房改方案', '09:00', '17:00', 4],
    ['🏢', '去公司开了个会', '09:00', '17:00', 4],
    ['🚗', '出门办了点事', '09:00', '18:00', 3],
    ['🛒', '去超市买了点东西', '09:00', '19:00', 3],
    ['🐱', '在家陪大运待了一会儿', '08:00', '18:00', 3],
    ['🖼️', '去看了一个展', '10:00', '18:00', 2],
    ['📚', '在书店待了一会儿', '10:00', '19:00', 2],
    ['🪑', '去逛了逛家居店', '10:00', '19:00', 2],
    ['💿', '去唱片店翻了半天', '11:00', '19:00', 1],
    ['🏺', '在旧货市场看中了一个小东西', '08:00', '17:00', 1],
    ['👬', '和哥哥见了一面', '10:00', '19:00', 2],
    ['🏬', '自己去店里看了看东西', '10:00', '19:00', 2],
    ['🏋️', '去健身房练了一会儿', '17:00', '22:00', 4],
    ['🍽️', '和朋友吃了顿饭', '17:00', '22:00', 3],
    ['🍜', '和哥哥在附近吃了饭', '17:00', '22:00', 1],
    ['☕', '回来时顺路买了杯咖啡', '15:00', '23:00', 3],
    ['🐱', '回家喂了大运', '17:00', '23:59', 3],
    ['🛍️', '去了趟便利店', '17:00', '23:59', 2],
    ['🎨', '去看了个展的开幕式', '17:00', '22:00', 1],
    ['🏟️', '去看了一场球', '17:00', '23:00', 1],
    ['🎵', '去听了场演出', '18:00', '23:00', 1],
    ['💻', '还在书房改方案', '20:00', '03:00', 3],
    ['✈️', '从机场回来', '20:00', '02:00', 1],
    ['🌙', '在阳台待了一会儿', '20:00', '03:00', 2],
    ['😴', '很早就睡了', '21:00', '23:00', 5],
    ['🐱', '起来给大运换了水', '05:00', '09:00', 1],
    ['💤', '半夜醒了一次，起来喝了口水', '02:00', '05:00', 2],
    ['😴', '早上赖了会儿床', '07:00', '10:00', 2],
    ['🍚', '中午随便吃了点', '11:00', '14:00', 3],
    ['🛋️', '午后在沙发上眯了一会儿', '13:00', '16:00', 2],
    ['🚶', '傍晚出去走了走', '17:00', '20:00', 3],
    ['📺', '晚上在客厅看了会儿电视', '19:00', '23:00', 2],
    ['📺', '在家看了会儿综艺', '09:00', '12:00', 2],
    ['🎬', '看了部电影', '20:00', '23:59', 2],
    ['📺', '追了会儿电视剧', '08:00', '12:00', 2],
    ['⚽', '看了场球赛', '19:00', '23:00', 2],
    ['🎮', '打了一会儿游戏', '20:00', '01:00', 2],
    ['🍳', '自己做了顿饭', '11:00', '13:00', 2],
    ['🧹', '收拾了一下屋子', '10:00', '17:00', 2],
    ['🧺', '洗了衣服', '10:00', '18:00', 2],
    ['🛋️', '在沙发上刷手机', '21:00', '01:00', 2],
    ['📖', '看了会儿书', '21:00', '23:59', 2],
    ['☎️', '和妈妈打了个电话', '19:00', '21:00', 2],
    ['🍻', '和同事吃了顿饭', '18:00', '22:00', 2],
    ['💼', '在公司加了会儿班', '20:00', '23:59', 2],
    ['🚿', '洗了个澡', '07:00', '23:59', 2],
    ['🍵', '泡了杯茶', '09:00', '22:00', 2],
    ['🧑‍🍳', '在厨房忙了会儿', '17:00', '20:00', 2],
    ['🛒', '网上买了点东西', '21:00', '01:00', 2],
    ['🎧', '戴耳机听了会儿歌', '21:00', '01:00', 2],
    ['🤒', '有点感冒，不太舒服', '08:00', '22:00', 1],
    ['🤕', '头痛，躺了一会儿', '08:00', '23:00', 1],
    ['🤢', '胃不太舒服', '08:00', '23:00', 1],
    ['😮‍💨', '过敏犯了', '08:00', '23:00', 1],
    ['💊', '吃了点药', '08:00', '23:00', 1],
    ['🏥', '去了趟医院', '09:00', '17:00', 1],
    ['🌙', '半夜被电话叫醒处理了点事', '00:00', '05:00', 1],
    ['🌙', '失眠，起来坐了一会儿', '00:00', '05:00', 1],
    ['🐱', '半夜被大运叫醒了', '02:00', '06:00', 1],
    ['🏫', '去学校待了半天', '09:00', '17:00', 2],
    ['🔬', '在实验室忙到晚上', '10:00', '22:00', 2],
    ['📄', '赶论文赶到很晚', '20:00', '02:00', 2],
    ['🧑‍🏫', '和导师讨论了一会儿', '10:00', '17:00', 1],
    ['🗣️', '开了个组会', '10:00', '16:00', 1],
    ['✈️', '倒时差，白天有点困', '08:00', '18:00', 1],
    ['🌍', '在国外出差', '09:00', '22:00', 1],
    ['💻', '半夜爬起来开了个视频会', '00:00', '05:00', 1],
    ['☕', '去楼下买了杯咖啡', '08:00', '11:00', 2],
    ['🧹', '把家里简单收拾了一遍', '10:00', '17:00', 2],
    ['🛋️', '去哥哥那儿坐了一会儿', '10:00', '22:00', 2],
    ['🖼️', '陪朋友去看了个展', '10:00', '18:00', 1],
    ['🗣️', '和很久没见的朋友聊了会儿', '14:00', '22:00', 1],
    ['🍢', '被朋友叫出去吃了顿夜宵', '21:00', '01:00', 1],
    ['🏃', '帮哥哥跑了一趟腿', '10:00', '18:00', 1],
    ['☕', '和同事在楼下抽空喝了杯咖啡', '10:00', '17:00', 1],
    ['📦', '给妈妈寄了点东西', '10:00', '18:00', 1],
    ['🎉', '被朋友拉去凑了个局', '19:00', '23:00', 1],
    ['🏠', '和邻居在楼下聊了几句', '17:00', '21:00', 1],
    ['🎂', '去参加了朋友的生日', '18:00', '23:00', 1],
    ['🗓️', '和团队一起开了个长会', '10:00', '17:00', 1],
    ['🛁', '送大运去洗了个澡', '10:00', '18:00', 1],
    ['🧾', '处理了一上午文件', '08:00', '12:00', 3],
    ['📝', '改了一版方案又推翻', '09:00', '18:00', 2],
    ['💻', '和同事开了个视频会', '09:00', '18:00', 2],
    ['🏢', '去公司处理了点事', '09:00', '18:00', 3],
    ['🤝', '出门见了个客户', '09:00', '17:00', 2],
    ['💻', '在电脑前坐了一下午', '13:00', '18:00', 2],
    ['✅', '把工作收了个尾', '17:00', '20:00', 2],
    ['🧳', '出差回来', '20:00', '02:00', 1],
    ['💻', '在家里开了个线上会', '09:00', '18:00', 2],
    ['😷', '嗓子有点不舒服', '08:00', '23:00', 1],
    ['🤧', '鼻子堵了一天', '08:00', '23:00', 1],
    ['😌', '睡了一觉，感觉好点了', '10:00', '20:00', 1],
    ['😮‍💨', '今天状态不太好，没怎么出门', '08:00', '22:00', 1],
    ['🛋️', '在沙发上躺了一下午', '13:00', '18:00', 1],
    ['🥤', '喝了很多热水', '08:00', '23:00', 1],
    ['🩹', '贴了个退热贴', '08:00', '23:00', 1],
    ['💧', '眼睛有点干，滴了眼药水', '08:00', '23:00', 1],
    ['💪', '肩膀酸，拉伸了一会儿', '08:00', '23:00', 1],
    ['🥱', '没睡好，一整天都没精神', '08:00', '22:00', 1],
    ['🍲', '肠胃不舒服，吃得比较清淡', '08:00', '22:00', 1],
    ['🩺', '去诊所看了下', '09:00', '17:00', 1],
    ['📱', '睡不着，看了会儿手机', '00:00', '05:00', 1],
    ['🌧️', '睡着睡着被外面的声音吵醒了', '00:00', '05:00', 1],
    ['🍪', '半夜起来找吃的', '00:00', '05:00', 1],
    ['📞', '临时被叫去处理了点事', '00:00', '05:00', 1],
    ['🌃', '很晚才回家', '22:00', '02:00', 1],
    ['🛏️', '简单洗漱了一下就躺下了', '22:00', '01:00', 2],
    ['🌧️', '半夜发现下雨了，起来关了窗', '00:00', '05:00', 1],
    ['📞', '被工作电话叫醒了', '00:00', '05:00', 1],
    ['📱', '在手机上看了会儿视频', '10:00', '23:59', 2],
    ['⚽', '看了会儿球赛回放', '20:00', '02:00', 1],
    ['📱', '刷了会儿短视频', '12:00', '23:59', 2],
    ['🎞️', '看了个纪录片', '20:00', '23:59', 1],
    ['📼', '找了部老电影重看', '21:00', '02:00', 1],
    ['📺', '看了会儿直播', '20:00', '02:00', 1],
    ['🧘', '跟着视频做了会儿拉伸', '07:00', '09:00', 1],
    ['📺', '看了两集综艺就睡了', '21:00', '23:59', 2],
    ['🎮', '打游戏打到忘了时间', '20:00', '02:00', 1]
  ].map(x => ({ id: lifeLibId('w'), kind: 'whole', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  const place = [
    ['🏠', '在家', '00:00', '23:59', 3],
    ['🏠', '去楼下', '06:00', '11:00', 4],
    ['🏢', '去公司', '09:00', '18:00', 4],
    ['💻', '在书房', '09:00', '03:00', 4],
    ['🌙', '在阳台', '20:00', '03:00', 2],
    ['🏋️', '去健身房', '17:00', '22:00', 3],
    ['🛒', '去超市', '09:00', '19:00', 3],
    ['🛍️', '去便利店', '07:00', '23:00', 3],
    ['🏺', '去城南的旧货市场', '08:00', '17:00', 1],
    ['📚', '在书店', '10:00', '19:00', 2],
    ['💿', '去街角那家唱片店', '11:00', '19:00', 1],
    ['👬', '在哥哥那儿', '10:00', '22:00', 2],
    ['🖼️', '去美术馆', '10:00', '18:00', 1],
    ['🍜', '去街角那家面馆', '17:00', '22:00', 2],
    ['🌳', '去附近公园', '06:00', '10:00', 2],
    ['🛋️', '在客厅', '08:00', '23:59', 3],
    ['💊', '去药店', '09:00', '21:00', 1],
    ['🏥', '去医院', '09:00', '17:00', 1]
  ].map((x, i) => ({ id: 'p_seed' + i, kind: 'place', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  const P = {};
  place.forEach(p => { P[p.text] = p.id; });
  const action = [
    ['☕', '买了早餐和咖啡', '06:00', '11:00', 4, ['去楼下', '去便利店']],
    ['🏃', '跑了会儿步', '06:00', '10:00', 2, ['去附近公园']],
    ['🏢', '开了个会', '09:00', '17:00', 4, ['去公司']],
    ['💻', '改方案', '09:00', '03:00', 4, ['在书房', '去公司']],
    ['🏋️', '练了一会儿', '17:00', '22:00', 4, ['去健身房']],
    ['🍽️', '吃了顿饭', '17:00', '22:00', 3, ['去街角那家面馆', '在哥哥那儿']],
    ['💿', '翻了半天', '11:00', '19:00', 2, ['去街角那家唱片店', '在书店', '去城南的旧货市场']],
    ['🪑', '逛了一会儿', '10:00', '19:00', 3, ['去超市', '去美术馆']],
    ['📚', '待了一会儿', '10:00', '22:00', 3, ['在书店', '在阳台', '在哥哥那儿']],
    ['🛒', '买了点东西', '09:00', '21:00', 3, ['去超市', '去便利店']],
    ['🐱', '喂了大运', '07:00', '23:00', 3, ['在家']],
    ['🖼️', '看了个展', '10:00', '18:00', 2, ['去美术馆']],
    ['🧾', '处理了会儿文件', '07:00', '11:00', 3, ['在家', '在书房']],
    ['🚶', '走了走', '17:00', '21:00', 3, ['去附近公园', '去楼下']],
    ['😴', '眯了一会儿', '13:00', '16:00', 2, ['在家']],
    ['📺', '看了会儿电视', '19:00', '23:00', 2, ['在家']],
    ['📺', '看了会儿综艺', '09:00', '12:00', 2, ['在客厅', '在家']],
    ['🎬', '看了部电影', '20:00', '23:59', 2, ['在客厅', '在家']],
    ['📺', '追了会儿剧', '08:00', '12:00', 2, ['在客厅', '在家']],
    ['⚽', '看了场球', '19:00', '02:00', 2, ['在客厅', '在家']],
    ['🎮', '打了会儿游戏', '20:00', '01:00', 2, ['在书房', '在家']],
    ['🍳', '做了顿饭', '11:00', '13:00', 2, ['在家']],
    ['🧹', '收拾了会儿屋子', '10:00', '17:00', 2, ['在家']],
    ['🧺', '洗了衣服', '10:00', '18:00', 2, ['在家']],
    ['☎️', '和妈妈打了个电话', '19:00', '21:00', 2, ['在阳台', '在家']],
    ['💼', '加了会儿班', '20:00', '23:59', 2, ['去公司', '在书房']],
    ['💊', '买了点药', '09:00', '21:00', 1, ['去药店']],
    ['🌡️', '量了体温', '07:00', '23:00', 1, ['在家']]
  ].map(x => ({
    id: lifeLibId('a'), kind: 'action', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4],
    places: (x[5] || []).map(t => P[t]).filter(Boolean)
  }));

  const detail = [
    ['✧', '回来时顺路买了杯咖啡', '15:00', '23:00', 3],
    ['✧', '待了不到半小时', '10:00', '22:00', 2],
    ['✧', '回来的路上买了点吃的', '10:00', '22:00', 2],
    ['✧', '路上堵了一会儿', '07:00', '21:00', 1],
    ['✧', '顺便给大运带了罐头', '10:00', '22:00', 1],
    ['✧', '到家已经有点晚了', '17:00', '03:00', 2],
    ['✧', '顺便买了瓶水', '10:00', '22:00', 1],
    ['✧', '看到一半就睡着了', '20:00', '02:00', 2],
    ['✧', '顺手点了份外卖', '11:00', '23:59', 2],
    ['✧', '第二天还要早起', '20:00', '23:59', 1]
  ].map(x => ({ id: lifeLibId('d'), kind: 'detail', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  // 同一件事在不同时段的权重：中午和晚上各算一次，不用拆成两张卡。
  const TIME_WEIGHTS = {
    '吃了顿饭': [['11:00', '14:00', 2], ['17:00', '22:00', 4]],
    '回来时顺路买了杯咖啡': [['15:00', '18:00', 2], ['18:00', '23:00', 4]],
    '待了一会儿': [['10:00', '16:00', 3], ['20:00', '03:00', 2]],
    '在书房改方案': [['09:00', '12:00', 3], ['14:00', '18:00', 4], ['20:00', '03:00', 2]],
    '还在书房改方案': [['20:00', '24:00', 2], ['00:00', '03:00', 3]],
    '去健身房练了一会儿': [['17:00', '19:00', 2], ['19:00', '22:00', 4]],
    '喂了大运': [['07:00', '11:00', 3], ['17:00', '23:00', 4]],
    '看了会儿综艺': [['09:00', '12:00', 2], ['20:00', '24:00', 4]],
    '追了会儿电视剧': [['08:00', '12:00', 3], ['14:00', '18:00', 2], ['21:00', '24:00', 4]],
    '看了场球赛': [['19:00', '23:00', 2], ['23:00', '02:00', 1]],
    '打了一会儿游戏': [['20:00', '24:00', 3], ['00:00', '01:00', 1]],
    '自己做了顿饭': [['11:00', '13:00', 2], ['17:00', '20:00', 3]],
    '追了会儿剧': [['08:00', '12:00', 3], ['14:00', '18:00', 2], ['21:00', '24:00', 4]],
    '看了场球': [['19:00', '23:00', 2], ['23:00', '02:00', 1]],
    '打了会儿游戏': [['20:00', '24:00', 3], ['00:00', '01:00', 1]],
    '做了顿饭': [['11:00', '13:00', 2], ['17:00', '20:00', 3]]
  };
  const PACK_MAP = {
    '去学校待了半天': 'grad', '在实验室忙到晚上': 'grad', '赶论文赶到很晚': 'grad',
    '和导师讨论了一会儿': 'grad', '开了个组会': 'grad',
    '倒时差，白天有点困': 'abroad', '在国外出差': 'abroad', '半夜爬起来开了个视频会': 'abroad',
    '和同事在楼下抽空喝了杯咖啡': 'work', '和团队一起开了个长会': 'work',
    '处理了一上午文件': 'work', '改了一版方案又推翻': 'work', '和同事开了个视频会': 'work',
    '去公司处理了点事': 'work', '出门见了个客户': 'work', '把工作收了个尾': 'work',
    '出差回来': 'work', '在家里开了个线上会': 'work'
  };
  whole.concat(place, action, detail).forEach(e => {
    const tw = TIME_WEIGHTS[e.text];
    if (tw) {
      e.windows = tw.map(w => ({ from: w[0], to: w[1], weight: w[2] }));
      e.weight = Math.max.apply(null, tw.map(w => w[2]));
    }
    if (PACK_MAP[e.text]) e.packs = [PACK_MAP[e.text]];
  });
  return whole.concat(place, action, detail);
}

const LIFE_LIB_VERSION_KEY = 'echo_life_library_version';

// v2 / v3：补内置条目并给旧条目挂上分时段权重。只补新条目，不动你改过的文字。
function lifeLibUpgradeV2(list) {
  let ver = '';
  try { ver = localStorage.getItem(LIFE_LIB_VERSION_KEY) || ''; } catch (e) {}
  if (ver === '5') return list;
  const additions = [
    '早上赖了会儿床', '中午随便吃了点', '午后在沙发上眯了一会儿', '傍晚出去走了走', '晚上在客厅看了会儿电视', '走了走', '眯了一会儿', '看了会儿电视', '顺便买了瓶水',
    '在家看了会儿综艺', '看了部电影', '追了会儿电视剧', '看了场球赛', '打了一会儿游戏', '自己做了顿饭', '收拾了一下屋子', '洗了衣服', '在沙发上刷手机', '看了会儿书',
    '和妈妈打了个电话', '和同事吃了顿饭', '在公司加了会儿班', '洗了个澡', '泡了杯茶', '在厨房忙了会儿', '网上买了点东西', '戴耳机听了会儿歌',
    '有点感冒，不太舒服', '头痛，躺了一会儿', '胃不太舒服', '过敏犯了', '吃了点药', '去了趟医院',
    '半夜被电话叫醒处理了点事', '失眠，起来坐了一会儿', '半夜被大运叫醒了',
    '看了会儿综艺', '追了会儿剧', '看了场球', '打了会儿游戏', '做了顿饭', '收拾了会儿屋子', '和妈妈打了个电话', '加了会儿班', '买了点药', '量了体温',
    '在客厅', '去药店', '去医院',
    '看到一半就睡着了', '顺手点了份外卖', '第二天还要早起',
    '去学校待了半天', '在实验室忙到晚上', '赶论文赶到很晚', '和导师讨论了一会儿', '开了个组会',
    '倒时差，白天有点困', '在国外出差', '半夜爬起来开了个视频会',
    '去楼下买了杯咖啡', '把家里简单收拾了一遍', '去哥哥那儿坐了一会儿', '陪朋友去看了个展',
    '和很久没见的朋友聊了会儿', '被朋友叫出去吃了顿夜宵', '帮哥哥跑了一趟腿', '和同事在楼下抽空喝了杯咖啡',
    '给妈妈寄了点东西', '被朋友拉去凑了个局', '和邻居在楼下聊了几句', '去参加了朋友的生日',
    '和团队一起开了个长会', '送大运去洗了个澡', '处理了一上午文件', '改了一版方案又推翻',
    '和同事开了个视频会', '去公司处理了点事', '出门见了个客户', '在电脑前坐了一下午',
    '把工作收了个尾', '出差回来', '在家里开了个线上会',
    '嗓子有点不舒服', '鼻子堵了一天', '睡了一觉，感觉好点了', '今天状态不太好，没怎么出门',
    '在沙发上躺了一下午', '喝了很多热水', '贴了个退热贴', '眼睛有点干，滴了眼药水',
    '肩膀酸，拉伸了一会儿', '没睡好，一整天都没精神', '肠胃不舒服，吃得比较清淡', '去诊所看了下',
    '睡不着，看了会儿手机', '睡着睡着被外面的声音吵醒了', '半夜起来找吃的', '临时被叫去处理了点事',
    '很晚才回家', '简单洗漱了一下就躺下了', '半夜发现下雨了，起来关了窗', '被工作电话叫醒了',
    '在手机上看了会儿视频', '看了会儿球赛回放', '刷了会儿短视频', '看了个纪录片',
    '找了部老电影重看', '看了会儿直播', '跟着视频做了会儿拉伸', '看了两集综艺就睡了',
    '打游戏打到忘了时间'
  ];
  const seed = lifeLibSeed();
  const seedWin = {};
  seed.forEach(s => { if (s.windows && s.windows.length) seedWin[s.text] = s.windows; });
  const have = new Set(list.map(x => x.kind + '|' + x.text));
  seed.forEach(s => {
    if (additions.indexOf(s.text) >= 0 && !have.has(s.kind + '|' + s.text)) {
      list.push(Object.assign({}, s));
      have.add(s.kind + '|' + s.text);
    }
  });
  const PACK_MAP = {
    '去学校待了半天': 'grad', '在实验室忙到晚上': 'grad', '赶论文赶到很晚': 'grad',
    '和导师讨论了一会儿': 'grad', '开了个组会': 'grad',
    '倒时差，白天有点困': 'abroad', '在国外出差': 'abroad', '半夜爬起来开了个视频会': 'abroad',
    '和同事在楼下抽空喝了杯咖啡': 'work', '和团队一起开了个长会': 'work',
    '处理了一上午文件': 'work', '改了一版方案又推翻': 'work', '和同事开了个视频会': 'work',
    '去公司处理了点事': 'work', '出门见了个客户': 'work', '把工作收了个尾': 'work',
    '出差回来': 'work', '在家里开了个线上会': 'work'
  };
  list.forEach(e => {
    if ((!e.windows || !e.windows.length) && seedWin[e.text]) {
      e.windows = seedWin[e.text].map(w => Object.assign({}, w));
      e.weight = Math.max.apply(null, e.windows.map(w => w.weight));
    }
    if (PACK_MAP[e.text] && (!e.packs || !e.packs.length)) e.packs = [PACK_MAP[e.text]];
  });
  try { localStorage.setItem(LIFE_LIB_VERSION_KEY, '5'); } catch (e) {}
  lifeLibSave(list);
  return list;
}

function lifeLibLoad() {
  let raw = null;
  try { raw = localStorage.getItem(LIFE_LIB_KEY); } catch (e) {}
  if (raw === null) {
    const seed = lifeLibSeed();
    lifeLibSave(seed);
    try { localStorage.setItem(LIFE_LIB_VERSION_KEY, '5'); } catch (e) {}
    return lifeLibNormalize(seed);
  }
  try {
    return lifeLibUpgradeV2(lifeLibNormalize(JSON.parse(raw)));
  } catch (e) { return []; }
}

function lifeLibSave(list) {
  try { localStorage.setItem(LIFE_LIB_KEY, JSON.stringify(list || lifeLibrary)); } catch (e) {}
}

let lifeLibrary = lifeLibLoad();
let currentLifeKind = 'all';
let lifeFilterPacks = []; // 只看这些包；空 = 全部。'general' 代表通用。

function lifeEntryMatchesFilter(item) {
  if (!lifeFilterPacks.length) return true;
  const packs = Array.isArray(item && item.packs) ? item.packs : [];
  if (!packs.length) return lifeFilterPacks.indexOf('general') >= 0;
  return packs.some(id => lifeFilterPacks.indexOf(id) >= 0);
}

function openLifeFilter() {
  let modal = document.getElementById('lifeFilterModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'lifeFilterModal';
    modal.className = 'modal';
    modal.innerHTML = `<div class="panel life-filter-panel">
      <div class="life-filter-head"><b>筛选生活片段</b><button type="button" class="life-filter-x">×</button></div>
      <div class="life-filter-body">
        <h4>语句分类</h4>
        <div class="life-filter-kinds" id="lifeFilterKinds"></div>
        <h4>设定包（只看）</h4>
        <div class="life-filter-packs" id="lifeFilterPacks"></div>
        <h4>启用设定包（影响归来记录）</h4>
        <div class="life-filter-enable" id="lifeFilterEnable"></div>
      </div>
      <div class="btns"><button class="btn-cancel" id="lifeFilterReset">重置</button><button class="btn-save" id="lifeFilterApply">应用</button></div>
    </div>`;
    document.body.appendChild(modal);
    modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
    modal.querySelector('.life-filter-x').onclick = () => modal.classList.remove('show');
    modal.querySelector('#lifeFilterReset').onclick = () => {
      currentLifeKind = 'all';
      lifeFilterPacks = [];
      modal.classList.remove('show');
      refreshCardsUI();
    };
    modal.querySelector('#lifeFilterApply').onclick = () => {
      const kind = modal.querySelector('#lifeFilterKinds input:checked');
      currentLifeKind = kind ? kind.value : 'all';
      lifeFilterPacks = Array.from(modal.querySelectorAll('#lifeFilterPacks input:checked')).map(el => el.value);
      lifePacks.forEach(p => {
        const el = modal.querySelector(`#lifeFilterEnable input[value="${p.id}"]`);
        if (el) p.enabled = el.checked;
      });
      lifePackSave();
      modal.classList.remove('show');
      refreshCardsUI();
    };
  }
  const kinds = [['all', '全部'], ['whole', '整句'], ['action', '动作'], ['place', '地点'], ['detail', '细节']];
  modal.querySelector('#lifeFilterKinds').innerHTML = kinds.map(k =>
    `<label><input type="radio" name="lifeKind" value="${k[0]}" ${currentLifeKind === k[0] ? 'checked' : ''}><span>${k[1]}</span></label>`
  ).join('');
  const packOpts = [['general', '通用']].concat(lifePacks.map(p => [p.id, p.name]));
  modal.querySelector('#lifeFilterPacks').innerHTML = packOpts.map(p =>
    `<label><input type="checkbox" value="${p[0]}" ${lifeFilterPacks.indexOf(p[0]) >= 0 ? 'checked' : ''}><span>${lifeSafe(p[1])}</span></label>`
  ).join('');
  modal.querySelector('#lifeFilterEnable').innerHTML = lifePacks.map(p =>
    `<label><input type="checkbox" value="${p.id}" ${p.enabled ? 'checked' : ''}><span>${lifeSafe(p.name)}</span></label>`
  ).join('') || '<p class="life-editor-hint">没有可启用的设定包。</p>';
  modal.classList.add('show');
}

function lifeLibImport(list) {
  const incoming = lifeLibNormalize(list);
  if (!incoming.length) return 0;
  const seen = new Set(lifeLibrary.map(x => x.kind + '|' + x.text));
  let added = 0;
  incoming.forEach(x => {
    const key = x.kind + '|' + x.text;
    if (seen.has(key)) return;
    seen.add(key);
    lifeLibrary.push(x);
    added++;
  });
  lifeLibSave();
  return added;
}

function lifeLibByKind(kind) {
  return lifeLibrary.filter(x => x.kind === kind);
}

function lifeLibWindowHit(w, hour) {
  const f = parseInt(w.from, 10);
  const t = parseInt(w.to, 10);
  if (isNaN(f) || isNaN(t)) return false;
  if (f <= t) return hour >= f && hour < t;
  return hour >= f || hour < t;
}

function lifeLibHours(item, hour) {
  if (!item) return true;
  if (item.windows && item.windows.length) return item.windows.some(w => lifeLibWindowHit(w, hour));
  if (!item.from || !item.to) return true;
  return lifeLibWindowHit(item, hour);
}

function lifeLibWeightAt(item, hour) {
  if (!item) return 1;
  if (item.windows && item.windows.length) {
    let best = 0;
    item.windows.forEach(w => { if (lifeLibWindowHit({ from: w.from, to: w.to }, hour)) best = Math.max(best, w.weight || 1); });
    if (best) return best;
  }
  return item.weight || 1;
}

function lifeLibPick(list, hour) {
  if (!list || !list.length) return null;
  const h = (typeof hour === 'number') ? hour : new Date().getHours();
  const total = list.reduce((sum, item) => sum + lifeLibWeightAt(item, h), 0);
  let roll = Math.random() * total;
  for (const item of list) {
    roll -= lifeLibWeightAt(item, h);
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

function lifeLibCleanPlaces(item) {
  const ids = new Set(lifeLibByKind('place').map(p => p.id));
  return (item && item.places || []).filter(id => ids.has(id));
}

// 拼一句。返回 null 表示当前时间没有可用素材。
function lifeLibComposeAt(hour) {
  // 标了「旅行 / 外地」的素材只在出差旅行时用，不混进居家的归来记录。
  const home = item => lifeEntryActive(item) && !(Array.isArray(item.packs) && item.packs.indexOf('travel') >= 0);
  const places = lifeLibByKind('place').filter(home).filter(p => lifeLibHours(p, hour));
  const actions = lifeLibByKind('action').filter(home).filter(a => lifeLibHours(a, hour));
  const details = lifeLibByKind('detail').filter(home).filter(d => lifeLibHours(d, hour));
  const wholes = lifeLibByKind('whole').filter(home).filter(w => lifeLibHours(w, hour));

  if (wholes.length && (Math.random() < 0.55 || !places.length || !actions.length)) {
    const w = lifeLibPick(wholes, hour);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  if (!places.length || !actions.length) {
    const w = lifeLibPick(wholes, hour);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  // 地点和动作必须互相认，不能先挑地点再硬塞一个不搭的动作。
  const bag = [];
  places.forEach(p => { for (let i = 0; i < Math.max(1, lifeLibWeightAt(p, hour)); i++) bag.push(p); });
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = bag[i]; bag[i] = bag[j]; bag[j] = t;
  }
  let place = null;
  let action = null;
  for (const p of bag) {
    const compatible = actions.filter(a => {
      const raw = Array.isArray(a.places) ? a.places : [];
      if (!raw.length) return true;
      return lifeLibCleanPlaces(a).indexOf(p.id) >= 0;
    });
    if (compatible.length) { place = p; action = lifeLibPick(compatible, hour); break; }
  }
  if (!place || !action) {
    const w = lifeLibPick(wholes, hour);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  let text = place.text + action.text;
  let icon = action.icon || place.icon || '·';
  if (details.length && Math.random() < 0.45) {
    // 在家/在书房这类没出门的地点，不要接“回来的路上”这种细节。
    const stay = /^在/.test(place.text);
    const fit = details.filter(d => {
      if (stay && /^(回来|路上|到家)/.test(d.text)) return false;
      // 动作里已经说了“待了/吃了”，句尾就别再重复一遍。
      if (d.text.indexOf('待了') >= 0 && action.text.indexOf('待了') >= 0) return false;
      if (d.text.indexOf('吃了') >= 0 && action.text.indexOf('吃了') >= 0) return false;
      return true;
    });
    const detail = fit.length ? lifeLibPick(fit, hour) : null;
    if (detail) text += '，' + detail.text;
  }
  return { text: text, icon: icon };
}

// 给归来记录按时间取一条，并避免和已用过的重复。
function lifePickAt(time) {
  return lifeLibComposeAt(new Date(time).getHours());
}

// 在外地时的生活片段：不再用居家的素材，按旅行/出差分开。
const LIFE_TRIP_TRAVEL = [
  ['🌤', '出门前在酒店窗边看了一会儿{place}的天', 6, 10],
  ['🥣', '早上在{place}的街边吃了点当地早饭', 5, 10],
  ['☕', '在{place}的咖啡馆坐了一上午', 9, 13],
  ['🚶', '在{place}的老街慢慢走了一圈', 9, 17],
  ['📷', '在{place}拍了不少照片', 9, 18],
  ['🪑', '走累了在路边歇了一会儿', 10, 18],
  ['🛍️', '在{place}的小店挑了半天', 10, 19],
  ['🛏️', '走累了回酒店躺了一会儿', 13, 18],
  ['🚌', '坐车的时候睡着了', 9, 20],
  ['🍜', '随便找了家小店吃了碗热的', 11, 20],
  ['🌇', '傍晚在{place}的河边走了一段', 17, 20],
  ['🌙', '晚上在酒店附近散了会儿步', 18, 23],
  ['🎁', '在{place}买了点带回去的东西', 10, 21],
  ['📱', '回酒店的路上拍了张{place}的夜景', 18, 23],
  ['🧳', '晚上在酒店收拾了一下行李', 20, 24],
  ['🌙', '很晚了还没睡着，听着外面的声音', 22, 26],
  ['🌸', '在{place}吹了会儿风，路边的花都开了', 9, 18, [3, 4, 5]],
  ['☀️', '太阳很大，在{place}走了会儿就出汗了', 10, 17, [5, 6, 7, 8, 9]],
  ['🌦️', '在{place}突然下了场雨，来得快去得也快', 8, 20, [3, 4, 5, 6, 7, 8, 9]],
  ['⛈️', '在{place}突然下了一场暴雨，躲了会儿雨才继续走', 11, 20, [5, 6, 7, 8, 9]],
  ['🌧️', '雨停之后凉快了不少，在{place}又走了走', 8, 21, [4, 5, 6, 7, 8, 9]],
  ['🍂', '在{place}吹着风，路边的落叶被卷了起来', 9, 18, [9, 10, 11]],
  ['🌤️', '在{place}晒着太阳，风吹过来暖暖的', 9, 17, [11, 12, 1, 2, 3], { warm: true }],
  ['❄️', '在{place}，今天下雪了', 8, 22, [12, 1, 2], { cold: true }],
  ['🌨️', '在{place}看到了这里的雪', 8, 22, [12, 1, 2], { cold: true }],
  ['🧣', '在{place}的街上冻得直搓手', 8, 23, [11, 12, 1, 2, 3], { cold: true }],
  ['☕', '在{place}的咖啡馆里暖和了一会儿', 9, 22, [11, 12, 1, 2, 3], { cold: true }]
];
const LIFE_TRIP_WORK = [
  ['☕', '早上在酒店楼下随便吃了点', 6, 10],
  ['📋', '开完会出来天已经黑了', 17, 21],
  ['🧾', '回酒店又改了一会儿文件', 20, 24],
  ['🍱', '中午和同事在附近吃了碗面', 11, 14],
  ['💻', '在酒店房间里开了个视频会', 9, 22],
  ['🥤', '在{place}的便利店买了瓶水', 8, 22],
  ['🌙', '忙完在窗边站了一会儿', 18, 24],
  ['🚕', '打车回酒店的路上堵了很久', 17, 21],
  ['📱', '很晚了还在回工作消息', 22, 26],
  ['🧳', '临走前把东西都收好了', 15, 22]
];
// 不知道具体去哪的旅行，用不带地名的笼统片段。
const LIFE_TRIP_ANY = [
  ['🚶', '在街上漫无目的地走了一圈', 8, 19],
  ['🍜', '在路边的小店随便吃了点', 10, 21],
  ['🚌', '坐了很久的车，靠着窗睡着了', 8, 21],
  ['🥤', '在便利店买了瓶水', 8, 22],
  ['🛏️', '回住的地方躺了一会儿', 13, 19],
  ['📷', '拍了几张路边的照片', 9, 19],
  ['🌙', '晚上出去散了会儿步', 18, 23],
  ['☕', '在咖啡馆坐了一下午', 13, 18],
  ['🧳', '收拾了一下行李', 19, 24],
  ['🪑', '在车站等了一会儿', 7, 21],
  ['🌇', '傍晚在附近走了走', 17, 21],
  ['📱', '很晚了还没睡着，翻着白天拍的照片', 22, 26],
  ['☀️', '太阳很晒，走了一会儿就出了一身汗', 10, 17, [5, 6, 7, 8, 9]],
  ['🌦️', '路上突然下了一阵雨，躲在屋檐下等它停', 8, 21, [3, 4, 5, 6, 7, 8, 9]],
  ['🌧️', '雨来得快去得也快，很快又出了太阳', 8, 21, [3, 4, 5, 6, 7, 8, 9]],
  ['🍂', '风有点大，路边的叶子被吹得到处都是', 9, 19, [9, 10, 11]]
];
// 去具体地方时的专属片段。
const LIFE_TRIP_PLACE = {
  '桂林': [
    ['🏞️', '在漓江边坐了很久', 9, 18],
    ['🛶', '坐竹筏的时候被溅了一身水', 9, 17],
    ['🌃', '在阳朔的街上逛到天黑', 16, 22],
    ['🍜', '吃了碗桂林米粉', 7, 22]
  ],
  '南宁': [
    ['🍜', '在夜市吃了碗老友粉', 17, 23],
    ['🌉', '在邕江边走了走', 17, 22],
    ['🍢', '在夜市逛了一圈，吃了点烤串', 18, 23],
    ['🌴', '在街上慢悠悠地走，风吹得很舒服', 9, 19]
  ],
  '三亚': [
    ['🌊', '在海边待了一下午', 9, 18],
    ['☀️', '被晒得有点红', 11, 17],
    ['🌙', '晚上在海边听了会儿浪', 18, 23],
    ['🥥', '买了个椰子坐在路边喝', 9, 20]
  ],
  '厦门': [
    ['🏝️', '在鼓浪屿的小巷里绕了半天', 9, 18],
    ['🌊', '在海边吹了会儿风', 9, 20],
    ['🍜', '吃了碗沙茶面', 8, 21],
    ['☕', '在一家老房子里坐了会儿', 10, 19]
  ]
};
// 支持跨午夜的时间段，例如 22:00–26:00 其实是到凌晨 2 点。
function lifeTripHourHit(from, to, h) {
  const end = to % 24;
  const wrap = to > 24 || from > end;
  return wrap ? (h >= from || h < end) : (h >= from && h < to);
}
// 南方暖地：冬天不下雪，只出暖冬片段；北方/日韩/山水地才出雪和冷的片段。
const LIFE_TRIP_WARM_PLACES = ['三亚', '厦门', '桂林', '南宁'];
function lifeTripWeatherAllowed(item, month, raw, known) {
  const months = item[4];
  if (Array.isArray(months) && months.indexOf(month) < 0) return false;
  const opt = item[5];
  if (!opt) return true;
  const warm = known && LIFE_TRIP_WARM_PLACES.indexOf(raw) >= 0;
  if (opt.warm && !warm) return false;
  if (opt.cold && warm) return false;
  return true;
}
function lifeTripPickAt(time, trip) {
  const when = new Date(time);
  const h = when.getHours();
  const month = when.getMonth() + 1;
  const raw = String((trip && trip.place) || '');
  const known = !!raw && raw !== '外地' && raw !== '周边';
  // 知道去哪：旅行/出差分开；不知道去哪：用笼统的外地片段。
  const list = !known ? LIFE_TRIP_ANY
    : ((trip && trip.type === 'trip') ? LIFE_TRIP_WORK : LIFE_TRIP_TRAVEL);
  const seasonal = list.filter(item => lifeTripWeatherAllowed(item, month, raw, known));
  const fit = seasonal.filter(item => lifeTripHourHit(item[2], item[3], h));
  const pool = (fit.length ? fit : seasonal).map(item => ({
    text: item[1], icon: item[0], from: item[2], to: item[3], weight: 3
  }));
  // 具体目的地的专属片段，和通用片段一起抽。
  if (known && LIFE_TRIP_PLACE[raw]) {
    LIFE_TRIP_PLACE[raw].forEach(item => pool.push({ text: item[1], icon: item[0], weight: 2 }));
  }
  // 你自己在生活片段里勾了「旅行 / 外地」的整句，也会一起参与抽取。
  const custom = lifeLibByKind('whole')
    .filter(x => Array.isArray(x.packs) && x.packs.indexOf('travel') >= 0)
    .filter(lifeEntryActive)
    .filter(x => lifeLibHours(x, h));
  custom.forEach(x => pool.push({ text: x.text, icon: x.icon, weight: x.weight, windows: x.windows, from: x.from, to: x.to }));
  const pick = lifeLibPick(pool, h);
  if (!pick) return null;
  const place = known ? raw : '当地';
  return { text: String(pick.text).replace(/\{place\}/g, place), icon: pick.icon || '·' };
}

// ===== 生活片段编辑弹窗 =====
let lifeEditingId = null;
let lifePickingKind = 'whole';
let lifeEditorWindows = [];

function lifeRenderWindows() {
  const box = document.getElementById('lifeWindows');
  if (!box) return;
  box.innerHTML = '';
  lifeEditorWindows.forEach((w, i) => {
    const row = document.createElement('div');
    row.className = 'life-window-row';
    row.innerHTML = `<input type="time" data-from value="${w.from || ''}">
      <span>→</span>
      <input type="time" data-to value="${w.to || ''}">
      <input type="number" min="1" max="9" data-weight value="${w.weight || 3}" title="这个时段的权重">
      <button type="button" data-del title="删掉这个时段">×</button>`;
    row.querySelector('[data-del]').onclick = () => {
      lifeEditorWindows.splice(i, 1);
      lifeRenderWindows();
    };
    box.appendChild(row);
  });
}

function lifeUpdatePlaceholder() {
  const modal = document.getElementById('lifeEditorModal');
  if (!modal) return;
  const kind = modal.querySelector('#lifeKindSel').value;
  const input = modal.querySelector('#lifeTextInput');
  if (!input) return;
  const examples = {
    whole: '例如：去楼下买了早餐和咖啡（完整一句话）',
    action: '例如：买了早餐和咖啡（只写动作，不加地点）',
    place: '例如：去楼下 / 在书房（带介词的地点，不加动作）',
    detail: '例如：回来时顺路买了杯咖啡（接在句尾的补充）'
  };
  input.placeholder = examples[kind] || '';
}

function lifeRenderPackOptions(selected) {
  const box = document.getElementById('lifePacks');
  if (!box) return;
  const picked = new Set(selected || []);
  box.innerHTML = '<b>设定包</b><small>不勾＝通用</small>' + lifePacks.map(p =>
    `<label><input type="checkbox" value="${p.id}" ${picked.has(p.id) ? 'checked' : ''}><span>${lifeSafe(p.name)}${p.enabled ? '' : '（未启用）'}</span></label>`
  ).join('');
}

function lifeReadWindows() {
  const box = document.getElementById('lifeWindows');
  if (!box) return [];
  const out = [];
  box.querySelectorAll('.life-window-row').forEach(row => {
    const from = lifeLibTimeText(row.querySelector('[data-from]').value);
    const to = lifeLibTimeText(row.querySelector('[data-to]').value);
    if (!from || !to) return;
    out.push({ from: from, to: to, weight: Math.min(9, Math.max(1, parseInt(row.querySelector('[data-weight]').value, 10) || 3)) });
  });
  return out;
}

function lifeLibTimeValue(v) {
  return lifeLibTimeText(v) || '';
}

function lifeEditorEl() {
  let modal = document.getElementById('lifeEditorModal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'lifeEditorModal';
  modal.className = 'modal';
  modal.innerHTML = `<div class="panel card-editor-panel life-editor-card">
    <div class="card-editor-head">
      <span>🌙</span>
      <div><h3 id="lifeEditorTitle">新建生活片段</h3><p>用于「归来记录」，不参与聊天回复</p></div>
      <button type="button" class="life-head-del" id="lifeDeleteBtn">删除</button>
    </div>
    <div class="life-editor-body">
      <label class="life-field"><span>分类</span><select id="lifeKindSel"></select></label>
      <div class="life-pack-toggle"><button type="button" id="lifePacksToggle">更多分类（设定包）▾</button></div>
      <div class="life-packs" id="lifePacks"></div>
      <p class="life-editor-hint">勾选「旅行 / 外地」＝只在他出差旅行时出现（分类请用「整句」）；文字里写 {place} 会替换成目的地。</p>
      <label class="life-field"><span>文字</span><input id="lifeTextInput" type="text" maxlength="60" placeholder="例如：去楼下买了早餐和咖啡"></label>
      <div class="life-field-row">
        <label class="life-field life-field-icon"><span>图标</span><input id="lifeIconInput" type="text" maxlength="4" placeholder="☕"></label>
        <label class="life-field life-field-weight"><span>权重</span><input id="lifeWeightInput" type="number" min="1" max="9" value="3"></label>
      </div>
      <p class="life-editor-hint">权重：1 很少出现 · 3 一般 · 5 经常出现，数字越大越容易被抽到。</p>
      <div class="life-windows-head"><span>时段与权重</span><button type="button" class="life-add-window" id="lifeAddWindow">＋ 添加时段</button></div>
      <div class="life-windows" id="lifeWindows"></div>
      <p class="life-editor-hint">不填时段＝任何时间都可能出现；同一件事可以在早/中/晚填不同权重。</p>
      <div class="life-editor-places" id="lifeEditorPlaces"></div>
      <div class="life-editor-preview" id="lifeEditorPreview"></div>
      <button type="button" class="life-try" id="lifePreviewBtn">试拼一句看看</button>
    </div>
    <div class="btns"><button class="btn-cancel" id="lifeCancelBtn">取消</button><button class="btn-save" id="lifeSaveBtn">保存</button></div>
  </div>`;
  document.body.appendChild(modal);
  modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
  const kindSel = modal.querySelector('#lifeKindSel');
  Object.keys(LIFE_KINDS).forEach(k => {
    const opt = document.createElement('option');
    opt.value = k; opt.textContent = LIFE_KINDS[k];
    kindSel.appendChild(opt);
  });
  kindSel.onchange = () => {
    lifePickingKind = kindSel.value;
    const iconInput = modal.querySelector('#lifeIconInput');
    if (!iconInput.value) iconInput.value = LIFE_KIND_ICONS[lifePickingKind] || '';
    lifeRenderPlaceOptions();
    lifeUpdatePlaceholder();
  };
  modal.querySelector('#lifeCancelBtn').onclick = () => modal.classList.remove('show');
  modal.querySelector('#lifePacksToggle').onclick = () => {
    const box = modal.querySelector('#lifePacks');
    box.classList.toggle('show');
  };
  modal.querySelector('#lifeAddWindow').onclick = () => {
    lifeEditorWindows.push({ from: '09:00', to: '17:00', weight: 3 });
    lifeRenderWindows();
    const rows = modal.querySelectorAll('.life-window-row');
    const last = rows[rows.length - 1];
    if (last) last.querySelector('[data-from]').focus();
  };
  modal.querySelector('#lifePreviewBtn').onclick = () => {
    const preview = modal.querySelector('#lifeEditorPreview');
    const hours = [new Date().getHours()];
    for (let i = 0; i < 8; i++) hours.push(Math.floor(Math.random() * 24));
    let sample = null, at = -1;
    for (const h of hours) {
      sample = lifeLibComposeAt(h);
      if (sample) { at = h; break; }
    }
    preview.textContent = sample
      ? `可能拼成（${String(at).padStart(2, '0')}:00 前后）：` + sample.text
      : '库里还没有可用素材，先加几条整句或地点+动作。';
    preview.classList.add('show');
  };
  modal.querySelector('#lifeSaveBtn').onclick = lifeEditorSave;
  modal.querySelector('#lifeDeleteBtn').onclick = lifeEditorDelete;
  return modal;
}

function lifeRenderPlaceOptions() {
  const modal = document.getElementById('lifeEditorModal');
  if (!modal) return;
  const wrap = modal.querySelector('#lifeEditorPlaces');
  const sel = modal.querySelector('#lifeKindSel');
  const isAction = sel && sel.value === 'action';
  wrap.style.display = isAction ? 'block' : 'none';
  if (!isAction) return;
  const checked = new Set((lifeEditorPlaceCache || []));
  const places = lifeLibByKind('place');
  wrap.innerHTML = '<b>能搭哪些地点</b><small>不勾＝不限</small>' + (places.length
    ? places.map(p => `<label><input type="checkbox" value="${p.id}" ${checked.has(p.id) ? 'checked' : ''}><span>${lifeSafe(p.icon)} ${lifeSafe(p.text)}</span></label>`).join('')
    : '<p class="life-editor-hint">还没有地点条目，先在「地点」分类里加几条。</p>');
}

let lifeEditorPlaceCache = [];

function lifeSafe(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function openLifeEditor(item) {
  const modal = lifeEditorEl();
  lifeEditingId = item ? item.id : null;
  lifeEditorPlaceCache = item && Array.isArray(item.places) ? item.places.slice() : [];
  modal.querySelector('#lifeEditorTitle').textContent = item ? '编辑生活片段' : '新建生活片段';
  modal.querySelector('#lifeKindSel').value = item ? item.kind : (LIFE_KINDS[currentLifeKind] ? currentLifeKind : 'whole');
  modal.querySelector('#lifeTextInput').value = item ? item.text : '';
  modal.querySelector('#lifeIconInput').value = item ? item.icon : '';
  modal.querySelector('#lifeWeightInput').value = item ? item.weight : 3;
  const wins = item && Array.isArray(item.windows) && item.windows.length
    ? item.windows
    : (item && item.from && item.to ? [{ from: item.from, to: item.to, weight: item.weight || 3 }] : []);
  lifeEditorWindows = wins.map(w => ({ from: lifeLibTimeValue(w.from), to: lifeLibTimeValue(w.to), weight: w.weight || 3 }));
  lifeRenderWindows();
  lifeRenderPackOptions(item && Array.isArray(item.packs) ? item.packs : []);
  lifeUpdatePlaceholder();
  modal.querySelector('#lifePacks').classList.remove('show');
  modal.querySelector('#lifeEditorPreview').classList.remove('show');
  modal.querySelector('#lifeEditorPreview').textContent = '';
  modal.querySelector('#lifeDeleteBtn').style.display = item ? 'inline-block' : 'none';
  lifePickingKind = modal.querySelector('#lifeKindSel').value;
  lifeRenderPlaceOptions();
  modal.classList.add('show');
  setTimeout(() => modal.querySelector('#lifeTextInput').focus(), 60);
}

function lifeEditorSave() {
  const modal = document.getElementById('lifeEditorModal');
  if (!modal) return;
  const text = modal.querySelector('#lifeTextInput').value.trim();
  if (!text) return showToast('内容不能为空');
  const kind = modal.querySelector('#lifeKindSel').value;
  const windows = lifeReadWindows();
  const first = windows[0] || null;
  const data = {
    kind: kind,
    text: text,
    val: text,
    icon: modal.querySelector('#lifeIconInput').value.trim() || LIFE_KIND_ICONS[kind] || '·',
    from: first ? first.from : '',
    to: first ? first.to : '',
    windows: windows,
    packs: Array.from(modal.querySelectorAll('#lifePacks input:checked')).map(el => el.value),
    weight: windows.length
      ? Math.max.apply(null, windows.map(w => w.weight))
      : Math.min(9, Math.max(1, parseInt(modal.querySelector('#lifeWeightInput').value, 10) || 3)),
    places: kind === 'action'
      ? Array.from(modal.querySelectorAll('#lifeEditorPlaces input:checked')).map(el => el.value)
      : []
  };
  if (lifeEditingId) {
    const item = lifeLibrary.find(x => x.id === lifeEditingId);
    if (item) Object.assign(item, data);
  } else {
    lifeLibrary.push(Object.assign({ id: lifeLibId(kind.charAt(0)) }, data));
  }
  lifeLibSave();
  modal.classList.remove('show');
  if (typeof refreshCardsUI === 'function') refreshCardsUI();
  showToast('已保存');
}

function lifeEditorDelete() {
  if (!lifeEditingId) return;
  const run = () => {
    lifeLibrary = lifeLibrary.filter(x => x.id !== lifeEditingId);
    lifeLibSave();
    const modal = document.getElementById('lifeEditorModal');
    if (modal) modal.classList.remove('show');
    if (typeof refreshCardsUI === 'function') refreshCardsUI();
    showToast('已删除');
  };
  if (typeof showConfirm === 'function') showConfirm('删除生活片段', '确定删除这一条吗？', run);
  else if (confirm('确定删除这一条吗？')) run();
}
