# printable-nonograms-gen

> Браузерный генератор и решатель японских кроссвордов (нонограмм / picross). Vanilla JS, без сборки. RU/EN, тёмная тема, A4-печать.
>
> Browser-based nonogram (picross) generator and solver. Vanilla JS, no build step. RU/EN UI, dark theme, A4 printing.

🇷🇺 [Русский](#русский)  ·  🇬🇧 [English](#english)

---

<a name="русский"></a>

## 🇷🇺 Русский

🟢 **Демо:** https://andromanpro.github.io/printable-nonograms-gen/

![Главный экран](media/screenshot-grid.png)

### Что это

**Японский кроссворд** (он же *нонограмма / picross / hanjie*) — головоломка с прямоугольной сеткой, где числа на полях указывают длину подряд идущих закрашенных клеток в каждой строке/столбце. Цель — закрасить нужные клетки так, чтобы получилась картинка.

### Возможности

- **18 встроенных паззлов** — от простых 5×5 до 18×14, все проверены solver'ом на однозначную решаемость
- **Решение в браузере** — клик ЛКМ закрасить, ПКМ или Shift+ЛКМ поставить × (точно пусто), drag для серии клеток, touch для мобильных
- **Авто-проверка** — как только все нужные клетки закрашены, появится 🎉
- **«🔍 Анализ»** — solver проверит логическую решаемость и уникальность паззла
- **«📷 Импорт картинки»** — загрузи PNG/JPG/SVG → авто-генерация нонограммы (выбор размера, threshold, инвертирование, live превью)
- **«✎ Редактор»** — рисование сетки мышкой, добавление/удаление клеток, проверка уникальности на лету, экспорт в JSON
- **Пользовательские паззлы** сохраняются в `localStorage` и доступны при следующих визитах
- **Печать на A4** — чистая сетка с подсказками + страница с решением
- **Утолщения каждые 5 клеток** для удобства подсчёта на крупных сетках (Авто/Показать/Скрыть)
- **Локализация** RU/EN — переключатель в правом верхнем углу
- **Тёмная тема** + автоопределение по `prefers-color-scheme`

### Импорт картинки в нонограмму

![Импорт картинки](media/screenshot-import.png)

1. Кнопка **«📷 Импорт картинки»** → выбираешь PNG/JPG/SVG
2. Открывается панель: оригинал + live-превью результата
3. Двигаешь threshold, выбираешь размер, при необходимости инвертируешь
4. **«Создать паззл»** → нонограмма сохраняется и сразу подгружается для решения

### Редактор паззлов

![Редактор](media/screenshot-editor.png)

- **«✎ Редактор»** → drawable grid, нарисуй мышью / тачем
- **«🔍 Проверить уникальность»** запустит solver на лету
- **«✓ Применить»** сохранит паззл, **«⬇ Скачать .json»** экспортирует в файл

Встроенные паззлы открываются read-only — кнопка **«⧉ Клонировать»** создаёт редактируемую копию.

### Как пользоваться

1. Скачай или клонируй репозиторий
2. Открой `index.html` двойным кликом — откроется в браузере (Edge / Chrome / Firefox)
3. Решай встроенные паззлы или импортируй свои
4. **«Печать»** → распечатай чистую сетку для решения карандашом

Никаких серверов, сборок, `npm install`. Только vanilla HTML/JS/CSS.

### Алгоритм solver'а

Constraint propagation + backtracking:
1. Для каждой строки/столбца строятся все возможные конфигурации, удовлетворяющие подсказке
2. Берётся «консенсус» — клетки где у всех кандидатов одинаковое значение
3. Обновлённые клетки фильтруют кандидатов перпендикулярных линий
4. Цикл до сходимости
5. Если есть undef клетки — backtracking с поиском до 2 решений (для проверки уникальности)
6. Timeout 1.5с (защита от взрыва на 50×50)

### Стек

Vanilla HTML/JS/CSS, никаких зависимостей. Работает с `file:///` через двойной клик.

### Структура проекта

```
printable-nonograms-gen/
├─ index.html
├─ css/
│  ├─ ui.css
│  └─ print.css
├─ js/
│  ├─ i18n.js          ← словари RU/EN, applyToDOM
│  ├─ grid.js          ← модель и подсчёт подсказок
│  ├─ solver.js        ← constraint propagation + backtracking
│  ├─ renderer.js      ← рендер сетки и подсказок в DOM
│  ├─ data-loader.js   ← user-puzzles в localStorage
│  ├─ image-importer.js← FileReader → canvas → бинарная матрица
│  ├─ editor.js        ← drawable редактор
│  └─ app.js           ← связка UI и движка
└─ data/
   └─ puzzles.js       ← 18 встроенных паззлов
```

### Лицензия

MIT — см. [LICENSE](LICENSE).

---

<a name="english"></a>

## 🇬🇧 English

🟢 **Live demo:** https://andromanpro.github.io/printable-nonograms-gen/

![Main screen](media/screenshot-grid.png)

### What it is

A **nonogram** (also *Japanese crossword / picross / hanjie*) is a logic puzzle on a rectangular grid where numbers along the edges indicate the lengths of consecutive filled cells in each row/column. Your goal is to fill the right cells so a picture emerges.

### Features

- **18 built-in puzzles** — from simple 5×5 up to 18×14, all verified by the solver to be uniquely solvable
- **Solve in browser** — LMB to fill, RMB or Shift+LMB to mark × (definitely empty), drag for series, touch on mobile
- **Auto-detect win** — once all needed cells are filled, you get 🎉
- **«🔍 Analyze»** — solver checks logical solvability and uniqueness
- **«📷 Import image»** — drop in a PNG/JPG/SVG → auto-generated nonogram (size selector, threshold slider, invert, live preview)
- **«✎ Editor»** — draw a grid with mouse / touch, live uniqueness check, JSON export
- **User puzzles** are saved to `localStorage` and persist across visits
- **A4 printing** — clean grid with hints + solution on a separate page
- **Heavy borders every 5 cells** to help counting on large grids (Auto/Show/Hide)
- **RU/EN localization** — switcher in the top-right corner
- **Dark theme** + auto-detect from `prefers-color-scheme`

### Import an image into a nonogram

![Image import](media/screenshot-import.png)

1. Click **«📷 Import image»** → pick a PNG/JPG/SVG
2. The panel shows original + live preview of the resulting matrix
3. Adjust threshold, pick size, invert if needed
4. **«Create puzzle»** → the nonogram is saved and immediately loaded for solving

### Puzzle editor

![Editor](media/screenshot-editor.png)

- **«✎ Editor»** → drawable grid, paint with mouse or touch
- **«🔍 Check uniqueness»** runs the solver instantly
- **«✓ Apply»** saves the puzzle, **«⬇ Download .json»** exports it

Built-in puzzles open read-only — use **«⧉ Clone»** to fork an editable copy.

### How to use

1. Clone or download the repo
2. Open `index.html` by double-clicking — opens in any modern browser
3. Solve the built-in puzzles or import your own
4. Click **«Print»** to print a clean grid for pencil-and-paper solving

No servers, no build step, no `npm install` — just vanilla HTML/JS/CSS.

### Solver algorithm

Constraint propagation + backtracking:
1. For each row/column, generate every placement that satisfies the hint
2. Compute the «consensus»: cells where all candidates agree
3. Confirmed cells re-filter candidates of perpendicular lines
4. Loop until convergence
5. If undefined cells remain — backtrack, searching up to 2 solutions (for uniqueness check)
6. 1.5 sec timeout (guard against blow-up on 50×50)

### Stack

Vanilla HTML/JS/CSS, no dependencies. Works directly via `file:///` through a double-click.

### Project layout

```
printable-nonograms-gen/
├─ index.html
├─ css/
│  ├─ ui.css
│  └─ print.css
├─ js/
│  ├─ i18n.js          ← RU/EN dictionaries, applyToDOM
│  ├─ grid.js          ← model + hint computation
│  ├─ solver.js        ← constraint propagation + backtracking
│  ├─ renderer.js      ← DOM rendering of grid and hints
│  ├─ data-loader.js   ← user puzzles in localStorage
│  ├─ image-importer.js← FileReader → canvas → binary matrix
│  ├─ editor.js        ← drawable editor
│  └─ app.js           ← UI ↔ engine glue
└─ data/
   └─ puzzles.js       ← 18 built-in puzzles
```

### License

MIT — see [LICENSE](LICENSE).

---

🌐 [androman.pro](https://androman.pro) · ✈ [Telegram](https://t.me/andromanpro1c)
