import { splitArgs } from './tk-expr.js';

function stripComment(line) {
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

function findTopLevelOp(expr, ops) {
  let quote = null;
  let depth = 0;
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === ')' || ch === ']' || ch === '}') { depth++; continue; }
    if (ch === '(' || ch === '[' || ch === '{') { depth--; continue; }
    if (depth !== 0) continue;

    for (const op of ops) {
      const len = op.length;
      if (i - len + 1 < 0) continue;
      const slice = expr.slice(i - len + 1, i + 1);
      if (slice !== op) continue;
      if (/^[a-z]+$/.test(op)) {
        const before = expr[i - len] || ' ';
        const after = expr[i + 1] || ' ';
        if (/\w/.test(before) || /\w/.test(after)) continue;
      }
      if ((op === '+' || op === '-') && i === 0) continue;
      if ((op === '+' || op === '-') && /[+\-*/%(,=<>!]\s*$/.test(expr.slice(0, i))) continue;
      if ((op === '<' || op === '>') && expr[i + 1] === '=') continue;
      if ((op === '/' || op === '*') && expr[i - 1] === op) continue;
      return { idx: i - len + 1, op };
    }
  }
  return null;
}

function formatPyVal(v) {
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (v === null || v === undefined) return 'None';
  return String(v);
}

function evalExpr(raw, env, ctx, line) {
  const s = raw.trim();
  if (!s) return { error: { line, type: 'SyntaxError', message: 'Порожній вираз.' } };

  if (s.startsWith('(') && s.endsWith(')')) {
    let d = 0;
    let q = null;
    let wrapsAll = true;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) { if (ch === q && s[i - 1] !== '\\') q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; continue; }
      if (ch === '(') d++;
      else if (ch === ')') d--;
      if (d === 0 && i < s.length - 1) { wrapsAll = false; break; }
    }
    if (wrapsAll) return evalExpr(s.slice(1, -1), env, ctx, line);
  }

  const orHit = findTopLevelOp(s, ['or']);
  if (orHit) {
    const l = evalExpr(s.slice(0, orHit.idx), env, ctx, line);
    if (l.error) return l;
    return l.value ? l : evalExpr(s.slice(orHit.idx + 2), env, ctx, line);
  }
  const andHit = findTopLevelOp(s, ['and']);
  if (andHit) {
    const l = evalExpr(s.slice(0, andHit.idx), env, ctx, line);
    if (l.error) return l;
    return !l.value ? l : evalExpr(s.slice(andHit.idx + 3), env, ctx, line);
  }
  if (/^not\s+/.test(s)) {
    const inner = evalExpr(s.slice(3), env, ctx, line);
    return inner.error ? inner : { value: !inner.value };
  }

  const cmpHit = findTopLevelOp(s, ['==', '!=', '<=', '>=', '<', '>']);
  if (cmpHit) {
    const l = evalExpr(s.slice(0, cmpHit.idx), env, ctx, line);
    if (l.error) return l;
    const r = evalExpr(s.slice(cmpHit.idx + cmpHit.op.length), env, ctx, line);
    if (r.error) return r;
    const lv = l.value;
    const rv = r.value;
    const map = { '==': lv === rv, '!=': lv !== rv, '<': lv < rv, '<=': lv <= rv, '>': lv > rv, '>=': lv >= rv };
    return { value: map[cmpHit.op] };
  }

  const addHit = findTopLevelOp(s, ['+', '-']);
  if (addHit) {
    const l = evalExpr(s.slice(0, addHit.idx), env, ctx, line);
    if (l.error) return l;
    const r = evalExpr(s.slice(addHit.idx + 1), env, ctx, line);
    if (r.error) return r;
    if (addHit.op === '+') {
      if (typeof l.value === 'string' && typeof r.value === 'string') return { value: l.value + r.value };
      if (typeof l.value === 'number' && typeof r.value === 'number') return { value: l.value + r.value };
      return { error: { line, type: 'TypeError', message: 'Не можна додавати рядок і число напряму — використай str() або int().' } };
    }
    return { value: Number(l.value) - Number(r.value) };
  }

  const mulHit = findTopLevelOp(s, ['//', '*', '/', '%']);
  if (mulHit) {
    const l = evalExpr(s.slice(0, mulHit.idx), env, ctx, line);
    if (l.error) return l;
    const r = evalExpr(s.slice(mulHit.idx + mulHit.op.length), env, ctx, line);
    if (r.error) return r;
    if ((mulHit.op === '/' || mulHit.op === '//' || mulHit.op === '%') && Number(r.value) === 0) {
      return { error: { line, type: 'ZeroDivisionError', message: 'Ділення на нуль неможливе!' } };
    }
    if (mulHit.op === '*') {
      if (typeof l.value === 'string' && typeof r.value === 'number') return { value: l.value.repeat(Math.max(0, Math.floor(r.value))) };
      return { value: Number(l.value) * Number(r.value) };
    }
    if (mulHit.op === '/') return { value: Number(l.value) / Number(r.value) };
    if (mulHit.op === '//') return { value: Math.floor(Number(l.value) / Number(r.value)) };
    return { value: Number(l.value) % Number(r.value) };
  }

  if (s.startsWith('-')) {
    const inner = evalExpr(s.slice(1), env, ctx, line);
    return inner.error ? inner : { value: -Number(inner.value) };
  }

  if (s === 'True') return { value: true };
  if (s === 'False') return { value: false };
  if (s === 'None') return { value: null };
  if (/^\d+\.\d+$/.test(s)) return { value: Number(s) };
  if (/^\d+$/.test(s)) return { value: Number(s) };

  const fMatch = s.match(/^f(["'])([\s\S]*)\1$/);
  if (fMatch) {
    let err = null;
    const out = fMatch[2].replace(/\{([^}]+)\}/g, (_, inner) => {
      const res = evalExpr(inner, env, ctx, line);
      if (res.error) { err = res.error; return ''; }
      return formatPyVal(res.value);
    });
    return err ? { error: err } : { value: out };
  }

  const strMatch = s.match(/^(['"])([\s\S]*)\1$/);
  if (strMatch) return { value: strMatch[2] };

  const callMatch = s.match(/^([a-zA-Z_]\w*)\(([\s\S]*)\)$/);
  if (callMatch) {
    const fnName = callMatch[1];
    const rawArgs = splitArgs(callMatch[2]);
    const vals = [];
    for (const a of rawArgs) {
      const r = evalExpr(a, env, ctx, line);
      if (r.error) return r;
      vals.push(r.value);
    }
    if (fnName === 'input') {
      const prompt = vals[0] !== undefined ? String(vals[0]) : '';
      const provided = ctx.inputs[ctx.inputIdx++] ?? '';
      ctx.output.push(prompt ? `${prompt}${provided}` : String(provided));
      return { value: String(provided) };
    }
    if (fnName === 'int') {
      const n = parseInt(String(vals[0] ?? ''), 10);
      if (Number.isNaN(n)) return { error: { line, type: 'ValueError', message: `Не вдалося перетворити "${vals[0]}" на ціле число int().` } };
      return { value: n };
    }
    if (fnName === 'float') {
      const n = Number(String(vals[0] ?? '').replace(',', '.'));
      if (Number.isNaN(n)) return { error: { line, type: 'ValueError', message: `Не вдалося перетворити "${vals[0]}" на дробове число float().` } };
      return { value: n };
    }
    if (fnName === 'str') return { value: formatPyVal(vals[0]) };
    if (fnName === 'len') return { value: String(vals[0] ?? '').length };
    if (fnName === 'abs') return { value: Math.abs(Number(vals[0] ?? 0)) };
    if (fnName === 'type') {
      const v = vals[0];
      if (typeof v === 'boolean') return { value: "<class 'bool'>" };
      if (typeof v === 'number') return { value: Number.isInteger(v) ? "<class 'int'>" : "<class 'float'>" };
      if (typeof v === 'string') return { value: "<class 'str'>" };
      return { value: "<class 'NoneType'>" };
    }
    if (fnName === 'print') {
      ctx.output.push(vals.map(formatPyVal).join(' '));
      return { value: null };
    }
    const userFn = ctx.funcs[fnName];
    if (userFn) {
      if (ctx.depth > 25) return { error: { line, type: 'RecursionError', message: 'Занадто глибокий виклик функції.' } };
      const localEnv = { ...env };
      userFn.params.forEach((p, idx) => { localEnv[p] = vals[idx]; });
      ctx.depth++;
      const res = execBlock(userFn.body, localEnv, ctx);
      ctx.depth--;
      if (res.error) return { error: res.error };
      return { value: res.returned ? res.returnValue : null };
    }
    return { error: { line, type: 'NameError', message: `Функція '${fnName}' не визначена.` } };
  }

  if (/^[a-zA-Z_]\w*$/.test(s)) {
    if (s in env) return { value: env[s] };
    return { error: { line, type: 'NameError', message: `Змінна '${s}' не визначена. Можливо, текст треба взяти в лапки?` } };
  }

  return { error: { line, type: 'SyntaxError', message: `Не вдалося розібрати вираз: ${s}` } };
}

function parseBlock(rawLines, startIdx, baseIndent) {
  const nodes = [];
  let i = startIdx;
  while (i < rawLines.length) {
    const item = rawLines[i];
    if (item.indent < baseIndent) break;
    if (item.indent > baseIndent) {
      return { error: { line: item.line, type: 'IndentationError', message: 'Несподіваний відступ.' } };
    }
    const t = item.text;
    if (/^(def|if|elif|else)\b/.test(t)) {
      if (!t.endsWith(':')) {
        return { error: { line: item.line, type: 'SyntaxError', message: `У кінці рядка "${t}" бракує двокрапки ":"!` } };
      }
      const next = rawLines[i + 1];
      if (!next || next.indent <= baseIndent) {
        return { error: { line: item.line, type: 'IndentationError', message: 'Після двокрапки ":" потрібен блок коду з відступом (4 пробіли).' } };
      }
      const child = parseBlock(rawLines, i + 1, next.indent);
      if (child.error) return child;
      nodes.push({ kind: 'block', header: t, line: item.line, body: child.nodes });
      i = child.nextIdx;
    } else {
      nodes.push({ kind: 'stmt', text: t, line: item.line });
      i++;
    }
  }
  return { nodes, nextIdx: i };
}

function execBlock(nodes, env, ctx) {
  let i = 0;
  while (i < nodes.length) {
    const node = nodes[i];
    if (node.kind === 'block' && /^def\b/.test(node.header)) {
      const m = node.header.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:$/);
      if (!m) return { error: { line: node.line, type: 'SyntaxError', message: 'Невірний запис def.' } };
      const params = m[2].trim() ? m[2].split(',').map((p) => p.trim()).filter(Boolean) : [];
      ctx.funcs[m[1]] = { params, body: node.body };
      i++;
      continue;
    }
    if (node.kind === 'block' && /^(elif|else)\b/.test(node.header)) {
      return { error: { line: node.line, type: 'SyntaxError', message: 'Оператор elif/else не може йти без попереднього if.' } };
    }
    if (node.kind === 'block' && /^if\b/.test(node.header)) {
      const chain = [node];
      let j = i + 1;
      while (j < nodes.length && nodes[j].kind === 'block' && /^(elif|else)\b/.test(nodes[j].header)) {
        chain.push(nodes[j++]);
      }
      for (const branch of chain) {
        let take = false;
        if (/^else\s*:$/.test(branch.header)) {
          take = true;
        } else {
          const condStr = branch.header.replace(/^(?:if|elif)\s+/, '').slice(0, -1);
          const cond = evalExpr(condStr, env, ctx, branch.line);
          if (cond.error) return { error: cond.error };
          take = Boolean(cond.value);
        }
        if (take) {
          const sub = execBlock(branch.body, env, ctx);
          if (sub.error || sub.returned) return sub;
          break;
        }
      }
      i = j;
      continue;
    }
    if (node.kind === 'stmt') {
      const t = node.text;
      if (/^pass$/.test(t)) { i++; continue; }
      if (/^return\b/.test(t)) {
        const exprStr = t.replace(/^return\s*/, '');
        if (!exprStr) return { returned: true, returnValue: null };
        const r = evalExpr(exprStr, env, ctx, node.line);
        if (r.error) return { error: r.error };
        return { returned: true, returnValue: r.value };
      }
      const assign = t.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
      if (assign && !t.startsWith('==') && !/^[a-zA-Z_]\w*\s*==/.test(t)) {
        const r = evalExpr(assign[2], env, ctx, node.line);
        if (r.error) return { error: r.error };
        env[assign[1]] = r.value;
        i++;
        continue;
      }
      const r = evalExpr(t, env, ctx, node.line);
      if (r.error) return { error: r.error };
    }
    i++;
  }
  return { returned: false, returnValue: null };
}

export function runConsolePython(source, inputs = []) {
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const rawLines = [];
  for (let i = 0; i < lines.length; i++) {
    const { code, unclosedQuote } = stripComment(lines[i]);
    if (unclosedQuote) {
      return { ok: false, output: [], vars: {}, funcs: {}, error: { line: i + 1, type: 'SyntaxError', message: 'Незакриті лапки в рядку.' } };
    }
    const trimmed = code.trim();
    if (!trimmed) continue;
    rawLines.push({ line: i + 1, indent: code.match(/^\s*/)[0].length, text: trimmed });
  }

  const parsed = parseBlock(rawLines, 0, 0);
  if (parsed.error) {
    return { ok: false, output: [], vars: {}, funcs: {}, error: parsed.error };
  }

  const env = {};
  const ctx = { output: [], inputs: [...inputs], inputIdx: 0, funcs: {}, depth: 0 };
  const execRes = execBlock(parsed.nodes, env, ctx);
  if (execRes.error) {
    return { ok: false, output: ctx.output, vars: env, funcs: ctx.funcs, error: execRes.error };
  }
  return { ok: true, output: ctx.output, vars: env, funcs: ctx.funcs, error: null };
}
