// Загрузка корпуса нонограмм.
// - Базовый корпус: NG.PUZZLES (определён в data/puzzles.js).
// - Пользовательские паззлы: localStorage[ng_user_puzzles_v1].
//   При init добавляются к NG.PUZZLES в начало списка с флагом isUser=true.

(function () {
  'use strict';

  const USER_KEY = 'ng_user_puzzles_v1';

  function getUserPuzzles() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }

  function saveUserPuzzles(arr) {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(arr));
      return true;
    } catch (e) { return false; }
  }

  // Добавить новый user-паззл. Если id уже есть — заменяет.
  // Возвращает {ok, puzzle, error}.
  function addUserPuzzle(puzzle) {
    if (!puzzle || !puzzle.id || !Array.isArray(puzzle.grid) || !Array.isArray(puzzle.grid[0])) {
      return { ok: false, error: 'Некорректный формат паззла.' };
    }
    const stored = getUserPuzzles().filter(p => p.id !== puzzle.id);
    stored.push(Object.assign({}, puzzle, { isUser: true }));
    if (!saveUserPuzzles(stored)) {
      return { ok: false, error: 'Превышена квота localStorage.' };
    }
    // Регистрируем в runtime-списке
    const existingIdx = NG.PUZZLES.findIndex(p => p.id === puzzle.id);
    const enriched = Object.assign({}, puzzle, { isUser: true });
    if (existingIdx >= 0) {
      NG.PUZZLES[existingIdx] = enriched;
    } else {
      NG.PUZZLES.unshift(enriched);
    }
    return { ok: true, puzzle: enriched };
  }

  function removeUserPuzzle(id) {
    const stored = getUserPuzzles();
    const filtered = stored.filter(p => p.id !== id);
    if (filtered.length === stored.length) return false;
    saveUserPuzzles(filtered);
    const idx = NG.PUZZLES.findIndex(p => p.id === id);
    if (idx >= 0) NG.PUZZLES.splice(idx, 1);
    return true;
  }

  // Загрузка user-паззлов на старте — добавляет в начало NG.PUZZLES.
  function loadUserPuzzles() {
    const stored = getUserPuzzles();
    // Удаляем уже загруженные user puzzles из NG.PUZZLES (на случай повторного init)
    for (let i = NG.PUZZLES.length - 1; i >= 0; i--) {
      if (NG.PUZZLES[i].isUser) NG.PUZZLES.splice(i, 1);
    }
    // Вставляем в начало в обратном порядке, чтобы сохранить order
    for (let i = stored.length - 1; i >= 0; i--) {
      const p = stored[i];
      p.isUser = true;
      NG.PUZZLES.unshift(p);
    }
  }

  window.NG = window.NG || {};
  NG.DataLoader = { getUserPuzzles, addUserPuzzle, removeUserPuzzle, loadUserPuzzles };

  // Авто-загрузка пользовательских паззлов при старте скрипта.
  loadUserPuzzles();
})();
