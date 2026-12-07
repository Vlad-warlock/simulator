import { splitArgs } from '../g7/tk-expr.js';
import { evalWidgetExpr } from './tk-expr-g8.js';

const JUNK_RE = /while\s+True\b|\.destroy\(\)|\.assett\(|os\.system|eval\s*\(|exec\s*\(/i;

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\' && i + 1 < line.length) { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === '#') return { code: line.slice(0, i), unclosedQuote: false };
  }
  return { code: line, unclosedQuote: Boolean(quote) };
}

function checkSyntaxBasics(lines) {
  const errors = [];
  for (let i = 0; i < lines.length; i++) {
    const { code, unclosedQuote } = stripComment(lines[i]);
    if (unclosedQuote) {
      errors.push({ line: i + 1, type: 'SyntaxError', message: 'Незакриті лапки у рядку.' });
      continue;
    }
    let depth = 0;
    let q = null;
    for (let j = 0; j < code.length; j++) {
      const ch = code[j];
      if (q) {
        if (ch === '\\') { j++; continue; }
        if (ch === q) q = null;
        continue;
      }
      if (ch === "'" || ch === '"') { q = ch; continue; }
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') {
        depth--;
        if (depth < 0) {
          errors.push({ line: i + 1, type: 'SyntaxError', message: 'Зайва закриваюча дужка.' });
          break;
        }
      }
    }
    if (depth > 0) {
      errors.push({ line: i + 1, type: 'SyntaxError', message: 'Незакрита дужка.' });
    }
  }
  return errors;
}

function parseProgram(source) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const syntaxErrors = checkSyntaxBasics(lines);
  const topLevel = [];
  const functions = {};
  let activeFn = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const { code } = stripComment(raw);
    const trimmed = code.trim();
    if (!trimmed) continue;

    if (JUNK_RE.test(trimmed)) {
      syntaxErrors.push({
        line: lineNo,
        type: 'SecurityError',
        message: 'Виявлено хибний або небезпечний фрагмент (наприклад assеtt чи while True).'
      });
      continue;
    }

    const indent = raw.length - raw.trimStart().length;
    if (activeFn && indent > 0) {
      if (trimmed !== 'pass') activeFn.body.push({ line: lineNo, text: trimmed });
      continue;
    }
    if (activeFn && indent === 0) activeFn = null;

    const defMatch = trimmed.match(/^def\s+([a-zA-Z_]\w*)\s*\(\s*\)\s*:$/);
    if (defMatch) {
      activeFn = { name: defMatch[1], body: [], line: lineNo };
      functions[activeFn.name] = activeFn;
      continue;
    }
    if (indent > 0 && !activeFn) {
      syntaxErrors.push({ line: lineNo, type: 'IndentationError', message: 'Неочікуваний відступ на початку рядка.' });
      continue;
    }
    topLevel.push({ line: lineNo, text: trimmed });
  }
  return { syntaxErrors, topLevel, functions };
}

function parseWidgetArgs(argStr, ctx, line) {
  const props = {};
  const parts = splitArgs(argStr);
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) {
      if (i === 0 && part === ctx.rootVar) continue;
      return { error: { line, type: 'SyntaxError', message: `Параметр '${part}' передавай у вигляді ключ=значення.` } };
    }
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (key === 'command') {
      if (/\(\s*\)$/.test(rawVal)) {
        return {
          error: {
            line,
            type: 'LogicError',
            message: `Увага: ${part} викликає функцію одразу! Напиши без дужок: command=${rawVal.replace(/\(\s*\)$/, '')}`
          }
        };
      }
      if (!ctx.functions[rawVal]) {
        return { error: { line, type: 'NameError', message: `Функцію '${rawVal}' не знайдено. Опиши def ${rawVal}(): вище.` } };
      }
      props.command = rawVal;
      continue;
    }
    const res = evalWidgetExpr(rawVal, ctx, line);
    if (res.error) return { error: res.error };
    props[key] = res.value;
  }
  return { props };
}

function applyWidgetProp(widget, prop, val) {
  if (prop === 'width') widget.width = Number(val) || widget.width;
  else if (prop === 'bg' || prop === 'background') widget.bg = String(val);
  else if (prop === 'fg' || prop === 'foreground') widget.fg = String(val);
  else if (prop === 'font') widget.font = String(val);
  else if (prop === 'bd' || prop === 'borderwidth') widget.bd = Number(val) || 0;
  else if (prop === 'text') widget.text = String(val);
}

export function runTkWidgetsProgram(source) {
  const parsed = parseProgram(source);
  const errors = [...parsed.syntaxErrors];
  const warnings = [];
  const meta = {
    hasImport: /(?:^|\n)\s*(?:from\s+tkinter\s+import\s+\*|import\s+tkinter(?:\s+as\s+\w+)?)/m.test(source),
    hasTk: /\bTk\s*\(\s*\)/.test(source),
    hasMainloop: /\.mainloop\s*\(\s*\)/.test(source),
    packedOrder: [],
    hasDeleteEnd: false,
    hasInsertCall: false
  };

  function makeContext() {
    return {
      rootVar: 'root',
      window: { width: 400, height: 300, title: 'tk' },
      vars: {},
      widgets: {},
      packed: [],
      functions: parsed.functions
    };
  }

  function execStatement(stmt, ctx) {
    const { line, text } = stmt;
    if (/^(?:from\s+tkinter\s+import|import\s+tkinter)/.test(text)) return null;
    if (/^[a-zA-Z_]\w*\.mainloop\s*\(\s*\)$/.test(text)) return null;

    const tkMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*(?:tk\.)?Tk\s*\(\s*\)$/);
    if (tkMatch) {
      ctx.rootVar = tkMatch[1];
      return null;
    }

    const titleMatch = text.match(/^([a-zA-Z_]\w*)\.title\(([\s\S]*)\)$/);
    if (titleMatch && titleMatch[1] === ctx.rootVar) {
      const res = evalWidgetExpr(titleMatch[2], ctx, line);
      if (res.error) return res.error;
      ctx.window.title = String(res.value);
      return null;
    }

    const geomMatch = text.match(/^([a-zA-Z_]\w*)\.geometry\(([\s\S]*)\)$/);
    if (geomMatch && geomMatch[1] === ctx.rootVar) {
      const res = evalWidgetExpr(geomMatch[2], ctx, line);
      if (res.error) return res.error;
      const m = String(res.value).match(/^(\d+)x(\d+)/i);
      if (!m) return { line, type: 'TclError', message: `Неправильний формат geometry: '${res.value}'. Потрібно "400x300".` };
      ctx.window.width = Math.max(220, Math.min(720, Number(m[1])));
      ctx.window.height = Math.max(180, Math.min(620, Number(m[2])));
      return null;
    }

    const ctorMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*(?:tk\.)?(Label|Entry|Button)\s*\(([\s\S]*)\)$/);
    if (ctorMatch) {
      const [, name, type, argStr] = ctorMatch;
      const parsedArgs = parseWidgetArgs(argStr, ctx, line);
      if (parsedArgs.error) return parsedArgs.error;
      const widget = {
        name,
        type,
        text: '',
        value: '',
        width: type === 'Entry' ? 20 : undefined,
        bg: undefined,
        fg: undefined,
        font: undefined,
        bd: type === 'Entry' ? 2 : undefined,
        command: undefined,
        pady: 4,
        padx: 0,
        packed: false
      };
      for (const [k, v] of Object.entries(parsedArgs.props)) applyWidgetProp(widget, k, v);
      if (parsedArgs.props.command) widget.command = parsedArgs.props.command;
      ctx.widgets[name] = widget;
      return null;
    }

    const packMatch = text.match(/^([a-zA-Z_]\w*)\.pack\(([\s\S]*)\)$/);
    if (packMatch) {
      const w = ctx.widgets[packMatch[1]];
      if (!w) return { line, type: 'NameError', message: `Віджет '${packMatch[1]}' ще не створено.` };
      if (packMatch[2].trim()) {
        const parsedArgs = parseWidgetArgs(packMatch[2], ctx, line);
        if (parsedArgs.error) return parsedArgs.error;
        if (parsedArgs.props.pady !== undefined) w.pady = Number(parsedArgs.props.pady) || 0;
        if (parsedArgs.props.padx !== undefined) w.padx = Number(parsedArgs.props.padx) || 0;
      }
      if (!w.packed) {
        w.packed = true;
        ctx.packed.push(w.name);
        meta.packedOrder.push(w.name);
      }
      return null;
    }

    const insertMatch = text.match(/^([a-zA-Z_]\w*)\.insert\(([\s\S]*)\)$/);
    if (insertMatch) {
      const w = ctx.widgets[insertMatch[1]];
      if (!w || w.type !== 'Entry') return { line, type: 'NameError', message: `Поле '${insertMatch[1]}' не знайдено.` };
      const args = splitArgs(insertMatch[2]);
      if (args.length < 2) {
        return { line, type: 'TypeError', message: `insert() потребує 2 аргументи: ${w.name}.insert(0, 'Текст').` };
      }
      const idxRes = evalWidgetExpr(args[0], ctx, line);
      if (idxRes.error) return idxRes.error;
      const valRes = evalWidgetExpr(args[1], ctx, line);
      if (valRes.error) return valRes.error;
      const strVal = String(valRes.value);
      const pos = idxRes.value === '__END__' ? w.value.length : Math.max(0, Math.min(w.value.length, Number(idxRes.value) || 0));
      w.value = w.value.slice(0, pos) + strVal + w.value.slice(pos);
      meta.hasInsertCall = true;
      return null;
    }

    const delMatch = text.match(/^([a-zA-Z_]\w*)\.delete\(([\s\S]*)\)$/);
    if (delMatch) {
      const w = ctx.widgets[delMatch[1]];
      if (!w || w.type !== 'Entry') return { line, type: 'NameError', message: `Поле '${delMatch[1]}' не знайдено.` };
      const args = splitArgs(delMatch[2]);
      if (args.length === 0) return { line, type: 'TypeError', message: `delete() потребує індекс початку.` };
      const startRes = evalWidgetExpr(args[0], ctx, line);
      if (startRes.error) return startRes.error;
      const start = Math.max(0, Number(startRes.value) || 0);
      if (args.length === 1) {
        w.value = w.value.slice(0, start) + w.value.slice(start + 1);
      } else {
        const endRes = evalWidgetExpr(args[1], ctx, line);
        if (endRes.error) return endRes.error;
        if (endRes.value === '__END__') {
          w.value = w.value.slice(0, start);
          meta.hasDeleteEnd = true;
        } else {
          const end = Math.max(start, Number(endRes.value) || 0);
          w.value = w.value.slice(0, start) + w.value.slice(end);
        }
      }
      return null;
    }

    const subAssign = text.match(/^([a-zA-Z_]\w*)\[\s*(['"])([a-zA-Z_]\w*)\2\s*\]\s*(\+=|=)\s*([\s\S]+)$/);
    if (subAssign) {
      const [, name, , prop, op, rhs] = subAssign;
      const w = ctx.widgets[name];
      if (!w) return { line, type: 'NameError', message: `Віджет '${name}' не знайдено.` };
      const res = evalWidgetExpr(rhs, ctx, line);
      if (res.error) return res.error;
      if (op === '+=' && prop === 'width') w.width = (Number(w.width) || 20) + Number(res.value || 0);
      else applyWidgetProp(w, prop, res.value);
      return null;
    }

    const assignMatch = text.match(/^([a-zA-Z_]\w*)\s*=\s*([\s\S]+)$/);
    if (assignMatch) {
      const [, varName, rhs] = assignMatch;
      const res = evalWidgetExpr(rhs, ctx, line);
      if (res.error) return res.error;
      ctx.vars[varName] = res.value;
      return null;
    }

    return { line, type: 'SyntaxError', message: `Не вдалося виконати рядок: ${text}` };
  }

  const initCtx = makeContext();
  if (errors.length === 0) {
    for (const stmt of parsed.topLevel) {
      const err = execStatement(stmt, initCtx);
      if (err) { errors.push(err); break; }
    }
  }

  if (!meta.hasImport) warnings.push('Додай імпорт: from tkinter import *');
  if (!meta.hasTk) warnings.push('Створи вікно: root = Tk()');

  function snapshot(ctx) {
    return {
      width: ctx.window.width,
      height: ctx.window.height,
      title: ctx.window.title,
      widgets: ctx.packed.map((name) => ({ ...ctx.widgets[name] })),
      allWidgets: Object.fromEntries(Object.entries(ctx.widgets).map(([k, v]) => [k, { ...v }]))
    };
  }

  function createSession() {
    const ctx = makeContext();
    let bootError = null;
    if (errors.length === 0) {
      for (const stmt of parsed.topLevel) {
        const err = execStatement(stmt, ctx);
        if (err) { bootError = err; break; }
      }
    } else {
      bootError = errors[0];
    }

    return {
      bootError,
      getState: () => snapshot(ctx),
      setEntryValue(name, val) {
        if (ctx.widgets[name] && ctx.widgets[name].type === 'Entry') {
          ctx.widgets[name].value = String(val ?? '');
        }
      },
      clickButton(name) {
        if (bootError) return { ok: false, error: bootError, state: snapshot(ctx) };
        const btn = ctx.widgets[name];
        if (!btn || !btn.command) return { ok: true, error: null, state: snapshot(ctx) };
        const fn = ctx.functions[btn.command];
        if (!fn) {
          return {
            ok: false,
            error: { line: 1, type: 'NameError', message: `Функцію '${btn.command}' не знайдено.` },
            state: snapshot(ctx)
          };
        }
        for (const stmt of fn.body) {
          const err = execStatement(stmt, ctx);
          if (err) return { ok: false, error: err, state: snapshot(ctx) };
        }
        return { ok: true, error: null, state: snapshot(ctx) };
      }
    };
  }

  return { ok: errors.length === 0, errors, warnings, meta, createSession };
}
