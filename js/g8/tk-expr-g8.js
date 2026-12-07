export function tokenizeExpr(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === "'" || ch === '"') {
      const q = ch;
      let val = '';
      i++;
      while (i < expr.length && expr[i] !== q) {
        if (expr[i] === '\\' && i + 1 < expr.length) { val += expr[++i]; i++; continue; }
        val += expr[i++];
      }
      if (i >= expr.length) throw { type: 'SyntaxError', message: 'Незакриті лапки у виразі.' };
      i++;
      tokens.push({ kind: 'str', value: val });
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(expr[i + 1] || ''))) {
      let num = '';
      while (i < expr.length && /[\d.]/.test(expr[i])) num += expr[i++];
      if ((num.match(/\./g) || []).length > 1) throw { type: 'SyntaxError', message: `Некоректне число: ${num}` };
      tokens.push({ kind: 'num', value: Number(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) id += expr[i++];
      tokens.push({ kind: 'id', value: id });
      continue;
    }
    if (expr.slice(i, i + 2) === '**') {
      tokens.push({ kind: 'op', value: '**' });
      i += 2;
      continue;
    }
    if ('+-*/().,'.includes(ch)) {
      tokens.push({ kind: 'op', value: ch });
      i++;
      continue;
    }
    throw { type: 'SyntaxError', message: `Невідомий символ у виразі: ${ch}` };
  }
  return tokens;
}

export function evalWidgetExpr(raw, ctx, line) {
  const tokens = tokenizeExpr(raw.trim());
  let pos = 0;
  const peek = () => tokens[pos] || null;
  const consume = () => tokens[pos++];

  function parseAdd() {
    let left = parseMul();
    while (peek()?.kind === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMul();
      if (op === '+') {
        if (typeof left === 'string' && typeof right === 'string') left = left + right;
        else if (typeof left === 'number' && typeof right === 'number') left = left + right;
        else throw { type: 'TypeError', message: 'Не можна додавати число і рядок без str().' };
      } else {
        if (typeof left !== 'number' || typeof right !== 'number') {
          throw { type: 'TypeError', message: 'Віднімати можна лише числа (використай float()).' };
        }
        left = left - right;
      }
    }
    return left;
  }

  function parseMul() {
    let left = parseUnary();
    while (peek()?.kind === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parseUnary();
      if (typeof left !== 'number' || typeof right !== 'number') {
        throw {
          type: 'TypeError',
          message: 'Не можна множити або ділити текст! Перетвори введене значення через float(entry.get()).'
        };
      }
      if (op === '/' && right === 0) throw { type: 'ZeroDivisionError', message: 'Ділення на нуль неможливе.' };
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.kind === 'op' && (peek().value === '-' || peek().value === '+')) {
      const op = consume().value;
      const v = parseUnary();
      if (typeof v !== 'number') throw { type: 'TypeError', message: 'Унарний знак можна ставити лише перед числом.' };
      return op === '-' ? -v : v;
    }
    return parsePow();
  }

  function parsePow() {
    const base = parsePrimary();
    if (peek()?.kind === 'op' && peek().value === '**') {
      consume();
      const exp = parseUnary();
      if (typeof base !== 'number' || typeof exp !== 'number') {
        throw {
          type: 'TypeError',
          message: 'Не можна підносити текст до степеня! Використай float(entry1.get()).'
        };
      }
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseArgList() {
    const args = [];
    if (peek()?.kind === 'op' && peek().value === ')') {
      consume();
      return args;
    }
    while (pos < tokens.length) {
      args.push(parseAdd());
      if (peek()?.kind === 'op' && peek().value === ',') { consume(); continue; }
      if (peek()?.kind === 'op' && peek().value === ')') { consume(); return args; }
      throw { type: 'SyntaxError', message: 'Очікувалась кома або закриваюча дужка у виклику функції.' };
    }
    throw { type: 'SyntaxError', message: 'Незакрита дужка у виклику функції.' };
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw { type: 'SyntaxError', message: 'Несподіваний кінець виразу.' };
    if (tok.kind === 'num' || tok.kind === 'str') { consume(); return tok.value; }
    if (tok.kind === 'op' && tok.value === '(') {
      consume();
      const inner = parseAdd();
      if (peek()?.kind !== 'op' || peek().value !== ')') throw { type: 'SyntaxError', message: 'Очікувалась закриваюча дужка.' };
      consume();
      return inner;
    }
    if (tok.kind === 'id') {
      const name = consume().value;
      if (peek()?.kind === 'op' && peek().value === '.') {
        consume();
        const methodTok = consume();
        if (!methodTok || methodTok.kind !== 'id') throw { type: 'SyntaxError', message: 'Очікувалась назва методу після крапки.' };
        if (peek()?.kind !== 'op' || peek().value !== '(') throw { type: 'SyntaxError', message: `Виклик ${name}.${methodTok.value}() потребує дужок.` };
        consume();
        parseArgList();
        if (methodTok.value === 'get') {
          const w = ctx.widgets[name];
          if (!w || w.type !== 'Entry') throw { type: 'NameError', message: `Поле '${name}' не знайдено.` };
          return w.value;
        }
        throw { type: 'AttributeError', message: `Невідомий метод '${methodTok.value}' у виразі.` };
      }
      if (peek()?.kind === 'op' && peek().value === '(') {
        consume();
        const args = parseArgList();
        if (name === 'float') {
          const rawVal = String(args[0] ?? '').trim().replace(',', '.');
          if (!rawVal || Number.isNaN(Number(rawVal))) {
            throw { type: 'ValueError', message: `Неможливо перетворити '${args[0] ?? ''}' у число float(). Введи число в поле!` };
          }
          return Number(rawVal);
        }
        if (name === 'int') {
          const rawVal = String(args[0] ?? '').trim();
          const parsed = Number.parseInt(rawVal, 10);
          if (Number.isNaN(parsed)) throw { type: 'ValueError', message: `Неможливо перетворити '${args[0] ?? ''}' у int().` };
          return parsed;
        }
        if (name === 'str') {
          const val = args[0] ?? '';
          if (typeof val === 'number') return String(Number(val.toPrecision(12)));
          return String(val);
        }
        if (name === 'round') {
          const num = Number(args[0]);
          const digits = Number(args[1] || 0);
          return Number(num.toFixed(Math.max(0, Math.min(8, digits))));
        }
        throw { type: 'NameError', message: `Функція '${name}' не підтримується у цьому тренажері.` };
      }
      if (name === 'END') return '__END__';
      if (Object.prototype.hasOwnProperty.call(ctx.vars, name)) return ctx.vars[name];
      if (ctx.functions[name]) return { __fnRef: name };
      throw {
        type: 'NameError',
        message: `Ім'я '${name}' не визначене. Якщо це текст або колір, візьми '${name}' у лапки!`
      };
    }
    throw { type: 'SyntaxError', message: 'Неочікуваний елемент у виразі.' };
  }

  try {
    const val = parseAdd();
    if (pos < tokens.length) throw { type: 'SyntaxError', message: 'Зайві символи в кінці виразу.' };
    return { value: val };
  } catch (err) {
    return { error: { line, type: err.type || 'Error', message: err.message || 'Помилка у виразі.' } };
  }
}
