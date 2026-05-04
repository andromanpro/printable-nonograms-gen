// Bootstrap: связывает UI с движком нонограмм.

(function () {
  'use strict';

  let currentPuzzle = null;
  let currentState = null;     // [[state]]
  let isDragging = false;
  let dragMode = null;         // 'fill' | 'cross' | 'erase'
  let dragButton = null;       // 0 (ЛКМ) | 2 (ПКМ)

  function init() {
    if (!window.NG || !NG.PUZZLES || NG.PUZZLES.length === 0) {
      showError('Корпус нонограмм не загружен.');
      return;
    }
    renderPuzzleSelect();
    document.getElementById('btn-check').addEventListener('click', onCheck);
    document.getElementById('btn-clear').addEventListener('click', onClear);
    document.getElementById('btn-show-solution').addEventListener('click', onShowSolution);
    document.getElementById('btn-print').addEventListener('click', () => window.print());
    document.getElementById('puzzle-select').addEventListener('change', onSelectChange);

    // Загружаем первый паззл
    loadPuzzle(NG.PUZZLES[0].id);
  }

  function renderPuzzleSelect() {
    const sel = document.getElementById('puzzle-select');
    sel.innerHTML = '';
    for (const p of NG.PUZZLES) {
      const opt = document.createElement('option');
      opt.value = p.id;
      const dims = NG.Grid.dimensions(p);
      opt.textContent = p.name + ' (' + dims.width + '×' + dims.height + ')';
      sel.appendChild(opt);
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
    setStatus('Кликайте по клеткам: ЛКМ — закрасить, ПКМ или Shift+ЛКМ — поставить ×.');
  }

  function renderBoard() {
    const container = document.getElementById('puzzle-container');
    NG.Renderer.render(currentPuzzle, currentState, container);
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
      setStatus('🎉 Решено! Картинка собрана правильно.');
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
      setStatus('🎉 Всё верно. Картинка собрана.');
    } else {
      setStatus(`Закрашено ${result.correct} из ${result.total} нужных. Проблем: ${result.errors.length}.`);
    }
  }

  function onClear() {
    if (!currentPuzzle) return;
    if (!confirm('Очистить всё, что нарисовано?')) return;
    const dims = NG.Grid.dimensions(currentPuzzle);
    currentState = NG.Grid.blankState(dims.width, dims.height);
    renderBoard();
    setStatus('Сетка очищена.');
  }

  function onShowSolution() {
    if (!currentPuzzle) return;
    const container = document.getElementById('puzzle-container');
    NG.Renderer.render(currentPuzzle, currentState, container, { showSolution: true });
    bindGridEvents();
    setStatus('Показано решение. Нажмите «Очистить» чтобы убрать подсказку.');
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
