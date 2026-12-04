import { runTkinterProgram, normalizeTkColor } from './tkinter-runtime.js';

export const MENTOR_LESSONS_TK = [
  {
    id: 'm6',
    num: 6,
    mode: 'tk',
    shortTitle: 'Віконні проєкти Tkinter',
    title: 'Створення віконних проєктів у бібліотеці Tkinter',
    botIntro: 'Переходимо до вікон. За допомогою бібліотеки Tkinter у Python створюють графічні вікна.',
    cards: [
      {
        heading: 'Підключення і запуск вікна',
        text: 'На початку файлу пишуть from tkinter import *, потім створюють вікно root = Tk(), а в кінці програми ставлять root.mainloop(), щоб вікно не закрилось одразу.',
        snippet: `from tkinter import *\nroot = Tk()\nroot.mainloop()`
      },
      {
        heading: 'Заголовок, фон і геометрія',
        text: "root.title('Назва') задає текст у рамці зверху, а root['bg'] = 'gray' змінює колір фону. Розміри і відступи задають через root.geometry('ШxВ+X+Y') з латинською літерою x.",
        snippet: `root.geometry('250x120+100+80')`
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Моє перше вікно')\nroot['bg'] = 'lightblue'\nroot.geometry('300x150+100+80')\nroot.mainloop()`,
    demoNote: 'Запусти приклад, щоб побачити блакитне вікно на сітці 800×600.',
    quiz: {
      q: "Що означає запис root.geometry('200x100+150+100')?",
      options: [
        'Ширина 200, висота 100, відступ зліва 150, зверху 100',
        'Ширина 150, висота 100, відступ зліва 200',
        'Координати мишки (200, 100)',
        'Розмір шрифту 200 пікселів'
      ],
      answer: 0,
      explain: 'У записі ШxВ+X+Y перші два числа задають ширину й висоту, а два після плюсів відступ зліва та зверху.'
    },
    task: {
      prompt: "Зроби вікно із заголовком 'Урок 6', сірим фоном ('gray') і геометрією '250x120+100+80'.",
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('...')\nroot['bg'] = 'white'\nroot.geometry('200x100+50+50')\nroot.mainloop()`,
      hint: "Вкажи root.title('Урок 6'), root['bg'] = 'gray' і root.geometry('250x120+100+80').",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `${rt.error.type} (рядок ${rt.error.line}): ${rt.error.message}` };
        const st = rt.initialState;
        if (!rt.meta.hasWindow || !rt.meta.hasMainloop) return { ok: false, feedback: 'Перевір рядки root = Tk() та root.mainloop().' };
        if (normalizeTkColor(st.bg) !== 'gray') return { ok: false, feedback: "Зміни колір фону на сірий: root['bg'] = 'gray'." };
        if (!String(st.title || '').toLowerCase().includes('урок 6')) return { ok: false, feedback: "Зміни заголовок на 'Урок 6'." };
        if (st.width !== 250 || st.height !== 120 || st.x !== 100 || st.y !== 80) {
          return { ok: false, feedback: "Вкажи геометрію '250x120+100+80'." };
        }
        return { ok: true, feedback: 'Є, вікно має потрібний фон, заголовок і розміри.' };
      }
    }
  },
  {
    id: 'm7',
    num: 7,
    mode: 'tk',
    shortTitle: 'Пошук синтаксичних помилок',
    title: 'Редагування проєкту: пошук і виправлення синтаксичних помилок',
    botIntro: 'Коли Python знаходить помилку, він пише номер рядка. Навчимося швидко знаходити типові описки.',
    cards: [
      {
        heading: 'Колір без лапок (NameError)',
        text: "Запис root['bg'] = blue не працює, бо без лапок Python шукає змінну blue. Назви кольорів завжди пишуть у лапках: 'blue'."
      },
      {
        heading: 'Зірочка * замість x у geometry',
        text: "У рядку geometry('200*120+80+60') зірочка * викликає помилку. Між шириною і висотою має бути латинська літера x."
      },
      {
        heading: 'Двокрапка : та відступи в def',
        text: 'Після def on_key(event) обов’язкова двокрапка ":", а рядки всередині функції пишуть із відступом 4 пробіли.'
      },
      {
        heading: 'Незакриті лапки чи дужки',
        text: 'Якщо відкрили дужку ( або лапку \', її треба закрити в кінці виразу, інакше програма не запуститься.'
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Без помилок')\nroot['bg'] = 'blue'\nroot.geometry('220x120+80+60')\nroot.mainloop()`,
    demoNote: 'Це робочий варіант коду. На наступному кроці спробуй самостійно виправити 3 помилки.',
    quiz: {
      q: "Чому рядок root['bg'] = blue викликає помилку NameError?",
      options: [
        "Бо колір blue не взято в лапки, потрібно 'blue'",
        'Бо Tkinter не підтримує синій колір',
        'Бо замість = треба поставити ==',
        'Бо замість root треба писати window'
      ],
      answer: 0,
      explain: "Без лапок Python шукає змінну з назвою blue, а колір передається як рядок 'blue'."
    },
    task: {
      prompt: 'У цьому коді є 3 помилки (лапки біля кольору, знак x у geometry, двокрапка після def). Знайди й виправ усі три.',
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Лагодимо баги')\nroot['bg'] = blue\nroot.geometry('200*120+80+60')\n\ndef on_key(event)\n    root['bg'] = 'green'\n\nroot.mainloop()`,
      hint: "1) 'blue' у лапках; 2) '200x120+80+60' (латинська x); 3) def on_key(event): з двокрапкою.",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `Залишилась помилка в рядку ${rt.error.line}: ${rt.error.message}` };
        if (!/def\s+on_key\s*\([^)]*\)\s*:/.test(code)) {
          return { ok: false, feedback: 'Не видаляй функцію def on_key(event):, просто виправ у ній двокрапку.' };
        }
        const st = rt.initialState;
        if (normalizeTkColor(st.bg) !== 'blue' || st.width !== 200 || st.height !== 120) {
          return { ok: false, feedback: "Перевір, що фон 'blue', а розмір '200x120+80+60'." };
        }
        return { ok: true, feedback: 'Усі 3 помилки знайдено і виправлено.' };
      }
    }
  },
  {
    id: 'm8',
    num: 8,
    mode: 'tk',
    shortTitle: 'Події та обробники',
    title: 'Події та обробники подій (KeyPress, Button-1)',
    botIntro: 'Тепер зробимо так, щоб вікно реагувало на натискання клавіші та клік мишею.',
    cards: [
      {
        heading: 'Подія та обробник',
        text: 'Подія стається, коли користувач натискає клавішу або кнопку миші. Обробник є функцією def, яка спрацьовує на цю подію.'
      },
      {
        heading: 'Позначення подій у bind()',
        text: "Для клавіатури пишуть '<KeyPress>', а для лівої кнопки миші '<Button-1>' (не '<Click>'). Ім’я функції в root.bind() передають без дужок.",
        snippet: `def on_key(event):\n    root['bg'] = 'yellow'\n\nroot.bind('<KeyPress>', on_key)`
      }
    ],
    demoCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Тест подій')\nroot['bg'] = 'gray'\nroot.geometry('260x120+100+80')\n\ndef on_key(event):\n    root['bg'] = 'blue'\n\ndef on_click(event):\n    root['bg'] = 'green'\n\nroot.bind('<KeyPress>', on_key)\nroot.bind('<Button-1>', on_click)\nroot.mainloop()`,
    demoNote: 'Запусти приклад і натискай кнопки KeyPress і Click над віртуальним екраном.',
    quiz: {
      q: 'Як правильно прив’язати клік лівою кнопкою миші до функції click_win?',
      options: [
        "root.bind('<Click>', click_win)",
        "root.bind('<Button-1>', click_win)",
        "root.click(click_win)",
        "root.bind('<Mouse>', click_win())"
      ],
      answer: 1,
      explain: "Ліва кнопка миші в Tkinter позначається '<Button-1>', а функцію в bind передають без дужок."
    },
    task: {
      prompt: "Зміни обробник <KeyPress> так, щоб після натискання клавіші фон вікна ставав жовтим ('yellow').",
      starterCode: `from tkinter import *\n\nroot = Tk()\nroot.title('Урок 8')\nroot['bg'] = 'gray'\nroot.geometry('240x120+100+80')\n\ndef on_key(event):\n    root['bg'] = 'gray'\n\nroot.bind('<KeyPress>', on_key)\nroot.mainloop()`,
      hint: "Усередині def on_key(event): заміни 'gray' на 'yellow'.",
      check: (code) => {
        const rt = runTkinterProgram(code);
        if (!rt.ok) return { ok: false, feedback: `${rt.error.type} (рядок ${rt.error.line}): ${rt.error.message}` };
        if (!rt.meta.bindings.keyPress) return { ok: false, feedback: "Не знайдено прив'язку root.bind('<KeyPress>', ...)." };
        const s = rt.createSession();
        const r = s.triggerKeyPress();
        if (!r.ok) return { ok: false, feedback: `${r.error.type}: ${r.error.message}` };
        if (normalizeTkColor(r.state.bg) === 'yellow') {
          return { ok: true, feedback: 'Подія KeyPress спрацювала, вікно стало жовтим.' };
        }
        return { ok: false, feedback: "Після KeyPress фон вікна має бути жовтим ('yellow')." };
      }
    }
  },
  {
    id: 'm9',
    num: 9,
    mode: 'tk',
    shortTitle: 'Вікно повідомлень',
    title: 'Вікно повідомлень messagebox та його використання',
    botIntro: 'Остання тема перед практичною роботою: як відкрити діалогове вікно з повідомленням.',
    cards: [
      {
        heading: 'Підключення messagebox',
        text: 'Команда from tkinter import * не підключає діалогові вікна. Треба додати окремий рядок from tkinter import messagebox.',
        snippet: `from tkinter import *\nfrom tkinter import messagebox`
      },
      {
        heading: 'Метод showinfo()',
        text: "messagebox.showinfo('Заголовок', 'Текст') відкриває вікно повідомлення з кнопкою OK. У ПР №4 його викликають усередині обробника кліку <Button-1>.",
        snippet: `messagebox.showinfo('Увага', 'Готово!')`
      }
    ],
    demoCode: `from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Урок 9')\nroot['bg'] = 'gray'\nroot.geometry('260x120+100+80')\n\ndef on_click(event):\n    messagebox.showinfo('Привіт', 'Можна переходити до ПР №4')\n\nroot.bind('<Button-1>', on_click)\nroot.mainloop()`,
    demoNote: 'Запусти приклад і натисни Click (або клікни по самому вікну), щоб відкрити messagebox.',
    quiz: {
      q: 'Яким рядком правильно підключити модуль вікон повідомлень у Tkinter?',
      options: [
        'from tkinter import messagebox',
        'import alert',
        'from msg import showinfo',
        'root.import(messagebox)'
      ],
      answer: 0,
      explain: 'Модуль діалогових вікон підключається через from tkinter import messagebox.'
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
          return { ok: true, feedback: 'Вікно повідомлення відкрилось, тему зараховано.' };
        }
        return { ok: false, feedback: "При кліку має відкритися messagebox.showinfo із текстом 'Готово!'." };
      }
    }
  }
];
