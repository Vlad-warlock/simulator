import { runTkWidgetsProgram } from './tk-widgets-runtime.js';

function approxEqual(actualStr, expected, tol = 0.05) {
  const num = Number(String(actualStr ?? '').trim().replace(',', '.'));
  return Number.isFinite(num) && Math.abs(num - expected) <= tol;
}

function findButtonByCommand(state, fnName = 'click') {
  const packed = state.widgets || [];
  return packed.find((w) => w.type === 'Button' && w.command === fnName)
    || packed.find((w) => w.type === 'Button');
}

function evalLevel441(source, runtime) {
  const session = runtime.createSession();
  const state = session.getState();
  const entry = (state.widgets || []).find((w) => w.type === 'Entry') || state.allWidgets?.entry;
  const hasBase = runtime.meta.hasImport && runtime.meta.hasTk && /geometry\s*\(/.test(source);
  const hasProps = Boolean(
    entry &&
    Number(entry.width) === 25 &&
    String(entry.bg || '').toLowerCase() === 'yellow' &&
    String(entry.fg || '').toLowerCase() === 'blue' &&
    /arial/i.test(String(entry.font || '')) &&
    Number(entry.bd) === 3
  );
  const hasInsert = Boolean(entry && String(entry.value || '').trim().length >= 5);
  const hasPackClean = Boolean(
    runtime.ok &&
    (state.widgets || []).some((w) => w.type === 'Entry') &&
    !/assett/i.test(source)
  );

  const criteria = [
    { label: 'Імпорт tkinter, вікно Tk() і geometry()', points: 2, ok: hasBase },
    { label: 'Поле Entry з width=25, bg, fg, font, bd=3', points: 4, ok: hasProps },
    { label: 'Стартовий текст через entry.insert(0, ...)', points: 3, ok: hasInsert },
    { label: 'Розміщення entry.pack() без помилок і пасток', points: 3, ok: hasPackClean }
  ];
  return criteria;
}

function evalLevel442(source, runtime) {
  const session = runtime.createSession();
  const state = session.getState();
  const entries = (state.widgets || []).filter((w) => w.type === 'Entry');
  const btn = findButtonByCommand(state, 'click');

  const hasWidgets = Boolean(entries.length >= 3 && btn && runtime.ok);
  const hasFormula = /def\s+click\s*\(\s*\)/.test(source) && /float\s*\(/.test(source) && /\*/.test(source);
  const hasResetOut = /\.delete\s*\(\s*0\s*,\s*END\s*\)/.test(source) && /\.insert\s*\(\s*0\s*,\s*str\s*\(/.test(source);

  let test1Ok = false;
  let test2Ok = false;
  if (runtime.ok && entries.length >= 3 && btn) {
    const e1 = entries[0].name;
    const e2 = entries[1].name;
    const e3 = entries[2].name;

    session.setEntryValue(e1, '6');
    session.setEntryValue(e2, '7');
    const r1 = session.clickButton(btn.name);
    test1Ok = Boolean(r1.ok && approxEqual(r1.state.allWidgets[e3]?.value, 42, 0.001));

    session.setEntryValue(e1, '2.5');
    session.setEntryValue(e2, '4');
    const r2 = session.clickButton(btn.name);
    const out2 = String(r2.state.allWidgets[e3]?.value ?? '');
    test2Ok = Boolean(r2.ok && approxEqual(out2, 10, 0.001) && !out2.includes('42'));
  }

  return [
    { label: 'Усі Label, 3 поля Entry і Button(command=click) запаковані', points: 3, ok: hasWidgets },
    { label: 'Функція click() зчитує float(...) і множить (*)', points: 3, ok: hasFormula },
    { label: 'Повне очищення delete(0, END) + insert(0, str(...))', points: 2, ok: hasResetOut },
    { label: 'Живий тест 1: 6 × 7 = 42', points: 2, ok: test1Ok },
    { label: 'Живий тест 2: 2.5 × 4 = 10 без залишків старого числа', points: 2, ok: test2Ok }
  ];
}

function evalLevel443(source, runtime) {
  const session = runtime.createSession();
  const state = session.getState();
  const entries = (state.widgets || []).filter((w) => w.type === 'Entry');
  const btn = findButtonByCommand(state, 'click');

  const hasWidgets = Boolean(entries.length >= 2 && btn && runtime.ok);
  const hasPiAndFloat = /\bPI\s*=\s*3\.14/.test(source) && /float\s*\(/.test(source);
  const hasPowAndOutput = /\*\*\s*2/.test(source)
    && /\.delete\s*\(\s*0\s*,\s*END\s*\)/.test(source)
    && /\.insert\s*\(\s*0\s*,\s*str\s*\(/.test(source);

  let test1Ok = false;
  let test2Ok = false;
  if (runtime.ok && entries.length >= 2 && btn) {
    const e1 = entries[0].name;
    const e2 = entries[1].name;

    session.setEntryValue(e1, '5');
    const r1 = session.clickButton(btn.name);
    test1Ok = Boolean(r1.ok && approxEqual(r1.state.allWidgets[e2]?.value, 78.54, 0.1));

    session.setEntryValue(e1, '10');
    const r2 = session.clickButton(btn.name);
    const out2 = String(r2.state.allWidgets[e2]?.value ?? '');
    test2Ok = Boolean(r2.ok && approxEqual(out2, 314.16, 0.25) && !out2.includes('78.54'));
  }

  return [
    { label: 'Поля Entry для радіуса/площі та Button(command=click)', points: 3, ok: hasWidgets },
    { label: 'Задано константу PI = 3.1416 і зчитування float()', points: 2, ok: hasPiAndFloat },
    { label: 'Формула r ** 2, delete(0, END) і insert(0, str(...))', points: 3, ok: hasPowAndOutput },
    { label: 'Живий тест 1: при r = 5 площа ≈ 78.54', points: 2, ok: test1Ok },
    { label: 'Живий тест 2: при r = 10 площа ≈ 314.16 (чистий перезапис)', points: 2, ok: test2Ok }
  ];
}

export function evaluateGrade8Level(levelId, source) {
  const text = String(source || '');
  const runtime = runTkWidgetsProgram(text);
  const hasJunk = /assett|\.destroy\(\)|while\s+True\b/i.test(text);

  let criteria = [];
  if (levelId === 'ex-4-4-1') criteria = evalLevel441(text, runtime);
  else if (levelId === 'ex-4-4-2') criteria = evalLevel442(text, runtime);
  else criteria = evalLevel443(text, runtime);

  const score = criteria.reduce((sum, item) => sum + (item.ok ? item.points : 0), 0);
  const maxScore = criteria.reduce((sum, item) => sum + item.points, 0);

  return {
    score,
    maxScore,
    criteria,
    hasJunk,
    runtime
  };
}
