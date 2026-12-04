import { playCoin, playSuccess, playTrash } from '../sound.js';

const DEMO_CARDS = [
  {
    id: 'demo-title',
    lang: 'py',
    tag: 'Заголовок вікна',
    code: `root.title('Тест')`,
    joke: 'Демо: заголовок додано!'
  },
  {
    id: 'demo-bg-bug',
    lang: 'py',
    tag: 'Колір фону',
    isBuggy: true,
    code: `root['bg'] = green`,
    joke: 'Демо: ой, без лапок Python подумає, що green — це змінна!'
  },
  {
    id: 'demo-junk',
    lang: 'py',
    tag: 'Швидка оцінка',
    isJunk: true,
    code: `print("ВІРУС 99%: безкоштовні 12 балів")`,
    joke: 'Демо: це пастка, її треба палити кнопкою ✕!'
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
      title: 'Вхід учня та захист коду',
      body: 'Спочатку зайди під своїм іменем, класом і 4-значним PIN. Твій код і монети будуть збережені окремо від інших учнів на цьому ПК, а ще є автознімки для відкату помилок!'
    },
    {
      target: '.preview-panel',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 2 з 10 · Старт розбору',
      title: 'Тестовий міні-проєкт від А до Я',
      body: 'Зараз разом зберемо маленьке зелене вікно Tkinter (300×150) з подією Click — на ньому видно всю механіку тренажера. Твій код ПР №4 тимчасово збережено.',
      actionLabel: '▶ Завантажити старт міні-проєкту',
      actionDoneLabel: '✓ Вікно Tk() створено праворуч!',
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
      body: 'Тягни важіль Автомата (3 🪙) або відкривай «Кейс 1 з 3» (1 🪙 — менше рандому). У лоток падають 3 картки: корисна, з помилкою та пастка-сміття.',
      actionLabel: '▶ Видати 3 тестові картки в лоток',
      actionDoneLabel: '✓ Картки з’явилися в лотку!',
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
      title: 'Викидаємо пастку, вставляємо код',
      body: 'Сміття треба палити кнопкою ✕ (інакше −2 бали). Якщо вставити картку з помилкою (root[\'bg\'] = green без лапок) — унизу екрана одразу з’явиться NameError!',
      actionLabel: '▶ Викинути пастку і вставити решту в код',
      actionDoneLabel: '✓ Вставлено! Дивись NameError унизу екрана',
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
      badge: 'Крок 5 з 10 · Виправлення коду',
      title: 'Виправляємо баг і задаємо геометрію',
      body: 'Бачиш помилку NameError? Беремо \'green\' у лапки та додаємо root.geometry(\'300x150+120+80\') — вікно миттєво позеленіє й стане на потрібні координати!',
      actionLabel: '▶ Виправити баг і оновити вікно',
      actionDoneLabel: '✓ Зелене вікно 300×150 +120+80 готове!',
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
      title: 'Тестуємо Click, KeyPress і messagebox',
      body: 'Кнопками «⌨️ KeyPress» і «🖱️ Click» (або кліком по вікну) перевіряй події. Додамо on_click, прив’язку <Button-1>, mainloop() і натиснемо Click!',
      actionLabel: '▶ Додати Click і натиснути по вікну',
      actionDoneLabel: '✓ Подія Click і messagebox спрацювали!',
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
      badge: 'Крок 7 з 10 · Аркада і Вікторина',
      title: '4 міні-ігри та Вікторина для монет',
      body: 'Закінчилися монети? У «🕹️ Фарм монет» є 4 гри: «Баг чи Фіча» (x2), «Синтаксичний пазл» (x2), «Бий крота» та «Код-Дощ» (4 частинки 🧩 = +1 🪙). А внизу праворуч «🧠 Питання» дає +1 🪙 за правильну відповідь!'
    },
    {
      target: '#botDock',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 8 з 10 · Бот Байт',
      title: 'Хто такий Байт і як із ним гратися',
      body: 'Байт — твій напарник! Він коментує код і реагує на помилки. Його можна перетягувати мишкою, відпускати в політ чи садити на «Базу Байта». Подвійний клік по Байту відкриє мем, а якщо він поцупить монетку — клікай по ньому, щоб забрати назад!'
    },
    {
      target: '#shopBtn',
      mobileView: null,
      emotion: 'cool',
      badge: 'Крок 9 з 10 · Магазин і Підказки',
      title: 'Магазин стилю та підказки-стікери',
      body: 'У «🛍️ Магазині» за монети купуй нові скіни бота (Кібер-Кіт, Ретро-CRT, Привид, Кібер-Гусак), теми сайту, сліди польоту та звуки. А «💡 Підказка (2 🪙)» покаже точний рядок з помилкою і дасть закріпити стікер на екран!'
    },
    {
      target: '#submitBtn',
      mobileView: null,
      emotion: 'happy',
      badge: 'Крок 10 з 10 · Перевірка та Здача',
      title: 'Умова ПР №4 і здача практична_4.py',
      body: 'Тисни «Перевірити» для оцінки до 12 / 12. Коли все готово — «Здати роботу» завантажить реальний файл практична_4.py для Python IDLE і скопіює звіт із кодом перевірки для Google Classroom!',
      actionLabel: '▶ Повернутися до моєї ПР №4',
      actionDoneLabel: '✓ Повернуто до ПР №4!',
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
