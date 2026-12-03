# Код-Автомат: Збери Форму

Навчальна вебгра для практичної роботи з інформатики в 10 класі: HTML-форми, валідація через HTML5/CSS3, JavaScript (DOM, `localStorage`) та запит `fetch()` до API НБУ.

## Структура проєкту

```text
├── index.html                 # Головна сторінка, панель керування та модальні вікна
├── css/
│   ├── tokens.css             # Кольори, шрифти, радіуси, темна палітра
│   ├── layout.css             # Триколонкова сітка та мобільний режим
│   ├── components.css         # Автомат, лоток карток, редактор коду
│   ├── preview.css            # Живе прев'ю, Байт і стікери
│   ├── modals.css             # Перевірка, сертифікат, туторіал і меми
│   ├── arcade.css             # Міні-ігри для фарму монет (Бий крота і Код-Дощ)
│   └── profiles.css           # Вхід учнів з PIN, знімки коду та бекапи
├── js/
│   ├── app.js                 # Запуск, збереження стану в localStorage, оновлення прев'ю
│   ├── levels.js              # Завдання та набори карток (LEVELS)
│   ├── slot-machine.js        # Барабани, важіль і картки в лотку
│   ├── arcade-modal.js        # Вкладки аркади, частинки монет і клавіші
│   ├── mole-game.js           # Міні-гра 3x3 «Бий крота»
│   ├── code-rain-game.js      # Міні-гра «Код-Дощ» на Canvas
│   ├── profiles.js            # Ізольовані профілі учнів з PIN та .json-бекапами
│   ├── code-guard.js          # Автознімки коду та захист від втрати даних
│   ├── editor-panel.js        # Редактор коду, безпечне скидання й «Відновити»
│   ├── bot.js                 # Політ і реакції Байта
│   ├── bot-antics.js          # Витівки Байта та перетягувані стікери
│   ├── bot-memes.js           # Фрази Байта
│   ├── meme-overlay.js        # Повноекранні меми
│   ├── tutorial.js            # Покроковий гайд для учнів
│   ├── evaluator.js           # Перевірка HTML/CSS/JS за 12-бальною шкалою
│   ├── certificate.js         # Завантаження готового .html та копіювання звіту
│   ├── sound.js               # Звуки через Web Audio API
│   └── utils.js               # Екранування HTML (escapeHtml)
├── assets/                    # Спрайти та меми
└── blender/
    ├── build_assets.py        # Скрипт генерації 3D-іконок у Blender
    └── kod_avtomat_assets.blend
```

## Як додати новий рівень у `js/levels.js`

1. Відкрийте `js/levels.js` і додайте новий об'єкт у масив `LEVELS` за зразком першого рівня (`id`, `title`, `subtitle`, `sampleTitle`, `starterCode`, `batches`).
2. За потреби оновіть умови перевірки в `js/evaluator.js`.

## Як перерендерити 3D-асети в Blender

Моделі згенеровані скриптом `blender/build_assets.py`:

```powershell
& "$env:LOCALAPPDATA\Microsoft\WindowsApps\blender-launcher.exe" --background --python "d:\avtomat_forma\blender\build_assets.py"
```

## Публікація на GitHub Pages

1. Завантажте файли проєкту в репозиторій GitHub.
2. Відкрийте **Settings -> Pages**.
3. Оберіть **Deploy from a branch**, гілку `main` і папку `/ (root)`.
4. Сайт працює без збірки одразу за адресою `https://<user>.github.io/<repo>/`.

Примітка: через ES Modules (`<script type="module">`) локально проєкт потрібно відкривати через локальний сервер (наприклад, `python -m http.server 8080` або `start.bat`), а не через `file://`.
