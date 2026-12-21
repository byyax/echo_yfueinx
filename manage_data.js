// ===== 图片/语音数据：统计 / 导出时剔除 / 单独清理 =====
function isMediaData(v) { return typeof v === 'string' && (v.indexOf('data:image') === 0 || v.indexOf('data:audio') === 0); }

function mediaBytesOf(history) {
  let bytes = 0;
  (history || []).forEach(m => {
    const v = m && m.content && m.content.val;
    if (isMediaData(v)) bytes += Math.floor(v.length * 0.75);
  });
  return bytes;
}
function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  return Math.max(0, Math.round(bytes / 1024)) + ' KB';
}

// 版本号集中在 version.js，这里只负责显示。
function renderAppVersion() {
  const el = document.getElementById('dataVersion');
  if (!el) return;
  el.textContent = (typeof APP_VERSION_LABEL === 'string' && APP_VERSION_LABEL)
    ? APP_VERSION_LABEL
    : '—';
}
renderAppVersion();

// 手机上没有 F5：主动拉一份最新的 index.html 再带新参数打开，
// 绕开浏览器对旧页面的缓存。聊天记录、心情、歌单都不动。
const forceRefreshBtn = document.getElementById('forceRefreshSite');
if (forceRefreshBtn) {
  forceRefreshBtn.onclick = async () => {
    forceRefreshBtn.disabled = true;
    const oldText = forceRefreshBtn.textContent;
    forceRefreshBtn.textContent = '刷新中…';
    if (typeof showToast === 'function') showToast('正在获取最新版本…');
    const base = location.href.split('?')[0].split('#')[0];
    const url = base + '?refresh=' + Date.now() + (location.hash || '');
    let fresh = false;
    try {
      const res = await fetch(url, { cache: 'reload' });
      fresh = !!(res && res.ok);
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        regs.forEach(reg => { try { reg.update(); } catch (e) {} });
      }
    } catch (e) {}
    if (fresh) {
      try { location.replace(url); return; } catch (e) {}
    }
    location.reload();
    setTimeout(() => {
      forceRefreshBtn.disabled = false;
      forceRefreshBtn.textContent = oldText;
    }, 3000);
  };
}

// 把图片/语音换成占位文字，其余字段原样保留
function stripMedia(history) {
  return (history || []).map(m => {
    if (!m || !m.content) return m;
    if ((m.type === 'image' || m.type === 'audio') && isMediaData(m.content.val)) {
      const label = m.type === 'audio' ? '[语音已省略]' : '[图片已省略]';
      return Object.assign({}, m, {
        type: 'text',
        content: Object.assign({}, m.content, { val: label })
      });
    }
    return m;
  });
}

// 导出时关闭“带图片数据”：连同日历封面、回忆录照片、字卡图和头像一起去掉。
function stripMediaDeep(value) {
  if (typeof value === 'string') return isMediaData(value) ? '' : value;
  if (Array.isArray(value)) return value.map(stripMediaDeep);
  if (value && typeof value === 'object') {
    const out = {};
    Object.keys(value).forEach(key => { out[key] = stripMediaDeep(value[key]); });
    return out;
  }
  return value;
}

function exportWithMedia() {
  try { return localStorage.getItem('export_media') !== '0'; } catch (e) { return true; }
}

// ===== 备份提醒：只在你打开数据管理时提醒，不在主界面打扰 =====
const BACKUP_LAST_KEY = 'echo_last_export_at';
const BACKUP_PROMPT_KEY = 'echo_backup_prompt_at';
const BACKUP_REMIND_DAYS = 14;

function formatBackupTime(ts) {
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function backupLastAt() {
  try { return parseInt(localStorage.getItem(BACKUP_LAST_KEY) || '0', 10) || 0; } catch (e) { return 0; }
}

function renderLastBackup() {
  const el = document.getElementById('dataLastBackup');
  if (!el) return;
  const last = backupLastAt();
  if (!last) {
    el.textContent = '还没有备份过';
    el.classList.remove('backup-overdue');
    return;
  }
  const days = Math.floor((Date.now() - last) / (24 * 60 * 60 * 1000));
  el.textContent = formatBackupTime(last) + (days > 0 ? ` · ${days} 天前` : ' · 今天');
  el.classList.toggle('backup-overdue', days >= BACKUP_REMIND_DAYS);
}

function backupPromptStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(BACKUP_PROMPT_KEY) || '{}');
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  } catch (e) {}
  return {};
}

function markBackupDone() {
  try {
    localStorage.setItem(BACKUP_LAST_KEY, String(Date.now()));
    localStorage.removeItem(BACKUP_PROMPT_KEY);
  } catch (e) {}
  renderLastBackup();
}

function backupReminderOnEnter() {
  const last = backupLastAt();
  // 没有备份过时不弹窗，只在数据管理里显示“还没有备份过”。
  if (!last) return;
  const days = Math.floor((Date.now() - last) / (24 * 60 * 60 * 1000));
  if (days < 7) return;
  const level = days >= BACKUP_REMIND_DAYS ? 'd14' : 'd7';
  const store = backupPromptStore();
  if (store[level]) return;
  store[level] = Date.now();
  try { localStorage.setItem(BACKUP_PROMPT_KEY, JSON.stringify(store)); } catch (e) {}
  const isLate = level === 'd14';
  setTimeout(() => {
    showConfirm(
      isLate ? '该认真备份了' : '该备份了',
      isLate
        ? `距离上次备份已经 ${days} 天了，超过 14 天没有备份。数据只存在这台设备里，清理浏览器或换设备都可能丢失。现在导出全部数据吗？`
        : `距离上次备份已经 ${days} 天了。数据只存在这台设备里，清理浏览器或换设备都可能丢失。现在导出全部数据吗？`,
      () => {
        performExport('all');
        markBackupDone();
      }
    );
  }, 350);
}

const menuData = document.getElementById('menuData');
if(menuData) menuData.onclick = () => {
  switchPage('pageData');
  renderAppVersion();
  syncExportMediaSwitch();
  let totalSize = 0;
  for (let key in localStorage) { if (localStorage.hasOwnProperty(key)) totalSize += (localStorage[key].length + key.length) * 2; }
  // 聊天记录已移到 IndexedDB，占用空间要把它另外算进去，不能只统计 localStorage。
  // 如果极端情况下退回 localStorage，则上面的循环已经统计过，不能重复加。
  if (window.__historyStoreMode !== 'localstorage' && typeof estimateChatHistoryBytes === 'function') {
    totalSize += estimateChatHistoryBytes();
  }
  document.getElementById('dataSize').textContent = formatSize(totalSize);
  const modeEl = document.getElementById('dataStorageMode');
  if (modeEl) modeEl.textContent = window.__historyStoreMode === 'localstorage' ? '浏览器本地存储' : 'IndexedDB';
  document.getElementById('dataMsgCount').textContent = chatHistory.length + ' 条';
  document.getElementById('dataCardCount').textContent = (contents.length + locLibrary.length + pokeLibrary.length + signatureLibrary.length + interactLibrary.length + ((typeof lifeLibrary !== 'undefined') ? lifeLibrary.length : 0)) + ' 项';
  const mediaEl = document.getElementById('dataMediaSize');
  if (mediaEl) mediaEl.textContent = formatSize(mediaBytesOf(chatHistory));
  const exportSw = document.getElementById('setExportMedia');
  if (exportSw) exportSw.checked = exportWithMedia();
  renderLastBackup();
  backupReminderOnEnter();
};

// 自定义回复默认收起：只露出“全部自定义回复”和“字卡库”。
const customReplyToggle = document.getElementById('customReplyToggle');
if (customReplyToggle) {
  let customReplyOpen = false;
  customReplyToggle.onclick = () => {
    customReplyOpen = !customReplyOpen;
    document.querySelectorAll('[data-custom-extra]').forEach(row => {
      row.style.display = customReplyOpen ? '' : 'none';
    });
    const text = document.getElementById('customReplyToggleText');
    if (text) text.textContent = customReplyOpen ? '收起 ‹' : '展开 ›';
  };
}

const exportMediaSwitch = document.getElementById('setExportMedia');
function syncExportMediaSwitch() {
  if (exportMediaSwitch) exportMediaSwitch.checked = exportWithMedia();
}
syncExportMediaSwitch();
if (exportMediaSwitch) {
  exportMediaSwitch.onchange = () => {
    try { localStorage.setItem('export_media', exportMediaSwitch.checked ? '1' : '0'); } catch (e) {}
    showToast(exportMediaSwitch.checked ? '导出会带上图片' : '导出会跳过图片');
  };
}

const clearMediaBtn = document.getElementById('clearMediaBtn');
if (clearMediaBtn) {
  clearMediaBtn.onclick = () => {
    const count = (chatHistory || []).filter(m => m && (m.type === 'image' || m.type === 'audio') && isMediaData((m.content || {}).val)).length;
    if (!count) return showToast('没有需要清理的图片或语音');
    const saved = mediaBytesOf(chatHistory);
    showConfirm('清理图片/语音', `会移除 ${count} 条图片或语音（约 ${formatSize(saved)}），文字消息都保留。确定吗？`, () => {
      chatHistory = stripMedia(chatHistory);
      saveAllData();
      if (typeof renderChatHistoryWindow === 'function') renderChatHistoryWindow(CHAT_RENDER_INITIAL);
      else {
        chatEl.innerHTML = '<div class="sys">你已添加对方为好友，现在可以开始聊天了</div>';
        chatHistory.forEach(msg => addMessageDOM(msg.content, msg.role === 'me', msg.role === 'system' ? 'sys' : msg.type, msg.time));
      }
      if (document.getElementById('dataSize')) menuData.onclick();
      showToast(`已清理，腾出约 ${formatSize(saved)}`);
    });
  };
}

const clearFavoritesBtn = document.getElementById('clearFavoritesBtn');
if (clearFavoritesBtn) {
  clearFavoritesBtn.onclick = () => {
    const count = (typeof favoriteCount === 'function') ? favoriteCount() : 0;
    if (!count) return showToast('还没有收藏');
    showConfirm('清空收藏', `确定删除全部 ${count} 条收藏和备注吗？此操作不可逆。`, () => {
      if (typeof clearFavorites === 'function') clearFavorites();
      showToast('收藏已清空');
    });
  };
}
const clearLettersBtn = document.getElementById('clearLettersBtn');
if (clearLettersBtn) {
  clearLettersBtn.onclick = () => {
    const count = (typeof letters !== 'undefined' && Array.isArray(letters)) ? letters.length : 0;
    if (!count) return showToast('信箱是空的');
    showConfirm('清空信箱', `确定删除全部 ${count} 封信吗？此操作不可逆。`, () => {
      if (typeof clearLetters === 'function') clearLetters();
      showToast('信箱已清空');
    });
  };
}
const clearCalendarBtn = document.getElementById('clearCalendarBtn');
if (clearCalendarBtn) {
  clearCalendarBtn.onclick = () => {
    const count = (typeof calendarData !== 'undefined' && calendarData) ? Object.keys(calendarData).length : 0;
    if (!count) return showToast('日历是空的');
    showConfirm('清空日历', `确定删除全部 ${count} 天的天气、心情和日程吗？此操作不可逆。`, () => {
      if (typeof clearCalendar === 'function') clearCalendar();
      showToast('日历已清空');
    });
  };
}

const clearWalletBtn = document.getElementById('clearWalletBtn');
if (clearWalletBtn) {
  clearWalletBtn.onclick = () => {
    showConfirm('清空钱包账单', '确定清空钱包账单吗？聊天里的红包/转账/礼物消息会保留，只清空钱包里的记录。', () => {
      if (typeof walletClearLedger === 'function') walletClearLedger();
      showToast('钱包账单已清空');
    });
  };
}

document.getElementById('clearHistoryBtn').onclick = () => {
  showConfirm('清空记录', '⚠️ 警告：确定清空所有聊天记录吗？此操作不可逆！', async () => {
    chatHistory = [];
    window.__skipHistoryMerge = true;
    if (typeof replaceHistoryStore === 'function') await replaceHistoryStore([]);
    else saveAllData();
    chatEl.innerHTML = '<div class="sys">你已添加对方为好友，现在可以开始聊天了</div>';
    showToast('聊天记录已清空');
  });
};
document.getElementById('clearAllBtn').onclick = () => {
  showConfirm('清空全部', '💥 警告：确定清空所有数据吗？此操作不可逆！', async () => {
    // 取消还没执行的自动保存，避免清空后又把设置/字卡写回来。
    if (saveAllDataTimer) { clearTimeout(saveAllDataTimer); saveAllDataTimer = null; }
    saveAllDataPending = false;
    if (typeof clearHistoryStore === 'function') await clearHistoryStore();
    try { localStorage.clear(); } catch (e) {}
    location.reload();
  });
};

// ================= 模式切换逻辑 =================
let currentDataMode = 'file'; // 'file' or 'text'
const modeFileBtn = document.getElementById('modeFileBtn');
const modeTextBtn = document.getElementById('modeTextBtn');

if (modeFileBtn && modeTextBtn) {
  modeFileBtn.onclick = () => {
    currentDataMode = 'file';
    modeFileBtn.classList.add('primary');
    modeTextBtn.classList.remove('primary');
    showToast('已切换到文件模式');
  };
  modeTextBtn.onclick = () => {
    currentDataMode = 'text';
    modeTextBtn.classList.add('primary');
    modeFileBtn.classList.remove('primary');
    showToast('已切换到文本模式');
  };
}


// ================= 导出功能 =================
function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); 
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

function showExportModal(dataObj) {
  // 压缩成一行，避免换行符在手机上引起问题
  const str = JSON.stringify(dataObj); 
  const textArea = document.getElementById('exportDataText');
  if (textArea) {
    textArea.value = str;
    document.getElementById('exportDataModal').classList.add('show');
  }
}

document.getElementById('copyExportBtn').onclick = () => {
  const textArea = document.getElementById('exportDataText');
  if (!textArea) return;
  textArea.select(); textArea.setSelectionRange(0, 999999); 
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textArea.value).then(() => { showToast('复制成功！请去备忘录粘贴保存'); markBackupDone(); });
    } else {
      document.execCommand('copy'); showToast('复制成功！'); markBackupDone();
    }
  } catch (err) { showToast('请手动长按文本框全选复制'); }
};

// ===== 导出/导入辅助 =====
// 自己导入过的歌词都放在 localStorage 的 echo_lyric_歌名 里，一起打包
function collectCustomLyrics() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf('echo_lyric_') === 0) out[k.slice('echo_lyric_'.length)] = localStorage.getItem(k);
    }
  } catch (e) {}
  return out;
}
function currentThemeName() {
  try { return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
}
function applyImportedTheme(name) {
  const dark = name === 'dark';
  if (dark) document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
  const btn = document.getElementById('themeToggleBtn');
  if (btn && typeof setIconText === 'function') setIconText(btn, dark ? '☀️' : '🌙');
}
// 导入完成后，把界面相关的设置重新套用一遍
function refreshAfterImport() {
  if (typeof applyPalette === 'function') applyPalette(chatSettings.palette || 'olive');
  if (typeof applyIconTint === 'function') applyIconTint();
  if (typeof applyChatSettings === 'function') applyChatSettings();
  if (typeof renderFavoritesPage === 'function') renderFavoritesPage();
  if (typeof renderLettersPage === 'function') renderLettersPage();
  if (typeof renderCalendarGrid === 'function') renderCalendarGrid();
  if (typeof refreshCardsUI === 'function') refreshCardsUI();
  if (typeof MUSIC_PLAYLIST !== 'undefined') {
    MUSIC_PLAYLIST.forEach(s => { s._lyr = null; s._lyrRaw = null; });
  }
}

function performExport(type) {
  let data = {}, filename = '';
  const includeMedia = exportWithMedia();
  const historyForExport = includeMedia ? chatHistory : stripMedia(chatHistory);
  const strip = value => includeMedia ? value : stripMediaDeep(value);
  const contentsForExport = strip(contents);
  const myEmojisForExport = strip(myEmojis);
  const settingsForExport = strip(chatSettings);
  const favoritesForExport = strip((typeof exportFavorites === 'function') ? exportFavorites() : []);
  const lettersForExport = strip((typeof exportLetters === 'function') ? exportLetters() : []);
  const specialLettersForExport = strip((typeof exportSpecialLetterQueue === 'function') ? exportSpecialLetterQueue() : []);
  const calendarForExport = strip((typeof exportCalendar === 'function') ? exportCalendar() : {});
  const calendarStateForExport = (typeof collectCalendarLocalState === 'function') ? collectCalendarLocalState() : {};
  const customDecorForExport = (typeof exportCustomDecorAssets === 'function') ? strip(exportCustomDecorAssets()) : [];
  if (type === 'all') {
    data = {
      tags, contents: contentsForExport, myEmojis: myEmojisForExport, chatSettings: settingsForExport, chatHistory: historyForExport,
      locLibrary, pokeLibrary, signatureLibrary, interactLibrary,
      lifeLibrary: (typeof lifeLibrary !== 'undefined') ? lifeLibrary : [],
      lifePacks: (typeof lifePacks !== 'undefined') ? lifePacks : [],
      favorites: favoritesForExport, letters: lettersForExport, specialLetters: specialLettersForExport, calendar: calendarForExport,
      calendarState: calendarStateForExport,
      customDecor: customDecorForExport,
      wallet: (typeof walletExportData === 'function') ? walletExportData() : [],
      moodDaily: (typeof exportMoodDaily === 'function') ? exportMoodDaily() : {},
      theme: currentThemeName(), lyrics: collectCustomLyrics()
    };
    filename = includeMedia ? '全部数据.json' : '全部数据(无图).json';
  } else if (type === 'custom_all') {
    data = { tags, contents: contentsForExport, locLibrary, pokeLibrary, signatureLibrary, interactLibrary, lifeLibrary, lifePacks };
    filename = '自定义回复.json';
  } else if (type === 'cards') {
    data = { tags, contents: contentsForExport };
    filename = '字卡库.json';
  } else if (type === 'status') {
    data = { locLibrary, pokeLibrary, signatureLibrary, interactLibrary, lifeLibrary: (typeof lifeLibrary !== 'undefined') ? lifeLibrary : [], lifePacks: (typeof lifePacks !== 'undefined') ? lifePacks : [] };
    filename = '状态库.json';
  } else if (type === 'life') {
    data = { lifeLibrary: (typeof lifeLibrary !== 'undefined') ? lifeLibrary : [], lifePacks: (typeof lifePacks !== 'undefined') ? lifePacks : [] };
    filename = '生活片段.json';
  } else if (type === 'main_cards') {
    data = { tags, contents: contentsForExport.filter(c => c && c.type === 'text') };
    filename = '主字卡.json';
  } else if (type === 'emoji_cards') {
    data = { contents: contentsForExport.filter(c => c && c.type === 'emoji') };
    filename = 'Emoji.json';
  } else if (type === 'image_cards') {
    data = { contents: contentsForExport.filter(c => c && c.type === 'image') };
    filename = '表情包.json';
  } else if (type === 'pat') {
    data = { pokeLibrary };
    filename = '拍一拍.json';
  } else if (type === 'signature') {
    data = { signatureLibrary };
    filename = '个性签名.json';
  } else if (type === 'location') {
    data = { locLibrary };
    filename = '对方位置.json';
  } else if (type === 'chat') {
    data = { chatHistory: historyForExport };
    filename = includeMedia ? '聊天记录.json' : '聊天记录(无图).json';
  } else if (type === 'settings') {
    data = { chatSettings: settingsForExport, theme: currentThemeName() };
    filename = '聊天设置.json';
  } else if (type === 'favorites') {
    data = { favorites: favoritesForExport };
    filename = '收藏与歌词.json';
  } else if (type === 'letters') {
    data = { letters: lettersForExport, specialLetters: specialLettersForExport };
    filename = '信件.json';
  } else if (type === 'calendar') {
    data = {
      calendar: calendarForExport,
      calendarState: calendarStateForExport,
      moodDaily: (typeof exportMoodDaily === 'function') ? exportMoodDaily() : {}
    };
    filename = '日历与心情.json';
  } else if (type === 'memory') {
    data = {
      memoryBook: (typeof exportMemoryBook === 'function') ? strip(exportMemoryBook()) : { memories: [], trash: [] }
    };
    filename = '回忆录.json';
  } else if (type === 'wallet') {
    data = { wallet: (typeof walletExportData === 'function') ? walletExportData() : [] };
    filename = '钱包账单.json';
  }

  // 导出的 JSON 文件名自动带上日期，例如：全部数据12.22.json
  (function appendDate() {
    const d = new Date();
    const tag = (d.getMonth() + 1) + '.' + d.getDate();
    filename = String(filename).replace(/\.json$/i, tag + '.json');
  })();

  if (currentDataMode === 'file') {
    downloadJSON(data, filename);
    showToast('文件已开始下载');
  } else {
    showExportModal(data);
  }
  markBackupDone();
}


// ================= 导入功能 =================
const importFile = document.getElementById('importFile');
let currentImportType = 'all';

function triggerImport(type) {
  currentImportType = type;
  if (currentDataMode === 'file') {
    // 加入 setTimeout 规避某些手机自带浏览器点击立刻闪退的 Bug
    setTimeout(() => {
      importFile.click();
    }, 100);
  } else {
    // 文本模式，纯粹展示输入框
    document.getElementById('importDataText').value = '';
    document.getElementById('importDataModal').classList.add('show');
  }
}

// 分类导入时只追加对应类型，不碰其他字卡。
function mergeTextCardsFromData(data) {
  const incomingTags = Array.isArray(data && data.tags) ? data.tags : [];
  const tagNameById = new Map();
  incomingTags.forEach(t => { if (t && t.id) tagNameById.set(String(t.id), String(t.name || '').trim()); });
  const tagByName = new Map();
  tags.forEach(t => { if (t && t.name) tagByName.set(String(t.name).trim(), t.id); });
  const seen = new Set(contents.filter(c => c && c.type === 'text').map(c => String(c.val)));
  const list = (Array.isArray(data && data.contents) ? data.contents : [])
    .filter(c => c && c.type === 'text' && String(c.val || '').trim());
  const stamp = Date.now();
  let added = 0, newTags = 0;
  list.forEach((card, index) => {
    const text = String(card.val || '').trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    const cat = tagNameById.get(String(card.tagId || '')) || '';
    let tagId = 'unclassified';
    if (cat) {
      if (tagByName.has(cat)) tagId = tagByName.get(cat);
      else {
        const id = 't_imp_' + stamp + '_' + newTags;
        const colors = (typeof TAG_COLORS !== 'undefined' && TAG_COLORS.length) ? TAG_COLORS : ['#8c8c8c'];
        tags.push({ id, name: cat, color: colors[newTags % colors.length] });
        tagByName.set(cat, id);
        tagId = id;
        newTags++;
      }
    }
    contents.push({ id: 'c_imp_' + stamp + '_' + index, type: 'text', val: text, tagId });
    added++;
  });
  return { added, newTags };
}

function mergeCardTypeFromData(data, type) {
  const list = (Array.isArray(data && data.contents) ? data.contents : [])
    .filter(c => c && c.type === type && String(c.val || '').trim());
  const seen = new Set(contents.filter(c => c && c.type === type).map(c => String(c.val)));
  const stamp = Date.now();
  let added = 0;
  list.forEach((card, index) => {
    const val = String(card.val || '');
    if (seen.has(val)) return;
    seen.add(val);
    contents.push(Object.assign({}, card, { id: 'c_imp_' + stamp + '_' + index, type }));
    added++;
  });
  return added;
}

function mergeSimpleLibrary(current, incoming) {
  const seen = new Set(current.map(x => String((x && x.val) || '')));
  const stamp = Date.now();
  let added = 0;
  (Array.isArray(incoming) ? incoming : []).forEach((item, index) => {
    const val = String((item && item.val) || '').trim();
    if (!val || seen.has(val)) return;
    seen.add(val);
    current.push({ id: 'imp_' + stamp + '_' + index, val });
    added++;
  });
  return added;
}

function mergeInteractFromData(data) {
  const seen = new Set(interactLibrary.map(x => String((x && x.name) || '')));
  const stamp = Date.now();
  let added = 0;
  (Array.isArray(data && data.interactLibrary) ? data.interactLibrary : []).forEach((item, index) => {
    const name = String((item && item.name) || '').trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    interactLibrary.push(Object.assign({}, item, {
      id: 'i_imp_' + stamp + '_' + index,
      name,
      replies: Array.isArray(item.replies) ? item.replies.slice() : []
    }));
    added++;
  });
  return added;
}

function processImportedData(data) {
  let parsedItems = [];
  if (data.tags) parsedItems.push('标签');
  if (data.contents) parsedItems.push('字卡');
  if (data.locLibrary) parsedItems.push('位置');
  if (data.pokeLibrary) parsedItems.push('拍一拍');
  if (data.signatureLibrary) parsedItems.push('个性签名');
  if (data.lifeLibrary) parsedItems.push('生活片段');
  if (data.interactLibrary) parsedItems.push('互动回复');
  if (data.chatSettings) parsedItems.push('设置');
  if (data.chatHistory) parsedItems.push('聊天记录');
  if (data.favorites) parsedItems.push('收藏');
  if (data.letters) parsedItems.push('信件');
  if (data.specialLetters) parsedItems.push('特殊信队列');
  if (data.calendar) parsedItems.push('日历');
  if (data.calendarState) parsedItems.push('日历状态');
  if (data.memoryBook) parsedItems.push('回忆录');
  if (data.wallet) parsedItems.push('钱包账单');
  if (data.customDecor) parsedItems.push('装饰素材');
  if (data.moodDaily) parsedItems.push('情绪池');
  if (data.theme) parsedItems.push('主题');
  if (data.lyrics && Object.keys(data.lyrics).length) parsedItems.push('歌词');
  
  if (parsedItems.length === 0) return showToast('❌ 解析失败：这不是有效的数据格式');

  showToast(`正在导入：${parsedItems.join('、')}...`);

  if (currentImportType === 'all') {
    if (data.tags) tags = data.tags; if (data.contents) contents = data.contents; if (data.myEmojis) myEmojis = data.myEmojis;
    if (data.chatSettings) chatSettings = Object.assign(chatSettings, data.chatSettings);
    if (data.chatHistory) chatHistory = normalizeChatHistoryList(data.chatHistory); if (data.locLibrary) locLibrary = data.locLibrary;
    if (data.pokeLibrary) pokeLibrary = data.pokeLibrary; if (data.signatureLibrary) signatureLibrary = data.signatureLibrary;
    if (data.interactLibrary) interactLibrary = data.interactLibrary;
    if (data.lifeLibrary && typeof lifeLibNormalize === 'function') { lifeLibrary = lifeLibNormalize(data.lifeLibrary); lifeLibSave(); }
    if (data.lifePacks && typeof LIFE_BUILTIN_PACKS !== 'undefined') {
      lifePacks = LIFE_BUILTIN_PACKS.map(b => {
        const hit = data.lifePacks.find(x => x && x.id === b.id);
        return hit ? Object.assign({}, b, { name: hit.name || b.name, enabled: !!hit.enabled }) : Object.assign({}, b);
      });
      lifePackSave();
    }
    if (data.favorites && typeof importFavorites === 'function') importFavorites(data.favorites);
    if (data.letters && typeof importLetters === 'function') importLetters(data.letters);
    if (data.specialLetters && typeof importSpecialLetterQueue === 'function') importSpecialLetterQueue(data.specialLetters);
    if (data.calendar && typeof importCalendar === 'function') importCalendar(data.calendar);
    if (data.calendarState && typeof importCalendarLocalState === 'function') importCalendarLocalState(data.calendarState);
    if (data.memoryBook && typeof importMemoryBook === 'function') importMemoryBook(data.memoryBook);
    if (data.wallet && typeof walletImportData === 'function') walletImportData(data.wallet);
    if (data.customDecor && typeof importCustomDecorAssets === 'function') importCustomDecorAssets(data.customDecor);
    if (data.moodDaily && typeof importMoodDaily === 'function') importMoodDaily(data.moodDaily);
    if (data.theme) applyImportedTheme(data.theme);
    if (data.lyrics) {
      Object.keys(data.lyrics).forEach(t => {
        try { localStorage.setItem('echo_lyric_' + t, data.lyrics[t]); } catch (e) {}
      });
    }
  } else if (currentImportType === 'custom_all') {
    if (data.tags) tags = data.tags;
    if (data.contents) contents = data.contents;
    if (data.locLibrary) locLibrary = data.locLibrary;
    if (data.pokeLibrary) pokeLibrary = data.pokeLibrary;
    if (data.signatureLibrary) signatureLibrary = data.signatureLibrary;
    if (data.interactLibrary) interactLibrary = data.interactLibrary;
    if (data.lifeLibrary && typeof lifeLibNormalize === 'function') { lifeLibrary = lifeLibNormalize(data.lifeLibrary); lifeLibSave(); }
    if (data.lifePacks && typeof LIFE_BUILTIN_PACKS !== 'undefined') {
      lifePacks = LIFE_BUILTIN_PACKS.map(b => {
        const hit = data.lifePacks.find(x => x && x.id === b.id);
        return hit ? Object.assign({}, b, { name: hit.name || b.name, enabled: !!hit.enabled }) : Object.assign({}, b);
      });
      lifePackSave();
    }
  } else if (currentImportType === 'cards') {
    if (data.tags) tags = data.tags;
    if (data.contents) contents = data.contents;
  } else if (currentImportType === 'status') {
    if (data.locLibrary) locLibrary = data.locLibrary;
    if (data.pokeLibrary) pokeLibrary = data.pokeLibrary;
    if (data.signatureLibrary) signatureLibrary = data.signatureLibrary;
    if (data.interactLibrary) interactLibrary = data.interactLibrary;
    if (data.lifeLibrary && typeof lifeLibNormalize === 'function') { lifeLibrary = lifeLibNormalize(data.lifeLibrary); lifeLibSave(); }
    if (data.lifePacks && typeof LIFE_BUILTIN_PACKS !== 'undefined') {
      lifePacks = LIFE_BUILTIN_PACKS.map(b => {
        const hit = data.lifePacks.find(x => x && x.id === b.id);
        return hit ? Object.assign({}, b, { name: hit.name || b.name, enabled: !!hit.enabled }) : Object.assign({}, b);
      });
      lifePackSave();
    }
  } else if (currentImportType === 'life') {
    const list = data.lifeLibrary || (Array.isArray(data) ? data : null);
    if (list && typeof lifeLibNormalize === 'function') { lifeLibrary = lifeLibNormalize(list); lifeLibSave(); }
    if (data.lifePacks && typeof LIFE_BUILTIN_PACKS !== 'undefined') {
      lifePacks = LIFE_BUILTIN_PACKS.map(b => {
        const hit = data.lifePacks.find(x => x && x.id === b.id);
        return hit ? Object.assign({}, b, { name: hit.name || b.name, enabled: !!hit.enabled }) : Object.assign({}, b);
      });
      lifePackSave();
    }
  } else if (currentImportType === 'main_cards') {
    mergeTextCardsFromData(data);
  } else if (currentImportType === 'emoji_cards') {
    mergeCardTypeFromData(data, 'emoji');
  } else if (currentImportType === 'image_cards') {
    mergeCardTypeFromData(data, 'image');
  } else if (currentImportType === 'pat') {
    mergeSimpleLibrary(pokeLibrary, data.pokeLibrary);
  } else if (currentImportType === 'signature') {
    mergeSimpleLibrary(signatureLibrary, data.signatureLibrary);
  } else if (currentImportType === 'location') {
    mergeSimpleLibrary(locLibrary, data.locLibrary);
  } else if (currentImportType === 'chat') {
    if (data.chatHistory) chatHistory = normalizeChatHistoryList(data.chatHistory);
  } else if (currentImportType === 'settings') {
    if (data.chatSettings) chatSettings = Object.assign(chatSettings, data.chatSettings);
    if (data.theme) applyImportedTheme(data.theme);
  } else if (currentImportType === 'favorites') {
    if (data.favorites && typeof importFavorites === 'function') importFavorites(data.favorites);
  } else if (currentImportType === 'letters') {
    if (data.letters && typeof importLetters === 'function') importLetters(data.letters);
    if (data.specialLetters && typeof importSpecialLetterQueue === 'function') importSpecialLetterQueue(data.specialLetters);
  } else if (currentImportType === 'calendar') {
    if (data.calendar && typeof importCalendar === 'function') importCalendar(data.calendar);
    if (data.calendarState && typeof importCalendarLocalState === 'function') importCalendarLocalState(data.calendarState);
    if (data.moodDaily && typeof importMoodDaily === 'function') importMoodDaily(data.moodDaily);
  } else if (currentImportType === 'memory') {
    if (data.memoryBook && typeof importMemoryBook === 'function') importMemoryBook(data.memoryBook);
  } else if (currentImportType === 'wallet') {
    if (data.wallet && typeof walletImportData === 'function') walletImportData(data.wallet);
  }

  // 只有真正导入了聊天记录时才替换 IndexedDB 里的历史；
  // 单独导入设置/字卡不能把现有聊天记录误清空。
  const historyImported = (currentImportType === 'all' || currentImportType === 'chat') && data.chatHistory;
  if (historyImported && typeof replaceHistoryStore === 'function') {
    replaceHistoryStore(chatHistory);
    // 防止稍后到达的自动保存又和旧 IndexedDB 记录合并。
    window.__skipHistoryMerge = true;
  }
  saveAllData();

  setTimeout(() => {
    const modal = document.getElementById('importDataModal');
    if (modal) modal.classList.remove('show');
    showToast('✅ 导入成功！正在刷新...');
    setTimeout(() => {
      refreshAfterImport();
      if (chatEl && typeof chatHistory !== 'undefined') {
        if (typeof renderChatHistoryWindow === 'function') renderChatHistoryWindow(CHAT_RENDER_INITIAL);
        else {
          chatEl.innerHTML = '<div class="sys">你已添加对方为好友，现在可以开始聊天了</div>';
          chatHistory.forEach(msg => addMessageDOM(msg.content, msg.role === 'me', msg.role === 'system' ? 'sys' : msg.type, msg.time));
        }
      }
      switchPage('pageManager');
    }, 500);
  }, 500);
}

// 1. 文本模式：粘贴完毕后点击“确认导入”
document.getElementById('parseImportBtn').onclick = () => {
  const rawText = document.getElementById('importDataText').value.trim();
  if (!rawText) return showToast('请先粘贴数据');
  try {
    const data = JSON.parse(rawText);
    processImportedData(data);
    document.getElementById('importDataText').value = '';
  } catch (err) {
    showToast('❌ 导入失败：格式错误，请确保复制了全部内容');
  }
};

// 2. 文件模式：选择 JSON 文件直接导入
if (importFile) {
  importFile.onchange = (e) => {
    const file = e.target.files[0]; 
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        processImportedData(data);
      } catch (err) {
        showToast('❌ 导入失败：文件格式不正确');
      }
    };
    reader.readAsText(file); e.target.value = ''; 
  };
}

// ================= 全局事件委托（统一绑定按钮） =================
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const type = btn.dataset.type;
  
  if (action === 'export') performExport(type);
  else if (action === 'import') triggerImport(type);
});