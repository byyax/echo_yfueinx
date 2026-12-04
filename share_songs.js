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
  { title: '形容', artist: '沈以诚', lyric: '可能不经意看你一眼，百米冲刺都会停下，只恨科技不够发达，逆着时光回去陪你从小长大。'},
  { title: '亲密爱人', artist: '梅艳芳', lyric: '亲爱的人，亲密的爱人，谢谢你这么长的时间陪着我。'},
  { title: 'Perfect', artist: 'Ed Sheeran', lyric: 'Darling, you look perfect tonight/亲爱的，今晚的你完美无比。'},
  { title: 'Just the Way You Are', artist: 'Bruno Mars', lyric: "When I see your face/当我凝望你的脸，There's not a thing that I would change/没有任何一处我想改变。"},
  { title: "I'm Yours", artist: 'Jason Mraz', lyric: "I won't hesitate no more  no more/我不会再犹豫了。It cannot wait/不能再等了，I'm yours/我属于你。"},
  { title: 'First Love', artist: '宇多田ヒカル', lyric: "You are always gonna be my love/你永远都会是我的爱。I'll remember to love/我会记得如何去爱。"},
  { title: '115万キロのフィルム', artist: 'Official髭男dism', lyric: 'ほら ここで君が笑うシーンが見どころなんだからさ/看，这里你笑起来的场景才是重点啊。'},
  { title: '11:11', artist: '태연 (太妍)', lyric: '내 맘은 시계 속의 두 바늘처럼 같은 곳을 두고 맴돌기만 해/我的心就像时钟里的两根指针，只在同一个地方流连徘徊。'},
  { title: '宝贝', artist: '张悬', lyric: '我的宝贝宝贝 给你一点甜甜，让你今夜都好眠。我的小鬼小鬼 逗逗你的眉眼，让你喜欢这世界。'},
  { title: '天下无双', artist: '陈奕迅', lyric: '若问世界谁无双，会令昨天明天也闪亮。定是答 你从无双。'},
  { title: '唯一', artist: '告五人', lyric: '我真的爱你，句句不轻易。眼神中飘移，总是在关键时刻清楚洞悉。'},
  { title: 'All of Me', artist: 'John Legend', lyric: "Cause all of me loves all of you/因为我的全部都爱着全部的你。Love your curves and all your edges/爱你的曲线与棱角。All your perfect imperfections/爱你所有完美的不完美。"},
  { title: 'Lover', artist: 'Taylor Swift', lyric: 'Can I go where you go/我能追随你的脚步去任何地方吗？Can we always be this close forever and ever/我们能永远这样亲密吗？'},
  { title: 'I LOVE...', artist: 'Official髭男dism', lyric: 'I love その続きを贈らせて/请让我把“我爱你”的后续送给你。'},
  { title: '给你宇宙', artist: '脸红的思春期', lyric: '줄게 내 galaxy/把我的宇宙都给你。'},
  { title: '从头', artist: '陈粒', lyric: '拼什么图案，听谁的判断，我有我答案。我要我勇敢，自己才是彼岸。'},
  { title: '烂泥', artist: '草东没有派对', lyric: '我想要说的，前人们都说过了。我想要做的，有钱人都做过了。'},
  { title: 'Creep', artist: 'Radiohead', lyric: "But I'm a creep/但我只是一个怪人，I'm a weirdo/一个不合时宜的人。What the hell am I doing here/我到底在这里做什么？I don't belong here/我不属于这里。"},
  { title: '曾经我也想过一了百了', artist: '中岛美嘉', lyric: '因为有像你这样的人出生，我对世界稍微有了好感。'},
  { title: '전부 거짓말 (全是谎言)', artist: 'B.A.P', lyric: '전부 거짓말 잊을 수 있단 말/说能忘记你全部都是谎言，내가 널 제일 잘 알아 잘 알아/我最了解你 最了解，누구보다 더 잘 알아/比谁都了解你。우린 사랑했잖아/我们不是相爱吗？'},
  { title: '心率 (Like a Dream)', artist: '鹿晗', lyric: '上一秒这里还是倾盆大雨，这一秒我的心就因你晴空万里。'},
  { title: '心率 (Like a Dream)', artist: '鹿晗', lyric: '好奇你的名字你的过去，想用美丽形容你的忧郁。'},
  { title: '心率 (Like a Dream)', artist: '鹿晗', lyric: '想牵着着你穿过水泥森林，穿过众人目光不怕穿过闲言碎语，为你不管是否迷失自己，只要是你好的坏的都可以。'},
  { title: '遇见', artist: '郑润泽', lyric: '请把你的手给我，再次把心交给我，有很多个冬天，我们一起冬眠。'},
  { title: '遇见', artist: '郑润泽', lyric: '我们走过的迷宫，相遇前肯定激动，下一次的见面，会有一点腼腆。'},
  { title: '普通女孩', artist: '沙一汀EL', lyric: '她歪着脑袋总在问我，如果我会失败，我要我每处伤口是你亲手缠的绷带。'},
  { title: 'What Is Love (Chinese Ver.)', artist: 'EXO-M', lyric: '爱无所不在，会让我忘记伤害分担悲哀学习关怀，吵过 哭过 还能拥抱，请你告诉我如果这样就是爱。'},
  { title: 'What Is Love (Chinese Ver.)', artist: 'EXO-M', lyric: '当我牵你手全世界羡慕不已，当你吻我才懂这感觉不会更改，他们说的天长地久也许已不在，但你可信赖我是不顾一切去爱你的人。'},
  { title: 'What Is Love (Chinese Ver.)', artist: 'EXO-M', lyric: '爱是突如其来的意外，你让我变成最佳男人，只要在你身边生命变得光彩。'},
  { title: 'What Is Love (Chinese Ver.)', artist: 'EXO-M', lyric: 'I lost my mind，当你走进我视线，就在你周围 整个世界 get in slow motion，'},
  { title: 'What Is Love (Chinese Ver.)', artist: 'EXO-M', lyric: '我无法不想你 是否这样就是爱，只想让你笑得像个纯真小孩，只想给你安慰像个朋友般的依赖。'},
























];
