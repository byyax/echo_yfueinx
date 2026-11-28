// ===== 只分享、不进入播放器的歌单 =====
// 直接往数组里加歌即可；播放器不会出现这些歌，聊天里只发音乐卡片和一句歌词。
// 字段：title 歌名、artist 歌手、lyric 想分享的那一句歌词。
const SHARE_ONLY_SONGS = [
  // { title: '歌名', artist: '歌手', lyric: '想分享的那一句歌词' },
  { title: 'Good Things', artist: 'NINE PERCENT', lyric: '一吻还要一吻不能停，我已爱你爱到不聪明。'},
  { title: '我想叫醒你啊kkluv', artist: 'kkluv', lyric: '请你再离我近点baby baby，只有你才能够慢慢save me girl。'},
  { title: '我想叫醒你啊kkluv', artist: 'kkluv', lyric: '和你坐上离开家的飞机，爱你是艺术那我是毕加索。'},
  { title: '花,太阳,彩虹,你', artist: 'Mai/法老/王锐淇Ricky/NoLabelCrew', lyric: '我想看清你的脸 点了一根火柴，除了你的可爱，脑中只剩空白。'},
  { title: '花,太阳,彩虹,你', artist: 'Mai/法老/王锐淇Ricky/NoLabelCrew', lyric: '我对你的思念写进纸和笔，好想你在我的梦里出现。'},
  { title: '暴风雨', artist: 'Higher Brothers/HARIKIRI', lyric: '对你的爱就像雨下了一夜未停。'},
  { title: '달빛 (月光)', artist: 'GOT7', lyric: '내게서 눈을 때지말고/不要从我这里离开视线，내게 더 다가와 널 알 수 있게/请更靠近我 让我更了解你。아무도 널 보지 못하게 할래/我会让任何人都看不到你，달빛에 널 감춰 나만 볼 수 있게/藏在月光中只让我看见。'},
  { title: 'Butterfly', artist: 'BTS', lyric: '곁에 머물러줄래/就停留在我身边好吗？내게 약속해줄래/答应我好吗？손 대면 날아갈까 부서질까/如果用手触碰会飞走吗 会破碎吗？겁나 겁나 겁나/害怕 害怕 害怕。'},
  { title: '아침부터 아침까지 (ah-ah) (从早上开始到早上为止)', artist: 'Teen Top', lyric: '나는 너랑 단 둘이/我就想你和我两个人，아침부터 아침까지 단 둘이/我们两个人从早上到晚上，어디 가지 마요 Baby/哪里都不要去 Baby。'},
  { title: '아침부터 아침까지 (ah-ah) (从早上开始到早上为止)', artist: 'Teen Top', lyric: '매일 보는 밤하늘도/就算是每天都看着的夜空，오늘따라 멋지게/今晚却格外美丽，우리를 반기는데/像是在迎接我们，대체 너는 어디에/可是你到底在哪里，빨리 와 빨리 와/快过来 快过来，준비하지 않아도 완벽하니까/就算不做准备也可以 因为你是完美的。'},
  { title: 'Fiction (小说)', artist: 'Beast', lyric: '지금 너는 내 옆에 있다고 그렇게 믿고 있어 난/现在你在我的身旁 我依然如此坚信着。'},
  { title: 'Fiction (小说)', artist: 'Beast', lyric: '사랑해 사랑해 사랑해 사랑해 사랑해 이 세 글자만/我爱你 我爱你 我爱你 我爱你 我爱你 我依然写着。'},
  { title:'52hz(Alice version', artist: 'KnowKnow', lyric: '唉 你能不能不要再叹气，都答应会对你更偏心，不想看你浪费时间，就呆在房间自言自语一天。'},
  { title:'52hz(Alice version', artist: 'KnowKnow', lyric: '你以为你懂我的心情，已经好久没看到你，我家WiFi用你的名字，一联网我就想到你。'},









];
