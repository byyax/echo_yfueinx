// ===== 情绪池数据（v13） =====
// 第一格是情绪；第二、三格是进一步状态、通用补充或另一条情绪。
// 文案尽量短；第三格可以带 emoji 或动画。

const MOOD_POOLS = {
  calm: {
    tone: 'mood-calm',
    first: ['平静', '安稳', '松弛'],
    second: ['安心', '淡然', '懒散'],
    third: ['听歌', '发呆', '刷手机'],
    emoji: ['☕', '🎧', '🌿']
  },
  happy: {
    tone: 'mood-happy',
    first: ['开心', '雀跃', '满足'],
    second: ['心里发甜', '想笑', '偷偷高兴'],
    third: ['摸鱼', '喝奶茶', '等你夸'],
    emoji: ['😁', '☺️', '😊', '✨', '🥰']
  },
  excited: {
    tone: 'mood-excited',
    first: ['激动', '兴奋', '心跳快'],
    second: ['上头', '坐不住', '等不及'],
    third: ['想见你', '转圈', '刷消息'],
    emoji: ['🤩', '⚡', '💓']
  },
  intimate: {
    tone: 'mood-intimate',
    first: ['心动', '亲密', '眷恋'],
    second: ['耳热', '想靠近', '不想停'],
    third: ['抱紧', '贴贴', '再待一会', '心跳'],
    emoji: ['💗', '🫶', '💞']
  },
  jealous: {
    tone: 'mood-jealous',
    first: ['吃醋', '泛酸', '在意'],
    second: ['装没事', '闷着', '占有欲'],
    third: ['看那个名字', '不吭声', '等你解释'],
    emoji: ['😤', '😒', '🙄', '💭']
  },
  irritated: {
    tone: 'mood-irritated',
    first: ['烦躁', '闷火', '没耐心'],
    second: ['别扭', '一点就炸', '沉默'],
    third: ['深呼吸', '别惹我', '放下手机'],
    emoji: ['😠', '😡', '😮‍💨']
  },
  sad: {
    tone: 'mood-sad',
    first: ['失落', '委屈', '难过'],
    second: ['鼻酸', '想被哄', '沉默'],
    third: ['忍住', '安静', '等你发现'],
    emoji: ['😔', '😢', '😞', '🥲']
  },
  anxious: {
    tone: 'mood-anxious',
    first: ['不安', '担心', '焦急', '慌张'],
    second: ['心慌', '数秒', '坐不住'],
    third: ['看手机', '转圈', '等回复'],
    emoji: ['😰', '📱']
  },
  anxiety: {
    tone: 'mood-anxiety',
    first: ['焦虑', '焦躁', '心神不宁'],
    second: ['绷着', '静不下来', '想太多'],
    third: ['深呼吸', '刷手机', '睡不着'],
    emoji: ['😟', '😖', '😵‍💫']
  },
  restrained: {
    tone: 'mood-restrained',
    first: ['隐忍', '嘴硬', '克制'],
    second: ['装没事', '其实在意', '不追问'],
    third: ['沉默', '咽回去', '移开视线'],
    emoji: ['😶', '🫥', '🤐']
  },
  waiting: {
    tone: 'mood-waiting',
    first: ['期待', '盼着', '惦记'],
    second: ['耐心', '张望', '偷偷看'],
    third: ['等你', '看手机', '竖起耳朵'],
    emoji: ['👀', '✨']
  },
  sleepy: {
    tone: 'mood-calm',
    first: ['疲惫', '累了', '没精神'],
    second: ['昏昏欲睡', '强撑着', '提不起劲'],
    third: ['揉眼睛', '打哈欠', '等你消息'],
    emoji: ['😴', '🥱']
  },
  clingy: {
    tone: 'mood-intimate',
    first: ['黏人', '赖着', '不想走'],
    second: ['想贴着你', '不想挂', '再待一会'],
    third: ['要抱抱', '凑近', '抓住衣角'],
    emoji: ['🫂', '🐾']
  },
  playful: {
    tone: 'mood-happy',
    first: ['调皮', '想闹', '手痒'],
    second: ['玩心', '坏笑', '想逗你'],
    third: ['发怪表情', '戳你', '逗你笑'],
    emoji: ['😜', '😏']
  },
  proud: {
    tone: 'mood-excited',
    first: ['暗爽', '得意', '受用'],
    second: ['尾巴翘', '心里美', '嘴上不说'],
    third: ['装淡定', '偷笑', '等你再夸'],
    emoji: ['😌', '😏']
  },
  thoughtful: {
    tone: 'mood-waiting',
    first: ['惦记', '挂念', '走神'],
    second: ['想起你', '出神', '偷偷看'],
    third: ['盯着聊天框', '发呆', '想你在干嘛'],
    emoji: ['💭', '🫧']
  },
  // 第二页：更细的情绪，仍然复用现有的气泡色
  shy: {
    tone: 'mood-intimate',
    first: ['害羞', '脸红', '不好意思'],
    second: ['不敢看你', '耳朵热', '想躲'],
    third: ['低头', '抿嘴笑', '偷偷看你'],
    emoji: ['😳', '🫣', '☺️']
  },
  soft: {
    tone: 'mood-intimate',
    first: ['心软', '被你哄好', '舍不得'],
    second: ['气消了', '想靠近', '妥协'],
    third: ['靠过去', '小声', '拉你衣角'],
    emoji: ['🥺', '💗', '🫶']
  },
  sulky: {
    tone: 'mood-irritated',
    first: ['生闷气', '别扭', '不理你'],
    second: ['嘴硬', '闷着', '等你先开口'],
    third: ['背过身', '看别处', '故意慢回'],
    emoji: ['😤', '🙄', '😶']
  },
  touched: {
    tone: 'mood-happy',
    first: ['感动', '眼眶热', '心里一暖'],
    second: ['记住了', '想抱你', '说不出话'],
    third: ['捏紧手机', '吸鼻子', '看着你'],
    emoji: ['🥹', '💞', '✨']
  },
  flustered: {
    tone: 'mood-anxious',
    first: ['慌乱', '手忙脚乱', '心跳乱'],
    second: ['不知道看哪', '说话打结', '耳根热'],
    third: ['抓起手机', '深呼吸', '假装冷静'],
    emoji: ['😵‍💫', '😳', '💓']
  },
  lonely: {
    tone: 'mood-waiting',
    first: ['想念', '空落落', '想见你'],
    second: ['翻聊天记录', '看窗外', '数日子'],
    third: ['等你消息', '抱着枕头', '发呆'],
    emoji: ['🌙', '💭', '🫧']
  },
  lazy: {
    tone: 'mood-calm',
    first: ['慵懒', '不想动', '窝着'],
    second: ['赖床', '放空', '慢吞吞'],
    third: ['晒太阳', '裹被子', '听歌'],
    emoji: ['🛋️', '☀️', '🥱']
  },
  guilty: {
    tone: 'mood-restrained',
    first: ['心虚', '不敢看你', '怕被发现'],
    second: ['装镇定', '移开视线', '小声'],
    third: ['摸鼻子', '清嗓子', '转移话题'],
    emoji: ['😅', '🫣', '😶']
  },
  amused: {
    tone: 'mood-happy',
    first: ['被逗笑', '憋笑', '笑出声'],
    second: ['嘴角压不住', '想拍你', '心情变好'],
    third: ['笑你', '捂嘴', '靠在你肩上'],
    emoji: ['😆', '🤭', '😄']
  },
  nervous: {
    tone: 'mood-anxiety',
    first: ['紧张', '心里打鼓', '忐忑'],
    second: ['怕搞砸', '手心出汗', '反复确认'],
    third: ['深呼吸', '攥手指', '等你回复'],
    emoji: ['😬', '😰', '🫨']
  },
  relieved: {
    tone: 'mood-calm',
    first: ['松口气', '放心了', '踏实'],
    second: ['悬着的心落下', '终于安心', '缓过来'],
    third: ['靠回椅背', '长舒一口气', '笑一下'],
    emoji: ['😮‍💨', '🍃', '☺️']
  },
  eager: {
    tone: 'mood-excited',
    first: ['迫不及待', '等不及', '心痒'],
    second: ['想立刻见你', '坐不住', '一直看时间'],
    third: ['数倒计时', '抓起外套', '发消息'],
    emoji: ['🏃', '⏳', '✨']
  },
  vulnerable: {
    tone: 'mood-sad',
    first: ['脆弱', '撑不住', '有点难受'],
    second: ['想躲起来', '不想逞强', '眼眶发酸'],
    third: ['抱住自己', '小声说', '等你来'],
    emoji: ['🥺', '🫂', '🌧️']
  },
  content: {
    tone: 'mood-calm',
    first: ['惬意', '舒服', '刚刚好'],
    second: ['心里软软的', '不想动', '很满足'],
    third: ['晒太阳', '听你说话', '窝着'],
    emoji: ['🍵', '🌤️', '😌']
  },
  lovesick: {
    tone: 'mood-intimate',
    first: ['相思', '很想你', '心里发烫'],
    second: ['想见你', '翻照片', '念着你的名字'],
    third: ['抱枕头', '看窗外', '等你'],
    emoji: ['💌', '🌙', '💗']
  },
  embarrassed: {
    tone: 'mood-restrained',
    first: ['窘迫', '尴尬', '耳朵红'],
    second: ['想找地缝', '说话打结', '不敢抬头'],
    third: ['捂脸', '清嗓子', '转移话题'],
    emoji: ['😖', '🫣', '😳']
  }
};

// 可以接在任何情绪后面的通用补充
const MOOD_SUPPLEMENTS = [
  '等待', '看手机', '发呆', '想你', '偷看',
  '叹气', '走神', '沉默', '忙自己的', '等你'
];

// 基础权重，总和 100；平静不再压过一切
const MOOD_BASE_WEIGHTS = {
  calm: 14,
  happy: 13,
  waiting: 4,
  excited: 4,
  intimate: 5,
  jealous: 4,
  irritated: 3,
  sad: 3,
  anxious: 3,
  anxiety: 2,
  restrained: 5,
  sleepy: 3,
  clingy: 3,
  playful: 3,
  proud: 2,
  thoughtful: 3,
  shy: 3,
  soft: 3,
  sulky: 2,
  touched: 2,
  flustered: 2,
  lonely: 3,
  lazy: 2,
  guilty: 1,
  amused: 1,
  nervous: 1,
  relieved: 1,
  eager: 1,
  vulnerable: 1,
  content: 1,
  lovesick: 1,
  embarrassed: 1
};

// 切换到「另一条情绪」时的亲和权重：来源情绪 → 目标情绪
// 数值只是相对权重，没列出的目标用默认值 0.45。
const MOOD_TRANSITIONS = {
  calm:        { waiting: 3.0, sleepy: 2.5, thoughtful: 2.0, happy: 2.0, playful: 1.0, anxious: 0.8, sad: 0.5, lazy: 2.5, relieved: 1.5, content: 2.0 },
  happy:       { excited: 4.0, playful: 3.0, intimate: 2.5, proud: 2.0, waiting: 1.5, sad: 0.8, jealous: 0.6, anxious: 0.4, touched: 2.0, soft: 1.5, amused: 2.0 },
  excited:     { happy: 3.5, intimate: 2.5, playful: 2.0, anxious: 1.2, waiting: 1.2, flustered: 1.0, eager: 2.5 },
  intimate:    { clingy: 4.0, happy: 2.5, excited: 2.0, waiting: 1.5, proud: 1.0, jealous: 1.2, shy: 3.0, soft: 2.5, touched: 1.5, lovesick: 2.5 },
  jealous:     { anxious: 3.0, irritated: 2.5, sad: 2.0, restrained: 2.5, waiting: 1.5, calm: 0.5, sulky: 2.0 },
  irritated:   { anxious: 2.5, jealous: 2.0, restrained: 2.0, sad: 1.5, calm: 1.0, sulky: 3.0 },
  sad:         { waiting: 4.0, anxious: 2.5, restrained: 2.0, thoughtful: 2.0, calm: 0.8, happy: 0.4, lonely: 2.5, vulnerable: 2.5 },
  anxious:     { waiting: 3.0, anxiety: 3.0, sad: 2.0, restrained: 2.0, irritated: 1.5, calm: 0.8, flustered: 3.0, nervous: 2.0 },
  anxiety:     { anxious: 3.0, sleepy: 2.0, waiting: 1.5, sad: 1.5, calm: 0.7, flustered: 2.0, nervous: 2.0 },
  restrained:  { sad: 2.5, anxious: 2.0, jealous: 1.5, waiting: 1.5, calm: 1.5, guilty: 3.0, shy: 1.5, embarrassed: 2.0 },
  waiting:     { anxious: 2.5, thoughtful: 3.0, happy: 1.5, sad: 1.5, calm: 1.5, lonely: 3.0 },
  sleepy:      { calm: 3.0, clingy: 2.0, waiting: 1.5, thoughtful: 1.5, happy: 0.8, lazy: 2.0 },
  clingy:      { intimate: 3.5, happy: 1.5, waiting: 1.5, anxious: 1.0, sleepy: 1.0, shy: 1.5, soft: 2.0 },
  playful:     { happy: 3.5, excited: 2.5, intimate: 1.5, proud: 1.2, irritated: 0.8, shy: 1.0 },
  proud:       { happy: 3.0, playful: 2.0, excited: 1.5, intimate: 1.2, calm: 1.0, touched: 1.2 },
  thoughtful:  { waiting: 3.0, calm: 2.0, intimate: 1.5, sad: 1.2, happy: 1.0, sleepy: 1.0, lonely: 2.5 },
  shy:         { intimate: 3.5, flustered: 3.0, soft: 2.5, happy: 1.5, clingy: 1.5, embarrassed: 2.0 },
  soft:        { intimate: 3.5, touched: 2.5, happy: 2.5, clingy: 2.0, shy: 2.0 },
  sulky:       { irritated: 3.0, restrained: 2.5, sad: 2.0, jealous: 1.5, soft: 1.0 },
  touched:     { soft: 3.0, happy: 3.0, intimate: 2.5, lonely: 1.5 },
  flustered:   { shy: 3.0, anxious: 2.5, intimate: 2.0, happy: 1.0, guilty: 1.5, embarrassed: 2.0 },
  lonely:      { thoughtful: 3.0, waiting: 3.0, sad: 2.0, intimate: 1.5, clingy: 1.5, lovesick: 2.0 },
  lazy:        { calm: 3.0, sleepy: 2.5, clingy: 2.0, playful: 1.0, content: 2.0 },
  guilty:      { restrained: 3.0, shy: 2.5, anxious: 2.0, soft: 1.5, embarrassed: 1.5 },
  amused:      { happy: 2.5, playful: 2.0, touched: 1.5 },
  nervous:     { anxious: 3.0, flustered: 2.5, embarrassed: 2.0, relieved: 1.5 },
  relieved:    { calm: 3.0, content: 2.5, happy: 2.0, soft: 1.5 },
  eager:       { excited: 3.0, waiting: 2.5, happy: 2.0, lovesick: 1.5 },
  vulnerable:  { sad: 3.0, lonely: 2.5, soft: 2.0, clingy: 1.5 },
  content:     { calm: 3.0, lazy: 2.5, happy: 2.0, relieved: 2.0 },
  lovesick:    { lonely: 3.0, intimate: 3.0, thoughtful: 2.0, waiting: 1.5 },
  embarrassed: { shy: 3.0, guilty: 2.5, flustered: 2.0, restrained: 1.5 }
};

// 第三格文字对应的动画
const MOOD_ANIM_BY_TEXT = {
  '转圈': 'spin',
  '等你': 'pulse',
  '看手机': 'pulse',
  '刷消息': 'pulse',
  '心跳': 'heartbeat',
  '打哈欠': 'breathe',
  '戳你': 'bounce',
  '忍住': 'fade',
  '心跳乱': 'heartbeat',
  '抱着枕头': 'breathe',
  '拉你衣角': 'pulse'
};
