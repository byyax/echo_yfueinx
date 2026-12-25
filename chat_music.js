// ===== 音乐系统 =====
// 曲库 = 内置曲目（听书节选 / 歌单，走模拟播放 + 计时歌词）+ 本地导入 mp3（IndexedDB，退出不丢）
// 歌词：内置曲目自带时间轴；本地歌可以导入 .lrc，跟音频逐句对齐。

const MUSIC_LIBRARY = [
  // —— 内置歌单（顺序按指定图）——
  // 实际播放 music/stream 里的 128kbps 压缩版，减少手机流量和缓冲卡顿。
  // fallbackSrc 指向原始文件，压缩版缺失时仍能播放。
  { kind: 'song', title: "글쎄 (I Don't Know)", artist: 'SEVENTEEN', src: 'music/stream/track01_seventeen.mp3?v=20261128j', fallbackSrc: 'music/SEVENTEEN - 글쎄.mp3', lrc: 'music/SEVENTEEN - 글쎄.lrc' },
  { kind: 'song', title: '两个视线, 一个视线', artist: 'EXO', src: 'music/stream/track01b_exo_two_views.mp3?v=20261210a', fallbackSrc: 'music/EXO - 两个视线, 一个视线.mp3', lrc: 'music/EXO - 两个视线, 一个视线.lrc' },
  { kind: 'song', title: '달빛 (月光)', artist: 'GOT7', src: 'music/stream/track02_got7.mp3?v=20261128j', fallbackSrc: 'music/GOT7 - 달빛.mp3', lrc: 'music/GOT7 - 달빛.lrc' },
  { kind: 'song', title: '月光 (Moonlight)', artist: 'EXO-M', src: 'music/stream/track02b_exo_moonlight.mp3?v=20261204h', fallbackSrc: 'music/EXO-M - 月光 (Moonlight).mp3', lrc: 'music/EXO-M - 月光 (Moonlight).lrc' },
  { kind: 'song', title: '기억을 걷는 밤 (Walk On Memories)', artist: 'EXO', src: 'music/stream/track02c_exo_walk_on_memories.mp3?v=20261219a', fallbackSrc: 'music/EXO - 기억을 걷는 밤 (Walk On Memories).mp3', lrc: 'music/EXO - 기억을 걷는 밤 (Walk On Memories).lrc' },
  { kind: 'song', title: 'Winter Heat', artist: 'EXO', src: 'music/stream/track02d_exo_winter_heat.mp3?v=20261225a', fallbackSrc: 'music/EXO - Winter Heat.mp3', lrc: 'music/EXO - Winter Heat.lrc' },
  { kind: 'song', title: '야간비행', artist: 'MC Sniper / Rachael Yamagata', src: 'music/stream/track03d_mc_sniper_night_flight.mp3?v=20261214a', fallbackSrc: 'music/MC Sniper - 야간비행.mp3', lrc: 'music/MC Sniper - 야간비행.lrc' },
  { kind: 'song', title: 'ANSWER', artist: '극한데뷔 야생돌', src: 'music/stream/track03_answer.mp3?v=20261128j', fallbackSrc: 'music/극한데뷔 야생돌 - ANSWER.mp3', lrc: 'music/극한데뷔 야생돌 - ANSWER.lrc' },
  { kind: 'song', title: 'Girl x Friend (女 x 友)', artist: 'EXO', src: 'music/stream/track03c_exo_girl_friend.mp3?v=20261212a', fallbackSrc: 'music/EXO - Girl x Friend (女 x 友).mp3', lrc: 'music/EXO - Girl x Friend (女 x 友).lrc' },
  { kind: 'song', title: 'first snow', artist: '松下優也', src: 'music/stream/track03b_first_snow.mp3?v=20261202a', fallbackSrc: 'music/松下優也 - first snow.mp3', lrc: 'music/松下優也 - first snow.lrc' },
  { kind: 'song', title: 'I NEED U', artist: 'BTS (防弹少年团)', src: 'music/stream/track04_bts_i_need_u.mp3?v=20261128j', fallbackSrc: 'music/BTS (防弹少年团) - I NEED U.mp3', lrc: 'music/BTS (防弹少年团) - I NEED U.lrc' },
  { kind: 'song', title: 'RUN', artist: 'BTS (防弹少年团)', src: 'music/stream/track04b_bts_run.mp3?v=20261219q', fallbackSrc: 'music/BTS (防弹少年团) - RUN.mp3', lrc: 'music/BTS (防弹少年团) - RUN.lrc' },
  { kind: 'song', title: '아침부터 아침까지 (ah-ah)', artist: 'Teen Top', src: 'music/stream/track03e_teen_top_ah_ah.mp3?v=20261219r', fallbackSrc: 'music/Teen Top - 아침부터 아침까지 (ah-ah).mp3', lrc: 'music/Teen Top - 아침부터 아침까지 (ah-ah).lrc' },
  { kind: 'song', title: 'Mr. "Broken Heart"（"心碎"先生）', artist: '松下優也', src: 'music/stream/track05_matsuura.mp3?v=20261128j', fallbackSrc: 'music/松下優也 - Mr. Broken Heart.mp3', lrc: 'music/松下優也 - Mr. Broken Heart.lrc' },
  { kind: 'song', title: '明知故犯', artist: 'Max李玄', src: 'music/stream/track06_max.mp3?v=20261128j', fallbackSrc: 'music/Max李玄 - 明知故犯.mp3', lrc: 'music/Max李玄 - 明知故犯.lrc' },
  { kind: 'song', title: 'My Lady (Chinese Ver.)', artist: 'EXO', src: 'music/stream/track07_exo.mp3?v=20261128j', fallbackSrc: 'music/EXO - My Lady (Chinese Ver.).mp3', lrc: 'music/EXO - My Lady (Chinese Ver.).lrc' },
  { kind: 'song', title: '茉莉', artist: 'JBcob林泽贤 / 张泳浩', src: 'music/stream/track08_jasmine.mp3?v=20261128j', fallbackSrc: 'music/JBcob林泽贤,张泳浩 - 茉莉.mp3', lrc: 'music/JBcob林泽贤,张泳浩 - 茉莉.lrc' },
  { kind: 'song', title: '雪化作泪滴 (Old Tape)', artist: 'Cheeze / Trazzy / 雾明', src: 'music/stream/track09_snow.mp3?v=20261128j', fallbackSrc: 'music/Cheeze,Trazzy,雾明 - 雪化作泪滴 (Old Tape).mp3', lrc: 'music/Cheeze,Trazzy,雾明 - 雪化作泪滴 (Old Tape).lrc' },
  { kind: 'song', title: 'Too Late', artist: 'After 7', src: 'music/stream/track07b_after7_too_late.mp3?v=20261210g', fallbackSrc: 'music/After 7 - Too Late.mp3', lrc: 'music/After 7 - Too Late.lrc' },
  { kind: 'song', title: 'My Love', artist: 'Dok2 / 朴宰范', src: 'music/stream/track10_my_love.mp3?v=20261128j', fallbackSrc: 'music/Dok2,朴宰范 - My Love.mp3', lrc: 'music/Dok2,朴宰范 - My Love.lrc' },
  { kind: 'song', title: '21st Century Girl', artist: 'BTS (防弹少年团)', src: 'music/stream/track13_bts_21st_century_girl.mp3?v=20261214a', fallbackSrc: 'music/BTS (防弹少年团) - 21st Century Girl.mp3', lrc: 'music/BTS (防弹少年团) - 21st Century Girl.lrc' },
  { kind: 'song', title: 'Boy In Luv', artist: 'BTS (防弹少年团)', src: 'music/stream/track11_bts_boy_in_luv.mp3?v=20261128j', fallbackSrc: 'music/BTS (防弹少年团) - Boy In Luv.mp3', lrc: 'music/BTS (防弹少年团) - Boy In Luv.lrc' },
  { kind: 'song', title: "Don't Go Back Tonight", artist: 'TizzyT', src: 'music/stream/track12_tizzyt.mp3?v=20261128j', fallbackSrc: "music/TizzyT - Don't Go Back Tonight.mp3", lrc: "music/TizzyT - Don't Go Back Tonight.lrc" },

  // —— 白噪音（96kbps 压缩版，原始文件作兜底）——
  { kind: 'song', title: '夏雨打叶', artist: '白噪音', src: 'music/stream/white_noise_rain.mp3?v=20261212j', fallbackSrc: 'music/white_noise_rain.mp3?v=20261212j' },
  { kind: 'song', title: '炉焰温声', artist: '白噪音', src: 'music/stream/white_noise_fireplace.mp3?v=20261212j', fallbackSrc: 'music/white_noise_fireplace.mp3?v=20261212j' },
  { kind: 'song', title: '汤涌清音', artist: '白噪音', src: 'music/stream/white_noise_boiling.mp3?v=20261212j', fallbackSrc: 'music/white_noise_boiling.mp3?v=20261212j' },
  { kind: 'song', title: '雪夜壁炉', artist: '白噪音', src: 'music/stream/white_noise_snowfire.mp3?v=20261212p', fallbackSrc: 'music/white_noise_snowfire.mp3?v=20261212p' },
  { kind: 'song', title: '极地冰流', artist: '白噪音', src: 'music/stream/white_noise_iceflow.mp3?v=20261212p', fallbackSrc: 'music/white_noise_iceflow.mp3?v=20261212p' }
];

// 运行时歌单：内置在前，本地导入追加在后
const MUSIC_PLAYLIST = MUSIC_LIBRARY.map(s => Object.assign({}, s));

// ===== 曲库排序 / 隐藏（后台批量管理用） =====
const MUSIC_ORDER_KEY = 'echo_music_order_v3';
const MUSIC_HIDDEN_KEY = 'echo_music_hidden';

function musicKey(s) {
  if (!s) return '';
  // 内置曲目即使挂了本地 mp3，也用固定 key，排序不会因为“导入/移除音频”而变化
  const isBuiltin = (typeof MUSIC_LIBRARY !== 'undefined') &&
    MUSIC_LIBRARY.some(x => x.title === s.title && (x.artist || '') === (s.artist || ''));
  if (isBuiltin) return 'b:' + (s.title || '') + '|' + (s.artist || '');
  return s.trackId ? 't:' + s.trackId : 'b:' + (s.title || '') + '|' + (s.artist || '');
}
function readMusicKeyList(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}
function writeMusicKeyList(key, arr) {
  try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
}
function readHiddenMusic() { return readMusicKeyList(MUSIC_HIDDEN_KEY); }
function writeHiddenMusic(arr) { writeMusicKeyList(MUSIC_HIDDEN_KEY, arr); }

// 启动时先把被隐藏的内置曲目去掉
(function applyHiddenMusicAtBoot() {
  const hidden = new Set(readHiddenMusic());
  if (!hidden.size) return;
  for (let i = MUSIC_PLAYLIST.length - 1; i >= 0; i--) {
    if (!MUSIC_PLAYLIST[i].trackId && hidden.has(musicKey(MUSIC_PLAYLIST[i]))) {
      MUSIC_PLAYLIST.splice(i, 1);
    }
  }
})();

function saveMusicOrder() {
  writeMusicKeyList(MUSIC_ORDER_KEY, MUSIC_PLAYLIST.map(musicKey));
}
function applyMusicOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const pos = new Map(order.map((k, i) => [k, i]));
  const playing = MUSIC_PLAYLIST[musicIndex];
  MUSIC_PLAYLIST.sort((a, b) => {
    const ia = pos.has(musicKey(a)) ? pos.get(musicKey(a)) : Infinity;
    const ib = pos.has(musicKey(b)) ? pos.get(musicKey(b)) : Infinity;
    return ia - ib;
  });
  if (playing) {
    const idx = MUSIC_PLAYLIST.indexOf(playing);
    if (idx >= 0) musicIndex = idx;
  }
}

// 已保存过自定义顺序时，把新加的 EXO-M 月光插到 GOT7 月光后面。
(function ensureMoonlightOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:月光 (Moonlight)|EXO-M';
  const got7 = order.indexOf('b:달빛 (月光)|GOT7');
  if (got7 < 0) return;
  const current = order.indexOf(key);
  if (current === got7 + 1) return;
  if (current >= 0) order.splice(current, 1);
  const anchor = order.indexOf('b:달빛 (月光)|GOT7');
  order.splice(anchor + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 야간비행 放到 Winter Heat / 기억을 걷는 밤 后面（都没有时放到 EXO-M 月光后面）。
(function ensureNightFlightOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:야간비행|MC Sniper / Rachael Yamagata';
  const anchorKey = order.indexOf('b:Winter Heat|EXO') >= 0
    ? 'b:Winter Heat|EXO'
    : (order.indexOf('b:기억을 걷는 밤 (Walk On Memories)|EXO') >= 0
      ? 'b:기억을 걷는 밤 (Walk On Memories)|EXO'
      : 'b:月光 (Moonlight)|EXO-M');
  const anchor = order.indexOf(anchorKey);
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf(anchorKey);
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 Winter Heat 放到 기억을 걷는 밤 后面（没有这首时放到 EXO-M 月光后面）。
(function ensureWinterHeatOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:Winter Heat|EXO';
  const anchorKey = order.indexOf('b:기억을 걷는 밤 (Walk On Memories)|EXO') >= 0
    ? 'b:기억을 걷는 밤 (Walk On Memories)|EXO'
    : 'b:月光 (Moonlight)|EXO-M';
  const anchor = order.indexOf(anchorKey);
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf(anchorKey);
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 기억을 걷는 밤 放到 EXO-M 月光后面、야간비행 前面。
(function ensureWalkOnMemoriesOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:기억을 걷는 밤 (Walk On Memories)|EXO';
  const anchor = order.indexOf('b:月光 (Moonlight)|EXO-M');
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf('b:月光 (Moonlight)|EXO-M');
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 Too Late 放到雪化作泪滴后面。
(function ensureTooLateOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:Too Late|After 7';
  const anchor = order.indexOf('b:雪化作泪滴 (Old Tape)|Cheeze / Trazzy / 雾明');
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf('b:雪化作泪滴 (Old Tape)|Cheeze / Trazzy / 雾明');
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把新加的两个视线插到 SEVENTEEN 和 GOT7 月光之间。
(function ensureTwoViewsOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:两个视线, 一个视线|EXO';
  const prev = order.indexOf("b:글쎄 (I Don't Know)|SEVENTEEN");
  const next = order.indexOf('b:달빛 (月光)|GOT7');
  if (prev < 0 && next < 0) {
    // 排序表里一首锚点都没有：直接放第二首，别让它被排到末尾。
    if (order.indexOf(key) < 0) { order.splice(1, 0, key); writeMusicKeyList(MUSIC_ORDER_KEY, order); }
    return;
  }
  const anchor = prev >= 0 ? prev : Math.max(0, next - 1);
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  order.splice(anchor + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 RUN 放到 I NEED U 后面。
(function ensureRunOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:RUN|BTS (防弹少年团)';
  const anchor = order.indexOf('b:I NEED U|BTS (防弹少年团)');
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf('b:I NEED U|BTS (防弹少年团)');
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 21st Century Girl 放到 My Love 后面。
(function ensure21stCenturyGirlOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:21st Century Girl|BTS (防弹少年团)';
  const anchor = order.indexOf('b:My Love|Dok2 / 朴宰范');
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf('b:My Love|Dok2 / 朴宰范');
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把新加的 Girl x Friend 放到 ANSWER 后面、first snow 前面。
(function ensureGirlFriendOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:Girl x Friend (女 x 友)|EXO';
  const anchor = order.indexOf('b:ANSWER|극한데뷔 야생돌');
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor + 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf('b:ANSWER|극한데뷔 야생돌');
  order.splice(at + 1, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

// 已保存过自定义顺序时，把 Teen Top 的 ah-ah 放到“心碎先生”前面。
(function ensureTeenTopOrder() {
  const order = readMusicKeyList(MUSIC_ORDER_KEY);
  if (!order.length) return;
  const key = 'b:아침부터 아침까지 (ah-ah)|Teen Top';
  const anchorKey = 'b:Mr. "Broken Heart"（"心碎"先生）|松下優也';
  const anchor = order.indexOf(anchorKey);
  if (anchor < 0) return;
  const current = order.indexOf(key);
  if (current === anchor - 1) return;
  if (current >= 0) order.splice(current, 1);
  const at = order.indexOf(anchorKey);
  order.splice(at, 0, key);
  writeMusicKeyList(MUSIC_ORDER_KEY, order);
})();

const musicBar = document.getElementById('musicBar');
const musicHandle = document.getElementById('musicHandle');
const musicTitleEl = document.getElementById('musicTitle');
const musicProgressTrack = document.getElementById('musicProgressTrack');
const musicProgressFill = document.getElementById('musicProgressFill');
const musicSeekTip = document.getElementById('musicSeekTip');
const musicArtistEl = document.getElementById('musicArtist');
const musicPlayBtn = document.getElementById('musicPlayBtn');
const musicPrevBtn = document.getElementById('musicPrevBtn');
const musicNextBtn = document.getElementById('musicNextBtn');
const musicCloseBtn = document.getElementById('musicCloseBtn');
const musicAddBtn = document.getElementById('musicAddBtn');
const musicModeBtn = document.getElementById('musicModeBtn');
const musicFileInput = document.getElementById('musicFileInput');
const signatureBarEl = document.getElementById('signatureBar');
const signatureWrapperEl = document.querySelector('.signature-wrapper');

let musicIndex = 0;
let musicPlaying = false;
let musicBarOpen = false;
let savedSignatureText = '';
let musicLoading = false;
let musicLoadProgress = -1;
let musicError = '';
let audioErrorAt = 0;
let musicLoadTimer = null;
// 手机网络/大文件首播常常超过 20 秒。只要还有数据在进来，就重新计时；
// 完全没有新数据超过 45 秒才判定超时。
const MUSIC_LOAD_TIMEOUT_MS = 45000;

function clearMusicLoadTimer() {
  if (musicLoadTimer) { clearTimeout(musicLoadTimer); musicLoadTimer = null; }
}
function startMusicLoadTimer() {
  clearMusicLoadTimer();
  musicLoadTimer = setTimeout(() => {
    if (!musicLoading || !musicPlaying) return;
    musicLoading = false;
    musicLoadProgress = -1;
    musicError = '加载超时';
    musicPlaying = false;
    try { musicAudio.pause(); } catch (e) {}
    updateMusicBarUI();
    showToast('这首歌加载超时，检查网络或文件是否已上传');
  }, MUSIC_LOAD_TIMEOUT_MS);
}

// 播放模式：list 列表循环 / one 单曲循环 / shuffle 随机
const PLAY_MODES = ['list', 'one', 'shuffle'];
const PLAY_MODE_LABEL = { list: '列表循环', one: '单曲循环', shuffle: '随机播放' };
const PLAY_MODE_ICON = { list: '🔁', one: '🔂', shuffle: '🔀' };
let playMode = 'list';
try { playMode = localStorage.getItem('echo_play_mode') || 'list'; } catch (e) {}
if (PLAY_MODES.indexOf(playMode) < 0) playMode = 'list';

function applyPlayModeUI() {
  if (!musicModeBtn) return;
  setIconText(musicModeBtn, PLAY_MODE_ICON[playMode]);
  musicModeBtn.title = PLAY_MODE_LABEL[playMode];
}
function cyclePlayMode() {
  playMode = PLAY_MODES[(PLAY_MODES.indexOf(playMode) + 1) % PLAY_MODES.length];
  try { localStorage.setItem('echo_play_mode', playMode); } catch (e) {}
  applyPlayModeUI();
  showToast(PLAY_MODE_LABEL[playMode]);
}

// 播放时钟（模拟曲目走虚拟时间，本地歌走 audio.currentTime）
let simTime = 0;
let clockTimer = null;
let lyricLines = [];
let lyricIdx = -1;
let lyricTitle = '';

const musicAudio = new Audio();
musicAudio.preload = 'auto';
musicAudio.playsInline = true;
musicAudio.setAttribute('playsinline', '');
musicAudio.setAttribute('webkit-playsinline', '');

function currentSong() { return MUSIC_PLAYLIST[musicIndex] || null; }
function isLocalSong(song) { return !!(song && song.src); }

// 曲库列表 / 播放器上显示歌词状态
function lyricBadge(song) {
  const lines = lyricsFor(song);
  if (!lines.length) return '';
  return lines.some(l => l.tr) ? ' · 双语' : ' · 有词';
}

function setupMusicMarquee(el, text, active) {
  if (!el) return;
  if (el.dataset.marqueeText === text && el.classList.contains('marquee')) return;
  el.dataset.marqueeText = text;
  el.classList.remove('marquee');
  el.textContent = text;
  if (!active) return;
  requestAnimationFrame(() => {
    const tooLong = el.scrollWidth > el.clientWidth + 4 || text.length > 12;
    if (!tooLong) return;
    el.classList.add('marquee');
    el.innerHTML = `<span class="marquee-track"><span>${escapeHtml(text)}</span><span aria-hidden="true">${escapeHtml(text)}</span></span>`;
  });
}

function updateMusicProgress() {
  if (!musicProgressFill) return;
  const d = musicAudio.duration;
  const pct = (d && isFinite(d)) ? Math.max(0, Math.min(100, (musicAudio.currentTime / d) * 100)) : 0;
  musicProgressFill.style.width = pct + '%';
}

function musicTimeLabel(sec) {
  if (!sec || !isFinite(sec)) return '00:00';
  const s = Math.max(0, Math.floor(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function showMusicSeekTip(ratio) {
  if (!musicSeekTip) return;
  const d = musicAudio.duration;
  if (!d || !isFinite(d)) return;
  musicSeekTip.textContent = `${musicTimeLabel(d * ratio)} / ${musicTimeLabel(d)}`;
  musicSeekTip.style.left = Math.max(6, Math.min(94, ratio * 100)) + '%';
  musicSeekTip.classList.add('show');
}

function musicSeekFromEvent(e) {
  if (!musicProgressTrack) return;
  const rect = musicProgressTrack.getBoundingClientRect();
  if (!rect.width) return;
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const d = musicAudio.duration;
  if (d && isFinite(d)) {
    musicAudio.currentTime = d * ratio;
    updateMusicProgress();
    showMusicSeekTip(ratio);
  }
}

if (musicProgressTrack) {
  let seeking = false;
  const startSeek = e => {
    seeking = true;
    musicProgressTrack.classList.add('seeking');
    try { musicProgressTrack.setPointerCapture(e.pointerId); } catch (err) {}
    musicSeekFromEvent(e);
    e.preventDefault();
    e.stopPropagation();
  };
  musicProgressTrack.addEventListener('pointerdown', startSeek);
  musicProgressTrack.addEventListener('pointermove', e => { if (seeking) musicSeekFromEvent(e); });
  const endSeek = () => {
    seeking = false;
    musicProgressTrack.classList.remove('seeking');
    if (musicSeekTip) setTimeout(() => musicSeekTip.classList.remove('show'), 320);
  };
  musicProgressTrack.addEventListener('pointerup', endSeek);
  musicProgressTrack.addEventListener('pointercancel', endSeek);
}
musicAudio.addEventListener('timeupdate', updateMusicProgress);
musicAudio.addEventListener('durationchange', updateMusicProgress);
musicAudio.addEventListener('loadedmetadata', updateMusicProgress);

function updateMusicBarUI() {
  const song = currentSong();
  if (!song) {
    if (musicTitleEl) musicTitleEl.textContent = '暂无歌曲';
    if (musicArtistEl) musicArtistEl.textContent = '请点击 ＋ 导入本地音频';
    if (musicPlayBtn) setIconText(musicPlayBtn, '▶');
    if (musicBar) musicBar.classList.remove('playing');
    return;
  }
  if (musicTitleEl) setupMusicMarquee(musicTitleEl, song.title, true);
  if (musicArtistEl) {
    const tag = (song.kind === 'song' && !song.src) ? '暂无音频'
      : (song.trackId ? '本地导入' : (song.src ? '本地文件' : (song.kind === 'book' ? '听书' : '歌单')));
    const loadText = musicLoadProgress >= 0 ? ` · 加载 ${musicLoadProgress}%` : ' · 加载中…';
    const status = musicLoading ? loadText : (musicError ? ' · ' + musicError : '');
    musicArtistEl.textContent = `${song.artist} · ${tag}${lyricBadge(song)} · ${musicIndex + 1}/${MUSIC_PLAYLIST.length}${status}`;
  }
  if (musicPlayBtn) setIconText(musicPlayBtn, musicLoading ? '⏳' : (musicPlaying ? '⏸' : '▶'));
  if (musicBar) {
    musicBar.classList.toggle('playing', musicPlaying);
    musicBar.classList.toggle('loading', !!musicLoading);
  }
  const loadTrack = document.getElementById('musicLoadTrack');
  const loadFill = document.getElementById('musicLoadFill');
  const loadLabel = document.getElementById('musicLoadLabel');
  if (loadTrack && loadFill) {
    loadTrack.classList.toggle('show', !!musicLoading);
    if (musicLoadProgress >= 0) {
      loadFill.classList.remove('indeterminate');
      loadFill.style.width = Math.max(0, Math.min(100, musicLoadProgress)) + '%';
    } else {
      loadFill.style.width = '';
      loadFill.classList.add('indeterminate');
    }
  }
  if (loadLabel) {
    loadLabel.textContent = musicLoadProgress >= 0 ? `${musicLoadProgress}%` : '加载中';
    const pos = musicLoadProgress >= 0 ? Math.max(6, Math.min(94, musicLoadProgress)) : 50;
    loadLabel.style.left = pos + '%';
  }
  updateMusicProgress();
}

// ===== 歌词 =====
// 支持双语：同一个时间戳写两行（第一行原文、第二行译文），或者单独导入一份 .zh.lrc。
function parseLRC(text) {
  const raw = [];
  String(text || '').split(/\r?\n/).forEach(line => {
    const tags = line.match(/\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g);
    if (!tags) return;
    const body = line.replace(/\[[^\]]*\]/g, '').trim();
    if (!body) return;
    tags.forEach(tag => {
      const p = tag.match(/\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/);
      if (!p) return;
      const ms = p[3] ? parseInt(p[3].padEnd(3, '0'), 10) : 0;
      raw.push({ t: parseInt(p[1], 10) * 60 + parseInt(p[2], 10) + ms / 1000, text: body });
    });
  });
  raw.sort((a, b) => a.t - b.t);

  // 时间戳几乎相同的第二行，认作译文
  const out = [];
  raw.forEach(item => {
    const last = out[out.length - 1];
    if (last && Math.abs(last.t - item.t) < 0.35 && !last.tr && last.text !== item.text) {
      last.tr = item.text;
    } else {
      out.push({ t: item.t, text: item.text, tr: null });
    }
  });
  return out;
}

function lyricsFor(song) {
  if (!song) return [];
  if (song.lines && song.lines.length) return song.lines;
  let raw = null;
  try { raw = localStorage.getItem('echo_lyric_' + song.title); } catch (e) {}
  // 自己导入的歌词优先；没有就用随项目带的内置歌词
  if (!raw && typeof BUILTIN_LYRICS !== 'undefined') raw = BUILTIN_LYRICS[song.title] || null;
  if (!raw) return [];
  if (!song._lyr || song._lyrRaw !== raw) {
    song._lyrRaw = raw;
    song._lyr = parseLRC(raw);
  }
  return song._lyr || [];
}

function currentPlayTime() {
  const song = currentSong();
  if (isLocalSong(song)) return musicAudio.currentTime || 0;
  return simTime;
}

function renderLyricLine(text, dur, translation) {
  if (!signatureBarEl) return;
  const twoLine = !!(translation && translation !== text);
  signatureBarEl.classList.toggle('two-line', twoLine);
  signatureBarEl.classList.toggle('single-lyric', !twoLine);
  if (twoLine) {
    signatureBarEl.innerHTML = '';
    const main = document.createElement('span'); main.className = 'lyric-main';
    const mi = document.createElement('span'); mi.className = 'lyric-inner'; mi.textContent = translation;
    main.appendChild(mi);
    const orig = document.createElement('span'); orig.className = 'lyric-orig';
    const oi = document.createElement('span'); oi.className = 'lyric-inner'; oi.textContent = text;
    orig.appendChild(oi);
    signatureBarEl.appendChild(main);
    signatureBarEl.appendChild(orig);
  } else {
    signatureBarEl.innerHTML = '';
    const line = document.createElement('span');
    line.className = 'lyric-line';
    line.textContent = text;
    signatureBarEl.appendChild(line);
  }
  signatureBarEl.style.setProperty('--line-dur', Math.max(1.2, dur || 4) + 's');
  signatureBarEl.classList.remove('lyric-scroll');
  enableLyricPan(Math.max(1.2, dur || 4));
  void signatureBarEl.offsetWidth;
  signatureBarEl.classList.add('lyric-scroll');
}

// 歌词超出气泡宽度时，跟着这一句的时长慢慢滚完
function enableLyricPan(lineDur) {
  if (!signatureBarEl) return;
  const bar = signatureBarEl;
  bar.classList.remove('pan-bar', 'pan-both');
  bar.style.removeProperty('--pan-shift');
  bar.style.removeProperty('--pan-dur');
  bar.querySelectorAll('.pan-line').forEach(el => {
    el.classList.remove('pan-line');
    el.querySelectorAll('.lyric-inner').forEach(inner => {
      inner.style.removeProperty('--pan-shift');
      inner.style.removeProperty('--pan-dur');
    });
  });

  const cs = getComputedStyle(bar);
  const avail = bar.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  if (avail <= 0) return;
  // 滚完整句正好接到下一句，读起来不会半截被切
  const durFor = () => Math.max(2, Number(lineDur) || 4) + 's';

  const line = bar.querySelector('.lyric-line');
  if (line) {
    // 单行：♪ 在滚动内容里，一起跟着滚动，所以不用额外留位置
    const shift = Math.round(line.getBoundingClientRect().width - avail);
    if (shift > 4) {
      bar.style.setProperty('--pan-shift', `-${shift + 2}px`);
      bar.style.setProperty('--pan-dur', durFor());
      bar.classList.add('pan-bar');
    }
    return;
  }
  // 双语两行：让两行从同一个左边出发，按同一个速度一起滚，避免上下错位
  const parts = [];
  bar.querySelectorAll('.lyric-main, .lyric-orig').forEach(el => {
    const inner = el.querySelector('.lyric-inner');
    const shift = el.scrollWidth - el.clientWidth;
    if (inner) parts.push({ el, inner, shift });
  });
  const maxShift = parts.reduce((m, p) => Math.max(m, p.shift), 0);
  if (maxShift > 4) {
    bar.classList.add('pan-both');
    parts.forEach(({ el, inner, shift }) => {
      if (shift <= 4) return;
      const secs = Math.max(0.8, (Number(lineDur) || 4) * (shift / maxShift));
      inner.style.setProperty('--pan-shift', `-${shift + 2}px`);
      inner.style.setProperty('--pan-dur', secs + 's');
      el.classList.add('pan-line');
    });
  }
}

function renderMusicModeTitle(song) {
  if (!signatureBarEl) return;
  signatureBarEl.classList.remove('two-line', 'single-lyric', 'pan-bar', 'pan-both');
  signatureBarEl.style.removeProperty('--pan-shift');
  signatureBarEl.style.removeProperty('--pan-dur');
  signatureBarEl.textContent = song ? song.title : '';
  signatureBarEl.classList.remove('lyric-scroll');
  void signatureBarEl.offsetWidth;
  signatureBarEl.classList.add('lyric-scroll');
}

function lyricTick() {
  if (!lyricLines.length) return;
  const t = currentPlayTime();
  let idx = -1;
  for (let i = 0; i < lyricLines.length; i++) {
    if (lyricLines[i].t <= t + 0.08) idx = i; else break;
  }
  if (idx === lyricIdx) return;
  lyricIdx = idx;
  if (idx >= 0) {
    const cur = lyricLines[idx];
    const next = lyricLines[idx + 1];
    renderLyricLine(cur.text, next ? next.t - cur.t : 4.5, cur.tr);
  }
}

function startLyricSession() {
  const song = currentSong();
  if (!signatureBarEl || !signatureWrapperEl) return;
  savedSignatureText = chatSettings.signature || savedSignatureText;
  signatureWrapperEl.classList.add('music-mode');
  signatureBarEl.classList.add('lyric-bubble');
  lyricIdx = -1;
  lyricLines = lyricsFor(song);
  lyricTitle = song ? song.title : '';
  // 先亮歌名，第一句时间点到了再切歌词
  renderMusicModeTitle(song);
  if (lyricLines.length) lyricTick();
}

function stopLyricSession() {
  if (signatureBarEl) {
    signatureBarEl.classList.remove('lyric-scroll', 'lyric-bubble', 'two-line', 'single-lyric', 'pan-bar', 'pan-both');
    signatureBarEl.style.removeProperty('--line-dur');
    signatureBarEl.style.removeProperty('--pan-shift');
    signatureBarEl.style.removeProperty('--pan-dur');
    const restoreText = chatSettings.signature || savedSignatureText || '这个人很懒，什么都没留下';
    if (typeof setSignatureText === 'function') setSignatureText(restoreText);
    else signatureBarEl.textContent = restoreText;
  }
  if (signatureWrapperEl) signatureWrapperEl.classList.remove('music-mode');
  lyricLines = [];
  lyricIdx = -1;
}

// ===== 双语歌词预览：只在本地演示，不写入歌词和聊天数据 =====
let lyricDemoTimer = null;
window.previewBilingualLyrics = function () {
  if (!signatureBarEl || !signatureWrapperEl) return '页面还没准备好';
  if (signatureWrapperEl.classList.contains('music-mode')) return '先暂停正在播放的歌，再预览';
  const demo = [
    { text: 'I keep every little moment with you', tr: '和你有关的每个瞬间 我都收着', dur: 5.5 },
    { text: 'Even the silence feels warm when you are near', tr: '只要你在旁边 连安静都是暖的', dur: 6 },
    { text: 'If the night gets too long, I will stay until morning', tr: '把回忆收进心中的抽屉 想要永远收藏你的美丽 每一秒都不舍得忘记', dur: 9 },
    { text: 'So sleep now, I am right here', tr: '睡吧 我就在这儿', dur: 5 }
  ];
  savedSignatureText = chatSettings.signature || savedSignatureText;
  signatureWrapperEl.classList.add('music-mode');
  signatureBarEl.classList.add('lyric-bubble');
  let i = 0;
  const playNext = () => {
    if (musicPlaying) { lyricDemoTimer = null; return; }
    if (i >= demo.length) { lyricDemoTimer = null; stopLyricSession(); return; }
    const d = demo[i++];
    renderLyricLine(d.text, d.dur, d.tr);
    lyricDemoTimer = setTimeout(playNext, d.dur * 1000);
  };
  playNext();
  return '双语歌词预览开始，约 25 秒';
};
if (/[?&]lyricdemo=1(&|$)/.test(location.search)) {
  setTimeout(() => window.previewBilingualLyrics(), 1200);
}

// 清掉某首歌手动导入过、会盖住内置歌词的那份本地歌词
window.clearSongLyric = function (title) {
  if (!title) return '用法：echoDebug.clearLyric("歌名")';
  try { localStorage.removeItem('echo_lyric_' + title); } catch (e) {}
  const song = MUSIC_PLAYLIST.find(s => s.title === title);
  if (song) { song._lyr = null; song._lyrRaw = null; }
  if (musicPlaying && currentSong() && currentSong().title === title) startLyricSession();
  renderMusicList();
  return '已清除《' + title + '》的本地歌词，现在用内置歌词';
};

// ===== 时钟：驱动模拟播放和歌词同步 =====
function stopClock() {
  if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
}
function startClock() {
  stopClock();
  clockTimer = setInterval(() => {
    if (!musicPlaying) return;
    const song = currentSong();
    if (!song) return;
    if (isLocalSong(song)) {
      lyricTick();
      return;
    }
    simTime += 0.2;
    lyricTick();
    const total = lyricLines.length ? lyricLines[lyricLines.length - 1].t + 5 : 30;
    if (simTime >= total) autoAdvance();
  }, 200);
}

// ===== 播放控制 =====
function loadAudioForCurrent() {
  const song = currentSong();
  if (!song) return;
  if (isLocalSong(song)) {
    if (musicAudio.getAttribute('src') !== song.src) {
      musicError = '';
      musicAudio.src = song.src;
      try { musicAudio.load(); } catch (e) {}
    }
  } else {
    musicLoading = false;
    musicError = '';
    musicAudio.removeAttribute('src');
    try { musicAudio.load(); } catch (e) {}
    musicAudio.pause();
  }
}

// 手机边下边播很容易在弱网下卡顿。这里把整首下载成 Blob 再交给 audio，
// 播放阶段就不需要再从网络取数据；同一首会缓存，切回来不用重新下。
const audioBlobCache = new Map();
const audioBlobPending = new Map();
let audioPrepareToken = 0;
// 暂停/切到陪着我时，把后台还在进行的整首下载停掉，别和陪伴白噪音抢带宽。
const audioFetchAborts = new Set();
function abortAudioFetches() {
  audioFetchAborts.forEach(c => { try { c.abort(); } catch (e) {} });
  audioFetchAborts.clear();
}
// 只有正在播的这一首的下载进度可以写进加载条，预加载别的歌不显示、不抢进度。
let activeAudioLoadSrc = '';
const AUDIO_BLOB_CACHE_MAX = 8;

// 下载过的歌存进浏览器 Cache Storage：刷新、重开页面也不用再下。
const AUDIO_DISK_CACHE = 'echo_audio_v1';
const AUDIO_DISK_CACHE_MAX_BYTES = 48 * 1024 * 1024;
// 当前已缓存在磁盘上的音频地址，用来在歌单/音乐管理里打“已缓存”标记。
const cachedAudioUrls = new Set();
function audioCacheKey(url) {
  try { return new URL(url, location.href).href; } catch (e) { return String(url || ''); }
}
// 本地测试（file://、localhost/127.0.0.1，或加 ?cachedemo=1）时没有网站缓存，自动预览“已缓存”标记样式。
const AUDIO_CACHE_PREVIEW = /[?&]cachedemo=1(?:&|$)/.test(location.search || '')
  || location.protocol === 'file:'
  || /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(location.hostname || '');
function isAudioCached(song) {
  if (!song || song.trackId) return false; // 本地导入的歌不标缓存，免得和内置歌混在一起
  if (AUDIO_CACHE_PREVIEW) return true;
  return !!(song.src && cachedAudioUrls.has(audioCacheKey(song.src)));
}
function refreshAudioCacheMarks() {
  if (typeof renderMusicList === 'function') renderMusicList();
  if (typeof renderMusicManageList === 'function') renderMusicManageList();
}
async function readDiskAudio(url) {
  if (!('caches' in window)) return null;
  try {
    const cache = await caches.open(AUDIO_DISK_CACHE);
    const res = await cache.match(url);
    if (!res) return null;
    cachedAudioUrls.add(audioCacheKey(url));
    const blob = await res.blob();
    return blob && blob.size ? blob : null;
  } catch (e) { return null; }
}
function writeDiskAudio(url, blob) {
  if (!('caches' in window) || !blob || !blob.size) return;
  if (blob.size > AUDIO_DISK_CACHE_MAX_BYTES) return; // 白噪音这类超大文件不占空间
  caches.open(AUDIO_DISK_CACHE)
    .then(cache => cache.put(url, new Response(blob)))
    .then(() => { cachedAudioUrls.add(audioCacheKey(url)); refreshAudioCacheMarks(); })
    .catch(() => {});
}
// 歌单里已经不存在或换了版本的音频，把旧缓存清掉，避免白占空间和播到旧文件。
async function pruneDiskAudioCache() {
  if (!('caches' in window)) return;
  try {
    const valid = new Set();
    MUSIC_PLAYLIST.forEach(s => {
      if (!s) return;
      if (s.src) valid.add(new URL(s.src, location.href).href);
      if (s.fallbackSrc) valid.add(new URL(s.fallbackSrc, location.href).href);
    });
    const cache = await caches.open(AUDIO_DISK_CACHE);
    const keys = await cache.keys();
    cachedAudioUrls.clear();
    for (const req of keys) {
      if (!valid.has(req.url)) await cache.delete(req);
      else cachedAudioUrls.add(req.url);
    }
    refreshAudioCacheMarks();
  } catch (e) {}
}
window.refreshAudioCacheMarks = function() {
  cachedAudioUrls.clear();
  pruneDiskAudioCache();
};

function canPrefetchBlob(song) {
  return !!(song && song.src && !/^data:/i.test(song.src) && !/^blob:/i.test(song.src));
}

function cacheAudioBlob(key, url) {
  audioBlobCache.set(key, url);
  const currentSrc = musicAudio.getAttribute('src');
  for (const [oldKey, oldUrl] of audioBlobCache) {
    if (audioBlobCache.size <= AUDIO_BLOB_CACHE_MAX) break;
    if (oldUrl === currentSrc) continue;
    audioBlobCache.delete(oldKey);
    try { URL.revokeObjectURL(oldUrl); } catch (e) {}
  }
}

function fetchAudioBlob(song) {
  if (!canPrefetchBlob(song)) return Promise.resolve('');
  if (audioBlobCache.has(song.src)) return Promise.resolve(audioBlobCache.get(song.src));
  if (audioBlobPending.has(song.src)) return audioBlobPending.get(song.src);

  const p = (async () => {
    const candidates = [song.src, song.fallbackSrc].filter(Boolean);
    let lastError = null;
    for (const url of candidates) {
      try {
        const cachedBlob = await readDiskAudio(url);
        if (cachedBlob) {
          if (musicLoading && activeAudioLoadSrc === song.src) {
            musicLoadProgress = 99;
            updateMusicBarUI();
          }
          const objectUrl = URL.createObjectURL(cachedBlob);
          cacheAudioBlob(song.src, objectUrl);
          return objectUrl;
        }
        const ctrl = new AbortController();
        audioFetchAborts.add(ctrl);
        let res;
        try {
          res = await fetch(url, { cache: 'force-cache', signal: ctrl.signal });
        } finally {
          audioFetchAborts.delete(ctrl);
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        let blob;
        if (res.body && res.body.getReader) {
          const reader = res.body.getReader();
          const chunks = [];
          const total = Number(res.headers.get('content-length')) || 0;
          let received = 0;
          let lastProgressAt = 0;
          while (true) {
            const part = await reader.read();
            if (part.done) break;
            if (part.value && part.value.length) {
              chunks.push(part.value);
              received += part.value.length;
              // 预加载时不要动播放器的进度条；只有当前播放的这首歌可以写进度。
              if (musicLoading && activeAudioLoadSrc === song.src) {
                startMusicLoadTimer();
                if (total > 0) {
                  musicLoadProgress = Math.min(99, Math.round(received / total * 100));
                  const now = Date.now();
                  if (now - lastProgressAt > 120) {
                    lastProgressAt = now;
                    updateMusicBarUI();
                  }
                }
              }
            }
          }
          blob = new Blob(chunks, { type: res.headers.get('content-type') || 'audio/mpeg' });
        } else {
          blob = await res.blob();
        }
        if (!blob.size) throw new Error('empty audio');
        writeDiskAudio(url, blob);
        const objectUrl = URL.createObjectURL(blob);
        cacheAudioBlob(song.src, objectUrl);
        return objectUrl;
      } catch (err) {
        if (err && (err.name === 'AbortError' || (err.cause && err.cause.name === 'AbortError'))) throw err;
        lastError = err;
      }
    }
    throw lastError || new Error('audio fetch failed');
  })().finally(() => audioBlobPending.delete(song.src));

  audioBlobPending.set(song.src, p);
  return p;
}

function prefetchAudioBlob(song) {
  if (!canPrefetchBlob(song)) return;
  fetchAudioBlob(song).catch(() => {});
}

async function playLocalSong(song, seek) {
  if (!song || !isLocalSong(song)) return;
  const token = ++audioPrepareToken;
  try { musicAudio.pause(); } catch (e) {}
  musicLoading = true;
  musicLoadProgress = -1;
  musicError = '';
  activeAudioLoadSrc = song.src;
  startMusicLoadTimer();
  updateMusicBarUI();

  // 先整首下载再播；下载过程看得见进度，同一首会缓存，切回来不用再下。
  let blobUrl = '';
  try {
    blobUrl = await fetchAudioBlob(song);
  } catch (err) {
    console.warn('[music] blob fetch failed, fallback to stream', song.title, err && err.message);
  }
  if (token !== audioPrepareToken || !musicPlaying) return;

  const src = blobUrl || song.src;
  if (musicAudio.getAttribute('src') !== src) {
    musicAudio.src = src;
    try { musicAudio.load(); } catch (e) {}
  }
  try {
    if (seek > 0) musicAudio.currentTime = seek;
    await musicAudio.play();
  } catch (err) {
    if (token !== audioPrepareToken || !musicPlaying) return;
    clearMusicLoadTimer();
    musicLoading = false;
    musicError = '播放失败';
    musicPlaying = false;
    updateMusicBarUI();
    console.warn('[music] play rejected', err && err.name, song.title, song.src);
    if (Date.now() - audioErrorAt > 4000) {
      audioErrorAt = Date.now();
      showToast(`${song.title}：播放失败，检查文件是否存在`);
    }
  }
}

// 打开歌单时先把当前这首下载成 Blob，点播放时不用再从网络边下边播。
function preloadCurrentSong() {
  const song = currentSong();
  if (!song || !isLocalSong(song)) return;
  prefetchAudioBlob(song);
}

function rememberSong() {
  const song = currentSong();
  if (!song) return;
  try { localStorage.setItem('echo_last_song', song.title); } catch (e) {}
}

function musicPlay() {
  const song = currentSong();
  if (!song) return showToast('歌单是空的，先导入一首吧');
  if (song.kind === 'song' && !song.src) {
    musicPause();
    return showToast('这首还没有音频文件，点歌名进歌单换一首');
  }
  if (song.kind === 'book' && !song.src) {
    showToast('听书是文字节选，没有音频，只会滚动文字');
  }
  musicPlaying = true;
  simTime = 0;
  musicError = '';
  if (isLocalSong(song)) {
    playLocalSong(song);
  } else {
    musicLoading = false;
    loadAudioForCurrent();
  }
  startLyricSession();
  startClock();
  updateMusicBarUI();
  rememberSong();
}

function musicPause() {
  musicPlaying = false;
  musicLoading = false;
  musicLoadProgress = -1;
  audioPrepareToken++;
  clearMusicLoadTimer();
  musicAudio.pause();
  stopClock();
  stopLyricSession();
  updateMusicBarUI();
}

function musicGoto(delta) {
  if (!MUSIC_PLAYLIST.length) return;
  const len = MUSIC_PLAYLIST.length;
  musicIndex = (musicIndex + delta + len) % len;
  // 正在播放时切歌：跳过没有音频的占位条目
  if (musicPlaying) {
    const dir = delta >= 0 ? 1 : -1;
    let guard = 0;
    while (currentSong() && currentSong().kind === 'song' && !currentSong().src && guard++ < len) {
      musicIndex = (musicIndex + dir + len) % len;
    }
  }
  simTime = 0;
  musicError = '';
  if (musicPlaying) {
    if (isLocalSong(currentSong())) playLocalSong(currentSong());
    else loadAudioForCurrent();
    startLyricSession();
  } else {
    musicLoading = false;
    loadAudioForCurrent();
    prefetchAudioBlob(currentSong());
  }
  updateMusicBarUI();
  rememberSong();
  renderMusicList();
}

function scrollChatToBottomSoon() {
  const chatEl = document.getElementById('chat');
  if (!chatEl) return;
  setTimeout(() => { chatEl.scrollTop = chatEl.scrollHeight; }, 360);
}

function setMusicBarCollapsed(collapsed) {
  if (!musicBar) return;
  const on = !!collapsed;
  musicBar.classList.toggle('collapsed', on);
  if (musicHandle) {
    musicHandle.title = on ? '展开播放器' : '收起播放器';
    musicHandle.setAttribute('aria-label', on ? '展开播放器' : '收起播放器');
    musicHandle.setAttribute('aria-expanded', String(!on));
  }
  scrollChatToBottomSoon();
}
function toggleMusicBarCollapsed() {
  if (!musicBar) return;
  setMusicBarCollapsed(!musicBar.classList.contains('collapsed'));
}

function openMusicBar() {
  // 打开播放器时先把当前歌拉起来，点播放时不用再从零等待。
  preloadCurrentSong();
  if (musicBarOpen) { setMusicBarCollapsed(false); updateMusicBarUI(); return; }
  musicBarOpen = true;
  if (musicBar) musicBar.classList.add('show');
  setMusicBarCollapsed(false);
  updateMusicBarUI();
  scrollChatToBottomSoon();
}
function closeMusicBar() {
  musicBarOpen = false;
  musicPause();
  if (musicBar) musicBar.classList.remove('show', 'collapsed');
  if (musicHandle) {
    musicHandle.title = '收起播放器';
    musicHandle.setAttribute('aria-label', '收起播放器');
    musicHandle.setAttribute('aria-expanded', 'true');
  }
  scrollChatToBottomSoon();
  hideMusicList();
}

if (musicHandle) {
  musicHandle.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMusicBarCollapsed();
  });
}

// 下一首可播放的歌：跳过歌单里没有音频文件的占位条目，仍然首尾相接
function nextPlayableIndex(from) {
  const len = MUSIC_PLAYLIST.length;
  for (let step = 1; step <= len; step++) {
    const i = (from + step) % len;
    const s = MUSIC_PLAYLIST[i];
    if (s && (s.src || s.lines)) return i;
  }
  return (from + 1) % len;
}

// 一首放完：按当前模式决定重播、随机还是下一首
function autoAdvance() {
  if (playMode === 'one') {
    simTime = 0;
    if (isLocalSong(currentSong())) {
      try { musicAudio.currentTime = 0; } catch (e) {}
      musicAudio.play().catch(() => {});
    }
    startLyricSession();
    return;
  }
  if (playMode === 'shuffle' && MUSIC_PLAYLIST.length > 1) {
    let idx = musicIndex;
    let guard = 0;
    while ((idx === musicIndex || (MUSIC_PLAYLIST[idx] && MUSIC_PLAYLIST[idx].kind === 'song' && !MUSIC_PLAYLIST[idx].src)) && guard++ < 60) {
      idx = Math.floor(Math.random() * MUSIC_PLAYLIST.length);
    }
    musicIndex = idx;
    simTime = 0;
    if (musicPlaying) {
      if (isLocalSong(currentSong())) playLocalSong(currentSong());
      else loadAudioForCurrent();
      startLyricSession();
    }
    updateMusicBarUI();
    rememberSong();
    renderMusicList();
    return;
  }
  // 顺序播放：最后一首放完回到第一首，中间跳过没有音频的文件
  const target = nextPlayableIndex(musicIndex);
  const len = MUSIC_PLAYLIST.length;
  musicGoto(((target - musicIndex + len) % len) || 1);
}

// 边下边播时用 buffered 计算真实加载进度；拿不到总时长就保持不确定进度条。
function updateBufferedProgress() {
  const dur = musicAudio.duration;
  if (!isFinite(dur) || dur <= 0) return false;
  try {
    const ranges = musicAudio.buffered;
    if (!ranges || !ranges.length) return false;
    let end = 0;
    for (let i = 0; i < ranges.length; i++) end = Math.max(end, ranges.end(i));
    if (!end) return false;
    musicLoadProgress = Math.min(99, Math.round(end / dur * 100));
    updateMusicBarUI();
    return true;
  } catch (e) {
    return false;
  }
}

musicAudio.addEventListener('loadedmetadata', () => {
  if (musicLoading) updateBufferedProgress();
});
musicAudio.addEventListener('ended', autoAdvance);
musicAudio.addEventListener('loadstart', () => {
  if (musicPlaying && isLocalSong(currentSong())) {
    musicLoading = true;
    startMusicLoadTimer();
    updateMusicBarUI();
  }
});
musicAudio.addEventListener('waiting', () => {
  if (musicPlaying) {
    musicLoading = true;
    startMusicLoadTimer();
    updateBufferedProgress();
    updateMusicBarUI();
  }
});
musicAudio.addEventListener('progress', () => {
  // 数据还在持续到达就不算超时；只是慢，不是坏。
  if (musicPlaying && musicLoading && musicAudio.readyState < 3) startMusicLoadTimer();
  if (musicPlaying && musicLoading) updateBufferedProgress();
});
musicAudio.addEventListener('canplay', () => {
  clearMusicLoadTimer();
  if (musicLoading) {
    musicLoading = false;
    musicLoadProgress = -1;
    updateMusicBarUI();
  }
});
musicAudio.addEventListener('playing', () => {
  clearMusicLoadTimer();
  musicLoading = false;
  musicLoadProgress = -1;
  musicError = '';
  musicPlaying = true;
  updateMusicBarUI();
});
musicAudio.addEventListener('error', () => {
  clearMusicLoadTimer();
  const song = currentSong();
  if (!song || !isLocalSong(song)) return;
  const currentSrc = musicAudio.getAttribute('src');
  if (currentSrc !== song.src && currentSrc !== song.fallbackSrc && !/^blob:/i.test(String(currentSrc))) return;
  const code = musicAudio.error ? musicAudio.error.code : 0;

  // 有些静态站对中文文件名或旧缓存不友好：主路径失败时再试一次备用路径。
  if (code === 4 && song.fallbackSrc && currentSrc !== song.fallbackSrc) {
    song.src = song.fallbackSrc;
    musicError = '';
    musicLoading = true;
    updateMusicBarUI();
    musicAudio.src = song.fallbackSrc;
    try { musicAudio.load(); } catch (e) {}
    const p = musicAudio.play();
    if (p && p.catch) p.catch(() => {});
    return;
  }

  const reason = code === 4 ? '文件找不到或格式不支持'
    : code === 3 ? '解码失败'
    : code === 2 ? '网络错误'
    : '播放失败';
  musicLoading = false;
  musicLoadProgress = -1;
  musicError = reason;
  musicPlaying = false;
  updateMusicBarUI();
  console.warn('[music] error', code, song.title, song.src);
  if (Date.now() - audioErrorAt > 4000) {
    audioErrorAt = Date.now();
    showToast(`${song.title}：${reason}`);
  }
});

// ===== 对外：按歌名播放 / 随机挑一首 / 分享 =====
function findSongIndexByTitle(title) {
  if (!title) return -1;
  const key = String(title);
  let idx = MUSIC_PLAYLIST.findIndex(s => s.title === key);
  if (idx < 0) idx = MUSIC_PLAYLIST.findIndex(s => s.title.indexOf(key) >= 0 || key.indexOf(s.title) >= 0);
  return idx;
}
function playSongByTitle(title) {
  if (!title) return;
  const idx = findSongIndexByTitle(title);
  musicIndex = idx < 0 ? 0 : idx;
  openMusicBar();
  musicPlay();
}
function pickRandomSong() {
  if (!MUSIC_PLAYLIST.length) return null;
  // 优先挑真正能播放的歌，避免邀请/分享到没有音频文件的占位曲目。
  const playable = MUSIC_PLAYLIST.filter(s => s && s.kind !== 'book' && s.src);
  const pool = playable.length ? playable : MUSIC_PLAYLIST.filter(s => s && (s.src || s.lines));
  const list = pool.length ? pool : MUSIC_PLAYLIST;
  return list[Math.floor(Math.random() * list.length)];
}
function pickShareOnlySong() {
  if (typeof SHARE_ONLY_SONGS === 'undefined' || !Array.isArray(SHARE_ONLY_SONGS) || !SHARE_ONLY_SONGS.length) return null;
  return SHARE_ONLY_SONGS[Math.floor(Math.random() * SHARE_ONLY_SONGS.length)];
}
// 推荐歌曲之后，他的回应（像互动一样有固定词库，不是每次都抽字卡）
const MUSIC_SHARE_REPLIES = [
  '《{title}》？我去听听。',
  '听完了，这首很像你。',
  '你怎么知道我喜欢这种。',
  '收下了，今晚单曲循环。',
  '耳机分你一半，一起听？',
  '突然发歌，是不是想我了。',
  '这首我要存进「想你」歌单。',
  '前奏一响就想到你了。',
  '你推荐的我都听。'
];
// 对方接受「一起听」时的内置回应
const MUSIC_INVITE_ACCEPTS = [
  '好呀，一起听。',
  '行，耳机分你一半。',
  '来吧，我正好也想听。',
  '好，点播放吧。',
  '一起听会儿。',
  '嗯，我在。'
];
function scheduleMusicShareReply(song) {
  const delay = 1500 + Math.random() * 2000;
  setTimeout(() => {
    const reply = () => {
      // 六成抽一张你的字卡，四成用专门的听歌回复
      if (Math.random() < HYBRID_MUSIC_CARD_RATE && typeof sendRandomTextCardReply === 'function'
        && sendRandomTextCardReply({ quoteChance: 0.15 })) return;
      const title = (song && song.title) || '这首';
      let text = MUSIC_SHARE_REPLIES[Math.floor(Math.random() * MUSIC_SHARE_REPLIES.length)];
      text = text.replace(/\{title\}/g, () => title);
      if (typeof boostMood === 'function') {
        boostMood('happy', 1.6, 3 * 60000);
        boostMood('intimate', 1.4, 3 * 60000);
      }
      sendMessage(text, 'text', false);
    };
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
      if (typeof noteOfflineNudge === 'function') noteOfflineNudge(1);
      if (typeof scheduleOfflineReturn === 'function') scheduleOfflineReturn();
    }
    const waitOnline = (typeof whenOtherOnline === 'function') ? whenOtherOnline : (cb => cb());
    waitOnline(reply);
  }, delay);
}
function shareSongToChat(i) {
  const s = MUSIC_PLAYLIST[i];
  if (!s) return;
  sendMessage({ name: s.title, artist: s.artist, val: s.title }, 'musicshare', true);
  hideMusicList();
  showToast('已分享到聊天');
  scheduleMusicShareReply(s);
}
// 我发出的「一起听」被接受：更新卡片并开始播放
function acceptMyMusicInvite(title) {
  let msg = null;
  for (let i = chatHistory.length - 1; i >= 0; i--) {
    const m = chatHistory[i];
    if (m && m.role === 'me' && m.type === 'musicinvite' && m.content && !m.content.isOpened) {
      msg = m; break;
    }
  }
  if (!msg) return;
  msg.content.isOpened = true;
  saveAllData();

  const bubble = document.querySelector(`.bubble[data-msg-time="${msg.time}"]`);
  if (bubble) {
    bubble.classList.add('opened');
    const icon = bubble.querySelector('.card-icon');
    const bottom = bubble.querySelector('.card-bottom');
    if (icon) { icon.textContent = '🎧'; icon.className = 'card-icon grey'; }
    if (bottom) bottom.textContent = '已接受';
  }
  if (typeof moodAfterOpen === 'function') moodAfterOpen('musicinvite', msg.content);

  let t = title || (msg.content && msg.content.name) || '';
  if (!t && typeof pickRandomSong === 'function') {
    const r = pickRandomSong();
    t = r && r.title;
  }
  if (!t) return;
  // 已经在听同一首：不重新播放，只把播放器叫出来
  const same = findSongIndexByTitle(t) === musicIndex;
  if (same && musicPlaying) {
    openMusicBar();
    updateMusicBarUI();
    showToast('已经在听这首了');
    return;
  }
  playSongByTitle(t);
}

function inviteTogether(i) {
  const s = MUSIC_PLAYLIST[i];
  if (!s) return;
  sendMessage({ name: s.title, artist: s.artist }, 'musicinvite', true);
  hideMusicList();
  showToast('邀请已发出');
  const wait = 1600 + Math.random() * 1400;
  setTimeout(() => {
    const accept = () => {
      const line = MUSIC_INVITE_ACCEPTS[Math.floor(Math.random() * MUSIC_INVITE_ACCEPTS.length)];
      sendMessage(line, 'text', false);
      acceptMyMusicInvite(s.title);
    };
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') {
      if (typeof noteOfflineNudge === 'function') noteOfflineNudge(2);
      if (typeof scheduleOfflineReturn === 'function') scheduleOfflineReturn();
    }
    const waitOnline = (typeof whenOtherOnline === 'function') ? whenOtherOnline : (cb => cb());
    waitOnline(() => {
      if (typeof enqueueOnlineReply === 'function') enqueueOnlineReply(accept); else accept();
    });
  }, wait);
  // 兜底：在线却一直没接受，就强制接受，别让邀请卡悬着。
  setTimeout(() => {
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
    const overdue = chatHistory.slice(-60).filter(m => m.role === 'me' && m.type === 'musicinvite' && m.content && !m.content.isOpened);
    const still = overdue[overdue.length - 1];
    if (!still) return;
    const line = MUSIC_INVITE_ACCEPTS[Math.floor(Math.random() * MUSIC_INVITE_ACCEPTS.length)];
    sendMessage(line, 'text', false);
    acceptMyMusicInvite(still.content && still.content.name);
  }, 26000);
}

// ===== 本地 mp3：IndexedDB 持久化 =====
const MUSIC_DB = 'echo_music';
const MUSIC_STORE = 'tracks';
let musicDBPromise = null;

function getMusicDB() {
  if (!musicDBPromise) {
    musicDBPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no-indexeddb')); return; }
      const req = indexedDB.open(MUSIC_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MUSIC_STORE)) db.createObjectStore(MUSIC_STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return musicDBPromise;
}
function dbGetAll() {
  return getMusicDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE, 'readonly');
    const q = tx.objectStore(MUSIC_STORE).getAll();
    q.onsuccess = () => resolve(q.result || []);
    q.onerror = () => reject(q.error);
  }));
}
function dbPut(record) {
  return getMusicDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE, 'readwrite');
    tx.objectStore(MUSIC_STORE).put(record);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  }));
}
function dbDelete(id) {
  return getMusicDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(MUSIC_STORE, 'readwrite');
    tx.objectStore(MUSIC_STORE).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  })).catch(() => {});
}

function isAudioFile(f) {
  return /^audio\//.test(f.type || '') || /\.(mp3|m4a|wav|flac|ogg|aac|opus)$/i.test(f.name || '');
}

// 导入：加进歌单 → 写 IndexedDB；同名内置曲目会直接挂上音频，不再多出一条
async function importMusicFiles(files, opts) {
  const options = opts || {};
  const all = files || [];
  const lrcs = all.filter(f => /\.lrc$/i.test(f.name || ''));
  const audios = all.filter(isAudioFile);
  if (!audios.length && !lrcs.length) { showToast('没找到音频或歌词文件'); return 0; }

  // 先收歌词。名字里带 .zh / .cn / .trans 的当译文，跟原文按时间戳合到一起
  const isTransFile = f => /[._-](zh|cn|chs|chi|trans|tlyric)\.lrc$/i.test(f.name || '');
  const lyricBase = name => (name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[._-](zh|cn|chs|chi|trans|tlyric)$/i, '');

  // 文件名常带歌手前缀（"BTS - Boy In Luv"），尽量对回曲库里的歌名
  function resolveLyricKey(base) {
    const list = MUSIC_PLAYLIST || [];
    let best = null;
    list.forEach(s => {
      if (!s || !s.title) return;
      if (base === s.title) { best = s.title; return; }
      if ((base.endsWith(s.title) || base.includes(s.title)) && (!best || s.title.length > best.length)) best = s.title;
    });
    return best || base;
  }

  const mainTexts = new Map();
  const transTexts = new Map();
  for (const f of lrcs) {
    const key = resolveLyricKey(lyricBase(f.name));
    try {
      const text = await f.text();
      if (isTransFile(f)) transTexts.set(key, text);
      else mainTexts.set(key, text);
    } catch (e) {}
  }
  transTexts.forEach((trText, key) => {
    let baseText = mainTexts.get(key) || '';
    if (!baseText) { try { baseText = localStorage.getItem('echo_lyric_' + key) || ''; } catch (e) {} }
    if (!baseText && typeof BUILTIN_LYRICS !== 'undefined') baseText = BUILTIN_LYRICS[key] || '';
    if (!baseText) { showToast(`「${key}」还没有原文歌词，把原版 .lrc 一起选上`); return; }
    mainTexts.set(key, baseText + '\n' + trText);
  });

  let lyricCount = 0;
  mainTexts.forEach((text, key) => {
    if (!parseLRC(text).length) return;
    try { localStorage.setItem('echo_lyric_' + key, text); lyricCount++; } catch (e) {}
  });
  if (lyricCount) {
    MUSIC_PLAYLIST.forEach(s => { s._lyr = null; s._lyrRaw = null; });
    showToast(`已处理 ${lyricCount} 首歌词`);
  }
  if (!audios.length) {
    updateMusicBarUI(); renderMusicList();
    if (typeof renderMusicManageList === 'function') renderMusicManageList();
    return lyricCount;
  }

  let saved = 0, firstIndex = -1;
  for (const f of audios) {
    const title = (f.name || '本地音乐').replace(/\.[^.]+$/, '');
    const trackId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    const url = URL.createObjectURL(f);
    // 文件名可能带歌手前缀，尽量挂到曲库里同名的空壳条目上，别多出一条
    let same = MUSIC_PLAYLIST.findIndex(s => s.title === title && !s.src);
    if (same < 0) same = MUSIC_PLAYLIST.findIndex(s => !s.src && (title.endsWith(s.title) || title.includes(s.title)));
    if (same >= 0) {
      MUSIC_PLAYLIST[same].src = url;
      MUSIC_PLAYLIST[same].trackId = trackId;
      if (firstIndex < 0) firstIndex = same;
    } else {
      MUSIC_PLAYLIST.push({ kind: 'song', title, artist: '本地导入', src: url, trackId });
      if (firstIndex < 0) firstIndex = MUSIC_PLAYLIST.length - 1;
    }
    try { await dbPut({ id: trackId, title, blob: f, addedAt: Date.now() }); saved++; }
    catch (err) {
      const s = MUSIC_PLAYLIST.find(x => x.trackId === trackId);
      if (s) { s.artist = '本地导入 · 本次有效'; delete s.trackId; }
    }
  }
  const firstSong = firstIndex >= 0 ? MUSIC_PLAYLIST[firstIndex] : null;
  applyMusicOrder();
  saveMusicOrder();
  if (firstSong) {
    const fi = MUSIC_PLAYLIST.indexOf(firstSong);
    if (fi >= 0) firstIndex = fi;
  }
  showToast(saved === audios.length ? `已导入 ${saved} 首，存进本地了` : `已导入 ${audios.length} 首，${audios.length - saved} 首只在本机本次有效`);
  if (firstIndex >= 0) musicIndex = firstIndex;
  if (options.autoPlay !== false) { openMusicBar(); musicPlay(); }
  updateMusicBarUI();
  renderMusicList();
  if (typeof renderMusicManageList === 'function') renderMusicManageList();
  return audios.length;
}

// 启动时把上次导入的歌接回歌单
(async function restoreLocalSongs() {
  let list = [];
  try { list = await dbGetAll(); } catch (e) { list = []; }
  if (list.length) {
    list.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
    list.forEach(r => {
      if (!r || !r.blob) return;
      const url = URL.createObjectURL(r.blob);
      const rTitle = r.title || '';
      let same = MUSIC_PLAYLIST.findIndex(s => s.title === rTitle && !s.src);
      if (same < 0) same = MUSIC_PLAYLIST.findIndex(s => !s.src && rTitle && (rTitle.endsWith(s.title) || rTitle.includes(s.title)));
      if (same >= 0) {
        MUSIC_PLAYLIST[same].src = url;
        MUSIC_PLAYLIST[same].trackId = r.id;
      } else {
        MUSIC_PLAYLIST.push({ kind: 'song', title: r.title || '本地音乐', artist: '本地导入', src: url, trackId: r.id });
      }
    });
  }
  applyMusicOrder();
  saveMusicOrder();
  let last = '';
  try { last = localStorage.getItem('echo_last_song') || ''; } catch (e) {}
  const hit = MUSIC_PLAYLIST.findIndex(s => s.title === last);
  // 有上次听的歌就停在那首；第一次打开才落到第一首有音频的歌
  if (hit >= 0) musicIndex = hit;
  else {
    const firstAudio = MUSIC_PLAYLIST.findIndex(s => s.src);
    if (firstAudio >= 0) musicIndex = firstAudio;
  }
  updateMusicBarUI();
  renderMusicList();
  if (typeof renderMusicManageList === 'function') renderMusicManageList();
})();

function removeLocalTrack(i) {
  const song = MUSIC_PLAYLIST[i];
  if (!song || !song.trackId) return;
  showConfirm('删除曲目', `确定从曲库删除《${song.title}》吗？本地音频也会一起移除。`, () => {
    const idx = MUSIC_PLAYLIST.findIndex(s => s.trackId === song.trackId);
    if (idx < 0) return;
    MUSIC_PLAYLIST.splice(idx, 1);
    saveMusicOrder();
    if (idx < musicIndex) musicIndex--;
    if (musicIndex >= MUSIC_PLAYLIST.length) musicIndex = 0;
    if (MUSIC_PLAYLIST.length === 0) musicPause();
    else if (musicPlaying) { if (isLocalSong(currentSong())) playLocalSong(currentSong()); else loadAudioForCurrent(); startLyricSession(); }
    dbDelete(song.trackId);
    updateMusicBarUI();
    renderMusicList();
    if (typeof renderMusicManageList === 'function') renderMusicManageList();
    showToast('已从曲库移除');
  });
}

// ===== 歌词导入（.lrc）=====
let lrcTargetTitle = '';
const lrcFileInput = document.getElementById('lrcFileInput');
function pickLyricsFor(title) {
  if (!title) return;
  lrcTargetTitle = title;
  if (lrcFileInput) { lrcFileInput.value = ''; lrcFileInput.click(); }
}
if (lrcFileInput) {
  lrcFileInput.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseLRC(ev.target.result);
      if (!parsed.length) return showToast('这个文件里没读出歌词，换个 .lrc 试试');
      try { localStorage.setItem('echo_lyric_' + lrcTargetTitle, ev.target.result); } catch (err) { return showToast('歌词存不下了'); }
      const song = MUSIC_PLAYLIST.find(s => s.title === lrcTargetTitle);
      if (song) { song._lyr = null; song._lyrRaw = null; }
      showToast(`已导入 ${parsed.length} 句歌词`);
      if (musicPlaying && currentSong() && currentSong().title === lrcTargetTitle) { startLyricSession(); }
      renderMusicList();
      if (typeof renderMusicManageList === 'function') renderMusicManageList();
    };
    reader.readAsText(file, 'utf-8');
  };
}

// ===== 歌单面板 =====
const musicListModal = document.getElementById('musicListModal');
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function renderMusicList() {
  const box = document.getElementById('musicList');
  if (!box) return;
  box.innerHTML = '';
  if (!MUSIC_PLAYLIST.length) {
    box.innerHTML = '<div class="music-empty">暂无歌曲。请点击控制条上的 ＋ 导入本地音频。</div>';
    return;
  }
  const tip = document.createElement('div');
  tip.className = 'music-tip';
  tip.textContent = '点击歌名播放 ·「一起」邀请对方收听 ·「推荐」发送至聊天';
  box.appendChild(tip);

  MUSIC_PLAYLIST.forEach((s, i) => {
    const item = document.createElement('div');
    item.className = 'music-item' + (i === musicIndex ? ' active' : '');
    const badge = (s.kind === 'song' && !s.src) ? '无音频'
      : (s.trackId ? '本地' : (s.kind === 'book' ? '听书' : '歌单'));
    const hasLyric = lyricsFor(s).length > 0;
    item.innerHTML = `<span class="mi-index">${i === musicIndex && musicPlaying ? '▶' : i + 1}</span>
      <div class="mi-main">
        <div class="mi-title">${escapeHtml(s.title)}</div>
        <div class="mi-sub"><span class="mi-badge${isAudioCached(s) ? ' cached' : ''}"${isAudioCached(s) ? ' title="已缓存，播放不用重新下载"' : ''}>${badge}</span>${escapeHtml(s.artist || '')}${escapeHtml(lyricBadge(s))}</div>
      </div>`;
    const lyricBtn = document.createElement('button');
    lyricBtn.className = 'mi-mini' + (hasLyric ? ' on' : '');
    lyricBtn.textContent = '词';
    lyricBtn.title = hasLyric ? '已有歌词，点击替换' : '导入 .lrc 歌词';
    lyricBtn.onclick = (ev) => { ev.stopPropagation(); pickLyricsFor(s.title); };
    item.appendChild(lyricBtn);
    const togetherBtn = document.createElement('button');
    togetherBtn.className = 'mi-mini';
    togetherBtn.textContent = '一起';
    togetherBtn.title = '邀请他一起听';
    togetherBtn.onclick = (ev) => { ev.stopPropagation(); inviteTogether(i); };
    item.appendChild(togetherBtn);
    const shareBtn = document.createElement('button');
    shareBtn.className = 'mi-mini';
    shareBtn.textContent = '推荐';
    shareBtn.title = '推荐给他（发到聊天）';
    shareBtn.onclick = (ev) => { ev.stopPropagation(); shareSongToChat(i); };
    item.appendChild(shareBtn);
    if (s.trackId) {
      const del = document.createElement('button');
      del.className = 'mi-mini danger';
      del.textContent = '🗑';
      del.title = '从曲库删除';
      del.onclick = (ev) => { ev.stopPropagation(); removeLocalTrack(i); };
      item.appendChild(del);
    }
    item.onclick = () => { musicIndex = i; musicPlay(); renderMusicList(); };
    box.appendChild(item);
    if (i === musicIndex && musicPlaying) setupMusicMarquee(item.querySelector('.mi-title'), s.title, true);
  });
}
function openMusicList() {
  preloadCurrentSong();
  renderMusicList();
  if (musicListModal) musicListModal.classList.add('show');
}
function hideMusicList() {
  if (musicListModal) musicListModal.classList.remove('show');
}
const musicInfoEl = document.getElementById('musicInfo');
if (musicInfoEl) musicInfoEl.onclick = openMusicList;
const closeMusicListBtn = document.getElementById('closeMusicListBtn');
if (closeMusicListBtn) closeMusicListBtn.onclick = hideMusicList;
if (musicListModal) musicListModal.onclick = (e) => { if (e.target === musicListModal) hideMusicList(); };

// 控制条上的 ＋
if (musicAddBtn && musicFileInput) {
  musicAddBtn.onclick = () => musicFileInput.click();
  musicFileInput.onchange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    importMusicFiles(files, { autoPlay: false });
  };
}

// 工具面板入口：只打开播放器，不自动播放；点播放按钮听上次那首，点歌名进歌单
const toolMusic = document.getElementById('toolMusic');
if (toolMusic) toolMusic.onclick = () => {
  closePanels();
  openMusicBar();
};

if (musicPlayBtn) musicPlayBtn.onclick = () => musicPlaying ? musicPause() : musicPlay();
if (musicPrevBtn) musicPrevBtn.onclick = () => musicGoto(-1);
if (musicNextBtn) musicNextBtn.onclick = () => musicGoto(1);
if (musicCloseBtn) musicCloseBtn.onclick = () => closeMusicBar();
if (musicModeBtn) musicModeBtn.onclick = cyclePlayMode;
applyPlayModeUI();

// 签名自动轮换期间别覆盖歌词
const _origApplyChatSettings = typeof applyChatSettings === 'function' ? applyChatSettings : null;
if (_origApplyChatSettings) {
  applyChatSettings = function() {
    _origApplyChatSettings();
    if (musicPlaying) {
      savedSignatureText = chatSettings.signature || savedSignatureText;
      if (signatureBarEl && signatureBarEl.classList.contains('lyric-bubble')) {
        if (lyricLines.length) lyricTick(); else renderMusicModeTitle(currentSong());
      }
    }
  };
}

window.playSongByTitle = playSongByTitle;
window.pickRandomSong = pickRandomSong;
window.pickShareOnlySong = pickShareOnlySong;
window.importMusicFiles = importMusicFiles;
window.getMusicPlaylist = () => MUSIC_PLAYLIST;
window.getMusicIndex = () => musicIndex;
window.abortMusicAudioFetches = abortAudioFetches;
window.removeLocalTrack = removeLocalTrack;
window.pickLyricsFor = pickLyricsFor;

// 启动后清理歌单里已经不存在的旧音频缓存。
setTimeout(pruneDiskAudioCache, 4000);
