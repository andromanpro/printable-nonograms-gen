// Редактор нонограмм. Drawable grid + live статистика + проверка уникальности
// + сохранение в user-puzzles.
//
// Builtin паззлы открываются read-only — для редактирования есть кнопка
// «⧉ Клонировать», создающая редактируемую копию.

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // Состояние редактора
  let state = {
    id: null,
    name: '',
    width: 10,
    height: 10,
    grid: null,
    isUser: true
  };

  // Drawing state
  let isDrawing = false;
  let drawValue = null; // 1 — закрашиваем, 0 — стираем

  function makeId(prefix) {
    return (prefix || 'user_pz') + '_' + Date.now().toString(36).slice(-6);
  }

  function newEmpty(width, height) {
    state.id = makeId();
    state.name = NG.I18n.getLang() === 'en' ? 'New puzzle' : 'Новый паззл';
    state.width = width;
    state.height = height;
    state.grid = Array.from({ length: height }, () => new Array(width).fill(0));
    state.isUser = true;
  }

  function loadFrom(puzzle) {
    state.id = puzzle.id;
    // Используем локализованное имя для отображения. Для user-паззлов
    // name это строка, для встроенных — объект {ru, en}.
    state.name = NG.I18n.puzzleName(puzzle);
    state.width = puzzle.grid[0].length;
    state.height = puzzle.grid.length;
    state.grid = puzzle.grid.map(row => row.slice());
    state.isUser = !!puzzle.isUser;
  }

  function clonePuzzle() {
    state.id = makeId();
    const suffix = NG.I18n.getLang() === 'en' ? ' (copy)' : ' (копия)';
    state.name = state.name + suffix;
    state.isUser = true;
  }

  function cellSize() {
    const maxDim = Math.max(state.width, state.height);
    if (maxDim <= 10) return 30;
    if (maxDim <= 15) return 26;
    if (maxDim <= 20) return 22;
    if (maxDim <= 30) return 18;
    return 14;
  }

  function renderGrid() {
    const wrap = $('editor-grid');
    wrap.innerHTML = '';
    wrap.style.setProperty('--cols', state.width);
    wrap.style.setProperty('--rows', state.height);
    wrap.style.setProperty('--cell-size', cellSize() + 'px');
    for (let r = 0; r < state.height; r++) {
      for (let c = 0; c < state.width; c++) {
        const cell = document.createElement('div');
        cell.className = 'editor-cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        if (state.grid[r][c] === 1) cell.classList.add('filled');
        if ((c + 1) % 5 === 0 && c < state.width - 1) cell.classList.add('right-bold');
        if ((r + 1) % 5 === 0 && r < state.height - 1) cell.classList.add('bottom-bold');
        wrap.appendChild(cell);
      }
    }
  }

  function refreshStats() {
    let filled = 0;
    for (const row of state.grid) for (const v of row) if (v === 1) filled++;
    const total = state.width * state.height;
    const pct = total > 0 ? Math.round(filled / total * 100) : 0;
    $('editor-stats').textContent = NG.I18n.t('editor.stats', {
      w: state.width, h: state.height, total, filled, pct
    });
    // Сбрасываем сообщение об уникальности — оно устарело
    const u = $('editor-uniqueness');
    if (u && u.textContent) {
      u.textContent = '';
      u.className = 'editor-uniqueness';
    }
  }

  function updateCellEl(r, c) {
    const wrap = $('editor-grid');
    const el = wrap.querySelector(`.editor-cell[data-row="${r}"][data-col="${c}"]`);
    if (!el) return;
    if (state.grid[r][c] === 1) el.classList.add('filled');
    else el.classList.remove('filled');
  }

  function setCell(r, c, value) {
    if (!state.isUser) return;
    if (r < 0 || c < 0 || r >= state.height || c >= state.width) return;
    if (state.grid[r][c] === value) return;
    state.grid[r][c] = value;
    updateCellEl(r, c);
    refreshStats();
  }

  function cellAt(target) {
    const cell = target.closest && target.closest('.editor-cell');
    if (!cell) return null;
    const r = parseInt(cell.dataset.row, 10);
    const c = parseInt(cell.dataset.col, 10);
    if (Number.isNaN(r) || Number.isNaN(c)) return null;
    return { r, c };
  }

  function bindGridEvents() {
    const wrap = $('editor-grid');
    wrap.addEventListener('contextmenu', (e) => e.preventDefault());
    wrap.addEventListener('mousedown', (ev) => {
      if (!state.isUser) return;
      const cell = cellAt(ev.target);
      if (!cell) return;
      ev.preventDefault();
      isDrawing = true;
      // ПКМ всегда стирает; ЛКМ переключает значение клетки
      if (ev.button === 2) drawValue = 0;
      else drawValue = state.grid[cell.r][cell.c] === 1 ? 0 : 1;
      setCell(cell.r, cell.c, drawValue);
    });
    wrap.addEventListener('mouseover', (ev) => {
      if (!isDrawing) return;
      const cell = cellAt(ev.target);
      if (!cell) return;
      setCell(cell.r, cell.c, drawValue);
    });
    const stopDrawing = () => { isDrawing = false; drawValue = null; };
    wrap.addEventListener('mouseup', stopDrawing);
    wrap.addEventListener('mouseleave', stopDrawing);
    // Touch
    wrap.addEventListener('touchstart', (ev) => {
      if (!state.isUser) return;
      ev.preventDefault();
      const t = ev.touches[0];
      const el = document.elementFromPoint(t.clientX, t.clientY);
      const cell = cellAt(el);
      if (!cell) return;
      isDrawing = true;
      drawValue = state.grid[cell.r][cell.c] === 1 ? 0 : 1;
      setCell(cell.r, cell.c, drawValue);
    }, { passive: false });
    wrap.addEventListener('touchmove', (ev) => {
      if (!isDrawing) return;
      ev.preventDefault();
      const t = ev.touches[0];
      const el = document.elementFromPoint(t.clientX, t.clientY);
      const cell = cellAt(el);
      if (!cell) return;
      setCell(cell.r, cell.c, drawValue);
    }, { passive: false });
    wrap.addEventListener('touchend', stopDrawing);
  }

  // ---- Toolbar / meta UI ----

  function renderSourceSelect() {
    const sel = $('editor-source-select');
    sel.innerHTML = '';
    const userPzs = NG.PUZZLES.filter(p => p.isUser);
    const builtinPzs = NG.PUZZLES.filter(p => !p.isUser);
    if (userPzs.length > 0) {
      const grp = document.createElement('optgroup');
      grp.label = NG.I18n.t('group.user');
      for (const p of userPzs) {
        const opt = document.createElement('option');
        opt.value = p.id;
        const dims = NG.Grid.dimensions(p);
        opt.textContent = '✎ ' + NG.I18n.puzzleName(p) + ' (' + dims.width + '×' + dims.height + ')';
        if (p.id === state.id) opt.selected = true;
        grp.appendChild(opt);
      }
      sel.appendChild(grp);
    }
    if (builtinPzs.length > 0) {
      const grp = document.createElement('optgroup');
      grp.label = NG.I18n.t('group.builtin');
      for (const p of builtinPzs) {
        const opt = document.createElement('option');
        opt.value = p.id;
        const dims = NG.Grid.dimensions(p);
        opt.textContent = NG.I18n.puzzleName(p) + ' (' + dims.width + '×' + dims.height + ')';
        if (p.id === state.id) opt.selected = true;
        grp.appendChild(opt);
      }
      sel.appendChild(grp);
    }
  }

  function renderMeta() {
    $('editor-name').value = state.name;
    $('editor-width').value = state.width;
    $('editor-height').value = state.height;
    $('editor-name').disabled = !state.isUser;
    $('editor-readonly-tag').hidden = state.isUser;
    $('btn-editor-clone').hidden = state.isUser;
    $('btn-editor-delete').hidden = !state.isUser;
    $('btn-editor-apply').disabled = !state.isUser;
    $('btn-editor-clear').disabled = !state.isUser;
    $('btn-editor-invert').disabled = !state.isUser;
    $('btn-editor-resize').disabled = !state.isUser;
  }

  function renderAll() {
    renderSourceSelect();
    renderMeta();
    renderGrid();
    refreshStats();
  }

  // ---- Actions ----

  function applyChanges() {
    if (!state.isUser) {
      setStatus(NG.I18n.t('editor.status.no_user'), 'err');
      return false;
    }
    state.name = $('editor-name').value.trim() || (NG.I18n.getLang() === 'en' ? 'Untitled' : 'Без названия');
    let filled = 0;
    for (const row of state.grid) for (const v of row) if (v === 1) filled++;
    if (filled === 0) {
      setStatus(NG.I18n.t('editor.status.no_data'), 'err');
      return false;
    }
    if (filled === state.width * state.height) {
      setStatus(NG.I18n.t('editor.status.full'), 'err');
      return false;
    }
    const puzzle = {
      id: state.id,
      name: state.name,
      grid: state.grid.map(r => r.slice()),
      difficulty: 1,
      source: 'editor'
    };
    const result = NG.DataLoader.addUserPuzzle(puzzle);
    if (!result.ok) {
      setStatus(NG.I18n.t('editor.status.save_err', { msg: result.error }), 'err');
      return false;
    }
    setStatus(NG.I18n.t('editor.status.saved', { name: state.name }), 'ok');
    if (typeof window.onUserPuzzleAdded === 'function') {
      window.onUserPuzzleAdded(result.puzzle);
    }
    renderSourceSelect();
    return true;
  }

  function downloadPuzzle() {
    state.name = $('editor-name').value.trim() || 'puzzle';
    const data = {
      id: state.id,
      name: state.name,
      grid: state.grid
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (state.name.replace(/[^a-zа-я0-9_-]/gi, '_') || 'puzzle') + '.json';
    document.body.appendChild(a);
    a.click();
    const filename = a.download;
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
    setStatus(NG.I18n.t('editor.downloaded', { filename }), 'ok');
  }

  function deletePuzzle() {
    if (!state.isUser) return;
    if (!confirm(NG.I18n.t('editor.status.confirm_delete', { name: state.name }))) return;
    NG.DataLoader.removeUserPuzzle(state.id);
    setStatus(NG.I18n.t('editor.status.deleted'), 'ok');
    if (typeof window.onUserPuzzleAdded === 'function') {
      window.onUserPuzzleAdded(null);
    }
    // Перейти на пустой новый
    newEmpty(10, 10);
    renderAll();
  }

  function clearGrid() {
    if (!state.isUser) return;
    if (!confirm(NG.I18n.t('editor.status.confirm_clear'))) return;
    for (let r = 0; r < state.height; r++) state.grid[r].fill(0);
    renderGrid();
    refreshStats();
  }

  function invertGrid() {
    if (!state.isUser) return;
    for (let r = 0; r < state.height; r++)
      for (let c = 0; c < state.width; c++)
        state.grid[r][c] = state.grid[r][c] === 1 ? 0 : 1;
    renderGrid();
    refreshStats();
  }

  function applyResize() {
    if (!state.isUser) return;
    const w = parseInt($('editor-width').value, 10);
    const h = parseInt($('editor-height').value, 10);
    if (!w || !h || w < 3 || h < 3 || w > 50 || h > 50) {
      setStatus(NG.I18n.t('editor.status.size_invalid'), 'err');
      return;
    }
    if (w === state.width && h === state.height) return;
    if (state.grid && state.grid.flat().some(v => v === 1)) {
      if (!confirm(NG.I18n.t('editor.status.confirm_resize'))) {
        $('editor-width').value = state.width;
        $('editor-height').value = state.height;
        return;
      }
    }
    state.width = w;
    state.height = h;
    state.grid = Array.from({ length: h }, () => new Array(w).fill(0));
    renderGrid();
    refreshStats();
    setStatus(NG.I18n.t('editor.status.size_changed'), 'ok');
  }

  function checkUniqueness() {
    const status = $('editor-uniqueness');
    status.textContent = NG.I18n.t('status.analyzing_short');
    status.className = 'editor-uniqueness timeout';
    setTimeout(() => {
      const filled = state.grid.flat().filter(v => v === 1).length;
      if (filled === 0) {
        status.textContent = NG.I18n.t('editor.status.empty');
        status.className = 'editor-uniqueness';
        return;
      }
      const rh = NG.Grid.rowHints(state.grid);
      const ch = NG.Grid.colHints(state.grid);
      const result = NG.Solver.solve(rh, ch, state.width, state.height, { timeoutMs: 1500 });
      if (result.timeout) {
        status.textContent = NG.I18n.t('editor.uniqueness.timeout');
        status.className = 'editor-uniqueness timeout';
      } else if (result.unsolvable) {
        status.textContent = NG.I18n.t('editor.uniqueness.error', { reason: result.reason });
        status.className = 'editor-uniqueness error';
      } else if (result.unique) {
        status.textContent = NG.I18n.t('editor.uniqueness.unique');
        status.className = 'editor-uniqueness unique';
      } else {
        status.textContent = NG.I18n.t('editor.uniqueness.ambiguous');
        status.className = 'editor-uniqueness ambiguous';
      }
    }, 30);
  }

  function setStatus(msg, kind) {
    const el = $('editor-status');
    el.textContent = msg;
    el.className = 'editor-status ' + (kind || '');
  }

  // ---- Show / hide режима ----

  function show(puzzleId) {
    document.body.classList.add('mode-editor');
    $('editor-panel').hidden = false;
    if (puzzleId) {
      const p = NG.PUZZLES.find(x => x.id === puzzleId);
      if (p) loadFrom(p);
      else newEmpty(10, 10);
    } else if (!state.grid) {
      newEmpty(10, 10);
    }
    renderAll();
    window.scrollTo(0, 0);
  }

  function hide() {
    document.body.classList.remove('mode-editor');
    $('editor-panel').hidden = true;
  }

  // ---- Init ----

  function init() {
    $('btn-editor-back').addEventListener('click', hide);
    $('editor-source-select').addEventListener('change', (ev) => {
      const p = NG.PUZZLES.find(x => x.id === ev.target.value);
      if (p) {
        loadFrom(p);
        renderAll();
      }
    });
    $('btn-editor-new').addEventListener('click', () => {
      const w = parseInt($('editor-width').value, 10) || 10;
      const h = parseInt($('editor-height').value, 10) || 10;
      newEmpty(w, h);
      renderAll();
      $('editor-name').focus();
    });
    $('btn-editor-clone').addEventListener('click', () => {
      clonePuzzle();
      renderAll();
      setStatus(NG.I18n.t('editor.status.cloned'), 'ok');
    });
    $('btn-editor-resize').addEventListener('click', applyResize);
    $('btn-editor-apply').addEventListener('click', applyChanges);
    $('btn-editor-download').addEventListener('click', downloadPuzzle);
    $('btn-editor-delete').addEventListener('click', deletePuzzle);
    $('btn-editor-clear').addEventListener('click', clearGrid);
    $('btn-editor-invert').addEventListener('click', invertGrid);
    $('btn-editor-uniqueness').addEventListener('click', checkUniqueness);
    $('editor-name').addEventListener('input', () => { state.name = $('editor-name').value; });
    bindGridEvents();
  }

  window.NG = window.NG || {};
  NG.Editor = { show, hide, init };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
