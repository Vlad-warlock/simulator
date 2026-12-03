import { runTkinterProgram, normalizeTkColor } from './tkinter-runtime.js';

function findLine(source, regex) {
  const lines = String(source || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (regex.test(lines[i])) return i + 1;
  }
  return 1;
}

export function evaluatePythonCode({ py }) {
  const src = String(py || '');
  const runtime = runTkinterProgram(src);
  const hasJunk = Boolean(runtime.meta?.junkDetected);
  const junkLine = findLine(src, /while\s+True\b|ВІРУС\s*99%|безкоштовн\w*\s+12\s+балів|Скачай\s+12\s+балів|\.destroy\(\)|os\.system|eval\s*\(|exec\s*\(/i);

  if (!runtime.ok || !runtime.initialState) {
    const err = runtime.error || { line: 1, type: 'SyntaxError', message: 'Помилка в коді Python.' };
    const criteria = [
      { ok: false, pts: 2, label: 'Імпорт tkinter, messagebox, Tk() та mainloop()', hint: `Виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } },
      { ok: false, pts: 2, label: 'Початкові властивості вікна (сіре, 200×100+150+100)', hint: `Спочатку виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } },
      { ok: false, pts: 2, label: 'Подія KeyPress: синій колір фону', hint: `Спочатку виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } },
      { ok: false, pts: 2, label: 'Подія KeyPress: ширина -200, відступ зверху +300', hint: `Спочатку виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } },
      { ok: false, pts: 2, label: 'Подія Click (<Button-1>): червоне, 500×100+100+200', hint: `Спочатку виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } },
      { ok: false, pts: 2, label: 'Вікно повідомлень «Ми вивчаємо програмування!»', hint: `Спочатку виправ помилку в рядку ${err.line}: ${err.message}`, target: { lang: 'py', line: err.line } }
    ];
    return {
      score: 0,
      maxScore: 12,
      hasJunk,
      junkTarget: hasJunk ? { lang: 'py', line: junkLine } : null,
      syntaxError: err,
      runtime,
      criteria
    };
  }

  const { meta, initialState } = runtime;
  const hasCore = Boolean(meta.hasTkImport && meta.hasMessageboxImport && meta.hasWindow && meta.hasMainloop);

  const bgNorm = normalizeTkColor(initialState.bg);
  const titleNorm = String(initialState.title || '').trim().toLowerCase();
  const hasInitialProps = Boolean(
    initialState.hasExplicitBg &&
    bgNorm === 'gray' &&
    initialState.hasExplicitTitle &&
    titleNorm.includes('практична робота') &&
    initialState.hasExplicitGeometry &&
    initialState.width === 200 &&
    initialState.height === 100 &&
    initialState.x === 150 &&
    initialState.y === 100
  );

  // Test KeyPress from initial state
  const sKey = runtime.createSession();
  const keyRes = sKey.triggerKeyPress();
  const keyBgOk = Boolean(
    meta.bindings.keyPress &&
    keyRes.ok &&
    keyRes.handled &&
    normalizeTkColor(keyRes.state.bg) === 'blue'
  );
  const keyGeomOk = Boolean(
    meta.bindings.keyPress &&
    keyRes.ok &&
    keyRes.handled &&
    keyRes.state.y === initialState.y + 300 &&
    keyRes.state.width === Math.max(0, initialState.width - 200)
  );

  // Test Click from initial state
  const sClick = runtime.createSession();
  const clickRes = sClick.triggerClick();
  const clickBgOk = Boolean(clickRes.ok && clickRes.handled && normalizeTkColor(clickRes.state.bg) === 'red');
  const clickGeomOk = Boolean(
    clickRes.ok &&
    clickRes.handled &&
    clickRes.state.y === 200 &&
    clickRes.state.width === initialState.width + 300 &&
    clickRes.state.x === initialState.x - 50
  );
  const hasClickProps = Boolean(meta.bindings.click && clickBgOk && clickGeomOk);

  const hasMsgBox = Boolean(
    meta.bindings.click &&
    clickRes.ok &&
    clickRes.handled &&
    clickRes.messageboxes.some((mb) => /ми\s+вивчаємо\s+програмування/i.test(mb.message || ''))
  );

  const coreHint = !meta.hasTkImport
    ? 'Додай на початку файлу: from tkinter import *'
    : !meta.hasMessageboxImport
      ? 'Підключи вікно повідомлень: from tkinter import messagebox'
      : !meta.hasWindow
        ? 'Створи головне вікно: root = Tk()'
        : 'Додай у самому кінці програми запуск циклу подій: root.mainloop()';

  const initHint = !initialState.hasExplicitTitle || !titleNorm.includes('практична робота')
    ? 'Встанови заголовок вікна: root.title(\'Практична робота\')'
    : !initialState.hasExplicitBg || bgNorm !== 'gray'
      ? 'Зроби фон вікна сірим (у лапках!): root[\'bg\'] = \'gray\''
      : 'Вкажи початкові розміри й відступи: root.geometry(\'200x100+150+100\')';

  const keyBgLine = findLine(src, /KeyPres|KeyPress|def\s+\w+/i);
  const keyBgHint = !meta.bindings.keyPress
    ? 'Прив’яжи подію клавіатури саме як root.bind(\'<KeyPress>\', key_press)'
    : !keyRes.ok
      ? `Виправ помилку в обробнику KeyPress (рядок ${keyRes.error?.line || keyBgLine}): ${keyRes.error?.message}`
      : 'В обробнику KeyPress зміни колір фону на синій: root[\'bg\'] = \'blue\'';

  const keyGeomHint = !meta.bindings.keyPress
    ? 'Додай обробник KeyPress і прив’яжи його через root.bind(\'<KeyPress>\', ...)'
    : 'У KeyPress зменш ширину на 200 (200->0) і збільш верхній відступ на 300 (100->400): root.geometry(\'0x100+150+400\')';

  const clickLine = findLine(src, /Button-1|Click|def\s+\w+/i);
  const clickHint = !meta.bindings.click
    ? 'Прив’яжи клік миші саме через <Button-1>: root.bind(\'<Button-1>\', click_win)'
    : !clickRes.ok
      ? `Виправ помилку в обробнику Click (рядок ${clickRes.error?.line || clickLine}): ${clickRes.error?.message}`
      : !clickBgOk
        ? 'При кліку фон має стати червоним: root[\'bg\'] = \'red\''
        : 'При кліку геометрія має бути 500x100+100+200 (ширина +300, зліва -50, зверху 200).';

  const msgHint = !meta.bindings.click
    ? 'Додай обробник кліку <Button-1> і виклич у ньому messagebox.showinfo(...).'
    : 'У функції кліку додай: messagebox.showinfo(\'Повідомлення\', \'Ми вивчаємо програмування!\')';

  const criteria = [
    {
      ok: hasCore,
      pts: 2,
      label: 'Імпорт tkinter, messagebox, Tk() та mainloop()',
      hint: coreHint,
      target: { lang: 'py', line: findLine(src, /tkinter|Tk\(\)|mainloop/i) }
    },
    {
      ok: hasInitialProps,
      pts: 2,
      label: 'Початкові властивості: gray, «Практична робота», 200×100+150+100',
      hint: initHint,
      target: { lang: 'py', line: findLine(src, /title|bg|geometry/i) }
    },
    {
      ok: keyBgOk,
      pts: 2,
      label: 'Подія KeyPress: зміна кольору фону на синій (blue)',
      hint: keyBgHint,
      target: { lang: 'py', line: keyBgLine }
    },
    {
      ok: keyGeomOk,
      pts: 2,
      label: 'Подія KeyPress: ширина −200 (0), відступ зверху +300 (400)',
      hint: keyGeomHint,
      target: { lang: 'py', line: findLine(src, /0x100|winfo_width|400|KeyPress/i) }
    },
    {
      ok: hasClickProps,
      pts: 2,
      label: 'Подія Click (<Button-1>): red, 500×100+100+200',
      hint: clickHint,
      target: { lang: 'py', line: clickLine }
    },
    {
      ok: hasMsgBox,
      pts: 2,
      label: 'Вікно повідомлень «Ми вивчаємо програмування!»',
      hint: msgHint,
      target: { lang: 'py', line: findLine(src, /showinfo|messagebox/i) }
    }
  ];

  let score = criteria.reduce((sum, item) => sum + (item.ok ? item.pts : 0), 0);
  if (hasJunk) score = Math.max(0, score - 2);

  return {
    score,
    maxScore: 12,
    hasJunk,
    junkTarget: hasJunk ? { lang: 'py', line: junkLine } : null,
    syntaxError: null,
    runtime,
    criteria
  };
}
