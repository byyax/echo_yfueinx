let currentLib = 'text', currentTagId = 'all', selected = new Set();
let currentMainLib = 'cards';
let query = '';
let editingItemId = null;
let isBatchMode = false;
const tagBarEl = document.getElementById('tagBar');
const batchToggleBtn = document.getElementById('batchToggleBtn');
const batchActions = document.getElementById('batchActions');
const listEl = document.getElementById('cardList');
const pageCardsEl = document.getElementById('pageCards');

// 实现手指在字卡栏上下滑动也能滑动下方列表的功能
if (pageCardsEl) {
  let startY = 0;
  let startScrollTop = 0;
  pageCardsEl.addEventListener('touchstart', (e) => {
    if (e.target.closest('.main-lib-nav') || e.target.closest('.lib-nav-wrapper') || e.target.closest('.tag-bar') || e.target.closest('.card-toolbar')) {
      startY = e.touches[0].clientY;
      startScrollTop = listEl.scrollTop;
    } else {
      startY = 0;
    }
  }, { passive: true });
  
  pageCardsEl.addEventListener('touchmove', (e) => {
    if (startY > 0 && listEl) {
      const currentY = e.touches[0].clientY;
      const diff = startY - currentY;
      listEl.scrollTop = startScrollTop + diff;
    }
  }, { passive: true });
}

if(batchToggleBtn) {
  batchToggleBtn.onclick = () => {
    isBatchMode = !isBatchMode;
    if (isBatchMode) {
      batchToggleBtn.textContent = '取消管理';
      batchToggleBtn.classList.add('primary');
      batchActions.style.display = 'flex';
    } else {
      batchToggleBtn.textContent = '批量管理';
      batchToggleBtn.classList.remove('primary');
      batchActions.style.display = 'none';
      selected.clear();
    }
    refreshCardsUI();
  };
}

const tagBtn = document.getElementById('openTagManagerBtn');
if(tagBtn) {
  tagBtn.onclick = () => {
    renderTagManager();
    const list = document.getElementById('tagManageList');
    if (list) list.scrollTop = 0;
    const modal = document.getElementById('tagManagerModal');
    if (modal) modal.classList.add('show');
  };
}
const closeTagManagerBtn = document.getElementById('closeTagManagerBtn');
if(closeTagManagerBtn) closeTagManagerBtn.onclick = () => document.getElementById('tagManagerModal').classList.remove('show');

function renderTagManager() {
  const list = document.getElementById('tagManageList'); if (!list) return; list.innerHTML = '';
  if (!tags || tags.length === 0) {
    list.innerHTML = '<div class="tag-manage-empty"><span>🏷️</span><b>还没有标签</b><small>新建一个标签，把字卡分开放吧。</small></div>';
    return;
  }
  tags.forEach(tag => {
    const count = contents.filter(c => c && c.type === 'text' && (tag.id === 'unclassified'
      ? (!c.tagId || c.tagId === 'unclassified')
      : c.tagId === tag.id)).length;
    const row = document.createElement('div');
    row.className = 'tag-manage-row';
    row.style.setProperty('--tag-color', tag.color || '#8c8c8c');
    const main = document.createElement('div');
    main.className = 'tag-manage-main';
    main.innerHTML = `<span class="tag-manage-dot"></span><span class="tag-manage-copy"><b></b><small></small></span>`;
    main.querySelector('b').textContent = tag.name || '未命名标签';
    main.querySelector('small').textContent = tag.id === 'unclassified' ? `默认分类 · ${count} 张字卡` : `${count} 张字卡`;
    main.title = '进入这个分类';
    main.onclick = () => {
      currentTagId = tag.id;
      const modal = document.getElementById('tagManagerModal');
      if (modal) modal.classList.remove('show');
      refreshCardsUI();
    };
    row.appendChild(main);
    const actions = document.createElement('div');
    actions.className = 'tag-manage-actions';
    if (tag.id !== 'unclassified') {
      const edit = document.createElement('button');
      edit.className = 'tag-mini-btn edit';
      edit.textContent = '编辑';
      edit.onclick = () => openTagModal(true, tag.id);
      const del = document.createElement('button');
      del.className = 'tag-mini-btn del';
      del.textContent = '删除';
      del.onclick = () => {
        showConfirm('删除标签', '删除该标签？字卡会归入未分类。', () => {
          tags = tags.filter(t => t.id !== tag.id);
          contents.forEach(c => { if (c.tagId === tag.id) c.tagId = 'unclassified'; });
          saveAllData(); renderTagManager(); refreshCardsUI();
        });
      };
      actions.appendChild(edit); actions.appendChild(del);
    }
    row.appendChild(actions);
    list.appendChild(row);
  });
}
function updateTagPreview() {
  const input = document.getElementById('tagNameInput');
  const name = document.getElementById('tagPreviewName');
  const dot = document.getElementById('tagPreviewDot');
  const preview = document.getElementById('tagPreview');
  const text = input ? input.value.trim() : '';
  if (name) name.textContent = text || '未命名标签';
  if (dot) dot.style.background = pickingColor || '#8c8c8c';
  if (preview) preview.style.setProperty('--tag-color', pickingColor || '#8c8c8c');
}

function openTagModal(isEdit, tagId) {
  editingTagId = isEdit ? tagId : null;
  const picker = document.getElementById('colorPicker'); if (!picker) return; picker.innerHTML = '';
  const tag = isEdit ? tags.find(t => t.id === tagId) : null;
  pickingColor = tag ? tag.color : TAG_COLORS[0];
  const title = document.getElementById('tagModalTitle');
  if (title) title.textContent = isEdit ? '编辑标签' : '新建标签';
  TAG_COLORS.forEach(color => {
    const swatch = document.createElement('div');
    swatch.className = 'color-swatch' + (color === pickingColor ? ' active' : '');
    swatch.style.backgroundColor = color;
    swatch.onclick = () => {
      document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      pickingColor = color;
      updateTagPreview();
    };
    picker.appendChild(swatch);
  });
  const input = document.getElementById('tagNameInput');
  if (input) input.value = tag ? tag.name : '';
  updateTagPreview();
  document.getElementById('tagModal').classList.add('show');
}
document.getElementById('openCreateTagBtn').onclick = () => openTagModal(false);
document.getElementById('cancelTagBtn').onclick = () => document.getElementById('tagModal').classList.remove('show');
const tagNameInputEl = document.getElementById('tagNameInput');
if (tagNameInputEl) tagNameInputEl.oninput = updateTagPreview;
document.getElementById('saveTagBtn').onclick = () => {
  const name = document.getElementById('tagNameInput').value.trim(); if(!name) return showToast('请输入名字');
  if(editingTagId) { const t = tags.find(t=>t.id===editingTagId); t.name = name; t.color = pickingColor; } else { tags.push({ id: 't_'+Date.now(), name, color: pickingColor }); }
  saveAllData(); document.getElementById('tagModal').classList.remove('show'); renderTagManager(); refreshCardsUI();
};

document.querySelectorAll('#pageCards .main-lib-btn[data-mainlib]').forEach(btn => {
  btn.onclick = (e) => {
    document.querySelectorAll('#pageCards .main-lib-btn[data-mainlib]').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active'); currentMainLib = e.target.dataset.mainlib;
    const subLibNav = document.getElementById('subLibNav');
    if (currentMainLib === 'cards') {
      subLibNav.innerHTML = `<button class="lib-btn active" data-lib="text">字卡</button><button class="lib-btn" data-lib="emoji">Emoji</button><button class="lib-btn" data-lib="image">表情包</button>`;
      currentLib = 'text';
    } else {
      subLibNav.innerHTML = `<button class="lib-btn active" data-lib="pat">拍一拍</button><button class="lib-btn" data-lib="signature">个性签名</button><button class="lib-btn" data-lib="location">对方位置</button><button class="lib-btn" data-lib="life">生活片段</button>`;
      currentLib = 'pat';
      currentLifeKind = 'all';
      subLibNav.scrollLeft = 0;
    }
    bindSubLibEvents();
    currentTagId = 'all'; selected.clear(); query = ''; 
    const si = document.getElementById('searchInput'); if(si) si.value = '';
    if(isBatchMode) batchToggleBtn.click();
    refreshCardsUI();
  };
});

function bindSubLibEvents() {
  document.querySelectorAll('.lib-btn').forEach(btn => {
    btn.onclick = (e) => {
      document.querySelectorAll('.lib-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); currentLib = btn.dataset.lib;
      const isText = currentLib === 'text';
      const isLife = currentLib === 'life';
      if(tagBarEl) tagBarEl.style.display = (isText || isLife) ? 'flex' : 'none';
      if (isLife) currentLifeKind = 'all';
      const otm = document.getElementById('openTagManagerBtn'); if(otm) otm.style.display = isText ? 'inline-block' : 'none';
      currentTagId = 'all'; selected.clear(); query = ''; 
      const si = document.getElementById('searchInput'); if(si) si.value = '';
      if(isBatchMode) batchToggleBtn.click();
      refreshCardsUI();
    };
  });
}
bindSubLibEvents();

// 状态库四个页签：PC 滚轮直接横向滑，不必拖滚动条
document.addEventListener('wheel', (e) => {
  const nav = e.target && e.target.closest ? e.target.closest('#pageCards .lib-nav') : null;
  if (!nav) return;
  const max = nav.scrollWidth - nav.clientWidth;
  if (max <= 0) return;
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (!delta) return;
  const next = Math.max(0, Math.min(max, nav.scrollLeft + delta));
  if (next !== nav.scrollLeft) {
    e.preventDefault();
    nav.scrollLeft = next;
  }
}, { passive: false });

// 标签栏 / 子分类在 PC 上也支持滚轮横滑和鼠标拖动
function enableHorizontalScroll(el) {
  if (!el || el.__horizontalScrollReady) return;
  el.__horizontalScrollReady = true;
  el.addEventListener('wheel', (e) => {
    if (e.deltaY === 0 && e.deltaX === 0) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const next = Math.max(0, Math.min(max, el.scrollLeft + delta));
    if (next !== el.scrollLeft) {
      e.preventDefault();
      el.scrollLeft = next;
    }
  }, { passive: false });

  let down = false, startX = 0, startLeft = 0, dragged = false;
  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    down = true; dragged = false;
    startX = e.clientX;
    startLeft = el.scrollLeft;
    el.classList.add('dragging');
  });
  window.addEventListener('mousemove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) dragged = true;
    el.scrollLeft = startLeft - dx;
  });
  window.addEventListener('mouseup', () => {
    if (!down) return;
    down = false;
    el.classList.remove('dragging');
    setTimeout(() => { dragged = false; }, 0);
  });
  el.addEventListener('click', (e) => {
    if (!dragged) return;
    e.stopPropagation();
    e.preventDefault();
  }, true);
}

enableHorizontalScroll(document.getElementById('tagBar'));
enableHorizontalScroll(document.querySelector('#pageCards .lib-nav'));

const searchInput = document.getElementById('searchInput');
if(searchInput) searchInput.oninput = () => { query = searchInput.value.trim(); refreshCardsUI(); };

// 修复：字卡严格查重功能（提示具体重复的内容）
document.getElementById('checkDuplicateBtn').onclick = () => {
  const textCards = contents.filter(c => c.type === 'text');
  const seen = new Set();
  const dupIds = [];
  const dupTexts = [];
  
  textCards.forEach(c => {
    if (seen.has(c.val)) {
      dupIds.push(c.id);
      if (!dupTexts.includes(c.val)) dupTexts.push(c.val);
    } else {
      seen.add(c.val);
    }
  });

  if (dupIds.length === 0) {
    showToast('当前无重复内容 ✨');
  } else {
    const preview = dupTexts.slice(0, 3).map(t => `「${t}」`).join('、');
    const more = dupTexts.length > 3 ? ` 等 ${dupTexts.length} 组` : '';
    showConfirm('发现重复', `检测到 ${dupIds.length} 条重复字卡：${preview}${more}\n是否删除？（保留最早的一条）`, () => {
      contents = contents.filter(c => !dupIds.includes(c.id));
      saveAllData();
      refreshCardsUI();
      showToast('已清除重复字卡');
    });
  }
};

function refreshCardsUI() {
  try {
    if (tagBarEl) tagBarEl.style.display = (currentLib === 'text' || currentLib === 'life') ? 'flex' : 'none';
    const tagManagerBtn = document.getElementById('openTagManagerBtn');
    if (tagManagerBtn) tagManagerBtn.style.display = currentLib === 'text' ? 'inline-block' : 'none';
    if (typeof updateCardFab === 'function') updateCardFab();
    if (currentLib === 'life' && tagBarEl && typeof LIFE_KINDS !== 'undefined') {
      const chips = [['all', '全部']].concat(Object.keys(LIFE_KINDS).map(k => [k, LIFE_KINDS[k]]));
      tagBarEl.innerHTML = '';
      const filterBtn = document.createElement('div');
      filterBtn.className = 'tag-item life-filter-btn' + (lifeFilterPacks.length ? ' active' : '');
      filterBtn.textContent = '⚲ 筛选' + (lifeFilterPacks.length ? ' · ' + lifeFilterPacks.length : '');
      filterBtn.onclick = () => { if (typeof openLifeFilter === 'function') openLifeFilter(); };
      tagBarEl.appendChild(filterBtn);
      chips.forEach(pair => {
        const el = document.createElement('div');
        el.className = 'tag-item' + (currentLifeKind === pair[0] ? ' active' : '');
        el.textContent = pair[1];
        el.onclick = () => { currentLifeKind = pair[0]; refreshCardsUI(); };
        tagBarEl.appendChild(el);
      });
      if (typeof enableHorizontalScroll === 'function') enableHorizontalScroll(tagBarEl);
    }
    if (currentLib === 'text' && tagBarEl) {
      tagBarEl.innerHTML = `<div class="tag-item ${currentTagId === 'all' ? 'active' : ''}" onclick="currentTagId='all'; refreshCardsUI();">全部</div>`;
      tags.forEach(tag => {
        const el = document.createElement('div'); el.className = `tag-item ${currentTagId === tag.id ? 'active' : ''}`; el.textContent = tag.name;
        if (currentTagId === tag.id) el.style.backgroundColor = tag.color;
        el.onclick = () => { currentTagId = tag.id; refreshCardsUI(); }; tagBarEl.appendChild(el);
      });
      const cts = document.getElementById('contentTagSelect'); if(cts) cts.innerHTML = tags.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
      const mts = document.getElementById('moveTagSelect'); if(mts) mts.innerHTML = tags.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
      if (typeof enableHorizontalScroll === 'function') {
        enableHorizontalScroll(tagBarEl);
        enableHorizontalScroll(document.querySelector('#pageCards .lib-nav'));
      }
    }

    const list = document.getElementById('cardList'); if(!list) return; list.innerHTML = '';
    const countLabel = document.getElementById('countLabel');
    const importCardsBtn = document.getElementById('importCardsBtn');
    if (importCardsBtn) importCardsBtn.style.display = currentLib === 'text' ? 'inline-block' : 'none';

    if (currentLib === 'image') {
      list.className = 'card-list image-grid'; // 网格布局
    } else {
      list.className = 'card-list';
    }

    let filtered = [];
    if (currentLib === 'location') filtered = [...locLibrary];
    else if (currentLib === 'pat') filtered = [...pokeLibrary];
    else if (currentLib === 'signature') filtered = [...signatureLibrary];
    else if (currentLib === 'life') {
      filtered = currentLifeKind === 'all' ? [...lifeLibrary] : lifeLibrary.filter(x => x.kind === currentLifeKind);
      if (typeof lifeEntryMatchesFilter === 'function') filtered = filtered.filter(lifeEntryMatchesFilter);
    }
    else {
      filtered = contents.filter(item => item.type === currentLib);
      if (currentLib === 'text' && currentTagId !== 'all') {
        filtered = filtered.filter(item => currentTagId === 'unclassified'
          ? (!item.tagId || item.tagId === 'unclassified')
          : item.tagId === currentTagId);
      }
    }
    
    if (query) filtered = filtered.filter(item => item.type !== 'image' && item.val.toLowerCase().includes(query.toLowerCase()));

    if(countLabel) {
      let libNames = { text: '文字字卡', emoji: 'Emoji', image: '表情包', location: '位置', pat: '拍一拍', signature: '个性签名', life: '生活片段' };
      let currentName = libNames[currentLib] || '内容';
      if (currentLib === 'text' && currentTagId !== 'all') currentName = '该标签字卡';
      if (currentLib === 'life' && currentLifeKind !== 'all') currentName = '该分类片段';
      countLabel.textContent = query ? `找到 ${filtered.length} 项` : `${currentName} 共 ${filtered.length} 项`;
    }
    
    if (filtered.length === 0) {
      if (currentLib === 'life') {
        list.innerHTML = '<div class="card-list-empty life-lib-empty"><span>🌙</span><b>生活片段是给「归来记录」用的</b><small>你不在的时候，他从这里挑事情写进归来记录。<br>整句直接出现；动作 + 地点会拼成一句话，细节接在句尾。<br>点右下角「新建」加一条。</small></div>';
      } else {
        list.innerHTML = '<div class="card-list-empty"><span>📭</span><b>这里空空如也</b><small>点右下角的「新建」添加一些内容吧。</small></div>';
      }
      return;
    }

    filtered.forEach(item => {
      const row = document.createElement('div'); row.className = 'card-item';
      
      if (item.type === 'image') {
        row.innerHTML = `<img src="${item.val}">`;
        
        // 表情包删除逻辑：长按显示叉号，或者批量管理显示复选框
        if (isBatchMode) {
          const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = selected.has(item.id);
          cb.onchange = () => { cb.checked ? selected.add(item.id) : selected.delete(item.id); };
          row.appendChild(cb);
        } else {
          const delBtn = document.createElement('button'); delBtn.className = 'delete-btn'; delBtn.textContent = '✕';
          delBtn.onclick = (e) => {
            e.stopPropagation();
            showConfirm('删除表情包', '确定删除这个表情包吗？', () => {
              contents = contents.filter(c => c.id !== item.id); saveAllData(); refreshCardsUI();
            });
          };
          row.appendChild(delBtn);
          
          // 长按逻辑
          let pressTimer;
          const startPress = (e) => {
            pressTimer = setTimeout(() => {
              document.querySelectorAll('.image-grid .card-item').forEach(el => el.classList.remove('show-delete'));
              row.classList.add('show-delete');
            }, 600);
          };
          const cancelPress = () => clearTimeout(pressTimer);
          
          row.onmousedown = startPress; row.onmouseup = cancelPress; row.onmouseleave = cancelPress;
          row.ontouchstart = startPress; row.ontouchend = cancelPress; row.ontouchmove = cancelPress;
        }
      } else {
        if (isBatchMode) {
          const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = selected.has(item.id);
          cb.style = "width:20px; height:20px; accent-color: var(--primary); cursor:pointer; margin-top:2px; flex-shrink:0;";
          cb.onchange = () => { cb.checked ? selected.add(item.id) : selected.delete(item.id); }; row.appendChild(cb);
        }
        if (currentLib !== 'text') {
          const badge = document.createElement('span');
          badge.className = 'card-kind-badge';
          badge.textContent = currentLib === 'life'
            ? ((typeof LIFE_KINDS !== 'undefined' && LIFE_KINDS[item.kind]) || '生活')
            : ({ emoji: 'Emoji', pat: '拍一拍', signature: '签名', location: '位置' }[currentLib] || '');
          row.appendChild(badge);
          if (currentLib === 'life' && Array.isArray(item.packs) && item.packs.length) {
            const off = item.packs.some(id => { const p = lifePackById(id); return !p || !p.enabled; });
            const packBadge = document.createElement('span');
            packBadge.className = 'card-kind-badge life-pack-badge' + (off ? ' off' : '');
            packBadge.textContent = item.packs.map(id => lifePackName(id) || id).join('+');
            row.appendChild(packBadge);
            if (off) row.classList.add('life-pack-off');
          }
        }
        const text = document.createElement('div'); text.className = 'text';
        if (currentLib === 'life') {
          const line = document.createElement('span');
          line.textContent = (item.icon ? item.icon + ' ' : '') + item.val;
          text.appendChild(line);
          const meta = document.createElement('small');
          meta.className = 'life-lib-meta';
          meta.textContent = (item.from && item.to ? `${item.from}–${item.to}` : '不限时段') + ' · 权重 ' + (item.weight || 3);
          text.appendChild(meta);
          row.title = item.text;
        } else {
          text.textContent = item.val;
        }
        row.appendChild(text);
        const editBtn = document.createElement('button');
        editBtn.className = 'card-edit-btn';
        editBtn.innerHTML = '✎';
        editBtn.title = '编辑';
        editBtn.onclick = () => currentLib === 'life' ? openLifeEditor(item) : openEditModal(item);
        row.appendChild(editBtn);
      }
      list.appendChild(row);
    });
  } catch(e) { console.error("刷新界面出错:", e); }
}

function updateAddModalHint() {
  const hint = document.getElementById('addModalHint');
  const sub = document.getElementById('addModalSub');
  if (sub) {
    sub.textContent = currentLib === 'image'
      ? '选择图片，长按可删除'
      : (currentLib === 'signature'
        ? '一行一条，后台会自动轮换'
        : (currentLib === 'pat' || currentLib === 'location'
          ? '一行一条，用 [我] 和 [他] 代替称呼'
          : '一行一条，重复的会自动跳过'));
  }
  if (!hint) return;
  if (currentLib === 'signature') {
    hint.innerHTML = '建议单条 8–20 个字，24 个字以内效果最佳；<br>更长会自动缩小字号，缓慢左右滚动。';
    hint.style.display = 'block';
  } else {
    hint.style.display = 'none';
    hint.textContent = '';
  }
}

function openAddModalForCurrentLib() {
  if (currentLib === 'life' && typeof openLifeEditor === 'function') { openLifeEditor(null); return; }
  if (currentLib === 'image') { pickStickerImages(); return; }
  editingItemId = null; document.getElementById('editItemId').value = '';
  const titles = { text: '字卡', emoji: 'Emoji', image: '表情包', pat: '拍一拍', signature: '个性签名', location: '对方位置' };
  const amt = document.getElementById('addModalTitle');
  amt.textContent = `添加 ${titles[currentLib] || '内容'}`;
  const taa = document.getElementById('textAddArea'); taa.style.display = currentLib === 'image' ? 'none' : 'block';
  const saa = document.getElementById('stickerAddArea'); saa.style.display = currentLib === 'image' ? 'block' : 'none';
  const textarea = document.getElementById('newCardsText'); textarea.value = '';

  const addTagRow = document.getElementById('addTagRow');
  if (addTagRow) addTagRow.style.display = (currentLib === 'text') ? 'flex' : 'none';
  if (currentLib === 'text') {
    const tagSelect = document.getElementById('contentTagSelect');
    if (tagSelect) {
      tagSelect.value = (currentTagId && currentTagId !== 'all') ? currentTagId : 'unclassified';
    }
  }

  if (currentLib === 'pat') textarea.placeholder = '格式：动作，用 [我] 和 [他] 代替。\n例如：捏了捏[我]的脸';
  else if (currentLib === 'signature') textarea.placeholder = '一行一条签名，后台会自动轮换';
  else if (currentLib === 'location') textarea.placeholder = '一行一条位置';
  else if (currentLib === 'emoji') textarea.placeholder = '一行一个 Emoji';
  else textarea.placeholder = '一行一条，自动过滤完全相同的重复项';
  updateAddModalHint();
  document.getElementById('addModal').classList.add('show');
}

// 新建表情：直接多选图片，不再先弹窗。
function pickStickerImages() {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = 'image/*';
  picker.multiple = true;
  picker.onchange = async () => {
    const files = Array.from(picker.files || []);
    if (!files.length) return;
    let added = 0;
    for (let i = 0; i < files.length; i++) {
      const base64 = await compressImage(files[i]);
      if (!base64) continue;
      contents.push({ id: 'c_img_' + Date.now() + '_' + i, type: 'image', val: base64, tagId: 'unclassified' });
      added++;
    }
    saveAllData();
    refreshCardsUI();
    showToast(added ? `已添加 ${added} 张表情` : '没有可用的图片');
  };
  picker.click();
}

// 导入表情：读取别处导出的表情包 JSON，按图片内容去重追加。
function importStickerJson() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let data = null;
      try { data = JSON.parse(String(reader.result || '')); } catch (e) {}
      if (!data) return showToast('导入失败：不是有效的 JSON');
      const list = Array.isArray(data) ? data
        : (Array.isArray(data.contents) ? data.contents : []);
      const seen = new Set(contents.filter(c => c && c.type === 'image').map(c => String(c.val || '')));
      let added = 0;
      list.forEach(item => {
        const val = typeof item === 'string' ? item : String((item && (item.val || item.src || item.data)) || '');
        if (!val || (!/^data:image\//i.test(val) && !/^https?:/i.test(val))) return;
        if (seen.has(val)) return;
        seen.add(val);
        contents.push({ id: 'c_img_' + Date.now() + '_' + added, type: 'image', val: val, tagId: 'unclassified' });
        added++;
      });
      saveAllData();
      refreshCardsUI();
      showToast(added ? `已导入 ${added} 张表情` : '没有新增，表情都已存在');
    };
    reader.readAsText(file, 'utf-8');
  };
  input.click();
}

// 非字卡库的导入：生活片段走 lifeLibImport，其余按 val 去重追加。
function openLibraryImport() {
  if (currentLib === 'image') { importStickerJson(); return; }
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,.txt,application/json,text/plain';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let data = null;
      const raw = String(reader.result || '').trim();
      try { data = JSON.parse(raw); } catch (e) { data = null; }
      if (!data) {
        data = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      }
      const list = Array.isArray(data) ? data
        : (data && Array.isArray(data.lifeLibrary)) ? data.lifeLibrary
        : (data && Array.isArray(data[Object.keys(data)[0]])) ? data[Object.keys(data)[0]]
        : [];
      if (!list.length) return showToast('没有识别到可导入的内容');
      if (currentLib === 'life') {
        const added = typeof lifeLibImport === 'function' ? lifeLibImport(list) : 0;
        refreshCardsUI();
        return showToast(added ? `已导入 ${added} 条生活片段` : '没有新增，内容都已存在');
      }
      let lib = currentLib === 'location' ? locLibrary
        : currentLib === 'signature' ? signatureLibrary
        : currentLib === 'pat' ? pokeLibrary : null;
      if (!lib) return;
      const seen = new Set(lib.map(x => String(x.val || '')));
      let added = 0;
      list.forEach(item => {
        const val = typeof item === 'string' ? item : String((item && (item.val || item.text || item.content)) || '').trim();
        if (!val || seen.has(val)) return;
        seen.add(val);
        lib.push({ id: currentLib.charAt(0) + '_' + Date.now() + '_' + added, val: val });
        added++;
      });
      saveAllData();
      refreshCardsUI();
      showToast(added ? `已导入 ${added} 条` : '没有新增，内容都已存在');
    };
    reader.readAsText(file, 'utf-8');
  };
  input.click();
}

function updateCardFab() {
  const menu = document.getElementById('cardFabMenu');
  if (!menu) return;
  const newBtn = menu.querySelector('[data-fab-action="new"]');
  const importBtn = menu.querySelector('[data-fab-action="import"]');
  const tagsBtn = menu.querySelector('[data-fab-action="tags"]');
  const labels = { text: '新建字卡', emoji: '新建 Emoji', image: '新建表情', pat: '新建拍一拍', signature: '新建签名', location: '新建位置', life: '新建片段' };
  const icons = { text: '＋', emoji: '😊', image: '🖼️', pat: '👆', signature: '🖊️', location: '📍', life: '🌙' };
  if (newBtn) newBtn.innerHTML = `<span>${icons[currentLib] || '＋'}</span>${labels[currentLib] || '新建'}`;
  // 用 display 控制：菜单按钮自带 display:flex，会盖掉 hidden 属性。
  if (importBtn) {
    importBtn.style.display = '';
    const importLabels = { life: '导入片段', pat: '导入拍一拍', signature: '导入签名', location: '导入位置', emoji: '导入 Emoji', image: '导入表情' };
    importBtn.innerHTML = `<span>📥</span>${importLabels[currentLib] || '导入字卡'}`;
  }
  if (tagsBtn) tagsBtn.style.display = currentLib === 'text' ? '' : 'none';
}

let cardFabCloseTimer = null;
function setCardFabOpen(open) {
  const wrap = document.getElementById('cardFabWrap');
  const menu = document.getElementById('cardFabMenu');
  const main = document.getElementById('openAddModal');
  if (!wrap || !menu || !main) return;
  wrap.classList.toggle('open', !!open);
  main.textContent = open ? '✕ 收起' : '✎ 编辑';
  main.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    if (cardFabCloseTimer) { clearTimeout(cardFabCloseTimer); cardFabCloseTimer = null; }
    menu.classList.remove('closing');
    menu.hidden = false;
    // 先让浏览器画出收起状态，再加 open，保证展开动画每次都能看到。
    requestAnimationFrame(() => menu.classList.add('open'));
  } else {
    menu.classList.remove('open');
    menu.classList.add('closing');
    if (cardFabCloseTimer) clearTimeout(cardFabCloseTimer);
    cardFabCloseTimer = setTimeout(() => {
      menu.hidden = true;
      menu.classList.remove('closing');
      cardFabCloseTimer = null;
    }, 440);
  }
}

const cardFabMain = document.getElementById('openAddModal');
if (cardFabMain) {
  cardFabMain.onclick = (e) => {
    e.stopPropagation();
    setCardFabOpen(!document.getElementById('cardFabWrap').classList.contains('open'));
  };
}
const cardFabMenu = document.getElementById('cardFabMenu');
if (cardFabMenu) {
  cardFabMenu.onclick = (e) => {
    const btn = e.target.closest('[data-fab-action]');
    if (!btn) return;
    const action = btn.dataset.fabAction;
    setCardFabOpen(false);
    if (action === 'new') openAddModalForCurrentLib();
    else if (action === 'import') {
      if (currentLib === 'text') {
        const input = document.getElementById('importCardsInput');
        if (input) input.click();
      } else {
        openLibraryImport();
      }
    } else if (action === 'tags') {
      renderTagManager();
      const list = document.getElementById('tagManageList');
      if (list) list.scrollTop = 0;
      const modal = document.getElementById('tagManagerModal');
      if (modal) modal.classList.add('show');
    }
  };
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('#cardFabWrap')) setCardFabOpen(false);
});

function openEditModal(item) {
  editingItemId = item.id; document.getElementById('editItemId').value = item.id;
  document.getElementById('addModalTitle').textContent = `编辑内容`;
  document.getElementById('textAddArea').style.display = 'block'; document.getElementById('stickerAddArea').style.display = 'none';
  document.getElementById('newCardsText').value = item.val; 
  
  const addTagRow = document.getElementById('addTagRow');
  if (addTagRow) addTagRow.style.display = (currentLib === 'text') ? 'flex' : 'none';
  if (currentLib === 'text') {
    const tagSelect = document.getElementById('contentTagSelect');
    if (tagSelect) tagSelect.value = item.tagId || 'unclassified';
  }
  updateAddModalHint();
  document.getElementById('addModal').classList.add('show');
}

document.getElementById('cancelAdd').onclick = () => document.getElementById('addModal').classList.remove('show');
document.getElementById('saveAdd').onclick = async () => {
  const val = document.getElementById('newCardsText').value.trim();
  if (!val && currentLib !== 'image') return showToast('内容不能为空');
  const tagId = document.getElementById('contentTagSelect') ? document.getElementById('contentTagSelect').value : 'unclassified';
  const timestamp = Date.now();
  
  if (editingItemId) {
    if (currentLib === 'location') { const index = locLibrary.findIndex(i => i.id === editingItemId); if(index > -1) locLibrary[index].val = val; } 
    else if (currentLib === 'pat') { const index = pokeLibrary.findIndex(i => i.id === editingItemId); if(index > -1) pokeLibrary[index].val = val; } 
    else if (currentLib === 'signature') { const index = signatureLibrary.findIndex(i => i.id === editingItemId); if(index > -1) signatureLibrary[index].val = val; } 
    else { const index = contents.findIndex(i => i.id === editingItemId); if(index > -1) { contents[index].val = val; if (currentLib === 'text') contents[index].tagId = tagId; } }
    saveAllData(); document.getElementById('addModal').classList.remove('show'); refreshCardsUI(); showToast('修改成功'); return;
  }

  let addedCount = 0;
  let duplicateCount = 0;
  
  const processLines = (lines, type, targetArray) => {
    lines.forEach((line, i) => {
      const cleanLine = line.trim();
      if(!cleanLine) return;
      
      let isDuplicate = false;
      // 严格全字匹配
      if (type === 'text' || type === 'emoji') {
        isDuplicate = contents.some(c => c.type === type && c.val === cleanLine);
      } else if (type === 'location') {
        isDuplicate = locLibrary.some(c => c.val === cleanLine);
      } else if (type === 'pat') {
        isDuplicate = pokeLibrary.some(c => c.val === cleanLine);
      } else if (type === 'signature') {
        isDuplicate = signatureLibrary.some(c => c.val === cleanLine);
      }
      
      if (isDuplicate) { duplicateCount++; } 
      else {
        if (type === 'text' || type === 'emoji') {
          contents.push({ id: 'c_'+timestamp+i, type: type, val: cleanLine, tagId: type==='text'?tagId:'unclassified' });
        } else {
          targetArray.push({ id: type.charAt(0)+'_'+timestamp+i, val: cleanLine });
        }
        addedCount++;
      }
    });
  };

  if (currentLib === 'location') processLines(val.split('\n'), 'location', locLibrary);
  else if (currentLib === 'pat') processLines(val.split('\n'), 'pat', pokeLibrary);
  else if (currentLib === 'signature') processLines(val.split('\n'), 'signature', signatureLibrary);
  else if (currentLib === 'text') processLines(val.split('\n'), 'text', null);
  else if (currentLib === 'emoji') processLines(val.split('\n'), 'emoji', null);
  else if (currentLib === 'image') { 
    const files = document.getElementById('newStickersInput').files; 
    for (let i = 0; i < files.length; i++) { const base64 = await compressImage(files[i]); if (!base64) { showToast('有动图太大，已跳过'); continue; } contents.push({ id: 'c_'+timestamp+i, type: 'image', val: base64, tagId: 'unclassified' }); addedCount++; } 
  }
  
  saveAllData(); document.getElementById('newCardsText').value = ''; document.getElementById('addModal').classList.remove('show'); refreshCardsUI();
  
  if (addedCount > 0 && duplicateCount > 0) {
    showToast(`添加成功，已过滤 ${duplicateCount} 个重复的条目`);
  } else if (addedCount > 0) {
    showToast(`成功添加了 ${addedCount} 条`);
  } else if (duplicateCount > 0) {
    showToast(`添加失败，${duplicateCount} 个条目均已存在`);
  } else {
    showToast('内容为空，未添加');
  }
};

// ===== 导入文字字卡：只追加，不覆盖现有字卡 =====
function cardImportText(item) {
  if (typeof item === 'string') return item.trim();
  if (!item || typeof item !== 'object') return '';
  const value = item.val != null ? item.val
    : item.text != null ? item.text
    : item.content != null ? item.content
    : item.value != null ? item.value
    : item['内容'];
  return value == null ? '' : String(value).trim();
}

function cardImportCategory(item, tagMap) {
  if (!item || typeof item !== 'object') return '';
  const direct = item.category != null ? item.category
    : item.tagName != null ? item.tagName
    : item.tag != null ? item.tag
    : item['分类'] != null ? item['分类']
    : item['标签'];
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const tagId = item.tagId != null ? item.tagId : item.tag;
  if (tagId && tagMap && tagMap[tagId]) return tagMap[tagId];
  return '';
}

function cardsFromJSON(data) {
  const out = [];
  const tagMap = {};
  const pushItem = item => {
    if (item && typeof item === 'object' && item.type && item.type !== 'text') return;
    const text = cardImportText(item);
    if (!text) return;
    out.push({ text, category: cardImportCategory(item, tagMap) });
  };

  if (Array.isArray(data)) { data.forEach(pushItem); return out; }
  if (!data || typeof data !== 'object') return out;

  if (Array.isArray(data.tags)) {
    data.tags.forEach(t => { if (t && t.id) tagMap[t.id] = String(t.name || t.id); });
  }
  const list = Array.isArray(data.contents) ? data.contents
    : Array.isArray(data.cards) ? data.cards
    : Array.isArray(data.items) ? data.items : null;
  if (list) { list.forEach(pushItem); return out; }

  // 单条对象：{ val: '内容', category: '分类' }
  pushItem(data);
  return out;
}

function parseCSVLine(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      out.push(cur); cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function cardsFromDelimited(lines, delimiter) {
  const rows = lines.map(line => delimiter === '\t' ? line.split('\t') : parseCSVLine(line));
  if (!rows.length) return [];
  const first = rows[0].map(x => String(x || '').trim().toLowerCase());
  const catHeader = first.findIndex(x => /^(category|tag|分类|标签)$/.test(x));
  const textHeader = first.findIndex(x => /^(text|content|val|value|内容)$/.test(x));
  const hasHeader = catHeader >= 0 || textHeader >= 0;
  const out = [];
  for (let i = hasHeader ? 1 : 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row || !row.some(Boolean)) continue;
    let category = '';
    let text = '';
    if (hasHeader) {
      category = catHeader >= 0 ? String(row[catHeader] || '').trim() : '';
      text = textHeader >= 0
        ? String(row[textHeader] || '').trim()
        : row.slice(catHeader + 1).join(',').trim();
    } else if (row.length > 1) {
      category = String(row[0] || '').trim();
      text = row.slice(1).join(delimiter === '\t' ? '\t' : ',').trim();
    } else {
      text = String(row[0] || '').trim();
    }
    if (text) out.push({ text, category });
  }
  return out;
}

function cardsFromTextLines(lines) {
  const out = [];
  lines.forEach(raw => {
    let line = String(raw || '').replace(/\r$/, '');
    if (!line.trim()) return;
    let category = '';
    let text = line.trim();
    const tab = line.indexOf('\t');
    if (tab >= 0) {
      category = line.slice(0, tab).trim();
      text = line.slice(tab + 1).trim();
    } else {
      const bar = line.indexOf('|');
      if (bar >= 0) {
        category = line.slice(0, bar).trim();
        text = line.slice(bar + 1).trim();
      }
    }
    if (text) out.push({ text, category });
  });
  return out;
}

function parseCardImport(text, filename) {
  const raw = String(text || '').replace(/^﻿/, '');
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const ext = String(filename || '').split('.').pop().toLowerCase();
  if (ext === 'json' || trimmed[0] === '[' || trimmed[0] === '{') {
    return cardsFromJSON(JSON.parse(trimmed));
  }
  const lines = raw.split(/\r?\n/);
  if (ext === 'csv') return cardsFromDelimited(lines, ',');
  if (ext === 'tsv') return cardsFromDelimited(lines, '\t');
  return cardsFromTextLines(lines);
}

function previewTextCardImport(items) {
  const existing = new Set(contents.filter(c => c && c.type === 'text').map(c => String(c.val)));
  const seen = new Set();
  const categories = new Set();
  let add = 0, skip = 0;
  items.forEach(item => {
    const text = String(item && item.text || '').trim();
    if (!text) return;
    const category = String(item && item.category || '').trim();
    if (category) categories.add(category);
    if (existing.has(text) || seen.has(text)) { skip++; return; }
    seen.add(text);
    add++;
  });
  return { add, skip, categories: Array.from(categories) };
}

function applyTextCardImport(items) {
  const timestamp = Date.now();
  const tagByName = new Map();
  tags.forEach(t => { if (t && t.name) tagByName.set(String(t.name).trim(), t.id); });
  const existing = new Set(contents.filter(c => c && c.type === 'text').map(c => String(c.val)));
  const seen = new Set();
  let added = 0, skipped = 0, newTags = 0;

  items.forEach((item, idx) => {
    const text = String(item && item.text || '').trim();
    if (!text) return;
    if (existing.has(text) || seen.has(text)) { skipped++; return; }
    seen.add(text);

    const category = String(item && item.category || '').trim();
    let tagId = 'unclassified';
    if (category) {
      if (tagByName.has(category)) {
        tagId = tagByName.get(category);
      } else {
        const id = 't_imp_' + timestamp + '_' + newTags;
        const colors = (typeof TAG_COLORS !== 'undefined' && TAG_COLORS.length) ? TAG_COLORS : ['#8c8c8c'];
        tags.push({ id, name: category, color: colors[newTags % colors.length] });
        tagByName.set(category, id);
        tagId = id;
        newTags++;
      }
    }
    contents.push({ id: 'c_imp_' + timestamp + '_' + idx, type: 'text', val: text, tagId });
    added++;
  });

  if (added) {
    saveAllData();
    currentLib = 'text';
    currentTagId = 'all';
    refreshCardsUI();
  }
  return { added, skipped, newTags };
}

const importCardsBtn = document.getElementById('importCardsBtn');
const importCardsInput = document.getElementById('importCardsInput');
if (importCardsInput) {
  if (importCardsBtn) importCardsBtn.onclick = () => importCardsInput.click();
  importCardsInput.onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let items;
      try {
        items = parseCardImport(reader.result, file.name);
      } catch (err) {
        console.warn('[cards] import parse failed', err);
        return showToast('导入失败：JSON 格式不正确');
      }
      if (!items.length) return showToast('没有找到文字字卡');
      const preview = previewTextCardImport(items);
      if (!preview.add) return showToast(`没有可新增的字卡，${preview.skip} 条已存在`);
      const catText = preview.categories.length
        ? `\n识别到分类：${preview.categories.slice(0, 6).join('、')}${preview.categories.length > 6 ? ' 等' : ''}`
        : '';
      showConfirm('导入文字字卡',
        `共读取 ${items.length} 条，预计新增 ${preview.add} 条${preview.skip ? `，跳过 ${preview.skip} 条重复` : ''}。${catText}\n只会追加文字字卡，不会覆盖现有字卡。`,
        () => {
          const result = applyTextCardImport(items);
          const parts = [`已导入 ${result.added} 条字卡`];
          if (result.newTags) parts.push(`新建 ${result.newTags} 个分类`);
          if (result.skipped) parts.push(`跳过 ${result.skipped} 条重复`);
          showToast(parts.join('，'));
        });
    };
    reader.onerror = () => showToast('文件读取失败，请重试');
    reader.readAsText(file, 'utf-8');
  };
}

const selectAllBtn = document.getElementById('selectAllBtn');
if(selectAllBtn) selectAllBtn.onclick = () => {
  let filtered = [];
  if (currentLib === 'location') filtered = [...locLibrary];
  else if (currentLib === 'pat') filtered = [...pokeLibrary];
  else if (currentLib === 'signature') filtered = [...signatureLibrary];
  else if (currentLib === 'life') filtered = currentLifeKind === 'all' ? [...lifeLibrary] : lifeLibrary.filter(x => x.kind === currentLifeKind);
  else { filtered = contents.filter(item => item.type === currentLib); if (currentLib === 'text' && currentTagId !== 'all') filtered = filtered.filter(item => item.tagId === currentTagId); }
  if(query) filtered = filtered.filter(item => item.type !== 'image' && item.val.toLowerCase().includes(query.toLowerCase()));
  const allSelected = filtered.length > 0 && filtered.every(item => selected.has(item.id));
  if (allSelected) filtered.forEach(item => selected.delete(item.id)); else filtered.forEach(item => selected.add(item.id));
  refreshCardsUI();
};

const batchDeleteBtn = document.getElementById('batchDeleteBtn');
if(batchDeleteBtn) batchDeleteBtn.onclick = () => {
  if(selected.size === 0) return showToast('请先勾选要删除的内容');
  showConfirm('确认删除', `确定删除选中的 ${selected.size} 项吗？此操作不可逆。`, () => {
    if (currentLib === 'location') locLibrary = locLibrary.filter(c => !selected.has(c.id));
    else if (currentLib === 'pat') pokeLibrary = pokeLibrary.filter(c => !selected.has(c.id));
    else if (currentLib === 'signature') signatureLibrary = signatureLibrary.filter(c => !selected.has(c.id));
    else if (currentLib === 'life') { lifeLibrary = lifeLibrary.filter(c => !selected.has(c.id)); lifeLibSave(); }
    else contents = contents.filter(c => !selected.has(c.id));
    saveAllData(); selected.clear(); refreshCardsUI(); showToast('删除成功');
  });
};

document.getElementById('batchMoveBtn').onclick = () => { if(selected.size>0) document.getElementById('moveModal').classList.add('show'); };
document.getElementById('cancelMoveBtn').onclick = () => document.getElementById('moveModal').classList.remove('show');
document.getElementById('saveMoveBtn').onclick = () => {
  const target = document.getElementById('moveTagSelect').value; contents.forEach(c => { if(selected.has(c.id)) c.tagId = target; }); saveAllData(); selected.clear(); document.getElementById('moveModal').classList.remove('show'); refreshCardsUI();
};
// 修复：标签调色盘扩充为 24 色，色差更大，只保留一个深灰
const TAG_COLORS = [
  '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#1abc9c', '#3498db',
  '#9b59b6', '#fd79a8', '#00cec9', '#6c5ce7', '#ff7675', '#fab1a0',
  '#ffeaa7', '#55efc4', '#81ecec', '#74b9ff', '#a29bfe', '#fd79c8',
  '#e17055', '#00b894', '#0984e3', '#d63031', '#b2bec3', '#2d3436'
];
let editingTagId = null, pickingColor = '';