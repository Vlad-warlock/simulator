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
      target: '.preview-panel',
      mobileView: 'preview',
      emotion: 'happy',
      badge: 'Крок 1 з 7 · Старт розбору',
      title: 'Тестовий міні-проєкт від А до Я',
      body: 'Зараз разом зберемо маленьке зелене вікно Tkinter (300×150) з подією Click — на ньому видно всю механіку тренажера. Твій код ПР №4 тимчасово збережено.',
      actionLabel: '▶ 1. Завантажити старт міні-проєкту',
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
      badge: 'Крок 2 з 7 · Автомат і лоток',
      title: 'Як випадають картки коду',
      body: 'У реальній роботі ти тягнеш важіль (3 🪙) або відкриваєш «Кейс 1 з 3» (1 🪙). У лоток падають 3 картки: корисна, з помилкою та пастка-сміття.',
      actionLabel: '▶ 2. Видати 3 тестові картки в лоток',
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
      badge: 'Крок 3 з 7 · Пошук багів',
      title: 'Викидаємо пастку, вставляємо код',
      body: 'Сміття треба видаляти кнопкою ✕ (інакше −2 бали). Якщо вставити картку з помилкою (root[\'bg\'] = green без лапок) — унизу екрана одразу з’явиться підказка NameError!',
      actionLabel: '▶ 3. Викинути пастку і вставити решту в код',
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
      badge: 'Крок 4 з 7 · Виправлення коду',
      title: 'Виправляємо баг і задаємо геометрію',
      body: 'Бачиш помилку NameError? Беремо \'green\' у лапки та додаємо root.geometry(\'300x150+120+80\') — вікно миттєво позеленіє й стане на потрібні координати!',
      actionLabel: '▶ 4. Виправити баг і оновити вікно',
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
      badge: 'Крок 5 з 7 · Події та messagebox',
      title: 'Тестуємо Click і спливне повідомлення',
      body: 'Додамо обробник def on_click(event):, прив’язку <Button-1>, mainloop() і натиснемо «🖱️ Click» — колір зміниться на синій і відкриється messagebox!',
      actionLabel: '▶ 5. Додати Click і натиснути по вікну',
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
      target: '#checkBtn',
      mobileView: null,
      emotion: 'happy',
      badge: 'Крок 6 з 7 · Оцінка та монети',
      title: 'Перевірка, підказки та фарм монет',
      body: '«Перевірити» показує бал до 12/12. Бракує монет? Залітай у «🕹️ Фарм монет» або «🧠 Питання». Коли все готово — «Здати роботу» завантажить файл практична_4.py!',
      actionLabel: '▶ 6. Показати вкладку «Завдання ПР №4»',
      actionDoneLabel: '✓ Ось умова твоєї практичної!',
      onAction: () => {
        setPreviewMode('sample');
      }
    },
    {
      target: '#submitBtn',
      mobileView: null,
      emotion: 'happy',
      badge: 'Крок 7 з 7 · Повернення до роботи',
      title: 'Розбір завершено — час збирати ПР №4!',
      body: 'Тепер ти знаєш увесь цикл від А до Я. Натисни кнопку нижче або «Завершити», щоб повернути чистий редактор (чи твій попередній код) для Практичної роботи № 4.',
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
