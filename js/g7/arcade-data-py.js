export const QUIZ_QUESTIONS_PY = [
  {
    id: 'py1',
    topic: 'Основи програмування',
    q: 'Яка програма перекладає та одразу виконує код Python рядок за рядком?',
    options: ['Інтерпретатор', 'Компілятор', 'Архіватор', 'Текстовий процесор'],
    answer: 0,
    explain: 'Інтерпретатор читає і виконує інструкції Python по черзі.'
  },
  {
    id: 'py2',
    topic: 'Tkinter · Вікно',
    q: 'Який рядок коду правильно підключає всі основні об’єкти бібліотеки Tkinter?',
    options: ['from tkinter import *', 'include tkinter.h', 'import window from tk', 'using tkinter;'],
    answer: 0,
    explain: 'Команда `from tkinter import *` підключає Tk, Button, Label та інші класи Tkinter.'
  },
  {
    id: 'py3',
    topic: 'Tkinter · Вікно',
    q: 'Яка команда створює головне вікно програми та зберігає його у змінній `root`?',
    options: ['root = Window()', 'root = Tk()', 'Tk = root()', 'new Tk(root)'],
    answer: 1,
    explain: 'Клас `Tk()` створює головне вікно програми.'
  },
  {
    id: 'py4',
    topic: 'Tkinter · Властивості',
    q: 'Як встановити текст «Практична робота» у рядку заголовка вікна `root`?',
    options: ["root.header('Практична робота')", "root.name('Практична робота')", "root.title('Практична робота')", "root['text'] = 'Практична робота'"],
    answer: 2,
    explain: 'Метод `title()` змінює текст у верхній рамці вікна.'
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
    explain: 'У записі `ШxВ+X+Y` спочатку йдуть ширина і висота через латинську `x`, далі відступ зліва (`+X`) та зверху (`+Y`).'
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
    explain: 'Назви кольорів передають як рядки в лапках (`\'gray\'`, `\'blue\'`, `\'red\'`). Без лапок Python шукає змінну.'
  },
  {
    id: 'py7',
    topic: 'Tkinter · Події',
    q: 'Яку назву події треба передати в `root.bind(...)` для натискання будь-якої клавіші?',
    options: ["'<Press>'", "'<KeyPress>'", "'<Keyboard>'", "'<Button-1>'"],
    answer: 1,
    explain: 'Натискання клавіші на клавіатурі позначається як `\'<KeyPress>\'` (або `\'<Key>\'`).'
  },
  {
    id: 'py8',
    topic: 'Tkinter · Події',
    q: 'Яке позначення події відповідає кліку лівою кнопкою миші (Click) у Tkinter?',
    options: ["'<Click>'", "'<MouseLeft>'", "'<Button-1>'", "'<LeftClick>'"],
    answer: 2,
    explain: 'У Tkinter ліва кнопка миші має назву `\'<Button-1>\'`, середня `\'<Button-2>\'`, права `\'<Button-3>\'`.'
  },
  {
    id: 'py9',
    topic: 'Tkinter · Повідомлення',
    q: 'Як підключити модуль діалогових вікон повідомлень у Tkinter?',
    options: ['from tkinter import messagebox', 'from msg import box', 'import alert', 'use messagebox'],
    answer: 0,
    explain: 'Підмодуль `messagebox` підключається окремим рядком: `from tkinter import messagebox`.'
  },
  {
    id: 'py10',
    topic: 'Tkinter · Повідомлення',
    q: 'Який метод відкриває інформаційне вікно з кнопкою OK?',
    options: ['messagebox.showinfo(заголовок, текст)', 'messagebox.open(текст)', 'root.alert(текст)', 'print(текст)'],
    answer: 0,
    explain: 'Функція `messagebox.showinfo(\'Заголовок\', \'Текст\')` відкриває інформаційне вікно.'
  },
  {
    id: 'py11',
    topic: 'Пошук помилок',
    q: 'Чого не вистачає у заголовку функції `def key_press(event)`?',
    options: ['Крапки з комою ;', 'Двокрапки : в кінці рядка', 'Ключового слова function', 'Фігурних дужок { }'],
    answer: 1,
    explain: 'Після `def назва(параметри)` у Python завжди ставлять двокрапку `:`.'
  },
  {
    id: 'py12',
    topic: 'Синтаксис Python',
    q: 'Як у Python позначають тіло функції (команди всередині `def`)?',
    options: ['Фігурними дужками { ... }', 'Словами begin ... end', 'Відступами (зазвичай 4 пробіли)', 'Круглими дужками ( ... )'],
    answer: 2,
    explain: 'Блоки коду в Python виділяють однаковим відступом, зазвичай 4 пробіли.'
  },
  {
    id: 'py13',
    topic: 'Tkinter · Геометрія',
    q: 'Було `200x100+150+100`. Після `KeyPress` верхній відступ збільшився на 300, а ширина зменшилась на 200. Яка нова геометрія?',
    options: ["'0x100+150+400'", "'200x300+150+100'", "'0x400+150+100'", "'400x100+150+400'"],
    answer: 0,
    explain: 'Ширина `200 - 200 = 0`, висота `100`, зліва `150`, зверху `100 + 300 = 400`, тобто `0x100+150+400`.'
  },
  {
    id: 'py14',
    topic: 'Tkinter · Геометрія',
    q: 'Початково: `200x100+150+100`. Після `Click`: ширина +300, відступ зліва -50, відступ зверху 200. Яка геометрія?',
    options: ["'300x100+50+200'", "'500x100+100+200'", "'500x100+200+200'", "'200x300+100+200'"],
    answer: 1,
    explain: 'Ширина `200 + 300 = 500`, зліва `150 - 50 = 100`, зверху `200`, тобто `500x100+100+200`.'
  },
  {
    id: 'py15',
    topic: 'Tkinter · Запуск',
    q: 'Який метод запускає головний цикл очікування подій у вікні `root`?',
    options: ['root.start()', 'root.run()', 'root.mainloop()', 'root.wait()'],
    answer: 2,
    explain: 'Без `root.mainloop()` вікно одразу закриється і не буде чекати на події.'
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
    explain: 'Ширину і висоту у `geometry` розділяє мала латинська літера `x`, а не `*` і не кирилична `х`.'
  }
];

export const BUG_FEATURE_DECK_PY = [
  { lang: 'py', code: "from tkinter import *\nroot = Tk()", isFeature: true, explain: 'Підключення Tkinter і створення головного вікна.' },
  { lang: 'py', code: "from tkinter import\nroot = Tk()", isFeature: false, explain: 'Після import пропущено `*`, буде SyntaxError.' },
  { lang: 'py', code: "root.title('Практична робота')", isFeature: true, explain: 'Задає текст у заголовку вікна.' },
  { lang: 'py', code: "root['bg'] = gray", isFeature: false, explain: 'Колір gray без лапок викликає NameError, треба \'gray\'.' },
  { lang: 'py', code: "root['bg'] = 'blue'", isFeature: true, explain: 'Зміна кольору фону вікна на синій.' },
  { lang: 'py', code: "root.geometry('200x100+150+100')", isFeature: true, explain: 'Формат розміру та положення вікна ШxВ+X+Y.' },
  { lang: 'py', code: "root.geometry('200*100+150+100')", isFeature: false, explain: 'Замість латинської літери `x` стоїть зірочка `*`.' },
  { lang: 'py', code: "def key_press(event):\n    root['bg'] = 'blue'", isFeature: true, explain: 'Функція-обробник із двокрапкою та відступом 4 пробіли.' },
  { lang: 'py', code: "def key_press(event)\n    root['bg'] = 'blue'", isFeature: false, explain: 'Пропущено двокрапку `:` у кінці рядка з `def`.' },
  { lang: 'py', code: "root.bind('<KeyPress>', key_press)", isFeature: true, explain: 'Прив’язка події натискання клавіші до обробника.' },
  { lang: 'py', code: "root.bind('<Click>', click_win)", isFeature: false, explain: 'У Tkinter немає події `<Click>`, ліва кнопка миші називається `<Button-1>`.' },
  { lang: 'py', code: "root.bind('<Button-1>', click_win)", isFeature: true, explain: 'Прив’язка кліку лівою кнопкою миші до вікна.' },
  { lang: 'py', code: "from tkinter import messagebox", isFeature: true, explain: 'Імпорт модуля вікон повідомлень.' },
  { lang: 'py', code: "import mesagebox", isFeature: false, explain: 'Помилка в назві: потрібно `messagebox` з двома s.' },
  { lang: 'py', code: "messagebox.showinfo('Привіт', 'Ми вивчаємо програмування!')", isFeature: true, explain: 'Виклик інформаційного вікна повідомлень.' },
  { lang: 'py', code: "def click_win(event):\nroot['bg'] = 'red'", isFeature: false, explain: 'Тіло функції без відступу дасть IndentationError.' },
  { lang: 'py', code: "root.mainloop()", isFeature: true, explain: 'Запуск циклу обробки подій вікна.' },
  { lang: 'py', code: "root.geometry('0x100+150+400')", isFeature: true, explain: 'Геометрія після зменшення ширини на 200 і зсуву вниз на 300.' }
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
