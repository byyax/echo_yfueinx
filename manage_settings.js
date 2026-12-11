const delaySlider = document.getElementById('setReplyDelay');
if(delaySlider) delaySlider.oninput = function() {
  const value = parseFloat(this.value) || 0.5;
  document.getElementById('delayText').textContent = value.toFixed(1) + ' 分钟';
  // 滑块一改就立即用于下一条回复，不用等点保存。
  chatSettings.replyDelay = value;
};

const countSlider = document.getElementById('setReplyCount');
if(countSlider) countSlider.oninput = function() {
  const value = Math.max(1, Math.min(5, parseInt(this.value, 10) || 1));
  document.getElementById('countText').textContent = value + ' 条';
  // 和延迟滑块一样，改完就立即用于下一次主动回复。
  chatSettings.replyCount = value;
};

const sigSlider = document.getElementById('setSigTimer');
if(sigSlider) sigSlider.oninput = function() { document.getElementById('sigTimeText').textContent = this.value + ' 分钟'; };

function syncAutoReplyLimits() {
  const timeEl = document.getElementById('setAutoReplyTime');
  const countEl = document.getElementById('setAutoReplyCount');
  const timeText = document.getElementById('autoReplyTimeText');
  const countText = document.getElementById('autoReplyCountText');
  if (!timeEl || !countEl) return;
  const interval = parseInt(timeEl.value, 10) || 0;
  const max = (typeof autoReplyMaxFor === 'function' ? autoReplyMaxFor(interval) : 5) || 1;
  countEl.max = String(max);
  let count = parseInt(countEl.value, 10) || 1;
  if (count > max) count = max;
  if (count < 1) count = 1;
  countEl.value = String(count);
  chatSettings.autoReplyTime = interval;
  chatSettings.autoReplyCount = count;
  if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
  if (timeText) timeText.textContent = interval + ' 分钟';
  if (countText) countText.textContent = interval > 0 ? `${count} 条（该间隔最多 ${max} 条）` : `${count} 条`;
}

const arTimeSlider = document.getElementById('setAutoReplyTime');
if(arTimeSlider) arTimeSlider.oninput = function() { syncAutoReplyLimits(); };

const arCountSlider = document.getElementById('setAutoReplyCount');
if(arCountSlider) arCountSlider.oninput = function() { syncAutoReplyLimits(); };

setTimeout(syncAutoReplyLimits, 0);

function updatePatPreview() {
  const actionInput = document.getElementById('setMyPatAction');
  const suffixInput = document.getElementById('setMyPatSuffix');
  const previewEl = document.getElementById('patPreviewText');
  if (!previewEl) return;
  const myName = (document.getElementById('setMyName')?.value.trim()) || chatSettings.myName || '你';
  const otherName = (document.getElementById('setOtherName')?.value.trim()) || chatSettings.otherName || '对方';
  const action = (actionInput?.value.trim()) || '拍了拍';
  const suffix = (suffixInput?.value.trim()) || '';
  previewEl.textContent = `${myName} ${action} ${otherName}${suffix ? ' ' + suffix : ''}`;
}

const setMyNameInput = document.getElementById('setMyName');
if (setMyNameInput) setMyNameInput.addEventListener('input', (e) => {
  const show = document.getElementById('patMyNameShow');
  if (show) show.textContent = e.target.value.trim() || '你';
  updatePatPreview();
});
const setOtherNameInput = document.getElementById('setOtherName');
if (setOtherNameInput) setOtherNameInput.addEventListener('input', (e) => {
  const show = document.getElementById('patOtherNameShow');
  if (show) show.textContent = e.target.value.trim() || '对方';
  updatePatPreview();
});
const setPatActionInput = document.getElementById('setMyPatAction');
if (setPatActionInput) setPatActionInput.addEventListener('input', updatePatPreview);
const setPatSuffixInput = document.getElementById('setMyPatSuffix');
if (setPatSuffixInput) setPatSuffixInput.addEventListener('input', updatePatPreview);

// ===== 个人资料：昵称库 / 设置分页 =====
let myNicknameDraft = [];
let otherNicknameDraft = [];

function loadNicknameDrafts() {
  myNicknameDraft = Array.isArray(chatSettings.myNicknames) ? chatSettings.myNicknames.slice() : [];
  otherNicknameDraft = Array.isArray(chatSettings.otherNicknames) ? chatSettings.otherNicknames.slice() : [];
}

function renderNicknameChips() {
  const render = (id, list, which) => {
    const box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('span');
      empty.className = 'nickname-empty';
      empty.textContent = '还没有添加昵称';
      box.appendChild(empty);
      return;
    }
    list.forEach((name, idx) => {
      const chip = document.createElement('span');
      chip.className = 'nickname-chip';
      chip.appendChild(document.createTextNode(name));
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = '×';
      del.title = '删除昵称';
      del.onclick = () => {
        list.splice(idx, 1);
        renderNicknameChips();
        markSettingsDirty();
      };
      chip.appendChild(del);
      box.appendChild(chip);
    });
  };
  render('myNicknameChips', myNicknameDraft, 'my');
  render('otherNicknameChips', otherNicknameDraft, 'other');
}

function addNickname(which) {
  const input = document.getElementById(which === 'my' ? 'newMyNickname' : 'newOtherNickname');
  if (!input) return;
  const name = input.value.trim();
  if (!name) return;
  const list = which === 'my' ? myNicknameDraft : otherNicknameDraft;
  if (!list.includes(name)) list.push(name);
  input.value = '';
  renderNicknameChips();
  markSettingsDirty();
}

function activateSettingsTab(tab) {
  const name = tab || 'profile';
  document.querySelectorAll('[data-settings-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.settingsTab === name);
  });
  document.querySelectorAll('#pageSettings [data-settings-pane]').forEach(group => {
    group.classList.toggle('settings-pane-hidden', group.dataset.settingsPane !== name);
  });
}

function prepareSettingsUI() {
  loadNicknameDrafts();
  renderNicknameChips();
  activateSettingsTab('profile');
}

document.querySelectorAll('[data-settings-tab]').forEach(btn => {
  btn.onclick = () => activateSettingsTab(btn.dataset.settingsTab);
});
const addMyNicknameBtn = document.getElementById('addMyNicknameBtn');
if (addMyNicknameBtn) addMyNicknameBtn.onclick = () => addNickname('my');
const addOtherNicknameBtn = document.getElementById('addOtherNicknameBtn');
if (addOtherNicknameBtn) addOtherNicknameBtn.onclick = () => addNickname('other');
['newMyNickname', 'newOtherNickname'].forEach(id => {
  const input = document.getElementById(id);
  if (!input) return;
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addNickname(id === 'newMyNickname' ? 'my' : 'other');
    }
  });
});

// ===== 界面配色：点一下即时预览，保存后记住 =====
let paletteFilter = 'all';

function renderPaletteGrid() {
  const box = document.getElementById('paletteGrid');
  if (!box) return;
  const list = (typeof PALETTES !== 'undefined') ? PALETTES : [];
  let cur = chatSettings.palette || 'olive';
  // 旧版本存下的配色可能已经删掉了，退回默认的橄榄绿
  if (!list.some(p => p.id === cur)) { cur = 'olive'; chatSettings.palette = cur; }
  let groups = (typeof PALETTE_GROUPS !== 'undefined') ? PALETTE_GROUPS : [{ id: 'all', label: '' }];
  if (paletteFilter !== 'all') groups = groups.filter(g => g.id === paletteFilter);
  box.innerHTML = '';
  groups.forEach(g => {
    const items = list.filter(p => (p.group || 'all') === g.id);
    if (!items.length) return;
    if (g.label) {
      const h = document.createElement('div');
      h.className = 'pal-group-title';
      h.textContent = g.label;
      box.appendChild(h);
    }
    items.forEach(p => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item' + (p.id === cur ? ' active' : '');
      btn.innerHTML = `<span class="pal-dots"><i style="background:${p.main}"></i><i style="background:${p.deep}"></i><i style="background:${p.dot || p.bubble}"></i></span><span class="pal-name">${p.name}</span>`;
      btn.onclick = () => {
        chatSettings.palette = p.id;
        if (typeof applyPalette === 'function') applyPalette(p.id);
        box.querySelectorAll('.palette-item').forEach(o => o.classList.remove('active'));
        btn.classList.add('active');
        markSettingsDirty();
      };
      box.appendChild(btn);
    });
  });
}
const paletteFilterEl = document.getElementById('paletteFilter');
if (paletteFilterEl) {
  paletteFilterEl.querySelectorAll('button').forEach(btn => {
    btn.onclick = () => {
      paletteFilter = btn.dataset.pgroup || 'all';
      paletteFilterEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      renderPaletteGrid();
    };
  });
}
renderPaletteGrid();

// ===== 修复5：头像/壁纸先暂存，点右上角保存才真正生效 =====
let pendingSettings = null; // { otherAvatar, myAvatar, wallpaper } 未保存的暂存
let settingsDirty = false;

function markSettingsDirty() { settingsDirty = true; }

// 配色区展开 / 收起
const paletteScrollEl = document.getElementById('paletteScroll');
const paletteExpandBtn = document.getElementById('paletteExpandBtn');
if (paletteScrollEl && paletteExpandBtn) {
  paletteExpandBtn.onclick = () => {
    const expanded = paletteScrollEl.classList.toggle('expanded');
    paletteExpandBtn.textContent = expanded ? '收起' : '展开';
  };
}

// 文件选择：显示"已选择"之类的状态
function setFileLabel(inputId, text) {
  const el = document.getElementById(inputId + 'Name');
  if (el) el.textContent = text;
}
function fileLabel(value, name) {
  if (!value) return '';
  return name ? '已选择 · ' + name : '已选择';
}
function refreshFileLabels() {
  setFileLabel('setOtherAvatar', fileLabel(chatSettings.otherAvatar, chatSettings.otherAvatarName));
  setFileLabel('setMyAvatar', fileLabel(chatSettings.myAvatar, chatSettings.myAvatarName));
  setFileLabel('setWallpaper', fileLabel(chatSettings.wallpaper, chatSettings.wallpaperName));
}
refreshFileLabels();

function bindAvatarUpload(inputId, settingKey) {
  const input = document.getElementById(inputId);
  if (!input) return;
  if (settingKey === 'wallpaper') {
    // 壁纸不裁剪，但也先暂存
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (!pendingSettings) pendingSettings = {};
        pendingSettings.wallpaper = ev.target.result;
        pendingSettings.wallpaperName = file.name || '';
        setFileLabel('setWallpaper', file.name ? '已选择 · ' + file.name : '已选择');
        markSettingsDirty();
        showToast('壁纸已选择，记得点右上角保存');
      };
      reader.readAsDataURL(file);
      input.value = '';
    };
    return;
  }
  input.onchange = (e) => startCrop(e, settingKey);
}
bindAvatarUpload('setOtherAvatar', 'otherAvatar');
bindAvatarUpload('setMyAvatar', 'myAvatar');
bindAvatarUpload('setWallpaper', 'wallpaper');

// 恢复默认头像 / 壁纸：先暂存，点保存后才生效
const resetAvatarsBtn = document.getElementById('resetAvatars');
if (resetAvatarsBtn) {
  resetAvatarsBtn.onclick = () => {
    showConfirm('恢复默认头像', '将清除你和对方的自定义头像，恢复默认显示。确定吗？', () => {
      if (!pendingSettings) pendingSettings = {};
      pendingSettings.otherAvatar = '';
      pendingSettings.otherAvatarName = '';
      pendingSettings.myAvatar = '';
      pendingSettings.myAvatarName = '';
      setFileLabel('setOtherAvatar', '');
      setFileLabel('setMyAvatar', '');
      markSettingsDirty();
      showToast('已恢复默认头像，点击保存后生效');
    });
  };
}
const resetWallpaperBtn = document.getElementById('resetWallpaper');
if (resetWallpaperBtn) {
  resetWallpaperBtn.onclick = () => {
    showConfirm('恢复默认壁纸', '将清除当前聊天壁纸，恢复默认背景。确定吗？', () => {
      if (!pendingSettings) pendingSettings = {};
      pendingSettings.wallpaper = '';
      pendingSettings.wallpaperName = '';
      setFileLabel('setWallpaper', '');
      markSettingsDirty();
      showToast('已恢复默认壁纸，点击保存后生效');
    });
  };
}

// ===== 裁剪弹窗逻辑（方形/圆形；裁剪框最大范围=原图短边，拉条用于放大） =====
let cropTargetKey = '';
let cropFileName = '';
let cropShape = 'square';
const cropContainer = document.getElementById('cropContainer');
const cropImgEl = document.getElementById('cropImage');
const cropZoom = document.getElementById('cropZoom');
const cropWindowEl = document.getElementById('cropWindow');
let cropState = { x: 0, y: 0, scale: 1, baseScale: 1 };
let cropDragging = false, cropStartX = 0, cropStartY = 0;
const CROP_BOX = 260, CROP_WIN = 200, CROP_PAD = (CROP_BOX - CROP_WIN) / 2;

function setCropShape(shape) {
  cropShape = shape;
  if (cropWindowEl) cropWindowEl.classList.toggle('circle', shape === 'circle');
  const sq = document.getElementById('cropShapeSquare');
  const ci = document.getElementById('cropShapeCircle');
  if (sq) sq.classList.toggle('primary', shape === 'square');
  if (ci) ci.classList.toggle('primary', shape === 'circle');
}
const cropShapeSquareBtn = document.getElementById('cropShapeSquare');
if (cropShapeSquareBtn) cropShapeSquareBtn.onclick = () => setCropShape('square');
const cropShapeCircleBtn = document.getElementById('cropShapeCircle');
if (cropShapeCircleBtn) cropShapeCircleBtn.onclick = () => setCropShape('circle');

function clampCrop() {
  const w = cropImgEl.naturalWidth * cropState.scale;
  const h = cropImgEl.naturalHeight * cropState.scale;
  cropState.x = Math.min(CROP_PAD, Math.max(CROP_PAD + CROP_WIN - w, cropState.x));
  cropState.y = Math.min(CROP_PAD, Math.max(CROP_PAD + CROP_WIN - h, cropState.y));
}
function applyCropTransform() {
  clampCrop();
  cropImgEl.style.transform = `translate(${cropState.x}px, ${cropState.y}px) scale(${cropState.scale})`;
}

function startCrop(event, settingKey) {
  const file = event.target.files[0]; if (!file) return;
  cropTargetKey = settingKey;
  cropFileName = file.name || '';
  const reader = new FileReader();
  reader.onload = (e) => {
    cropImgEl.src = e.target.result;
    cropImgEl.onload = () => {
      // 基础缩放：让原图短边正好铺满裁剪框，即裁剪框最大范围=原图短边
      cropState.baseScale = CROP_WIN / Math.min(cropImgEl.naturalWidth, cropImgEl.naturalHeight);
      cropZoom.value = 1;
      cropState.scale = cropState.baseScale;
      const w = cropImgEl.naturalWidth * cropState.scale;
      const h = cropImgEl.naturalHeight * cropState.scale;
      cropState.x = (CROP_BOX - w) / 2;
      cropState.y = (CROP_BOX - h) / 2;
      setCropShape(cropShape);
      applyCropTransform();
      document.getElementById('cropModal').classList.add('show');
    };
  };
  reader.readAsDataURL(file); event.target.value = '';
}

if (cropContainer) {
  cropContainer.onmousedown = cropContainer.ontouchstart = (e) => {
    cropDragging = true; const cx = e.touches ? e.touches[0].clientX : e.clientX; const cy = e.touches ? e.touches[0].clientY : e.clientY;
    cropStartX = cx - cropState.x; cropStartY = cy - cropState.y;
  };
  cropContainer.onmousemove = cropContainer.ontouchmove = (e) => {
    if (!cropDragging) return; e.preventDefault(); const cx = e.touches ? e.touches[0].clientX : e.clientX; const cy = e.touches ? e.touches[0].clientY : e.clientY;
    cropState.x = cx - cropStartX; cropState.y = cy - cropStartY; applyCropTransform();
  };
  cropContainer.onmouseup = cropContainer.ontouchend = cropContainer.onmouseleave = () => { cropDragging = false; };
}
if (cropZoom) cropZoom.oninput = function() {
  const oldW = cropImgEl.naturalWidth * cropState.scale;
  const oldH = cropImgEl.naturalHeight * cropState.scale;
  const cx = cropState.x + oldW / 2, cy = cropState.y + oldH / 2;
  cropState.scale = cropState.baseScale * parseFloat(this.value);
  const newW = cropImgEl.naturalWidth * cropState.scale;
  const newH = cropImgEl.naturalHeight * cropState.scale;
  cropState.x = cx - newW / 2; cropState.y = cy - newH / 2;
  applyCropTransform();
};

document.getElementById('cancelCrop').onclick = () => document.getElementById('cropModal').classList.remove('show');
document.getElementById('confirmCrop').onclick = () => {
  // 输出 400×400，头像放大时更清楚
  const OUT = 400;
  const canvas = document.createElement('canvas'); canvas.width = OUT; canvas.height = OUT; const ctx = canvas.getContext('2d');
  const sx = (CROP_PAD - cropState.x) / cropState.scale;
  const sy = (CROP_PAD - cropState.y) / cropState.scale;
  const sSize = CROP_WIN / cropState.scale;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cropImgEl, sx, sy, sSize, sSize, 0, 0, OUT, OUT);
  let base64;
  if (cropShape === 'circle') {
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath(); ctx.arc(OUT / 2, OUT / 2, OUT / 2, 0, Math.PI * 2); ctx.fill();
    base64 = canvas.toDataURL('image/png');
  } else {
    base64 = canvas.toDataURL('image/jpeg', 0.92);
  }
  if (!pendingSettings) pendingSettings = {};
  pendingSettings[cropTargetKey] = base64;
  pendingSettings[cropTargetKey + 'Name'] = cropFileName;
  const inputIdMap = { otherAvatar: 'setOtherAvatar', myAvatar: 'setMyAvatar' };
  if (inputIdMap[cropTargetKey]) {
    setFileLabel(inputIdMap[cropTargetKey], cropFileName ? '已选择 · ' + cropFileName : '已选择');
  }
  markSettingsDirty();
  document.getElementById('cropModal').classList.remove('show');
  showToast('已裁剪，点右上角保存后生效');
};

// ===== 保存 =====
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
if (saveSettingsBtn) {
  saveSettingsBtn.onclick = () => {
    chatSettings.otherName = (document.getElementById('setOtherName').value.trim()) || '对方';
    chatSettings.myName = (document.getElementById('setMyName').value.trim()) || '你';
    chatSettings.otherUsername = (document.getElementById('setOtherUsername').value.trim()) || '';
    chatSettings.myUsername = (document.getElementById('setMyUsername').value.trim()) || '';
    chatSettings.otherRemark = (document.getElementById('setOtherRemark').value.trim()) || '';
    chatSettings.myRemark = (document.getElementById('setMyRemark').value.trim()) || '';
    chatSettings.otherUseRemark = !!document.getElementById('setOtherUseRemark').checked;
    chatSettings.myUseRemark = !!document.getElementById('setMyUseRemark').checked;
    chatSettings.myNicknames = myNicknameDraft.slice();
    chatSettings.otherNicknames = otherNicknameDraft.slice();
    chatSettings.myPatAction = (document.getElementById('setMyPatAction').value.trim()) || '拍了拍';
    chatSettings.myPatSuffix = (document.getElementById('setMyPatSuffix').value.trim()) || '';
    chatSettings.replyDelay = parseFloat(document.getElementById('setReplyDelay').value) || 0.5;
    chatSettings.replyCount = parseInt(document.getElementById('setReplyCount').value) || 1;
    chatSettings.sigTimer = Math.max(15, parseInt(document.getElementById('setSigTimer').value) || 15);
    chatSettings.autoReplyTime = parseInt(document.getElementById('setAutoReplyTime').value) || 0;
    chatSettings.autoReplyCount = parseInt(document.getElementById('setAutoReplyCount').value) || 1;
    const absenceEl = document.getElementById('setAbsenceMsg');
    if (absenceEl) chatSettings.absenceMsg = absenceEl.value || 'low';
    const returnLogEl = document.getElementById('setReturnLog');
    if (returnLogEl) chatSettings.returnLog = returnLogEl.checked;
    
    const timeRadio = document.querySelector('input[name="timeFormat"]:checked');
    if(timeRadio) chatSettings.timeFormat = timeRadio.value;

    const hourRadio = document.querySelector('input[name="hourFormat"]:checked');
    if(hourRadio) chatSettings.hourFormat = hourRadio.value;

    const typingBox = document.getElementById('setShowTyping');
    if (typingBox) chatSettings.showTyping = typingBox.checked;

    const soundBox = document.getElementById('setSound');
    if (soundBox) chatSettings.sound = soundBox.checked;

    const readBox = document.getElementById('setReadReceipts');
    if (readBox) chatSettings.readReceipts = readBox.checked;

    const notifyBox = document.getElementById('setNotifications');
    if (notifyBox) {
      chatSettings.notifications = notifyBox.checked;
      if (notifyBox.checked && typeof requestNotifyPermission === 'function') {
        requestNotifyPermission().then(ok => {
          if (!ok) {
            chatSettings.notifications = false;
            if (notifyBox) notifyBox.checked = false;
            saveAllData();
            showToast('通知权限未开启，手机通知已关闭');
          }
        });
      }
    }

    const moodBox = document.getElementById('setMoodEnabled');
    if (moodBox) chatSettings.moodEnabled = moodBox.checked;

    const bootTintBox = document.getElementById('setBootTint');
    if (bootTintBox) chatSettings.bootTint = bootTintBox.checked;

    const decorationsBox = document.getElementById('setDecorations');
    if (decorationsBox) chatSettings.decorations = decorationsBox.checked;
    if (typeof applyDecorationsSetting === 'function') applyDecorationsSetting();

    const animationsBox = document.getElementById('setAnimations');
    if (animationsBox) chatSettings.animations = animationsBox.checked;
    if (typeof applyAnimationsSetting === 'function') applyAnimationsSetting();

    // 暂存的图片正式写入
    if (pendingSettings) {
      if (pendingSettings.otherAvatar !== undefined) chatSettings.otherAvatar = pendingSettings.otherAvatar;
      if (pendingSettings.otherAvatarName !== undefined) chatSettings.otherAvatarName = pendingSettings.otherAvatarName;
      if (pendingSettings.myAvatar !== undefined) chatSettings.myAvatar = pendingSettings.myAvatar;
      if (pendingSettings.myAvatarName !== undefined) chatSettings.myAvatarName = pendingSettings.myAvatarName;
      if (pendingSettings.wallpaper !== undefined) chatSettings.wallpaper = pendingSettings.wallpaper;
      if (pendingSettings.wallpaperName !== undefined) chatSettings.wallpaperName = pendingSettings.wallpaperName;
      pendingSettings = null;
    }

    saveAllData();
    if (typeof scheduleAutoCycle === 'function') scheduleAutoCycle();
    if (typeof applyPalette === 'function') applyPalette(chatSettings.palette || 'olive');
    applyChatSettings();
    if (typeof refreshReadReceiptUI === 'function') refreshReadReceiptUI();
    if (typeof refreshMood === 'function') refreshMood(true);
    settingsDirty = false;
    showToast('保存成功');
    switchPage('pageManager');
  };
}

// ===== 修复5：退出时若有未保存改动，弹窗询问 =====
function settingsExitGuard(doExit) {
  if (!settingsDirty) { doExit(); return; }
  const modal = document.getElementById('unsavedModal');
  if (!modal) { doExit(); return; }
  modal.classList.add('show');
  document.getElementById('unsavedSaveBtn').onclick = () => {
    modal.classList.remove('show');
    settingsDirty = false;
    if (saveSettingsBtn) saveSettingsBtn.click();
  };
  document.getElementById('unsavedDiscardBtn').onclick = () => {
    modal.classList.remove('show');
    settingsDirty = false;
    pendingSettings = null;
    doExit();
  };
  document.getElementById('unsavedStayBtn').onclick = () => modal.classList.remove('show');
}

const backFromSettingsBtn = document.getElementById('backFromSettings');
if (backFromSettingsBtn) backFromSettingsBtn.onclick = () => settingsExitGuard(() => switchPage('pageManager'));

// 页面上任何输入都标记为脏
['setOtherName','setOtherUsername','setOtherRemark','setMyName','setMyUsername','setMyRemark','setMyPatAction','setMyPatSuffix'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', markSettingsDirty);
});
['setOtherUseRemark','setMyUseRemark'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', markSettingsDirty);
});
['setReplyDelay','setReplyCount','setSigTimer','setAutoReplyTime','setAutoReplyCount'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', markSettingsDirty);
});
const absenceMsgEl = document.getElementById('setAbsenceMsg');
if (absenceMsgEl) absenceMsgEl.addEventListener('change', markSettingsDirty);
const returnLogEl = document.getElementById('setReturnLog');
if (returnLogEl) returnLogEl.addEventListener('change', markSettingsDirty);
document.querySelectorAll('input[name="timeFormat"]').forEach(r => r.addEventListener('change', () => { markSettingsDirty(); updateTimeChipLabels(); }));
document.querySelectorAll('input[name="hourFormat"]').forEach(r => r.addEventListener('change', () => { markSettingsDirty(); updateTimeChipLabels(); }));

// 两个选项联动更新示例文案
function updateTimeChipLabels() {
  const withSec = (document.querySelector('input[name="timeFormat"]:checked') || {}).value === 'hms';
  const l12 = document.getElementById('hour12Label');
  const l24 = document.getElementById('hour24Label');
  if (l12) l12.textContent = withSec ? '12小时 (10:30:25am)' : '12小时 (10:30pm)';
  if (l24) l24.textContent = withSec ? '24小时 (22:30:25)' : '24小时 (22:30)';
}
const typingBoxEl = document.getElementById('setShowTyping');
if (typingBoxEl) typingBoxEl.addEventListener('change', markSettingsDirty);
const soundBoxEl = document.getElementById('setSound');
if (soundBoxEl) soundBoxEl.addEventListener('change', markSettingsDirty);
const readBoxEl = document.getElementById('setReadReceipts');
if (readBoxEl) readBoxEl.addEventListener('change', markSettingsDirty);
const notifyBoxEl = document.getElementById('setNotifications');
if (notifyBoxEl) notifyBoxEl.addEventListener('change', markSettingsDirty);
const moodBoxEl = document.getElementById('setMoodEnabled');
if (moodBoxEl) moodBoxEl.addEventListener('change', markSettingsDirty);
const bootTintBoxEl = document.getElementById('setBootTint');
if (bootTintBoxEl) bootTintBoxEl.addEventListener('change', markSettingsDirty);
const decorationsBoxEl = document.getElementById('setDecorations');
if (decorationsBoxEl) decorationsBoxEl.addEventListener('change', markSettingsDirty);
const animationsBoxEl = document.getElementById('setAnimations');
if (animationsBoxEl) animationsBoxEl.addEventListener('change', markSettingsDirty);
// 图标色调：原色 / 柔和 / 跟随配色
const iconTintSeg = document.getElementById('iconTintSeg');
function renderIconTintSeg() {
  if (!iconTintSeg) return;
  const mode = chatSettings.iconTint || 'off';
  iconTintSeg.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
}
if (iconTintSeg) {
  iconTintSeg.querySelectorAll('button').forEach(btn => {
    btn.onclick = () => {
      chatSettings.iconTint = btn.dataset.mode;
      if (typeof applyIconTint === 'function') applyIconTint();
      renderIconTintSeg();
      markSettingsDirty();
    };
  });
}
renderIconTintSeg();
document.querySelectorAll('.theme-option').forEach(opt => opt.addEventListener('click', markSettingsDirty));