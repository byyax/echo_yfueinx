// ===== 他主动发来的选择题库 =====
// 改这里就能加题、改选项、改他选完后的回复。
// time 只是“更可能出现”的时段，不会把其他题完全排除，保留随机感。
// weight 越大越容易抽到。
// 选项可以是固定的 options，也可以从 CHOICE_OPTION_POOLS 里随机抽。

const CHOICE_OPTION_POOLS = {
  food_takeout: [
    { text: '热汤面', reply: '行，热汤面。吃点热的舒服。' },
    { text: '寿司', reply: '寿司。那我多点一份你爱吃的。' },
    { text: '小火锅', reply: '小火锅，正好今天有点想吃。' },
    { text: '烤肉', reply: '烤肉。你负责吃，我负责烤。' },
    { text: '煲仔饭', reply: '煲仔饭。锅巴给你。' },
    { text: '炒饭', reply: '炒饭也行，快一点。' },
    { text: '沙拉', reply: '沙拉。今天吃轻一点。' },
    { text: '汉堡', reply: '汉堡。偶尔一次，没关系。' }
  ],
  food_general: [
    { text: '清淡一点', reply: '好，听你的。今晚吃清淡点。' },
    { text: '想吃辣的', reply: '那就吃辣。我去找家靠谱的。' },
    { text: '吃点热的', reply: '热的。汤面还是粥？' },
    { text: '随便吃点', reply: '那我看着买。不会让你吃太敷衍。' },
    { text: '想吃甜的', reply: '甜的。那顺便给你带个小蛋糕。' },
    { text: '你来做主', reply: '好，我来定。你到时候别嫌我选得慢。' }
  ],
  colors: [
    { text: '黑色', reply: '黑色最稳，和我头发一个颜色。', weight: 1 },
    { text: '白色', reply: '白色干净，你拿会好看。', weight: 1 },
    { text: '灰色', reply: '灰色不挑人，放哪儿都不突兀。', weight: 1 },
    { text: '蓝色', reply: '蓝色适合你，安静，也耐看。', weight: 1.5 },
    { text: '绿色', reply: '绿色适合我。和我眼睛一个色。', weight: 1.5 },
    { text: '黄色', reply: '黄色亮一点。你最近可以多点亮色。', weight: 1.5 },
    { text: '粉色', reply: '粉色。看到这个颜色就想到你。', weight: 1.3 },
    { text: '浅亚麻色', reply: '浅亚麻色像你头发。', weight: 1.2 }
  ],
  gifts_trip: [
    { text: '当地小吃', reply: '好，我带点能放得住的。' },
    { text: '小摆件', reply: '看到合适的就买。' },
    { text: '明信片', reply: '给你写一张。' },
    { text: '小饰品', reply: '我看看有没有合适的。' },
    { text: '护手霜', reply: '这个我不太会挑，你教我。' },
    { text: '冰箱贴', reply: '便宜，但你会喜欢。' },
    { text: '咖啡豆', reply: '知道你不一定喝，还是想带。' },
    { text: '围巾', reply: '那边冷，正好。' }
  ],
  gifts_beach: [
    { text: '贝壳', reply: '我挑了一个形状好看的。' },
    { text: '照片', reply: '我拍了几张，洗出来给你。' },
    { text: '明信片', reply: '从海边寄给你。' },
    { text: '手链', reply: '看到一条，觉得适合你。' },
    { text: '海盐糖', reply: '这个不占地方，你尝尝。' },
    { text: '小摆件', reply: '海边小店看到的，觉得你会喜欢。' }
  ]
};

function choicePoolPickMany(pool, count) {
  const copy = pool.slice();
  const picked = [];
  while (copy.length && picked.length < count) {
    const total = copy.reduce((sum, item) => sum + Math.max(0.01, Number(item.weight) || 1), 0);
    let roll = Math.random() * total;
    let index = 0;
    for (; index < copy.length; index++) {
      roll -= Math.max(0.01, Number(copy[index].weight) || 1);
      if (roll <= 0) break;
    }
    picked.push(copy.splice(Math.min(index, copy.length - 1), 1)[0]);
  }
  return picked;
}

const PROACTIVE_CHOICE_POOL = [
  // 吃的
  {
    id: 'food_dinner',
    category: '吃的',
    time: 'evening',
    weight: 4,
    title: '晚上想吃什么？',
    options: [
      { text: '清淡一点', reply: '行，听你的。今晚吃清淡点。' },
      { text: '想吃辣的', reply: '那就吃辣。我去找一家靠谱的。' },
      { text: '你来做主', reply: '好，我来定。你到时候别嫌我选得慢。' }
    ]
  },
  {
    id: 'food_lunch',
    category: '吃的',
    time: 'morning',
    weight: 2,
    title: '中午想吃什么？',
    options: [
      { text: '随便吃点', reply: '那我看着买。不会让你吃太敷衍。' },
      { text: '想吃面', reply: '行，吃面。我也正好想吃点热的。' },
      { text: '你推荐', reply: '那我推荐一家。不好吃算我的。' }
    ]
  },
  {
    id: 'food_sweet',
    category: '吃的',
    time: 'afternoon',
    weight: 2,
    title: '路过甜品店，带哪样？',
    options: [
      { text: '小蛋糕', reply: '好，小蛋糕。我让他们少放点糖。' },
      { text: '泡芙', reply: '那就泡芙。你一次别吃太多。' },
      { text: '不用带', reply: '真不用？那我只买自己的。' }
    ]
  },
  {
    id: 'food_breakfast',
    category: '吃的',
    time: 'morning',
    weight: 1,
    title: '明天早上想吃什么？',
    options: [
      { text: '面包牛奶', reply: '好，我明天顺路买。' },
      { text: '想吃热的', reply: '那我去买热的。你起来就能吃。' },
      { text: '你看着办', reply: '行，那我看着办。' }
    ]
  },
  {
    id: 'drink_tea',
    category: '吃的',
    time: 'afternoon',
    weight: 2,
    title: '给你带杯喝的？',
    options: [
      { text: '奶茶', reply: '好，奶茶。三分糖还是少冰？' },
      { text: '咖啡', reply: '咖啡。你晚上还睡得着吗？' },
      { text: '不用', reply: '那我给自己买。你渴了再说。' }
    ]
  },
  {
    id: 'food_home',
    category: '吃的',
    time: 'evening',
    weight: 2,
    title: '今晚在家吃还是出去？',
    options: [
      { text: '在家', reply: '在家。那我看看冰箱里有什么。' },
      { text: '出去', reply: '出去。我订个位置。' },
      { text: '你安排', reply: '好，我来安排。' }
    ]
  },
  {
    id: 'food_takeout_pick',
    category: '吃的',
    time: 'evening',
    weight: 4,
    title: '我在看外卖，这几样都想吃，你帮我选一个？',
    optionsFrom: 'food_takeout',
    minOptions: 3,
    maxOptions: 4
  },
  {
    id: 'food_what',
    category: '吃的',
    time: 'evening',
    weight: 3,
    title: '你觉得吃什么比较好？',
    optionsFrom: 'food_general',
    minOptions: 2,
    maxOptions: 4
  },
  {
    id: 'color_cup',
    category: '小物',
    weight: 2,
    title: '想买个新杯子，这几个颜色你觉得哪个？',
    optionsFrom: 'colors',
    minOptions: 3,
    maxOptions: 4
  },
  {
    id: 'color_scarf',
    category: '小物',
    weight: 1,
    title: '看到一条围巾，选哪个颜色？',
    optionsFrom: 'colors',
    minOptions: 2,
    maxOptions: 4
  },
  {
    id: 'gift_trip',
    category: '出差',
    weight: 2,
    title: '这次出差，想给你带个东西。你想要什么？',
    optionsFrom: 'gifts_trip',
    minOptions: 2,
    maxOptions: 3
  },
  {
    id: 'gift_beach',
    category: '旅行',
    weight: 1,
    title: '从海边回来，想给你带个礼物。你猜是什么？',
    optionsFrom: 'gifts_beach',
    minOptions: 2,
    maxOptions: 3
  },
  {
    id: 'shared_weekend',
    category: '共同行程',
    weight: 2,
    scheduleInvite: true,
    title: '这周末要不要一起出去走走？'
  },

  // 周末 / 短途
  {
    id: 'weekend_walk',
    category: '周末',
    time: 'weekend',
    weight: 4,
    title: '周六下午要不要出去走走？',
    options: [
      { text: '去看展', reply: '好，我去看看最近有什么展。' },
      { text: '随便逛逛', reply: '那就随便走。走累了就找地方坐。' },
      { text: '在家待着', reply: '也行。那我在家陪你。' }
    ]
  },
  {
    id: 'weekend_stay',
    category: '周末',
    time: 'weekend',
    weight: 3,
    title: '这周末想不想去近一点的地方住一晚？',
    options: [
      { text: '山里', reply: '山里。那我去找个安静点的地方。' },
      { text: '海边', reply: '海边。我看看天气，别赶上下雨。' },
      { text: '你安排', reply: '好，我来安排。你只要人到就行。' }
    ]
  },
  {
    id: 'weekend_movie',
    category: '周末',
    time: 'weekend',
    weight: 2,
    title: '晚上看个电影？',
    options: [
      { text: '去影院', reply: '行，去影院。我来买票。' },
      { text: '在家看', reply: '在家看。你想看什么类型？' },
      { text: '不想看', reply: '那就不看。做点别的。' }
    ]
  },
  {
    id: 'weekend_snow',
    category: '周末',
    time: 'winter',
    weight: 2,
    title: '冬天要不要一起去崇礼滑雪？',
    options: [
      { text: '去', reply: '好，那我把时间空出来。' },
      { text: '怕冷', reply: '怕冷也行。那我在室内等你。' },
      { text: '你决定', reply: '那我决定。到时候你跟着我。' }
    ]
  },
  {
    id: 'weekend_surf',
    category: '周末',
    time: 'summer',
    weight: 2,
    title: '想不想跟我去万宁冲浪？',
    options: [
      { text: '去', reply: '好。那我看看机票和浪况。' },
      { text: '下次', reply: '行，下次。你先答应着。' },
      { text: '你教我', reply: '可以。摔了别怪我。' }
    ]
  },

  // 小物件
  {
    id: 'object_cup',
    category: '小物',
    weight: 2,
    title: '看到两个杯子，你觉得哪个？',
    options: [
      { text: '磨砂白', reply: '那就磨砂白。干净，放你桌上也好看。' },
      { text: '墨绿', reply: '墨绿。这个颜色耐看。' },
      { text: '你选', reply: '那我选墨绿。你要是反悔再换。' }
    ]
  },
  {
    id: 'object_catbed',
    category: '小物',
    weight: 2,
    title: '大运的新窝，选哪个颜色？',
    options: [
      { text: '米白', reply: '米白。跟客厅的毯子配。' },
      { text: '灰蓝', reply: '灰蓝也行。大运趴上去应该好看。' },
      { text: '你决定', reply: '那我决定。买回来它不睡也得睡。' }
    ]
  },
  {
    id: 'object_lamp',
    category: '小物',
    weight: 1,
    title: '书房想加一盏灯，暖光还是白光？',
    options: [
      { text: '暖光', reply: '暖光。晚上看着不刺眼。' },
      { text: '白光', reply: '白光。你看书清楚一点。' },
      { text: '你看着买', reply: '好，我看着买。' }
    ]
  },

  // 出差 / 带什么
  {
    id: 'trip_shanghai',
    category: '出差',
    time: 'weekday',
    weight: 2,
    title: '下周去趟上海，要不要给你带点什么？',
    options: [
      { text: '带点吃的', reply: '好，我带。你有什么特别想吃的吗？' },
      { text: '小东西', reply: '行，我看到合适的就买。' },
      { text: '不用带', reply: '那我轻装去。回来给你带句话。' }
    ]
  },
  {
    id: 'trip_shenzhen',
    category: '出差',
    time: 'weekday',
    weight: 1,
    title: '过几天要去深圳，你想让我带什么回来？',
    options: [
      { text: '当地小吃', reply: '好，我找点能带上飞机的。' },
      { text: '随便看看', reply: '那我随便看看。看到有意思的就买。' },
      { text: '你早点回来', reply: '好。我尽量早点回来。' }
    ]
  },
  {
    id: 'trip_choice',
    category: '出差',
    time: 'evening',
    weight: 1,
    title: '出差那几天，你想让我每天给你发消息吗？',
    options: [
      { text: '想', reply: '好，那我每天都发。' },
      { text: '不用太频繁', reply: '行，我有空就发。' },
      { text: '你方便就好', reply: '那我看着来。' }
    ]
  },

  // 日常 / 猫
  {
    id: 'cat_miss',
    category: '日常',
    weight: 2,
    title: '大运今天一直趴在我旁边，你说它是不是想你了？',
    options: [
      { text: '它想我了', reply: '我看是。它今天格外黏人。' },
      { text: '是你想我', reply: '……被你看出来了。' },
      { text: '抱它来', reply: '好，我抱它过去。' }
    ]
  },
  {
    id: 'daily_music',
    category: '日常',
    time: 'evening',
    weight: 1,
    title: '今晚想听点什么？',
    options: [
      { text: '你唱', reply: '我唱可以。你别笑。' },
      { text: '放歌', reply: '好，那我放。' },
      { text: '安静一会儿', reply: '那就安静一会儿。我在。' }
    ]
  },
  {
    id: 'daily_weekend',
    category: '日常',
    time: 'weekend',
    weight: 1,
    title: '今天想怎么过？',
    options: [
      { text: '懒着', reply: '那就懒着。我去把窗帘拉上。' },
      { text: '出去走走', reply: '好，那我们出去。' },
      { text: '你安排', reply: '行，我来安排。' }
    ]
  }
];
