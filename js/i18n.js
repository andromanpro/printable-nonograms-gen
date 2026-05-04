// Локализация UI. Поддерживает русский и английский.
// Использование:
//   - В HTML: <element data-i18n="key">текст по умолчанию</element>
//             data-i18n-title, data-i18n-placeholder для соответствующих атрибутов.
//   - В JS:   NG.I18n.t('key', {var: value}) — возвращает строку по ключу.
//             NG.I18n.setLang('en') — переключение языка.
//             NG.I18n.getLang() — текущий код языка.
//
// Сохраняется в localStorage[ng_lang_v1].

(function () {
  'use strict';

  const DICT = {
    ru: {
      // Header
      'app.title': 'Японский кроссворд',
      'app.sub.html': 'Кликайте по клеткам, чтобы получилась картинка. <strong>ЛКМ</strong> — закрасить, <strong>ПКМ</strong> или <strong>Shift+ЛКМ</strong> — поставить × (точно пусто).',
      'lbl.puzzle': 'Паззл:',
      'lbl.lang': 'Язык:',
      'lbl.theme': 'Тема:',
      'lbl.bold5': '5-блоки:',
      'theme.light': '☀ Светлая',
      'theme.dark': '🌙 Тёмная',

      // Buttons (main toolbar)
      'btn.check': 'Проверить',
      'btn.clear': 'Очистить',
      'btn.show_solution': 'Показать решение',
      'btn.print': 'Печать',
      'btn.analyze': '🔍 Анализ',
      'btn.import_image': '📷 Импорт картинки',
      'btn.editor': '✎ Редактор',
      'btn.delete': '🗑 Удалить',

      // Bold mode
      'bold.auto': 'Авто (≥10)',
      'bold.on': 'Показать',
      'bold.off': 'Скрыть',

      // Bold tooltips
      'bold.title': 'Утолщения каждые 5 клеток для удобства подсчёта',
      'bold.title_select': 'Авто — показывать только на сетках от 10×10',

      // Tooltips
      'btn.analyze.title': 'Проверить логическую решаемость и уникальность паззла',
      'btn.import.title': 'Импортировать картинку (PNG/JPG/SVG) и автоматически создать из неё нонограмму',
      'btn.editor.title': 'Открыть редактор паззлов',
      'btn.delete.title': 'Удалить выбранный пользовательский паззл',

      // Import panel
      'import.title': 'Импорт картинки в нонограмму',
      'import.original': 'Оригинал',
      'import.preview': 'Превью нонограммы',
      'import.alt_orig': 'Оригинал картинки',
      'import.name': 'Имя паззла',
      'import.name_placeholder': 'Название',
      'import.grid_size': 'Размер сетки',
      'import.size_landscape': '20×15 (альбом)',
      'import.size_portrait': '15×20 (книжный)',
      'import.threshold': 'Порог темноты:',
      'import.invert': 'Инвертировать (светлое → закрашено)',
      'import.create': 'Создать паззл',
      'import.cancel': 'Отмена',
      'import.analyze': '🔍 Анализ',
      'import.analyze.title': 'Проверить логическую уникальность до создания',

      // Editor
      'editor.back': '← К паззлу',
      'editor.source': 'Открыть существующий паззл для редактирования',
      'editor.new': '+ Новый',
      'editor.clone': '⧉ Клонировать',
      'editor.clone.title': 'Создать редактируемую копию текущего',
      'editor.readonly': 'встроенный — read-only',
      'editor.name': 'Имя паззла',
      'editor.name_placeholder': 'Котик',
      'editor.width': 'Ширина',
      'editor.height': 'Высота',
      'editor.resize': 'Изменить размер',
      'editor.resize.title': 'Применить новый размер (текущая сетка обнулится)',
      'editor.canvas_hint': 'ЛКМ — закрашивать / стирать (drag для серии). ПКМ — режим стирания.',
      'editor.check_uniqueness': '🔍 Проверить уникальность',
      'editor.clear_grid': 'Очистить сетку',
      'editor.invert': '⇅ Инвертировать',
      'editor.invert.title': 'Инвертировать все клетки',
      'editor.apply': '✓ Применить',
      'editor.download': '⬇ Скачать .json',
      'editor.delete_puzzle': '🗑 Удалить паззл',
      'editor.delete_puzzle.title': 'Удалить весь паззл',

      // Status / messages
      'status.loading': 'Загрузка…',
      'status.click_help': 'Кликайте по клеткам: ЛКМ — закрасить, ПКМ или Shift+ЛКМ — поставить ×.',
      'status.solved': '🎉 Решено! Картинка собрана правильно.',
      'status.solved_check': '🎉 Всё верно. Картинка собрана.',
      'status.partial_check': 'Закрашено {correct} из {total} нужных. Проблем: {errors}.',
      'status.cleared': 'Сетка очищена.',
      'status.solution_shown': 'Показано решение. Нажмите «Очистить» чтобы убрать подсказку.',
      'status.analyzing': '⏳ Анализ логической решаемости…',
      'status.analyzing_short': '⏳ Анализ…',
      'status.unique': '✓ Паззл решается логически и единственным способом. Идеальная нонограмма.',
      'status.ambiguous': '⚠ У паззла несколько решений — он неоднозначный. Решая, придётся угадывать на каком-то шаге.',
      'status.unsolvable': '✗ Подсказки противоречивы ({reason}). Это баг в данных паззла.',
      'status.timeout': '⏱ Слишком сложно для анализа за 1.5 с — но это не значит, что паззл неразрешим.',
      'status.created': 'Создан паззл «{name}». Решайте!',
      'status.empty_corpus': 'Корпус пуст. Импортируйте картинку.',
      'status.confirm_clear': 'Стереть всё, что нарисовано?',

      // Import statuses
      'import.status.unique': '✓ Решается логически и единственным способом',
      'import.status.ambiguous': '⚠ Несколько решений — паззл неоднозначный (требует угадывания). Можно создать, но логически он не идеальный.',
      'import.status.unsolvable': '✗ Подсказки противоречивы: {reason}',
      'import.status.timeout': '⏱ Слишком сложно для анализа за 1.5 с (паззл может быть и решаемым)',
      'import.error.file_only': '✗ нужен .js-файл',
      'import.error.read': 'Ошибка загрузки: {msg}',
      'import.error.read_file': '✗ ошибка чтения файла',
      'import.error.no_image': 'Сначала выберите картинку.',
      'import.error.empty_grid': 'Все клетки пустые. Поднимите threshold или включите «инвертировать».',
      'import.error.full_grid': 'Все клетки закрашены. Опустите threshold.',
      'import.error.save': 'Не удалось сохранить: {msg}',
      'import.default_name': 'Картинка',
      'import.stats': '{w}×{h}, закрашено {filled} из {total} ({pct}%)',

      // Editor statuses
      'editor.status.empty': 'Нечего проверять — пустая сетка.',
      'editor.status.no_data': 'Нечего сохранять — все клетки пустые.',
      'editor.status.full': 'Нельзя сохранить полностью закрашенный паззл.',
      'editor.status.no_user': 'Встроенный паззл нельзя изменить. Клонируйте сначала.',
      'editor.status.saved': '✓ Сохранено: «{name}»',
      'editor.status.save_err': 'Ошибка сохранения: {msg}',
      'editor.status.cloned': 'Клонировано. Нажмите «✓ Применить» чтобы сохранить.',
      'editor.status.deleted': 'Удалено.',
      'editor.status.size_invalid': 'Размер должен быть от 3 до 50.',
      'editor.status.size_changed': 'Размер изменён.',
      'editor.status.confirm_resize': 'Изменение размера обнулит текущую сетку. Продолжить?',
      'editor.status.confirm_clear': 'Стереть всю сетку?',
      'editor.status.confirm_delete': 'Удалить паззл «{name}»?',
      'editor.stats': '{w}×{h} = {total} клеток · закрашено {filled} ({pct}%)',
      'editor.uniqueness.unique': '✓ Решается логически и единственным образом',
      'editor.uniqueness.ambiguous': '⚠ Несколько решений — паззл неоднозначный',
      'editor.uniqueness.timeout': '⏱ Слишком сложно за 1.5 с',
      'editor.uniqueness.error': '✗ {reason}',
      'editor.downloaded': 'Скачан {filename}',

      // Editor optgroups
      'group.user': 'Свои',
      'group.builtin': 'Встроенные'
    },

    en: {
      'app.title': 'Nonogram (Picross)',
      'app.sub.html': 'Click cells to reveal the picture. <strong>LMB</strong> to fill, <strong>RMB</strong> or <strong>Shift+LMB</strong> to mark × (definitely empty).',
      'lbl.puzzle': 'Puzzle:',
      'lbl.lang': 'Language:',
      'lbl.theme': 'Theme:',
      'lbl.bold5': '5-blocks:',
      'theme.light': '☀ Light',
      'theme.dark': '🌙 Dark',

      'btn.check': 'Check',
      'btn.clear': 'Clear',
      'btn.show_solution': 'Show solution',
      'btn.print': 'Print',
      'btn.analyze': '🔍 Analyze',
      'btn.import_image': '📷 Import image',
      'btn.editor': '✎ Editor',
      'btn.delete': '🗑 Delete',

      'bold.auto': 'Auto (≥10)',
      'bold.on': 'Show',
      'bold.off': 'Hide',

      'bold.title': 'Heavier border every 5 cells, helps counting',
      'bold.title_select': 'Auto — show only on grids 10×10 and larger',

      'btn.analyze.title': 'Check logical solvability and uniqueness',
      'btn.import.title': 'Import image (PNG/JPG/SVG) and auto-build a nonogram',
      'btn.editor.title': 'Open puzzle editor',
      'btn.delete.title': 'Delete the selected user puzzle',

      'import.title': 'Import image to nonogram',
      'import.original': 'Original',
      'import.preview': 'Nonogram preview',
      'import.alt_orig': 'Original image',
      'import.name': 'Puzzle name',
      'import.name_placeholder': 'Name',
      'import.grid_size': 'Grid size',
      'import.size_landscape': '20×15 (landscape)',
      'import.size_portrait': '15×20 (portrait)',
      'import.threshold': 'Darkness threshold:',
      'import.invert': 'Invert (light → filled)',
      'import.create': 'Create puzzle',
      'import.cancel': 'Cancel',
      'import.analyze': '🔍 Analyze',
      'import.analyze.title': 'Check logical uniqueness before creating',

      'editor.back': '← Back to puzzle',
      'editor.source': 'Open an existing puzzle for editing',
      'editor.new': '+ New',
      'editor.clone': '⧉ Clone',
      'editor.clone.title': 'Make an editable copy of the current puzzle',
      'editor.readonly': 'built-in — read-only',
      'editor.name': 'Puzzle name',
      'editor.name_placeholder': 'Cat',
      'editor.width': 'Width',
      'editor.height': 'Height',
      'editor.resize': 'Resize',
      'editor.resize.title': 'Apply new size (current grid will be cleared)',
      'editor.canvas_hint': 'LMB — paint / erase (drag for series). RMB — eraser mode.',
      'editor.check_uniqueness': '🔍 Check uniqueness',
      'editor.clear_grid': 'Clear grid',
      'editor.invert': '⇅ Invert',
      'editor.invert.title': 'Invert every cell',
      'editor.apply': '✓ Apply',
      'editor.download': '⬇ Download .json',
      'editor.delete_puzzle': '🗑 Delete puzzle',
      'editor.delete_puzzle.title': 'Delete the entire puzzle',

      'status.loading': 'Loading…',
      'status.click_help': 'Click cells: LMB to fill, RMB or Shift+LMB to mark ×.',
      'status.solved': '🎉 Solved! Picture revealed.',
      'status.solved_check': '🎉 All correct. Picture revealed.',
      'status.partial_check': '{correct} of {total} needed cells filled. Issues: {errors}.',
      'status.cleared': 'Grid cleared.',
      'status.solution_shown': 'Solution shown. Click "Clear" to remove the hint.',
      'status.analyzing': '⏳ Analyzing logical solvability…',
      'status.analyzing_short': '⏳ Analyzing…',
      'status.unique': '✓ Solvable logically and uniquely. Perfect nonogram.',
      'status.ambiguous': '⚠ Multiple solutions — puzzle is ambiguous. You will have to guess at some step.',
      'status.unsolvable': '✗ Hints contradict each other ({reason}). Bug in puzzle data.',
      'status.timeout': '⏱ Too complex to analyze in 1.5 sec — does not mean it\'s unsolvable though.',
      'status.created': 'Puzzle "{name}" created. Solve!',
      'status.empty_corpus': 'No puzzles. Import an image.',
      'status.confirm_clear': 'Erase everything you have drawn?',

      'import.status.unique': '✓ Logically solvable and unique',
      'import.status.ambiguous': '⚠ Multiple solutions — the puzzle is ambiguous (requires guessing). You can still create it.',
      'import.status.unsolvable': '✗ Hints contradict: {reason}',
      'import.status.timeout': '⏱ Too complex for 1.5 sec analysis (puzzle might still be solvable)',
      'import.error.file_only': '✗ .js file required',
      'import.error.read': 'Load error: {msg}',
      'import.error.read_file': '✗ file read error',
      'import.error.no_image': 'Pick an image first.',
      'import.error.empty_grid': 'All cells empty. Increase threshold or enable "Invert".',
      'import.error.full_grid': 'All cells filled. Decrease threshold.',
      'import.error.save': 'Could not save: {msg}',
      'import.default_name': 'Image',
      'import.stats': '{w}×{h}, filled {filled} of {total} ({pct}%)',

      'editor.status.empty': 'Nothing to check — empty grid.',
      'editor.status.no_data': 'Nothing to save — all cells are empty.',
      'editor.status.full': 'Cannot save fully-filled puzzle.',
      'editor.status.no_user': 'Cannot edit a built-in puzzle. Clone it first.',
      'editor.status.saved': '✓ Saved: "{name}"',
      'editor.status.save_err': 'Save error: {msg}',
      'editor.status.cloned': 'Cloned. Click "✓ Apply" to save.',
      'editor.status.deleted': 'Deleted.',
      'editor.status.size_invalid': 'Size must be 3 to 50.',
      'editor.status.size_changed': 'Size changed.',
      'editor.status.confirm_resize': 'Resize will clear the current grid. Continue?',
      'editor.status.confirm_clear': 'Clear the entire grid?',
      'editor.status.confirm_delete': 'Delete puzzle "{name}"?',
      'editor.stats': '{w}×{h} = {total} cells · filled {filled} ({pct}%)',
      'editor.uniqueness.unique': '✓ Logically solvable and unique',
      'editor.uniqueness.ambiguous': '⚠ Multiple solutions — puzzle is ambiguous',
      'editor.uniqueness.timeout': '⏱ Too complex for 1.5 sec',
      'editor.uniqueness.error': '✗ {reason}',
      'editor.downloaded': 'Downloaded {filename}',

      'group.user': 'My puzzles',
      'group.builtin': 'Built-in'
    }
  };

  const LANG_KEY = 'ng_lang_v1';
  let currentLang = 'ru';

  function detectLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'ru') return saved;
    } catch (e) {}
    const browser = (navigator.language || 'ru').toLowerCase();
    return browser.startsWith('en') ? 'en' : 'ru';
  }

  function interpolate(str, vars) {
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, (_, k) => vars[k] !== undefined ? vars[k] : '{' + k + '}');
  }

  function t(key, vars) {
    const dict = DICT[currentLang] || DICT.ru;
    const fallback = DICT.ru;
    const raw = dict[key] !== undefined ? dict[key] : (fallback[key] !== undefined ? fallback[key] : key);
    return interpolate(raw, vars);
  }

  function applyToDOM(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    root.querySelectorAll('[data-i18n-html]').forEach(el => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    root.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.title = t(el.dataset.i18nTitle);
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.documentElement.lang = currentLang;
    if (root === document) document.title = t('app.title');
  }

  function setLang(lang) {
    if (lang !== 'en' && lang !== 'ru') return;
    currentLang = lang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    applyToDOM();
    if (typeof window.onLangChanged === 'function') window.onLangChanged(lang);
  }

  function init() {
    currentLang = detectLang();
    applyToDOM();
  }

  // Получить локализованное имя паззла. Поддерживает форматы:
  //   - строка ("Котик") — возвращается как есть (legacy / user-puzzles)
  //   - объект { ru: 'Котик', en: 'Cat' } — выбирается текущий язык
  function puzzleName(puzzle) {
    if (!puzzle) return '';
    const n = puzzle.name;
    if (n && typeof n === 'object') {
      return n[currentLang] || n.ru || n.en || puzzle.id;
    }
    return n || puzzle.id;
  }

  window.NG = window.NG || {};
  NG.I18n = { t, setLang, applyToDOM, getLang: () => currentLang, init, puzzleName };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
