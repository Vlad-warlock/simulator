import { playCoin, playSuccess, playTrash } from '../sound.js';

const DEMO_CARDS = [
  {
    id: 'demo-title',
    lang: 'py',
    tag: 'Заголовок вікна',
    code: `root.title('Тест')`,
    joke: 'Заголовок додано.'
  },
  {
    id: 'demo-bg-bug',
    lang: 'py',
    tag: 'Колір фону',
    isBuggy: true,
    code: `root['bg'] = green`,
    joke: 'Зверни увагу: без лапок Python подумає, що green це змінна.'
  },
  {
    id: 'demo-junk',
    lang: 'py',
    tag: 'Швидка оцінка',
    isJunk: true,
    code: `print("ВІРУС 99%: безкоштовні 12 балів")`,
    joke: 'Цей блок зайвий, його краще одразу викинути.'
  }
];

export function createG7TourDemo({
  getState,
  editorEl,
  editorPanel,
  getSlotMachine,
  tkDesktop,
  renderDesktopNow,
  setPreviewMode,
  runEvaluation
}) {
  let savedCode = null;
  let demoDirty = false;

  function applyDemoCode(pyCode) {
    const st = getState();
    st.code.py = pyCode;
    editorEl.value = pyCode;
    editorPanel.syncVisuals();
    editorPanel.updateCursorPos();
    renderDesktopNow();
  }

  function restoreOriginalWork() {
    if (!demoDirty || savedCode === null) return;
    demoDirty = false;
    setPreviewMode('mine');
    applyDemoCode(savedCode);
    getSlotMachine()?.renderTray([]);
    runEvaluation(false);
    savedCode = null;
  }

  const steps = [
    {
      target: '#profileBtn',
      mobileView: null,
      emotion: 'happy',
      badge: 'Крок 1 з 10 · Профіль учня',
      title: 'Вхід учня та збереження коду',
      body: 'Спочатку зайди під своїм іменем, класом і PIN із 4 цифр. Твій код та монети будуть зберігатися окремо, а для відкату помилок є автознімки.'
    },
    {
      target: '.preview-panel',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 2 з 10 · Тестовий приклад',
      title: 'Пробний міні-проєкт Tkinter',
      body: 'Зараз зберемо маленьке зелене вікно (300×150) з кліком, щоб ти бачив, як працюють кнопки. Твій код ПР №4 тимчасово збережено.',
      actionLabel: '▶ Завантажити старт міні-проєкту',
      actionDoneLabel: '✓ Вікно Tk() з’явилося праворуч',
      onAction: () => {
        demoDirty = true;
        setPreviewMode('mine');
        applyDemoCode(`from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\n`);
        playCoin();
      }
    },
    {
      target: '.slot-panel',
      mobileView: 'slot',
      emotion: 'cool',
      badge: 'Крок 3 з 10 · Автомат і Кейс',
      title: 'Як випадають картки коду',
      body: 'Тягни важіль Автомата (3 🪙) або відкривай «Кейс 1 з 3» (1 🪙, менше рандому). У лоток падають 3 картки: потрібна, з помилкою та сміттєва пастка.',
      actionLabel: '▶ Показати 3 тестові картки в лотку',
      actionDoneLabel: '✓ Картки вже в лотку',
      onAction: () => {
        demoDirty = true;
        getSlotMachine()?.renderTray(DEMO_CARDS);
        playCoin();
      }
    },
    {
      target: '.editor-panel',
      mobileView: 'code',
      emotion: 'sus',
      badge: 'Крок 4 з 10 · Пошук багів',
      title: 'Викидаємо пастку і вставляємо код',
      body: 'Зайві картки видаляй кнопкою ✕, бо за сміття знімають 2 бали. Якщо вставити код із помилкою (root[\'bg\'] = green без лапок), унизу з’явиться повідомлення NameError.',
      actionLabel: '▶ Викинути пастку і вставити решту в код',
      actionDoneLabel: '✓ Вставлено, дивись NameError унизу екрана',
      onAction: () => {
        demoDirty = true;
        playTrash();
        getSlotMachine()?.renderTray([]);
        setPreviewMode('mine');
        applyDemoCode(`from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Тест')\nroot['bg'] = green\n`);
      }
    },
    {
      target: '#previewError',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 5 з 10 · Виправлення помилки',
      title: 'Лагодимо баг і задаємо розмір',
      body: 'Бачиш NameError? Візьмемо \'green\' у лапки та додамо root.geometry(\'300x150+120+80\'). Вікно одразу стане зеленим на потрібних координатах.',
      actionLabel: '▶ Виправити баг і оновити вікно',
      actionDoneLabel: '✓ Зелене вікно 300×150 +120+80 готове',
      onAction: () => {
        demoDirty = true;
        setPreviewMode('mine');
        applyDemoCode(`from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Тест')\nroot['bg'] = 'green'\nroot.geometry('300x150+120+80')\n`);
        playSuccess();
      }
    },
    {
      target: '#tkClickBtn',
      mobileView: 'preview',
      emotion: 'cool',
      badge: 'Крок 6 з 10 · Події та messagebox',
      title: 'Перевірка Click, KeyPress та messagebox',
      body: 'Кнопками KeyPress і Click (або кліком по самому вікну) перевіряй обробники подій. Додамо on_click, прив’язку <Button-1>, mainloop() і натиснемо Click.',
      actionLabel: '▶ Додати Click і натиснути по вікну',
      actionDoneLabel: '✓ Click і messagebox спрацювали',
      onAction: () => {
        demoDirty = true;
        setPreviewMode('mine');
        applyDemoCode(
          `from tkinter import *\nfrom tkinter import messagebox\n\nroot = Tk()\nroot.title('Тест')\nroot['bg'] = 'green'\nroot.geometry('300x150+120+80')\n\ndef on_click(event):\n    root['bg'] = 'blue'\n    messagebox.showinfo('Тест', 'Подія Click працює!')\n\nroot.bind('<Button-1>', on_click)\nroot.mainloop()\n`
        );
        tkDesktop.triggerEvent('click');
      }
    },
    {
      target: '#farmBtn',
      mobileView: null,
      emotion: 'cool',
      badge: 'Крок 7 з 10 · Ігри та Вікторина',
      title: 'Де брати монети: 4 гри і Вікторина',
      body: 'Якщо скінчилися монети, відкрий «🕹️ Фарм монет»: там є «Баг чи Фіча» (x2), «Пазл» (x2), «Бий крота» та «Код-Дощ» (4 частинки дають +1 🪙). Праворуч унизу є «🧠 Питання» по +1 🪙 за правильну відповідь.'
    },
    {
      target: '#botDock',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 8 з 10 · Бот Байт',
      title: 'Бот Байт і його витівки',
      body: 'Байт підказує та коментує помилки. Його можна перетягувати мишкою, садити на «Базу Байта» або відкривати мем подвійним кліком. Якщо він поцупить монетку, клікни по ньому, щоб забрати назад.'
    },
    {
      target: '#shopBtn',
      mobileView: null,
      emotion: 'cool',
      badge: 'Крок 9 з 10 · Магазин і Підказки',
      title: 'Магазин стилю та підказки-стікери',
      body: 'У «🛍️ Магазині» за монети можна купити моделі бота (Кібер-Кіт, Ретро-CRT, Привид, Кібер-Гусак), теми, сліди польоту та звуки. Кнопка «💡 Підказка (2 🪙)» покаже рядок з помилкою і дасть закріпити стікер на екран.'
    },
    {
      target: '#submitBtn',
      mobileView: null,
      emotion: 'happy',
      badge: 'Крок 10 з 10 · Перевірка та Здача',
      title: 'Умова ПР №4 і здача файлу',
      body: 'Кнопка «Перевірити» ставить оцінку до 12 / 12. Коли все готово, натисни «Здати роботу», щоб завантажити файл практична_4.py для IDLE і скопіювати звіт у Google Classroom.',
      actionLabel: '▶ Повернутися до моєї ПР №4',
      actionDoneLabel: '✓ Повернуто до ПР №4',
      onAction: restoreOriginalWork
    }
  ];

  return {
    steps,
    onOpen: () => {
      savedCode = getState().code.py;
      demoDirty = false;
    },
    onClose: restoreOriginalWork
  };
}
