// Bootstrap: связывает UI с движком нонограмм.

(function () {
  'use strict';

  let currentPuzzle = null;
  let currentState = null;     // [[state]]
  let isDragging = false;
  let dragMode = null;         // 'fill' | 'cross' | 'erase'
  let dragButton = null;       // 0 (ЛКМ) | 2 (ПКМ)
  let boldMode = 'auto';       // 'auto' | 'on' | 'off' — утолщения каждые 5 клеток

  const BOLD_KEY = 'ng_bold_mode_v1';

  // Auto-режим: утолщения только если в сетке хотя бы 10 клеток в каком-то измерении.
  function shouldShowBold(width, height) {
    if (boldMode === 'on') return true;
    if (boldMode === 'off') return false;
    return Math.max(width, height) >= 10;
  }

  function init() {
    if (!window.NG || !NG.PUZZLES || NG.PUZZLES.length === 0) {
      showError('Puzzle corpus not loaded / Корпус нонограмм не загружен.');
      return;
    }
    initThemeAndLang();
    renderPuzzleSelect();
    document.getElementById('btn-check').addEventListener('click', onCheck);
    document.getElementById('btn-clear').addEventListener('click', onClear);
    document.getElementById('btn-show-solution').addEventListener('click', onShowSolution);
    document.getElementById('btn-print').addEventListener('click', () => window.print());
    document.getElementById('btn-analyze').addEventListener('click', onAnalyze);
    document.getElementById('btn-open-editor').addEventListener('click', () => {
      if (NG.Editor) NG.Editor.show(currentPuzzle ? currentPuzzle.id : null);
    });
    document.getElementById('puzzle-select').addEventListener('change', onSelectChange);
    document.getElementById('btn-delete-puzzle').addEventListener('click', onDeletePuzzle);

    // Hook для image-importer: обновить список и переключиться на новый паззл.
    window.onUserPuzzleAdded = function (puzzle) {
      renderPuzzleSelect();
      if (puzzle) {
        document.getElementById('puzzle-select').value = puzzle.id;
        loadPuzzle(puzzle.id);
        setStatus(NG.I18n.t('status.created', { name: NG.I18n.puzzleName(puzzle) }));
      }
    };

    // Восстанавливаем выбранный режим утолщений
    try {
      const saved = localStorage.getItem(BOLD_KEY);
      if (saved === 'auto' || saved === 'on' || saved === 'off') boldMode = saved;
    } catch (e) {}
    const boldSel = document.getElementById('bold-mode');
    if (boldSel) {
      boldSel.value = boldMode;
      boldSel.addEventListener('change', () => {
        boldMode = boldSel.value;
        try { localStorage.setItem(BOLD_KEY, boldMode); } catch (e) {}
        if (currentPuzzle) renderBoard();
      });
    }

    // Загружаем первый паззл
    loadPuzzle(NG.PUZZLES[0].id);
  }

  // ---- Тема и язык ----
  const THEME_KEY = 'ng_theme_v1';
  function applyTheme(theme) {
    document.body.classList.toggle('theme-dark', theme === 'dark');
    const btn = document.getElementById('btn-theme-toggle');
    if (btn) {
      // Кнопка показывает что переключит на (то есть противоположное текущему)
      btn.textContent = theme === 'dark' ? NG.I18n.t('theme.light') : NG.I18n.t('theme.dark');
      btn.dataset.i18n = theme === 'dark' ? 'theme.light' : 'theme.dark';
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  }
  function getStoredTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'light' || t === 'dark') return t;
    } catch (e) {}
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    return 'light';
  }
  function initThemeAndLang() {
    // Тема
    applyTheme(getStoredTheme());
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const isDark = document.body.classList.contains('theme-dark');
        applyTheme(isDark ? 'light' : 'dark');
      });
    }
    // Язык
    const langSel = document.getElementById('lang-select');
    if (langSel && window.NG && NG.I18n) {
      langSel.value = NG.I18n.getLang();
      langSel.addEventListener('change', () => {
        NG.I18n.setLang(langSel.value);
        // Перерисуем тему-кнопку (текст зависит от языка)
        applyTheme(document.body.classList.contains('theme-dark') ? 'dark' : 'light');
        // Перерисуем динамический список паззлов
        renderPuzzleSelect();
      });
    }
    // Hook для случая, когда другие модули хотят отреагировать на смену языка
    window.onLangChanged = function () {
      applyTheme(document.body.classList.contains('theme-dark') ? 'dark' : 'light');
      renderPuzzleSelect();
    };
  }

  function renderPuzzleSelect() {
    const sel = document.getElementById('puzzle-select');
    const previouslySelected = sel.value;
    sel.innerHTML = '';
    const userPuzzles = NG.PUZZLES.filter(p => p.isUser);
    const builtinPuzzles = NG.PUZZLES.filter(p => !p.isUser);
    if (userPuzzles.length > 0) {
      const grp = document.createElement('optgroup');
      grp.label = NG.I18n ? NG.I18n.t('group.user') : 'My puzzles';
      for (const p of userPuzzles) {
        const opt = document.createElement('option');
        opt.value = p.id;
        const dims = NG.Grid.dimensions(p);
        opt.textContent = '✎ ' + NG.I18n.puzzleName(p) + ' (' + dims.width + '×' + dims.height + ')';
        grp.appendChild(opt);
      }
      sel.appendChild(grp);
    }
    if (builtinPuzzles.length > 0) {
      const grp = userPuzzles.length > 0 ? document.createElement('optgroup') : null;
      if (grp) grp.label = NG.I18n ? NG.I18n.t('group.builtin') : 'Built-in';
      const target = grp || sel;
      for (const p of builtinPuzzles) {
        const opt = document.createElement('option');
        opt.value = p.id;
        const dims = NG.Grid.dimensions(p);
        opt.textContent = NG.I18n.puzzleName(p) + ' (' + dims.width + '×' + dims.height + ')';
        target.appendChild(opt);
      }
      if (grp) sel.appendChild(grp);
    }
    if (previouslySelected) sel.value = previouslySelected;
  }

  function onDeletePuzzle() {
    if (!currentPuzzle || !currentPuzzle.isUser) return;
    if (!confirm(NG.I18n.t('editor.status.confirm_delete', { name: NG.I18n.puzzleName(currentPuzzle) }))) return;
    NG.DataLoader.removeUserPuzzle(currentPuzzle.id);
    renderPuzzleSelect();
    if (NG.PUZZLES.length > 0) {
      loadPuzzle(NG.PUZZLES[0].id);
    } else {
      currentPuzzle = null;
      currentState = null;
      document.getElementById('puzzle-container').innerHTML = '';
      setStatus('Корпус пуст. Импортируйте картинку.');
    }
  }

  function onSelectChange(ev) {
    loadPuzzle(ev.target.value);
  }

  function loadPuzzle(id) {
    const p = NG.PUZZLES.find(x => x.id === id);
    if (!p) return;
    currentPuzzle = p;
    const dims = NG.Grid.dimensions(p);
    currentState = NG.Grid.blankState(dims.width, dims.height);
    renderBoard();
    document.getElementById('btn-delete-puzzle').hidden = !p.isUser;
    setStatus(NG.I18n.t('status.click_help'));
  }

  function renderBoard(opts) {
    const container = document.getElementById('puzzle-container');
    const dims = NG.Grid.dimensions(currentPuzzle);
    const showBold = shouldShowBold(dims.width, dims.height);
    NG.Renderer.render(currentPuzzle, currentState, container, Object.assign({ showBold }, opts || {}));
    bindGridEvents();
  }

  function bindGridEvents() {
    const gridEl = document.querySelector('#puzzle-container .nono-grid');
    if (!gridEl) return;
    // Отключаем контекстное меню для удобной работы ПКМ
    gridEl.addEventListener('contextmenu', (e) => e.preventDefault());
    gridEl.addEventListener('mousedown', onMouseDown);
    gridEl.addEventListener('mouseover', onMouseOver);
    gridEl.addEventListener('mouseup', onMouseUp);
    gridEl.addEventListener('mouseleave', onMouseUp);
    // Mobile / touch
    gridEl.addEventListener('touchstart', onTouchStart, { passive: false });
    gridEl.addEventListener('touchmove', onTouchMove, { passive: false });
    gridEl.addEventListener('touchend', onMouseUp);
  }

  function cellAt(target) {
    const cell = target.closest && target.closest('.nono-cell');
    if (!cell) return null;
    const r = parseInt(cell.dataset.row, 10);
    const c = parseInt(cell.dataset.col, 10);
    if (Number.isNaN(r) || Number.isNaN(c)) return null;
    return { r, c, el: cell };
  }

  function onMouseDown(ev) {
    const target = cellAt(ev.target);
    if (!target) return;
    ev.preventDefault();
    isDragging = true;
    dragButton = ev.button;
    const { r, c } = target;
    const cur = currentState[r][c];
    // ПКМ или Shift+ЛКМ → cross
    const useRight = (ev.button === 2) || (ev.button === 0 && ev.shiftKey);
    if (useRight) {
      const next = NG.Grid.nextRight(cur);
      dragMode = next === 'crossed' ? 'cross' : 'erase';
      applyCell(r, c, next);
    } else if (ev.button === 0) {
      const next = NG.Grid.nextLeft(cur);
      dragMode = next === 'filled' ? 'fill' : 'erase';
      applyCell(r, c, next);
    }
  }

  function onMouseOver(ev) {
    if (!isDragging) return;
    const target = cellAt(ev.target);
    if (!target) return;
    const { r, c } = target;
    const cur = currentState[r][c];
    if (dragMode === 'fill' && cur !== 'filled') applyCell(r, c, 'filled');
    else if (dragMode === 'cross' && cur !== 'crossed') applyCell(r, c, 'crossed');
    else if (dragMode === 'erase' && cur !== 'empty') applyCell(r, c, 'empty');
  }

  function onMouseUp() {
    isDragging = false;
    dragMode = null;
    dragButton = null;
  }

  function onTouchStart(ev) {
    ev.preventDefault();
    const t = ev.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const cellInfo = cellAt(el);
    if (!cellInfo) return;
    isDragging = true;
    const cur = currentState[cellInfo.r][cellInfo.c];
    const next = NG.Grid.nextLeft(cur);
    dragMode = next === 'filled' ? 'fill' : 'erase';
    applyCell(cellInfo.r, cellInfo.c, next);
  }

  function onTouchMove(ev) {
    if (!isDragging) return;
    ev.preventDefault();
    const t = ev.touches[0];
    const el = document.elementFromPoint(t.clientX, t.clientY);
    const cellInfo = cellAt(el);
    if (!cellInfo) return;
    const cur = currentState[cellInfo.r][cellInfo.c];
    if (dragMode === 'fill' && cur !== 'filled') applyCell(cellInfo.r, cellInfo.c, 'filled');
    else if (dragMode === 'erase' && cur !== 'empty') applyCell(cellInfo.r, cellInfo.c, 'empty');
  }

  function applyCell(r, c, newState) {
    currentState[r][c] = newState;
    const gridEl = document.querySelector('#puzzle-container .nono-grid');
    NG.Renderer.updateCell(gridEl, r, c, newState);
    // Auto-check: если все правильные клетки закрашены и ничего лишнего — поздравить
    const result = NG.Grid.checkSolution(currentPuzzle.grid, currentState);
    if (result.solved) {
      setStatus(NG.I18n.t('status.solved'));
    } else {
      // снять подсветку ошибок при новых движениях
      const cell = gridEl.querySelector(`.nono-cell[data-row="${r}"][data-col="${c}"]`);
      if (cell) cell.classList.remove('error');
    }
  }

  function onCheck() {
    if (!currentPuzzle) return;
    const result = NG.Grid.checkSolution(currentPuzzle.grid, currentState);
    const gridEl = document.querySelector('#puzzle-container .nono-grid');
    NG.Renderer.markErrors(gridEl, result.errors);
    if (result.solved) {
      setStatus(NG.I18n.t('status.solved_check'));
    } else {
      setStatus(NG.I18n.t('status.partial_check', {
        correct: result.correct, total: result.total, errors: result.errors.length
      }));
    }
  }

  function onClear() {
    if (!currentPuzzle) return;
    if (!confirm(NG.I18n.t('status.confirm_clear'))) return;
    const dims = NG.Grid.dimensions(currentPuzzle);
    currentState = NG.Grid.blankState(dims.width, dims.height);
    renderBoard();
    setStatus(NG.I18n.t('status.cleared'));
  }

  function onShowSolution() {
    if (!currentPuzzle) return;
    renderBoard({ showSolution: true });
    setStatus(NG.I18n.t('status.solution_shown'));
  }

  function onAnalyze() {
    if (!currentPuzzle) return;
    setStatus(NG.I18n.t('status.analyzing'));
    setTimeout(() => {
      const result = NG.Solver.checkPuzzle(currentPuzzle, { timeoutMs: 1500 });
      if (result.timeout) {
        setStatus(NG.I18n.t('status.timeout'));
      } else if (result.unsolvable) {
        setStatus(NG.I18n.t('status.unsolvable', { reason: result.reason }));
      } else if (result.unique) {
        setStatus(NG.I18n.t('status.unique'));
      } else {
        setStatus(NG.I18n.t('status.ambiguous'));
      }
    }, 30);
  }

  function setStatus(msg) {
    const el = document.getElementById('status');
    if (el) el.textContent = msg;
  }

  function showError(msg) {
    const el = document.getElementById('puzzle-container');
    el.innerHTML = '<div class="error-msg">' + msg + '</div>';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
