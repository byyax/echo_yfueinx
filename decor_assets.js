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

let decorAssetPickerCallback = null;

function decorAssetRenderPicker(selected, allowNone) {
  const grid = document.getElementById('decorAssetGrid');
  if (!grid) return;
  const none = allowNone
    ? `<button type="button" class="decor-asset-item none${!selected ? ' active' : ''}" data-decor-asset="">
        <span class="decor-asset-none">无</span><b>不用素材</b>
      </button>`
    : '';
  grid.innerHTML = none + DECOR_ASSET_LIBRARY.map(asset => `
    <button type="button" class="decor-asset-item${selected === asset.id ? ' active' : ''}" data-decor-asset="${asset.id}">
      <span class="decor-asset-thumb"><img src="${asset.src}" alt="" loading="lazy"></span>
      <b>${asset.name}</b>
    </button>
  `).join('');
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
  modal.onclick = e => { if (e.target === modal) closeDecorAssetPicker(); };
})();
