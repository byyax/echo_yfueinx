// ===== 生活片段库（状态库第四页）=====
// 用于「归来记录」：你不在的时候他做了什么。
// 四种固定分类：整句 / 动作 / 地点 / 细节。
// 整句直接出现；动作 + 地点拼成「去楼下买了早餐和咖啡」；细节作为句尾补充。
const LIFE_LIB_KEY = 'echo_life_library_v1';

const LIFE_KINDS = { whole: '整句', action: '动作', place: '地点', detail: '细节' };
const LIFE_KIND_ICONS = { whole: '🌙', action: '🏃', place: '📍', detail: '✧' };

function lifeLibId(prefix) {
  return (prefix || 'l') + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
}

// 只保留认识的分类，兼容旧数据里没有分类的纯字符串。
function lifeLibNormalize(list) {
  const out = [];
  (Array.isArray(list) ? list : []).forEach(raw => {
    if (!raw) return;
    const item = typeof raw === 'string' ? { text: raw } : raw;
    const text = String(item.text || item.val || '').trim();
    if (!text) return;
    const kind = LIFE_KINDS[item.kind] ? item.kind : 'whole';
    out.push({
      id: item.id || lifeLibId(kind.charAt(0)),
      kind: kind,
      text: text,
      val: text,
      icon: String(item.icon || LIFE_KIND_ICONS[kind] || '·').slice(0, 4),
      from: lifeLibTimeText(item.from),
      to: lifeLibTimeText(item.to),
      weight: Math.min(9, Math.max(1, parseInt(item.weight, 10) || 3)),
      places: Array.isArray(item.places) ? item.places.filter(Boolean) : []
    });
  });
  return out;
}

function lifeLibTimeText(v) {
  if (!v) return '';
  const m = String(v).match(/^(\d{1,2})[:：]?(\d{2})?$/);
  if (!m) return '';
  const h = Math.max(0, Math.min(23, Number(m[1]) || 0));
  const min = Math.max(0, Math.min(59, Number(m[2]) || 0));
  return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}

// 内置初始库：第一次打开时灌入，之后你可以随意改删。
function lifeLibSeed() {
  const whole = [
    ['☕', '去楼下买了早餐和咖啡', '06:00', '11:00', 4],
    ['🏃', '出门跑了一会儿步', '06:00', '10:00', 2],
    ['🧾', '在家处理了一会儿文件', '07:00', '11:00', 3],
    ['💻', '在书房改方案', '09:00', '17:00', 4],
    ['🏢', '去公司开了个会', '09:00', '17:00', 4],
    ['🚗', '出门办了点事', '09:00', '18:00', 3],
    ['🛒', '去超市买了点东西', '09:00', '19:00', 3],
    ['🐱', '在家陪大运待了一会儿', '08:00', '18:00', 3],
    ['🖼️', '去看了一个展', '10:00', '18:00', 2],
    ['📚', '在书店待了一会儿', '10:00', '19:00', 2],
    ['🪑', '去逛了逛家居店', '10:00', '19:00', 2],
    ['💿', '去唱片店翻了半天', '11:00', '19:00', 1],
    ['🏺', '在旧货市场看中了一个小东西', '08:00', '17:00', 1],
    ['👬', '和哥哥见了一面', '10:00', '19:00', 2],
    ['🏬', '自己去店里看了看东西', '10:00', '19:00', 2],
    ['🏋️', '去健身房练了一会儿', '17:00', '22:00', 4],
    ['🍽️', '和朋友吃了顿饭', '17:00', '22:00', 3],
    ['🍜', '和哥哥在附近吃了饭', '17:00', '22:00', 1],
    ['☕', '回来时顺路买了杯咖啡', '15:00', '23:00', 3],
    ['🐱', '回家喂了大运', '17:00', '23:59', 3],
    ['🛍️', '去了趟便利店', '17:00', '23:59', 2],
    ['🎨', '去看了个展的开幕式', '17:00', '22:00', 1],
    ['🏟️', '去看了一场球', '17:00', '23:00', 1],
    ['🎵', '去听了场演出', '18:00', '23:00', 1],
    ['💻', '还在书房改方案', '20:00', '03:00', 3],
    ['✈️', '从机场回来', '20:00', '02:00', 1],
    ['🌙', '在阳台待了一会儿', '20:00', '03:00', 2],
    ['😴', '很早就睡了', '21:00', '23:00', 5],
    ['🐱', '起来给大运换了水', '05:00', '09:00', 1],
    ['💤', '半夜醒了一次，起来喝了口水', '02:00', '05:00', 2]
  ].map(x => ({ id: lifeLibId('w'), kind: 'whole', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  const place = [
    ['🏠', '在家', '00:00', '23:59', 3],
    ['🏠', '去楼下', '06:00', '11:00', 4],
    ['🏢', '去公司', '09:00', '18:00', 4],
    ['💻', '在书房', '09:00', '03:00', 4],
    ['🌙', '在阳台', '20:00', '03:00', 2],
    ['🏋️', '去健身房', '17:00', '22:00', 3],
    ['🛒', '去超市', '09:00', '19:00', 3],
    ['🛍️', '去便利店', '07:00', '23:00', 3],
    ['🏺', '去城南的旧货市场', '08:00', '17:00', 1],
    ['📚', '在书店', '10:00', '19:00', 2],
    ['💿', '去街角那家唱片店', '11:00', '19:00', 1],
    ['👬', '在哥哥那儿', '10:00', '22:00', 2],
    ['🖼️', '去美术馆', '10:00', '18:00', 1],
    ['🍜', '去街角那家面馆', '17:00', '22:00', 2],
    ['🌳', '去附近公园', '06:00', '10:00', 2]
  ].map((x, i) => ({ id: 'p_seed' + i, kind: 'place', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  const P = {};
  place.forEach(p => { P[p.text] = p.id; });
  const action = [
    ['☕', '买了早餐和咖啡', '06:00', '11:00', 4, ['去楼下', '去便利店']],
    ['🏃', '跑了会儿步', '06:00', '10:00', 2, ['去附近公园']],
    ['🏢', '开了个会', '09:00', '17:00', 4, ['去公司']],
    ['💻', '改方案', '09:00', '03:00', 4, ['在书房', '去公司']],
    ['🏋️', '练了一会儿', '17:00', '22:00', 4, ['去健身房']],
    ['🍽️', '吃了顿饭', '17:00', '22:00', 3, ['去街角那家面馆', '在哥哥那儿']],
    ['💿', '翻了半天', '11:00', '19:00', 2, ['去街角那家唱片店', '在书店', '去城南的旧货市场']],
    ['🪑', '逛了一会儿', '10:00', '19:00', 3, ['去超市', '去美术馆']],
    ['📚', '待了一会儿', '10:00', '22:00', 3, ['在书店', '在阳台', '在哥哥那儿']],
    ['🛒', '买了点东西', '09:00', '21:00', 3, ['去超市', '去便利店']],
    ['🐱', '喂了大运', '07:00', '23:00', 3, ['在家']],
    ['🖼️', '看了个展', '10:00', '18:00', 2, ['去美术馆']],
    ['🧾', '处理了会儿文件', '07:00', '11:00', 3, ['在家', '在书房']]
  ].map(x => ({
    id: lifeLibId('a'), kind: 'action', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4],
    places: (x[5] || []).map(t => P[t]).filter(Boolean)
  }));

  const detail = [
    ['✧', '回来时顺路买了杯咖啡', '15:00', '23:00', 3],
    ['✧', '待了不到半小时', '10:00', '22:00', 2],
    ['✧', '回来的路上买了点吃的', '10:00', '22:00', 2],
    ['✧', '路上堵了一会儿', '07:00', '21:00', 1],
    ['✧', '顺便给大运带了罐头', '10:00', '22:00', 1],
    ['✧', '到家已经有点晚了', '17:00', '03:00', 2]
  ].map(x => ({ id: lifeLibId('d'), kind: 'detail', icon: x[0], text: x[1], from: x[2], to: x[3], weight: x[4] }));

  return whole.concat(place, action, detail);
}

function lifeLibLoad() {
  let raw = null;
  try { raw = localStorage.getItem(LIFE_LIB_KEY); } catch (e) {}
  if (raw === null) {
    const seed = lifeLibSeed();
    lifeLibSave(seed);
    return lifeLibNormalize(seed);
  }
  try {
    return lifeLibNormalize(JSON.parse(raw));
  } catch (e) { return []; }
}

function lifeLibSave(list) {
  try { localStorage.setItem(LIFE_LIB_KEY, JSON.stringify(list || lifeLibrary)); } catch (e) {}
}

let lifeLibrary = lifeLibLoad();
let currentLifeKind = 'all';

function lifeLibImport(list) {
  const incoming = lifeLibNormalize(list);
  if (!incoming.length) return 0;
  const seen = new Set(lifeLibrary.map(x => x.kind + '|' + x.text));
  let added = 0;
  incoming.forEach(x => {
    const key = x.kind + '|' + x.text;
    if (seen.has(key)) return;
    seen.add(key);
    lifeLibrary.push(x);
    added++;
  });
  lifeLibSave();
  return added;
}

function lifeLibByKind(kind) {
  return lifeLibrary.filter(x => x.kind === kind);
}

function lifeLibHours(item, hour) {
  if (!item || !item.from || !item.to) return true;
  const f = parseInt(item.from, 10);
  const t = parseInt(item.to, 10);
  if (isNaN(f) || isNaN(t)) return true;
  if (f <= t) return hour >= f && hour < t;
  return hour >= f || hour < t;
}

function lifeLibPick(list) {
  if (!list || !list.length) return null;
  const total = list.reduce((sum, item) => sum + (item.weight || 1), 0);
  let roll = Math.random() * total;
  for (const item of list) {
    roll -= (item.weight || 1);
    if (roll <= 0) return item;
  }
  return list[list.length - 1];
}

function lifeLibCleanPlaces(item) {
  const ids = new Set(lifeLibByKind('place').map(p => p.id));
  return (item && item.places || []).filter(id => ids.has(id));
}

// 拼一句。返回 null 表示当前时间没有可用素材。
function lifeLibComposeAt(hour) {
  const places = lifeLibByKind('place').filter(p => lifeLibHours(p, hour));
  const actions = lifeLibByKind('action').filter(a => lifeLibHours(a, hour));
  const details = lifeLibByKind('detail').filter(d => lifeLibHours(d, hour));
  const wholes = lifeLibByKind('whole').filter(w => lifeLibHours(w, hour));

  if (wholes.length && (Math.random() < 0.55 || !places.length || !actions.length)) {
    const w = lifeLibPick(wholes);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  if (!places.length || !actions.length) {
    const w = lifeLibPick(wholes);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  // 地点和动作必须互相认，不能先挑地点再硬塞一个不搭的动作。
  const bag = [];
  places.forEach(p => { for (let i = 0; i < Math.max(1, p.weight || 1); i++) bag.push(p); });
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = bag[i]; bag[i] = bag[j]; bag[j] = t;
  }
  let place = null;
  let action = null;
  for (const p of bag) {
    const compatible = actions.filter(a => {
      const raw = Array.isArray(a.places) ? a.places : [];
      if (!raw.length) return true;
      return lifeLibCleanPlaces(a).indexOf(p.id) >= 0;
    });
    if (compatible.length) { place = p; action = lifeLibPick(compatible); break; }
  }
  if (!place || !action) {
    const w = lifeLibPick(wholes);
    return w ? { text: w.text, icon: w.icon || '·' } : null;
  }
  let text = place.text + action.text;
  let icon = action.icon || place.icon || '·';
  if (details.length && Math.random() < 0.45) {
    // 在家/在书房这类没出门的地点，不要接“回来的路上”这种细节。
    const stay = /^在/.test(place.text);
    const fit = details.filter(d => {
      if (stay && /^(回来|路上|到家)/.test(d.text)) return false;
      // 动作里已经说了“待了/吃了”，句尾就别再重复一遍。
      if (d.text.indexOf('待了') >= 0 && action.text.indexOf('待了') >= 0) return false;
      if (d.text.indexOf('吃了') >= 0 && action.text.indexOf('吃了') >= 0) return false;
      return true;
    });
    const detail = fit.length ? lifeLibPick(fit) : null;
    if (detail) text += '，' + detail.text;
  }
  return { text: text, icon: icon };
}

// 给归来记录按时间取一条，并避免和已用过的重复。
function lifePickAt(time) {
  return lifeLibComposeAt(new Date(time).getHours());
}

// ===== 生活片段编辑弹窗 =====
let lifeEditingId = null;
let lifePickingKind = 'whole';

function lifeLibTimeValue(v) {
  return lifeLibTimeText(v) || '';
}

function lifeEditorEl() {
  let modal = document.getElementById('lifeEditorModal');
  if (modal) return modal;
  modal = document.createElement('div');
  modal.id = 'lifeEditorModal';
  modal.className = 'modal';
  modal.innerHTML = `<div class="panel card-editor-panel life-editor-card">
    <div class="card-editor-head">
      <span>🌙</span>
      <div><h3 id="lifeEditorTitle">新建生活片段</h3><p>用于「归来记录」，不参与聊天回复</p></div>
      <button type="button" class="life-head-del" id="lifeDeleteBtn">删除</button>
    </div>
    <div class="life-editor-body">
      <label class="life-field"><span>分类</span><select id="lifeKindSel"></select></label>
      <label class="life-field"><span>文字</span><input id="lifeTextInput" type="text" maxlength="60" placeholder="例如：去楼下买了早餐和咖啡"></label>
      <div class="life-field-row">
        <label class="life-field life-field-icon"><span>图标</span><input id="lifeIconInput" type="text" maxlength="4" placeholder="☕"></label>
        <label class="life-field life-field-weight"><span>权重</span><input id="lifeWeightInput" type="number" min="1" max="9" value="3"></label>
      </div>
      <p class="life-editor-hint">权重：1 很少出现 · 3 一般 · 5 经常出现，数字越大越容易被抽到。</p>
      <div class="life-field-row">
        <label class="life-field"><span>从</span><input id="lifeFromInput" type="time" value=""></label>
        <label class="life-field"><span>到</span><input id="lifeToInput" type="time" value=""></label>
      </div>
      <p class="life-editor-hint">不填时段＝任何时间都可能出现；跨零点可以写 22:00 到 02:00。</p>
      <div class="life-editor-places" id="lifeEditorPlaces"></div>
      <div class="life-editor-preview" id="lifeEditorPreview"></div>
      <button type="button" class="life-try" id="lifePreviewBtn">试拼一句看看</button>
    </div>
    <div class="btns"><button class="btn-cancel" id="lifeCancelBtn">取消</button><button class="btn-save" id="lifeSaveBtn">保存</button></div>
  </div>`;
  document.body.appendChild(modal);
  modal.onclick = e => { if (e.target === modal) modal.classList.remove('show'); };
  const kindSel = modal.querySelector('#lifeKindSel');
  Object.keys(LIFE_KINDS).forEach(k => {
    const opt = document.createElement('option');
    opt.value = k; opt.textContent = LIFE_KINDS[k];
    kindSel.appendChild(opt);
  });
  kindSel.onchange = () => {
    lifePickingKind = kindSel.value;
    const iconInput = modal.querySelector('#lifeIconInput');
    if (!iconInput.value) iconInput.value = LIFE_KIND_ICONS[lifePickingKind] || '';
    lifeRenderPlaceOptions();
  };
  modal.querySelector('#lifeCancelBtn').onclick = () => modal.classList.remove('show');
  modal.querySelector('#lifePreviewBtn').onclick = () => {
    const preview = modal.querySelector('#lifeEditorPreview');
    const sample = lifeLibComposeAt(new Date().getHours());
    preview.textContent = sample ? '现在可能拼成：' + sample.text : '这个时间没有可用素材，检查一下时段。';
    preview.classList.add('show');
  };
  modal.querySelector('#lifeSaveBtn').onclick = lifeEditorSave;
  modal.querySelector('#lifeDeleteBtn').onclick = lifeEditorDelete;
  return modal;
}

function lifeRenderPlaceOptions() {
  const modal = document.getElementById('lifeEditorModal');
  if (!modal) return;
  const wrap = modal.querySelector('#lifeEditorPlaces');
  const sel = modal.querySelector('#lifeKindSel');
  const isAction = sel && sel.value === 'action';
  wrap.style.display = isAction ? 'block' : 'none';
  if (!isAction) return;
  const checked = new Set((lifeEditorPlaceCache || []));
  const places = lifeLibByKind('place');
  wrap.innerHTML = '<b>能搭哪些地点</b><small>不勾＝不限</small>' + (places.length
    ? places.map(p => `<label><input type="checkbox" value="${p.id}" ${checked.has(p.id) ? 'checked' : ''}><span>${lifeSafe(p.icon)} ${lifeSafe(p.text)}</span></label>`).join('')
    : '<p class="life-editor-hint">还没有地点条目，先在「地点」分类里加几条。</p>');
}

let lifeEditorPlaceCache = [];

function lifeSafe(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function openLifeEditor(item) {
  const modal = lifeEditorEl();
  lifeEditingId = item ? item.id : null;
  lifeEditorPlaceCache = item && Array.isArray(item.places) ? item.places.slice() : [];
  modal.querySelector('#lifeEditorTitle').textContent = item ? '编辑生活片段' : '新建生活片段';
  modal.querySelector('#lifeKindSel').value = item ? item.kind : (LIFE_KINDS[currentLifeKind] ? currentLifeKind : 'whole');
  modal.querySelector('#lifeTextInput').value = item ? item.text : '';
  modal.querySelector('#lifeIconInput').value = item ? item.icon : '';
  modal.querySelector('#lifeWeightInput').value = item ? item.weight : 3;
  modal.querySelector('#lifeFromInput').value = item ? lifeLibTimeValue(item.from) : '';
  modal.querySelector('#lifeToInput').value = item ? lifeLibTimeValue(item.to) : '';
  modal.querySelector('#lifeEditorPreview').classList.remove('show');
  modal.querySelector('#lifeEditorPreview').textContent = '';
  modal.querySelector('#lifeDeleteBtn').style.display = item ? 'inline-block' : 'none';
  lifePickingKind = modal.querySelector('#lifeKindSel').value;
  lifeRenderPlaceOptions();
  modal.classList.add('show');
  setTimeout(() => modal.querySelector('#lifeTextInput').focus(), 60);
}

function lifeEditorSave() {
  const modal = document.getElementById('lifeEditorModal');
  if (!modal) return;
  const text = modal.querySelector('#lifeTextInput').value.trim();
  if (!text) return showToast('内容不能为空');
  const kind = modal.querySelector('#lifeKindSel').value;
  const data = {
    kind: kind,
    text: text,
    val: text,
    icon: modal.querySelector('#lifeIconInput').value.trim() || LIFE_KIND_ICONS[kind] || '·',
    from: lifeLibTimeText(modal.querySelector('#lifeFromInput').value),
    to: lifeLibTimeText(modal.querySelector('#lifeToInput').value),
    weight: Math.min(9, Math.max(1, parseInt(modal.querySelector('#lifeWeightInput').value, 10) || 3)),
    places: kind === 'action'
      ? Array.from(modal.querySelectorAll('#lifeEditorPlaces input:checked')).map(el => el.value)
      : []
  };
  if (lifeEditingId) {
    const item = lifeLibrary.find(x => x.id === lifeEditingId);
    if (item) Object.assign(item, data);
  } else {
    lifeLibrary.push(Object.assign({ id: lifeLibId(kind.charAt(0)) }, data));
  }
  lifeLibSave();
  modal.classList.remove('show');
  if (typeof refreshCardsUI === 'function') refreshCardsUI();
  showToast('已保存');
}

function lifeEditorDelete() {
  if (!lifeEditingId) return;
  const run = () => {
    lifeLibrary = lifeLibrary.filter(x => x.id !== lifeEditingId);
    lifeLibSave();
    const modal = document.getElementById('lifeEditorModal');
    if (modal) modal.classList.remove('show');
    if (typeof refreshCardsUI === 'function') refreshCardsUI();
    showToast('已删除');
  };
  if (typeof showConfirm === 'function') showConfirm('删除生活片段', '确定删除这一条吗？', run);
  else if (confirm('确定删除这一条吗？')) run();
}
