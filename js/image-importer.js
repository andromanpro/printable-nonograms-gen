// Импорт нонограммы из растровой картинки.
// Шаги:
//   1. file input → FileReader.readAsDataURL → <img>.src
//   2. <img>.onload → drawImage в canvas нужного размера → getImageData
//   3. Для каждого pixel'а: luminance = 0.299*R + 0.587*G + 0.114*B (с учётом альфы)
//   4. Threshold: тёмные → 1 (закрашено), светлые → 0
//   5. opt.invert переворачивает соответствие
//
// UI: панель с настройками (размер, threshold, инвертировать) + live preview.

(function () {
  'use strict';

  let sourceImage = null; // загруженный <img>
  let lastSourceFilename = '';

  function show() {
    document.getElementById('import-panel').hidden = false;
    document.getElementById('btn-import-image').setAttribute('aria-expanded', 'true');
  }
  function hide() {
    document.getElementById('import-panel').hidden = true;
    document.getElementById('btn-import-image').setAttribute('aria-expanded', 'false');
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Не удалось распарсить картинку.'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Не удалось прочитать файл.'));
      reader.readAsDataURL(file);
    });
  }

  // Преобразовать <img> в бинарную матрицу указанного размера.
  function imageToGrid(img, targetWidth, targetHeight, threshold, invert) {
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    // Заливаем белым на случай прозрачного фона
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    // Рисуем картинку с сохранением соотношения сторон (центр)
    const ratio = Math.min(targetWidth / img.naturalWidth, targetHeight / img.naturalHeight);
    const drawW = img.naturalWidth * ratio;
    const drawH = img.naturalHeight * ratio;
    const dx = (targetWidth - drawW) / 2;
    const dy = (targetHeight - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);

    const data = ctx.getImageData(0, 0, targetWidth, targetHeight).data;
    const grid = [];
    for (let y = 0; y < targetHeight; y++) {
      const row = [];
      for (let x = 0; x < targetWidth; x++) {
        const i = (y * targetWidth + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        // Прозрачные пиксели считаются белыми
        const lum = (a < 128) ? 255 : (0.299 * r + 0.587 * g + 0.114 * b);
        const isDark = lum <= threshold;
        const filled = invert ? !isDark : isDark;
        row.push(filled ? 1 : 0);
      }
      grid.push(row);
    }
    return { grid, canvas };
  }

  function previewMatrix(grid) {
    const cv = document.getElementById('import-preview-canvas');
    if (!cv) return;
    const w = grid[0].length;
    const h = grid.length;
    const px = Math.min(12, Math.max(6, Math.floor(240 / Math.max(w, h))));
    cv.width = w * px;
    cv.height = h * px;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#1a1a1a';
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x] === 1) ctx.fillRect(x * px, y * px, px, px);
      }
    }
    // Сетка тонкими линиями
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= w; i++) {
      ctx.beginPath();
      ctx.moveTo(i * px + 0.5, 0); ctx.lineTo(i * px + 0.5, h * px); ctx.stroke();
    }
    for (let i = 0; i <= h; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * px + 0.5); ctx.lineTo(w * px, i * px + 0.5); ctx.stroke();
    }
  }

  function getOpts() {
    const sizeStr = document.getElementById('import-size').value;
    const [w, h] = sizeStr.split('x').map(s => parseInt(s, 10));
    const threshold = parseInt(document.getElementById('import-threshold').value, 10);
    const invert = document.getElementById('import-invert').checked;
    return { w, h, threshold, invert };
  }

  function refreshPreview() {
    if (!sourceImage) return;
    const { w, h, threshold, invert } = getOpts();
    const { grid } = imageToGrid(sourceImage, w, h, threshold, invert);
    previewMatrix(grid);
    // Подсчёт закрашенных
    let filled = 0;
    for (const row of grid) for (const v of row) if (v === 1) filled++;
    const total = w * h;
    const pct = Math.round(filled / total * 100);
    document.getElementById('import-stats').textContent =
      NG.I18n.t('import.stats', { w, h, filled, total, pct });
  }

  async function onFileSelected(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    lastSourceFilename = file.name.replace(/\.[^.]+$/, '');
    try {
      sourceImage = await readFile(file);
      // Показать оригинал в preview
      const orig = document.getElementById('import-preview-orig');
      orig.src = sourceImage.src;
      orig.style.display = 'block';
      // Имя по умолчанию из файла
      document.getElementById('import-name').value = lastSourceFilename || NG.I18n.t('import.default_name');
      show();
      refreshPreview();
    } catch (e) {
      alert(NG.I18n.t('import.error.read', { msg: e.message }));
    }
  }

  function onCreate() {
    if (!sourceImage) {
      alert(NG.I18n.t('import.error.no_image'));
      return;
    }
    const { w, h, threshold, invert } = getOpts();
    const { grid } = imageToGrid(sourceImage, w, h, threshold, invert);
    // Проверим что хоть что-то закрашено
    let filled = 0;
    for (const row of grid) for (const v of row) if (v === 1) filled++;
    if (filled === 0) {
      alert(NG.I18n.t('import.error.empty_grid'));
      return;
    }
    if (filled === w * h) {
      alert(NG.I18n.t('import.error.full_grid'));
      return;
    }
    const name = (document.getElementById('import-name').value || NG.I18n.t('import.default_name')).trim();
    const id = 'user_img_' + Date.now().toString(36);
    const puzzle = {
      id, name, grid,
      difficulty: w * h <= 100 ? 1 : (w * h <= 300 ? 2 : 3),
      source: 'image'
    };
    const result = NG.DataLoader.addUserPuzzle(puzzle);
    if (!result.ok) {
      alert(NG.I18n.t('import.error.save', { msg: result.error }));
      return;
    }
    // Уведомить app.js — он перерисует список и переключится на новый паззл.
    if (typeof window.onUserPuzzleAdded === 'function') {
      window.onUserPuzzleAdded(result.puzzle);
    }
    hide();
    sourceImage = null;
    document.getElementById('input-import-image').value = '';
  }

  function runUniquenessCheck() {
    if (!sourceImage) return;
    const { w, h, threshold, invert } = getOpts();
    const { grid } = imageToGrid(sourceImage, w, h, threshold, invert);
    const rh = NG.Grid.rowHints(grid);
    const ch = NG.Grid.colHints(grid);
    const status = document.getElementById('import-uniqueness');
    status.textContent = NG.I18n.t('status.analyzing_short');
    status.className = 'import-uniqueness timeout';
    setTimeout(() => {
      const result = NG.Solver.solve(rh, ch, w, h, { timeoutMs: 1500 });
      if (result.timeout) {
        status.textContent = NG.I18n.t('import.status.timeout');
        status.className = 'import-uniqueness timeout';
      } else if (result.unsolvable) {
        status.textContent = NG.I18n.t('import.status.unsolvable', { reason: result.reason });
        status.className = 'import-uniqueness error';
      } else if (result.unique) {
        status.textContent = NG.I18n.t('import.status.unique');
        status.className = 'import-uniqueness unique';
      } else {
        status.textContent = NG.I18n.t('import.status.ambiguous');
        status.className = 'import-uniqueness ambiguous';
      }
    }, 30);
  }

  function init() {
    document.getElementById('btn-import-image').addEventListener('click', () => {
      document.getElementById('input-import-image').click();
    });
    document.getElementById('input-import-image').addEventListener('change', onFileSelected);
    document.getElementById('import-cancel').addEventListener('click', hide);
    document.getElementById('btn-import-create').addEventListener('click', onCreate);
    document.getElementById('btn-import-analyze').addEventListener('click', runUniquenessCheck);
    ['import-size', 'import-threshold', 'import-invert'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', () => {
        refreshPreview();
        // Сбрасываем сообщение об уникальности при изменении настроек
        const u = document.getElementById('import-uniqueness');
        if (u) { u.textContent = ''; u.className = 'import-uniqueness'; }
      });
    });
    // Лейбл текущего threshold-значения
    const thr = document.getElementById('import-threshold');
    const thrVal = document.getElementById('import-threshold-val');
    if (thr && thrVal) {
      thr.addEventListener('input', () => { thrVal.textContent = thr.value; });
    }
  }

  window.NG = window.NG || {};
  NG.ImageImporter = { init, show, hide };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
