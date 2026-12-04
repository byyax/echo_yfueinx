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
    shadow: !!p.shadow
  };
}

function memoryNormalizeCell(cell) {
  if (!cell) return memoryEmptyCell();
  if (cell.type === 'text') return { type: 'text', html: String(cell.html || '') };
  if (cell.type === 'photo') {
    const photos = Array.isArray(cell.photos) ? cell.photos : [];
    return { type: 'photo', photos: photos.slice(0, 3).map((p, i, arr) => memoryNormalizePhoto(p, i, arr.length)) };
  }
  return memoryEmptyCell();
}

function memoryNormalizePage(page) {
  const source = page || {};
  let rows = [];
  if (Array.isArray(source.rows) && source.rows.length) {
    rows = source.rows.map(row => ({ cells: (row.cells || []).map(memoryNormalizeCell) }));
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
  if (!rows.length) rows = memoryRowsFromLayout('text');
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
    stickers: Array.isArray(source.stickers) ? source.stickers : []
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
  memoryInlineMenu = null;
  memoryInlineSelected = null;
  memoryInlineStickerSelected = null;
  memoryInlineActiveText = null;
  memoryInlineSavedRange = null;
  memoryInlineToolsCollapsed = false;
  memoryInlineExtraOpen = false;
  memoryInlinePaperOpen = false;
  memoryInlineWeatherOpen = false;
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
  const cells = Array.from(diary.querySelectorAll('#memoryPageEntries .memory-sheet-cell'));
  cells.forEach((cell, index) => {
    cell.classList.remove('memory-intro-show');
    cell.classList.add('memory-intro-cell');
    cell.style.setProperty('--intro-delay', (520 + index * 90) + 'ms');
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

function memoryDraftClear() {
  if (memoryDraftTimer) {
    clearTimeout(memoryDraftTimer);
    memoryDraftTimer = null;
  }
  memoryDraftLast = '';
  try { localStorage.removeItem(MEMORY_DRAFT_KEY); } catch (e) {}
}

function memorySaveDraftNow() {
  if (!memoryInlineEditingId || !memoryInlineDoc) return;
  try {
    const payload = JSON.stringify({
      entryId: memoryInlineEditingId,
      page: memoryInlineDoc,
      savedAt: Date.now()
    });
    if (payload === memoryDraftLast) return;
    localStorage.setItem(MEMORY_DRAFT_KEY, payload);
    memoryDraftLast = payload;
  } catch (e) {
    // 图片太多写不下时不要打断编辑；正常点「完成」仍会保存到日历数据。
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
  try {
    const raw = localStorage.getItem(MEMORY_DRAFT_KEY);
    if (!raw) return null;
    const rec = JSON.parse(raw);
    if (!rec || !rec.entryId || !rec.page || typeof rec.page !== 'object') return null;
    return rec;
  } catch (e) {
    return null;
  }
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
    return `<div class="memory-sheet-row">
      <div class="memory-sheet-cells" style="grid-template-columns:repeat(${columns},minmax(0,1fr))">
        ${cells.map((cell, ci) => memorySheetCellHtml(cell, ri, ci, editing)).join('')}
      </div>
    </div>`;
  }).join('');
  const stickers = (page.stickers || []).map((s, i) => {
    if (!s) return '';
    if (s.src) {
      const selected = editing && memoryInlineStickerSelected === i;
      return `<div class="memory-custom-sticker${selected ? ' is-selected' : ''}" data-custom-sticker="${i}"
        data-sticker-layer="${i}" data-sticker-x="${s.x}" data-sticker-y="${s.y}"
        style="left:${s.x}%;top:${s.y}%;width:${s.w || 28}%;transform:translate(-50%,-50%) rotate(${s.rotate || 0}deg) scaleX(${s.flip ? -1 : 1})">
        <img src="${s.src}" alt="">
      </div>`;
    }
    return `<span class="mj-sticker" data-sticker-layer="${i}" data-sticker-x="${s.x}" data-sticker-y="${s.y}" style="left:${s.x}%;top:${s.y}%">${s.emoji || ''}</span>`;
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
  return `<div class="memory-sheet-page layout-${page.layout || 'custom'} paper-${page.paper || 'cream'}${editing ? ' is-editing' : ''}"
    data-mem-page-id="${calEscape(item.id)}" style="${memoryPageFontStyle(page)}">
    <div class="memory-sheet-date">
      <span class="memory-sheet-date-main">
        <span class="memory-sheet-date-text">${memoryPageDateDisplay(item.date, page)}</span>
        ${weatherControl}
      </span>
      <span class="memory-sheet-actions">${actions}</span>
    </div>
    <div class="memory-sheet-rows" style="grid-template-rows:repeat(${Math.max(1, rows.length)},minmax(0,1fr))">${rowsHtml}</div>
    ${toolbar}
    ${stickers}
  </div>`;
}

function memorySheetCellHtml(cell, row, col, editing) {
  const isMenu = editing && memoryInlineMenu && memoryInlineMenu.row === row && memoryInlineMenu.col === col;
  const common = `data-cell="${row}-${col}"`;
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
  return `<div class="memory-collage-item${frame}${shadow}${selected ? ' is-selected' : ''}"
    data-photo-item="${row}-${col}-${index}"
    style="left:${photo.x}%;top:${photo.y}%;width:${photo.w}%;height:${photo.h}%;transform:rotate(${photo.rotate || 0}deg);border-radius:${photo.radius || 0}px">
    <img src="${photo.src}" alt="">
    ${selected ? `<button type="button" class="memory-collage-resize" data-photo-resize="${row}-${col}-${index}" aria-label="调整大小"></button>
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
    <button type="button" data-cell-menu-cancel="${row}-${col}">取消</button>
  </div>`;
}

function memoryInlineToolbarHtml(page) {
  const photo = memorySelectedPhoto();
  const sticker = memorySelectedSticker();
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
    <button type="button" data-photo-delete>删掉这张</button>
  </div>` : '';
  const fontOptions = (selected) => MEMORY_FONT_ORDER.map(key =>
    `<option value="${key}"${selected === key ? ' selected' : ''}>${MEMORY_FONT_LABELS[key] || key}</option>`
  ).join('');
  const stickerRow = sticker ? `<div class="memory-inline-row memory-inline-sticker-row">
    <span>贴纸</span>
    <span>大小</span><input type="range" min="8" max="70" step="1" value="${Math.round(sticker.w || 28)}" data-sticker-prop="w">
    <span>旋转</span><input type="range" min="-180" max="180" step="1" value="${sticker.rotate || 0}" data-sticker-prop="rotate">
    <button type="button" data-sticker-flip>翻转</button>
    <button type="button" data-sticker-center>居中</button>
    <button type="button" data-inline-sticker-add>＋贴纸</button>
    <button type="button" data-inline-draw>画笔</button>
    <button type="button" data-sticker-delete>删掉</button>
  </div>` : '';
  const textTools = (photo || sticker) ? '' : `<div class="memory-inline-row">
      <span>字体</span><select data-inline-font>${fontOptions(bodyFont)}</select>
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
      <button type="button" class="memory-inline-more-btn" data-mem-inline-more>${memoryInlineExtraOpen ? '收起更多' : '更多'}</button>
    </div>
    <div class="memory-inline-row memory-inline-extra${memoryInlineExtraOpen ? ' expanded' : ''}">
      <button type="button" data-inline-asset-add>素材库</button>
      <button type="button" data-inline-sticker-add>导入贴纸</button>
      <button type="button" data-inline-draw>画贴纸</button>
    </div>`;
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
  return `${paperTools}
    ${textTools}
    ${photoRow}
    ${stickerRow}`;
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
  return list[memoryInlineStickerSelected] && list[memoryInlineStickerSelected].src
    ? list[memoryInlineStickerSelected] : null;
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
    flip: false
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
  el.style.transform = `translate(-50%,-50%) rotate(${sticker.rotate || 0}deg) scaleX(${sticker.flip ? -1 : 1})`;
}

function memoryInlineSelectSticker(index) {
  memoryInlineStickerSelected = index;
  memoryInlineSelected = null;
  document.querySelectorAll('.memory-custom-sticker.is-selected').forEach(el => el.classList.remove('is-selected'));
  const el = document.querySelector(`[data-custom-sticker="${index}"]`);
  if (el) el.classList.add('is-selected');
  memoryInlineUpdateToolbar();
}

function memoryInlineBindStickers(root) {
  if (!memoryInlineDoc) return;
  root.querySelectorAll('[data-custom-sticker]').forEach(el => {
    el.onpointerdown = e => {
      if (!memoryInlineEditingId) return;
      const index = Number(el.dataset.customSticker);
      const sticker = (memoryInlineDoc.stickers || [])[index];
      if (!sticker || !sticker.src) return;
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

function memoryDrawContext() {
  const canvas = document.getElementById('memoryDrawCanvas');
  return canvas ? canvas.getContext('2d') : null;
}

function memoryDrawClear() {
  const canvas = document.getElementById('memoryDrawCanvas');
  const ctx = memoryDrawContext();
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

function openMemoryDraw() {
  const modal = document.getElementById('memoryDrawModal');
  if (!modal) return;
  memoryDrawErase = false;
  const eraser = document.getElementById('memoryDrawEraser');
  if (eraser) eraser.classList.remove('active');
  memoryDrawClear();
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
}

function memoryInlineSelectPhoto(row, col, index) {
  memoryInlineSelected = { row, col, index };
  memoryInlineStickerSelected = null;
  document.querySelectorAll('.memory-custom-sticker.is-selected').forEach(el => el.classList.remove('is-selected'));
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
    if (!photo || !box || !item) return;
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

function memoryInlineUpdateTextDoc() {
  if (!memoryInlineActiveText) return;
  const key = memoryInlineActiveText.dataset.cellText;
  const hit = memoryInlineCellAt(key);
  if (hit && hit.cell.type === 'text') hit.cell.html = memoryInlineActiveText.innerHTML;
}

function memoryInlineApplyFormat(command) {
  const el = memoryInlineActiveText;
  if (!el) return;
  memoryInlineRestoreRange(el);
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
  if (kind === 'ink') document.execCommand('foreColor', false, memoryInlineColors.ink);
  else if (kind === 'highlight') document.execCommand('hiliteColor', false, memoryInlineColors.highlight);
  else return;
  memoryInlineUpdateTextDoc();
}

function memoryInlineApplySize(size) {
  const el = memoryInlineActiveText;
  if (!el || !size) return;
  memoryInlineRestoreRange(el);
  document.execCommand('fontSize', false, size);
  memoryInlineUpdateTextDoc();
}

function memoryInlineApplyFont(fontKey) {
  const stack = MEMORY_FONT_STACKS[fontKey];
  if (!stack) return;
  const el = memoryInlineActiveText;
  const sel = window.getSelection();
  const hasSelection = !!(el && sel && sel.rangeCount && !sel.isCollapsed && el.contains(sel.anchorNode));
  // 没有选中文字时，把它当作整页默认字体；选中文字时才只改选中的那一小段。
  if (!hasSelection) {
    if (!memoryInlineDoc) return;
    memoryInlineDoc.bodyFont = fontKey;
    memoryInlineRender();
    return;
  }
  memoryInlineRestoreRange(el);
  document.execCommand('fontName', false, stack);
  memoryInlineUpdateTextDoc();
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
    if (!photo || !item) return;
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
      if (!photo || !box) return;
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
}

function memoryInlineHandleInput(e) {
  const text = e.target.closest('[data-cell-text]');
  if (text) {
    const hit = memoryInlineCellAt(text.dataset.cellText);
    if (hit && hit.cell.type === 'text') hit.cell.html = text.innerHTML;
    memoryUndoCaptureSoon();
    memorySaveDraftSoon();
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
      if (memoryInlineSelected || memoryInlineStickerSelected != null) {
        memoryInlineSelected = null;
        memoryInlineStickerSelected = null;
        document.querySelectorAll('.memory-collage-item.is-selected').forEach(el => el.classList.remove('is-selected'));
        document.querySelectorAll('.memory-custom-sticker.is-selected').forEach(el => el.classList.remove('is-selected'));
        memoryInlineUpdateToolbar();
      }
    }
  };
  memoryInlinePhotoDrag(root);
  memoryInlineBindStickers(root);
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
      const file = stickerInput.files && stickerInput.files[0];
      if (file) memoryInlineReadSticker(file);
      stickerInput.value = '';
    };
  }
  const drawModal = document.getElementById('memoryDrawModal');
  const drawCanvas = document.getElementById('memoryDrawCanvas');
  const drawClose = document.getElementById('memoryDrawClose');
  const drawCancel = document.getElementById('memoryDrawCancel');
  const drawSave = document.getElementById('memoryDrawSave');
  const drawClearBtn = document.getElementById('memoryDrawClear');
  const drawEraserBtn = document.getElementById('memoryDrawEraser');
  if (drawClose) drawClose.onclick = closeMemoryDraw;
  if (drawCancel) drawCancel.onclick = closeMemoryDraw;
  if (drawSave) drawSave.onclick = memoryDrawSave;
  if (drawClearBtn) drawClearBtn.onclick = memoryDrawClear;
  if (drawEraserBtn) drawEraserBtn.onclick = () => {
    memoryDrawErase = !memoryDrawErase;
    drawEraserBtn.classList.toggle('active', memoryDrawErase);
  };
  if (drawModal) drawModal.onclick = e => { if (e.target === drawModal) closeMemoryDraw(); };
  if (drawCanvas) {
    let drawing = false;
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
      if (!drawing) return;
      const ctx = memoryDrawContext();
      if (!ctx) return;
      const p = pos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    const end = () => { drawing = false; };
    drawCanvas.addEventListener('pointerup', end);
    drawCanvas.addEventListener('pointercancel', end);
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
