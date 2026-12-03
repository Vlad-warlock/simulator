export const QUIZ_QUESTIONS_PY = [
  {
    id: 'py1',
    topic: 'Основи програмування',
    q: 'Яка програма перекладає та одразу виконує код Python рядок за рядком?',
    options: ['Інтерпретатор', 'Компілятор', 'Архіватор', 'Текстовий процесор'],
    answer: 0,
    explain: 'Python — інтерпретована мова: інтерпретатор читає й виконує інструкції по черзі.'
  },
  {
    id: 'py2',
    topic: 'Tkinter · Вікно',
    q: 'Який рядок коду правильно підключає всі основні об’єкти бібліотеки Tkinter?',
    options: ['from tkinter import *', 'include tkinter.h', 'import window from tk', 'using tkinter;'],
    answer: 0,
    explain: 'Команда `from tkinter import *` імпортує класи Tk, Button, Label та інші в простір імен.'
  },
  {
    id: 'py3',
    topic: 'Tkinter · Вікно',
    q: 'Яка команда створює головне вікно програми та зберігає його у змінній `root`?',
    options: ['root = Window()', 'root = Tk()', 'Tk = root()', 'new Tk(root)'],
    answer: 1,
    explain: 'Конструктор `Tk()` створює головне вікно графічного застосунку.'
  },
  {
    id: 'py4',
    topic: 'Tkinter · Властивості',
    q: 'Як встановити текст «Практична робота» у рядку заголовка вікна `root`?',
    options: ["root.header('Практична робота')", "root.name('Практична робота')", "root.title('Практична робота')", "root['text'] = 'Практична робота'"],
    answer: 2,
    explain: 'Метод `title()` задає текст у верхній рамці заголовка вікна.'
  },
  {
    id: 'py5',
    topic: 'Tkinter · Властивості',
    q: 'Що означає запис `root.geometry(\'200x100+150+100\')`?',
    options: [
      'Ширина 150, висота 100, відступи 200 і 100',
      'Ширина 200, висота 100, відступ зліва 150, відступ зверху 100',
      'Координати центру вікна (200, 100)',
      'Множення 200 на 100 плюс 250'
    ],
    answer: 1,
    explain: 'Формат `ШxВ+X+Y`: спочатку ширина і висота через латинську `x`, потім відступ зліва (`+X`) та зверху (`+Y`).'
  },
  {
    id: 'py6',
    topic: 'Пошук помилок',
    q: 'У рядку `root[\'bg\'] = gray` виникла помилка `NameError`. Чому?',
    options: [
      'Колір gray потрібно писати у лапках: \'gray\'',
      'У Python немає сірого кольору',
      'Замість = треба писати ==',
      'Слово bg треба писати великими літерами'
    ],
    answer: 0,
    explain: 'Назви кольорів у Tkinter — це текстові рядки (`\'gray\'`, `\'blue\'`, `\'red\'`), без лапок Python шукає змінну.'
  },
  {
    id: 'py7',
    topic: 'Tkinter · Події',
    q: 'Яку назву події треба передати в `root.bind(...)` для натискання будь-якої клавіші?',
    options: ["'<Press>'", "'<KeyPress>'", "'<Keyboard>'", "'<Button-1>'"],
    answer: 1,
    explain: 'Подія натискання клавіші на клавіатурі у Tkinter має назву `\'<KeyPress>\'` (або `\'<Key>\'`).'
  },
  {
    id: 'py8',
    topic: 'Tkinter · Події',
    q: 'Яке позначення події відповідає кліку лівою кнопкою миші (Click) у Tkinter?',
    options: ["'<Click>'", "'<MouseLeft>'", "'<Button-1>'", "'<LeftClick>'"],
    answer: 2,
    explain: 'У Tkinter ліва кнопка миші — `\'<Button-1>\'`, середня — `\'<Button-2>\'`, права — `\'<Button-3>\'`.'
  },
  {
    id: 'py9',
    topic: 'Tkinter · Повідомлення',
    q: 'Як підключити модуль діалогових вікон повідомлень у Tkinter?',
    options: ['from tkinter import messagebox', 'from msg import box', 'import alert', 'use messagebox'],
    answer: 0,
    explain: 'Підмодуль `messagebox` підключається окремо: `from tkinter import messagebox`.'
  },
  {
    id: 'py10',
    topic: 'Tkinter · Повідомлення',
    q: 'Який метод відкриває інформаційне вікно з кнопкою OK?',
    options: ['messagebox.showinfo(заголовок, текст)', 'messagebox.open(текст)', 'root.alert(текст)', 'print(текст)'],
    answer: 0,
    explain: 'Функція `messagebox.showinfo(\'Заголовок\', \'Текст\')` показує інформаційне вікно.'
  },
  {
    id: 'py11',
    topic: 'Пошук помилок',
    q: 'Чого не вистачає у заголовку функції `def key_press(event)`?',
    options: ['Крапки з комою ;', 'Двокрапки : в кінці рядка', 'Ключового слова function', 'Фігурних дужок { }'],
    answer: 1,
    explain: 'У Python після `def назва(параметри)` обов’язково ставиться двокрапка `:`.'
  },
  {
    id: 'py12',
    topic: 'Синтаксис Python',
    q: 'Як у Python позначають тіло функції (команди всередині `def`)?',
    options: ['Фігурними дужками { ... }', 'Словами begin ... end', 'Відступами (зазвичай 4 пробіли)', 'Круглими дужками ( ... )'],
    answer: 2,
    explain: 'Блоки коду в Python виділяються однаковим відступом (стандарт — 4 пробіли).'
  },
  {
    id: 'py13',
    topic: 'Tkinter · Геометрія',
    q: 'Було `200x100+150+100`. Після `KeyPress` верхній відступ збільшився на 300, а ширина зменшилась на 200. Яка нова геометрія?',
    options: ["'0x100+150+400'", "'200x300+150+100'", "'0x400+150+100'", "'400x100+150+400'"],
    answer: 0,
    explain: 'Ширина: `200 - 200 = 0`, висота: `100`, зліва: `150`, зверху: `100 + 300 = 400` -> `0x100+150+400`.'
  },
  {
    id: 'py14',
    topic: 'Tkinter · Геометрія',
    q: 'Початково: `200x100+150+100`. Після `Click`: ширина +300, відступ зліва -50, відступ зверху 200. Яка геометрія?',
    options: ["'300x100+50+200'", "'500x100+100+200'", "'500x100+200+200'", "'200x300+100+200'"],
    answer: 1,
    explain: 'Ширина `200 + 300 = 500`, зліва `150 - 50 = 100`, зверху `200` -> `500x100+100+200`.'
  },
  {
    id: 'py15',
    topic: 'Tkinter · Запуск',
    q: 'Який метод запускає головний цикл очікування подій у вікні `root`?',
    options: ['root.start()', 'root.run()', 'root.mainloop()', 'root.wait()'],
    answer: 2,
    explain: 'Без `root.mainloop()` вікно миттєво закриється і не реагуватиме на події.'
  },
  {
    id: 'py16',
    topic: 'Пошук помилок',
    q: 'Що не так у рядку `root.geometry(\'200*100+150+100\')`?',
    options: [
      'Замість зірочки `*` має бути латинська літера `x`',
      'Потрібно ставити мінус перед 150',
      'Цифри треба писати без лапок',
      'Слово geometry пишеться з великої літери'
    ],
    answer: 0,
    explain: 'У рядку `geometry` ширину та висоту розділяє мала латинська літера `x`, а не `*` або кирилична `х`.'
  }
];

export const BUG_FEATURE_DECK_PY = [
  { lang: 'py', code: "from tkinter import *\nroot = Tk()", isFeature: true, explain: 'Коректне підключення Tkinter та створення головного вікна.' },
  { lang: 'py', code: "from tkinter import\nroot = Tk()", isFeature: false, explain: 'Після import пропущено зірочку `*` — Python видасть SyntaxError!' },
  { lang: 'py', code: "root.title('Практична робота')", isFeature: true, explain: 'Правильне встановлення тексту в рядку заголовка вікна.' },
  { lang: 'py', code: "root['bg'] = gray", isFeature: false, explain: 'Колір gray без лапок викликає NameError! Потрібно \'gray\'.' },
  { lang: 'py', code: "root['bg'] = 'blue'", isFeature: true, explain: 'Коректна зміна кольору фону вікна на синій.' },
  { lang: 'py', code: "root.geometry('200x100+150+100')", isFeature: true, explain: 'Правильний формат розміру та положення вікна ШxВ+X+Y.' },
  { lang: 'py', code: "root.geometry('200*100+150+100')", isFeature: false, explain: 'Замість латинської літери `x` стоїть зірочка `*`!' },
  { lang: 'py', code: "def key_press(event):\n    root['bg'] = 'blue'", isFeature: true, explain: 'Коректна функція-обробник із двокрапкою та відступом у 4 пробіли.' },
  { lang: 'py', code: "def key_press(event)\n    root['bg'] = 'blue'", isFeature: false, explain: 'Пропущено двокрапку `:` у кінці рядка з `def`!' },
  { lang: 'py', code: "root.bind('<KeyPress>', key_press)", isFeature: true, explain: 'Правильна прив’язка події натискання клавіші до обробника.' },
  { lang: 'py', code: "root.bind('<Click>', click_win)", isFeature: false, explain: 'У Tkinter немає події `<Click>`, ліва кнопка миші — `<Button-1>`!' },
  { lang: 'py', code: "root.bind('<Button-1>', click_win)", isFeature: true, explain: 'Правильна прив’язка кліку лівою кнопкою миші до вікна.' },
  { lang: 'py', code: "from tkinter import messagebox", isFeature: true, explain: 'Коректний імпорт модуля вікон повідомлень.' },
  { lang: 'py', code: "import mesagebox", isFeature: false, explain: 'Описка в назві: має бути `messagebox` (два "s" в англійському message).' },
  { lang: 'py', code: "messagebox.showinfo('Привіт', 'Ми вивчаємо програмування!')", isFeature: true, explain: 'Правильний виклик інформаційного вікна повідомлень.' },
  { lang: 'py', code: "def click_win(event):\nroot['bg'] = 'red'", isFeature: false, explain: 'Тіло функції без відступу викличе IndentationError!' },
  { lang: 'py', code: "root.mainloop()", isFeature: true, explain: 'Запуск головного циклу обробки подій вікна.' },
  { lang: 'py', code: "root.geometry('0x100+150+400')", isFeature: true, explain: 'Коректна геометрія після зменшення ширини на 200 і зсуву вниз на 300.' }
];

export const SYNTAX_PUZZLES_PY = [
  { lang: 'py', prompt: 'Імпортувати всі класи бібліотеки Tkinter', tokens: ['from', 'tkinter', 'import', '*'] },
  { lang: 'py', prompt: 'Підключити модуль вікон повідомлень', tokens: ['from', 'tkinter', 'import', 'messagebox'] },
  { lang: 'py', prompt: 'Створити головне вікно у змінній root', tokens: ['root', '=', 'Tk', '()'] },
  { lang: 'py', prompt: 'Задати заголовок вікна «Практична робота»', tokens: ['root.', 'title(', "'Практична робота'", ')'] },
  { lang: 'py', prompt: 'Встановити сірий колір фону вікна', tokens: ['root', "['bg']", '=', "'gray'"] },
  { lang: 'py', prompt: 'Задати розмір 200×100 і відступи +150+100', tokens: ['root.', 'geometry(', "'200x100+150+100'", ')'] },
  { lang: 'py', prompt: 'Оголосити функцію-обробник key_press', tokens: ['def', 'key_press', '(event)', ':'] },
  { lang: 'py', prompt: 'Прив’язати подію клавіатури до вікна', tokens: ['root.bind(', "'<KeyPress>',", 'key_press', ')'] },
  { lang: 'py', prompt: 'Прив’язати клік лівою кнопкою миші до click_win', tokens: ['root.bind(', "'<Button-1>',", 'click_win', ')'] },
  { lang: 'py', prompt: 'Показати вікно повідомлення з текстом', tokens: ['messagebox.', 'showinfo(', "'Увага',", "'Ми вивчаємо програмування!')"] },
  { lang: 'py', prompt: 'Змінити фон на червоний у обробнику', tokens: ['    root', "['bg']", '=', "'red'"] },
  { lang: 'py', prompt: 'Запустити головний цикл вікна', tokens: ['root', '.', 'mainloop', '()'] }
];

export const CODE_RAIN_POOL_PY = {
  valid: ['Tk()', 'geometry()', '<Button-1>', '<KeyPress>', "bg='gray'", 'mainloop()'],
  gold: ['showinfo()', '12 балів Py'],
  bug: ['SyntaxError', 'NameError', '<Click>', '200*100']
};

export const TUTORIAL_STEPS_G7 = [
  {
    target: '.preview-panel',
    mobileView: 'preview',
    emotion: 'happy',
    badge: 'Крок 1 · Вікно Tkinter',
    title: 'Живий робочий стіл і завдання',
    body: 'Праворуч видно віртуальний екран 800×600 з твоїм вікном Tkinter. Вкладка «📋 Завдання ПР №4» показує всі вимоги практичної.'
  },
  {
    target: '.slot-panel',
    mobileView: 'slot',
    emotion: 'cool',
    badge: 'Крок 2 · Автомат і Кейс',
    title: 'Отримуй блоки Python і викидай пастки',
    body: 'Тягни важіль (3 🪙) або відкривай «Кейс 1 з 3» (1 🪙). Корисний код вставляй у редактор, а пастки пали кнопкою ✕.'
  },
  {
    target: '.editor-panel',
    mobileView: 'code',
    emotion: 'sus',
    badge: 'Крок 3 · Пошук багів',
    title: 'Виправляй синтаксичні помилки!',
    body: 'У картках трапляються типові помилки: забута двокрапка ":", колір без лапок або зірочка замість "x". Виправляй їх прямо в редакторі!'
  },
  {
    target: '#tkKeyBtn',
    mobileView: 'preview',
    emotion: 'happy',
    badge: 'Крок 4 · Події',
    title: 'Перевіряй KeyPress та Click',
    body: 'Тисни «⌨️ KeyPress» і «🖱️ Click» (або клікай по самому вікну), щоб побачити, як змінюються колір, розмір і спливає messagebox!'
  },
  {
    target: '#farmBtn',
    mobileView: null,
    emotion: 'cool',
    badge: 'Крок 5 · Аркада і Питання',
    title: 'Фарм монет на Python',
    body: 'Закінчилися монети? Залітай у «🕹️ Фарм монет» або «🧠 Питання» по Tkinter та Python!'
  },
  {
    target: '#submitBtn',
    mobileView: null,
    emotion: 'happy',
    badge: 'Крок 6 · Здача роботи',
    title: 'Експорт у практична_4.py',
    body: 'Коли набереш 12 / 12, натискай «Здати роботу» — отримаєш готовий файл практична_4.py для Python IDLE та звіт у Classroom!'
  }
];
