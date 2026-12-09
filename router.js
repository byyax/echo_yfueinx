function applyDecorationsSetting() {
  document.documentElement.classList.toggle('decor-off', chatSettings.decorations === false);
}
function applyAnimationsSetting() {
  document.documentElement.classList.toggle('anim-off', chatSettings.animations === false);
}

const SEASON_DECOR = {
  spring: { chars: ['❀', '✿', '✦'], sig: [8, 12], chat: [10, 16], color: '#e6a4b8' },
  summer: { chars: ['✦', '✧', '·'], sig: [8, 12], chat: [9, 15], color: '#8fc98a' },
  autumn: { chars: ['❧', '✦', '·'], sig: [8, 12], chat: [10, 16], color: '#c98a5a' },
  winter: { chars: ['❄', '❅', '✧'], sig: [8, 12], chat: [10, 17], color: '#9fc0e2' }
};

function seasonDecorParticles(el, count, chars, minSize, maxSize, signature, color, kind) {
  if (!el || !count) return;
  for (let i = 0; i < count; i++) {
    const item = document.createElement('i');
    item.textContent = chars[Math.floor(Math.random() * chars.length)];
    if (color) item.style.color = color;
    if (kind) item.classList.add(kind);
    item.style.setProperty('--x', (2 + Math.random() * 94).toFixed(1) + '%');
    item.style.setProperty('--y', (signature ? -2 + Math.random() * 96 : 4 + Math.random() * 92).toFixed(1) + '%');
    item.style.setProperty('--size', (minSize + Math.random() * (maxSize - minSize)).toFixed(1) + 'px');
    const dur = signature ? 3.8 + Math.random() * 3.2 : (kind === 'rain' ? 1.4 + Math.random() * 1.2 : 8 + Math.random() * 7);
    item.style.setProperty('--dur', dur.toFixed(2) + 's');
    item.style.setProperty('--delay', (-Math.random() * dur).toFixed(2) + 's');
    item.style.setProperty('--dx', (Math.random() * (signature ? 18 : 30) - (signature ? 9 : 15)).toFixed(0) + 'px');
    el.appendChild(item);
  }
}

function todayWeatherKey() {
  try {
    if (typeof calendarData === 'undefined' || typeof calendarTodayKey !== 'function') return '';
    const day = calendarData[calendarTodayKey()];
    return day && day.weather ? day.weather.key : '';
  } catch (e) {
    return '';
  }
}

function renderSeasonDecor() {
  const season = document.documentElement.dataset.season || 'winter';
  const cfg = SEASON_DECOR[season] || SEASON_DECOR.winter;
  const weather = todayWeatherKey();
  const sigEl = document.getElementById('seasonDecor');
  const chatEl = document.getElementById('chatSeasonDecor');
  if (sigEl) sigEl.innerHTML = '';
  if (chatEl) chatEl.innerHTML = '';
  if (!sigEl || !chatEl) return;

  let baseChars = cfg.chars;
  let baseChatCount = cfg.chat[1];
  // 冬天不下雪时只飘霜点/碎冰，不强行雪花。
  if (season === 'winter' && weather && weather !== 'snow' && weather !== 'sleet') {
    baseChars = ['✧', '·'];
    baseChatCount = 8;
  }
  seasonDecorParticles(sigEl, 5, baseChars, cfg.sig[0], cfg.sig[1], true, cfg.color);
  seasonDecorParticles(chatEl, baseChatCount, baseChars, cfg.chat[0], cfg.chat[1], false, cfg.color);

  // 天气彩蛋：按今天的天气概率追加一组粒子；没有命中就只保留季节基础动画。
  let extra = null;
  const roll = Math.random();
  if ((weather === 'rain' || weather === 'thunderstorm') && roll < 0.7) {
    extra = { chars: ['💧', '│', '·'], color: '#8bb8d6', count: 8, kind: 'rain', min: 6, max: 11 };
  } else if ((weather === 'snow' || weather === 'sleet') && roll < 0.8) {
    extra = { chars: ['❄', '❅', '✧'], color: '#a8c8e8', count: 8, kind: 'snow', min: 9, max: 15 };
  } else if (weather === 'windy' && roll < 0.6) {
    extra = { chars: baseChars, color: cfg.color, count: 7, kind: 'wind', min: cfg.chat[0], max: cfg.chat[1] };
  } else if (weather === 'sunny' && roll < 0.35) {
    extra = { chars: ['✦', '✧'], color: season === 'summer' ? '#b7d98a' : '#e8cf8a', count: 5, kind: 'sun', min: 7, max: 12 };
  }
  if (extra) {
    seasonDecorParticles(chatEl, extra.count, extra.chars, extra.min, extra.max, false, extra.color, extra.kind);
  }
}

(function setSeason() {
  const m = new Date().getMonth() + 1;
  document.documentElement.dataset.season =
    (m >= 3 && m <= 5) ? 'spring' :
    (m >= 6 && m <= 8) ? 'summer' :
    (m >= 9 && m <= 11) ? 'autumn' : 'winter';
  applyDecorationsSetting();
  applyAnimationsSetting();
  renderSeasonDecor();
})();

function switchPage(pageId) {
  // 离开聊天页时，别让录音在后台继续跑
  if (pageId !== 'pageChat' && typeof cancelVoice === 'function') cancelVoice();
  if (pageId !== 'pageChat' && typeof closePanels === 'function') closePanels();
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(pageId); if(el) el.classList.add('active');
  if (pageId === 'pageManager') renderManagerHall();
}

function managerSetAvatar(el, src, name) {
  if (!el) return;
  el.innerHTML = '';
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    el.appendChild(img);
    return;
  }
  el.textContent = String(name || ' ').trim().charAt(0) || '·';
}

function renderManagerHall() {
  if (typeof chatSettings === 'undefined' || !chatSettings) return;
  const myName = chatSettings.myName || '我';
  const otherName = chatSettings.otherName || '他';
  const myNicknames = Array.isArray(chatSettings.myNicknames) ? chatSettings.myNicknames.filter(Boolean) : [];
  const otherNicknames = Array.isArray(chatSettings.otherNicknames) ? chatSettings.otherNicknames.filter(Boolean) : [];
  const myDisplay = typeof displayNameFor === 'function' ? displayNameFor('me') : myName;
  const otherDisplay = typeof displayNameFor === 'function' ? displayNameFor('other') : otherName;
  const myHandle = String(chatSettings.myUsername || '').trim();
  const otherHandle = String(chatSettings.otherUsername || '').trim();
  const set = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
  set('managerMyName', myDisplay);
  set('managerOtherName', otherDisplay);
  set('managerMySub', myHandle ? '@' + myHandle.replace(/^@/, '') : '未设置用户名');
  set('managerOtherSub', otherHandle ? '@' + otherHandle.replace(/^@/, '') : '未设置用户名');
  managerSetAvatar(document.getElementById('managerMyAvatar'), chatSettings.myAvatar || '', myName);
  managerSetAvatar(document.getElementById('managerOtherAvatar'), chatSettings.otherAvatar || '', otherName);
  if (typeof walletMoneyEntries === 'function' && typeof walletMoneyText === 'function') {
    const entries = walletMoneyEntries();
    const income = entries.filter(x => x.income && !x.pending).reduce((s, x) => s + x.amount, 0);
    const expense = entries.filter(x => !x.income).reduce((s, x) => s + x.amount, 0);
    const pending = entries.filter(x => x.pending).length;
    const balanceEl = document.getElementById('managerWalletBalance');
    const subEl = document.getElementById('managerWalletSub');
    if (balanceEl) balanceEl.textContent = walletMoneyText(income - expense);
    if (subEl) subEl.textContent = pending ? `待领取 ${pending} 笔 ›` : '查看账单 ›';
  }
}

const managerProfileCard = document.getElementById('managerProfileCard');
if (managerProfileCard) {
  let heartTimer = null;
  let heartSuppress = false;
  const stopHeartTimer = () => {
    if (heartTimer) { clearTimeout(heartTimer); heartTimer = null; }
  };
  managerProfileCard.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    stopHeartTimer();
    heartSuppress = false;
    heartTimer = setTimeout(() => {
      heartTimer = null;
      heartSuppress = true;
      managerProfileCard.classList.add('heart-longpress');
      if (navigator.vibrate) navigator.vibrate(10);
    }, 550);
  });
  const releaseHeart = () => {
    stopHeartTimer();
    managerProfileCard.classList.remove('heart-longpress');
    if (heartSuppress) setTimeout(() => { heartSuppress = false; }, 450);
  };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
    managerProfileCard.addEventListener(type, releaseHeart);
  });
  managerProfileCard.addEventListener('click', e => {
    if (heartSuppress) {
      e.preventDefault();
      e.stopPropagation();
      heartSuppress = false;
      return;
    }
    const settings = document.getElementById('menuSettings');
    if (settings) settings.click();
  });
}

const themeToggleBtn = document.getElementById('themeToggleBtn');
const currentTheme = localStorage.getItem('theme') || 'light';
if (currentTheme === 'dark') {
  document.documentElement.setAttribute('data-theme', 'dark');
  if (themeToggleBtn) setIconText(themeToggleBtn, '☀️');
}
// 颜色混合：t 是 b 的占比，用来从主色推黑夜模式和启动页的配色
function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return { r: 164, g: 198, b: 57 };
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}
function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
}
function hexToHue(hex) {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  if (max === min) return 0;
  let h;
  if (max === rn) h = ((gn - bn) / (max - min)) % 6;
  else if (max === gn) h = (bn - rn) / (max - min) + 2;
  else h = (rn - gn) / (max - min) + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}
function applyDarkPalette(main, dayIconFilter) {
  const root = document.documentElement;
  const primary = mixHex(main, '#202326', 0.52);
  const primaryDark = mixHex(main, '#ffffff', 0.18);
  const primaryLight = mixHex(main, '#1b1d1f', 0.18);
  const rgb = hexToRgb(primary);
  const hue = Math.round((hexToHue(main) - 35 + 360) % 360);
  root.style.setProperty('--primary', primary);
  root.style.setProperty('--primary-rgb', `${rgb.r},${rgb.g},${rgb.b}`);
  root.style.setProperty('--primary-dark', primaryDark);
  root.style.setProperty('--primary-light', primaryLight);
  // 普通图标仍用适合黑夜的亮度；默认爱心单独使用白天同一套滤镜。
  root.style.setProperty('--icon-filter', `grayscale(1) sepia(1) saturate(2.8) hue-rotate(${hue}deg) brightness(0.95)`);
  if (dayIconFilter) root.style.setProperty('--heart-avatar-filter', dayIconFilter);
}

// 黑夜模式下读取白天配色规则里的 --icon-filter。
// 做法是同步移除 data-theme（不会真正绘制），让白天的 CSS 规则生效后读计算值。
function readDayIconFilter() {
  const root = document.documentElement;
  if (root.getAttribute('data-theme') !== 'dark') return '';
  const inline = root.style.getPropertyValue('--icon-filter');
  let value = '';
  try {
    root.removeAttribute('data-theme');
    root.style.removeProperty('--icon-filter');
    value = getComputedStyle(root).getPropertyValue('--icon-filter').trim();
  } finally {
    root.setAttribute('data-theme', 'dark');
    if (inline) root.style.setProperty('--icon-filter', inline);
  }
  return value;
}
function clearDarkPalette() {
  const s = document.documentElement.style;
  ['--primary', '--primary-rgb', '--primary-dark', '--primary-light', '--icon-filter', '--heart-avatar-filter'].forEach(k => s.removeProperty(k));
}
const BOOT_DEFAULT_MAIN = '#A4C639';
const BOOT_DEFAULT_ICON_FILTER = 'grayscale(1) sepia(1) saturate(2.8) hue-rotate(39deg) brightness(0.72)';

function applyBootTint(main) {
  const root = document.documentElement;
  // 关闭「开场动画染色」后固定沿用默认橄榄绿，连启动页爱心和光晕也不跟配色走。
  const tinted = !(typeof chatSettings !== 'undefined' && chatSettings.bootTint === false);
  const tint = tinted ? main : BOOT_DEFAULT_MAIN;
  const rgb = hexToRgb(tint);
  root.style.setProperty('--boot-rgb', `${rgb.r},${rgb.g},${rgb.b}`);
  root.style.setProperty('--boot-bg1', mixHex(tint, '#ffffff', 0.92));
  root.style.setProperty('--boot-bg2', mixHex(tint, '#ffffff', 0.86));
  root.style.setProperty('--boot-bg3', mixHex(tint, '#ffffff', 0.80));
  root.style.setProperty('--boot-name', mixHex(tint, '#1f2a12', 0.55));
  root.style.setProperty('--boot-sub', mixHex(tint, '#6b7280', 0.45));
  root.style.setProperty('--boot-accent', tint);
  root.style.setProperty('--boot-accent-light', mixHex(tint, '#ffffff', 0.40));
  root.style.setProperty('--boot-accent-soft', mixHex(tint, '#ffffff', 0.75));
  root.style.setProperty('--boot-dark1', mixHex(tint, '#141414', 0.82));
  root.style.setProperty('--boot-dark2', mixHex(tint, '#1c1c1c', 0.90));
  root.style.setProperty('--boot-dark3', '#141414');
  root.style.setProperty('--boot-dark-name', mixHex(tint, '#ffffff', 0.55));
  root.style.setProperty('--boot-dark-sub', mixHex(tint, '#ffffff', 0.28));
  const iconFilter = tinted ? getComputedStyle(root).getPropertyValue('--icon-filter').trim() : '';
  const fallbackHue = Math.round((hexToHue(main) - 35 + 360) % 360);
  const fallbackFilter = tinted
    ? `grayscale(1) sepia(1) saturate(2.8) hue-rotate(${fallbackHue}deg) brightness(0.95)`
    : BOOT_DEFAULT_ICON_FILTER;
  root.style.setProperty('--boot-heart-filter', iconFilter || fallbackFilter);
}

// 界面配色：白天完整应用；黑夜模式用主色派生按钮色，并给气泡轻微着色
function applyPalette(id) {
  const p = (typeof PALETTES !== 'undefined' && PALETTES.find(x => x.id === id)) || { id: 'olive', main: '#A4C639' };
  const main = p.main || '#A4C639';
  // 撞色/渐变配色额外提供环境色：渐变优先从配色小圆点的两个色标里取，
  // 这样后台不会只拿主色同色系的两个颜色，而能真正用上渐变的两端。
  const dotHexes = (String(p.dot || '').match(/#[0-9a-fA-F]{6}/g) || []);
  const accent = dotHexes[0] || p.accent || p.me || p.bubble || main;
  const accent2 = dotHexes[1] || p.me || p.bubble || accent;
  const accentRgb = hexToRgb(accent);
  const accent2Rgb = hexToRgb(accent2);
  const group = p.group || 'plain';
  const strongAmbient = group === 'clash' || group === 'grad';
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const ambient = strongAmbient
    ? `radial-gradient(120% 90% at 100% 0%, rgba(var(--primary-rgb), ${dark ? .16 : .22}), transparent 46%), radial-gradient(110% 90% at 0% 100%, rgba(var(--palette-accent-rgb), ${dark ? .11 : .20}), transparent 48%), radial-gradient(90% 75% at 55% 110%, rgba(var(--palette-accent2-rgb), ${dark ? .08 : .15}), transparent 56%)`
    : `radial-gradient(120% 90% at 100% 0%, rgba(var(--primary-rgb), ${dark ? .14 : .18}), transparent 46%), radial-gradient(110% 90% at 0% 100%, rgba(var(--palette-accent-rgb), ${dark ? .09 : .16}), transparent 48%)`;
  document.documentElement.setAttribute('data-palette', p.id);
  document.documentElement.setAttribute('data-palette-group', group);
  document.documentElement.style.setProperty('--palette-main', main);
  document.documentElement.style.setProperty('--palette-accent', accent);
  document.documentElement.style.setProperty('--palette-accent-rgb', `${accentRgb.r},${accentRgb.g},${accentRgb.b}`);
  document.documentElement.style.setProperty('--palette-accent2', accent2);
  document.documentElement.style.setProperty('--palette-accent2-rgb', `${accent2Rgb.r},${accent2Rgb.g},${accent2Rgb.b}`);
  document.documentElement.style.setProperty('--page-ambient', ambient);
  if (dark) {
    const dayIconFilter = readDayIconFilter();
    applyDarkPalette(main, dayIconFilter);
  } else {
    clearDarkPalette();
  }
  applyBootTint(main);
}
chatSettings.palette = chatSettings.palette || 'olive';
applyPalette(chatSettings.palette);

// 图标是否跟随配色（沿用配色里算好的滤镜）
function applyIconTint() {
  const mode = chatSettings.iconTint || 'off';
  const root = document.documentElement;
  root.classList.toggle('icon-tint', mode === 'tint');
  root.classList.toggle('icon-soft', mode === 'soft');
}
applyIconTint();

// 把工具 / 后台卡片里的 emoji 包一层，方便整体着色或换成自己画的图
(function wrapIconGlyphs() {
  const targets = document.querySelectorAll(
    '.tool-icon, .manager-card .icon, .nav-actions .icon-btn, .music-controls button, .inputbar .icon-btn'
  );
  targets.forEach(el => {
    if (el.id === 'openManagerBtn') return; // 这个按钮是纯文字的三点，不用染色
    if (el.firstElementChild) return;
    const txt = (el.textContent || '').trim();
    if (!txt) return;
    el.textContent = '';
    const span = document.createElement('span');
    span.className = 'icon-glyph';
    span.textContent = txt;
    el.appendChild(span);
  });
})();

if (themeToggleBtn) {
  themeToggleBtn.onclick = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
      setIconText(themeToggleBtn, '🌙');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
      setIconText(themeToggleBtn, '☀️');
    }
    // 黑夜/白天的主色不同，切换后重新套一次配色
    if (typeof applyPalette === 'function') applyPalette(chatSettings.palette || 'olive');
  };
}

const openManagerBtn = document.getElementById('openManagerBtn'); if(openManagerBtn) openManagerBtn.onclick = () => switchPage('pageManager');
const backFromManager = document.getElementById('backFromManager'); if(backFromManager) backFromManager.onclick = () => switchPage('pageChat');

// 回忆录
const menuMemory = document.getElementById('menuMemory');
if (menuMemory) menuMemory.onclick = () => {
  if (typeof openMemoryBook === 'function') openMemoryBook('pageManager');
};

// 音乐管理
const menuMusic = document.getElementById('menuMusic');
if (menuMusic) menuMusic.onclick = () => {
  switchPage('pageMusic');
  if (typeof renderMusicManageList === 'function') renderMusicManageList();
};
const backFromMusic = document.getElementById('backFromMusic');
if (backFromMusic) backFromMusic.onclick = () => switchPage('pageManager');

// 使用手册
const menuManual = document.getElementById('menuManual');
if (menuManual) menuManual.onclick = () => switchPage('pageManual');
const backFromManual = document.getElementById('backFromManual');
if (backFromManual) backFromManual.onclick = () => switchPage('pageManager');
const backFromManualFab = document.getElementById('backFromManualFab');
if (backFromManualFab) backFromManualFab.onclick = () => switchPage('pageManager');
const manualScrollEl = document.querySelector('#pageManual .manual-scroll');
document.querySelectorAll('.manual-toc a').forEach(a => {
  a.onclick = (e) => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    if (!target || !manualScrollEl) return;
    // 只滚动手册内部容器，避免把外层页面/导航栏一起卷走。
    const top = target.getBoundingClientRect().top - manualScrollEl.getBoundingClientRect().top + manualScrollEl.scrollTop - 12;
    manualScrollEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };
});

// 修复：每次点击进来自定义回复，强制刷新 UI
const menuCards = document.getElementById('menuCards'); 
if(menuCards) menuCards.onclick = () => { 
  switchPage('pageCards'); 
  // 重置状态
  currentLib = 'text'; 
  currentMainLib = 'cards';
  document.querySelectorAll('#pageCards .main-lib-btn[data-mainlib]').forEach(b => b.classList.remove('active'));
  document.querySelector('#pageCards .main-lib-btn[data-mainlib="cards"]').classList.add('active');
  
  const subLibNav = document.getElementById('subLibNav');
  if(subLibNav) subLibNav.innerHTML = `<button class="lib-btn active" data-lib="text">字卡</button><button class="lib-btn" data-lib="emoji">Emoji</button><button class="lib-btn" data-lib="image">表情包</button>`;
  
  if(typeof bindSubLibEvents === 'function') bindSubLibEvents();
  if(tagBarEl) tagBarEl.style.display = 'flex';
  
  if(typeof refreshCardsUI === 'function') refreshCardsUI(); 
};

const backToManagerFromCards = document.getElementById('backToManagerFromCards'); if(backToManagerFromCards) backToManagerFromCards.onclick = () => switchPage('pageManager');
const menuHistory = document.getElementById('menuHistory'); if(menuHistory) menuHistory.onclick = () => { switchPage('pageHistory'); };
const backToManagerFromHistory = document.getElementById('backToManagerFromHistory'); if(backToManagerFromHistory) backToManagerFromHistory.onclick = () => switchPage('pageManager');
const menuFavorites = document.getElementById('menuFavorites'); if(menuFavorites) menuFavorites.onclick = () => { if (typeof openFavoritesPage === 'function') openFavoritesPage(); };
const menuLetters = document.getElementById('menuLetters'); if(menuLetters) menuLetters.onclick = () => { if (typeof openLettersPage === 'function') openLettersPage(); };
const menuCalendar = document.getElementById('menuCalendar'); if(menuCalendar) menuCalendar.onclick = () => { if (typeof openCalendarPage === 'function') openCalendarPage('pageManager'); };

const menuSettings = document.getElementById('menuSettings'); if(menuSettings) menuSettings.onclick = () => {
  switchPage('pageSettings');
  if (typeof prepareSettingsUI === 'function') prepareSettingsUI();
  document.getElementById('setOtherName').value = chatSettings.otherName || '';
  document.getElementById('setMyName').value = chatSettings.myName || '';
  document.getElementById('setOtherUsername').value = chatSettings.otherUsername || '';
  document.getElementById('setMyUsername').value = chatSettings.myUsername || '';
  document.getElementById('setOtherRemark').value = chatSettings.otherRemark || '';
  document.getElementById('setMyRemark').value = chatSettings.myRemark || '';
  document.getElementById('setOtherUseRemark').checked = chatSettings.otherUseRemark !== false;
  document.getElementById('setMyUseRemark').checked = chatSettings.myUseRemark !== false;
  
  document.getElementById('setMyPatAction').value = chatSettings.myPatAction || '拍了拍';
  document.getElementById('setMyPatSuffix').value = chatSettings.myPatSuffix || '';
  const myShow = document.getElementById('patMyNameShow');
  const otherShow = document.getElementById('patOtherNameShow');
  if (myShow) myShow.textContent = chatSettings.myName || '你';
  if (otherShow) otherShow.textContent = chatSettings.otherName || '对方';
  if (typeof updatePatPreview === 'function') updatePatPreview();

  if (typeof renderPaletteGrid === 'function') renderPaletteGrid();

  if(chatSettings.timeFormat === 'hms') {
    document.querySelector('input[name="timeFormat"][value="hms"]').checked = true;
  } else {
    document.querySelector('input[name="timeFormat"][value="hm"]').checked = true;
  }
  if(chatSettings.hourFormat === '12') {
    document.querySelector('input[name="hourFormat"][value="12"]').checked = true;
  } else {
    document.querySelector('input[name="hourFormat"][value="24"]').checked = true;
  }
  if (typeof updateTimeChipLabels === 'function') updateTimeChipLabels();

  const typingBox = document.getElementById('setShowTyping');
  if (typingBox) typingBox.checked = chatSettings.showTyping !== false;
  const soundBox = document.getElementById('setSound');
  if (soundBox) soundBox.checked = chatSettings.sound !== false;
  const readBox = document.getElementById('setReadReceipts');
  if (readBox) readBox.checked = chatSettings.readReceipts === true;
  const notifyBox = document.getElementById('setNotifications');
  if (notifyBox) notifyBox.checked = chatSettings.notifications === true;
  const moodBox = document.getElementById('setMoodEnabled');
  if (moodBox) moodBox.checked = chatSettings.moodEnabled !== false;
  const bootTintBox = document.getElementById('setBootTint');
  if (bootTintBox) bootTintBox.checked = chatSettings.bootTint !== false;
  const decorationsBox = document.getElementById('setDecorations');
  if (decorationsBox) decorationsBox.checked = chatSettings.decorations !== false;
  const animationsBox = document.getElementById('setAnimations');
  if (animationsBox) animationsBox.checked = chatSettings.animations !== false;
  if (typeof renderIconTintSeg === 'function') renderIconTintSeg();
  if (typeof refreshFileLabels === 'function') refreshFileLabels();

  document.getElementById('setReplyDelay').value = chatSettings.replyDelay;
  document.getElementById('delayText').textContent = chatSettings.replyDelay.toFixed(1) + ' 分钟';
  document.getElementById('setReplyCount').value = chatSettings.replyCount; document.getElementById('countText').textContent = chatSettings.replyCount + ' 条';
  document.getElementById('setSigTimer').value = chatSettings.sigTimer; document.getElementById('sigTimeText').textContent = chatSettings.sigTimer + ' 分钟';
  document.getElementById('setAutoReplyTime').value = chatSettings.autoReplyTime; document.getElementById('autoReplyTimeText').textContent = chatSettings.autoReplyTime + ' 分钟';
  document.getElementById('setAutoReplyCount').value = chatSettings.autoReplyCount; document.getElementById('autoReplyCountText').textContent = chatSettings.autoReplyCount + ' 条';
  const absenceEl = document.getElementById('setAbsenceMsg');
  if (absenceEl) absenceEl.value = chatSettings.absenceMsg || 'low';
  const returnLogEl = document.getElementById('setReturnLog');
  if (returnLogEl) returnLogEl.checked = chatSettings.returnLog !== false;
};

const backFromSettings = document.getElementById('backFromSettings'); if(backFromSettings) backFromSettings.onclick = () => { if (typeof settingsExitGuard === 'function') settingsExitGuard(() => switchPage('pageManager')); else switchPage('pageManager'); };
const openTagManagerBtn = document.getElementById('openTagManagerBtn'); if(openTagManagerBtn) openTagManagerBtn.onclick = () => { renderTagManager(); document.getElementById('tagManagerModal').classList.add('show'); };
const pcToggleBtn = document.getElementById('pcToggleBtn'); if(pcToggleBtn) pcToggleBtn.onclick = () => document.getElementById('appContainer').classList.toggle('pc-mode');
const backFromData = document.getElementById('backFromData'); if(backFromData) backFromData.onclick = () => switchPage('pageManager');

let otherNetworkMode = 'WiFi';
const CONNECTION_NOTICE_COOLDOWN = 5000;
function getOtherNetworkMode() { return otherNetworkMode; }

function notifyConnectionState(force) {
  const offline = typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线';
  const slow = otherNetworkMode === '2G';
  if (!offline && !slow) return;

  // 启动页还没退场时先挂起，等进入聊天页再提示，避免被启动页挡住。
  if (!window.__appRevealed) {
    if (!window.__connectionNoticeQueued) {
      window.__connectionNoticeQueued = true;
      window.addEventListener('app-revealed', () => {
        window.__connectionNoticeQueued = false;
        notifyConnectionState(true);
      }, { once: true });
    }
    return;
  }

  const now = Date.now();
  if (!force && now - (window.__lastConnectionNoticeAt || 0) < CONNECTION_NOTICE_COOLDOWN) return;
  window.__lastConnectionNoticeAt = now;
  if (offline) showToast('📴 对方已掉线，消息可能会晚一点');
  else showToast('📶 对方网络不佳，回复可能会慢一点');
}

function resetSlowNetworkTracking() {
  window.__slowNetworkStartedAt = 0;
  window.__slowNetworkHadUserMsg = false;
}

// 2G 恢复后，如果这段时间我确实发过消息、而且还有没被回复的消息，
// 就有概率补一句“刚才太卡了”。离线回来走自己的流程，不在这里重复。
function maybeAnnounceNetworkRecovery(opts) {
  const startedAt = window.__slowNetworkStartedAt || 0;
  const hadUserMsg = window.__slowNetworkHadUserMsg === true;
  resetSlowNetworkTracking();
  if (!hadUserMsg || (opts && opts.noRecovery)) return;
  if (!window.__appRevealed) return;
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
  if (Date.now() - startedAt < NETWORK_RECOVERY_MIN_MS) return;

  const streak = (typeof countMyMessageStreak === 'function') ? countMyMessageStreak() : 0;
  if (streak <= 0) return;
  if (typeof moodAfterNetworkRecover === 'function') moodAfterNetworkRecover(streak);

  if (Math.random() >= NETWORK_RECOVERY_CHANCE) return;
  const now = Date.now();
  if (now - (window.__lastNetworkRecoveryAt || 0) < NETWORK_RECOVERY_COOLDOWN) return;
  window.__lastNetworkRecoveryAt = now;
  setTimeout(() => {
    if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') return;
    if (typeof sendNetworkRecoveryLine === 'function') sendNetworkRecoveryLine();
  }, 1200 + Math.random() * 1800);
}

function setOtherNetworkMode(mode, opts) {
  if (!mode) return;
  const prevMode = otherNetworkMode;
  const changed = prevMode !== mode;
  otherNetworkMode = mode;
  const netEl = document.getElementById('networkIcon');
  if (netEl) netEl.textContent = `📶 ${mode}`;
  if (changed && mode === '2G') {
    // 新的一段 2G 开始；重复设为 2G 时不要清掉已经记录的消息。
    window.__slowNetworkStartedAt = Date.now();
    window.__slowNetworkHadUserMsg = false;
  } else if (changed && prevMode === '2G') {
    maybeAnnounceNetworkRecovery(opts);
  }
  if (changed && (!opts || !opts.silent)) notifyConnectionState(true);
}

function initStatusBar() {
  const batEl = document.getElementById('batteryIcon');
  // 2G 只作为偶尔出现的状态：初始约 2%，之后每 10 秒约 0.45% 的概率切进去。
  let isWifi = Math.random() < 0.8; let is5G = !isWifi && Math.random() < 0.9;
  let initialMode = isWifi ? 'WiFi' : (is5G ? '5G' : '2G');
  // 离线状态优先同步成 2G，避免“已离线但显示 WiFi”的矛盾画面。
  if (typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线') initialMode = '2G';
  setOtherNetworkMode(initialMode, { silent: true });
  if (initialMode === '2G') notifyConnectionState(true);

  let battery = Math.floor(Math.random() * 80) + 20; let isCharging = false;
  function updateBat() {
    if(!batEl) return;
    if (isCharging) batEl.innerHTML = `⚡ <span style="color:#1890ff">${battery}%</span>`;
    else { let color = battery <= 10 ? 'red' : (battery <= 20 ? 'orange' : 'green'); batEl.innerHTML = `🔋 <span style="color:${color}">${battery}%</span>`; }
  }
  updateBat();
  setInterval(() => {
    const offline = typeof getOtherStatusMain === 'function' && getOtherStatusMain() === '离线';
    if (offline) {
      setOtherNetworkMode('2G', { silent: true });
    } else if (Math.random() < 0.15) {
      let r = Math.random();
      setOtherNetworkMode(r < 0.60 ? 'WiFi' : (r < 0.97 ? '5G' : '2G'));
    }
    if (isCharging) { battery += Math.floor(Math.random() * 2) + 1; if (battery >= 100) { battery = 100; isCharging = false; } }
    else { battery -= Math.floor(Math.random() * 2); if (battery <= 10) { isCharging = true; battery = 10; } }
    if (battery < 0) battery = 0; updateBat();
  }, 10000);
}

// 首屏只画最近 200 条；加载更早的消息时每次再补 200 条。
// IndexedDB 读完整记录是异步的，必须等记录进内存后再画，否则会先闪出空聊天页。
function renderInitialChat() {
  if (!chatEl) return;
  renderChatHistoryWindow(CHAT_RENDER_INITIAL);
}
if (chatEl) {
  if (window.__chatDataReady) renderInitialChat();
  else window.addEventListener('chat-data-ready', renderInitialChat, { once: true });
}
// ===== 仿微信状态引擎 =====
const STATUS_MAIN = [
  { id: 'online',   label: '在线',        color: 'st-green',  weight: 30 },
  { id: 'slacking', label: '在线-摸鱼中', color: 'st-green',  weight: 9 },
  { id: 'waiting',  label: '在线-等你消息', color: 'st-pink', weight: 7 },
  { id: 'dreaming', label: '在线-发呆中', color: 'st-grey',   weight: 6 },
  { id: 'happy',    label: '心情不错',    color: 'st-green',  weight: 6 },
  { id: 'hungry',   label: '在线-饥饿中', color: 'st-orange', weight: 6 },
  { id: 'working',  label: '工作中',      color: 'st-blue',   weight: 6 },
  { id: 'studying', label: '沉迷学习',    color: 'st-blue',   weight: 5 },
  { id: 'busy',     label: '忙碌中',      color: 'st-orange', weight: 5 },
  { id: 'play',     label: '找我玩',      color: 'st-pink',   weight: 4 },
  { id: 'bored',    label: '无聊',        color: 'st-grey',   weight: 4 },
  { id: 'music',    label: '听歌中',      color: 'st-pink',   weight: 4, icon: '🎧' },
  { id: 'gym',      label: '健身中',      color: 'st-purple', weight: 3, icon: '🏋️' },
  { id: 'eat',      label: '干饭中',      color: 'st-orange', weight: 3, icon: '🍚' },
  { id: 'sleepy',   label: '困了',        color: 'st-grey',   weight: 3, icon: '🥱' },
  { id: 'climb',    label: '攀岩中',      color: 'st-purple', weight: 2, icon: '🧗' },
  { id: 'ski',      label: '滑雪中',      color: 'st-blue',   weight: 2, icon: '🏂' },
  { id: 'sleep',    label: '睡觉中',      color: 'st-grey',   weight: 2, icon: '😴' },
  { id: 'trip',     label: '出差中',      color: 'st-blue',   weight: 1, icon: '✈️' },
  { id: 'offline',  label: '离线',        color: 'st-grey',   weight: 1 }
];
const STATUS_SUB = [
  { label: '攀岩中', icon: '🧗', weight: 7 }, { label: '滑雪中', icon: '🏂', weight: 5 },
  { label: '冲浪中', icon: '🏄', weight: 5 }, { label: '健身中', icon: '🏋️', weight: 7 },
  { label: '打球中', icon: '🏀', weight: 6 }, { label: '喝奶茶', icon: '🧋', weight: 7 },
  { label: '干饭中', icon: '🍚', weight: 6 }, { label: '听歌中', icon: '🎧', weight: 7 },
  { label: '发呆中', icon: '😶', weight: 5 }, { label: '吸猫中', icon: '🐱', weight: 5 },
  { label: '睡觉中', icon: '😴', weight: 4 }, { label: '出差中', icon: '✈️', weight: 3 },
  { label: '玩游戏', icon: '🎮', weight: 5 }, { label: '自拍中', icon: '🤳', weight: 4 },
  { label: '追剧中', icon: '📺', weight: 4 }, { label: '喝咖啡', icon: '☕', weight: 4 },
  { label: '赶作业', icon: '📚', weight: 3 }, { label: '洗头中', icon: '🧴', weight: 3 },
  { label: '逛超市', icon: '🛒', weight: 3 }, { label: '遛狗中', icon: '🐕', weight: 3 },
  { label: '修图中', icon: '🖼️', weight: 3 }, { label: '放空中', icon: '🫧', weight: 3 }
];

let otherStatus = { main: STATUS_MAIN[0], sub: null };
let nextStatusChangeAt = 0;

function pickWeighted(list) {
  const total = list.reduce((s, x) => s + x.weight, 0);
  let r = Math.random() * total;
  for (const x of list) { r -= x.weight; if (r <= 0) return x; }
  return list[0];
}

function renderOtherStatus() {
  const box = document.getElementById('statusPills');
  if (!box) return;
  box.innerHTML = '';
  const m = otherStatus.main;
  const mainPill = document.createElement('span');
  mainPill.className = `status-pill ${m.color}`;
  mainPill.innerHTML = `<span class="dot"></span>${m.icon ? `<span class="st-icon">${m.icon}</span>` : ''}${m.label}`;
  box.appendChild(mainPill);
  if (otherStatus.sub) {
    const subPill = document.createElement('span');
    subPill.className = `status-pill sub ${m.color}`;
    subPill.innerHTML = `<span class="st-icon">${otherStatus.sub.icon}</span>${otherStatus.sub.label}`;
    box.appendChild(subPill);
  }
  // 状态切换后立即重判情绪：离线时隐藏，回来时恢复。
  if (typeof refreshMood === 'function') refreshMood(false);
}

function chooseOfflineReason(prevStatusId) {
  const r = Math.random();
  if (prevStatusId === 'sleep' || prevStatusId === 'sleepy') {
    return r < 0.8 ? 'sleep' : (r < 0.9 ? 'phone_off' : 'work');
  }
  if (prevStatusId === 'working' || prevStatusId === 'busy' || prevStatusId === 'trip') {
    return r < 0.7 ? 'work' : (r < 0.9 ? 'phone_off' : 'sleep');
  }
  if (isLateNightHour('him')) {
    return r < 0.72 ? 'sleep' : (r < 0.9 ? 'phone_off' : 'work');
  }
  return r < 0.45 ? 'work' : (r < 0.75 ? 'phone_off' : 'sleep');
}

function rollOtherStatus() {
  const wasOffline = otherStatus.main && otherStatus.main.id === 'offline';
  const prevStatusId = otherStatus.main && otherStatus.main.id;
  const list = STATUS_MAIN.map(s => (
    s.id === 'offline' && isLateNightHour('him')
      ? Object.assign({}, s, { weight: s.weight * 2.5 })
      : s
  ));
  otherStatus.main = pickWeighted(list);
  otherStatus.sub = (Math.random() < 0.45) ? pickWeighted(STATUS_SUB) : null;
  nextStatusChangeAt = Date.now() + (8 + Math.random() * 17) * 60 * 1000;
  const nowOffline = otherStatus.main.id === 'offline';
  if (nowOffline) {
    window.__offlineReason = chooseOfflineReason(prevStatusId);
    if (typeof resetOfflineReturnState === 'function') resetOfflineReturnState();
    setOtherNetworkMode('2G', { silent: true });
    notifyConnectionState(true);
  } else if (wasOffline) {
    setOtherNetworkMode(Math.random() < 0.7 ? 'WiFi' : '5G', { silent: true, noRecovery: true });
  }
  renderOtherStatus();
}

function getOtherStatusMain() { return otherStatus.main ? otherStatus.main.label : '在线'; }
function setOtherOnline() {
  const wasOffline = otherStatus.main && otherStatus.main.id === 'offline';
  if (typeof resetOfflineReturnState === 'function') resetOfflineReturnState();
  otherStatus.main = STATUS_MAIN[0];
  otherStatus.sub = null;
  nextStatusChangeAt = Date.now() + (8 + Math.random() * 17) * 60 * 1000;
  if (wasOffline) setOtherNetworkMode(Math.random() < 0.7 ? 'WiFi' : '5G', { silent: true, noRecovery: true });
  renderOtherStatus();
  if (typeof markMyMessagesRead === 'function') markMyMessagesRead();
}

// 进网站 30% 概率刷新一次状态；之后每 8~25 分钟窗口内按概率再变
(function initOtherStatus() {
  if (Math.random() < 0.3) { rollOtherStatus(); return; }
  otherStatus.main = STATUS_MAIN[0];
  otherStatus.sub = Math.random() < 0.3 ? pickWeighted(STATUS_SUB) : null;
  nextStatusChangeAt = Date.now() + (8 + Math.random() * 17) * 60 * 1000;
  renderOtherStatus();
})();
setInterval(() => { if (Date.now() >= nextStatusChangeAt) rollOtherStatus(); }, 60000);

applyChatSettings();
initStatusBar();

// ===== 弹窗回车确认：带确认键的弹窗统一支持 Enter =====
const ENTER_CONFIRM = {
  addModal: 'saveAdd',
  tagModal: 'saveTagBtn',
  moveModal: 'saveMoveBtn',
  confirmModal: 'confirmOkBtn',
  unsavedModal: 'unsavedSaveBtn',
  cropModal: 'confirmCrop',
  moneyModal: 'confirmMoney',
  importDataModal: 'parseImportBtn',
  giftOpenModal: 'confirmOpenGiftBtn',
  voiceModal: 'voiceSendBtn'
};

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'TEXTAREA') return; // 多行文本里的回车留给换行
  for (const modalId in ENTER_CONFIRM) {
    const modal = document.getElementById(modalId);
    if (!modal || !modal.classList.contains('show')) continue;
    const btn = document.getElementById(ENTER_CONFIRM[modalId]);
    if (btn && btn.offsetParent !== null) {
      e.preventDefault();
      btn.click();
    }
    return;
  }
});

// ===== 渲染完成信号：启动画面等到这里才淡出 =====
// 聊天记录、配色、状态栏都画完之后再置位。
// 以后如果加了更慢的初始化（比如批量加载图片），把这一行挪到它后面即可。
window.__appReady = true;
try { window.dispatchEvent(new Event('app-ready')); } catch (e) {}