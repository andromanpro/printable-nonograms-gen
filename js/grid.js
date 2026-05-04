// Модель сетки нонограммы.
// Cell.state ∈ { 'empty', 'filled', 'crossed' } — пользовательский ввод.
// Решение хранится в puzzle.grid (0/1) — отдельно от состояния клеток.

(function () {
  'use strict';

  // Подсчитать подсказки для одной строки/колонки: длины подряд идущих 1.
  // Если все 0 — возвращает [0] (стандартный способ обозначить "пусто").
  function lineHints(line) {
    const hints = [];
    let count = 0;
    for (const v of line) {
      if (v === 1) {
        count++;
      } else if (count > 0) {
        hints.push(count);
        count = 0;
      }
    }
    if (count > 0) hints.push(count);
    return hints.length > 0 ? hints : [0];
  }

  function rowHints(grid) {
    return grid.map(lineHints);
  }

  function colHints(grid) {
    const w = grid[0].length;
    const h = grid.length;
    const result = [];
    for (let c = 0; c < w; c++) {
      const col = [];
      for (let r = 0; r < h; r++) col.push(grid[r][c]);
      result.push(lineHints(col));
    }
    return result;
  }

  // Создать пустое состояние клеток для UI: NxM матрица 'empty'.
  function blankState(width, height) {
    const out = [];
    for (let r = 0; r < height; r++) {
      const row = [];
      for (let c = 0; c < width; c++) row.push('empty');
      out.push(row);
    }
    return out;
  }

  // Цикличное переключение для ЛКМ: empty → filled → empty.
  function nextLeft(state) {
    if (state === 'filled') return 'empty';
    return 'filled';
  }

  // Цикличное переключение для ПКМ: empty → crossed → empty.
  function nextRight(state) {
    if (state === 'crossed') return 'empty';
    return 'crossed';
  }

  // Проверить решение: для каждой клетки grid==1 — должна быть filled,
  // для grid==0 — может быть empty или crossed (не filled).
  // Возвращает { solved, errors:[{r,c,reason}], correct, total }.
  function checkSolution(grid, state) {
    const h = grid.length;
    const w = grid[0].length;
    let total = 0, correct = 0;
    const errors = [];
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const expected = grid[r][c] === 1;
        const filled = state[r][c] === 'filled';
        if (expected) total++;
        if (expected && filled) correct++;
        if (expected && !filled) errors.push({ r, c, reason: 'missing' });
        if (!expected && filled) errors.push({ r, c, reason: 'wrong' });
      }
    }
    return { solved: errors.length === 0, errors, correct, total };
  }

  // Размер паззла.
  function dimensions(puzzle) {
    return { width: puzzle.grid[0].length, height: puzzle.grid.length };
  }

  // Максимальное количество подсказок в одной строке/колонке —
  // для расчёта высоты/ширины блока подсказок в UI.
  function maxHintsPerRow(hintsArr) {
    return hintsArr.reduce((acc, h) => Math.max(acc, h.length), 0);
  }

  window.NG = window.NG || {};
  NG.Grid = {
    lineHints, rowHints, colHints,
    blankState, nextLeft, nextRight,
    checkSolution, dimensions, maxHintsPerRow
  };
})();
