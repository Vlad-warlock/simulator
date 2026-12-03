import { normalizeTkColor, toCssColor, splitArgs, evalValueExpr } from './tk-expr.js';

export { normalizeTkColor, toCssColor };

const JUNK_RE = /while\s+True\b|ВІРУС\s*99%|безкоштовн\w*\s+12\s+балів|Скачай\s+12\s+балів|\.destroy\(\)|os\.system|eval\s*\(|exec\s*\(/i;

function stripInlineComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
    } else {
      if (ch === "'" || ch === '"') quote = ch;
      else if (ch === '#') return { code: line.slice(0, i), unclosedQuote: false };
    }
  }
  return { code: line, unclosedQuote: Boolean(quote) };
}

function checkDelimiters(lines) {
  const stack = [];
  const pairs = { '(': ')', '[': ']', '{': '}' };
  const closeToOpen = { ')': '(', ']': '[', '}': '{' };

  for (let idx = 0; idx < lines.length; idx++) {
    const { code, unclosedQuote } = stripInlineComment(lines[idx]);
    if (unclosedQuote) {
      return { line: idx + 1, type: 'SyntaxError', message: 'Незакриті лапки в рядку.' };
    }
    let quote = null;
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      if (quote) {
        if (ch === '\\') { i++; continue; }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === "'" || ch === '"') { quote = ch; continue; }
      if (pairs[ch]) {
        stack.push({ ch, line: idx + 1 });
      } else if (closeToOpen[ch]) {
        const top = stack.pop();
        if (!top || top.ch !== closeToOpen[ch]) {
          return { line: idx + 1, type: 'SyntaxError', message: `Зайва або невідповідна дужка "${ch}".` };
        }
      }
    }
  }
  if (stack.length) {
    const unclosed = stack[stack.length - 1];
    return { line: unclosed.line, type: 'SyntaxError', message: `Незакрита дужка "${unclosed.ch}".` };
  }
  return null;
}

function parseGeometrySpec(spec, state, line) {
  const s = String(spec || '').trim();
  const full = s.match(/^(\d+)x(\d+)([+-]\d+)([+-]\d+)$/i);
  if (full) {
    state.width = Number(full[1]);
    state.height = Number(full[2]);
    state.x = Number(full[3]);
    state.y = Number(full[4]);
    return null;
  }
  const wh = s.match(/^(\d+)x(\d+)$/i);
  if (wh) {
    state.width = Number(wh[1]);
    state.height = Number(wh[2]);
    return null;
  }
  const xy = s.match(/^([+-]\d+)([+-]\d+)$/);
  if (xy) {
    state.x = Number(xy[1]);
    state.y = Number(xy[2]);
    return null;
  }
  return {
    line,
    type: 'TclError',
    message: `Невірний формат geometry("${s}"). Використовуй латинську "x", наприклад "200x100+150+100".`
  };
}

function parseProgram(source) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const delimErr = checkDelimiters(lines);
  if (delimErr) return { error: delimErr };

  const meta = {
    hasTkImport: false,
    hasMessageboxImport: false,
    hasWindow: false,
    hasMainloop: false,
    winVar: null,
    bindings: { keyPress: null, click: null },
    junkDetected: JUNK_RE.test(source || '')
  };

  const functions = {};
  const topStatements = [];
  let currentFn = null;

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const raw = lines[i];
    const { code } = stripInlineComment(raw);
    const trimmed = code.trim();
    if (!trimmed) continue;

    const indent = raw.match(/^\s*/)[0].length;
    if (currentFn && indent > 0) {
      currentFn.body.push({ line: lineNum, text: trimmed });
      continue;
    }

    if (currentFn && indent === 0) {
      if (!currentFn.body.length) {
        return { error: { line: currentFn.line, type: 'IndentationError', message: `Функція "${currentFn.name}" порожня або бракує відступу в тілі.` } };
      }
      currentFn = null;
    }

    if (indent > 0 && !currentFn) {
      return { error: { line: lineNum, type: 'IndentationError', message: 'Несподіваний відступ на початку рядка.' } };
    }

    if (/^def\b/.test(trimmed)) {
      const defMatch = trimmed.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:\s*$/);
      if (!defMatch) {
        return {
          error: {
            line: lineNum,
            type: 'SyntaxError',
            message: 'Неправильне оголошення функції def. Перевір дужки та двокрапку ":" в кінці!'
          }
        };
      }
      currentFn = { name: defMatch[1], line: lineNum, body: [] };
      functions[currentFn.name] = currentFn;
      continue;
    }

    topStatements.push({ line: lineNum, text: trimmed });
  }

  if (currentFn && !currentFn.body.length) {
    return { error: { line: currentFn.line, type: 'IndentationError', message: `У функції "${currentFn.name}" немає тіла з відступом.` } };
  }

  return { error: null, meta, functions, topStatements };
}

export function runTkinterProgram(source) {
  const parsed = parseProgram(source);
  if (parsed.error) {
    return {
      ok: false,
      error: parsed.error,
      meta: { hasTkImport: false, hasMessageboxImport: false, hasWindow: false, hasMainloop: false, winVar: null, bindings: { keyPress: null, click: null }, junkDetected: JUNK_RE.test(source || '') },
      initialState: null,
      createSession: () => null
    };
  }

  const { meta, functions, topStatements } = parsed;

  function execStatements(stmts, state, vars) {
    for (const { line, text } of stmts) {
      if (/^from\s+tkinter\s+import\b/.test(text)) {
        if (/^from\s+tkinter\s+import\s*$/.test(text)) {
          return { line, type: 'SyntaxError', message: 'Після import вкажи "*", наприклад: from tkinter import *' };
        }
        meta.hasTkImport = true;
        if (/\bmessagebox\b/.test(text)) meta.hasMessageboxImport = true;
        continue;
      }
      if (/^from\s+tkinter\.messagebox\s+import\b/.test(text)) {
        meta.hasTkImport = true;
        meta.hasMessageboxImport = true;
        continue;
      }
      if (/^import\s+tkinter(\.messagebox)?(\s+as\s+[a-zA-Z_]\w*)?$/.test(text)) {
        meta.hasTkImport = true;
        if (/messagebox/.test(text)) meta.hasMessageboxImport = true;
        continue;
      }
      if (/^import\s+mesagebox/i.test(text)) {
        return { line, type: 'ModuleNotFoundError', message: "Модуль 'mesagebox' не знайдено. Правильно: messagebox." };
      }

      const tkWinMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*(?:(?:tk|tkinter)\.)?Tk\(\s*\)$/);
      if (tkWinMatch) {
        meta.hasWindow = true;
        meta.winVar = tkWinMatch[1];
        continue;
      }

      const winVar = meta.winVar || 'root';

      if (new RegExp(`^${winVar}\\.mainloop\\(\\s*\\)$`).test(text)) {
        meta.hasMainloop = true;
        continue;
      }

      const titleMatch = text.match(new RegExp(`^${winVar}\\.title\\((.*)\\)$`));
      if (titleMatch) {
        const res = evalValueExpr(titleMatch[1], vars, state, line);
        if (res.error) return res.error;
        state.title = String(res.value);
        state.hasExplicitTitle = true;
        continue;
      }

      const geomMatch = text.match(new RegExp(`^${winVar}\\.geometry\\((.*)\\)$`));
      if (geomMatch) {
        const res = evalValueExpr(geomMatch[1], vars, state, line);
        if (res.error) return res.error;
        const gErr = parseGeometrySpec(res.value, state, line);
        if (gErr) return gErr;
        state.hasExplicitGeometry = true;
        continue;
      }

      const bgSubMatch = text.match(new RegExp(`^${winVar}\\[(['"])(?:bg|background)\\1\\]\\s*=\\s*(.+)$`));
      if (bgSubMatch) {
        const res = evalValueExpr(bgSubMatch[2], vars, state, line);
        if (res.error) return res.error;
        state.bg = String(res.value);
        state.hasExplicitBg = true;
        continue;
      }

      const cfgMatch = text.match(new RegExp(`^${winVar}\\.config(?:ure)?\\((.*)\\)$`));
      if (cfgMatch) {
        for (const arg of splitArgs(cfgMatch[1])) {
          const kv = arg.match(/^(bg|background)\s*=\s*(.+)$/);
          if (kv) {
            const res = evalValueExpr(kv[2], vars, state, line);
            if (res.error) return res.error;
            state.bg = String(res.value);
            state.hasExplicitBg = true;
          }
        }
        continue;
      }

      const bindMatch = text.match(new RegExp(`^${winVar}\\.bind\\((.*)\\)$`));
      if (bindMatch) {
        const args = splitArgs(bindMatch[1]);
        if (args.length >= 2) {
          const evRes = evalValueExpr(args[0], vars, state, line);
          if (evRes.error) return evRes.error;
          const ev = String(evRes.value);
          const fnName = args[1].trim();
          if (!functions[fnName]) {
            return { line, type: 'NameError', message: `Функція-обробник '${fnName}' не знайдена.` };
          }
          if (/^<(?:KeyPress|Key)(?:-[^>]+)?>$/i.test(ev)) {
            meta.bindings.keyPress = fnName;
          } else if (/^<Button-1>$/i.test(ev)) {
            meta.bindings.click = fnName;
          }
        }
        continue;
      }

      const mbMatch = text.match(/^(?:(?:tk|tkinter)\.)?(?:messagebox\.)?(showinfo|showwarning|showerror)\((.*)\)$/);
      if (mbMatch) {
        const args = splitArgs(mbMatch[2]);
        const tRes = args[0] ? evalValueExpr(args[0], vars, state, line) : { value: 'Повідомлення' };
        if (tRes.error) return tRes.error;
        const mRes = args[1] ? evalValueExpr(args[1], vars, state, line) : tRes;
        if (mRes.error) return mRes.error;
        state.messageboxes.push({ kind: mbMatch[1], title: String(tRes.value), message: String(mRes.value) });
        continue;
      }

      const assignMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
      if (assignMatch && !text.includes('==')) {
        const res = evalValueExpr(assignMatch[2], vars, state, line);
        if (res.error) return res.error;
        vars[assignMatch[1]] = res.value;
        continue;
      }
    }
    return null;
  }

  function makeInitialState() {
    return {
      title: 'tk',
      bg: 'SystemButtonFace',
      width: 200,
      height: 200,
      x: 0,
      y: 0,
      hasExplicitTitle: false,
      hasExplicitBg: false,
      hasExplicitGeometry: false,
      messageboxes: []
    };
  }

  const initVars = {};
  const initialState = makeInitialState();
  const topErr = execStatements(topStatements, initialState, initVars);
  if (topErr) {
    return { ok: false, error: topErr, meta, initialState: null, createSession: () => null };
  }

  function createSession() {
    let curState = { ...initialState, messageboxes: [...initialState.messageboxes] };
    let curVars = { ...initVars };

    function trigger(kind) {
      const fnName = meta.bindings[kind];
      if (!fnName || !functions[fnName]) {
        return { ok: true, handled: false, state: curState, messageboxes: [], error: null };
      }
      curState = { ...curState, messageboxes: [] };
      const err = execStatements(functions[fnName].body, curState, curVars);
      if (err) return { ok: false, handled: true, state: curState, messageboxes: [], error: err };
      return { ok: true, handled: true, state: curState, messageboxes: [...curState.messageboxes], error: null };
    }

    return {
      getState: () => ({ ...curState, messageboxes: [...curState.messageboxes] }),
      triggerKeyPress: () => trigger('keyPress'),
      triggerClick: () => trigger('click'),
      reset: () => {
        curState = { ...initialState, messageboxes: [...initialState.messageboxes] };
        curVars = { ...initVars };
        return curState;
      }
    };
  }

  return { ok: true, error: null, meta, initialState, createSession };
}
