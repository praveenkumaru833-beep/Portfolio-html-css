/**
 * Praveen Kumar U — Portfolio Admin CMS Controller
 * Provides full client-side CRUD, drag-and-drop compressed image uploads,
 * reordering, live preview persistence in localStorage, and export/import.
 */

(function () {
  'use strict';

  var Store = window.PortfolioStore;
  if (!Store) {
    console.error('PortfolioStore not loaded. Ensure portfolio-data.js is included before admin.js.');
    return;
  }

  var state = Store.load();
  var activeSection = 'overview';
  var editorSubmitHandler = null;
  var confirmActionHandler = null;
  var toastTimer = null;

  /* --------------------------------------------------------------------------
     Utilities: Toast, Theme, Safe Save, Element Helper
     -------------------------------------------------------------------------- */
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        var val = attrs[key];
        if (val === null || val === undefined || val === false) return;
        if (key === 'className') node.className = val;
        else if (key === 'textContent') node.textContent = val;
        else if (key === 'html') node.innerHTML = val; // Only for static trusted SVG strings
        else if (key.indexOf('on') === 0 && typeof val === 'function') {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else if (val === true) {
          node.setAttribute(key, '');
        } else {
          node.setAttribute(key, String(val));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (child) {
        if (child === null || child === undefined || child === false) return;
        if (typeof child === 'string' || typeof child === 'number') {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      });
    }
    return node;
  }

  var toastEl = document.getElementById('toast');
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    window.requestAnimationFrame(function () {
      toastEl.classList.add('show');
    });
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('show');
      window.setTimeout(function () {
        if (!toastEl.classList.contains('show')) toastEl.hidden = true;
      }, 240);
    }, 2800);
  }

  function persist(message) {
    try {
      state = Store.save(state);
      updateChrome();
      renderOverview();
      updateBackupStats();
      if (message) showToast(message);
      return true;
    } catch (err) {
      var msg =
        err && err.name === 'QuotaExceededError'
          ? 'Storage full! Try removing or using smaller images, or export a JSON backup.'
          : 'Unable to save changes to browser storage.';
      showToast(msg);
      return false;
    }
  }

  function moveItem(arr, index, delta) {
    var next = index + delta;
    if (next < 0 || next >= arr.length) return false;
    var tmp = arr[index];
    arr[index] = arr[next];
    arr[next] = tmp;
    return true;
  }

  function formatDate(iso) {
    if (!iso) return 'Unknown';
    try {
      var d = new Date(iso);
      return d.toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch (e) {
      return iso;
    }
  }

  function slugify(str) {
    return (
      String(str || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'cat-' + Date.now().toString(36)
    );
  }

  function getInitials(text) {
    var clean = String(text || '').trim();
    if (!clean) return 'IMG';
    var parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  /* --------------------------------------------------------------------------
     Theme Toggle
     -------------------------------------------------------------------------- */
  var themeToggle = document.getElementById('theme-toggle');
  function applyTheme(theme, persistTheme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (themeToggle) themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    if (persistTheme) {
      try {
        localStorage.setItem('theme', theme);
      } catch (e) {}
    }
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light', false);
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      showToast('Switched to ' + next + ' theme');
    });
  }

  /* --------------------------------------------------------------------------
     Image Processing & Reusable Drag-and-Drop Uploader Component
     -------------------------------------------------------------------------- */
  function readAndCompressImage(file, maxWidth, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        reject(new Error('Image is too large (max 12 MB source file).'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Failed to read image file.'));
      };
      reader.onload = function () {
        var rawDataUrl = String(reader.result || '');
        if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
          if (rawDataUrl.length > 550 * 1024) {
            reject(new Error('SVG/GIF file is too large for browser storage (~400 KB max).'));
            return;
          }
          resolve({
            dataUrl: rawDataUrl,
            info: Math.round(file.size / 1024) + ' KB',
          });
          return;
        }

        var img = new Image();
        img.onerror = function () {
          reject(new Error('Could not decode image.'));
        };
        img.onload = function () {
          var targetW = img.width;
          var targetH = img.height;
          if (targetW > maxWidth) {
            targetH = Math.round((img.height * maxWidth) / img.width);
            targetW = maxWidth;
          }
          var canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          var ctx = canvas.getContext('2d');
          var outputMime = file.type === 'image/png' && file.size < 180 * 1024 ? 'image/png' : 'image/jpeg';
          if (outputMime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, targetW, targetH);
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          var out = outputMime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
          var approxKb = Math.round((out.length * 0.75) / 1024);
          resolve({
            dataUrl: out,
            info: targetW + '×' + targetH + 'px · ~' + approxKb + ' KB',
          });
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  /* --------------------------------------------------------------------------
     Interactive Canvas Image Cropper Modal
     -------------------------------------------------------------------------- */
  var cropModal = document.getElementById('crop-modal');
  var cropCanvas = document.getElementById('crop-canvas');
  var cropStage = document.getElementById('crop-stage');
  var cropZoomInput = document.getElementById('crop-zoom');
  var cropZoomVal = document.getElementById('crop-zoom-val');
  var cropAspectRow = document.getElementById('crop-aspect-row');
  var cropVignetteChk = document.getElementById('crop-vignette');
  var cropState = {
    img: null,
    aspect: 0.8,
    zoom: 1,
    panX: 0,
    panY: 0,
    maxWidth: 900,
    quality: 0.85,
    isDragging: false,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    onApply: null,
    stageW: 540,
    stageH: 340,
  };

  function getCropBox() {
    var pad = 28;
    var availW = Math.max(120, cropState.stageW - pad * 2);
    var availH = Math.max(120, cropState.stageH - pad * 2);
    var boxW = availW;
    var boxH = boxW / cropState.aspect;
    if (boxH > availH) {
      boxH = availH;
      boxW = boxH * cropState.aspect;
    }
    return {
      x: (cropState.stageW - boxW) / 2,
      y: (cropState.stageH - boxH) / 2,
      w: boxW,
      h: boxH,
    };
  }

  function getCoverMetrics(box) {
    var img = cropState.img;
    if (!img) return { drawW: box.w, drawH: box.h, x: box.x, y: box.y };
    var baseScale = Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight);
    var scale = baseScale * cropState.zoom;
    var drawW = img.naturalWidth * scale;
    var drawH = img.naturalHeight * scale;
    var maxPanX = Math.max(0, (drawW - box.w) / 2);
    var maxPanY = Math.max(0, (drawH - box.h) / 2);
    cropState.panX = Math.max(-maxPanX, Math.min(maxPanX, cropState.panX));
    cropState.panY = Math.max(-maxPanY, Math.min(maxPanY, cropState.panY));
    return {
      drawW: drawW,
      drawH: drawH,
      x: box.x + (box.w - drawW) / 2 + cropState.panX,
      y: box.y + (box.h - drawH) / 2 + cropState.panY,
      scale: scale,
    };
  }

  function drawCropCanvas() {
    if (!cropCanvas || !cropState.img) return;
    var rect = cropStage.getBoundingClientRect();
    var w = Math.max(240, Math.round(rect.width || 540));
    var h = Math.max(200, Math.round(rect.height || 340));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    cropState.stageW = w;
    cropState.stageH = h;
    cropCanvas.width = w * dpr;
    cropCanvas.height = h * dpr;
    var ctx = cropCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);

    var box = getCropBox();
    var m = getCoverMetrics(box);
    ctx.drawImage(cropState.img, m.x, m.y, m.drawW, m.drawH);

    if (cropVignetteChk && cropVignetteChk.checked) {
      var vig = ctx.createRadialGradient(
        box.x + box.w / 2,
        box.y + box.h * 0.4,
        box.w * 0.25,
        box.x + box.w / 2,
        box.y + box.h * 0.5,
        box.h * 0.72
      );
      vig.addColorStop(0, 'rgba(9, 13, 22, 0)');
      vig.addColorStop(1, 'rgba(9, 13, 22, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }

    // Dimmed overlay outside crop box
    ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.fill('evenodd');

    // Rule-of-thirds guides
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(box.x + box.w / 3, box.y);
    ctx.lineTo(box.x + box.w / 3, box.y + box.h);
    ctx.moveTo(box.x + (box.w * 2) / 3, box.y);
    ctx.lineTo(box.x + (box.w * 2) / 3, box.y + box.h);
    ctx.moveTo(box.x, box.y + box.h / 3);
    ctx.lineTo(box.x + box.w, box.y + box.h / 3);
    ctx.moveTo(box.x, box.y + (box.h * 2) / 3);
    ctx.lineTo(box.x + box.w, box.y + (box.h * 2) / 3);
    ctx.stroke();

    // Crisp crop border
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }

  function syncCropRatioButtons() {
    if (!cropAspectRow) return;
    cropAspectRow.querySelectorAll('.crop-ratio-btn').forEach(function (btn) {
      var r = Number(btn.dataset.ratio);
      btn.classList.toggle('active', Math.abs(r - cropState.aspect) < 0.02);
    });
  }

  function resetCropTransform() {
    cropState.zoom = 1;
    cropState.panX = 0;
    cropState.panY = 0;
    if (cropZoomInput) cropZoomInput.value = '1';
    if (cropZoomVal) cropZoomVal.textContent = '1.00×';
    drawCropCanvas();
  }

  function closeCropper() {
    if (!cropModal) return;
    cropModal.hidden = true;
    cropModal.setAttribute('aria-hidden', 'true');
    cropState.img = null;
    cropState.onApply = null;
    cropState.isDragging = false;
    if (editorModal.hidden && confirmModal.hidden) {
      document.body.style.overflow = '';
    }
  }

  function openCropper(src, opts) {
    if (!cropModal || !src) return;
    var safe = Store.sanitizeUrl(src, true);
    if (!safe) {
      showToast('Invalid image source.');
      return;
    }
    var img = new Image();
    if (/^https?:\/\//i.test(safe)) {
      img.crossOrigin = 'anonymous';
    }
    img.onerror = function () {
      showToast('Cannot load image for cropping. Try uploading the file directly.');
    };
    img.onload = function () {
      cropState.img = img;
      cropState.aspect = (opts && opts.aspectRatio) || 0.8;
      cropState.maxWidth = (opts && opts.maxWidth) || 900;
      cropState.quality = (opts && opts.quality) || 0.85;
      cropState.onApply = (opts && opts.onApply) || null;
      cropModal.hidden = false;
      cropModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      syncCropRatioButtons();
      window.requestAnimationFrame(resetCropTransform);
    };
    img.src = safe;
  }

  if (cropAspectRow) {
    cropAspectRow.addEventListener('click', function (e) {
      var btn = e.target.closest('.crop-ratio-btn');
      if (!btn) return;
      cropState.aspect = Number(btn.dataset.ratio) || 1;
      syncCropRatioButtons();
      drawCropCanvas();
    });
  }

  if (cropZoomInput) {
    cropZoomInput.addEventListener('input', function () {
      cropState.zoom = Number(cropZoomInput.value) || 1;
      if (cropZoomVal) cropZoomVal.textContent = cropState.zoom.toFixed(2) + '×';
      drawCropCanvas();
    });
  }

  if (cropStage) {
    cropStage.addEventListener('pointerdown', function (e) {
      if (!cropState.img) return;
      cropState.isDragging = true;
      cropState.startX = e.clientX;
      cropState.startY = e.clientY;
      cropState.startPanX = cropState.panX;
      cropState.startPanY = cropState.panY;
      if (cropStage.setPointerCapture) cropStage.setPointerCapture(e.pointerId);
    });
    cropStage.addEventListener('pointermove', function (e) {
      if (!cropState.isDragging) return;
      cropState.panX = cropState.startPanX + (e.clientX - cropState.startX);
      cropState.panY = cropState.startPanY + (e.clientY - cropState.startY);
      drawCropCanvas();
    });
    var stopDrag = function () {
      cropState.isDragging = false;
    };
    cropStage.addEventListener('pointerup', stopDrag);
    cropStage.addEventListener('pointercancel', stopDrag);
  }

  window.addEventListener('resize', function () {
    if (cropModal && !cropModal.hidden && cropState.img) drawCropCanvas();
  });

  document.getElementById('crop-headshot-btn').addEventListener('click', function () {
    cropState.aspect = 0.8;
    cropState.zoom = 1.45;
    cropState.panX = 0;
    cropState.panY = 42;
    if (cropZoomInput) cropZoomInput.value = '1.45';
    if (cropZoomVal) cropZoomVal.textContent = '1.45×';
    syncCropRatioButtons();
    drawCropCanvas();
  });
  if (cropVignetteChk) {
    cropVignetteChk.addEventListener('change', drawCropCanvas);
  }
  document.getElementById('crop-reset-btn').addEventListener('click', resetCropTransform);
  document.getElementById('crop-modal-close').addEventListener('click', closeCropper);
  document.getElementById('crop-cancel-btn').addEventListener('click', closeCropper);
  cropModal.addEventListener('click', function (e) {
    if (e.target === cropModal) closeCropper();
  });

  document.getElementById('crop-apply-btn').addEventListener('click', function () {
    if (!cropState.img) return;
    try {
      var box = getCropBox();
      var m = getCoverMetrics(box);
      var srcX = (box.x - m.x) / m.scale;
      var srcY = (box.y - m.y) / m.scale;
      var srcW = box.w / m.scale;
      var srcH = box.h / m.scale;

      var outW = Math.min(cropState.maxWidth, Math.max(120, Math.round(srcW)));
      var outH = Math.max(120, Math.round(outW / cropState.aspect));

      var outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      var octx = outCanvas.getContext('2d');
      octx.fillStyle = '#0f172a';
      octx.fillRect(0, 0, outW, outH);
      octx.drawImage(cropState.img, srcX, srcY, srcW, srcH, 0, 0, outW, outH);

      if (cropVignetteChk && cropVignetteChk.checked) {
        var ovig = octx.createRadialGradient(
          outW / 2,
          outH * 0.4,
          outW * 0.25,
          outW / 2,
          outH * 0.5,
          outH * 0.72
        );
        ovig.addColorStop(0, 'rgba(9, 13, 22, 0)');
        ovig.addColorStop(1, 'rgba(9, 13, 22, 0.42)');
        octx.fillStyle = ovig;
        octx.fillRect(0, 0, outW, outH);
      }

      var dataUrl = outCanvas.toDataURL('image/jpeg', cropState.quality);
      var approxKb = Math.round((dataUrl.length * 0.75) / 1024);
      var cb = cropState.onApply;
      closeCropper();
      if (typeof cb === 'function') {
        cb(dataUrl, outW + '×' + outH + 'px · ~' + approxKb + ' KB');
      }
      showToast('Cropped & ready (' + outW + '×' + outH + 'px)');
    } catch (err) {
      showToast('Cannot export cropped image from this external URL. Upload the file directly instead.');
    }
  });

  function createImageUploader(options) {
    var currentUrl = options.value || '';
    var maxWidth = options.maxWidth || 1000;
    var quality = options.quality || 0.84;
    var isAvatar = Boolean(options.avatar);
    var isPortrait = Boolean(options.portrait);
    var aspectRatio = options.aspectRatio || (isPortrait ? 0.8 : isAvatar ? 1 : 1.6);
    var onChange = options.onChange || function () {};

    var modeClass = isPortrait ? ' portrait-mode' : isAvatar ? ' avatar-mode' : '';
    var wrap = el('div', {
      className: 'image-uploader' + modeClass,
    });

    var previewBox = el('div', { className: 'image-preview-box' });
    var urlInput = el('input', {
      type: 'text',
      autocomplete: 'off',
      placeholder: options.placeholder || 'Image URL or path (e.g., project-portfolio.png)',
      value: currentUrl.indexOf('data:image/') === 0 ? '' : currentUrl,
    });
    var fileInput = el('input', {
      type: 'file',
      accept: 'image/*',
      className: 'file-input-hidden',
    });
    var hintEl = el('div', { className: 'form-hint' });
    var uploadBtn = el('button', {
      type: 'button',
      className: 'btn btn-sm',
      textContent: currentUrl ? 'Replace' : 'Upload Image',
    });
    var cropBtn = el('button', {
      type: 'button',
      className: 'btn btn-sm',
      textContent: 'Crop',
    });
    var removeBtn = el('button', {
      type: 'button',
      className: 'btn btn-sm btn-danger',
      textContent: 'Remove',
    });

    function updatePreview(val, infoText) {
      currentUrl = val || '';
      previewBox.innerHTML = '';
      var safe = Store.sanitizeUrl(currentUrl, true);
      if (safe) {
        var img = el('img', { src: safe, alt: 'Preview' });
        img.addEventListener('error', function () {
          previewBox.innerHTML = '';
          previewBox.appendChild(el('span', { textContent: 'Not found' }));
        });
        previewBox.appendChild(img);
      } else {
        previewBox.appendChild(el('span', { textContent: isPortrait ? '4:5 Photo' : isAvatar ? 'No Icon' : 'No Image' }));
      }

      uploadBtn.textContent = currentUrl ? 'Replace' : 'Upload Image';
      cropBtn.disabled = !safe;
      removeBtn.disabled = !currentUrl;

      if (currentUrl.indexOf('data:image/') === 0) {
        var kb = Math.round((currentUrl.length * 0.75) / 1024);
        hintEl.textContent =
          'Ready (' + (infoText || '~' + kb + ' KB') + '). Use Crop to re-frame, then click Save.';
        urlInput.value = '';
        urlInput.placeholder = 'Using uploaded image (paste a URL to replace)';
      } else if (currentUrl) {
        hintEl.textContent = 'Path/URL: ' + currentUrl;
      } else {
        hintEl.textContent = options.hint || 'Upload a file (opens cropper) or paste an image URL/path.';
        urlInput.placeholder = options.placeholder || 'Image URL or path (e.g., project-portfolio.png)';
      }
      onChange(currentUrl);
    }

    function openCropForSource(src) {
      openCropper(src, {
        aspectRatio: aspectRatio,
        maxWidth: maxWidth,
        quality: quality,
        onApply: function (croppedDataUrl, info) {
          updatePreview(croppedDataUrl, info);
        },
      });
    }

    function handleFiles(files) {
      if (!files || !files[0]) return;
      var file = files[0];
      if (!file.type || file.type.indexOf('image/') !== 0) {
        showToast('Please select a valid image file.');
        return;
      }
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
        hintEl.textContent = 'Reading image...';
        readAndCompressImage(file, maxWidth, quality)
          .then(function (res) {
            updatePreview(res.dataUrl, res.info);
            showToast('Image ready (' + res.info + ')');
          })
          .catch(function (err) {
            hintEl.textContent = err.message || 'Image upload failed.';
            showToast(err.message || 'Image upload failed');
          });
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        openCropForSource(String(reader.result || ''));
      };
      reader.onerror = function () {
        showToast('Failed to read image file.');
      };
      reader.readAsDataURL(file);
    }

    uploadBtn.addEventListener('click', function () {
      fileInput.click();
    });
    cropBtn.addEventListener('click', function () {
      if (currentUrl) openCropForSource(currentUrl);
    });
    removeBtn.addEventListener('click', function () {
      urlInput.value = '';
      updatePreview('');
    });

    fileInput.addEventListener('change', function () {
      handleFiles(fileInput.files);
      fileInput.value = '';
    });

    urlInput.addEventListener('input', function () {
      var val = urlInput.value.trim();
      if (val) {
        updatePreview(val);
      } else if (currentUrl.indexOf('data:image/') !== 0) {
        updatePreview('');
      }
    });

    wrap.addEventListener('dragover', function (e) {
      e.preventDefault();
      wrap.classList.add('dragover');
    });
    wrap.addEventListener('dragleave', function () {
      wrap.classList.remove('dragover');
    });
    wrap.addEventListener('drop', function (e) {
      e.preventDefault();
      wrap.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        handleFiles(e.dataTransfer.files);
      }
    });

    var controls = el('div', { className: 'image-uploader-controls' }, [
      el('div', { className: 'image-uploader-btns' }, [uploadBtn, cropBtn, removeBtn, fileInput]),
      urlInput,
      hintEl,
    ]);

    wrap.appendChild(previewBox);
    wrap.appendChild(controls);
    updatePreview(currentUrl);

    return {
      el: wrap,
      getValue: function () {
        return currentUrl;
      },
    };
  }

  /* --------------------------------------------------------------------------
     Modals (Editor & Confirm)
     -------------------------------------------------------------------------- */
  var editorModal = document.getElementById('editor-modal');
  var editorKicker = document.getElementById('editor-modal-kicker');
  var editorTitle = document.getElementById('editor-modal-title');
  var editorBody = document.getElementById('editor-modal-body');
  var editorForm = document.getElementById('editor-modal-form');
  var editorSaveBtn = document.getElementById('editor-modal-save');

  function openEditor(opts) {
    editorKicker.textContent = opts.kicker || 'Editor';
    editorTitle.textContent = opts.title || 'Edit Item';
    editorSaveBtn.textContent = opts.saveLabel || 'Save Changes';
    editorBody.innerHTML = '';
    editorBody.appendChild(opts.content);
    editorSubmitHandler = opts.onSubmit;
    editorModal.hidden = false;
    editorModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var firstInput = editorBody.querySelector('input, textarea, select');
    if (firstInput) firstInput.focus();
  }

  function closeEditor() {
    editorModal.hidden = true;
    editorModal.setAttribute('aria-hidden', 'true');
    editorSubmitHandler = null;
    document.body.style.overflow = '';
  }

  editorForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (typeof editorSubmitHandler === 'function') {
      var ok = editorSubmitHandler();
      if (ok !== false) closeEditor();
    }
  });
  document.getElementById('editor-modal-close').addEventListener('click', closeEditor);
  document.getElementById('editor-modal-cancel').addEventListener('click', closeEditor);
  editorModal.addEventListener('click', function (e) {
    if (e.target === editorModal) closeEditor();
  });

  var confirmModal = document.getElementById('confirm-modal');
  var confirmTitle = document.getElementById('confirm-modal-title');
  var confirmMessage = document.getElementById('confirm-modal-message');
  var confirmOkBtn = document.getElementById('confirm-modal-ok');

  function openConfirm(opts) {
    confirmTitle.textContent = opts.title || 'Are you sure?';
    confirmMessage.textContent = opts.message || '';
    confirmOkBtn.textContent = opts.okLabel || 'Delete';
    confirmActionHandler = opts.onConfirm;
    confirmModal.hidden = false;
    confirmModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    confirmOkBtn.focus();
  }

  function closeConfirm() {
    confirmModal.hidden = true;
    confirmModal.setAttribute('aria-hidden', 'true');
    confirmActionHandler = null;
    document.body.style.overflow = '';
  }

  confirmOkBtn.addEventListener('click', function () {
    var fn = confirmActionHandler;
    closeConfirm();
    if (typeof fn === 'function') fn();
  });
  document.getElementById('confirm-modal-close').addEventListener('click', closeConfirm);
  document.getElementById('confirm-modal-cancel').addEventListener('click', closeConfirm);
  confirmModal.addEventListener('click', function (e) {
    if (e.target === confirmModal) closeConfirm();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (cropModal && !cropModal.hidden) closeCropper();
      else if (!confirmModal.hidden) closeConfirm();
      else if (!editorModal.hidden) closeEditor();
    }
  });

  /* --------------------------------------------------------------------------
     Navigation & Chrome
     -------------------------------------------------------------------------- */
  function countTotalSkills() {
    return (state.skills || []).reduce(function (sum, cat) {
      return sum + ((cat.items && cat.items.length) || 0);
    }, 0);
  }

  function updateChrome() {
    document.getElementById('admin-logo-mark').textContent = state.meta.logoMark || 'PK';
    document.getElementById('admin-brand-name').textContent = state.meta.brandName || state.profile.name || 'Portfolio';

    document.getElementById('count-skills').textContent = String(countTotalSkills());
    document.getElementById('count-experience').textContent = String((state.experience || []).length);
    document.getElementById('count-projects').textContent = String((state.projects || []).length);
    document.getElementById('count-education').textContent = String((state.education || []).length);
    document.getElementById('count-roadmap').textContent = String((state.roadmap || []).length);

    var saveStatus = document.getElementById('save-status');
    var saveStatusText = document.getElementById('save-status-text');
    var isCustom = Store.hasCustomData();
    saveStatus.classList.toggle('custom', isCustom);
    saveStatusText.textContent = isCustom ? 'Saved locally' : 'Defaults active';
  }

  function switchSection(section) {
    activeSection = section;
    document.querySelectorAll('.admin-nav-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.section === section);
    });
    document.querySelectorAll('.admin-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'panel-' + section);
    });
    if (section === 'overview') renderOverview();
    if (section === 'backup') updateBackupStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('.admin-nav-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchSection(btn.dataset.section);
    });
  });

  document.querySelectorAll('[data-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchSection(btn.dataset.goto);
    });
  });

  document.querySelectorAll('[data-quick-add]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.dataset.quickAdd;
      if (kind === 'project') {
        switchSection('projects');
        openProjectEditor(null);
      } else if (kind === 'experience') {
        switchSection('experience');
        openExperienceEditor(null);
      }
    });
  });

  /* --------------------------------------------------------------------------
     Overview & Storage Stats
     -------------------------------------------------------------------------- */
  function renderOverview() {
    var grid = document.getElementById('overview-stats');
    if (!grid) return;
    grid.innerHTML = '';

    var featuredCount = (state.projects || []).filter(function (p) {
      return p.featured && !p.isPlaceholder;
    }).length;

    var cards = [
      { label: 'Projects', value: (state.projects || []).length, meta: featuredCount + ' featured on Home', section: 'projects' },
      { label: 'Skills', value: countTotalSkills(), meta: (state.skills || []).length + ' categories', section: 'skills' },
      { label: 'Experience', value: (state.experience || []).length, meta: 'Timeline entries', section: 'experience' },
      { label: 'Education', value: (state.education || []).length, meta: 'Academic records', section: 'education' },
      { label: 'Roadmap', value: (state.roadmap || []).length, meta: 'Learning stages', section: 'roadmap' },
    ];

    cards.forEach(function (c) {
      var card = el(
        'button',
        {
          type: 'button',
          className: 'stat-card',
          onClick: function () {
            switchSection(c.section);
          },
        },
        [
          el('span', { className: 'stat-label', textContent: c.label }),
          el('span', { className: 'stat-value', textContent: String(c.value) }),
          el('span', { className: 'stat-meta', textContent: c.meta + ' →' }),
        ]
      );
      grid.appendChild(card);
    });

    updateBackupStats();
  }

  function updateBackupStats() {
    var stats = Store.getStorageStats();
    var isCustom = Store.hasCustomData();
    var label = isCustom ? 'Last saved: ' + formatDate(state.meta.updatedAt) : 'Using default portfolio-data.js';
    var usedLabel = stats.kb + ' KB / ' + stats.limitMb + ' MB (' + stats.percent + '%)';

    ['overview', 'backup'].forEach(function (prefix) {
      var fill = document.getElementById(prefix + '-storage-fill');
      var used = document.getElementById(prefix + '-storage-used');
      var updated = document.getElementById(prefix + '-last-updated');
      if (fill) fill.style.width = stats.percent + '%';
      if (used) used.textContent = usedLabel;
      if (updated) updated.textContent = label;
    });
  }

  /* --------------------------------------------------------------------------
     Section 1: Profile & Home
     -------------------------------------------------------------------------- */
  var profileAvatarUploader = null;
  var rolesDraft = [];

  function renderRolesList() {
    var container = document.getElementById('roles-list');
    container.innerHTML = '';
    if (!rolesDraft.length) {
      container.appendChild(el('div', { className: 'empty-state', textContent: 'No typed role phrases yet.' }));
      return;
    }
    rolesDraft.forEach(function (role, idx) {
      var input = el('input', {
        type: 'text',
        value: role,
        placeholder: 'e.g., Full-Stack MERN Developer',
        onInput: function () {
          rolesDraft[idx] = input.value;
        },
      });
      var row = el('div', { className: 'mini-row' }, [
        el('div', { className: 'mini-row-content' }, [input]),
        el('button', {
          type: 'button',
          className: 'btn-icon',
          title: 'Move up',
          disabled: idx === 0,
          textContent: '↑',
          onClick: function () {
            moveItem(rolesDraft, idx, -1);
            renderRolesList();
          },
        }),
        el('button', {
          type: 'button',
          className: 'btn-icon',
          title: 'Move down',
          disabled: idx === rolesDraft.length - 1,
          textContent: '↓',
          onClick: function () {
            moveItem(rolesDraft, idx, 1);
            renderRolesList();
          },
        }),
        el('button', {
          type: 'button',
          className: 'btn-icon btn-danger',
          title: 'Delete role',
          textContent: '×',
          onClick: function () {
            rolesDraft.splice(idx, 1);
            renderRolesList();
          },
        }),
      ]);
      container.appendChild(row);
    });
  }

  function renderProfileForm() {
    document.getElementById('prof-name').value = state.profile.name || '';
    document.getElementById('prof-logo-mark').value = state.meta.logoMark || 'PK';
    document.getElementById('prof-portrait-caption').value = state.profile.portraitCaption || '';
    document.getElementById('prof-status').value = state.profile.statusPill || '';
    document.getElementById('prof-prompt').value = state.profile.promptText || 'whoami';
    document.getElementById('prof-bio').value = state.profile.bio || '';
    document.getElementById('prof-github').value = state.profile.githubUrl || '';
    document.getElementById('prof-linkedin').value = state.profile.linkedinUrl || '';
    document.getElementById('prof-resume').value = state.profile.resumeUrl || '';
    document.getElementById('prof-footer').value = state.meta.footerText || '';

    var mount = document.getElementById('profile-avatar-uploader');
    mount.innerHTML = '';
    profileAvatarUploader = createImageUploader({
      value: state.profile.avatarUrl || '',
      portrait: true,
      aspectRatio: 0.8,
      maxWidth: 900,
      quality: 0.85,
      placeholder: 'profile.jpg or image URL',
      hint: 'Upload to open the 4:5 portrait cropper, or click Crop anytime. Click Save below to publish.',
    });
    mount.appendChild(profileAvatarUploader.el);

    rolesDraft = (state.profile.roles || []).slice();
    renderRolesList();
  }

  document.getElementById('add-role-btn').addEventListener('click', function () {
    rolesDraft.push('');
    renderRolesList();
    var inputs = document.querySelectorAll('#roles-list input');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  document.getElementById('form-profile').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('prof-name').value.trim();
    if (!name) {
      showToast('Full Name is required.');
      return;
    }
    var rawMark = document.getElementById('prof-logo-mark').value.trim().toUpperCase();
    if (rawMark.length > 3) {
      showToast('Monogram should be 1–3 characters (e.g., PK).');
      return;
    }
    state.profile.name = name;
    state.meta.brandName = name;
    state.meta.logoMark = rawMark || getInitials(name);
    state.meta.footerText = document.getElementById('prof-footer').value.trim();
    state.profile.statusPill = document.getElementById('prof-status').value.trim();
    state.profile.promptText = document.getElementById('prof-prompt').value.trim() || 'whoami';
    state.profile.bio = document.getElementById('prof-bio').value.trim();
    state.profile.githubUrl = document.getElementById('prof-github').value.trim();
    state.profile.linkedinUrl = document.getElementById('prof-linkedin').value.trim();
    state.profile.resumeUrl = document.getElementById('prof-resume').value.trim();
    state.profile.avatarUrl = profileAvatarUploader ? profileAvatarUploader.getValue() : '';
    state.profile.portraitCaption = document.getElementById('prof-portrait-caption').value.trim();
    state.profile.roles = rolesDraft
      .map(function (r) {
        return r.trim();
      })
      .filter(Boolean);
    if (!state.profile.roles.length) {
      state.profile.roles = [name];
    }
    persist('Profile & Home saved!');
  });

  /* --------------------------------------------------------------------------
     Section 2: About
     -------------------------------------------------------------------------- */
  var aboutImageUploader = null;
  var paragraphsDraft = [];
  var factsDraft = [];

  function renderParagraphsList() {
    var container = document.getElementById('paragraphs-list');
    container.innerHTML = '';
    if (!paragraphsDraft.length) {
      container.appendChild(el('div', { className: 'empty-state', textContent: 'No paragraphs added yet.' }));
      return;
    }
    paragraphsDraft.forEach(function (text, idx) {
      var ta = el('textarea', {
        rows: '3',
        placeholder: 'Write a paragraph about your background...',
        onInput: function () {
          paragraphsDraft[idx] = ta.value;
        },
      });
      ta.value = text;
      container.appendChild(
        el('div', { className: 'mini-row' }, [
          el('div', { className: 'mini-row-content' }, [ta]),
          el('button', {
            type: 'button',
            className: 'btn-icon',
            title: 'Move up',
            disabled: idx === 0,
            textContent: '↑',
            onClick: function () {
              moveItem(paragraphsDraft, idx, -1);
              renderParagraphsList();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn-icon',
            title: 'Move down',
            disabled: idx === paragraphsDraft.length - 1,
            textContent: '↓',
            onClick: function () {
              moveItem(paragraphsDraft, idx, 1);
              renderParagraphsList();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn-icon btn-danger',
            title: 'Delete paragraph',
            textContent: '×',
            onClick: function () {
              paragraphsDraft.splice(idx, 1);
              renderParagraphsList();
            },
          }),
        ])
      );
    });
  }

  function renderFactsList() {
    var container = document.getElementById('facts-list');
    container.innerHTML = '';
    if (!factsDraft.length) {
      container.appendChild(el('div', { className: 'empty-state', textContent: 'No quick facts added yet.' }));
      return;
    }
    factsDraft.forEach(function (fact, idx) {
      var labelIn = el('input', {
        type: 'text',
        value: fact.label || '',
        placeholder: 'Label (e.g., Location)',
        onInput: function () {
          fact.label = labelIn.value;
        },
      });
      var valueIn = el('input', {
        type: 'text',
        value: fact.value || '',
        placeholder: 'Value (e.g., Bengaluru, India)',
        onInput: function () {
          fact.value = valueIn.value;
        },
      });
      var accentChk = el('input', {
        type: 'checkbox',
        checked: Boolean(fact.accent),
        onChange: function () {
          fact.accent = accentChk.checked;
        },
      });
      container.appendChild(
        el('div', { className: 'mini-row' }, [
          el('div', { className: 'mini-row-content' }, [
            el('div', { className: 'mini-row-inline' }, [
              labelIn,
              valueIn,
              el('label', { className: 'checkbox-label', style: 'font-size:12px; padding:0;' }, [
                accentChk,
                'Highlight',
              ]),
            ]),
          ]),
          el('button', {
            type: 'button',
            className: 'btn-icon',
            title: 'Move up',
            disabled: idx === 0,
            textContent: '↑',
            onClick: function () {
              moveItem(factsDraft, idx, -1);
              renderFactsList();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn-icon',
            title: 'Move down',
            disabled: idx === factsDraft.length - 1,
            textContent: '↓',
            onClick: function () {
              moveItem(factsDraft, idx, 1);
              renderFactsList();
            },
          }),
          el('button', {
            type: 'button',
            className: 'btn-icon btn-danger',
            title: 'Delete fact',
            textContent: '×',
            onClick: function () {
              factsDraft.splice(idx, 1);
              renderFactsList();
            },
          }),
        ])
      );
    });
  }

  function renderAboutForm() {
    document.getElementById('about-subtitle').value = state.about.pageSubtitle || '';
    document.getElementById('about-image-caption').value = state.about.imageCaption || '';

    var mount = document.getElementById('about-image-uploader');
    mount.innerHTML = '';
    aboutImageUploader = createImageUploader({
      value: state.about.imageUrl || '',
      aspectRatio: 1.3333,
      maxWidth: 1000,
      quality: 0.82,
      placeholder: 'Optional photo URL or path',
      hint: 'Displayed beside your bio on the About page when set.',
    });
    mount.appendChild(aboutImageUploader.el);

    paragraphsDraft = (state.about.paragraphs || []).slice();
    factsDraft = Store.deepClone(state.about.facts || []);
    renderParagraphsList();
    renderFactsList();
  }

  document.getElementById('add-paragraph-btn').addEventListener('click', function () {
    paragraphsDraft.push('');
    renderParagraphsList();
  });

  document.getElementById('add-fact-btn').addEventListener('click', function () {
    factsDraft.push({ id: Store.createId('fact'), label: '', value: '', accent: false });
    renderFactsList();
  });

  document.getElementById('form-about').addEventListener('submit', function (e) {
    e.preventDefault();
    state.about.pageSubtitle = document.getElementById('about-subtitle').value.trim();
    state.about.imageUrl = aboutImageUploader ? aboutImageUploader.getValue() : '';
    state.about.imageCaption = document.getElementById('about-image-caption').value.trim();
    state.about.paragraphs = paragraphsDraft
      .map(function (p) {
        return p.trim();
      })
      .filter(Boolean);
    state.about.facts = factsDraft
      .map(function (f) {
        return {
          id: f.id || Store.createId('fact'),
          label: (f.label || '').trim(),
          value: (f.value || '').trim(),
          accent: Boolean(f.accent),
        };
      })
      .filter(function (f) {
        return f.label && f.value;
      });
    persist('About page saved!');
  });

  /* --------------------------------------------------------------------------
     Section 3: Skills (Categories & Individual Skills with optional Icon)
     -------------------------------------------------------------------------- */
  function openSkillCategoryEditor(catIndex) {
    var existing = catIndex !== null ? state.skills[catIndex] : null;
    var filterIn = el('input', {
      type: 'text',
      value: existing ? existing.filterLabel : '',
      placeholder: 'e.g., Core, Frontend, Backend',
      required: true,
    });
    var headingIn = el('input', {
      type: 'text',
      value: existing ? existing.heading : '',
      placeholder: 'e.g., Comfortable with',
      required: true,
    });
    var keyIn = el('input', {
      type: 'text',
      value: existing ? existing.categoryKey : '',
      placeholder: 'auto-generated if blank (e.g., core)',
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Filter Tab Label' }), filterIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Category Key (optional)' }), keyIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Section Heading' }), headingIn]),
    ]);

    openEditor({
      kicker: 'Skills Category',
      title: existing ? 'Edit Skill Category' : 'Add Skill Category',
      content: form,
      onSubmit: function () {
        var filterLabel = filterIn.value.trim();
        var heading = headingIn.value.trim();
        if (!filterLabel || !heading) {
          showToast('Tab Label and Heading are required.');
          return false;
        }
        var categoryKey = slugify(keyIn.value.trim() || filterLabel);
        if (existing) {
          existing.filterLabel = filterLabel;
          existing.heading = heading;
          existing.categoryKey = categoryKey;
        } else {
          state.skills.push({
            id: Store.createId('skill-cat'),
            categoryKey: categoryKey,
            filterLabel: filterLabel,
            heading: heading,
            items: [],
          });
        }
        renderSkillsList();
        persist(existing ? 'Skill category updated' : 'Skill category added');
        return true;
      },
    });
  }

  function openSkillItemEditor(catIndex, skillIndex) {
    var cat = state.skills[catIndex];
    if (!cat) return;
    var existing = skillIndex !== null ? cat.items[skillIndex] : null;
    var nameIn = el('input', {
      type: 'text',
      value: existing ? existing.name : '',
      placeholder: 'e.g., React, JavaScript (ES6+)',
      required: true,
    });
    var styleSelect = el('select', {}, [
      el('option', { value: 'solid', textContent: 'Solid (Highlighted)', selected: !existing || existing.style === 'solid' }),
      el('option', { value: 'outline', textContent: 'Outline (Secondary)', selected: existing && existing.style === 'outline' }),
    ]);
    var iconUploader = createImageUploader({
      value: existing ? existing.iconUrl || '' : '',
      avatar: true,
      maxWidth: 128,
      quality: 0.85,
      placeholder: 'Optional icon SVG/PNG URL',
      hint: 'Small icon shown next to the skill tag (optional).',
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Skill Name' }), nameIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Tag Style' }), styleSelect]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Skill Icon Image (optional)' }), iconUploader.el]),
    ]);

    openEditor({
      kicker: cat.filterLabel,
      title: existing ? 'Edit Skill' : 'Add Skill',
      content: form,
      onSubmit: function () {
        var name = nameIn.value.trim();
        if (!name) {
          showToast('Skill name is required.');
          return false;
        }
        var payload = {
          id: existing ? existing.id : Store.createId('sk'),
          name: name,
          style: styleSelect.value === 'outline' ? 'outline' : 'solid',
          iconUrl: iconUploader.getValue(),
        };
        if (existing) cat.items[skillIndex] = payload;
        else cat.items.push(payload);
        renderSkillsList();
        persist(existing ? 'Skill updated' : 'Skill added');
        return true;
      },
    });
  }

  function renderSkillsList() {
    document.getElementById('skills-subtitle').value = state.skillsPage.pageSubtitle || '';
    var list = document.getElementById('skills-list');
    list.innerHTML = '';

    if (!state.skills.length) {
      list.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { textContent: 'No skill categories yet.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            textContent: '+ Add First Category',
            onClick: function () {
              openSkillCategoryEditor(null);
            },
          }),
        ])
      );
      return;
    }

    state.skills.forEach(function (cat, catIdx) {
      var chips = el('div', { className: 'skill-chips-admin' });
      if (!cat.items || !cat.items.length) {
        chips.appendChild(el('span', { className: 'form-hint', textContent: 'No skills in this group yet.' }));
      } else {
        cat.items.forEach(function (sk, skIdx) {
          var safeIcon = Store.sanitizeUrl(sk.iconUrl || '', true);
          var chip = el(
            'span',
            { className: 'skill-chip-admin' + (sk.style === 'solid' ? ' solid' : '') },
            [
              safeIcon ? el('img', { src: safeIcon, alt: '' }) : null,
              el('span', { textContent: sk.name }),
              el('button', {
                type: 'button',
                className: 'skill-chip-btn',
                title: 'Edit skill',
                textContent: '✎',
                onClick: function () {
                  openSkillItemEditor(catIdx, skIdx);
                },
              }),
              el('button', {
                type: 'button',
                className: 'skill-chip-btn del',
                title: 'Delete skill',
                textContent: '×',
                onClick: function () {
                  cat.items.splice(skIdx, 1);
                  renderSkillsList();
                  persist('Skill deleted');
                },
              }),
            ]
          );
          chips.appendChild(chip);
        });
      }

      var card = el('article', { className: 'item-card' }, [
        el('div', { className: 'item-card-row' }, [
          el('div', {}, [
            el('div', { className: 'item-title', textContent: cat.heading }),
            el('div', { className: 'item-badges' }, [
              el('span', { className: 'pill accent', textContent: 'Tab: ' + cat.filterLabel }),
              el('span', { className: 'pill', textContent: (cat.items ? cat.items.length : 0) + ' skills' }),
            ]),
          ]),
          el('div', { className: 'item-actions' }, [
            el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              textContent: '+ Skill',
              onClick: function () {
                openSkillItemEditor(catIdx, null);
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move up',
              disabled: catIdx === 0,
              textContent: '↑',
              onClick: function () {
                moveItem(state.skills, catIdx, -1);
                renderSkillsList();
                persist('Category reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move down',
              disabled: catIdx === state.skills.length - 1,
              textContent: '↓',
              onClick: function () {
                moveItem(state.skills, catIdx, 1);
                renderSkillsList();
                persist('Category reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              textContent: 'Edit',
              onClick: function () {
                openSkillCategoryEditor(catIdx);
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm btn-danger',
              textContent: 'Delete',
              onClick: function () {
                openConfirm({
                  title: 'Delete skill category?',
                  message: 'Remove "' + cat.filterLabel + '" and all skills inside it?',
                  onConfirm: function () {
                    state.skills.splice(catIdx, 1);
                    renderSkillsList();
                    persist('Skill category deleted');
                  },
                });
              },
            }),
          ]),
        ]),
        chips,
      ]);
      list.appendChild(card);
    });
  }

  document.getElementById('add-skill-cat-btn').addEventListener('click', function () {
    openSkillCategoryEditor(null);
  });

  document.getElementById('form-skills-subtitle').addEventListener('submit', function (e) {
    e.preventDefault();
    state.skillsPage.pageSubtitle = document.getElementById('skills-subtitle').value.trim();
    persist('Skills subtitle saved');
  });

  /* --------------------------------------------------------------------------
     Section 4: Experience
     -------------------------------------------------------------------------- */
  function openExperienceEditor(index) {
    var existing = index !== null ? state.experience[index] : null;
    var roleIn = el('input', { type: 'text', value: existing ? existing.role : '', placeholder: 'e.g., Web Development Intern', required: true });
    var orgIn = el('input', { type: 'text', value: existing ? existing.org : '', placeholder: 'Company name, City', required: true });
    var dateIn = el('input', { type: 'text', value: existing ? existing.dateRange : '', placeholder: 'e.g., Jun – Jul 2026 or Present' });
    var badgeIn = el('input', { type: 'text', value: existing ? existing.liveBadge || '' : '', placeholder: 'e.g., Current · 3 Months' });
    var isCurrentChk = el('input', { type: 'checkbox', checked: Boolean(existing && existing.isCurrent) });
    var descIn = el('textarea', { rows: '4', placeholder: 'Describe your role and impact...' });
    descIn.value = existing ? existing.description || '' : '';
    var snapIn = el('textarea', { rows: '2', placeholder: 'Optional shorter text for Home page snapshot...' });
    snapIn.value = existing ? existing.snapshotDescription || '' : '';
    var tagsIn = el('input', {
      type: 'text',
      value: existing && existing.tags ? existing.tags.join(', ') : '',
      placeholder: 'HTML5, CSS3, JavaScript, React',
    });
    var logoUploader = createImageUploader({
      value: existing ? existing.logoUrl || '' : '',
      avatar: true,
      maxWidth: 256,
      quality: 0.86,
      placeholder: 'Optional company logo URL or path',
      hint: 'Shown next to the role title on Experience & Home pages.',
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Job / Role Title' }), roleIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Company / Organization' }), orgIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Date Range' }), dateIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Status Badge (optional)' }), badgeIn]),
      el('div', { className: 'form-field full' }, [
        el('div', { className: 'checkbox-row' }, [
          el('label', { className: 'checkbox-label' }, [isCurrentChk, 'Mark as current role (pulsing marker & live badge)']),
        ]),
      ]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Company Logo / Image (optional)' }), logoUploader.el]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Full Description (Experience Page)' }), descIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Home Snapshot Description (optional)' }), snapIn]),
      el('div', { className: 'form-field full' }, [
        el('label', { textContent: 'Tech Tags (comma separated)' }),
        tagsIn,
      ]),
    ]);

    openEditor({
      kicker: 'Experience Timeline',
      title: existing ? 'Edit Experience' : 'Add Experience',
      content: form,
      onSubmit: function () {
        var role = roleIn.value.trim();
        var org = orgIn.value.trim();
        if (!role || !org) {
          showToast('Role Title and Organization are required.');
          return false;
        }
        var payload = {
          id: existing ? existing.id : Store.createId('exp'),
          role: role,
          org: org,
          dateRange: dateIn.value.trim() || 'Present',
          liveBadge: badgeIn.value.trim(),
          isCurrent: isCurrentChk.checked,
          logoUrl: logoUploader.getValue(),
          description: descIn.value.trim(),
          snapshotDescription: snapIn.value.trim(),
          tags: tagsIn.value
            .split(',')
            .map(function (t) {
              return t.trim();
            })
            .filter(Boolean),
        };
        if (existing) state.experience[index] = payload;
        else state.experience.unshift(payload);
        renderExperienceList();
        persist(existing ? 'Experience updated' : 'Experience added');
        return true;
      },
    });
  }

  function renderExperienceList() {
    document.getElementById('experience-subtitle').value = state.experiencePage.pageSubtitle || '';
    var list = document.getElementById('experience-list');
    list.innerHTML = '';

    if (!state.experience.length) {
      list.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { textContent: 'No experience entries yet.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            textContent: '+ Add First Role',
            onClick: function () {
              openExperienceEditor(null);
            },
          }),
        ])
      );
      return;
    }

    state.experience.forEach(function (item, idx) {
      var safeLogo = Store.sanitizeUrl(item.logoUrl || '', true);
      var thumb = safeLogo
        ? el('div', { className: 'item-thumb logo' }, [el('img', { src: safeLogo, alt: item.org })])
        : el('div', { className: 'item-thumb logo', textContent: getInitials(item.org) });

      var badges = el('div', { className: 'item-badges' }, [
        item.isCurrent ? el('span', { className: 'pill accent', textContent: item.liveBadge || 'Current' }) : null,
        el('span', { className: 'pill', textContent: item.dateRange || '' }),
      ]);
      (item.tags || []).forEach(function (t) {
        badges.appendChild(el('span', { className: 'pill', textContent: t }));
      });

      list.appendChild(
        el('article', { className: 'item-card' }, [
          el('div', { className: 'item-card-row' }, [
            el('div', { className: 'item-card-main' }, [
              thumb,
              el('div', { style: 'min-width:0;' }, [
                el('div', { className: 'item-title', textContent: item.role }),
                el('div', { className: 'item-subtitle', textContent: item.org }),
                badges,
              ]),
            ]),
            el('div', { className: 'item-actions' }, [
              el('button', {
                type: 'button',
                className: 'btn-icon',
                title: 'Move up',
                disabled: idx === 0,
                textContent: '↑',
                onClick: function () {
                  moveItem(state.experience, idx, -1);
                  renderExperienceList();
                  persist('Experience reordered');
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn-icon',
                title: 'Move down',
                disabled: idx === state.experience.length - 1,
                textContent: '↓',
                onClick: function () {
                  moveItem(state.experience, idx, 1);
                  renderExperienceList();
                  persist('Experience reordered');
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn btn-sm',
                textContent: 'Edit',
                onClick: function () {
                  openExperienceEditor(idx);
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn btn-sm btn-danger',
                textContent: 'Delete',
                onClick: function () {
                  openConfirm({
                    title: 'Delete experience entry?',
                    message: 'Remove "' + item.role + '" at "' + item.org + '"?',
                    onConfirm: function () {
                      state.experience.splice(idx, 1);
                      renderExperienceList();
                      persist('Experience deleted');
                    },
                  });
                },
              }),
            ]),
          ]),
          el('p', { className: 'item-desc', textContent: item.description }),
        ])
      );
    });
  }

  document.getElementById('add-experience-btn').addEventListener('click', function () {
    openExperienceEditor(null);
  });

  document.getElementById('form-experience-subtitle').addEventListener('submit', function (e) {
    e.preventDefault();
    state.experiencePage.pageSubtitle = document.getElementById('experience-subtitle').value.trim();
    persist('Experience subtitle saved');
  });

  /* --------------------------------------------------------------------------
     Section 5: Projects
     -------------------------------------------------------------------------- */
  function openProjectEditor(index) {
    var existing = index !== null ? state.projects[index] : null;
    var titleIn = el('input', { type: 'text', value: existing ? existing.title : '', placeholder: 'e.g., Task Manager App', required: true });
    var badgeIn = el('input', { type: 'text', value: existing ? existing.badge : 'Project', placeholder: 'e.g., JavaScript, Featured' });
    var kickerIn = el('input', { type: 'text', value: existing ? existing.kicker : '', placeholder: 'e.g., Full-Stack Project · MERN' });
    var previewStyleSel = el('select', {}, [
      el('option', { value: 'image', textContent: 'Uploaded / URL Image', selected: !existing || existing.previewStyle !== 'finder-mock' }),
      el('option', { value: 'finder-mock', textContent: 'Built-in GitHub Finder Preview Card', selected: existing && existing.previewStyle === 'finder-mock' }),
    ]);
    var imgUploader = createImageUploader({
      value: existing ? existing.imageUrl || '' : '',
      aspectRatio: 1.6,
      maxWidth: 1100,
      quality: 0.82,
      placeholder: 'project-portfolio.png or image URL',
      hint: '16:10 screenshot recommended. Click Crop to adjust framing.',
      onChange: function (val) {
        if (val) {
          previewStyleSel.value = 'image';
        }
      },
    });
    var shortDescIn = el('textarea', { rows: '3', placeholder: 'Card description shown on Projects page...' });
    shortDescIn.value = existing ? existing.shortDescription || '' : '';
    var homeDescIn = el('textarea', { rows: '2', placeholder: 'Optional shorter description for Home page...' });
    homeDescIn.value = existing ? existing.homeDescription || '' : '';
    var summaryIn = el('textarea', { rows: '2', placeholder: 'Case study modal summary...' });
    summaryIn.value = existing ? existing.summary || '' : '';
    var highlightsIn = el('textarea', { rows: '4', placeholder: 'One bullet highlight per line...' });
    highlightsIn.value = existing && existing.highlights ? existing.highlights.join('\n') : '';
    var tagsIn = el('input', {
      type: 'text',
      value: existing && existing.tags
        ? existing.tags
            .map(function (t) {
              return typeof t === 'string' ? t : t.name;
            })
            .join(', ')
        : '',
      placeholder: 'HTML5, CSS3, JavaScript, REST API',
    });
    var liveUrlIn = el('input', { type: 'url', value: existing ? existing.liveUrl || '' : '', placeholder: 'https://...' });
    var linkLabelIn = el('input', { type: 'text', value: existing ? existing.linkLabel || '' : 'Open Link ↗', placeholder: 'Open Live Site ↗' });
    var secUrlIn = el('input', { type: 'url', value: existing ? existing.secondaryUrl || '' : '', placeholder: 'https://github.com/...' });
    var secLabelIn = el('input', { type: 'text', value: existing ? existing.secondaryLabel || '' : 'GitHub ↗', placeholder: 'GitHub ↗' });

    var featuredChk = el('input', { type: 'checkbox', checked: Boolean(existing ? existing.featured : true) });
    var placeholderChk = el('input', { type: 'checkbox', checked: Boolean(existing && existing.isPlaceholder) });
    var finderChk = el('input', { type: 'checkbox', checked: Boolean(existing && existing.enableFinderTool) });
    var progressIn = el('input', {
      type: 'number',
      min: '0',
      max: '100',
      value: String(existing && typeof existing.progressPct === 'number' ? existing.progressPct : 65),
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Project Title' }), titleIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Corner Badge' }), badgeIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Modal Kicker / Category' }), kickerIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Card Preview Mode' }), previewStyleSel]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Project Screenshot / Thumbnail' }), imgUploader.el]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Description (Projects Page)' }), shortDescIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Home Card Description (optional)' }), homeDescIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Case Study Summary (Modal)' }), summaryIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Key Highlights (one per line)' }), highlightsIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Tech Tags (comma separated)' }), tagsIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Modal Primary Link URL' }), liveUrlIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Modal Link Button Label' }), linkLabelIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Card Link URL (GitHub / Live)' }), secUrlIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Card Link Label' }), secLabelIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Milestone Progress % (if upcoming)' }), progressIn]),
      el('div', { className: 'form-field full' }, [
        el('div', { className: 'checkbox-row' }, [
          el('label', { className: 'checkbox-label' }, [featuredChk, 'Feature on Home page']),
          el('label', { className: 'checkbox-label' }, [placeholderChk, 'Upcoming milestone card']),
          el('label', { className: 'checkbox-label' }, [finderChk, 'Enable live GitHub Finder inside modal']),
        ]),
      ]),
    ]);

    openEditor({
      kicker: 'Projects Showcase',
      title: existing ? 'Edit Project' : 'Add Project',
      content: form,
      onSubmit: function () {
        var title = titleIn.value.trim();
        if (!title) {
          showToast('Project Title is required.');
          return false;
        }
        var tags = tagsIn.value
          .split(',')
          .map(function (t) {
            return t.trim();
          })
          .filter(Boolean)
          .map(function (name, idx) {
            return {
              name: name,
              style: placeholderChk.checked ? 'outline' : idx < 3 ? 'solid' : 'outline',
            };
          });

        var payload = {
          id: existing ? existing.id : Store.createId('proj'),
          title: title,
          badge: badgeIn.value.trim() || 'Project',
          kicker: kickerIn.value.trim() || 'Project Case Study',
          imageUrl: imgUploader.getValue(),
          previewStyle: previewStyleSel.value === 'finder-mock' ? 'finder-mock' : 'image',
          shortDescription: shortDescIn.value.trim(),
          homeDescription: homeDescIn.value.trim(),
          summary: summaryIn.value.trim() || shortDescIn.value.trim(),
          highlights: highlightsIn.value
            .split('\n')
            .map(function (h) {
              return h.trim();
            })
            .filter(Boolean),
          tags: tags,
          liveUrl: liveUrlIn.value.trim() || secUrlIn.value.trim(),
          linkLabel: linkLabelIn.value.trim() || 'Open Link ↗',
          secondaryUrl: secUrlIn.value.trim() || liveUrlIn.value.trim(),
          secondaryLabel: secLabelIn.value.trim() || 'Live site ↗',
          featured: featuredChk.checked,
          isPlaceholder: placeholderChk.checked,
          progressPct: Math.max(0, Math.min(100, Number(progressIn.value) || 0)),
          enableFinderTool: finderChk.checked,
        };
        if (existing) state.projects[index] = payload;
        else state.projects.unshift(payload);
        renderProjectsList();
        persist(existing ? 'Project updated' : 'Project added');
        return true;
      },
    });
  }

  function renderProjectsList() {
    document.getElementById('projects-subtitle').value = state.projectsPage.pageSubtitle || '';
    var list = document.getElementById('projects-list');
    list.innerHTML = '';

    if (!state.projects.length) {
      list.appendChild(
        el('div', { className: 'empty-state', style: 'grid-column: 1 / -1;' }, [
          el('p', { textContent: 'No projects yet.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            textContent: '+ Add First Project',
            onClick: function () {
              openProjectEditor(null);
            },
          }),
        ])
      );
      return;
    }

    state.projects.forEach(function (proj, idx) {
      var safeImg = Store.sanitizeUrl(proj.imageUrl || '', true);
      var preview = el('div', { className: 'project-card-preview' });
      if (safeImg) {
        var img = el('img', { src: safeImg, alt: proj.title });
        img.addEventListener('error', function () {
          preview.innerHTML = '';
          preview.appendChild(el('span', { textContent: 'Image unavailable' }));
        });
        preview.appendChild(img);
      } else if (proj.previewStyle === 'finder-mock' || proj.enableFinderTool) {
        preview.textContent = 'Built-in GitHub Profile Finder UI Preview';
      } else if (proj.isPlaceholder) {
        preview.textContent = 'Milestone Card · ' + (proj.progressPct || 0) + '%';
      } else {
        preview.textContent = 'No thumbnail image set';
      }

      var badges = el('div', { className: 'item-badges' }, [
        proj.featured && !proj.isPlaceholder ? el('span', { className: 'pill accent', textContent: 'Featured on Home' }) : null,
        proj.isPlaceholder ? el('span', { className: 'pill', textContent: 'Upcoming' }) : el('span', { className: 'pill solid', textContent: proj.badge || 'Project' }),
      ]);
      (proj.tags || []).forEach(function (t) {
        badges.appendChild(el('span', { className: 'pill', textContent: typeof t === 'string' ? t : t.name }));
      });

      list.appendChild(
        el('article', { className: 'item-card' }, [
          preview,
          el('div', {}, [
            el('div', { className: 'item-title', textContent: proj.title }),
            badges,
          ]),
          el('p', { className: 'item-desc', textContent: proj.shortDescription }),
          el('div', { className: 'item-actions' }, [
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move up',
              disabled: idx === 0,
              textContent: '↑',
              onClick: function () {
                moveItem(state.projects, idx, -1);
                renderProjectsList();
                persist('Projects reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move down',
              disabled: idx === state.projects.length - 1,
              textContent: '↓',
              onClick: function () {
                moveItem(state.projects, idx, 1);
                renderProjectsList();
                persist('Projects reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              textContent: 'Edit',
              onClick: function () {
                openProjectEditor(idx);
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm btn-danger',
              textContent: 'Delete',
              onClick: function () {
                openConfirm({
                  title: 'Delete project?',
                  message: 'Remove "' + proj.title + '" from your portfolio?',
                  onConfirm: function () {
                    state.projects.splice(idx, 1);
                    renderProjectsList();
                    persist('Project deleted');
                  },
                });
              },
            }),
          ]),
        ])
      );
    });
  }

  document.getElementById('add-project-btn').addEventListener('click', function () {
    openProjectEditor(null);
  });

  document.getElementById('form-projects-subtitle').addEventListener('submit', function (e) {
    e.preventDefault();
    state.projectsPage.pageSubtitle = document.getElementById('projects-subtitle').value.trim();
    persist('Projects subtitle saved');
  });

  /* --------------------------------------------------------------------------
     Section 6: Education
     -------------------------------------------------------------------------- */
  function openEducationEditor(index) {
    var existing = index !== null ? state.education[index] : null;
    var degreeIn = el('input', { type: 'text', value: existing ? existing.degree : '', placeholder: 'e.g., B.E. Computer Science', required: true });
    var instIn = el('input', { type: 'text', value: existing ? existing.institution : '', placeholder: 'College / School name', required: true });
    var dateIn = el('input', { type: 'text', value: existing ? existing.dateRange : '', placeholder: 'e.g., 2022 – 2026 or Final year' });
    var descIn = el('textarea', { rows: '3', placeholder: 'Description shown on Education page...' });
    descIn.value = existing ? existing.description || '' : '';
    var aboutDescIn = el('textarea', { rows: '2', placeholder: 'Optional description for About page...' });
    aboutDescIn.value = existing ? existing.aboutDescription || '' : '';
    var logoUploader = createImageUploader({
      value: existing ? existing.logoUrl || '' : '',
      avatar: true,
      maxWidth: 256,
      quality: 0.86,
      placeholder: 'Optional college/school logo URL',
      hint: 'Displayed beside your degree title when set.',
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Degree / Program / Certification' }), degreeIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Institution' }), instIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Date / Status' }), dateIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Institution Logo / Image (optional)' }), logoUploader.el]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Description (Education Page)' }), descIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'About Page Description (optional)' }), aboutDescIn]),
    ]);

    openEditor({
      kicker: 'Academic Record',
      title: existing ? 'Edit Education' : 'Add Education',
      content: form,
      onSubmit: function () {
        var degree = degreeIn.value.trim();
        var inst = instIn.value.trim();
        if (!degree || !inst) {
          showToast('Degree and Institution are required.');
          return false;
        }
        var payload = {
          id: existing ? existing.id : Store.createId('edu'),
          degree: degree,
          institution: inst,
          dateRange: dateIn.value.trim(),
          logoUrl: logoUploader.getValue(),
          description: descIn.value.trim(),
          aboutDescription: aboutDescIn.value.trim(),
        };
        if (existing) state.education[index] = payload;
        else state.education.push(payload);
        renderEducationList();
        persist(existing ? 'Education updated' : 'Education added');
        return true;
      },
    });
  }

  function renderEducationList() {
    document.getElementById('education-subtitle').value = state.educationPage.pageSubtitle || '';
    var list = document.getElementById('education-list');
    list.innerHTML = '';

    if (!state.education.length) {
      list.appendChild(
        el('div', { className: 'empty-state' }, [
          el('p', { textContent: 'No education entries yet.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            textContent: '+ Add Education',
            onClick: function () {
              openEducationEditor(null);
            },
          }),
        ])
      );
      return;
    }

    state.education.forEach(function (item, idx) {
      var safeLogo = Store.sanitizeUrl(item.logoUrl || '', true);
      var thumb = safeLogo
        ? el('div', { className: 'item-thumb logo' }, [el('img', { src: safeLogo, alt: item.institution })])
        : el('div', { className: 'item-thumb logo', textContent: getInitials(item.institution) });

      list.appendChild(
        el('article', { className: 'item-card' }, [
          el('div', { className: 'item-card-row' }, [
            el('div', { className: 'item-card-main' }, [
              thumb,
              el('div', {}, [
                el('div', { className: 'item-title', textContent: item.degree }),
                el('div', { className: 'item-subtitle', textContent: item.institution }),
                item.dateRange ? el('div', { className: 'item-badges' }, [el('span', { className: 'pill', textContent: item.dateRange })]) : null,
              ]),
            ]),
            el('div', { className: 'item-actions' }, [
              el('button', {
                type: 'button',
                className: 'btn-icon',
                title: 'Move up',
                disabled: idx === 0,
                textContent: '↑',
                onClick: function () {
                  moveItem(state.education, idx, -1);
                  renderEducationList();
                  persist('Education reordered');
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn-icon',
                title: 'Move down',
                disabled: idx === state.education.length - 1,
                textContent: '↓',
                onClick: function () {
                  moveItem(state.education, idx, 1);
                  renderEducationList();
                  persist('Education reordered');
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn btn-sm',
                textContent: 'Edit',
                onClick: function () {
                  openEducationEditor(idx);
                },
              }),
              el('button', {
                type: 'button',
                className: 'btn btn-sm btn-danger',
                textContent: 'Delete',
                onClick: function () {
                  openConfirm({
                    title: 'Delete education entry?',
                    message: 'Remove "' + item.degree + '"?',
                    onConfirm: function () {
                      state.education.splice(idx, 1);
                      renderEducationList();
                      persist('Education deleted');
                    },
                  });
                },
              }),
            ]),
          ]),
          el('p', { className: 'item-desc', textContent: item.description }),
        ])
      );
    });
  }

  document.getElementById('add-education-btn').addEventListener('click', function () {
    openEducationEditor(null);
  });

  document.getElementById('form-education-subtitle').addEventListener('submit', function (e) {
    e.preventDefault();
    state.educationPage.pageSubtitle = document.getElementById('education-subtitle').value.trim();
    persist('Education subtitle saved');
  });

  /* --------------------------------------------------------------------------
     Section 7: Learning Roadmap
     -------------------------------------------------------------------------- */
  function openRoadmapEditor(index) {
    var existing = index !== null ? state.roadmap[index] : null;
    var stageIn = el('input', { type: 'text', value: existing ? existing.stage : '', placeholder: 'e.g., Stage 04 · Planned', required: true });
    var titleIn = el('input', { type: 'text', value: existing ? existing.title : '', placeholder: 'e.g., Cloud & Deployment', required: true });
    var descIn = el('textarea', { rows: '3', placeholder: 'What this stage covers...' });
    descIn.value = existing ? existing.description || '' : '';
    var imgUploader = createImageUploader({
      value: existing ? existing.imageUrl || '' : '',
      aspectRatio: 1.7778,
      maxWidth: 720,
      quality: 0.82,
      placeholder: 'Optional stage image URL',
      hint: 'Optional 16:9 banner shown on the roadmap card.',
    });

    var form = el('div', { className: 'form-grid' }, [
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Stage Label' }), stageIn]),
      el('div', { className: 'form-field' }, [el('label', { textContent: 'Title' }), titleIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Description' }), descIn]),
      el('div', { className: 'form-field full' }, [el('label', { textContent: 'Stage Image (optional)' }), imgUploader.el]),
    ]);

    openEditor({
      kicker: 'Learning Progression',
      title: existing ? 'Edit Roadmap Stage' : 'Add Roadmap Stage',
      content: form,
      onSubmit: function () {
        var stage = stageIn.value.trim();
        var title = titleIn.value.trim();
        if (!stage || !title) {
          showToast('Stage Label and Title are required.');
          return false;
        }
        var payload = {
          id: existing ? existing.id : Store.createId('road'),
          stage: stage,
          title: title,
          description: descIn.value.trim(),
          imageUrl: imgUploader.getValue(),
        };
        if (existing) state.roadmap[index] = payload;
        else state.roadmap.push(payload);
        renderRoadmapList();
        persist(existing ? 'Roadmap stage updated' : 'Roadmap stage added');
        return true;
      },
    });
  }

  function renderRoadmapList() {
    var list = document.getElementById('roadmap-list');
    list.innerHTML = '';

    if (!state.roadmap.length) {
      list.appendChild(
        el('div', { className: 'empty-state', style: 'grid-column: 1 / -1;' }, [
          el('p', { textContent: 'No roadmap stages yet.' }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            textContent: '+ Add Stage',
            onClick: function () {
              openRoadmapEditor(null);
            },
          }),
        ])
      );
      return;
    }

    state.roadmap.forEach(function (item, idx) {
      var safeImg = Store.sanitizeUrl(item.imageUrl || '', true);
      list.appendChild(
        el('article', { className: 'item-card' }, [
          safeImg
            ? el('div', { className: 'project-card-preview', style: 'aspect-ratio:16/7;' }, [
                el('img', { src: safeImg, alt: item.title }),
              ])
            : null,
          el('div', {}, [
            el('div', { className: 'item-badges', style: 'margin-top:0; margin-bottom:6px;' }, [
              el('span', { className: 'pill accent', textContent: item.stage }),
            ]),
            el('div', { className: 'item-title', textContent: item.title }),
          ]),
          el('p', { className: 'item-desc', textContent: item.description }),
          el('div', { className: 'item-actions' }, [
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move up',
              disabled: idx === 0,
              textContent: '↑',
              onClick: function () {
                moveItem(state.roadmap, idx, -1);
                renderRoadmapList();
                persist('Roadmap reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn-icon',
              title: 'Move down',
              disabled: idx === state.roadmap.length - 1,
              textContent: '↓',
              onClick: function () {
                moveItem(state.roadmap, idx, 1);
                renderRoadmapList();
                persist('Roadmap reordered');
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              textContent: 'Edit',
              onClick: function () {
                openRoadmapEditor(idx);
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm btn-danger',
              textContent: 'Delete',
              onClick: function () {
                openConfirm({
                  title: 'Delete roadmap stage?',
                  message: 'Remove "' + item.title + '"?',
                  onConfirm: function () {
                    state.roadmap.splice(idx, 1);
                    renderRoadmapList();
                    persist('Roadmap stage deleted');
                  },
                });
              },
            }),
          ]),
        ])
      );
    });
  }

  document.getElementById('add-roadmap-btn').addEventListener('click', function () {
    openRoadmapEditor(null);
  });

  /* --------------------------------------------------------------------------
     Section 8: Contact
     -------------------------------------------------------------------------- */
  var contactImageUploader = null;

  function renderContactForm() {
    document.getElementById('contact-subtitle').value = state.contact.pageSubtitle || '';
    document.getElementById('contact-prompt').value = state.contact.promptText || '';
    document.getElementById('contact-heading').value = state.contact.heading || '';
    document.getElementById('contact-email').value = state.contact.email || '';
    document.getElementById('contact-desc').value = state.contact.description || '';

    var mount = document.getElementById('contact-image-uploader');
    mount.innerHTML = '';
    contactImageUploader = createImageUploader({
      value: state.contact.imageUrl || '',
      aspectRatio: 1.6,
      maxWidth: 800,
      quality: 0.82,
      placeholder: 'Optional contact card image URL',
      hint: 'Displayed neatly above your contact info when provided.',
    });
    mount.appendChild(contactImageUploader.el);
  }

  document.getElementById('form-contact').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = document.getElementById('contact-email').value.trim();
    if (!email) {
      showToast('Email address is required.');
      return;
    }
    state.contact.pageSubtitle = document.getElementById('contact-subtitle').value.trim();
    state.contact.promptText = document.getElementById('contact-prompt').value.trim();
    state.contact.heading = document.getElementById('contact-heading').value.trim();
    state.contact.email = email;
    state.contact.description = document.getElementById('contact-desc').value.trim();
    state.contact.imageUrl = contactImageUploader ? contactImageUploader.getValue() : '';
    persist('Contact page saved!');
  });

  /* --------------------------------------------------------------------------
     Section 9: Export / Import / Reset
     -------------------------------------------------------------------------- */
  function triggerDownload(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function exportJs() {
    var code = Store.buildExportScript(state);
    triggerDownload('portfolio-data.js', code, 'application/javascript;charset=utf-8');
    showToast('Downloaded portfolio-data.js');
  }

  function exportJson() {
    var json = JSON.stringify(state, null, 2);
    triggerDownload('portfolio-backup.json', json, 'application/json;charset=utf-8');
    showToast('Downloaded portfolio-backup.json');
  }

  document.getElementById('topbar-export-js').addEventListener('click', exportJs);
  document.getElementById('btn-export-js').addEventListener('click', exportJs);
  document.getElementById('btn-export-json').addEventListener('click', exportJson);

  var importInput = document.getElementById('import-json-input');
  document.getElementById('btn-import-json').addEventListener('click', function () {
    importInput.click();
  });
  importInput.addEventListener('change', function () {
    var file = importInput.files && importInput.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || '{}'));
        state = Store.mergeWithDefaults(Store.DEFAULT_DATA, parsed);
        if (persist('Backup imported successfully!')) {
          renderAll();
        }
      } catch (err) {
        showToast('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    importInput.value = '';
  });

  document.getElementById('btn-reset-data').addEventListener('click', function () {
    openConfirm({
      title: 'Reset all content to defaults?',
      message:
        'This will erase all locally saved Admin edits and uploaded images in this browser. Consider exporting a backup first.',
      okLabel: 'Reset Everything',
      onConfirm: function () {
        state = Store.reset();
        renderAll();
        showToast('Portfolio reset to default content.');
      },
    });
  });

  /* --------------------------------------------------------------------------
     Initial Render
     -------------------------------------------------------------------------- */
  function renderAll() {
    updateChrome();
    renderOverview();
    renderProfileForm();
    renderAboutForm();
    renderSkillsList();
    renderExperienceList();
    renderProjectsList();
    renderEducationList();
    renderRoadmapList();
    renderContactForm();
    updateBackupStats();
  }

  renderAll();
})();
