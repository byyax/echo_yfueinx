// ===== 照片裁剪：拖动 / 双指缩放 / 自由旋转 =====
let photoEditorImage = null;
let photoEditorCallback = null;
let photoEditorScale = 1;
let photoEditorBase = 1;
let photoEditorZoom = 1;
let photoEditorRotate = 0;
let photoEditorPanX = 0;
let photoEditorPanY = 0;
let photoEditorRatio = 4 / 3;
let photoEditorLocked = false;
let photoEditorFrame = 'none';
let photoEditorDeco = 'none';
const photoEditorPointers = new Map();
let photoEditorPinch = null;

function photoEditorApply() {
  const img = document.getElementById('photoCropImg');
  const view = document.getElementById('photoCropViewport');
  const zoomEl = document.getElementById('photoCropZoom');
  const rotateEl = document.getElementById('photoCropRotate');
  const rot = document.getElementById('photoRotateHandle');
  if (!img || !view || !photoEditorImage) return;
  const w = view.clientWidth, h = view.clientHeight;
  const iw = photoEditorImage.naturalWidth || 1;
  const ih = photoEditorImage.naturalHeight || 1;
  photoEditorBase = Math.max(w / iw, h / ih);
  photoEditorScale = photoEditorBase * photoEditorZoom;
  img.style.width = iw + 'px';
  img.style.height = ih + 'px';
  img.style.transform = `translate(-50%,-50%) translate(${photoEditorPanX}px,${photoEditorPanY}px) scale(${photoEditorScale}) rotate(${photoEditorRotate}deg)`;
  if (zoomEl) zoomEl.value = String(photoEditorZoom);
  if (rotateEl) rotateEl.value = String(photoEditorRotate);
  if (rot) rot.textContent = '↻';
  photoEditorUpdateOriginalBox();
}

function photoEditorApplyPreview() {
  const view = document.getElementById('photoCropViewport');
  if (!view) return;
  ['white', 'shadow', 'whiteShadow'].forEach(v => view.classList.remove('frame-' + v));
  ['tape', 'pin', 'stamp', 'clip', 'bow'].forEach(v => view.classList.remove('deco-' + v));
  if (photoEditorFrame && photoEditorFrame !== 'none') view.classList.add('frame-' + photoEditorFrame);
  if (photoEditorDeco && photoEditorDeco !== 'none') view.classList.add('deco-' + photoEditorDeco);
}

function photoEditorLayoutOriginal() {
  const thumb = document.getElementById('photoOriginalThumb');
  const img = document.getElementById('photoOriginalImg');
  if (!thumb || !img || !photoEditorImage) return;
  const iw = photoEditorImage.naturalWidth || 1;
  const ih = photoEditorImage.naturalHeight || 1;
  const maxH = 72, maxW = 112;
  let h = maxH, w = h * (iw / ih);
  if (w > maxW) { w = maxW; h = w * (ih / iw); }
  thumb.style.width = Math.round(w) + 'px';
  thumb.style.height = Math.round(h) + 'px';
  img.src = photoEditorImage.src;
  photoEditorUpdateOriginalBox();
}

function photoEditorUpdateOriginalBox() {
  const thumb = document.getElementById('photoOriginalThumb');
  const view = document.getElementById('photoCropViewport');
  const box = document.getElementById('photoOriginalBox');
  if (!thumb || !view || !box || !photoEditorImage) return;
  const tr = thumb.getBoundingClientRect();
  const vr = view.getBoundingClientRect();
  const iw = photoEditorImage.naturalWidth || 1;
  const ih = photoEditorImage.naturalHeight || 1;
  if (!tr.width || !tr.height || !vr.width || !vr.height || !photoEditorScale) {
    box.style.display = 'none';
    return;
  }
  const fit = Math.min(tr.width / iw, tr.height / ih);
  const dw = iw * fit, dh = ih * fit;
  const ox = (tr.width - dw) / 2, oy = (tr.height - dh) / 2;
  const s = photoEditorScale;
  const x0 = iw / 2 + (-vr.width / 2 - photoEditorPanX) / s;
  const y0 = ih / 2 + (-vr.height / 2 - photoEditorPanY) / s;
  const rw = vr.width / s, rh = vr.height / s;
  const left = Math.max(0, Math.min(dw, ox + x0 * fit));
  const top = Math.max(0, Math.min(dh, oy + y0 * fit));
  const right = Math.max(0, Math.min(dw, ox + (x0 + rw) * fit));
  const bottom = Math.max(0, Math.min(dh, oy + (y0 + rh) * fit));
  box.style.display = right > left && bottom > top ? 'block' : 'none';
  box.style.left = left + 'px';
  box.style.top = top + 'px';
  box.style.width = Math.max(0, right - left) + 'px';
  box.style.height = Math.max(0, bottom - top) + 'px';
}

function photoEditorLayoutViewport() {
  const view = document.getElementById('photoCropViewport');
  if (!view) return;
  if (!photoEditorLocked) {
    view.classList.remove('lock-ratio');
    view.style.removeProperty('width');
    view.style.removeProperty('height');
    view.style.aspectRatio = String(photoEditorRatio);
    return;
  }
  view.classList.add('lock-ratio');
  const panel = view.closest('.photo-editor-panel');
  const panelWidth = panel ? panel.clientWidth : window.innerWidth;
  const availW = Math.max(180, Math.min(panelWidth || 360, 560) - 28);
  const availH = Math.max(230, Math.min(window.innerHeight * 0.48, 500));
  const ratio = photoEditorRatio > 0 ? photoEditorRatio : 3 / 4;
  let w = availW, h = w / ratio;
  if (h > availH) { h = availH; w = h * ratio; }
  // 只定宽，高由比例算，避免宽高分别取整后裁剪比例漂移。
  view.style.width = w.toFixed(2) + 'px';
  view.style.removeProperty('height');
  view.style.aspectRatio = String(ratio);
}

function photoEditorOpen(file, callback, ratio, options) {
  if (!file || !/^image\//.test(file.type)) return;
  const initialRatio = Number(ratio) || 4 / 3;
  const opts = options && typeof options === 'object' ? options : {};
  const reader = new FileReader();
  reader.onload = () => {
    const img = document.getElementById('photoCropImg');
    const view = document.getElementById('photoCropViewport');
    if (!img || !view) return;
    const source = new Image();
    source.onload = () => {
      photoEditorImage = source;
      photoEditorCallback = callback;
      photoEditorZoom = 1;
      photoEditorRotate = 0;
      photoEditorPanX = 0;
      photoEditorPanY = 0;
      photoEditorRatio = initialRatio;
      photoEditorLocked = !!opts.lockRatio;
      photoEditorFrame = 'none';
      photoEditorDeco = 'none';
      const panel = view.closest('.photo-editor-panel');
      if (panel) panel.classList.toggle('photo-lock-mode', photoEditorLocked);
      const title = document.getElementById('photoEditorTitle');
      if (title) title.textContent = opts.title || '裁剪照片';
      photoEditorApplyPreview();
      photoEditorLayoutViewport();
      view.parentElement.querySelectorAll('[data-photo-ratio]').forEach(b => {
        b.classList.toggle('active', !photoEditorLocked && Math.abs(Number(b.dataset.photoRatio) - initialRatio) < 0.01);
      });
      view.parentElement.querySelectorAll('[data-photo-frame]').forEach(b => b.classList.toggle('active', b.dataset.photoFrame === 'none'));
      view.parentElement.querySelectorAll('[data-photo-deco]').forEach(b => b.classList.toggle('active', b.dataset.photoDeco === 'none'));
      img.src = source.src;
      const modal = document.getElementById('photoEditorModal');
      if (modal) modal.classList.add('show');
      requestAnimationFrame(() => {
        photoEditorLayoutViewport();
        photoEditorLayoutOriginal();
        requestAnimationFrame(photoEditorApply);
      });
    };
    source.src = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function photoEditorClose() {
  const modal = document.getElementById('photoEditorModal');
  if (modal) modal.classList.remove('show');
  photoEditorImage = null;
  photoEditorCallback = null;
  photoEditorPointers.clear();
  photoEditorPinch = null;
}

function photoEditorConfirm() {
  if (!photoEditorImage) return;
  const view = document.getElementById('photoCropViewport');
  const w = view.clientWidth, h = view.clientHeight;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * 2));
  // 锁定比例时按比例算高，避免取整后输出和裁剪框差一点。
  canvas.height = photoEditorLocked && photoEditorRatio > 0
    ? Math.max(1, Math.round(canvas.width / photoEditorRatio))
    : Math.max(1, Math.round(h * 2));
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.translate(photoEditorPanX * 2, photoEditorPanY * 2);
  ctx.scale(photoEditorScale * 2, photoEditorScale * 2);
  ctx.rotate(photoEditorRotate * Math.PI / 180);
  ctx.drawImage(photoEditorImage, -photoEditorImage.naturalWidth / 2, -photoEditorImage.naturalHeight / 2);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const cb = photoEditorCallback;
  const options = { frame: photoEditorFrame, deco: photoEditorDeco };
  photoEditorClose();
  if (typeof cb === 'function') cb(dataUrl, options);
}

(function bindPhotoEditor() {
  const modal = document.getElementById('photoEditorModal');
  const view = document.getElementById('photoCropViewport');
  if (!modal || !view) return;
  document.getElementById('photoEditorClose').onclick = photoEditorClose;
  document.getElementById('photoEditorCancel').onclick = photoEditorClose;
  document.getElementById('photoEditorConfirm').onclick = photoEditorConfirm;
  modal.onclick = e => { if (e.target === modal) photoEditorClose(); };

  view.parentElement.querySelectorAll('[data-photo-ratio]').forEach(btn => {
    btn.onclick = () => {
      if (photoEditorLocked) return;
      photoEditorRatio = Number(btn.dataset.photoRatio) || 4 / 3;
      photoEditorLayoutViewport();
      photoEditorPanX = 0; photoEditorPanY = 0;
      requestAnimationFrame(photoEditorApply);
      view.parentElement.querySelectorAll('[data-photo-ratio]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });
  view.parentElement.querySelectorAll('[data-photo-frame]').forEach(btn => {
    btn.onclick = () => {
      photoEditorFrame = btn.dataset.photoFrame;
      photoEditorApplyPreview();
      view.parentElement.querySelectorAll('[data-photo-frame]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });
  view.parentElement.querySelectorAll('[data-photo-deco]').forEach(btn => {
    btn.onclick = () => {
      photoEditorDeco = btn.dataset.photoDeco;
      photoEditorApplyPreview();
      view.parentElement.querySelectorAll('[data-photo-deco]').forEach(b => b.classList.toggle('active', b === btn));
    };
  });
  const zoom = document.getElementById('photoCropZoom');
  if (zoom) zoom.oninput = () => { photoEditorZoom = Number(zoom.value) || 1; photoEditorApply(); };
  const rot = document.getElementById('photoCropRotate');
  if (rot) rot.oninput = () => { photoEditorRotate = Number(rot.value) || 0; photoEditorApply(); };

  const handle = document.getElementById('photoRotateHandle');
  if (handle) {
    let dragging = false, lastX = 0;
    handle.addEventListener('pointerdown', e => {
      e.preventDefault();
      dragging = true; lastX = e.clientX;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', e => {
      if (!dragging) return;
      photoEditorRotate = Math.max(-180, Math.min(180, photoEditorRotate + (e.clientX - lastX) * 0.8));
      lastX = e.clientX;
      photoEditorApply();
    });
    handle.addEventListener('pointerup', () => { dragging = false; });
    handle.addEventListener('pointercancel', () => { dragging = false; });
  }

  view.addEventListener('pointerdown', e => {
    if (!photoEditorImage) return;
    view.setPointerCapture(e.pointerId);
    photoEditorPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (photoEditorPointers.size === 2) {
      const pts = [...photoEditorPointers.values()];
      photoEditorPinch = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        zoom: photoEditorZoom,
        angle: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180 / Math.PI,
        rotate: photoEditorRotate
      };
    }
  });
  view.addEventListener('pointermove', e => {
    if (!photoEditorPointers.has(e.pointerId)) return;
    const prev = photoEditorPointers.get(e.pointerId);
    photoEditorPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (photoEditorPointers.size === 1) {
      photoEditorPanX += e.clientX - prev.x;
      photoEditorPanY += e.clientY - prev.y;
      photoEditorApply();
    } else if (photoEditorPointers.size === 2 && photoEditorPinch) {
      const pts = [...photoEditorPointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180 / Math.PI;
      photoEditorZoom = Math.max(0.4, Math.min(3, photoEditorPinch.zoom * (dist / Math.max(1, photoEditorPinch.dist))));
      photoEditorRotate = Math.max(-180, Math.min(180, photoEditorPinch.rotate + angle - photoEditorPinch.angle));
      photoEditorApply();
    }
  });
  const end = e => {
    photoEditorPointers.delete(e.pointerId);
    if (photoEditorPointers.size < 2) photoEditorPinch = null;
  };
  view.addEventListener('pointerup', end);
  view.addEventListener('pointercancel', end);
  view.addEventListener('wheel', e => {
    if (!photoEditorImage) return;
    e.preventDefault();
    photoEditorZoom = Math.max(0.4, Math.min(3, photoEditorZoom + (e.deltaY < 0 ? 0.08 : -0.08)));
    photoEditorApply();
  }, { passive: false });
  window.addEventListener('resize', () => {
    if (!photoEditorImage || !modal.classList.contains('show')) return;
    photoEditorLayoutViewport();
    photoEditorLayoutOriginal();
    photoEditorApply();
  });
  window.openPhotoEditor = photoEditorOpen;
})();
