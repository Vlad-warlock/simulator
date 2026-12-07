export const GRADE8_LEVELS = [
  {
    id: 'ex-4-4-1',
    title: 'Вправа 4.4.1: Властивості поля',
    subtitle: '8 клас · § 4.4 · Entry',
    hasClickFn: false,
    description: 'Створи поле Entry (width=25, bg=\'yellow\', fg=\'blue\', font=\'Arial 14\', bd=3), встав у нього текст і розмісти через pack().',
    starterCode: `from tkinter import *
root = Tk()
root.geometry("400x300")

# Додай поле Entry, встав текст і запакуй його`,
    conveyorBlocks: [
      { id: '441-entry', code: "entry = Entry(width=25, bg='yellow', fg='blue', font='Arial 14', bd=3)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Поле Entry з потрібними кольорами, шириною та шрифтом готове!' },
      { id: '441-trap-quotes', code: 'entry = Entry(width=25, bg=yellow, fg=blue)', kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Увага: кольори yellow та blue без лапок викличуть NameError — виправ у коді!' },
      { id: '441-insert', code: "entry.insert(0, 'Вивчаємо властивості поля')", kind: 'func', insertTarget: 'end', isTrap: false, hint: 'Текст вставлено на позицію 0!' },
      { id: '441-trap-insert', code: "entry.insert('Вивчаємо властивості поля')", kind: 'func', insertTarget: 'end', isTrap: true, hint: 'Ой! У insert() пропущено індекс 0 — допиши 0 перед текстом!' },
      { id: '441-pack', code: 'entry.pack()', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Поле розміщено у вікні!' },
      { id: '441-trap-typo', code: 'entry.assett(pady=8)', kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Це пастка: методу assett не існує, заміни на pack() або видали!' }
    ],
    inventory: [
      { id: 'var-entry', label: 'entry =', category: 'var', count: 1 },
      { id: 'fn-entry', label: "Entry(width=25, bg='yellow', fg='blue')", category: 'widget', count: 1 },
      { id: 'arg-font', label: "font='Arial 14', bd=3", category: 'prop', count: 1 },
      { id: 'entry-dot', label: 'entry.', category: 'var', count: 2 },
      { id: 'm-insert', label: 'insert(0, ...)', category: 'func', count: 1 },
      { id: 'str-study', label: "'Вивчаємо властивості поля'", category: 'str', count: 1 },
      { id: 'm-pack', label: 'pack', category: 'func', count: 1 },
      { id: 'parens', label: '()', category: 'prop', count: 1 },
      { id: 'decoy-yellow', label: 'bg=yellow, fg=blue', category: 'prop', count: 1 },
      { id: 'decoy-del', label: 'delete(0, END)', category: 'func', count: 1 }
    ],
    trapHints: {
      'decoy-yellow': 'Назви кольорів у Python — це рядки, тому їх обов’язково треба брати в лапки: \'yellow\'.',
      'decoy-del': 'Для вправи 4.4.1 видалення не потрібне — тут треба вставити текст через insert(0, ...).'
    },
    craftRecipes: [
      { id: 'r441-1', title: 'Поле Entry', targetHint: 'Збери створення поля entry з кольорами, шрифтом і рамкою', slots: ['var-entry', 'fn-entry', 'arg-font'], resultCode: "entry = Entry(width=25, bg='yellow', fg='blue', font='Arial 14', bd=3)", insertTarget: 'end' },
      { id: 'r441-2', title: 'Вставка тексту', targetHint: 'Встав стартовий текст у поле entry на позицію 0', slots: ['entry-dot', 'm-insert', 'str-study'], resultCode: "entry.insert(0, 'Вивчаємо властивості поля')", insertTarget: 'end' },
      { id: 'r441-3', title: 'Пакування', targetHint: 'Розмісти поле у вікні методом pack()', slots: ['entry-dot', 'm-pack', 'parens'], resultCode: 'entry.pack()', insertTarget: 'end' }
    ]
  },
  {
    id: 'ex-4-4-2',
    title: 'Вправа 4.4.2: Добуток двох чисел',
    subtitle: '8 клас · § 4.4 · get / float / delete / insert',
    hasClickFn: true,
    description: 'У def click(): зчитай x і y через float(entry.get()), знайди z = x * y, очисть entry3 і виведи str(z). Додай Button(command=click).',
    starterCode: `from tkinter import *

def click():
    # Зчитай два числа, перемнож і виведи у entry3
    pass

root = Tk()
root.geometry("400x350")
label1 = Label(text='Перший множник')
label1.pack(pady=10)
entry1 = Entry()
entry1.pack(pady=10)
label2 = Label(text='Другий множник')
label2.pack(pady=10)
entry2 = Entry()
entry2.pack(pady=10)
label3 = Label(text='Добуток')
label3.pack(pady=10)
entry3 = Entry(width=10)
entry3.pack(pady=5)

# Додай кнопку Button з command=click`,
    conveyorBlocks: [
      { id: '442-x', code: 'x = float(entry1.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Перший множник зчитано як число float!' },
      { id: '442-trap-str', code: 'x = entry1.get()', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Пастка: без float() у x збережеться текст, і множення не спрацює — загорни в float(...)!' },
      { id: '442-y', code: 'y = float(entry2.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Другий множник зчитано як float!' },
      { id: '442-z', code: 'z = x * y', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Добуток обчислено!' },
      { id: '442-trap-plus', code: 'z = x + y', kind: 'logic', insertTarget: 'func', isTrap: true, hint: 'Ой! Це сума (+), а за умовою потрібен добуток (*). Виправ оператор у коді!' },
      { id: '442-del', code: 'entry3.delete(0, END)', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Старий результат у entry3 буде повністю очищено!' },
      { id: '442-trap-del', code: 'entry3.delete(0)', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Увага: delete(0) стирає лише перший символ! Допиши END: delete(0, END).' },
      { id: '442-ins', code: 'entry3.insert(0, str(z))', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Результат перетворено в рядок і вставлено у entry3!' },
      { id: '442-btn', code: "button = Button(text='Помножити', command=click)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Кнопку створено та прив’язано до click!' },
      { id: '442-trap-cmd', code: "button = Button(text='Помножити', command=click())", kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: command=click() викличе функцію одразу! Прибери зайві дужки.' },
      { id: '442-pack', code: 'button.pack(pady=10)', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Кнопка з’явилась у вікні!' }
    ],
    inventory: [
      { id: 'x-eq', label: 'x =', category: 'var', count: 1 },
      { id: 'y-eq', label: 'y =', category: 'var', count: 1 },
      { id: 'float-fn', label: 'float()', category: 'func', count: 2 },
      { id: 'e1-get', label: 'entry1.get()', category: 'widget', count: 1 },
      { id: 'e2-get', label: 'entry2.get()', category: 'widget', count: 1 },
      { id: 'z-eq', label: 'z =', category: 'var', count: 1 },
      { id: 'var-x', label: 'x *', category: 'logic', count: 1 },
      { id: 'var-y', label: 'y', category: 'logic', count: 1 },
      { id: 'e3-dot', label: 'entry3.', category: 'widget', count: 2 },
      { id: 'del-0', label: 'delete(0, ...)', category: 'func', count: 1 },
      { id: 'kw-end', label: 'END', category: 'prop', count: 1 },
      { id: 'ins-0', label: 'insert(0, ...)', category: 'func', count: 1 },
      { id: 'str-z', label: 'str(z)', category: 'str', count: 1 },
      { id: 'btn-eq', label: 'button =', category: 'var', count: 1 },
      { id: 'btn-txt', label: "Button(text='Помножити')", category: 'widget', count: 1 },
      { id: 'cmd-click', label: 'command=click', category: 'prop', count: 1 },
      { id: 'decoy-cmd', label: 'command=click()', category: 'prop', count: 1 },
      { id: 'decoy-plus', label: 'x +', category: 'logic', count: 1 }
    ],
    trapHints: {
      'decoy-cmd': 'У параметрі command=click() функція викликається одразу при запуску. Пиши без дужок: command=click.',
      'decoy-plus': 'Тут потрібно знайти добуток чисел (*), а не суму (+).'
    },
    craftRecipes: [
      { id: 'r442-1', title: 'Зчитати x', targetHint: 'Отримай текст із entry1 та перетвори у float', slots: ['x-eq', 'float-fn', 'e1-get'], resultCode: 'x = float(entry1.get())', insertTarget: 'func' },
      { id: 'r442-2', title: 'Зчитати y', targetHint: 'Отримай текст із entry2 та перетвори у float', slots: ['y-eq', 'float-fn', 'e2-get'], resultCode: 'y = float(entry2.get())', insertTarget: 'func' },
      { id: 'r442-3', title: 'Добуток', targetHint: 'Перемнож змінні x і y та запиши в z', slots: ['z-eq', 'var-x', 'var-y'], resultCode: 'z = x * y', insertTarget: 'func' },
      { id: 'r442-4', title: 'Очистити entry3', targetHint: 'Очисть поле entry3 від 0 до END', slots: ['e3-dot', 'del-0', 'kw-end'], resultCode: 'entry3.delete(0, END)', insertTarget: 'func' },
      { id: 'r442-5', title: 'Вивести z', targetHint: 'Встав рядок str(z) на позицію 0 у entry3', slots: ['e3-dot', 'ins-0', 'str-z'], resultCode: 'entry3.insert(0, str(z))', insertTarget: 'func' },
      { id: 'r442-6', title: 'Кнопка', targetHint: 'Створи Button(text=\'Помножити\', command=click)', slots: ['btn-eq', 'btn-txt', 'cmd-click'], resultCode: "button = Button(text='Помножити', command=click)\nbutton.pack(pady=10)", insertTarget: 'end' }
    ]
  },
  {
    id: 'ex-4-4-3',
    title: 'Вправа 4.4.3: Площа круга',
    subtitle: '8 клас · § 4.4 · PI · r ** 2',
    hasClickFn: true,
    description: 'Задай PI = 3.1416, зчитай r з entry1 через float(), обчисли s = PI * r ** 2, очисть entry2 і виведи str(s). Додай кнопку «Площа круга».',
    starterCode: `from tkinter import *

def click():
    # Задай PI = 3.1416, зчитай радіус r та обчисли площу круга
    pass

root = Tk()
root.geometry("400x300")
label1 = Label(text='Радіус круга')
label1.pack(pady=10)
entry1 = Entry()
entry1.pack(pady=10)
label2 = Label(text='Площа круга')
label2.pack(pady=10)
entry2 = Entry()
entry2.pack(pady=10)

# Додай кнопку Button з текстом 'Площа круга' і command=click`,
    conveyorBlocks: [
      { id: '443-pi', code: 'PI = 3.1416', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Константу PI задано!' },
      { id: '443-r', code: 'r = float(entry1.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Радіус r зчитано як float!' },
      { id: '443-trap-r', code: 'r = entry1.get()', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Пастка: без float() текст не можна підносити до степеня! Додай float(...).' },
      { id: '443-s', code: 's = PI * r ** 2', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Формула площі круга PI * r ** 2 на місці!' },
      { id: '443-trap-s', code: 's = PI * r * 2', kind: 'logic', insertTarget: 'func', isTrap: true, hint: 'Ой! Це довжина кола (2πr), а потрібна площа (πr²). Заміни * 2 на ** 2!' },
      { id: '443-del', code: 'entry2.delete(0, END)', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Старий результат у entry2 очиститься!' },
      { id: '443-ins', code: 'entry2.insert(0, str(s))', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Площу виведено в поле entry2!' },
      { id: '443-btn', code: "button = Button(text='Площа круга', command=click)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Кнопку створено та прив’язано!' },
      { id: '443-trap-cmd', code: "button = Button(text='Площа круга', command=click())", kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: зайві дужки в command=click()! Прибери () біля click.' },
      { id: '443-pack', code: 'button.pack(pady=10)', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Кнопку додано у вікно!' }
    ],
    inventory: [
      { id: 'pi-name', label: 'PI', category: 'var', count: 1 },
      { id: 'eq-sign', label: '=', category: 'logic', count: 1 },
      { id: 'pi-val', label: '3.1416', category: 'prop', count: 1 },
      { id: 'r-eq', label: 'r =', category: 'var', count: 1 },
      { id: 'float-fn', label: 'float()', category: 'func', count: 1 },
      { id: 'e1-get', label: 'entry1.get()', category: 'widget', count: 1 },
      { id: 's-eq', label: 's =', category: 'var', count: 1 },
      { id: 'pi-mul', label: 'PI *', category: 'logic', count: 1 },
      { id: 'r-sq', label: 'r ** 2', category: 'logic', count: 1 },
      { id: 'e2-dot', label: 'entry2.', category: 'widget', count: 2 },
      { id: 'del-0', label: 'delete(0, ...)', category: 'func', count: 1 },
      { id: 'kw-end', label: 'END', category: 'prop', count: 1 },
      { id: 'ins-0', label: 'insert(0, ...)', category: 'func', count: 1 },
      { id: 'str-s', label: 'str(s)', category: 'str', count: 1 },
      { id: 'btn-eq', label: 'button =', category: 'var', count: 1 },
      { id: 'btn-txt', label: "Button(text='Площа круга')", category: 'widget', count: 1 },
      { id: 'cmd-click', label: 'command=click', category: 'prop', count: 1 },
      { id: 'decoy-r2', label: 'r * 2', category: 'logic', count: 1 }
    ],
    trapHints: {
      'decoy-r2': 'r * 2 дає довжину кола (2πr). Для площі круга потрібен квадрат радіуса: r ** 2.'
    },
    craftRecipes: [
      { id: 'r443-1', title: 'Константа PI', targetHint: 'Задай константу PI = 3.1416', slots: ['pi-name', 'eq-sign', 'pi-val'], resultCode: 'PI = 3.1416', insertTarget: 'func' },
      { id: 'r443-2', title: 'Зчитати r', targetHint: 'Отримай радіус з entry1 у вигляді float', slots: ['r-eq', 'float-fn', 'e1-get'], resultCode: 'r = float(entry1.get())', insertTarget: 'func' },
      { id: 'r443-3', title: 'Площа круга', targetHint: 'Збери формулу s = PI * r ** 2', slots: ['s-eq', 'pi-mul', 'r-sq'], resultCode: 's = PI * r ** 2', insertTarget: 'func' },
      { id: 'r443-4', title: 'Очистити entry2', targetHint: 'Видали старий текст у entry2 до END', slots: ['e2-dot', 'del-0', 'kw-end'], resultCode: 'entry2.delete(0, END)', insertTarget: 'func' },
      { id: 'r443-5', title: 'Вивести s', targetHint: 'Встав рядок str(s) на позицію 0 у entry2', slots: ['e2-dot', 'ins-0', 'str-s'], resultCode: 'entry2.insert(0, str(s))', insertTarget: 'func' },
      { id: 'r443-6', title: 'Кнопка', targetHint: 'Створи Button(text=\'Площа круга\', command=click)', slots: ['btn-eq', 'btn-txt', 'cmd-click'], resultCode: "button = Button(text='Площа круга', command=click)\nbutton.pack(pady=10)", insertTarget: 'end' }
    ]
  }
];
