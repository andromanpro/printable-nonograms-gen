// Отрисовка нонограммы в DOM.
// Layout:
//   .nono-board (CSS grid 2×2)
//     .nono-corner (top-left, пустой)
//     .nono-col-hints (top-right, столбцы подсказок)
//     .nono-row-hints (bottom-left, строки подсказок)
//     .nono-grid (bottom-right, кликабельная сетка)
//
// Все клетки одного размера (--cell-size). Подсказки выровнены по
// соответствующим колонкам/строкам сетки благодаря репликации
// grid-template из cells.

(function () {
  'use strict';

  function cellSizeFor(width, height) {
    const max = Math.max(width, height);
    if (max <= 7) return 36;
    if (max <= 12) return 30;
    if (max <= 18) return 26;
    return 22;
  }

  function render(puzzle, state, container, opts) {
    opts = opts || {};
    const grid = puzzle.grid;
    const dims = NG.Grid.dimensions(puzzle);
    const rh = NG.Grid.rowHints(grid);
    const ch = NG.Grid.colHints(grid);
    const cellPx = cellSizeFor(dims.width, dims.height);

    container.innerHTML = '';
    const board = document.createElement('div');
    board.className = 'nono-board';
    board.style.setProperty('--cell-size', cellPx + 'px');
    board.style.setProperty('--cols', dims.width);
    board.style.setProperty('--rows', dims.height);

    // 1. corner (пустой)
    const corner = document.createElement('div');
    corner.className = 'nono-corner';
    board.appendChild(corner);

    // 2. col-hints
    const colHints = document.createElement('div');
    colHints.className = 'nono-col-hints';
    for (let c = 0; c < dims.width; c++) {
      const cellHints = document.createElement('div');
      cellHints.className = 'nono-hint nono-hint-col';
      cellHints.dataset.col = c;
      const hints = ch[c];
      for (const h of hints) {
        const span = document.createElement('span');
        span.textContent = h;
        if (h === 0) span.classList.add('nono-hint-zero');
        cellHints.appendChild(span);
      }
      colHints.appendChild(cellHints);
    }
    board.appendChild(colHints);

    // 3. row-hints
    const rowHints = document.createElement('div');
    rowHints.className = 'nono-row-hints';
    for (let r = 0; r < dims.height; r++) {
      const cellHints = document.createElement('div');
      cellHints.className = 'nono-hint nono-hint-row';
      cellHints.dataset.row = r;
      const hints = rh[r];
      for (const h of hints) {
        const span = document.createElement('span');
        span.textContent = h;
        if (h === 0) span.classList.add('nono-hint-zero');
        cellHints.appendChild(span);
      }
      rowHints.appendChild(cellHints);
    }
    board.appendChild(rowHints);

    // 4. grid (кликабельный)
    const gridEl = document.createElement('div');
    gridEl.className = 'nono-grid';
    if (opts.showSolution) gridEl.classList.add('nono-show-solution');
    for (let r = 0; r < dims.height; r++) {
      for (let c = 0; c < dims.width; c++) {
        const cell = document.createElement('div');
        cell.className = 'nono-cell';
        cell.dataset.row = r;
        cell.dataset.col = c;
        const userState = state ? state[r][c] : 'empty';
        if (userState === 'filled') cell.classList.add('filled');
        else if (userState === 'crossed') cell.classList.add('crossed');
        // Утолщения каждые 5 клеток для удобства подсчёта.
        // По умолчанию выключены — opts.showBold должен быть явно true.
        if (opts.showBold) {
          if ((c + 1) % 5 === 0 && c < dims.width - 1) cell.classList.add('right-bold');
          if ((r + 1) % 5 === 0 && r < dims.height - 1) cell.classList.add('bottom-bold');
        }
        if (opts.showSolution) {
          if (puzzle.grid[r][c] === 1) cell.classList.add('solution-filled');
        }
        gridEl.appendChild(cell);
      }
    }
    board.appendChild(gridEl);
    container.appendChild(board);
    return { gridEl, cellPx };
  }

  // Обновляет одну клетку в существующем DOM (после клика).
  function updateCell(gridEl, r, c, newState) {
    const cell = gridEl.querySelector(`.nono-cell[data-row="${r}"][data-col="${c}"]`);
    if (!cell) return;
    cell.classList.remove('filled', 'crossed', 'error');
    if (newState === 'filled') cell.classList.add('filled');
    else if (newState === 'crossed') cell.classList.add('crossed');
  }

  function markErrors(gridEl, errors) {
    gridEl.querySelectorAll('.nono-cell.error').forEach(el => el.classList.remove('error'));
    for (const e of errors) {
      const cell = gridEl.querySelector(`.nono-cell[data-row="${e.r}"][data-col="${e.c}"]`);
      if (cell) cell.classList.add('error');
    }
  }

  window.NG = window.NG || {};
  NG.Renderer = { render, updateCell, markErrors, cellSizeFor };
})();
