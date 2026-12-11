// ===== 回忆录：直接在书页上编辑的手账 =====
const MEMORY_LAYOUTS = {
  text: { label: '纯文字' },
  split: { label: '左右' },
  stack: { label: '上下' },
  three: { label: '上中下' },
  topSplit: { label: '上分下整' },
  bottomSplit: { label: '上下一二' },
  grid: { label: '田字' },
  grid23: { label: '两列三行' },
  grid33: { label: '三列三行' },
  grid34: { label: '旧版三列四行' }
};

const MEMORY_FONT_STACKS = {
  default: "'Noto Serif SC', 'Songti SC', 'Noto Serif CJK SC', 'SimSun', serif",
  wenkai: "'LXGW WenKai', 'Kaiti SC', 'STKaiti', 'KaiTi', serif",
  xiaolai: "'Xiaolai', 'Kaiti SC', 'STKaiti', 'KaiTi', serif",
  yozai: "'Yozai', 'Kaiti SC', 'STKaiti', 'KaiTi', serif",
  mashanzheng: "'Ma Shan Zheng', 'STXingkai', 'Xingkai SC', 'Kaiti SC', serif",
  // 旧页面兼容，不再出现在字体下拉里。
  kaiti: "'Kaiti SC', 'STKaiti', 'KaiTi', 'Noto Serif SC', serif",
  xingkai: "'Ma Shan Zheng', 'STXingkai', 'Xingkai SC', '华文行楷', 'Kaiti SC', serif",
  lishu: "'LiSu', 'STLiti', '隶书', 'Kaiti SC', serif",
  song: "'Songti SC', 'SimSun', 'Noto Serif SC', serif",
  round: "'YouYuan', 'Microsoft YaHei', 'PingFang SC', sans-serif"
};
const MEMORY_FONT_ORDER = ['default', 'wenkai', 'xiaolai', 'yozai', 'mashanzheng'];
const MEMORY_FONT_LABELS = {
  default: '默认（思源宋体）',
  wenkai: '霞鹜文楷',
  xiaolai: '小赖手写',
  yozai: '悠哉手写',
  mashanzheng: '马善政毛笔'
};
const MEMORY_PAPER_STYLES = {
  plain: '无纹理',
  dots: '圆点',
  lines: '横线',
  grid: '方格',
  columns: '竖线',
  diamond: '菱形格子',
  texture: '斜线'
};

let memoryInlineEditingId = null;
let memoryInlineNewId = null;
let memoryInlineDoc = null;
let memoryInlineMenu = null;
let memoryInlineSelected = null;
let memoryInlineStickerSelected = null;
let memoryInlinePhotoTarget = null;
let memoryInlineActiveText = null;
let memoryLayoutMode = 'new';
let memoryInlineToolsCollapsed = false;
let memoryInlineExtraOpen = false;
let memoryInlinePaperOpen = false;
let memoryInlineWeatherOpen = false;
let memoryLayerPanelOpen = false;
let memoryToolsAnimating = false;
let memoryUndoStack = [];
let memoryUndoRedo = [];
let memoryUndoSuppress = false;
let memoryUndoSoonTimer = null;
let memoryInlineSavedRange = null;
let memoryInlineColors = {
  ink: '#574840',
  highlight: '#f4e3a8',
  wavy: '#c08c95',
  line: '#b09a88'
};

function memoryPageDateLabel(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[2])}月${Number(m[3])}日` : '';
}

function memoryPageDateDisplay(key, page) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return key || '';
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay();
  const week = ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.'][day] || '';
  return `${Number(m[2])}.${Number(m[3])} ${week}`;
}

function memoryPageFontStyle(page) {
  const title = MEMORY_FONT_STACKS[page && page.titleFont] || MEMORY_FONT_STACKS.default;
  const body = MEMORY_FONT_STACKS[page && page.bodyFont] || MEMORY_FONT_STACKS.default;
  return `--mem-title-font:${title};--mem-body-font:${body};`;
}

function memoryClone(value) {
  return JSON.parse(JSON.stringify(value || {}));
}

function memoryEmptyCell() {
  return { type: 'empty' };
}

function memoryRowsFromLayout(layout) {
  const emptyRow = count => ({ cells: Array.from({ length: count }, memoryEmptyCell) });
  if (layout === 'split') return [emptyRow(2)];
  if (layout === 'stack') return [emptyRow(1), emptyRow(1)];
  if (layout === 'three') return [emptyRow(1), emptyRow(1), emptyRow(1)];
  if (layout === 'topSplit') return [emptyRow(2), emptyRow(1)];
  if (layout === 'bottomSplit') return [emptyRow(1), emptyRow(2)];
  if (layout === 'grid') return [emptyRow(2), emptyRow(2)];
  if (layout === 'grid23') return [emptyRow(2), emptyRow(2), emptyRow(2)];
  if (layout === 'grid33') return [emptyRow(3), emptyRow(3), emptyRow(3)];
  if (layout === 'grid34') return [emptyRow(3), emptyRow(3), emptyRow(3), emptyRow(3)];
  return [emptyRow(1)];
}

function memoryNormalizePhoto(photo, index, count) {
  const p = photo || {};
  const defaultWidth = count > 1 ? 50 : 100;
  return {
    src: p.src || '',
    origSrc: p.origSrc || p.src || '',
    x: Number.isFinite(Number(p.x)) ? Number(p.x) : (count > 1 ? index * 50 : 0),
    y: Number.isFinite(Number(p.y)) ? Number(p.y) : 0,
    w: Number.isFinite(Number(p.w)) ? Number(p.w) : defaultWidth,
    h: Number.isFinite(Number(p.h)) ? Number(p.h) : 100,
    zoom: 1,
    radius: Number.isFinite(Number(p.radius)) ? Number(p.radius) : 4,
    rotate: Number.isFinite(Number(p.rotate)) ? Number(p.rotate) : 0,
    frame: ['white', 'shadow', 'whiteShadow'].includes(p.frame) ? p.frame : 'none',
    shadow: !!p.shadow,
    z: Number.isFinite(Number(p.z)) ? Number(p.z) : 2 + index,
    opacity: Number.isFinite(Number(p.opacity)) ? Number(p.opacity) : 100,
    blend: ['normal', 'multiply', 'screen'].includes(p.blend) ? p.blend : 'normal',
    shadowBlur: Math.max(0, Number(p.shadowBlur) || 0),
    outline: Math.max(0, Number(p.outline) || 0),
    outlineColor: p.outlineColor || '#ffffff',
    glow: !!p.glow,
    glowColor: p.glowColor || '#ffffff',
    locked: !!p.locked
  };
}

function memoryNormalizeCell(cell) {
  if (!cell) return memoryEmptyCell();
  if (cell.type === 'text') return { type: 'text', html: String(cell.html || ''), hidden: !!cell.hidden, locked: !!cell.locked };
  if (cell.type === 'photo') {
    const photos = Array.isArray(cell.photos) ? cell.photos : [];
    return { type: 'photo', hidden: !!cell.hidden, photos: photos.slice(0, 3).map((p, i, arr) => memoryNormalizePhoto(p, i, arr.length)) };
  }
  return memoryEmptyCell();
}

function memoryNormalizePage(page) {
  const source = page || {};
  let rows = [];
  if (Array.isArray(source.rows) && source.rows.length) {
    rows = source.rows.map(row => ({
      h: Number(row.h) || 0,
      hpx: Math.max(0, Number(row.hpx) || 0),
      cols: Math.max(1, Number(row.cols) || 0),
      cells: (row.cells || []).map(memoryNormalizeCell)
    }));
  } else if (Array.isArray(source.regions) && source.regions.length) {
    const cells = source.regions.map(memoryNormalizeCell);
    if (source.layout === 'split' && cells.length >= 2) {
      rows = [{ cells: [cells[0], cells[1]] }];
    } else if (source.layout === 'topSplit' && cells.length >= 3) {
      rows = [{ cells: [cells[0], cells[1]] }, { cells: [cells[2]] }];
    } else if (source.layout === 'grid' && cells.length >= 4) {
      rows = [{ cells: [cells[0], cells[1]] }, { cells: [cells[2], cells[3]] }];
    } else {
      rows = cells.map(cell => ({ cells: [cell] }));
    }
  } else {
    rows = memoryRowsFromLayout(source.layout || 'text');
  }
  rows = rows.filter(row => row.cells && row.cells.length);
  if (!rows.length && source.layout !== 'custom') rows = memoryRowsFromLayout('text');
  const legacyFontKeys = ['kaiti', 'xingkai', 'lishu', 'song', 'round'];
  const fontVersion = Number(source.fontVersion) || 0;
  const normalizeFont = value => {
    let key = MEMORY_FONT_STACKS[value] ? value : 'default';
    // 旧页面没有 fontVersion：以前默认的楷体 / 行楷等统一收回到网站默认字体。
    if (!fontVersion && legacyFontKeys.includes(key)) key = 'default';
    return key;
  };
  return {
    layout: MEMORY_LAYOUTS[source.layout] ? source.layout : 'custom',
    paper: source.paper || 'cream',
    paperStyle: MEMORY_PAPER_STYLES[source.paperStyle] ? source.paperStyle : 'plain',
    titleFont: normalizeFont(source.titleFont),
    bodyFont: normalizeFont(source.bodyFont),
    fontVersion: 2,
    weather: String(source.weather || ''),
    rows,
    stickers: (Array.isArray(source.stickers) ? source.stickers : []).map((sticker, index) => {
      if (!sticker || typeof sticker !== 'object') return sticker;
      return Object.assign({}, sticker, {
        z: Number.isFinite(Number(sticker.z)) ? Number(sticker.z) : (sticker.emoji ? 5 : 10) + index,
        hidden: !!sticker.hidden,
        opacity: Number.isFinite(Number(sticker.opacity)) ? Number(sticker.opacity) : 100,
        blend: ['normal', 'multiply', 'screen'].includes(sticker.blend) ? sticker.blend : 'normal',
        outline: Math.max(0, Number(sticker.outline) || 0),
        outlineColor: sticker.outlineColor || '#ffffff',
        shadow: Math.max(0, Number(sticker.shadow) || 0),
        glow: !!sticker.glow,
        glowColor: sticker.glowColor || '#ffffff',
        locked: !!sticker.locked
      });
    })
  };
}

function openMemoryLayoutPicker(mode) {
  memoryLayoutMode = mode === 'change' ? 'change' : 'new';
  const modal = document.getElementById('memoryLayoutModal');
  if (modal) modal.classList.add('show');
}

function closeMemoryLayoutPicker() {
  const modal = document.getElementById('memoryLayoutModal');
  if (modal) modal.classList.remove('show');
}

function memoryInlineId() {
  return 'mem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

function memoryCreatePage(layout) {
  closeMemoryLayoutPicker();
  if (memoryInlineEditingId && memoryInlineDoc && memoryLayoutMode === 'change') {
    memoryInlineApplyLayout(layout);
    return;
  }
  if (memoryInlineEditingId && memoryInlineDoc) memoryInlineSave();
  const doc = {
    layout: MEMORY_LAYOUTS[layout] ? layout : 'text',
    paper: 'cream',
    paperStyle: 'plain',
    titleFont: 'default',
    bodyFont: 'default',
    fontVersion: 2,
    weather: '',
    rows: memoryRowsFromLayout(layout),
    stickers: []
  };
  const id = memoryInlineId();
  memoryInlineEditingId = id;
  memoryInlineNewId = id;
  memoryInlineDoc = doc;
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineActiveText = null;
  memoryInlineToolsCollapsed = false;
  memoryInlineExtraOpen = false;
  memoryUndoReset();
  if (typeof memoryBookAdd === 'function') {
    memoryBookAdd({
      id,
      kind: 'page',
      refId: '',
      title: '手账页',
      date: calendarTodayKey(),
      emoji: '✎',
      page: memoryClone(doc)
    });
    if (typeof memoryBookShowLast === 'function') memoryBookShowLast();
    else if (typeof memoryBookRender === 'function') memoryBookRender();
  }
}

function memoryCreateNewPage() {
  // 新页只创建，不强制进入编辑，也不弹版式选择。
  if (memoryInlineEditingId && memoryInlineDoc) memoryInlineSave();
  const doc = {
    layout: 'custom',
    paper: 'cream',
    paperStyle: 'plain',
    titleFont: 'default',
    bodyFont: 'default',
    fontVersion: 2,
    weather: '',
    rows: [],
    stickers: []
  };
  const id = memoryInlineId();
  if (typeof memoryBookAdd === 'function') {
    memoryBookAdd({
      id,
      kind: 'page',
      refId: '',
      title: '手账页',
      date: calendarTodayKey(),
      emoji: '✎',
      page: memoryClone(doc)
    });
    if (typeof memoryBookShowLast === 'function') memoryBookShowLast();
    else if (typeof memoryBookRender === 'function') memoryBookRender();
  }
}

// 编辑时在页面下方追加一个占页宽三分之一的格子。
function memoryInlineAddRow() {
  if (!memoryInlineDoc) return;
  memoryInlineDoc.rows = Array.isArray(memoryInlineDoc.rows) ? memoryInlineDoc.rows : [];
  const rowsEl = document.querySelector('#memoryPageEntries .memory-sheet-rows');
  const pageEl = document.querySelector('#memoryPageEntries .memory-sheet-page');
  const baseH = (pageEl && pageEl.clientHeight) || (rowsEl && rowsEl.clientHeight) || 430;
  memoryInlineDoc.rows.push({ hpx: Math.max(120, Math.round(baseH / 3)), cells: [memoryEmptyCell()] });
  memoryInlineDoc.layout = 'custom';
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineActiveText = null;
  memoryInlineRender();
  setTimeout(() => {
    const rows = document.querySelector('#memoryPageEntries .memory-sheet-rows');
    if (rows) rows.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, 60);
}

function memoryInlineApplyLayout(layout) {
  if (!memoryInlineDoc) return;
  const oldCells = [];
  memoryInlineDoc.rows.forEach(row => {
    (row.cells || []).forEach(cell => {
      if (cell && cell.type !== 'empty') oldCells.push(cell);
    });
  });
  const rows = memoryRowsFromLayout(layout);
  let cursor = 0;
  rows.forEach(row => {
    row.cells.forEach((cell, i) => {
      if (cursor < oldCells.length) row.cells[i] = oldCells[cursor++];
    });
  });
  while (cursor < oldCells.length) rows.push({ cells: [oldCells[cursor++]] });
  memoryInlineDoc.rows = rows;
  memoryInlineDoc.layout = layout;
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineActiveText = null;
  memoryInlineRender();
}

function memoryInlineStart(entryId, pageOverride) {
  const entry = memoryBookEntries().find(x => x.id === entryId);
  if (!entry || !entry.page) return;
  memoryInlineEditingId = entry.id;
  memoryInlineNewId = null;
  memoryInlineDoc = memoryNormalizePage(pageOverride || entry.page);
  // 空白新页不要默认铺一整页版式，等用户自己点「新增格子」。
  if (['custom', 'text'].includes(memoryInlineDoc.layout) &&
      typeof memoryPageHasContent === 'function' && !memoryPageHasContent(memoryInlineDoc)) {
    const blankRows = (memoryInlineDoc.rows || []).every(row =>
      (row.cells || []).every(cell => !cell || cell.type === 'empty'));
    if (blankRows) memoryInlineDoc.rows = [];
  }
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineStickerSelected = null;
  memoryInlineActiveText = null;
  memoryInlineSavedRange = null;
  memoryInlineToolsCollapsed = false;
  memoryInlineExtraOpen = false;
  memoryInlinePaperOpen = false;
  memoryInlineWeatherOpen = false;
  memoryLayerPanelOpen = false;
  memoryUndoReset();
  if (typeof memoryBookRender === 'function') memoryBookRender();
}

function openMemoryEditor(entryId, readOnly) {
  if (readOnly) return;
  memoryInlineStart(entryId);
}

function memoryInlineReset() {
  memoryInlineEditingId = null;
  memoryInlineNewId = null;
  memoryInlineDoc = null;
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineStickerSelected = null;
  memoryInlinePhotoTarget = null;
  memoryInlineActiveText = null;
  memoryInlineSavedRange = null;
  memoryInlineToolsCollapsed = false;
  memoryInlineExtraOpen = false;
  memoryInlinePaperOpen = false;
  memoryInlineWeatherOpen = false;
  memoryLayerPanelOpen = false;
  memoryUndoStack = [];
  memoryUndoRedo = [];
  memoryUndoSyncButtons();
}

function memoryInlineCancel() {
  const id = memoryInlineEditingId;
  const wasNew = !!id && memoryInlineNewId === id;
  memoryDraftClear();
  memoryInlineReset();
  if (wasNew && typeof memoryBookSave === 'function') {
    memoryBookSave(memoryBookEntries().filter(x => x.id !== id));
  } else if (typeof memoryBookRender === 'function') {
    memoryBookRender();
  }
}

function memoryInlineSave() {
  if (!memoryInlineDoc || !memoryInlineEditingId) return;
  const id = memoryInlineEditingId;
  const page = memoryNormalizePage(memoryInlineDoc);
  memoryDraftClear();
  memoryInlineReset();
  if (typeof memoryBookSave === 'function') {
    memoryBookSave(memoryBookEntries().map(x => x.id === id
      ? Object.assign({}, x, { page: memoryClone(page), title: '手账页' })
      : x));
  } else if (typeof memoryBookRender === 'function') {
    memoryBookRender();
  }
}

let memoryIntroTimers = [];

function memoryIntroClear() {
  memoryIntroTimers.forEach(id => clearInterval(id));
  memoryIntroTimers = [];
}

function memoryTypeText(el, speed) {
  if (!el) return;
  const full = el.dataset.memFullText || el.textContent || '';
  if (!full) return;
  el.dataset.memFullText = full;
  const chars = Array.from(full);
  el.textContent = '';
  el.classList.add('memory-typing');
  let i = 0;
  const timer = setInterval(() => {
    el.textContent += chars[i++] || '';
    if (i >= chars.length) {
      clearInterval(timer);
      el.classList.remove('memory-typing');
    }
  }, speed || 42);
  memoryIntroTimers.push(timer);
}

function memoryPrepareIntro() {
  const diary = document.getElementById('memoryDiary');
  if (!diary) return;
  memoryIntroClear();
  const headers = [
    diary.querySelector('.memory-notes-title'),
    document.getElementById('memoryPageYear'),
    diary.querySelector('.memory-sheet-date-text')
  ];
  headers.forEach(el => {
    if (!el) return;
    const full = el.dataset.memFullText || el.textContent || '';
    if (!full) return;
    el.dataset.memFullText = full;
    el.textContent = '';
  });
  const wipes = [
    diary.querySelector('.memory-notes-month'),
    document.getElementById('memoryPageNo'),
    diary.querySelector('.memory-sheet-actions')
  ];
  wipes.forEach(el => {
    if (!el) return;
    el.classList.remove('memory-wipe');
    el.style.opacity = '0';
  });
  const weather = diary.querySelector('.memory-weather-wrap');
  if (weather) {
    weather.classList.remove('memory-weather-intro-show');
    weather.classList.add('memory-weather-intro');
    weather.style.opacity = '0';
  }
  const cells = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-sheet-cell'));
  cells.forEach((cell, index) => {
    cell.classList.remove('memory-intro-show');
    cell.classList.add('memory-intro-cell');
    cell.style.setProperty('--intro-delay', (520 + index * 90) + 'ms');
  });
  const notes = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-notes-entry'));
  notes.forEach((note, index) => {
    note.classList.remove('memory-intro-show');
    note.classList.add('memory-intro-note');
    note.style.setProperty('--intro-delay', (520 + index * 90) + 'ms');
  });
  const stickers = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-custom-sticker, #memoryPageEntries .mj-sticker'))
    .sort((a, b) => {
      const layerA = Number(a.dataset.stickerLayer) || 0;
      const layerB = Number(b.dataset.stickerLayer) || 0;
      if (layerA !== layerB) return layerA - layerB;
      const yA = Number(a.dataset.stickerY) || 0;
      const yB = Number(b.dataset.stickerY) || 0;
      if (yA !== yB) return yA - yB;
      return (Number(a.dataset.stickerX) || 0) - (Number(b.dataset.stickerX) || 0);
    });
  const stickerBase = 520 + cells.length * 90;
  stickers.forEach((sticker, index) => {
    sticker.classList.remove('memory-intro-show');
    sticker.classList.add('memory-intro-sticker');
    sticker.style.setProperty('--intro-delay', (stickerBase + index * 90) + 'ms');
  });
}

function memoryPlayIntro() {
  const diary = document.getElementById('memoryDiary');
  if (!diary) return;
  memoryIntroClear();
  memoryTypeText(diary.querySelector('.memory-notes-title'), 62);
  memoryTypeText(document.getElementById('memoryPageYear'), 38);
  memoryTypeText(diary.querySelector('.memory-sheet-date-text'), 48);
  const month = diary.querySelector('.memory-notes-month');
  const no = document.getElementById('memoryPageNo');
  const actions = diary.querySelector('.memory-sheet-actions');
  [month, no, actions].forEach(el => {
    if (!el) return;
    el.style.removeProperty('opacity');
    el.classList.remove('memory-wipe');
    void el.offsetWidth;
    el.classList.add('memory-wipe');
  });
  const cells = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-sheet-cell'));
  cells.forEach((cell, index) => {
    if (!cell.classList.contains('memory-intro-cell')) {
      cell.classList.add('memory-intro-cell');
      cell.style.setProperty('--intro-delay', (520 + index * 90) + 'ms');
    }
    cell.classList.add('memory-intro-show');
  });
  const weather = diary.querySelector('.memory-weather-intro');
  if (weather) {
    weather.style.opacity = '';
    weather.classList.add('memory-weather-intro-show');
  }
  const notes = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-intro-note'));
  notes.forEach(note => note.classList.add('memory-intro-show'));
  const stickers = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-intro-sticker'));
  stickers.forEach(sticker => sticker.classList.add('memory-intro-show'));
  setTimeout(() => {
    [month, no, actions].forEach(el => { if (el) el.classList.remove('memory-wipe'); });
  }, 900);
}

function memoryBookApplyPaperStyle(sheet) {
  const diary = document.getElementById('memoryDiary');
  if (!diary) return;
  Array.from(diary.classList).forEach(name => {
    if (/^(notebook-paper-|paper-style-)/.test(name)) diary.classList.remove(name);
  });
  let paper = 'cream';
  let style = 'plain';
  if (sheet && sheet.type === 'page' && sheet.entry) {
    const page = (memoryInlineDoc && memoryInlineEditingId === sheet.entry.id)
      ? memoryInlineDoc
      : memoryNormalizePage(sheet.entry.page || {});
    paper = page.paper || 'cream';
    style = page.paperStyle || 'plain';
  }
  diary.classList.add('notebook-paper-' + paper, 'paper-style-' + style);
  diary.classList.toggle('paper-tone-dark', ['forest', 'olive', 'teal', 'wine', 'plum', 'coffee', 'night', 'black'].includes(paper));
  diary.classList.toggle('memory-inline-editing', !!(memoryInlineDoc && memoryInlineEditingId &&
    sheet && sheet.type === 'page' && sheet.entry && sheet.entry.id === memoryInlineEditingId));
}

function memoryInlineRender() {
  if (typeof memoryBookRender === 'function') memoryBookRender();
  if (!memoryUndoSuppress) memoryUndoCapture();
  memorySaveDraftSoon();
}

function memoryUndoSyncButtons() {
  document.querySelectorAll('[data-mem-undo]').forEach(btn => {
    btn.disabled = memoryUndoStack.length < 2;
  });
  document.querySelectorAll('[data-mem-redo]').forEach(btn => {
    btn.disabled = memoryUndoRedo.length === 0;
  });
}

function memoryUndoReset() {
  memoryUndoStack = memoryInlineDoc ? [JSON.stringify(memoryInlineDoc)] : [];
  memoryUndoRedo = [];
  memoryUndoSyncButtons();
}

function memoryUndoCapture() {
  if (!memoryInlineDoc || memoryInlineEditingId == null || memoryUndoSuppress) return;
  const snapshot = JSON.stringify(memoryInlineDoc);
  if (memoryUndoStack[memoryUndoStack.length - 1] === snapshot) return;
  memoryUndoStack.push(snapshot);
  let total = memoryUndoStack.reduce((sum, item) => sum + item.length, 0);
  while (memoryUndoStack.length > 15 || (total > 5 * 1024 * 1024 && memoryUndoStack.length > 2)) {
    total -= memoryUndoStack.shift().length;
  }
  memoryUndoRedo = [];
  memoryUndoSyncButtons();
}

function memoryUndoCaptureSoon() {
  if (memoryUndoSoonTimer) clearTimeout(memoryUndoSoonTimer);
  memoryUndoSoonTimer = setTimeout(() => {
    memoryUndoSoonTimer = null;
    memoryUndoCapture();
  }, 360);
}

function memoryUndoApply(snapshot) {
  if (!snapshot) return;
  memoryUndoSuppress = true;
  memoryInlineDoc = JSON.parse(snapshot);
  memoryInlineSelected = null;
  memoryInlineStickerSelected = null;
  memoryInlineMenu = null;
  memoryInlineWeatherOpen = false;
  memoryInlineActiveText = null;
  memoryInlineSavedRange = null;
  memoryInlineRender();
  memoryUndoSuppress = false;
  memoryUndoSyncButtons();
}

function memoryUndo() {
  memoryUndoCapture();
  if (memoryUndoStack.length < 2) return false;
  const current = memoryUndoStack.pop();
  memoryUndoRedo.push(current);
  if (memoryUndoRedo.length > 15) memoryUndoRedo.shift();
  memoryUndoApply(memoryUndoStack[memoryUndoStack.length - 1]);
  showToast('已撤销');
  return true;
}

function memoryRedo() {
  if (!memoryUndoRedo.length) return false;
  const snapshot = memoryUndoRedo.pop();
  memoryUndoStack.push(snapshot);
  memoryUndoApply(snapshot);
  showToast('已还原');
  return true;
}

// ===== 未保存编辑的本地草稿 =====
const MEMORY_DRAFT_KEY = 'echo_memory_edit_draft';
let memoryDraftTimer = null;
let memoryDraftLast = '';
let memoryIdbDraft = null;

if (typeof memoryStoreLoadDraft === 'function') {
  memoryStoreLoadDraft().then(rec => {
    if (rec && rec.entryId && rec.page) memoryIdbDraft = rec;
  }).catch(() => {});
}

function memoryDraftClear() {
  if (memoryDraftTimer) {
    clearTimeout(memoryDraftTimer);
    memoryDraftTimer = null;
  }
  memoryDraftLast = '';
  memoryIdbDraft = null;
  try { localStorage.removeItem(MEMORY_DRAFT_KEY); } catch (e) {}
  if (typeof memoryStoreClearDraft === 'function') memoryStoreClearDraft();
}

function memorySaveDraftNow() {
  if (!memoryInlineEditingId || !memoryInlineDoc) return;
  const pageJson = JSON.stringify(memoryInlineDoc);
  if (pageJson === memoryDraftLast) return;
  const payload = JSON.stringify({
    entryId: memoryInlineEditingId,
    page: memoryInlineDoc,
    savedAt: Date.now()
  });
  // IndexedDB 放完整草稿，localStorage 只作为同步兜底。
  if (typeof memoryStoreSaveDraft === 'function') {
    memoryStoreSaveDraft(memoryInlineEditingId, memoryInlineDoc).then(ok => {
      if (!ok) return;
      memoryIdbDraft = { entryId: memoryInlineEditingId, page: memoryInlineDoc, savedAt: Date.now() };
    });
  }
  try {
    localStorage.setItem(MEMORY_DRAFT_KEY, payload);
    memoryDraftLast = pageJson;
  } catch (e) {
    // 图片太多时 localStorage 会满；IDB 草稿仍会保留。
    memoryDraftLast = pageJson;
  }
}

function memorySaveDraftSoon() {
  if (!memoryInlineEditingId || !memoryInlineDoc) return;
  if (memoryDraftTimer) clearTimeout(memoryDraftTimer);
  memoryDraftTimer = setTimeout(() => {
    memoryDraftTimer = null;
    memorySaveDraftNow();
  }, 300);
}

function memoryLoadDraft() {
  const picks = [];
  try {
    const raw = localStorage.getItem(MEMORY_DRAFT_KEY);
    if (raw) {
      const rec = JSON.parse(raw);
      if (rec && rec.entryId && rec.page && typeof rec.page === 'object') picks.push(rec);
    }
  } catch (e) {}
  if (memoryIdbDraft && memoryIdbDraft.entryId && memoryIdbDraft.page) picks.push(memoryIdbDraft);
  if (!picks.length) return null;
  picks.sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0));
  return picks[0];
}

function memoryInlineCommit() {
  if (memoryInlineDoc && memoryInlineEditingId) memoryInlineSave();
}

function memoryToggleTools() {
  if (!memoryInlineEditingId || memoryToolsAnimating) return;
  if (!memoryInlineToolsCollapsed) {
    const toolbar = document.getElementById('memoryInlineToolbar');
    if (toolbar) {
      memoryToolsAnimating = true;
      toolbar.classList.add('is-closing');
      setTimeout(() => {
        memoryInlineToolsCollapsed = true;
        memoryToolsAnimating = false;
        memoryInlineRender();
      }, 180);
      return;
    }
  }
  memoryInlineToolsCollapsed = false;
  memoryInlineRender();
}

function memoryPageViewerHtml(item) {
  const editing = !!memoryInlineDoc && memoryInlineEditingId === item.id;
  const page = editing ? memoryInlineDoc : memoryNormalizePage(item.page || {});
  const rows = page.rows || [];
  const actions = editing
    ? `<button type="button" class="memory-sheet-edit" data-mem-inline-save>完成</button>
       <button type="button" class="memory-sheet-edit" data-mem-inline-tools>工具</button>
       <button type="button" class="memory-sheet-edit" data-mem-inline-layout>版式</button>
       <button type="button" class="memory-sheet-edit" data-mem-inline-cancel>取消</button>`
    : `<button type="button" class="memory-sheet-edit" data-mem-page-edit="${calEscape(item.id)}">编辑</button>
       <button type="button" class="memory-sheet-edit" data-mem-del="${calEscape(item.id)}">移出</button>`;
  const rowsHtml = rows.map((row, ri) => {
    const cells = row.cells || [];
    const columns = Math.max(1, cells.length);
    const minH = Number(row.hpx) ? ` style="min-height:${Number(row.hpx)}px"` : '';
    return `<div class="memory-sheet-row"${minH}>
      <div class="memory-sheet-cells" style="grid-template-columns:repeat(${columns},minmax(0,1fr))">
        ${cells.map((cell, ci) => memorySheetCellHtml(cell, ri, ci, editing)).join('')}
      </div>
    </div>`;
  }).join('');
  const stickers = (page.stickers || []).map((s, i) => {
    if (!s) return '';
    const z = Number.isFinite(Number(s.z)) ? Number(s.z) : (s.emoji ? 5 : 10) + i;
    const fx = memoryStickerFilter(s);
    const common = `--sticker-z:${z};opacity:${(Number.isFinite(Number(s.opacity)) ? Number(s.opacity) : 100) / 100};mix-blend-mode:${s.blend || 'normal'};${s.hidden ? 'display:none;' : ''}`;
    if (s.src) {
      const selected = editing && memoryInlineStickerSelected === i;
      return `<div class="memory-custom-sticker${selected ? ' is-selected' : ''}" data-custom-sticker="${i}"
        data-sticker-layer="${i}" data-sticker-x="${s.x}" data-sticker-y="${s.y}"
        style="left:${s.x}%;top:${s.y}%;width:${s.w || 28}%;transform:translate(-50%,-50%) rotate(${s.rotate || 0}deg) scaleX(${s.flip ? -1 : 1});${common}">
        <img src="${s.src}" alt="" style="filter:${fx}">
        ${selected && !s.locked ? memoryStickerHandlesHtml(i, s) : ''}
      </div>`;
    }
    if (s.html != null) {
      const selected = editing && memoryInlineStickerSelected === i;
      return `<div class="memory-custom-sticker memory-text-sticker${selected ? ' is-selected' : ''}" data-custom-sticker="${i}"
        data-sticker-layer="${i}" data-sticker-x="${s.x}" data-sticker-y="${s.y}"
        style="left:${s.x}%;top:${s.y}%;width:${s.w || 42}%;transform:translate(-50%,-50%) rotate(${s.rotate || 0}deg) scaleX(${s.flip ? -1 : 1});${common}">
        <div class="memory-sheet-text memory-text-sticker-text" data-cell-text="sticker-${i}" contenteditable="${editing ? 'true' : 'false'}" style="filter:${fx}">${s.html || ''}</div>
        ${selected && !s.locked ? memoryStickerHandlesHtml(i, s) : ''}
      </div>`;
    }
    return `<span class="mj-sticker" data-sticker-layer="${i}" data-sticker-x="${s.x}" data-sticker-y="${s.y}" style="left:${s.x}%;top:${s.y}%;${common}filter:${fx}">${s.emoji || ''}</span>`;
  }).join('');
  const toolbar = editing && !memoryInlineToolsCollapsed
    ? `<div class="memory-inline-toolbar" id="memoryInlineToolbar">${memoryInlineToolbarHtml(page)}</div>`
    : '';
  const weather = page.weather || '';
  const weatherOptions = [
    ['☀️', '晴'], ['⛅', '多云'], ['☁️', '阴'], ['🌧️', '雨'], ['❄️', '雪'], ['🌙', '夜']
  ];
  const weatherControl = (editing || weather)
    ? `<span class="memory-weather-wrap">
        <button type="button" class="memory-sheet-weather${editing ? ' is-editing' : ''}${weather ? ' has-weather' : ''}"
          data-page-weather-open ${editing ? '' : 'disabled'} aria-label="选择天气">${weather || '＋'}</button>
        ${editing && memoryInlineWeatherOpen ? `<span class="memory-weather-menu">
          ${weatherOptions.map(([value, label]) => `<button type="button" data-page-weather-set="${value}" title="${label}">${value}<small>${label}</small></button>`).join('')}
          <button type="button" class="weather-clear" data-page-weather-clear>清除</button>
        </span>` : ''}
      </span>`
    : '';
  const hasAutoRows = rows.some(row => Number(row.hpx) > 0);
  const rowStyle = (!hasAutoRows && page.layout !== 'custom' && rows.length)
    ? ` style="grid-template-rows:repeat(${rows.length},minmax(0,1fr))"`
    : '';
  return `<div class="memory-sheet-page layout-${page.layout || 'custom'} paper-${page.paper || 'cream'}${editing ? ' is-editing' : ''}"
    data-mem-page-id="${calEscape(item.id)}" style="${memoryPageFontStyle(page)}">
    <div class="memory-sheet-date">
      <span class="memory-sheet-date-main">
        <span class="memory-sheet-date-text">${memoryPageDateDisplay(item.date, page)}</span>
        ${weatherControl}
      </span>
      <span class="memory-sheet-actions">${actions}</span>
    </div>
    <div class="memory-sheet-rows"${rowStyle}>${rowsHtml}</div>
    ${toolbar}
    ${stickers}
  </div>`;
}

function memorySheetCellHtml(cell, row, col, editing) {
  const isMenu = editing && memoryInlineMenu && memoryInlineMenu.row === row && memoryInlineMenu.col === col;
  const common = `data-cell="${row}-${col}"${cell && cell.hidden ? ' style="visibility:hidden;"' : ''}`;
  let content = '';
  if (!cell || cell.type === 'empty') {
    content = editing
      ? `<button type="button" class="memory-cell-add" data-cell-add="${row}-${col}"><b>＋</b><span>加格子 / 文字 / 图片</span></button>`
      : '';
    return `<div class="memory-sheet-cell is-empty" ${common}>${content}${isMenu ? memoryCellMenuHtml(row, col) : ''}</div>`;
  }
  if (cell.type === 'text') {
    content = `<div class="memory-sheet-text mj-text" data-cell-text="${row}-${col}" contenteditable="${editing ? 'true' : 'false'}">${cell.html || ''}</div>`;
  } else if (cell.type === 'photo') {
    const photos = cell.photos || [];
    content = `<div class="memory-photo-collage">
      ${photos.map((photo, i) => memoryCollageItemHtml(photo, row, col, i, editing)).join('')}
      ${editing && photos.length < 3 ? `<button type="button" class="memory-photo-add" data-photo-add="${row}-${col}">＋ 照片</button>` : ''}
      ${!editing && !photos.length ? '<div class="memory-sheet-photo-empty"></div>' : ''}
    </div>`;
  }
  const tools = editing
    ? `<div class="memory-cell-tools">
        <button type="button" data-cell-menu="${row}-${col}">＋</button>
        <button type="button" data-cell-clear="${row}-${col}">清空</button>
      </div>`
    : '';
  return `<div class="memory-sheet-cell" ${common}>${content}${tools}${isMenu ? memoryCellMenuHtml(row, col) : ''}</div>`;
}

function memoryCollageItemHtml(photo, row, col, index, editing) {
  const selected = editing && memoryInlineSelected &&
    memoryInlineSelected.row === row && memoryInlineSelected.col === col && memoryInlineSelected.index === index;
  const frame = photo.frame && photo.frame !== 'none' ? ' frame-' + photo.frame : '';
  const shadow = photo.shadow ? ' frame-shadow' : '';
  const z = Number.isFinite(Number(photo.z)) ? Number(photo.z) : 2 + index;
  const effects = `--photo-z:${z};opacity:${(Number.isFinite(Number(photo.opacity)) ? Number(photo.opacity) : 100) / 100};mix-blend-mode:${photo.blend || 'normal'};filter:${memoryPhotoFilter(photo)};${photo.hidden ? 'display:none;' : ''}`;
  return `<div class="memory-collage-item${frame}${shadow}${selected ? ' is-selected' : ''}"
    data-photo-item="${row}-${col}-${index}"
    style="left:${photo.x}%;top:${photo.y}%;width:${photo.w}%;height:${photo.h}%;transform:rotate(${photo.rotate || 0}deg);border-radius:${photo.radius || 0}px;${effects}">
    <img src="${photo.src}" alt="">
    ${selected && !photo.locked ? `<button type="button" class="memory-collage-resize" data-photo-resize="${row}-${col}-${index}" aria-label="调整大小"></button>
      <button type="button" class="memory-collage-rotate" data-photo-rotate-handle="${row}-${col}-${index}" aria-label="旋转">↻</button>` : ''}
  </div>`;
}

function memoryCellMenuHtml(row, col) {
  const step = memoryInlineMenu && memoryInlineMenu.row === row && memoryInlineMenu.col === col
    ? memoryInlineMenu.step : '';
  if (step === 'split') {
    return `<div class="memory-cell-menu">
      <button type="button" data-cell-grow="${row}-${col}-col">横向加一格</button>
      <button type="button" data-cell-grow="${row}-${col}-row">纵向加一格</button>
      <button type="button" data-cell-menu-back="${row}-${col}">返回</button>
    </div>`;
  }
  return `<div class="memory-cell-menu">
    <button type="button" data-cell-kind="${row}-${col}-split">加格子</button>
    <button type="button" data-cell-kind="${row}-${col}-text">文字</button>
    <button type="button" data-cell-kind="${row}-${col}-photo">图片</button>
    <button type="button" class="memory-cell-delete" data-cell-delete="${row}-${col}">删除格子</button>
    <button type="button" data-cell-menu-cancel="${row}-${col}">取消</button>
  </div>`;
}

function memoryLayerItems(page) {
  const items = [];
  (page.stickers || []).forEach((sticker, index) => {
    if (!sticker || (!sticker.src && !sticker.emoji && sticker.html == null)) return;
    const label = sticker.html != null
      ? (String(sticker.html).replace(/<[^>]*>/g, '').trim().slice(0, 8) || '文字')
      : (sticker.emoji || '贴纸');
    items.push({ kind: 'sticker', index, z: Number(sticker.z) || 0, hidden: !!sticker.hidden, locked: !!sticker.locked, label });
  });
  (page.rows || []).forEach((row, rowIndex) => {
    (row.cells || []).forEach((cell, colIndex) => {
      if (!cell) return;
      if (cell.type === 'text' && String(cell.html || '').replace(/<[^>]*>/g, '').trim()) {
        items.push({ kind: 'text', row: rowIndex, col: colIndex, z: 0, hidden: !!cell.hidden, locked: !!cell.locked, label: '文字' });
      }
      if (cell.type !== 'photo' || !Array.isArray(cell.photos)) return;
      cell.photos.forEach((photo, index) => {
        if (!photo || !photo.src) return;
        items.push({ kind: 'photo', row: rowIndex, col: colIndex, index, z: Number(photo.z) || 0, hidden: !!photo.hidden, locked: !!photo.locked, label: '照片' });
      });
    });
  });
  return items.sort((a, b) => b.z - a.z);
}

function memoryLayerTarget(key) {
  if (!memoryInlineDoc || !key) return null;
  if (key.startsWith('sticker-')) {
    return (memoryInlineDoc.stickers || [])[Number(key.slice(8))] || null;
  }
  if (key.startsWith('photo-')) {
    const parts = key.split('-').map(Number);
    const cell = memoryInlineDoc.rows[parts[1]] && memoryInlineDoc.rows[parts[1]].cells[parts[2]];
    return cell && cell.photos ? cell.photos[parts[3]] || null : null;
  }
  if (key.startsWith('text-')) {
    const parts = key.split('-').map(Number);
    return memoryInlineDoc.rows[parts[1]] && memoryInlineDoc.rows[parts[1]].cells[parts[2]] || null;
  }
  return null;
}

function memoryLayerPanelHtml(page) {
  if (!memoryLayerPanelOpen) {
    return `<button type="button" class="memory-layer-tab" data-layer-toggle title="展开图层" aria-label="展开图层">👁</button>`;
  }
  const items = memoryLayerItems(page);
  const rows = items.length ? items.map(item => {
    const key = item.kind === 'sticker' ? `sticker-${item.index}`
      : item.kind === 'photo' ? `photo-${item.row}-${item.col}-${item.index}`
      : `text-${item.row}-${item.col}`;
    return `<div class="memory-layer-row${item.hidden ? ' is-hidden' : ''}${item.locked ? ' is-locked' : ''}" data-layer-select="${key}" data-layer-key="${key}">
      <button type="button" data-layer-eye="${key}" title="显示 / 隐藏">${item.hidden ? '🙈' : '👁'}</button>
      <span>${item.label}</span>
      <button type="button" class="memory-layer-lock" data-layer-lock="${key}" title="${item.locked ? '解锁图层' : '锁定图层'}">${item.locked ? '🔒' : '🔓'}</button>
      <small>${item.kind === 'sticker' ? '贴纸' : (item.kind === 'photo' ? '照片' : '文字')}</small>
      <i class="memory-layer-grip" aria-hidden="true">☰</i>
    </div>`;
  }).join('') : '<span class="memory-layer-empty">还没有图层</span>';
  return `<div class="memory-layer-panel">
    <div class="memory-layer-head"><span>图层</span><button type="button" data-layer-toggle title="收起">×</button></div>
    <div class="memory-layer-list">${rows}</div>
  </div>`;
}

function memoryLayerSwapOrder(fromKey, toKey) {
  if (!fromKey || !toKey || fromKey === toKey) return false;
  const a = memoryLayerTarget(fromKey);
  const b = memoryLayerTarget(toKey);
  if (!a || !b || !('z' in a) || !('z' in b)) return false;
  if (fromKey.startsWith('text-') || toKey.startsWith('text-')) return false;
  const az = Number(a.z) || 0;
  a.z = Number(b.z) || 0;
  b.z = az;
  memoryInlineSelected = null;
  memoryInlineStickerSelected = null;
  memoryInlineRender();
  return true;
}

function memoryLayerBindDrag(root) {
  if (!root) return;
  root.querySelectorAll('.memory-layer-row').forEach(row => {
    let pressTimer = null;
    let dragging = false;
    let dropRow = null;
    const fromKey = row.dataset.layerKey;
    const clearTimer = () => { if (pressTimer) { clearTimeout(pressTimer); pressTimer = null; } };
    row.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      clearTimer();
      pressTimer = setTimeout(() => {
        pressTimer = null;
        dragging = true;
        row.classList.add('is-dragging');
        if (navigator.vibrate) navigator.vibrate(12);
      }, 260);
    });
    row.addEventListener('pointermove', e => {
      if (!dragging) return;
      e.preventDefault();
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const target = hit && hit.closest('.memory-layer-row');
      if (dropRow && dropRow !== target) dropRow.classList.remove('is-drop-target');
      dropRow = target && target !== row ? target : null;
      if (dropRow) dropRow.classList.add('is-drop-target');
    });
    const finish = () => {
      clearTimer();
      if (dragging && dropRow) {
        memoryLayerSwapOrder(fromKey, dropRow.dataset.layerKey);
      }
      dragging = false;
      dropRow = null;
      row.classList.remove('is-dragging');
      root.querySelectorAll('.memory-layer-row.is-drop-target').forEach(el => el.classList.remove('is-drop-target'));
    };
    row.addEventListener('pointerup', finish);
    row.addEventListener('pointercancel', finish);
    row.addEventListener('pointerleave', () => { if (!dragging) clearTimer(); });
  });
}

function memoryInlineToolbarHtml(page) {
  const photo = memorySelectedPhoto();
  const sticker = memorySelectedSticker();
  const textSticker = !!(sticker && sticker.html != null);
  const imageSticker = !!(sticker && sticker.html == null);
  const textMode = !photo && !sticker;
  const paper = page.paper || 'cream';
  const paperStyle = page.paperStyle || 'plain';
  const titleFont = page.titleFont || 'kaiti';
  const bodyFont = page.bodyFont || 'kaiti';
  const weather = page.weather || '';
  const photoRow = photo ? `<div class="memory-inline-row memory-inline-photo-row">
    <span>照片</span>
    <span>大小</span><input type="range" min="10" max="180" step="1" value="${Math.round(photo.w)}" data-photo-prop="size">
    <span>圆角</span><input type="range" min="0" max="40" step="1" value="${Math.round(photo.radius || 0)}" data-photo-prop="radius">
    <span>旋转</span><input type="range" min="-180" max="180" step="1" value="${photo.rotate}" data-photo-prop="rotate">
    <button type="button" data-photo-frame-cycle>边框</button>
    <button type="button" data-photo-shadow>${photo.shadow ? '去阴影' : '阴影'}</button>
    <button type="button" data-photo-center>居中</button>
    <button type="button" data-photo-copy>复制</button>
    <button type="button" data-photo-delete>删掉这张</button>
  </div>
  <div class="memory-inline-row memory-photo-effects">
    <span>图层</span>
    <button type="button" data-photo-layer="front">置顶</button>
    <button type="button" data-photo-layer="up">上移</button>
    <button type="button" data-photo-layer="down">下移</button>
    <button type="button" data-photo-layer="back">置底</button>
    <span>混合</span>
    <select data-photo-blend>
      <option value="normal"${(photo.blend || 'normal') === 'normal' ? ' selected' : ''}>正常</option>
      <option value="multiply"${photo.blend === 'multiply' ? ' selected' : ''}>正片叠底</option>
      <option value="screen"${photo.blend === 'screen' ? ' selected' : ''}>滤色</option>
    </select>
    <span>透明</span><input type="range" min="0" max="100" step="1" value="${Number.isFinite(Number(photo.opacity)) ? Number(photo.opacity) : 100}" data-photo-prop="opacity">
    <span>阴影</span><input type="range" min="0" max="24" step="1" value="${Math.round(Number(photo.shadowBlur) || 0)}" data-photo-prop="shadowBlur">
    <span>描边</span><input type="range" min="0" max="8" step="1" value="${Math.round(Number(photo.outline) || 0)}" data-photo-prop="outline">
    <button type="button" data-photo-glow>${photo.glow ? '去发光' : '发光'}</button>
    ${photo.glow ? `<input type="color" class="memory-glow-color" data-photo-glow-color value="${photo.glowColor || '#ffffff'}" title="发光颜色">` : ''}
  </div>` : '';
  const fontOptions = (selected) => MEMORY_FONT_ORDER.map(key =>
    `<option value="${key}"${selected === key ? ' selected' : ''}>${MEMORY_FONT_LABELS[key] || key}</option>`
  ).join('');
  const stickerRow = sticker ? (textSticker
    ? `<div class="memory-inline-row memory-inline-sticker-row">
        <span>文字</span>
        <span>大小</span><input type="range" min="10" max="90" step="1" value="${Math.round(sticker.w || 42)}" data-sticker-prop="w">
        <span>旋转</span><input type="range" min="-180" max="180" step="1" value="${sticker.rotate || 0}" data-sticker-prop="rotate">
        <button type="button" data-sticker-center>居中</button>
        <button type="button" data-sticker-copy>复制</button>
        <button type="button" data-sticker-delete>删掉</button>
      </div>
      <div class="memory-inline-row memory-sticker-effects">
        <span>图层</span>
        <button type="button" data-sticker-layer="front">置顶</button>
        <button type="button" data-sticker-layer="up">上移</button>
        <button type="button" data-sticker-layer="down">下移</button>
        <button type="button" data-sticker-layer="back">置底</button>
        <span>透明</span><input type="range" min="0" max="100" step="1" value="${Number.isFinite(Number(sticker.opacity)) ? Number(sticker.opacity) : 100}" data-sticker-prop="opacity">
        <span>描边</span><input type="range" min="0" max="8" step="1" value="${Math.round(Number(sticker.outline) || 0)}" data-sticker-prop="outline">
        <span>阴影</span><input type="range" min="0" max="20" step="1" value="${Math.round(Number(sticker.shadow) || 0)}" data-sticker-prop="shadow">
        <button type="button" data-sticker-glow>${sticker.glow ? '去发光' : '发光'}</button>
        ${sticker.glow ? `<input type="color" class="memory-glow-color" data-sticker-glow-color value="${sticker.glowColor || '#ffffff'}" title="发光颜色">` : ''}
      </div>`
    : `<div class="memory-inline-row memory-inline-sticker-row">
        <span>贴纸</span>
        <span>大小</span><input type="range" min="8" max="70" step="1" value="${Math.round(sticker.w || 28)}" data-sticker-prop="w">
        <span>旋转</span><input type="range" min="-180" max="180" step="1" value="${sticker.rotate || 0}" data-sticker-prop="rotate">
        <button type="button" data-sticker-flip>翻转</button>
        <button type="button" data-sticker-center>居中</button>
        <button type="button" data-sticker-copy>复制</button>
        <button type="button" data-sticker-delete>删掉</button>
      </div>`) : '';
  const stickerEffects = imageSticker ? `<div class="memory-inline-row memory-sticker-effects">
    <span>图层</span>
    <button type="button" data-sticker-layer="front">置顶</button>
    <button type="button" data-sticker-layer="up">上移</button>
    <button type="button" data-sticker-layer="down">下移</button>
    <button type="button" data-sticker-layer="back">置底</button>
    <span>混合</span>
    <select data-sticker-blend>
      <option value="normal"${(sticker.blend || 'normal') === 'normal' ? ' selected' : ''}>正常</option>
      <option value="multiply"${sticker.blend === 'multiply' ? ' selected' : ''}>正片叠底</option>
      <option value="screen"${sticker.blend === 'screen' ? ' selected' : ''}>滤色</option>
    </select>
    <span>透明</span><input type="range" min="0" max="100" step="1" value="${Number.isFinite(Number(sticker.opacity)) ? Number(sticker.opacity) : 100}" data-sticker-prop="opacity">
    <span>描边</span><input type="range" min="0" max="8" step="1" value="${Math.round(Number(sticker.outline) || 0)}" data-sticker-prop="outline">
    <span>阴影</span><input type="range" min="0" max="20" step="1" value="${Math.round(Number(sticker.shadow) || 0)}" data-sticker-prop="shadow">
    <button type="button" data-sticker-glow>${sticker.glow ? '去发光' : '发光'}</button>
    ${sticker.glow ? `<input type="color" class="memory-glow-color" data-sticker-glow-color value="${sticker.glowColor || '#ffffff'}" title="发光颜色">` : ''}
  </div>` : '';
  const textTools = (photo || imageSticker) ? '' : `<div class="memory-inline-row">
      <span>字体</span><select data-inline-font>${fontOptions(bodyFont)}</select>
      <span class="memory-inline-hint">${memoryInlineActiveText ? '改当前文字格' : '改整页默认'}</span>
      <span>字号</span>
      <select data-inline-size title="字号">
        <option value="">字号</option>
        <option value="2">小号</option><option value="3">正文</option><option value="4">大号</option><option value="6">标题</option>
      </select>
    </div>
    <div class="memory-inline-row">
      <button type="button" data-inline-format="bold"><b>B</b></button>
      <button type="button" data-inline-format="italic"><i>I</i></button>
      <button type="button" data-inline-format="underline"><u>U</u></button>
      <button type="button" data-inline-check="box">☐</button>
      <button type="button" data-inline-check="circle">○</button>
      <button type="button" data-inline-format="wavy">波浪</button>
      <button type="button" data-inline-format="highlight">高亮</button>
      <label class="memory-inline-color">字色<input type="color" value="${memoryInlineColors.ink}" data-inline-color="ink"></label>
      <label class="memory-inline-color">高亮色<input type="color" value="${memoryInlineColors.highlight}" data-inline-color="highlight"></label>
      <label class="memory-inline-color">波浪色<input type="color" value="${memoryInlineColors.wavy}" data-inline-color="wavy"></label>
      ${textMode ? `<button type="button" class="memory-inline-more-btn" data-mem-inline-more>${memoryInlineExtraOpen ? '收起更多' : '更多'}</button>` : ''}
    </div>`;
  const extraTools = textMode ? `<div class="memory-inline-row memory-inline-extra${memoryInlineExtraOpen ? ' expanded' : ''}">
      <button type="button" data-inline-asset-add>贴纸素材库</button>
      <button type="button" data-inline-sticker-add>导入图片</button>
      <button type="button" data-inline-text-add>导入文字</button>
      <button type="button" data-inline-draw>画贴纸</button>
    </div>` : '';
  // 纸色按同色系排列：前两个基础色，后面暖黄 → 绿 → 蓝 → 粉紫，由浅到深。
  const paperColors = ['cream', 'white', 'amber', 'lemon', 'grass', 'peach', 'orange', 'sage', 'mint', 'green', 'olive', 'forest', 'sky', 'stone', 'mist', 'azure', 'pink', 'lilac'];
  const paperSwatches = paperColors.map(color => `<button type="button" class="memory-inline-paper${paper === color ? ' active' : ''}" data-paper-inline="${color}" title="${color}"></button>`).join('');
  const canUndo = memoryUndoStack.length > 1;
  const canRedo = memoryUndoRedo.length > 0;
  const paperTools = `<div class="memory-inline-row memory-paper-tools">
      <button type="button" class="memory-paper-toggle${memoryInlinePaperOpen ? ' open' : ''}" data-memory-paper-toggle>
        <i class="memory-inline-paper memory-paper-current" data-paper-inline="${paper}" aria-hidden="true"></i>
        <span>纸色</span><em>${memoryInlinePaperOpen ? '收起' : '展开'}</em>
      </button>
      <span class="memory-inline-group"><span>纸纹</span>
        <select data-paper-style>${Object.entries(MEMORY_PAPER_STYLES).map(([key, label]) => `<option value="${key}"${paperStyle === key ? ' selected' : ''}>${label}</option>`).join('')}</select>
      </span>
      <span class="memory-inline-history">
        <button type="button" class="memory-history-btn" data-mem-undo title="撤销" aria-label="撤销"${canUndo ? '' : ' disabled'}>↶<span>撤销</span></button>
        <button type="button" class="memory-history-btn" data-mem-redo title="还原" aria-label="还原"${canRedo ? '' : ' disabled'}>↷<span>还原</span></button>
      </span>
    </div>
    ${memoryInlinePaperOpen ? `<div class="memory-inline-row memory-paper-expanded"><span class="memory-paper-swatches">${paperSwatches}</span></div>` : ''}`;
  return `${memoryLayerPanelHtml(page)}
    <div class="memory-inline-toolbar-scroll">
      ${textMode ? paperTools : ''}
      ${textTools}
      ${photoRow}
      ${stickerRow}
      ${stickerEffects}
      ${extraTools}
    </div>`;
}

function memorySelectedPhoto() {
  if (!memoryInlineDoc || !memoryInlineSelected) return null;
  const { row, col, index } = memoryInlineSelected;
  const cell = memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
  return cell && cell.type === 'photo' && cell.photos ? cell.photos[index] : null;
}

function memorySelectedSticker() {
  if (!memoryInlineDoc || memoryInlineStickerSelected == null) return null;
  const list = memoryInlineDoc.stickers || [];
  const sticker = list[memoryInlineStickerSelected];
  return sticker && (sticker.src || sticker.html != null) ? sticker : null;
}

function memoryStickerFilter(sticker) {
  if (!sticker) return 'none';
  const parts = [];
  const outline = Math.max(0, Number(sticker.outline) || 0);
  if (outline > 0) {
    const color = sticker.outlineColor || '#ffffff';
    const w = Math.min(8, outline);
    [[w, 0], [-w, 0], [0, w], [0, -w], [w, w], [-w, w], [w, -w], [-w, -w]].forEach(([x, y]) => {
      parts.push(`drop-shadow(${x}px ${y}px 0 ${color})`);
    });
  }
  const shadow = Math.max(0, Number(sticker.shadow) || 0);
  if (shadow > 0) parts.push(`drop-shadow(0 ${Math.max(1, shadow / 2)}px ${shadow}px rgba(0,0,0,.28))`);
  if (sticker.glow) parts.push(`drop-shadow(0 0 10px ${sticker.glowColor || '#ffffff'})`);
  return parts.length ? parts.join(' ') : 'none';
}

function memoryPhotoFilter(photo) {
  if (!photo) return 'none';
  const parts = [];
  const outline = Math.max(0, Number(photo.outline) || 0);
  if (outline > 0) {
    const color = photo.outlineColor || '#ffffff';
    const w = Math.min(8, outline);
    [[w, 0], [-w, 0], [0, w], [0, -w]].forEach(([x, y]) => {
      parts.push(`drop-shadow(${x}px ${y}px 0 ${color})`);
    });
  }
  const blur = Math.max(0, Number(photo.shadowBlur) || 0);
  if (blur > 0) parts.push(`drop-shadow(0 ${Math.max(1, blur / 2)}px ${blur}px rgba(0,0,0,.28))`);
  if (photo.glow) parts.push(`drop-shadow(0 0 10px ${photo.glowColor || '#ffffff'})`);
  return parts.length ? parts.join(' ') : 'none';
}

function memoryPhotoListSorted() {
  const hit = memoryInlineSelected && memoryInlineCellAt(`${memoryInlineSelected.row}-${memoryInlineSelected.col}`);
  const photos = hit && hit.cell && Array.isArray(hit.cell.photos) ? hit.cell.photos : [];
  return photos.map((photo, index) => ({ photo, index }))
    .sort((a, b) => (Number(a.photo.z) || 0) - (Number(b.photo.z) || 0));
}

function memoryPhotoMoveLayer(mode) {
  const photo = memorySelectedPhoto();
  if (!photo) return;
  const list = memoryPhotoListSorted();
  const index = list.findIndex(item => item.index === memoryInlineSelected.index);
  if (index < 0) return;
  if (mode === 'front') photo.z = (Number(list[list.length - 1].photo.z) || 0) + 1;
  else if (mode === 'back') photo.z = (Number(list[0].photo.z) || 0) - 1;
  else {
    const target = list[index + (mode === 'up' ? 1 : -1)];
    if (!target) return;
    const currentZ = Number(photo.z) || 0;
    photo.z = Number(target.photo.z) || 0;
    target.photo.z = currentZ;
  }
  memoryInlineRender();
}

function memoryPhotoCopy() {
  const photo = memorySelectedPhoto();
  if (!photo || !memoryInlineSelected) return;
  const hit = memoryInlineCellAt(`${memoryInlineSelected.row}-${memoryInlineSelected.col}`);
  if (!hit || !hit.cell || hit.cell.type !== 'photo') return;
  if (hit.cell.photos.length >= 3) { showToast('一格最多三张照片'); return; }
  const copy = memoryClone(photo);
  copy.x = Math.min(96, (Number(photo.x) || 0) + 4);
  copy.y = Math.min(96, (Number(photo.y) || 0) + 4);
  copy.z = (Number(photo.z) || 0) + 1;
  hit.cell.photos.push(copy);
  memoryInlineSelected = { row: memoryInlineSelected.row, col: memoryInlineSelected.col, index: hit.cell.photos.length - 1 };
  memoryInlineRender();
}

function memoryStickerListSorted() {
  if (!memoryInlineDoc) return [];
  return (memoryInlineDoc.stickers || [])
    .map((sticker, index) => ({ sticker, index }))
    .filter(item => item.sticker && (item.sticker.src || item.sticker.emoji))
    .sort((a, b) => (Number(a.sticker.z) || 0) - (Number(b.sticker.z) || 0));
}

function memoryStickerMoveLayer(mode) {
  const sticker = memorySelectedSticker();
  if (!sticker) return;
  const list = memoryStickerListSorted();
  const index = list.findIndex(item => item.index === memoryInlineStickerSelected);
  if (index < 0) return;
  if (mode === 'front') sticker.z = (Number(list[list.length - 1].sticker.z) || 0) + 1;
  else if (mode === 'back') sticker.z = (Number(list[0].sticker.z) || 0) - 1;
  else {
    const target = list[index + (mode === 'up' ? 1 : -1)];
    if (!target) return;
    const currentZ = Number(sticker.z) || 0;
    sticker.z = Number(target.sticker.z) || 0;
    target.sticker.z = currentZ;
  }
  memoryInlineRender();
}

function memoryStickerCopy() {
  const sticker = memorySelectedSticker();
  if (!sticker || !memoryInlineDoc) return;
  const copy = memoryClone(sticker);
  copy.x = Math.min(96, (Number(sticker.x) || 50) + 4);
  copy.y = Math.min(96, (Number(sticker.y) || 38) + 4);
  copy.z = (Number(sticker.z) || 0) + 1;
  memoryInlineDoc.stickers.push(copy);
  memoryInlineStickerSelected = memoryInlineDoc.stickers.length - 1;
  memoryInlineSelected = null;
  memoryInlineRender();
}

function memoryAddTextSticker() {
  if (!memoryInlineDoc) return;
  if (!Array.isArray(memoryInlineDoc.stickers)) memoryInlineDoc.stickers = [];
  const index = memoryInlineDoc.stickers.length;
  memoryInlineDoc.stickers.push({
    html: '',
    x: 50,
    y: 50,
    w: 42,
    rotate: 0,
    flip: false,
    z: 20 + index,
    hidden: false,
    opacity: 100,
    blend: 'normal',
    outline: 0,
    outlineColor: '#ffffff',
    shadow: 0,
    glow: false,
    glowColor: '#ffffff'
  });
  memoryInlineStickerSelected = index;
  memoryInlineSelected = null;
  memoryInlineMenu = null;
  memoryInlineRender();
  setTimeout(() => {
    const el = document.querySelector(`[data-custom-sticker="${index}"] [data-cell-text]`);
    if (!el) return;
    memoryInlineActiveText = el;
    el.focus();
    const sel = window.getSelection();
    if (sel) {
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }, 60);
}

function memoryAddCustomSticker(src, options) {
  if (!memoryInlineDoc || !src) return;
  if (!Array.isArray(memoryInlineDoc.stickers)) memoryInlineDoc.stickers = [];
  const opts = options || {};
  memoryInlineDoc.stickers.push({
    src,
    x: 50,
    y: 38,
    w: Math.max(4, Math.min(80, Number(opts.w) || 26)),
    rotate: 0,
    flip: false,
    z: 10 + memoryInlineDoc.stickers.length,
    hidden: false,
    opacity: 100,
    blend: 'normal',
    outline: 0,
    outlineColor: '#ffffff',
    shadow: 0,
    glow: false,
    glowColor: '#ffffff'
  });
  memoryInlineStickerSelected = memoryInlineDoc.stickers.length - 1;
  memoryInlineSelected = null;
  memoryInlineRender();
}

function memoryInlineReadSticker(file) {
  if (!file || !/^image\//.test(file.type)) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const longest = Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
      const max = 900;
      const scale = Math.min(1, max / longest);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      memoryAddCustomSticker(canvas.toDataURL('image/png'));
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function memoryInlineSyncSticker() {
  const sticker = memorySelectedSticker();
  if (!sticker) return;
  const el = document.querySelector(`[data-custom-sticker="${memoryInlineStickerSelected}"]`);
  if (!el) return;
  el.style.left = sticker.x + '%';
  el.style.top = sticker.y + '%';
  el.style.width = sticker.w + '%';
  el.style.setProperty('--sticker-z', Number(sticker.z) || 7);
  el.style.opacity = (Number.isFinite(Number(sticker.opacity)) ? Number(sticker.opacity) : 100) / 100;
  el.style.mixBlendMode = sticker.blend || 'normal';
  const img = el.querySelector('img');
  const textEl = el.querySelector('[data-cell-text]');
  if (img) img.style.filter = memoryStickerFilter(sticker);
  else if (textEl) textEl.style.filter = memoryStickerFilter(sticker);
  else el.style.filter = memoryStickerFilter(sticker);
  if (textEl) el.style.filter = '';
  el.style.display = sticker.hidden ? 'none' : '';
  el.style.transform = `translate(-50%,-50%) rotate(${sticker.rotate || 0}deg) scaleX(${sticker.flip ? -1 : 1})`;
}

function memoryStickerHandlesHtml(index, sticker) {
  const move = sticker && sticker.html != null
    ? `<button type="button" class="memory-text-move" data-text-move="${index}" aria-label="拖动文字">✥</button>`
    : '';
  return `${move}
    <button type="button" class="memory-sticker-resize" data-sticker-resize="${index}" aria-label="调整大小"></button>
    <button type="button" class="memory-sticker-rotate" data-sticker-rotate-handle="${index}" aria-label="旋转">↻</button>`;
}

function memoryStickerClearHandles(el) {
  if (!el) return;
  el.querySelectorAll('.memory-sticker-resize, .memory-sticker-rotate, .memory-text-move').forEach(btn => btn.remove());
}

function memoryStickerAddHandles(el, index) {
  if (!el || el.querySelector('[data-sticker-resize]')) return;
  if (el.querySelector('[data-cell-text]')) {
    const move = document.createElement('button');
    move.type = 'button';
    move.className = 'memory-text-move';
    move.dataset.textMove = String(index);
    move.setAttribute('aria-label', '拖动文字');
    move.textContent = '✥';
    el.appendChild(move);
    memoryInlineBindTextMove(move);
  }
  const resize = document.createElement('button');
  resize.type = 'button';
  resize.className = 'memory-sticker-resize';
  resize.dataset.stickerResize = String(index);
  resize.setAttribute('aria-label', '调整大小');
  const rotate = document.createElement('button');
  rotate.type = 'button';
  rotate.className = 'memory-sticker-rotate';
  rotate.dataset.stickerRotateHandle = String(index);
  rotate.setAttribute('aria-label', '旋转');
  rotate.textContent = '↻';
  el.appendChild(resize);
  el.appendChild(rotate);
  memoryInlineBindStickerResize(resize);
  memoryInlineBindStickerRotate(rotate);
}

function memoryInlineClearStickerSelection() {
  document.querySelectorAll('.memory-custom-sticker.is-selected').forEach(el => {
    el.classList.remove('is-selected');
    memoryStickerClearHandles(el);
  });
}

function memoryInlineSelectSticker(index) {
  memoryInlineStickerSelected = index;
  memoryInlineSelected = null;
  memoryInlineClearStickerSelection();
  const el = document.querySelector(`[data-custom-sticker="${index}"]`);
  if (el) {
    el.classList.add('is-selected');
    const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
    if (!sticker || !sticker.locked) memoryStickerAddHandles(el, index);
  }
  memoryInlineUpdateToolbar();
}

function memoryInlineBindStickerResize(handle) {
  if (!handle) return;
  handle.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    const index = Number(handle.dataset.stickerResize);
    const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
    const el = handle.closest('[data-custom-sticker]');
    const page = el && el.closest('.memory-sheet-page');
    if (!sticker || !el || !page || sticker.locked) return;
    memoryInlineSelectSticker(index);
    const rect = page.getBoundingClientRect();
    const cx = rect.left + (Number(sticker.x) || 50) / 100 * rect.width;
    const cy = rect.top + (Number(sticker.y) || 50) / 100 * rect.height;
    const startDist = Math.max(12, Math.hypot(e.clientX - cx, e.clientY - cy));
    const ow = Number(sticker.w) || 28;
    const move = ev => {
      const dist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
      sticker.w = Math.max(4, Math.min(80, ow * dist / startDist));
      el.style.width = sticker.w + '%';
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      memoryUndoCaptureSoon();
      memorySaveDraftSoon();
      memoryInlineUpdateToolbar();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
}

function memoryInlineBindStickerRotate(handle) {
  if (!handle) return;
  handle.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    const index = Number(handle.dataset.stickerRotateHandle);
    const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
    const el = handle.closest('[data-custom-sticker]');
    const page = el && el.closest('.memory-sheet-page');
    if (!sticker || !el || !page || sticker.locked) return;
    memoryInlineSelectSticker(index);
    const rect = page.getBoundingClientRect();
    const cx = rect.left + (Number(sticker.x) || 50) / 100 * rect.width;
    const cy = rect.top + (Number(sticker.y) || 50) / 100 * rect.height;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const startRotate = Number(sticker.rotate) || 0;
    const move = ev => {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      let deg = startRotate + (angle - startAngle) * 180 / Math.PI;
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      sticker.rotate = Math.round(deg);
      el.style.transform = `translate(-50%,-50%) rotate(${sticker.rotate}deg) scaleX(${sticker.flip ? -1 : 1})`;
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      memoryUndoCaptureSoon();
      memorySaveDraftSoon();
      memoryInlineUpdateToolbar();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
}

function memoryInlineBindTextMove(handle) {
  if (!handle) return;
  handle.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    const index = Number(handle.dataset.textMove);
    const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
    const el = handle.closest('[data-custom-sticker]');
    const page = el && el.closest('.memory-sheet-page');
    if (!sticker || !el || !page || sticker.locked) return;
    memoryInlineSelectSticker(index);
    const rect = page.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const ox = sticker.x, oy = sticker.y;
    const move = ev => {
      sticker.x = Math.max(2, Math.min(98, ox + (ev.clientX - startX) / Math.max(1, rect.width) * 100));
      sticker.y = Math.max(2, Math.min(98, oy + (ev.clientY - startY) / Math.max(1, rect.height) * 100));
      el.style.left = sticker.x + '%';
      el.style.top = sticker.y + '%';
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      memoryUndoCaptureSoon();
      memorySaveDraftSoon();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
}

function memoryInlineBindStickers(root) {
  if (!memoryInlineDoc) return;
  root.querySelectorAll('[data-text-move]').forEach(memoryInlineBindTextMove);
  root.querySelectorAll('[data-sticker-resize]').forEach(memoryInlineBindStickerResize);
  root.querySelectorAll('[data-sticker-rotate-handle]').forEach(memoryInlineBindStickerRotate);
  root.querySelectorAll('[data-custom-sticker]').forEach(el => {
    el.onpointerdown = e => {
      if (!memoryInlineEditingId) return;
      const index = Number(el.dataset.customSticker);
      const sticker = (memoryInlineDoc.stickers || [])[index];
      if (!sticker || (!sticker.src && sticker.html == null)) return;
      if (e.target.closest('[data-cell-text]')) {
        memoryInlineSelectSticker(index);
        return;
      }
      if (sticker.locked) {
        memoryInlineSelectSticker(index);
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      memoryInlineSelectSticker(index);
      const page = el.closest('.memory-sheet-page');
      if (!page) return;
      const rect = page.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const ox = sticker.x, oy = sticker.y;
      const move = ev => {
        sticker.x = Math.max(2, Math.min(98, ox + (ev.clientX - startX) / Math.max(1, rect.width) * 100));
        sticker.y = Math.max(2, Math.min(98, oy + (ev.clientY - startY) / Math.max(1, rect.height) * 100));
        el.style.left = sticker.x + '%';
        el.style.top = sticker.y + '%';
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    };
  });
}

function memoryInlineUpdateToolbar() {
  const toolbar = document.getElementById('memoryInlineToolbar');
  if (toolbar && memoryInlineDoc) toolbar.innerHTML = memoryInlineToolbarHtml(memoryInlineDoc);
}

let memoryDrawErase = false;
let memoryDrawHistory = [];
let memoryDrawFuture = [];
let memoryDrawScale = 1;

function memoryDrawContext() {
  const canvas = document.getElementById('memoryDrawCanvas');
  return canvas ? canvas.getContext('2d') : null;
}

function memoryDrawSyncButtons() {
  const undo = document.getElementById('memoryDrawUndo');
  const redo = document.getElementById('memoryDrawRedo');
  if (undo) undo.disabled = memoryDrawHistory.length < 2;
  if (redo) redo.disabled = !memoryDrawFuture.length;
}

function memoryDrawSnapshot() {
  const canvas = document.getElementById('memoryDrawCanvas');
  return canvas ? canvas.toDataURL('image/png') : '';
}

function memoryDrawRestore(dataUrl, after) {
  const canvas = document.getElementById('memoryDrawCanvas');
  const ctx = memoryDrawContext();
  if (!canvas || !ctx || !dataUrl) return;
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    memoryDrawSyncButtons();
    if (typeof after === 'function') after();
  };
  img.src = dataUrl;
}

function memoryDrawPush() {
  const snap = memoryDrawSnapshot();
  if (!snap) return;
  if (memoryDrawHistory[memoryDrawHistory.length - 1] === snap) return;
  memoryDrawHistory.push(snap);
  if (memoryDrawHistory.length > 25) memoryDrawHistory.shift();
  memoryDrawFuture = [];
  memoryDrawSyncButtons();
}

function memoryDrawUndo() {
  if (memoryDrawHistory.length < 2) return;
  const current = memoryDrawHistory.pop();
  memoryDrawFuture.push(current);
  memoryDrawRestore(memoryDrawHistory[memoryDrawHistory.length - 1]);
}

function memoryDrawRedo() {
  if (!memoryDrawFuture.length) return;
  const snap = memoryDrawFuture.pop();
  memoryDrawHistory.push(snap);
  memoryDrawRestore(snap);
}

function memoryDrawClear(skipHistory) {
  const canvas = document.getElementById('memoryDrawCanvas');
  const ctx = memoryDrawContext();
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!skipHistory) memoryDrawPush();
}

function openMemoryDraw() {
  const modal = document.getElementById('memoryDrawModal');
  if (!modal) return;
  memoryDrawErase = false;
  memoryDrawHistory = [];
  memoryDrawFuture = [];
  memoryDrawScale = 1;
  const canvas = document.getElementById('memoryDrawCanvas');
  if (canvas) {
    canvas.style.transform = '';
    canvas.style.transformOrigin = 'center';
  }
  const eraser = document.getElementById('memoryDrawEraser');
  if (eraser) eraser.classList.remove('active');
  memoryDrawClear(true);
  memoryDrawPush();
  modal.classList.add('show');
}

function closeMemoryDraw() {
  const modal = document.getElementById('memoryDrawModal');
  if (modal) modal.classList.remove('show');
}

function memoryDrawSave() {
  const canvas = document.getElementById('memoryDrawCanvas');
  if (!canvas) return;
  memoryAddCustomSticker(canvas.toDataURL('image/png'));
  closeMemoryDraw();
}

function memoryInlineSyncPhoto() {
  const photo = memorySelectedPhoto();
  if (!photo || !memoryInlineSelected) return;
  const { row, col, index } = memoryInlineSelected;
  const el = document.querySelector(`[data-photo-item="${row}-${col}-${index}"]`);
  if (!el) return;
  el.style.left = photo.x + '%';
  el.style.top = photo.y + '%';
  el.style.width = photo.w + '%';
  el.style.height = photo.h + '%';
  el.style.transform = `rotate(${photo.rotate || 0}deg)`;
  el.style.borderRadius = (photo.radius || 0) + 'px';
  el.style.setProperty('--photo-z', Number(photo.z) || 2);
  el.style.opacity = (Number.isFinite(Number(photo.opacity)) ? Number(photo.opacity) : 100) / 100;
  el.style.mixBlendMode = photo.blend || 'normal';
  el.style.filter = memoryPhotoFilter(photo);
  el.style.display = photo.hidden ? 'none' : '';
}

function memoryInlineSelectPhoto(row, col, index) {
  memoryInlineSelected = { row, col, index };
  memoryInlineStickerSelected = null;
  memoryInlineClearStickerSelection();
  document.querySelectorAll('.memory-collage-item.is-selected').forEach(el => el.classList.remove('is-selected'));
  const el = document.querySelector(`[data-photo-item="${row}-${col}-${index}"]`);
  if (el) {
    el.classList.add('is-selected');
    if (!el.querySelector('[data-photo-resize]')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'memory-collage-resize';
      btn.dataset.photoResize = `${row}-${col}-${index}`;
      btn.setAttribute('aria-label', '调整大小');
      el.appendChild(btn);
      memoryInlineBindResize(btn);
    }
    if (!el.querySelector('[data-photo-rotate-handle]')) {
      const rot = document.createElement('button');
      rot.type = 'button';
      rot.className = 'memory-collage-rotate';
      rot.dataset.photoRotateHandle = `${row}-${col}-${index}`;
      rot.setAttribute('aria-label', '旋转');
      rot.textContent = '↻';
      el.appendChild(rot);
      memoryInlineBindRotate(rot);
    }
  }
  memoryInlineUpdateToolbar();
}

function memoryInlineBindResize(handle) {
  if (!handle) return;
  handle.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    const parts = handle.dataset.photoResize.split('-').map(Number);
    if (parts.length !== 3) return;
    const row = parts[0], col = parts[1], index = parts[2];
    const cell = memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
    const photo = cell && cell.photos && cell.photos[index];
    const box = handle.closest('.memory-sheet-cell');
    const item = handle.closest('[data-photo-item]');
    if (!photo || !box || !item || photo.locked) return;
    const rect = box.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const ow = photo.w, oh = photo.h;
    const cx = photo.x + ow / 2, cy = photo.y + oh / 2;
    const move = ev => {
      const dw = (ev.clientX - startX) / Math.max(1, rect.width) * 100;
      const dh = (ev.clientY - startY) / Math.max(1, rect.height) * 100;
      photo.w = Math.max(10, Math.min(200, ow + dw));
      photo.h = Math.max(10, Math.min(220, oh + dh));
      photo.x = Math.max(-photo.w / 2, Math.min(100 - photo.w / 2, cx - photo.w / 2));
      photo.y = Math.max(-photo.h / 2, Math.min(100 - photo.h / 2, cy - photo.h / 2));
      item.style.width = photo.w + '%';
      item.style.height = photo.h + '%';
      item.style.left = photo.x + '%';
      item.style.top = photo.y + '%';
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
}

function memoryInlineCellAt(text) {
  const parts = String(text || '').split('-').map(Number);
  if (parts.length !== 2 || parts.some(n => !Number.isFinite(n))) return null;
  const cell = memoryInlineDoc && memoryInlineDoc.rows[parts[0]] && memoryInlineDoc.rows[parts[0]].cells[parts[1]];
  return cell ? { row: parts[0], col: parts[1], cell } : null;
}

function memoryInlineOpenMenu(row, col, step) {
  memoryInlineMenu = { row, col, step: step || '' };
  memoryInlineRender();
}

function memoryInlineSetCellKind(row, col, kind) {
  if (!memoryInlineDoc) return;
  const rowData = memoryInlineDoc.rows[row];
  if (!rowData || !rowData.cells[col]) return;
  if (kind === 'split') {
    memoryInlineOpenMenu(row, col, 'split');
    return;
  }
  if (kind === 'text') {
    rowData.cells[col] = { type: 'text', html: '' };
    memoryInlineMenu = null;
    memoryInlineSelected = null;
    memoryInlineRender();
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-cell-text="${row}-${col}"]`);
      if (el) el.focus();
    });
    return;
  }
  if (kind === 'photo') {
    if (rowData.cells[col] && rowData.cells[col].type === 'photo') {
      memoryInlineMenu = null;
      memoryInlineAddPhoto(row, col);
      return;
    }
    rowData.cells[col] = { type: 'photo', photos: [] };
    memoryInlineMenu = null;
    memoryInlineSelected = null;
    memoryInlinePhotoTarget = { row, col };
    memoryInlineRender();
    const input = document.getElementById('memoryInlinePhotoInput');
    if (input) input.click();
  }
}

function memoryInlineGrow(row, col, mode) {
  if (!memoryInlineDoc) return;
  const rowData = memoryInlineDoc.rows[row];
  if (!rowData || !rowData.cells[col]) return;
  if (mode === 'row') {
    memoryInlineDoc.rows.splice(row + 1, 0, { cells: [memoryEmptyCell()] });
  } else {
    rowData.cells.splice(col + 1, 0, memoryEmptyCell());
  }
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineRender();
}

function memoryInlineClearCell(row, col) {
  if (!memoryInlineDoc) return;
  const rowData = memoryInlineDoc.rows[row];
  if (!rowData) return;
  rowData.cells[col] = memoryEmptyCell();
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineRender();
}

function memoryInlineDeleteCell(row, col) {
  if (!memoryInlineDoc || !Array.isArray(memoryInlineDoc.rows)) return;
  const rowData = memoryInlineDoc.rows[row];
  if (!rowData || !Array.isArray(rowData.cells) || !rowData.cells[col]) return;
  rowData.cells.splice(col, 1);
  if (!rowData.cells.length) memoryInlineDoc.rows.splice(row, 1);
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineActiveText = null;
  memoryInlineRender();
}

function memoryInlineAddPhoto(row, col) {
  const cell = memoryInlineDoc && memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
  if (!cell || !cell.photos || cell.photos.length >= 3) return;
  memoryInlinePhotoTarget = { row, col };
  const input = document.getElementById('memoryInlinePhotoInput');
  if (input) input.click();
}

function memoryInlineReceivePhoto(dataUrl) {
  if (!dataUrl || !memoryInlineDoc || !memoryInlinePhotoTarget) return;
  const { row, col } = memoryInlinePhotoTarget;
  const rowData = memoryInlineDoc.rows[row];
  if (!rowData || !rowData.cells[col]) return;
  const cell = rowData.cells[col];
  if (cell.type !== 'photo') rowData.cells[col] = { type: 'photo', photos: [] };
  const photos = rowData.cells[col].photos;
  if (photos.length >= 3) return;
  const count = photos.length;
  photos.push(memoryNormalizePhoto({
    src: dataUrl,
    origSrc: dataUrl,
    x: count === 0 ? 0 : (count === 1 ? 50 : 33),
    y: 0,
    w: count === 0 ? 100 : (count === 1 ? 50 : 34),
    h: 100,
    zoom: 1,
    rotate: 0,
    frame: 'none',
    shadow: false
  }, count, count + 1));
  memoryInlineSelected = { row, col, index: photos.length - 1 };
  memoryInlinePhotoTarget = null;
  memoryInlineRender();
}

function memoryInlineReadImage(file) {
  if (!file || !/^image\//.test(file.type)) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const longest = Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
      // 大图多压一点，避免回忆录塞满 localStorage。
      const max = longest > 3000 ? 1400 : (longest > 2000 ? 1600 : 1800);
      const scale = Math.min(1, max / longest);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const sizeMb = (file.size || 0) / (1024 * 1024);
      const quality = sizeMb > 8 ? 0.74 : (sizeMb > 4 ? 0.80 : 0.86);
      memoryInlineReceivePhoto(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function memoryEditorReceivePhoto(dataUrl) {
  memoryInlineReceivePhoto(dataUrl);
}

function memoryInlinePhotoFrameCycle() {
  const photo = memorySelectedPhoto();
  if (!photo) return;
  const order = ['none', 'white', 'shadow', 'whiteShadow'];
  photo.frame = order[(order.indexOf(photo.frame) + 1) % order.length];
  memoryInlineRender();
}

function memoryInlineDeletePhoto() {
  if (!memoryInlineDoc || !memoryInlineSelected) return;
  const { row, col, index } = memoryInlineSelected;
  const cell = memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
  if (!cell || !cell.photos) return;
  cell.photos.splice(index, 1);
  memoryInlineSelected = null;
  memoryInlineRender();
}

function memoryInlineSetPaper(paper) {
  if (!memoryInlineDoc) return;
  memoryInlineDoc.paper = paper;
  memoryInlineRender();
}

function memoryInlineRestoreRange(textEl) {
  if (!textEl) return false;
  textEl.focus();
  if (!memoryInlineSavedRange) return false;
  try {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(memoryInlineSavedRange);
    return true;
  } catch (e) {
    return false;
  }
}

function memoryInlineStoreTextEl(el) {
  if (!el) return;
  const key = String(el.dataset.cellText || '');
  if (key.startsWith('sticker-')) {
    const index = Number(key.slice(8));
    const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
    if (sticker && sticker.html != null) sticker.html = el.innerHTML;
    return;
  }
  const hit = memoryInlineCellAt(key);
  if (hit && hit.cell.type === 'text') hit.cell.html = el.innerHTML;
}

function memoryInlineUpdateTextDoc() {
  if (!memoryInlineActiveText) return;
  memoryInlineStoreTextEl(memoryInlineActiveText);
}

function memoryInlineHasTextSelection(el) {
  const sel = window.getSelection();
  return !!(el && sel && sel.rangeCount && !sel.isCollapsed && el.contains(sel.anchorNode));
}

function memoryInlineSelectWholeText(el) {
  if (!el) return false;
  el.focus();
  const sel = window.getSelection();
  if (!sel) return false;
  const range = document.createRange();
  range.selectNodeContents(el);
  sel.removeAllRanges();
  sel.addRange(range);
  memoryInlineSavedRange = range.cloneRange();
  return true;
}

function memoryInlineApplyFormat(command) {
  const el = memoryInlineActiveText;
  if (!el) return;
  memoryInlineRestoreRange(el);
  // 手机上很难精准拖选：没有选区时，把整格文字当作选中。
  if (!memoryInlineHasTextSelection(el)) memoryInlineSelectWholeText(el);
  if (command === 'wavy' || command === 'line') {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const span = document.createElement('span');
    span.className = command === 'wavy' ? 'mj-wavy' : 'mj-line';
    span.style.setProperty('--mj-mark', command === 'wavy' ? memoryInlineColors.wavy : memoryInlineColors.line);
    span.appendChild(range.extractContents());
    range.insertNode(span);
    memoryInlineUpdateTextDoc();
    return;
  }
  if (command === 'highlight') {
    document.execCommand('hiliteColor', false, memoryInlineColors.highlight);
  } else {
    document.execCommand(command, false, null);
  }
  memoryInlineUpdateTextDoc();
}

function memoryInlineApplyColor(kind) {
  const el = memoryInlineActiveText;
  if (!el) return;
  memoryInlineRestoreRange(el);
  if (!memoryInlineHasTextSelection(el)) memoryInlineSelectWholeText(el);
  if (kind === 'ink') document.execCommand('foreColor', false, memoryInlineColors.ink);
  else if (kind === 'highlight') document.execCommand('hiliteColor', false, memoryInlineColors.highlight);
  else return;
  memoryInlineUpdateTextDoc();
}

function memoryInlineApplySize(size) {
  const el = memoryInlineActiveText;
  if (!el || !size) return;
  memoryInlineRestoreRange(el);
  if (!memoryInlineHasTextSelection(el)) memoryInlineSelectWholeText(el);
  document.execCommand('fontSize', false, size);
  memoryInlineUpdateTextDoc();
}

function memoryInlineApplyFont(fontKey) {
  const stack = MEMORY_FONT_STACKS[fontKey];
  if (!stack) return;
  const el = memoryInlineActiveText;
  // 有正在编辑的文字格：选不选中都先作用到这一格，避免手机端选不中文字导致无效。
  if (el) {
    memoryInlineRestoreRange(el);
    if (!memoryInlineHasTextSelection(el)) memoryInlineSelectWholeText(el);
    document.execCommand('fontName', false, stack);
    memoryInlineUpdateTextDoc();
    return;
  }
  // 没有正在编辑的文字格：改整页默认字体。
  if (!memoryInlineDoc) return;
  memoryInlineDoc.bodyFont = fontKey;
  memoryInlineRender();
}

function memoryFragmentTextLines(fragment) {
  let out = '';
  const walk = node => {
    if (!node) return;
    if (node.nodeType === 3) { out += node.nodeValue || ''; return; }
    if (node.nodeName === 'BR') { out += '\n'; return; }
    const block = /^(DIV|P|LI)$/.test(node.nodeName);
    Array.from(node.childNodes || []).forEach(walk);
    if (block) out += '\n';
  };
  Array.from(fragment.childNodes || []).forEach(walk);
  return out.split(/\n/).map(line => line.replace(/ /g, ' '));
}

function memoryInlineInsertCheck(shape) {
  const el = memoryInlineActiveText;
  if (!el) return;
  memoryInlineRestoreRange(el);
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const makeBox = () => {
    const box = document.createElement('span');
    box.className = 'mj-check-box ' + (shape === 'circle' ? 'circle' : '');
    box.dataset.checkToggle = '1';
    box.contentEditable = 'false';
    return box;
  };
  if (range.collapsed) {
    const box = makeBox();
    const space = document.createTextNode(' ');
    range.insertNode(space);
    range.insertNode(box);
    const caret = document.createRange();
    caret.setStartAfter(space);
    caret.collapse(true);
    sel.removeAllRanges();
    sel.addRange(caret);
    memoryInlineUpdateTextDoc();
    return;
  }
  const lines = memoryFragmentTextLines(range.cloneContents())
    .filter((line, i, arr) => line.trim() || i < arr.length - 1);
  if (!lines.length) lines.push('');
  const frag = document.createDocumentFragment();
  lines.forEach(line => {
    const row = document.createElement('div');
    row.className = 'mj-check-row';
    row.appendChild(makeBox());
    const text = document.createElement('span');
    text.className = 'mj-check-text';
    text.textContent = line || ' ';
    row.appendChild(text);
    frag.appendChild(row);
  });
  range.deleteContents();
  range.insertNode(frag);
  memoryInlineUpdateTextDoc();
}

function memoryInlineToggleCheck(box) {
  if (!box) return;
  box.classList.toggle('checked');
  const pageEl = box.closest('[data-mem-page-id]');
  const cellEl = box.closest('[data-cell]');
  const textEl = box.closest('.memory-sheet-text');
  if (!pageEl || !cellEl || !textEl) return;
  const editing = !!memoryInlineDoc && memoryInlineEditingId === pageEl.dataset.memPageId;
  if (editing) {
    const hit = memoryInlineCellAt(textEl.dataset.cellText);
    if (hit && hit.cell.type === 'text') hit.cell.html = textEl.innerHTML;
    return;
  }
  const parts = cellEl.dataset.cell.split('-').map(Number);
  const entry = memoryBookEntries().find(x => x.id === pageEl.dataset.memPageId);
  if (!entry) return;
  const page = memoryNormalizePage(entry.page || {});
  const cell = page.rows[parts[0]] && page.rows[parts[0]].cells[parts[1]];
  if (!cell || cell.type !== 'text') return;
  cell.html = textEl.innerHTML;
  memoryBookSave(memoryBookEntries().map(x => x.id === entry.id ? Object.assign({}, x, { page }) : x));
}

function memoryInlineSetPaperStyle(style) {
  if (!memoryInlineDoc) return;
  memoryInlineDoc.paperStyle = MEMORY_PAPER_STYLES[style] ? style : 'plain';
  memoryInlineRender();
}

function memoryInlineSetFont(which, font) {
  if (!memoryInlineDoc || !MEMORY_FONT_STACKS[font]) return;
  memoryInlineDoc[which === 'title' ? 'titleFont' : 'bodyFont'] = font;
  memoryInlineRender();
}

function memoryInlineSetWeather(value) {
  if (!memoryInlineDoc) return;
  memoryInlineWeatherOpen = false;
  memoryInlineDoc.weather = value || '';
  memoryInlineRender();
}

function memoryInlineBindRotate(handle) {
  if (!handle) return;
  handle.onpointerdown = e => {
    e.preventDefault();
    e.stopPropagation();
    const parts = handle.dataset.photoRotateHandle.split('-').map(Number);
    if (parts.length !== 3) return;
    const row = parts[0], col = parts[1], index = parts[2];
    const cell = memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
    const photo = cell && cell.photos && cell.photos[index];
    const item = handle.closest('[data-photo-item]');
    if (!photo || !item || photo.locked) return;
    const startX = e.clientX;
    const startRotate = photo.rotate || 0;
    const move = ev => {
      photo.rotate = Math.max(-180, Math.min(180, startRotate + (ev.clientX - startX) * 0.7));
      item.style.transform = `rotate(${photo.rotate}deg)`;
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      memoryInlineUpdateToolbar();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  };
}

function memoryInlinePhotoDrag(root) {
  if (!memoryInlineDoc) return;
  root.querySelectorAll('[data-photo-item]').forEach(el => {
    el.onpointerdown = e => {
      if (!memoryInlineEditingId) return;
      if (e.target.closest('[data-photo-resize]') || e.target.closest('[data-photo-rotate-handle]')) return;
      const parts = el.dataset.photoItem.split('-').map(Number);
      if (parts.length !== 3) return;
      const row = parts[0], col = parts[1], index = parts[2];
      const cell = memoryInlineDoc.rows[row] && memoryInlineDoc.rows[row].cells[col];
      const photo = cell && cell.photos && cell.photos[index];
      const box = el.closest('.memory-sheet-cell');
      if (!photo || !box || photo.locked) return;
      e.preventDefault();
      memoryInlineSelectPhoto(row, col, index);
      const rect = box.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const ox = photo.x, oy = photo.y;
      let moved = false;
      const move = ev => {
        const dx = (ev.clientX - startX) / Math.max(1, rect.width) * 100;
        const dy = (ev.clientY - startY) / Math.max(1, rect.height) * 100;
        if (Math.abs(dx) + Math.abs(dy) > 0.4) moved = true;
        photo.x = Math.max(-photo.w / 2, Math.min(100 - photo.w / 2, ox + dx));
        photo.y = Math.max(-photo.h / 2, Math.min(100 - photo.h / 2, oy + dy));
        el.style.left = photo.x + '%';
        el.style.top = photo.y + '%';
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        if (!moved) memoryInlineSelectPhoto(row, col, index);
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    };
    el.ondblclick = e => {
      if (!memoryInlineEditingId || typeof openPhotoEditor !== 'function') return;
      e.preventDefault();
      e.stopPropagation();
      const parts = el.dataset.photoItem.split('-').map(Number);
      if (parts.length !== 3) return;
      const cell = memoryInlineDoc.rows[parts[0]] && memoryInlineDoc.rows[parts[0]].cells[parts[1]];
      const photo = cell && cell.photos && cell.photos[parts[2]];
      if (!photo || !photo.src) return;
      memoryInlineSelectPhoto(parts[0], parts[1], parts[2]);
      fetch(photo.origSrc || photo.src).then(res => res.blob()).then(blob => {
        const file = new File([blob], 'memory-photo.jpg', { type: blob.type || 'image/jpeg' });
        openPhotoEditor(file, dataUrl => {
          photo.src = dataUrl;
          memoryInlineRender();
        }, 4 / 3, { title: '重新裁剪照片' });
      }).catch(() => {});
    };
  });
  root.querySelectorAll('[data-photo-resize]').forEach(memoryInlineBindResize);
  root.querySelectorAll('[data-photo-rotate-handle]').forEach(memoryInlineBindRotate);
}

function memoryInlineHandleClick(e) {
  const target = e.target;
  const edit = target.closest('[data-mem-page-edit]');
  if (edit) { memoryInlineStart(edit.dataset.memPageEdit); return; }
  if (target.closest('[data-layer-toggle]')) {
    memoryLayerPanelOpen = !memoryLayerPanelOpen;
    memoryInlineRender();
    return;
  }
  const layerLock = target.closest('[data-layer-lock]');
  if (layerLock) {
    const obj = memoryLayerTarget(layerLock.dataset.layerLock);
    if (obj) { obj.locked = !obj.locked; memoryInlineRender(); }
    return;
  }
  const layerEye = target.closest('[data-layer-eye]');
  if (layerEye) {
    const key = layerEye.dataset.layerEye || '';
    if (key.startsWith('sticker-')) {
      const index = Number(key.slice(8));
      const sticker = memoryInlineDoc && memoryInlineDoc.stickers && memoryInlineDoc.stickers[index];
      if (sticker) { sticker.hidden = !sticker.hidden; memoryInlineRender(); }
    } else if (key.startsWith('photo-')) {
      const parts = key.split('-').map(Number);
      const cell = memoryInlineDoc && memoryInlineDoc.rows[parts[1]] && memoryInlineDoc.rows[parts[1]].cells[parts[2]];
      const photo = cell && cell.photos && cell.photos[parts[3]];
      if (photo) { photo.hidden = !photo.hidden; memoryInlineRender(); }
    } else if (key.startsWith('text-')) {
      const parts = key.split('-').map(Number);
      const cell = memoryInlineDoc && memoryInlineDoc.rows[parts[1]] && memoryInlineDoc.rows[parts[1]].cells[parts[2]];
      if (cell) { cell.hidden = !cell.hidden; memoryInlineRender(); }
    }
    return;
  }
  const layerSelect = target.closest('[data-layer-select]');
  if (layerSelect && !target.closest('[data-layer-eye]')) {
    const key = layerSelect.dataset.layerSelect || '';
    if (key.startsWith('sticker-')) {
      memoryInlineSelectSticker(Number(key.slice(8)));
    } else if (key.startsWith('photo-')) {
      const parts = key.split('-').map(Number);
      memoryInlineSelectPhoto(parts[1], parts[2], parts[3]);
    } else if (key.startsWith('text-')) {
      const parts = key.split('-').map(Number);
      const text = document.querySelector(`[data-cell-text="${parts[1]}-${parts[2]}"]`);
      if (text) {
        memoryInlineActiveText = text;
        text.focus();
      }
    }
    return;
  }
  if (target.closest('[data-mem-undo]')) { memoryUndo(); return; }
  if (target.closest('[data-mem-redo]')) { memoryRedo(); return; }
  if (target.closest('[data-mem-inline-save]')) { memoryInlineSave(); return; }
  if (target.closest('[data-mem-inline-cancel]')) { memoryInlineCancel(); return; }
  if (target.closest('[data-mem-inline-layout]')) { openMemoryLayoutPicker('change'); return; }
  if (target.closest('[data-memory-paper-toggle]')) {
    memoryInlinePaperOpen = !memoryInlinePaperOpen;
    memoryInlineUpdateToolbar();
    return;
  }
  if (target.closest('[data-page-weather-open]')) {
    memoryInlineWeatherOpen = !memoryInlineWeatherOpen;
    memoryInlineRender();
    return;
  }
  const weatherSet = target.closest('[data-page-weather-set]');
  if (weatherSet) {
    memoryInlineWeatherOpen = false;
    memoryInlineSetWeather(weatherSet.dataset.pageWeatherSet || '');
    return;
  }
  if (target.closest('[data-page-weather-clear]')) {
    memoryInlineWeatherOpen = false;
    memoryInlineSetWeather('');
    return;
  }
  if (target.closest('[data-inline-asset-add]')) {
    if (typeof openDecorAssetPicker !== 'function') return;
    openDecorAssetPicker({
      allowNone: false,
      onPick: asset => {
        if (asset) memoryAddCustomSticker(asset.src, { w: asset.memoryW });
      }
    });
    return;
  }
  if (target.closest('[data-inline-text-add]')) { memoryAddTextSticker(); return; }
  if (target.closest('[data-inline-sticker-add]')) {
    const input = document.getElementById('memoryCustomStickerInput');
    if (input) input.click();
    return;
  }
  if (target.closest('[data-inline-draw]')) { openMemoryDraw(); return; }
  const customSticker = target.closest('[data-custom-sticker]');
  if (customSticker) {
    memoryInlineSelectSticker(Number(customSticker.dataset.customSticker));
    return;
  }
  const stickerFlip = target.closest('[data-sticker-flip]');
  if (stickerFlip) {
    const s = memorySelectedSticker();
    if (s) { s.flip = !s.flip; memoryInlineRender(); }
    return;
  }
  const stickerLayer = target.closest('[data-sticker-layer]');
  if (stickerLayer) { memoryStickerMoveLayer(stickerLayer.dataset.stickerLayer); return; }
  if (target.closest('[data-sticker-copy]')) { memoryStickerCopy(); return; }
  if (target.closest('[data-sticker-glow]')) {
    const sticker = memorySelectedSticker();
    if (sticker) { sticker.glow = !sticker.glow; memoryInlineRender(); }
    return;
  }
  const stickerCenter = target.closest('[data-sticker-center]');
  if (stickerCenter) {
    const s = memorySelectedSticker();
    if (s) { s.x = 50; s.y = 50; memoryInlineSyncSticker(); }
    return;
  }
  const stickerDelete = target.closest('[data-sticker-delete]');
  if (stickerDelete) {
    if (memoryInlineStickerSelected != null && memoryInlineDoc) {
      memoryInlineDoc.stickers.splice(memoryInlineStickerSelected, 1);
      memoryInlineStickerSelected = null;
      memoryInlineRender();
    }
    return;
  }
  if (target.closest('[data-mem-inline-tools]')) {
    memoryToggleTools();
    return;
  }
  if (target.closest('[data-mem-inline-more]')) {
    memoryInlineExtraOpen = !memoryInlineExtraOpen;
    memoryInlineUpdateToolbar();
    return;
  }
  const checkBox = target.closest('.mj-check-box');
  if (checkBox) {
    e.preventDefault();
    memoryInlineToggleCheck(checkBox);
    return;
  }
  const checkBtn = target.closest('[data-inline-check]');
  if (checkBtn) { memoryInlineInsertCheck(checkBtn.dataset.inlineCheck); return; }

  const menuBtn = target.closest('[data-cell-menu]');
  if (menuBtn) {
    const hit = memoryInlineCellAt(menuBtn.dataset.cellMenu);
    if (hit) memoryInlineOpenMenu(hit.row, hit.col, '');
    return;
  }
  const addBtn = target.closest('[data-cell-add]');
  if (addBtn) {
    const hit = memoryInlineCellAt(addBtn.dataset.cellAdd);
    if (hit) memoryInlineOpenMenu(hit.row, hit.col, '');
    return;
  }
  const kindBtn = target.closest('[data-cell-kind]');
  if (kindBtn) {
    const parts = kindBtn.dataset.cellKind.split('-');
    memoryInlineSetCellKind(Number(parts[0]), Number(parts[1]), parts[2]);
    return;
  }
  const growBtn = target.closest('[data-cell-grow]');
  if (growBtn) {
    const parts = growBtn.dataset.cellGrow.split('-');
    memoryInlineGrow(Number(parts[0]), Number(parts[1]), parts[2]);
    return;
  }
  const backBtn = target.closest('[data-cell-menu-back]');
  if (backBtn) {
    const hit = memoryInlineCellAt(backBtn.dataset.cellMenuBack);
    if (hit) memoryInlineOpenMenu(hit.row, hit.col, '');
    return;
  }
  const deleteCellBtn = target.closest('[data-cell-delete]');
  if (deleteCellBtn) {
    const hit = memoryInlineCellAt(deleteCellBtn.dataset.cellDelete);
    if (hit) memoryInlineDeleteCell(hit.row, hit.col);
    return;
  }
  const cancelBtn = target.closest('[data-cell-menu-cancel]');
  if (cancelBtn) {
    memoryInlineMenu = null;
    memoryInlineRender();
    return;
  }
  const clearBtn = target.closest('[data-cell-clear]');
  if (clearBtn) {
    const hit = memoryInlineCellAt(clearBtn.dataset.cellClear);
    if (hit) memoryInlineClearCell(hit.row, hit.col);
    return;
  }
  const addPhoto = target.closest('[data-photo-add]');
  if (addPhoto) {
    const hit = memoryInlineCellAt(addPhoto.dataset.photoAdd);
    if (hit) memoryInlineAddPhoto(hit.row, hit.col);
    return;
  }
  const deletePhoto = target.closest('[data-photo-delete]');
  if (deletePhoto) { memoryInlineDeletePhoto(); return; }
  const photoLayer = target.closest('[data-photo-layer]');
  if (photoLayer) { memoryPhotoMoveLayer(photoLayer.dataset.photoLayer); return; }
  if (target.closest('[data-photo-copy]')) { memoryPhotoCopy(); return; }
  if (target.closest('[data-photo-glow]')) {
    const photo = memorySelectedPhoto();
    if (photo) { photo.glow = !photo.glow; memoryInlineRender(); }
    return;
  }
  const frameCycle = target.closest('[data-photo-frame-cycle]');
  if (frameCycle) { memoryInlinePhotoFrameCycle(); return; }
  const shadowBtn = target.closest('[data-photo-shadow]');
  if (shadowBtn) {
    const photo = memorySelectedPhoto();
    if (!photo) return;
    photo.shadow = !photo.shadow;
    memoryInlineRender();
    return;
  }
  const centerBtn = target.closest('[data-photo-center]');
  if (centerBtn) {
    const photo = memorySelectedPhoto();
    if (!photo) return;
    photo.x = (100 - photo.w) / 2;
    photo.y = (100 - photo.h) / 2;
    memoryInlineSyncPhoto();
    return;
  }
  const paperBtn = target.closest('[data-paper-inline]');
  if (paperBtn) { memoryInlineSetPaper(paperBtn.dataset.paperInline); return; }
  const formatBtn = target.closest('[data-inline-format]');
  if (formatBtn) { memoryInlineApplyFormat(formatBtn.dataset.inlineFormat); return; }
  // 点虚线框以外：退出当前贴纸/文字图层，方便马上导入下一张。
  const page = target.closest('.memory-sheet-page');
  if (page && !target.closest('[data-custom-sticker]') && !target.closest('[data-cell-text]') && !target.closest('.memory-inline-toolbar') && !target.closest('.memory-layer-panel')) {
    if (memoryInlineStickerSelected != null || memoryInlineSelected) {
      memoryInlineStickerSelected = null;
      memoryInlineSelected = null;
      memoryInlineActiveText = null;
      document.querySelectorAll('.memory-collage-item.is-selected').forEach(el => el.classList.remove('is-selected'));
      memoryInlineClearStickerSelection();
      memoryInlineUpdateToolbar();
    }
  }
}

function memoryInlineHandleInput(e) {
  const text = e.target.closest('[data-cell-text]');
  if (text) {
    memoryInlineStoreTextEl(text);
    memoryUndoCaptureSoon();
    memorySaveDraftSoon();
    return;
  }
  const stickerGlow = e.target.closest('[data-sticker-glow-color]');
  if (stickerGlow) {
    const s = memorySelectedSticker();
    if (s) { s.glowColor = stickerGlow.value; memoryInlineSyncSticker(); memorySaveDraftSoon(); }
    return;
  }
  const photoGlow = e.target.closest('[data-photo-glow-color]');
  if (photoGlow) {
    const photo = memorySelectedPhoto();
    if (photo) { photo.glowColor = photoGlow.value; memoryInlineSyncPhoto(); memorySaveDraftSoon(); }
    return;
  }
  const stickerRange = e.target.closest('[data-sticker-prop]');
  if (stickerRange) {
    const s = memorySelectedSticker();
    if (!s) return;
    s[stickerRange.dataset.stickerProp] = Number(stickerRange.value);
    memoryInlineSyncSticker();
    memoryUndoCaptureSoon();
    memorySaveDraftSoon();
    return;
  }
  const range = e.target.closest('[data-photo-prop]');
  if (range) {
    const photo = memorySelectedPhoto();
    if (!photo) return;
    const prop = range.dataset.photoProp;
    if (prop === 'size') {
      const newW = Math.max(10, Math.min(180, Number(range.value) || photo.w));
      const ratio = newW / Math.max(1, photo.w);
      const cx = photo.x + photo.w / 2;
      const cy = photo.y + photo.h / 2;
      photo.w = newW;
      photo.h = Math.max(10, Math.min(220, photo.h * ratio));
      photo.x = Math.max(-photo.w / 2, Math.min(100 - photo.w / 2, cx - photo.w / 2));
      photo.y = Math.max(-photo.h / 2, Math.min(100 - photo.h / 2, cy - photo.h / 2));
    } else {
      photo[prop] = Number(range.value);
    }
    memoryInlineSyncPhoto();
    memoryUndoCaptureSoon();
    memorySaveDraftSoon();
  }
}

function memoryInlineHandleChange(e) {
  const color = e.target.closest('[data-inline-color]');
  if (color) {
    const kind = color.dataset.inlineColor;
    memoryInlineColors[kind] = color.value;
    if (kind === 'ink' || kind === 'highlight') memoryInlineApplyColor(kind);
    return;
  }
  const size = e.target.closest('[data-inline-size]');
  if (size) { memoryInlineApplySize(size.value); return; }
  const font = e.target.closest('[data-inline-font]');
  if (font) { memoryInlineApplyFont(font.value); return; }
  const paperStyle = e.target.closest('[data-paper-style]');
  if (paperStyle) { memoryInlineSetPaperStyle(paperStyle.value); return; }
  const stickerBlend = e.target.closest('[data-sticker-blend]');
  if (stickerBlend) {
    const sticker = memorySelectedSticker();
    if (sticker) { sticker.blend = stickerBlend.value; memoryInlineRender(); }
    return;
  }
  const photoBlend = e.target.closest('[data-photo-blend]');
  if (photoBlend) {
    const photo = memorySelectedPhoto();
    if (photo) { photo.blend = photoBlend.value; memoryInlineRender(); }
    return;
  }
}

function memoryPageBindEntries(root) {
  if (!root) return;
  root.onclick = memoryInlineHandleClick;
  root.oninput = memoryInlineHandleInput;
  root.onchange = memoryInlineHandleChange;
  root.onfocusin = e => {
    const text = e.target.closest('[data-cell-text]');
    if (text) {
      memoryInlineActiveText = text;
      const key = String(text.dataset.cellText || '');
      if (key.startsWith('sticker-')) {
        memoryInlineSelectSticker(Number(key.slice(8)));
        return;
      }
      if (memoryInlineSelected || memoryInlineStickerSelected != null) {
        memoryInlineSelected = null;
        memoryInlineStickerSelected = null;
        document.querySelectorAll('.memory-collage-item.is-selected').forEach(el => el.classList.remove('is-selected'));
        memoryInlineClearStickerSelection();
        memoryInlineUpdateToolbar();
      }
    }
  };
  memoryInlinePhotoDrag(root);
  memoryInlineBindStickers(root);
  memoryLayerBindDrag(root);
}

function memoryPageEntryHtml(item) {
  const page = memoryNormalizePage(item.page || {});
  const first = page.rows[0] && page.rows[0].cells[0];
  const preview = first && first.type === 'photo' && first.photos && first.photos[0]
    ? `<div class="memory-page-mini"><i style="background-image:url('${first.photos[0].src}')"></i></div>`
    : '';
  return `<article class="memory-notes-entry kind-page" data-mem-id="${calEscape(item.id)}">
    <div class="memory-notes-stamp"><span>${memoryPageDateLabel(item.date)}</span><span class="memory-notes-entry-icon">✎</span></div>
    ${preview}
    <div class="memory-notes-entry-foot">
      <button type="button" data-mem-page-edit="${calEscape(item.id)}">编辑</button>
      <button type="button" data-mem-del="${calEscape(item.id)}">移出</button>
    </div>
  </article>`;
}

(function bindMemoryEditor() {
  document.addEventListener('keydown', e => {
    if (!memoryInlineEditingId || !(e.ctrlKey || e.metaKey)) return;
    if (document.querySelector('.modal.show')) return;
    const key = String(e.key || '').toLowerCase();
    if (key === 'z') {
      e.preventDefault();
      if (e.shiftKey) memoryRedo();
      else memoryUndo();
    } else if (key === 'y') {
      e.preventDefault();
      memoryRedo();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (!memoryInlineWeatherOpen) return;
    if (e.target.closest && e.target.closest('.memory-weather-wrap')) return;
    memoryInlineWeatherOpen = false;
    const menu = document.querySelector('.memory-weather-menu');
    if (menu) menu.remove();
  }, true);
  document.addEventListener('focusin', e => {
    const text = e.target.closest && e.target.closest('[data-cell-text]');
    if (!text) return;
    memoryInlineActiveText = text;
    if (memoryInlineSelected) {
      memoryInlineSelected = null;
      document.querySelectorAll('.memory-collage-item.is-selected').forEach(el => el.classList.remove('is-selected'));
      memoryInlineUpdateToolbar();
    }
  });
  document.addEventListener('selectionchange', () => {
    if (!memoryInlineActiveText) return;
    const sel = window.getSelection();
    // 只保存真正的文字选区；点工具按钮造成的折叠光标不能覆盖它。
    if (sel && sel.rangeCount && !sel.isCollapsed && memoryInlineActiveText.contains(sel.anchorNode)) {
      memoryInlineSavedRange = sel.getRangeAt(0).cloneRange();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.memory-inline-toolbar') || !memoryInlineActiveText) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount && memoryInlineActiveText.contains(sel.anchorNode)) {
      memoryInlineSavedRange = sel.getRangeAt(0).cloneRange();
    }
  }, true);
  const layoutClose = document.getElementById('memoryLayoutClose');
  if (layoutClose) layoutClose.onclick = closeMemoryLayoutPicker;
  document.querySelectorAll('[data-memory-layout]').forEach(btn => {
    btn.onclick = () => memoryCreatePage(btn.dataset.memoryLayout);
  });
  const layoutModal = document.getElementById('memoryLayoutModal');
  if (layoutModal) layoutModal.onclick = e => { if (e.target === layoutModal) closeMemoryLayoutPicker(); };
  const toolsToggle = document.getElementById('memoryToolsToggle');
  if (toolsToggle) toolsToggle.onclick = memoryToggleTools;
  const photoInput = document.getElementById('memoryInlinePhotoInput');
  if (photoInput) {
    photoInput.onchange = () => {
      const file = photoInput.files && photoInput.files[0];
      if (file) memoryInlineReadImage(file);
      photoInput.value = '';
    };
  }
  const stickerInput = document.getElementById('memoryCustomStickerInput');
  if (stickerInput) {
    stickerInput.onchange = () => {
      Array.from(stickerInput.files || []).forEach(file => memoryInlineReadSticker(file));
      stickerInput.value = '';
    };
  }
  const drawModal = document.getElementById('memoryDrawModal');
  const drawCanvas = document.getElementById('memoryDrawCanvas');
  const drawClose = document.getElementById('memoryDrawClose');
  const drawCancel = document.getElementById('memoryDrawCancel');
  const drawSave = document.getElementById('memoryDrawSave');
  const drawClearBtn = document.getElementById('memoryDrawClear');
  const drawUndoBtn = document.getElementById('memoryDrawUndo');
  const drawRedoBtn = document.getElementById('memoryDrawRedo');
  const drawEraserBtn = document.getElementById('memoryDrawEraser');
  if (drawClose) drawClose.onclick = closeMemoryDraw;
  if (drawCancel) drawCancel.onclick = closeMemoryDraw;
  if (drawSave) drawSave.onclick = memoryDrawSave;
  if (drawClearBtn) drawClearBtn.onclick = () => memoryDrawClear(false);
  if (drawUndoBtn) drawUndoBtn.onclick = memoryDrawUndo;
  if (drawRedoBtn) drawRedoBtn.onclick = memoryDrawRedo;
  if (drawEraserBtn) drawEraserBtn.onclick = () => {
    memoryDrawErase = !memoryDrawErase;
    drawEraserBtn.classList.toggle('active', memoryDrawErase);
  };
  if (drawModal) drawModal.onclick = e => { if (e.target === drawModal) closeMemoryDraw(); };
  if (drawCanvas) {
    let drawing = false;
    const pointers = new Map();
    let pinchStartDist = 0;
    let pinchStartScale = 1;
    const distance = () => {
      const list = Array.from(pointers.values());
      if (list.length < 2) return 0;
      return Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
    };
    const pos = e => {
      const r = drawCanvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / Math.max(1, r.width) * drawCanvas.width,
        y: (e.clientY - r.top) / Math.max(1, r.height) * drawCanvas.height
      };
    };
    drawCanvas.addEventListener('pointerdown', e => {
      const ctx = memoryDrawContext();
      if (!ctx) return;
      e.preventDefault();
      try { drawCanvas.setPointerCapture(e.pointerId); } catch (err) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        drawing = false;
        pinchStartDist = distance();
        pinchStartScale = memoryDrawScale;
        return;
      }
      if (pointers.size > 2) return;
      drawing = true;
      const p = pos(e);
      const size = Number(document.getElementById('memoryDrawSize').value) || 8;
      const color = document.getElementById('memoryDrawColor').value || '#9b6b6b';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size;
      ctx.globalCompositeOperation = memoryDrawErase ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    drawCanvas.addEventListener('pointermove', e => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && pinchStartDist) {
        const next = Math.max(1, Math.min(3, pinchStartScale * distance() / pinchStartDist));
        memoryDrawScale = next;
        drawCanvas.style.transform = `scale(${next})`;
        return;
      }
      if (!drawing) return;
      const ctx = memoryDrawContext();
      if (!ctx) return;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    const end = e => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStartDist = 0;
      if (drawing) memoryDrawPush();
      drawing = false;
    };
    drawCanvas.addEventListener('pointerup', end);
    drawCanvas.addEventListener('pointercancel', end);
    drawCanvas.addEventListener('wheel', e => {
      e.preventDefault();
      memoryDrawScale = Math.max(1, Math.min(3, memoryDrawScale + (e.deltaY < 0 ? .15 : -.15)));
      drawCanvas.style.transform = `scale(${memoryDrawScale})`;
    }, { passive: false });
  }
  const editorCancel = document.getElementById('memoryEditorCancel');
  if (editorCancel) editorCancel.onclick = memoryInlineCancel;
  const editorSave = document.getElementById('memoryEditorSave');
  if (editorSave) editorSave.onclick = memoryInlineSave;
})();

setInterval(() => {
  if (memoryInlineEditingId) memoryUndoCapture();
}, 1000);
setInterval(() => {
  if (memoryInlineEditingId) memorySaveDraftNow();
}, 5000);
window.addEventListener('beforeunload', memorySaveDraftNow);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) memorySaveDraftNow();
});

window.openMemoryLayoutPicker = openMemoryLayoutPicker;
window.memoryPageViewerHtml = memoryPageViewerHtml;
window.memoryPageBindEntries = memoryPageBindEntries;
window.memoryEditorReceivePhoto = memoryEditorReceivePhoto;
window.memoryPageEntryHtml = memoryPageEntryHtml;
window.memoryPlayIntro = memoryPlayIntro;
window.memoryPrepareIntro = memoryPrepareIntro;
