// Solver нонограмм. Проверка уникальности и логической решаемости.
//
// Алгоритм:
//   1. Для каждой строки и каждого столбца строим список всех возможных
//      конфигураций (placement) которые удовлетворяют подсказке.
//   2. Constraint propagation: для каждой линии берём пересечение всех
//      candidates (где у всех candidate'ов клетка = 1, ставим 1; где у всех 0 — 0).
//      Когда state клетки определена, она дополнительно фильтрует candidates
//      других линий (поперечных). Повторяем до сходимости.
//   3. Если осталась неопределённость — backtracking: пробуем undef-клетку
//      = 1, потом = 0, считаем количество решений (до max=2).
//      Если найдено ровно 1 решение → unique. ≥2 → ambiguous.
//
// Лимит времени: ~1.5 сек на solve. Для больших паззлов с большим количеством
// candidates может вернуть { timeout: true }.

(function () {
  'use strict';

  // Все возможные размещения групп длины n с подсказкой hint=[a,b,...]
  // Возвращает массив бинарных массивов длины n.
  function lineCandidates(hint, n) {
    if (!hint || hint.length === 0 || (hint.length === 1 && hint[0] === 0)) {
      return [new Array(n).fill(0)];
    }
    const results = [];
    function recurse(hintIdx, pos, line) {
      if (hintIdx === hint.length) {
        const final = line.slice();
        while (final.length < n) final.push(0);
        results.push(final);
        return;
      }
      // remaining = sum of remaining hint lengths + minimum gaps between them
      let remaining = 0;
      for (let i = hintIdx; i < hint.length; i++) remaining += hint[i];
      remaining += (hint.length - hintIdx - 1); // gaps
      const maxStart = n - remaining;
      for (let start = pos; start <= maxStart; start++) {
        const line2 = line.slice();
        while (line2.length < start) line2.push(0);
        for (let k = 0; k < hint[hintIdx]; k++) line2.push(1);
        if (hintIdx < hint.length - 1) line2.push(0);
        recurse(hintIdx + 1, line2.length, line2);
      }
    }
    recurse(0, 0, []);
    return results;
  }

  // Согласие по всем candidate'ам: на каждой позиции — 1 если у всех 1, 0 если у всех 0, иначе null.
  function lineConsensus(candidates, n) {
    if (candidates.length === 0) return null;
    const consensus = new Array(n);
    for (let i = 0; i < n; i++) {
      let all1 = true, all0 = true;
      for (const c of candidates) {
        if (c[i] === 1) all0 = false;
        else all1 = false;
        if (!all1 && !all0) break;
      }
      consensus[i] = all1 ? 1 : (all0 ? 0 : null);
    }
    return consensus;
  }

  // Filter candidates по уже-известным клеткам (значениям из grid).
  function filterCandidates(candidates, grid, isRow, idx) {
    return candidates.filter(cand => {
      for (let i = 0; i < cand.length; i++) {
        const v = isRow ? grid[idx][i] : grid[i][idx];
        if (v !== null && v !== cand[i]) return false;
      }
      return true;
    });
  }

  // Constraint propagation. Возвращает { ok, changed, complete }.
  function propagate(grid, rowCands, colCands, w, h, deadline) {
    let changed = true;
    let totalChanged = false;
    while (changed) {
      if (Date.now() > deadline) return { ok: false, timeout: true };
      changed = false;
      for (let r = 0; r < h; r++) {
        rowCands[r] = filterCandidates(rowCands[r], grid, true, r);
        if (rowCands[r].length === 0) return { ok: false, error: 'row ' + r };
        const cons = lineConsensus(rowCands[r], w);
        for (let c = 0; c < w; c++) {
          if (cons[c] !== null && grid[r][c] === null) {
            grid[r][c] = cons[c];
            changed = true;
            totalChanged = true;
          }
        }
      }
      for (let c = 0; c < w; c++) {
        colCands[c] = filterCandidates(colCands[c], grid, false, c);
        if (colCands[c].length === 0) return { ok: false, error: 'col ' + c };
        const cons = lineConsensus(colCands[c], h);
        for (let r = 0; r < h; r++) {
          if (cons[r] !== null && grid[r][c] === null) {
            grid[r][c] = cons[r];
            changed = true;
            totalChanged = true;
          }
        }
      }
    }
    // complete если нет null
    let complete = true;
    for (let r = 0; r < h && complete; r++)
      for (let c = 0; c < w && complete; c++)
        if (grid[r][c] === null) complete = false;
    return { ok: true, complete, changed: totalChanged };
  }

  function cloneGrid(grid) {
    return grid.map(row => row.slice());
  }
  function cloneCandList(arr) {
    return arr.map(c => c.slice());
  }

  // Поиск первой неопределённой клетки.
  function findUndef(grid, w, h) {
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++)
        if (grid[r][c] === null) return { r, c };
    return null;
  }

  // Рекурсивно ищем до max решений. Возвращает массив grids (до max).
  function searchSolutions(grid, rowCands, colCands, w, h, deadline, max) {
    const result = propagate(grid, rowCands, colCands, w, h, deadline);
    if (result.timeout) return { timeout: true, solutions: [] };
    if (!result.ok) return { solutions: [] };
    if (result.complete) return { solutions: [cloneGrid(grid)] };

    const cell = findUndef(grid, w, h);
    if (!cell) return { solutions: [cloneGrid(grid)] };

    const found = [];
    for (const tryVal of [1, 0]) {
      if (Date.now() > deadline) return { timeout: true, solutions: found };
      const nextGrid = cloneGrid(grid);
      nextGrid[cell.r][cell.c] = tryVal;
      const nextRow = rowCands.map(c => c.slice());
      const nextCol = colCands.map(c => c.slice());
      const sub = searchSolutions(nextGrid, nextRow, nextCol, w, h, deadline, max - found.length);
      if (sub.timeout) return { timeout: true, solutions: found.concat(sub.solutions) };
      for (const sol of sub.solutions) {
        found.push(sol);
        if (found.length >= max) return { solutions: found };
      }
    }
    return { solutions: found };
  }

  // Главный entry-point. Возвращает:
  //   { unique: true,  grid: [[...]] }                — единственное логическое решение
  //   { unique: false, ambiguous: N, sample1, sample2 } — много решений
  //   { unsolvable: true, reason }                    — некорректные подсказки
  //   { timeout: true }                               — не успели за лимит
  function solve(rowHints, colHints, w, h, opts) {
    opts = opts || {};
    const timeoutMs = opts.timeoutMs || 1500;
    const deadline = Date.now() + timeoutMs;

    const rowCands = rowHints.map(hint => lineCandidates(hint, w));
    const colCands = colHints.map(hint => lineCandidates(hint, h));

    if (rowCands.some(c => c.length === 0))
      return { unsolvable: true, reason: 'invalid row hints' };
    if (colCands.some(c => c.length === 0))
      return { unsolvable: true, reason: 'invalid col hints' };

    const grid = Array.from({ length: h }, () => new Array(w).fill(null));

    const result = searchSolutions(grid, rowCands, colCands, w, h, deadline, 2);
    if (result.timeout) return { timeout: true, partialSolutions: result.solutions.length };
    if (result.solutions.length === 0) return { unsolvable: true, reason: 'no solution' };
    if (result.solutions.length === 1)
      return { unique: true, grid: result.solutions[0] };
    return {
      unique: false,
      sample1: result.solutions[0],
      sample2: result.solutions[1]
    };
  }

  // Удобная обёртка над puzzle-объектом.
  function checkPuzzle(puzzle, opts) {
    const dims = NG.Grid.dimensions(puzzle);
    const rh = NG.Grid.rowHints(puzzle.grid);
    const ch = NG.Grid.colHints(puzzle.grid);
    return solve(rh, ch, dims.width, dims.height, opts);
  }

  window.NG = window.NG || {};
  NG.Solver = { solve, checkPuzzle, lineCandidates };
})();
