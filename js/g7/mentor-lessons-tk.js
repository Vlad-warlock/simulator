import { runTkinterProgram, normalizeTkColor } from './tkinter-runtime.js';

export const MENTOR_LESSONS_TK = [
  {
    id: 'm6',
    num: 6,
    mode: 'tk',
    shortTitle: 'Віконні проєкти Tkinter',
    title: 'Створення віконних проєктів у бібліотеці Tkinter',
    botIntro: 'Переходимо до графіки! У Tkinter кілька рядків Python створюють справжнє вікно програми.',
    cards: [
      {
        heading: 'Підключення та створення вікна',
        text: 'Спочатку підключаємо бібліотеку from tkinter import *, створюємо вікно root = Tk(), а в самому кінці ставимо root.mainloop().',
        snippet: `from tkinter import *\nroot = Tk()\nroot.mainloop()`
      },
      {
        heading: 'Властивості: заголовок і фон',
        text: "root.title('Назва') змінює текст у верхній рамці, а root['bg'] = 'gray' (або 'blue', 'red') задає колір фону."
      },
      {
        heading: 'Формула geometry',
        text: "root.geometry('ШxВ+X+Y'): ширина × висота через латинську літеру x, потім відступ зліва (+X) та зверху (+Y).",
        snippet: `root.geometry('250x120+100+80')`
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Моє перше вікно')\nroot['bg'] = 'lightblue'\nroot.geometry('300x150+100+80')\nroot.mainloop()`,
    demoNote: 'Запусти приклад, щоб побачити блакитне вікно на віртуальному екрані 800×600!',
    quiz: {
      q: "Що означає запис root.geometry('200x100+150+100')?",
      options: [
        'Ширина 200, висота 100, відступ зліва 150, зверху 100',
        'Ширина 150, висота 100, відступ зліва 200',
        'Координати мишки (200, 100)',
        'Розмір шрифту 200 пікселів'
      ],
      answer: 0,
      explain: 'Формат `ШxВ+X+Y` завжди задає ширину, висоту, відступ зліва та відступ зверху.'
    },
    task: {
      prompt: "Зроби вікно із заголовком 'Урок 6', сірим фоном ('gray') і геометрією '250x120+100+80'.",
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('...')\nroot['bg'] = 'white'\nroot.geometry('200x100+50+50')\nroot.mainloop()`,
      hint: "Встанови title('Урок 6'), root['bg'] = 'gray' і root.geometry('250x120+100+80').",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `${rt.error.type} (рядок ${rt.error.line}): ${rt.error.message}` };
        const st = rt.initialState;
        if (!rt.meta.hasWindow || !rt.meta.hasMainloop) return { ok: false, feedback: 'Перевір наявність root = Tk() та root.mainloop().' };
        if (normalizeTkColor(st.bg) !== 'gray') return { ok: false, feedback: "Зміни колір фону на сірий: root['bg'] = 'gray'." };
        if (!String(st.title || '').toLowerCase().includes('урок 6')) return { ok: false, feedback: "Зміни заголовок на 'Урок 6'." };
        if (st.width !== 250 || st.height !== 120 || st.x !== 100 || st.y !== 80) {
          return { ok: false, feedback: "Вкажи точну геометрію '250x120+100+80'." };
        }
        return { ok: true, feedback: 'Ідеально! Вікно має всі потрібні властивості!' };
      }
    }
  },
  {
    id: 'm7',
    num: 7,
    mode: 'tk',
    shortTitle: 'Пошук синтаксичних помилок',
    title: 'Редагування проєкту: пошук і виправлення синтаксичних помилок',
    botIntro: 'Справжній програміст не боїться помилок — він читає номер рядка і швидко лагодить баг!',
    cards: [
      {
        heading: 'Помилка №1: колір без лапок',
        text: "root['bg'] = blue викликає NameError! Назва кольору — це текст, тому завжди пиши в лапках: 'blue'."
      },
      {
        heading: 'Помилка №2: зірочка * замість x',
        text: "У geometry('200*120+80+60') зірочка * не працює! Потрібна мала латинська літера x: '200x120+80+60'."
      },
      {
        heading: 'Помилка №3: двокрапка : і відступи',
        text: 'Після def on_key(event) обов’язково має бути двокрапка ":", а всі рядки всередині функції — з відступом 4 пробіли.'
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Без помилок!')\nroot['bg'] = 'blue'\nroot.geometry('220x120+80+60')\nroot.mainloop()`,
    demoNote: 'Це зразок чистого коду без помилок. А на наступному етапі ти сам полагодиш 3 баги!',
    quiz: {
      q: "Чому рядок root['bg'] = blue викликає помилку NameError?",
      options: [
        "Бо колір blue не взято в лапки — треба 'blue'",
        'Бо Tkinter не підтримує синій колір',
        'Бо замість = треба поставити ==',
        'Бо замість root треба писати window'
      ],
      answer: 0,
      explain: "Без лапок Python шукає змінну з назвою `blue`, а текст кольору пишеться в лапках `'blue'`."
    },
    task: {
      prompt: 'У коді нижче заховано 3 помилки (лапки кольору, знак "x" у geometry, двокрапка після def). Знайди й виправ усі 3!',
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Лагодимо баги')\nroot['bg'] = blue\nroot.geometry('200*120+80+60')\n\ndef on_key(event)\n    root['bg'] = 'green'\n\nroot.mainloop()`,
      hint: "1) 'blue' у лапках; 2) '200x120+80+60' (латинська x); 3) def on_key(event): з двокрапкою.",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `Ще залишилась помилка (рядок ${rt.error.line}): ${rt.error.message}` };
        const st = rt.initialState;
        if (normalizeTkColor(st.bg) !== 'blue' || st.width !== 200 || st.height !== 120) {
          return { ok: false, feedback: "Перевір, що фон став 'blue', а розмір '200x120+80+60'." };
        }
        return { ok: true, feedback: 'Браво! Усі 3 синтаксичні помилки знайдено і виправлено!' };
      }
    }
  },
  {
    id: 'm8',
    num: 8,
    mode: 'tk',
    shortTitle: 'Події та обробники',
    title: 'Події та обробники подій (KeyPress, Button-1)',
    botIntro: 'Тепер оживимо вікно: навчимо його реагувати на клавіатуру та кліки мишею!',
    cards: [
      {
        heading: 'Що таке подія та обробник?',
        text: 'Подія — це дія користувача (натиснув клавішу чи клікнув мишею). Обробник — це функція def, яка запускається в момент цієї події.'
      },
      {
        heading: 'Назви подій у Tkinter',
        text: "'<KeyPress>' — натискання клавіші на клавіатурі. '<Button-1>' — клік лівою кнопкою миші (НЕ '<Click>'!)."
      },
      {
        heading: 'Прив’язка через root.bind()',
        text: "Команда root.bind('<KeyPress>', my_func) з’єднує подію з функцією-обробником (без дужок біля назви функції!).",
        snippet: `def on_key(event):\n    root['bg'] = 'yellow'\n\nroot.bind('<KeyPress>', on_key)`
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Тест подій')\nroot['bg'] = 'gray'\nroot.geometry('260x120+100+80')\n\ndef on_key(event):\n    root['bg'] = 'blue'\n\ndef on_click(event):\n    root['bg'] = 'green'\n\nroot.bind('<KeyPress>', on_key)\nroot.bind('<Button-1>', on_click)\nroot.mainloop()`,
    demoNote: 'Запусти приклад, а потім натискай кнопки «⌨️ KeyPress» і «🖱️ Click» над віртуальним екраном!',
    quiz: {
      q: 'Як правильно прив’язати клік лівою кнопкою миші до функції click_win?',
      options: [
        "root.bind('<Click>', click_win)",
        "root.bind('<Button-1>', click_win)",
        "root.click(click_win)",
        "root.bind('<Mouse>', click_win())"
      ],
      answer: 1,
      explain: "У Tkinter ліва кнопка миші позначається `'<Button-1>'`, а ім'я функції передається без дужок `()`."
    },
    task: {
      prompt: "Допиши обробник події <KeyPress> так, щоб після натискання клавіші фон вікна змінювався на жовтий ('yellow').",
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Урок 8')\nroot['bg'] = 'gray'\nroot.geometry('240x120+100+80')\n\ndef on_key(event):\n    root['bg'] = 'gray'\n\nroot.bind('<KeyPress>', on_key)\nroot.mainloop()`,
      hint: "Усередині def on_key(event): зміни 'gray' на 'yellow'.",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `${rt.error.type} (рядок ${rt.error.line}): ${rt.error.message}` };
        if (!rt.meta.bindings.keyPress) return { ok: false, feedback: "Не знайдено прив'язку root.bind('<KeyPress>', ...)." };
        const s = rt.createSession();
        const r = s.triggerKeyPress();
        if (!r.ok) return { ok: false, feedback: `${r.error.type}: ${r.error.message}` };
        if (normalizeTkColor(r.state.bg) === 'yellow') {
          return { ok: true, feedback: 'Точно! Подія <KeyPress> перефарбувала вікно в жовтий!' };
        }
        return { ok: false, feedback: "Після KeyPress фон вікна має стати жовтим ('yellow')." };
      }
    }
  },
  {
    id: 'm9',
    num: 9,
    mode: 'tk',
    shortTitle: 'Вікно повідомлень',
    title: 'Вікно повідомлень messagebox та його використання',
    botIntro: 'Фінальний бос перед ПР №4! Навчимося відкривати діалогове вікно з повідомленням для користувача.',
    cards: [
      {
        heading: 'Окремий імпорт messagebox',
        text: 'Однієї команди from tkinter import * недостатньо! Додай другим рядком: from tkinter import messagebox.',
        snippet: `from tkinter import *\nfrom tkinter import messagebox`
      },
      {
        heading: 'Виклик showinfo()',
        text: "messagebox.showinfo('Заголовок', 'Текст повідомлення') відкриває інформаційне віконце з кнопкою OK.",
        snippet: `messagebox.showinfo('Увага', 'Готово!')`
      },
      {
        heading: 'Поєднання з подією Click',
        text: 'Найчастіше messagebox викликають всередині обробника <Button-1>, щоб відповісти користувачу після кліку!'
      }
    ],
    demoCode: `from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Урок 9')\nroot['bg'] = 'gray'\nroot.geometry('260x120+100+80')\n\ndef on_click(event):\n    messagebox.showinfo('Привіт', 'Ти готовий до ПР №4!')\n\nroot.bind('<Button-1>', on_click)\nroot.mainloop()`,
    demoNote: 'Запусти приклад і натисни «🖱️ Click» (або клікни прямо по вікну), щоб побачити messagebox!',
    quiz: {
      q: 'Яким рядком правильно підключити модуль вікон повідомлень у Tkinter?',
      options: [
        'from tkinter import messagebox',
        'import alert',
        'from msg import showinfo',
        'root.import(messagebox)'
      ],
      answer: 0,
      explain: 'Підмодуль діалогових вікон підключається командою `from tkinter import messagebox`.'
    },
    task: {
      prompt: "Зроби так, щоб при кліку по вікну (<Button-1>) відкривалося messagebox.showinfo із текстом 'Готово!'.",
      starterCode: `from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Фінал')\nroot['bg'] = 'gray'\nroot.geometry('240x120+100+80')\n\ndef on_click(event):\n    # Додай виклик messagebox.showinfo нижче\n    root['bg'] = 'green'\n\nroot.bind('<Button-1>', on_click)\nroot.mainloop()`,
      hint: "Додай у def on_click(event): рядок із відступом 4 пробіли:\n    messagebox.showinfo('Повідомлення', 'Готово!')",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `${rt.error.type} (рядок ${rt.error.line}): ${rt.error.message}` };
        if (!rt.meta.hasMessageboxImport) return { ok: false, feedback: 'Не забудь from tkinter import messagebox.' };
        if (!rt.meta.bindings.click) return { ok: false, feedback: "Потрібна прив'язка root.bind('<Button-1>', ...)." };
        const s = rt.createSession();
        const r = s.triggerClick();
        if (!r.ok) return { ok: false, feedback: `${r.error.type}: ${r.error.message}` };
        if (r.messageboxes.some((mb) => /готово/i.test(mb.message || ''))) {
          return { ok: true, feedback: 'Фініш! Ти пройшов тему messagebox і тепер повністю готовий до ПР №4!' };
        }
        return { ok: false, feedback: "При кліку має відкритися messagebox.showinfo із текстом 'Готово!'." };
      }
    }
  }
];
