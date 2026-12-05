// ===== 装饰素材库 =====
// 透明 PNG 放在 assets/decor/，这里登记名称、缩略图和默认摆放位置。
// 贺卡和回忆录共用同一份素材，不再各自维护一套。

const DECOR_ASSET_LIBRARY = [
  { id: 'clover', name: '四叶草', src: 'assets/decor/clover.png', card: { left: 81, top: 8, width: 7, rotate: -8 }, memoryW: 9 },
  { id: 'paperclip', name: '回形针', src: 'assets/decor/paperclip.png', card: { left: 8, top: 4, width: 4.5, rotate: -8 }, memoryW: 4.5 },
  { id: 'teary_smile', name: '含泪微笑', src: 'assets/decor/teary_smile.png', card: { left: 82, top: 78, width: 8, rotate: 7 }, memoryW: 8 },
  { id: 'fern_bookmark', name: '蕨叶书签', src: 'assets/decor/fern_bookmark.png', card: { left: 84, top: 20, width: 11, rotate: 5 }, memoryW: 12 },
  { id: 'sage_tag', name: '灰绿吊牌', src: 'assets/decor/sage_tag.png', card: { left: 80, top: 5, width: 8, rotate: 8 }, memoryW: 9 },
  { id: 'green_tape', name: '绿色纸胶带', src: 'assets/decor/green_tape.png', card: { left: 25, top: -3, width: 17, rotate: -3 }, memoryW: 15 },
  { id: 'green_stars', name: '绿色星星', src: 'assets/decor/green_stars.png', card: { left: 7, top: 76, width: 12, rotate: -5 }, memoryW: 13 },
  { id: 'green_bow', name: '绿色蝴蝶结', src: 'assets/decor/green_bow.png', card: { left: 77, top: 2, width: 17, rotate: 5 }, memoryW: 18 }
];

const DECOR_CUSTOM_KEY = 'echo_custom_decor';
const DECOR_CUSTOM_MAX = 18;

function decorLoadCustomAssets() {
  try {
    const saved = JSON.parse(localStorage.getItem(DECOR_CUSTOM_KEY) || '[]');
    if (!Array.isArray(saved)) return;
    saved.slice(0, DECOR_CUSTOM_MAX).forEach((item, index) => {
      if (!item || !item.src) return;
      DECOR_ASSET_LIBRARY.push({
        id: String(item.id || ('custom_' + index)),
        name: String(item.name || ('自定义贴纸 ' + (index + 1))),
        src: String(item.src),
        custom: true,
        card: { left: 50, top: 50, width: 12, rotate: 0 },
        memoryW: 14
      });
    });
  } catch (e) {}
}

function decorSaveCustomAssets() {
  const list = DECOR_ASSET_LIBRARY.filter(item => item.custom).map(item => ({
    id: item.id, name: item.name, src: item.src
  }));
  try {
    localStorage.setItem(DECOR_CUSTOM_KEY, JSON.stringify(list));
    return true;
  } catch (e) {
    if (typeof showToast === 'function') showToast('素材太大，存不进素材库');
    return false;
  }
}

function decorReadImageFile(file) {
  return new Promise(resolve => {
    if (!file || !/^image\//.test(file.type)) { resolve(null); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 620;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

function decorImportFiles(files) {
  const list = Array.from(files || []).slice(0, DECOR_CUSTOM_MAX);
  if (!list.length) return;
  Promise.all(list.map(decorReadImageFile)).then(images => {
    let added = 0;
    images.filter(Boolean).forEach((src, index) => {
      if (DECOR_ASSET_LIBRARY.some(item => item.src === src)) return;
      if (DECOR_ASSET_LIBRARY.filter(item => item.custom).length >= DECOR_CUSTOM_MAX) return;
      const id = 'custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
      DECOR_ASSET_LIBRARY.push({
        id,
        name: '自定义贴纸 ' + (index + 1),
        src,
        custom: true,
        card: { left: 50, top: 50, width: 12, rotate: 0 },
        memoryW: 14
      });
      added++;
    });
    if (added) {
      decorSaveCustomAssets();
      if (typeof showToast === 'function') showToast(`已导入 ${added} 张贴纸`);
      decorAssetRenderPicker(decorPickerSelected, decorPickerAllowNone);
    }
  });
}

decorLoadCustomAssets();

function decorAssetById(id) {
  return DECOR_ASSET_LIBRARY.find(item => item.id === id) || null;
}

function decorAssetCardHtml(id) {
  const asset = decorAssetById(id);
  if (!asset) return '';
  const pos = asset.card || {};
  const left = Number(pos.left) || 0;
  const top = Number(pos.top) || 0;
  const width = Number(pos.width) || 8;
  const rotate = Number(pos.rotate) || 0;
  return `<img class="anniv-card-asset" src="${asset.src}" alt="" draggable="false"
    style="left:${left}%;top:${top}%;width:${width}%;transform:rotate(${rotate}deg)">`;
}

function decorAssetRenderCard(host, id) {
  if (!host) return;
  host.innerHTML = decorAssetCardHtml(id);
}

function decorAssetMemoryWidth(id) {
  const asset = decorAssetById(id);
  return asset ? (Number(asset.memoryW) || 12) : 12;
}

// 数据管理：自定义装饰素材单独打包进全部数据
function exportCustomDecorAssets() {
  return DECOR_ASSET_LIBRARY.filter(item => item.custom).map(item => ({
    id: item.id, name: item.name, src: item.src
  }));
}

function importCustomDecorAssets(list) {
  if (!Array.isArray(list)) return;
  const incoming = list.slice(0, DECOR_CUSTOM_MAX).filter(item => item && item.src).map((item, index) => ({
    id: String(item.id || ('custom_imp_' + Date.now() + '_' + index)),
    name: String(item.name || ('自定义贴纸 ' + (index + 1))),
    src: String(item.src),
    custom: true,
    card: { left: 50, top: 50, width: 12, rotate: 0 },
    memoryW: 14
  }));
  for (let i = DECOR_ASSET_LIBRARY.length - 1; i >= 0; i--) {
    if (DECOR_ASSET_LIBRARY[i].custom) DECOR_ASSET_LIBRARY.splice(i, 1);
  }
  incoming.forEach(item => DECOR_ASSET_LIBRARY.push(item));
  decorSaveCustomAssets();
  if (typeof decorAssetRenderPicker === 'function') decorAssetRenderPicker(decorPickerSelected, decorPickerAllowNone);
}

let decorAssetPickerCallback = null;
let decorPickerSelected = '';
let decorPickerAllowNone = true;

function decorAssetRenderPicker(selected, allowNone) {
  const grid = document.getElementById('decorAssetGrid');
  if (!grid) return;
  decorPickerSelected = selected || '';
  decorPickerAllowNone = allowNone !== false;
  const none = allowNone
    ? `<button type="button" class="decor-asset-item none${!selected ? ' active' : ''}" data-decor-asset="">
        <span class="decor-asset-none">无</span><b>不用素材</b>
      </button>`
    : '';
  const importTile = `<button type="button" class="decor-asset-item decor-asset-import" data-decor-import>
    <span class="decor-asset-thumb"><i>＋</i></span><b>导入贴纸</b>
  </button>`;
  grid.innerHTML = none + DECOR_ASSET_LIBRARY.map(asset => `
    <button type="button" class="decor-asset-item${selected === asset.id ? ' active' : ''}" data-decor-asset="${asset.id}">
      <span class="decor-asset-thumb"><img src="${asset.src}" alt="" loading="lazy"></span>
      <b>${asset.name}</b>
    </button>
  `).join('') + importTile;
  const importBtn = grid.querySelector('[data-decor-import]');
  if (importBtn) importBtn.onclick = () => {
    const input = document.getElementById('decorAssetImportInput');
    if (input) input.click();
  };
  grid.querySelectorAll('[data-decor-asset]').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.decorAsset || '';
      const cb = decorAssetPickerCallback;
      decorAssetPickerCallback = null;
      closeDecorAssetPicker();
      if (cb) cb(id ? decorAssetById(id) : null);
    };
  });
}

function openDecorAssetPicker(options) {
  const opts = options || {};
  const modal = document.getElementById('decorAssetModal');
  if (!modal) return;
  decorAssetPickerCallback = typeof opts.onPick === 'function' ? opts.onPick : null;
  decorAssetRenderPicker(opts.selected || '', opts.allowNone !== false);
  modal.classList.add('show');
}

function closeDecorAssetPicker() {
  const modal = document.getElementById('decorAssetModal');
  if (modal) modal.classList.remove('show');
  decorAssetPickerCallback = null;
}

(function bindDecorAssetPicker() {
  const modal = document.getElementById('decorAssetModal');
  if (!modal) return;
  const close = document.getElementById('decorAssetClose');
  if (close) close.onclick = closeDecorAssetPicker;
  const input = document.getElementById('decorAssetImportInput');
  if (input) {
    input.onchange = () => {
      decorImportFiles(input.files);
      input.value = '';
    };
  }
  modal.onclick = e => { if (e.target === modal) closeDecorAssetPicker(); };
})();
