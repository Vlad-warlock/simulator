export const GRADE8_LEVELS = [
  {
    id: 'ex-4-4-1',
    title: 'Вправа 4.4.1: Властивості поля',
    subtitle: '8 клас · § 4.4 · Entry',
    description: 'Створи поле Entry з жовтим фоном, синім текстом, шрифтом Arial 14, рамкою 3, встав у нього текст і розмісти у вікні.',
    starterCode: `from tkinter import *
root = Tk()
root.geometry("400x300")

# Додай поле Entry, встав текст і запакуй його`,
    solutionCode: `from tkinter import *
root = Tk()
root.geometry("400x300")

entry = Entry(width=25, bg='yellow', fg='blue', font='Arial 14', bd=3)
entry.insert(0, 'Вивчаємо властивості поля')
entry.pack()`,
    conveyorBlocks: [
      { id: '441-entry', code: "entry = Entry(width=25, bg='yellow', fg='blue', font='Arial 14', bd=3)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Створює поле Entry з потрібними кольорами, шириною та шрифтом.' },
      { id: '441-trap-quotes', code: 'entry = Entry(width=25, bg=yellow, fg=blue)', kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: назви кольорів у Python треба брати в лапки!' },
      { id: '441-insert', code: "entry.insert(0, 'Вивчаємо властивості поля')", kind: 'func', insertTarget: 'end', isTrap: false, hint: 'Вставляє стартовий текст у поле з позиції 0.' },
      { id: '441-trap-insert', code: "entry.insert('Вивчаємо властивості поля')", kind: 'func', insertTarget: 'end', isTrap: true, hint: 'Пастка: у метод insert() спочатку передають індекс 0!' },
      { id: '441-pack', code: 'entry.pack()', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Розміщує поле у вікні.' },
      { id: '441-trap-typo', code: 'entry.assett(pady=8)', kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: такого методу в Tkinter немає, відправляй у шредер!' }
    ],
    inventory: [
      { id: 'var-entry', label: 'entry =', category: 'var', count: 1 },
      { id: 'fn-entry-props', label: "Entry(width=25, bg='yellow', fg='blue',", category: 'widget', count: 1 },
      { id: 'arg-font-bd', label: "font='Arial 14', bd=3)", category: 'prop', count: 1 },
      { id: 'obj-entry', label: 'entry.', category: 'var', count: 2 },
      { id: 'm-insert', label: 'insert(0,', category: 'func', count: 1 },
      { id: 'str-study', label: "'Вивчаємо властивості поля')", category: 'str', count: 1 },
      { id: 'm-pack', label: 'pack', category: 'func', count: 1 },
      { id: 'parens', label: '()', category: 'prop', count: 1 },
      { id: 'decoy-yellow', label: 'bg=yellow)', category: 'trap', count: 1 },
      { id: 'decoy-del', label: 'delete(0, END)', category: 'trap', count: 1 }
    ],
    craftRecipes: [
      { id: 'r441-1', title: 'Створити поле Entry', targetHint: 'Збери рядок створення Entry з width, bg, fg, font і bd', slots: ['var-entry', 'fn-entry-props', 'arg-font-bd'], resultCode: "entry = Entry(width=25, bg='yellow', fg='blue', font='Arial 14', bd=3)", insertTarget: 'end' },
      { id: 'r441-2', title: 'Вставити текст у поле', targetHint: 'Збери виклик entry.insert(0, ...)', slots: ['obj-entry', 'm-insert', 'str-study'], resultCode: "entry.insert(0, 'Вивчаємо властивості поля')", insertTarget: 'end' },
      { id: 'r441-3', title: 'Розмістити поле у вікні', targetHint: 'Збери виклик entry.pack()', slots: ['obj-entry', 'm-pack', 'parens'], resultCode: 'entry.pack()', insertTarget: 'end' }
    ]
  },
  {
    id: 'ex-4-4-2',
    title: 'Вправа 4.4.2: Добуток двох чисел',
    subtitle: '8 клас · § 4.4 · get / float / delete / insert',
    description: 'Зчитай два числа з entry1 та entry2, перемнож їх у функції click(), очисть entry3 через delete(0, END), виведи результат і додай кнопку «Помножити».',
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
    solutionCode: `from tkinter import *

def click():
    x = float(entry1.get())
    y = float(entry2.get())
    z = x * y
    entry3.delete(0, END)
    entry3.insert(0, str(z))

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

button = Button(text='Помножити', command=click)
button.pack(pady=10)`,
    conveyorBlocks: [
      { id: '442-x', code: 'x = float(entry1.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Зчитує перше число з entry1 та перетворює на float.' },
      { id: '442-trap-str', code: 'x = entry1.get()', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Пастка: без float() значення лишається текстом!' },
      { id: '442-y', code: 'y = float(entry2.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Зчитує друге число з entry2.' },
      { id: '442-z', code: 'z = x * y', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Обчислює добуток двох чисел.' },
      { id: '442-trap-plus', code: 'z = x + y', kind: 'logic', insertTarget: 'func', isTrap: true, hint: 'Пастка: нам потрібен добуток (*), а не сума (+).' },
      { id: '442-del', code: 'entry3.delete(0, END)', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Повністю очищає поле результату перед записом.' },
      { id: '442-trap-del', code: 'entry3.delete(0)', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Пастка: delete(0) видаляє лише перший символ замість усього поля!' },
      { id: '442-ins', code: 'entry3.insert(0, str(z))', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Перетворює число z у рядок і вставляє в entry3.' },
      { id: '442-btn', code: "button = Button(text='Помножити', command=click)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Створює кнопку й прив’язує обробник click без дужок.' },
      { id: '442-trap-cmd', code: "button = Button(text='Помножити', command=click())", kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: command=click() викличе функцію одразу, без кліку!' },
      { id: '442-pack', code: 'button.pack(pady=10)', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Додає кнопку у вікно з відступом.' }
    ],
    inventory: [
      { id: 'x-eq', label: 'x =', category: 'var', count: 1 },
      { id: 'y-eq', label: 'y =', category: 'var', count: 1 },
      { id: 'float-fn', label: 'float(', category: 'func', count: 2 },
      { id: 'e1-get', label: 'entry1.get())', category: 'widget', count: 1 },
      { id: 'e2-get', label: 'entry2.get())', category: 'widget', count: 1 },
      { id: 'z-eq', label: 'z =', category: 'var', count: 1 },
      { id: 'var-x', label: 'x *', category: 'logic', count: 1 },
      { id: 'var-y', label: 'y', category: 'logic', count: 1 },
      { id: 'e3-dot', label: 'entry3.', category: 'widget', count: 2 },
      { id: 'del-0', label: 'delete(0,', category: 'func', count: 1 },
      { id: 'kw-end', label: 'END)', category: 'prop', count: 1 },
      { id: 'ins-0', label: 'insert(0,', category: 'func', count: 1 },
      { id: 'str-z', label: 'str(z))', category: 'str', count: 1 },
      { id: 'btn-eq', label: 'button =', category: 'var', count: 1 },
      { id: 'btn-txt', label: "Button(text='Помножити',", category: 'widget', count: 1 },
      { id: 'cmd-click', label: 'command=click)', category: 'prop', count: 1 },
      { id: 'decoy-cmd', label: 'command=click())', category: 'trap', count: 1 },
      { id: 'decoy-plus', label: 'x +', category: 'trap', count: 1 }
    ],
    craftRecipes: [
      { id: 'r442-1', title: 'Зчитати перший множник', targetHint: 'Отримай текст із entry1 та перетвори у float', slots: ['x-eq', 'float-fn', 'e1-get'], resultCode: 'x = float(entry1.get())', insertTarget: 'func' },
      { id: 'r442-2', title: 'Зчитати другий множник', targetHint: 'Отримай текст із entry2 та перетвори у float', slots: ['y-eq', 'float-fn', 'e2-get'], resultCode: 'y = float(entry2.get())', insertTarget: 'func' },
      { id: 'r442-3', title: 'Обчислити добуток', targetHint: 'Перемнож x та y у змінну z', slots: ['z-eq', 'var-x', 'var-y'], resultCode: 'z = x * y', insertTarget: 'func' },
      { id: 'r442-4', title: 'Очистити поле результату', targetHint: 'Очисть entry3 від 0 до END', slots: ['e3-dot', 'del-0', 'kw-end'], resultCode: 'entry3.delete(0, END)', insertTarget: 'func' },
      { id: 'r442-5', title: 'Вивести результат', targetHint: 'Встав рядок str(z) на початок entry3', slots: ['e3-dot', 'ins-0', 'str-z'], resultCode: 'entry3.insert(0, str(z))', insertTarget: 'func' },
      { id: 'r442-6', title: 'Створити кнопку дії', targetHint: 'Прив’яжи функцію click до Button', slots: ['btn-eq', 'btn-txt', 'cmd-click'], resultCode: "button = Button(text='Помножити', command=click)\nbutton.pack(pady=10)", insertTarget: 'end' }
    ]
  },
  {
    id: 'ex-4-4-3',
    title: 'Вправа 4.4.3: Площа круга',
    subtitle: '8 клас · § 4.4 · PI · r ** 2',
    description: 'Задай константу PI = 3.1416, зчитай радіус r з entry1, обчисли площу s = PI * r ** 2 і виведи її в entry2 після очищення.',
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
    solutionCode: `from tkinter import *

def click():
    PI = 3.1416
    r = float(entry1.get())
    s = PI * r ** 2
    entry2.delete(0, END)
    entry2.insert(0, str(s))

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

button = Button(text='Площа круга', command=click)
button.pack(pady=10)`,
    conveyorBlocks: [
      { id: '443-pi', code: 'PI = 3.1416', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Задає наближене значення константи π.' },
      { id: '443-r', code: 'r = float(entry1.get())', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Зчитує радіус з entry1 як дробове число.' },
      { id: '443-trap-r', code: 'r = entry1.get()', kind: 'func', insertTarget: 'func', isTrap: true, hint: 'Пастка: без float() підносити текст до степеня не можна!' },
      { id: '443-s', code: 's = PI * r ** 2', kind: 'logic', insertTarget: 'func', isTrap: false, hint: 'Формула площі круга: π·r².' },
      { id: '443-trap-s', code: 's = PI * r * 2', kind: 'logic', insertTarget: 'func', isTrap: true, hint: 'Пастка: це формула довжини кола, а не площі (потрібен квадрат ** 2).' },
      { id: '443-del', code: 'entry2.delete(0, END)', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Очищає старий результат у entry2.' },
      { id: '443-ins', code: 'entry2.insert(0, str(s))', kind: 'func', insertTarget: 'func', isTrap: false, hint: 'Виводить площу круга у поле entry2.' },
      { id: '443-btn', code: "button = Button(text='Площа круга', command=click)", kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Створює кнопку запуску обчислень.' },
      { id: '443-trap-cmd', code: "button = Button(text='Площа круга', command=click())", kind: 'widget', insertTarget: 'end', isTrap: true, hint: 'Пастка: зайві дужки біля click() у command!' },
      { id: '443-pack', code: 'button.pack(pady=10)', kind: 'widget', insertTarget: 'end', isTrap: false, hint: 'Розміщує кнопку у вікні.' }
    ],
    inventory: [
      { id: 'pi-name', label: 'PI', category: 'var', count: 1 },
      { id: 'eq-sign', label: '=', category: 'logic', count: 1 },
      { id: 'pi-val', label: '3.1416', category: 'prop', count: 1 },
      { id: 'r-eq', label: 'r =', category: 'var', count: 1 },
      { id: 'float-fn', label: 'float(', category: 'func', count: 1 },
      { id: 'e1-get', label: 'entry1.get())', category: 'widget', count: 1 },
      { id: 's-eq', label: 's =', category: 'var', count: 1 },
      { id: 'pi-mul', label: 'PI *', category: 'logic', count: 1 },
      { id: 'r-sq', label: 'r ** 2', category: 'logic', count: 1 },
      { id: 'e2-dot', label: 'entry2.', category: 'widget', count: 2 },
      { id: 'del-0', label: 'delete(0,', category: 'func', count: 1 },
      { id: 'kw-end', label: 'END)', category: 'prop', count: 1 },
      { id: 'ins-0', label: 'insert(0,', category: 'func', count: 1 },
      { id: 'str-s', label: 'str(s))', category: 'str', count: 1 },
      { id: 'btn-eq', label: 'button =', category: 'var', count: 1 },
      { id: 'btn-txt', label: "Button(text='Площа круга',", category: 'widget', count: 1 },
      { id: 'cmd-click', label: 'command=click)', category: 'prop', count: 1 },
      { id: 'decoy-r2', label: 'r * 2', category: 'trap', count: 1 }
    ],
    craftRecipes: [
      { id: 'r443-1', title: 'Задати константу PI', targetHint: 'Присвой змінній PI число 3.1416', slots: ['pi-name', 'eq-sign', 'pi-val'], resultCode: 'PI = 3.1416', insertTarget: 'func' },
      { id: 'r443-2', title: 'Зчитати радіус круга', targetHint: 'Отримай число float з entry1', slots: ['r-eq', 'float-fn', 'e1-get'], resultCode: 'r = float(entry1.get())', insertTarget: 'func' },
      { id: 'r443-3', title: 'Обчислити площу круга', targetHint: 'Збери формулу PI * r ** 2', slots: ['s-eq', 'pi-mul', 'r-sq'], resultCode: 's = PI * r ** 2', insertTarget: 'func' },
      { id: 'r443-4', title: 'Очистити поле результату', targetHint: 'Видали старий текст у entry2', slots: ['e2-dot', 'del-0', 'kw-end'], resultCode: 'entry2.delete(0, END)', insertTarget: 'func' },
      { id: 'r443-5', title: 'Вивести площу', targetHint: 'Встав str(s) на початок entry2', slots: ['e2-dot', 'ins-0', 'str-s'], resultCode: 'entry2.insert(0, str(s))', insertTarget: 'func' },
      { id: 'r443-6', title: 'Додати кнопку обчислення', targetHint: 'Створи Button з command=click', slots: ['btn-eq', 'btn-txt', 'cmd-click'], resultCode: "button = Button(text='Площа круга', command=click)\nbutton.pack(pady=10)", insertTarget: 'end' }
    ]
  }
];
