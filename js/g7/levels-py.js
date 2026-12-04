export const LEVELS_G7 = [
  {
    id: 'pr4-tkinter',
    title: 'ПР №4: Властивості вікна та події Tkinter',
    subtitle: '7 клас · Практична робота № 4',
    sampleTitle: 'Вікно Tkinter (Практична робота)',
    starterCode: {
      py: `# Практична робота № 4: Властивості вікна та події Tkinter
# 1. Крути автомат або відкривай кейс і вставляй картки
# 2. Знаходь та виправляй синтаксичні помилки в коді

`
    },
    batches: [
      [
        {
          id: 'g7-b1-import-ok',
          lang: 'py',
          tag: 'Імпорт tkinter',
          isBuggy: false,
          helpsCriteria: [0],
          code: `from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()`,
          joke: 'Модулі вікон і messagebox підключено, можна йти далі.'
        },
        {
          id: 'g7-b1-import-bug',
          lang: 'py',
          tag: 'Імпорт tkinter',
          isBuggy: true,
          helpsCriteria: [0],
          code: `from tkinter import\nimport mesagebox\n\nroot = Tk()`,
          joke: 'Модулі підключено, але перевір, чи все дописано без описок.'
        },
        {
          id: 'g7-b1-junk',
          lang: 'py',
          tag: 'Секретний чит',
          isJunk: true,
          code: `while True:\n    print("ВІРУС 99%: безкоштовні 12 балів")`,
          joke: 'Нескінченний цикл повісить програму, цей блок зайвий.'
        }
      ],
      [
        {
          id: 'g7-b2-props-bug',
          lang: 'py',
          tag: 'Властивості вікна',
          isBuggy: true,
          helpsCriteria: [1],
          code: `root.title('Практична робота')\nroot['bg'] = gray\nroot.geometry('200*100+150+100')`,
          joke: 'Властивості вставлено. Запусти код і подивись, чи не свариться Python на цей запис.'
        },
        {
          id: 'g7-b2-props-ok',
          lang: 'py',
          tag: 'Властивості вікна',
          isBuggy: false,
          helpsCriteria: [1],
          code: `root.title('Практична робота')\nroot['bg'] = 'gray'\nroot.geometry('200x100+150+100')`,
          joke: 'Сіре вікно 200×100 з відступами +150+100 готове.'
        },
        {
          id: 'g7-b2-junk',
          lang: 'py',
          tag: 'Закрити все',
          isJunk: true,
          code: `root.destroy() # Закрити вікно одразу`,
          joke: 'Якщо закрити вікно до запуску, на екрані нічого не з’явиться.'
        }
      ],
      [
        {
          id: 'g7-b3-key-ok',
          lang: 'py',
          tag: 'Подія KeyPress',
          isBuggy: false,
          helpsCriteria: [2, 3],
          code: `def key_press(event):\n    root['bg'] = 'blue'\n    root.geometry('0x100+150+400')\n\nroot.bind('<KeyPress>', key_press)`,
          joke: 'На натискання клавіші вікно стане синім, ширина 0 (200-200), відступ згори 400 (100+300).'
        },
        {
          id: 'g7-b3-key-bug',
          lang: 'py',
          tag: 'Подія KeyPress',
          isBuggy: true,
          helpsCriteria: [2, 3],
          code: `def key_press(event)\n    root['bg'] = 'green'\n    root.geometry('0x100+150+300')\n\nroot.bind('<KeyPres>', key_press)`,
          joke: 'Обробник додано, але звір його з умовою задачі та синтаксисом.'
        },
        {
          id: 'g7-b3-junk',
          lang: 'py',
          tag: 'Зайвий текст',
          isJunk: true,
          code: `print("Скачай 12 балів без смс!")`,
          joke: 'Реклама в консолі тут не потрібна, викинь цей блок у смітник.'
        }
      ],
      [
        {
          id: 'g7-b4-click-bug',
          lang: 'py',
          tag: 'Подія Click + MsgBox',
          isBuggy: true,
          helpsCriteria: [4, 5],
          code: `def click_win(event):\n    root['bg'] = 'red'\n    root.geometry('500x100+100+300')\n    messagebox.showinfo('Повідомлення', 'Ми вивчаємо Python')`,
          joke: 'Подію Click додано, але перевір числа в geometry та текст повідомлення.'
        },
        {
          id: 'g7-b4-click-ok',
          lang: 'py',
          tag: 'Подія Click + MsgBox',
          isBuggy: false,
          helpsCriteria: [4, 5],
          code: `def click_win(event):\n    root['bg'] = 'red'\n    root.geometry('500x100+100+200')\n    messagebox.showinfo('Повідомлення', 'Ми вивчаємо програмування!')`,
          joke: 'Червоне вікно 500×100+100+200 та повідомлення «Ми вивчаємо програмування!» готові.'
        },
        {
          id: 'g7-b4-bind-bug',
          lang: 'py',
          tag: 'Прив’язка Click',
          isBuggy: true,
          helpsCriteria: [4],
          code: `root.bind('<Click>', click_win)`,
          joke: 'Перевір, чи справді ліва кнопка миші в Tkinter так позначається.'
        }
      ],
      [
        {
          id: 'g7-b5-bind-ok',
          lang: 'py',
          tag: 'Прив’язка Click',
          isBuggy: false,
          helpsCriteria: [4],
          code: `root.bind('<Button-1>', click_win)`,
          joke: 'Подія <Button-1> ловить клік лівою кнопкою миші по вікну.'
        },
        {
          id: 'g7-b5-mainloop',
          lang: 'py',
          tag: 'Запуск вікна',
          isBuggy: false,
          helpsCriteria: [0],
          code: `root.mainloop()`,
          joke: 'Команда root.mainloop() тримає вікно відкритим і чекає на події. Став її в самому кінці.'
        },
        {
          id: 'g7-b5-junk',
          lang: 'py',
          tag: 'Небезпечний виклик',
          isJunk: true,
          code: `eval("print('ВІРУС 99%')")`,
          joke: 'Зайвий виклик eval(), викинь його з коду.'
        }
      ]
    ]
  }
];

export function getLevelG7ById(id) {
  return LEVELS_G7.find((lvl) => lvl.id === id) || LEVELS_G7[0];
}
