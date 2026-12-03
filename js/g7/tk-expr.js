const COLOR_MAP = {
  gray: '#808080',
  grey: '#808080',
  blue: '#2563eb',
  red: '#dc2626',
  green: '#16a34a',
  yellow: '#eab308',
  white: '#ffffff',
  black: '#0f172a',
  orange: '#ea580c',
  purple: '#9333ea',
  pink: '#ec4899',
  cyan: '#06b6d4',
  lightblue: '#93c5fd',
  lightgray: '#d1d5db',
  lightgrey: '#d1d5db'
};

export function normalizeTkColor(raw) {
  if (!raw) return '';
  const clean = String(raw).trim().toLowerCase();
  return clean === 'grey' ? 'gray' : clean;
}

export function toCssColor(raw) {
  const norm = normalizeTkColor(raw);
  if (!norm) return '#e2e8f0';
  if (COLOR_MAP[norm]) return COLOR_MAP[norm];
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(norm)) return norm;
  if (/^[a-z]+$/i.test(norm)) return norm;
  return '#e2e8f0';
}

export function splitArgs(argStr) {
  const args = [];
  let cur = '';
  let quote = null;
  let depth = 0;
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < argStr.length) { cur += argStr[++i]; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') { depth++; cur += ch; continue; }
    if (ch === ')' || ch === ']' || ch === '}') { depth--; cur += ch; continue; }
    if (ch === ',' && depth === 0) {
      args.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) args.push(cur.trim());
  return args;
}

function evalNumExpr(expr, vars, winState) {
  const s = expr.trim();
  if (/^-?\d+$/.test(s)) return Number(s);
  const resolved = s
    .replace(/\b[a-zA-Z_]\w*\.(winfo_width|winfo_height|winfo_x|winfo_y)\(\)/g, (_, fn) => {
      if (fn === 'winfo_width') return String(winState.width);
      if (fn === 'winfo_height') return String(winState.height);
      if (fn === 'winfo_x') return String(winState.x);
      return String(winState.y);
    })
    .replace(/\b([a-zA-Z_]\w*)\b/g, (id) => (vars[id] !== undefined && typeof vars[id] === 'number' ? String(vars[id]) : id));

  if (!/^[\d\s+\-*/()]+$/.test(resolved)) return null;
  const tokens = resolved.match(/\d+|[+\-*/()]/g);
  if (!tokens) return null;
  let pos = 0;
  function parseExpr() {
    let left = parseTerm();
    while (tokens[pos] === '+' || tokens[pos] === '-') {
      const op = tokens[pos++];
      const right = parseTerm();
      if (left === null || right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }
  function parseTerm() {
    let left = parseFactor();
    while (tokens[pos] === '*' || tokens[pos] === '/') {
      const op = tokens[pos++];
      const right = parseFactor();
      if (left === null || right === null || (op === '/' && right === 0)) return null;
      left = op === '*' ? left * right : Math.trunc(left / right);
    }
    return left;
  }
  function parseFactor() {
    if (tokens[pos] === '-') { pos++; const v = parseFactor(); return v === null ? null : -v; }
    if (tokens[pos] === '(') {
      pos++;
      const v = parseExpr();
      if (tokens[pos] !== ')') return null;
      pos++;
      return v;
    }
    if (/^\d+$/.test(tokens[pos] || '')) return Number(tokens[pos++]);
    return null;
  }
  const val = parseExpr();
  return pos === tokens.length ? val : null;
}

export function evalValueExpr(raw, vars, winState, line) {
  const s = raw.trim();
  if (!s) return { error: { line, type: 'SyntaxError', message: 'Порожній вираз.' } };

  const fMatch = s.match(/^f(["'])([\s\S]*)\1$/);
  if (fMatch) {
    const out = fMatch[2].replace(/\{([^}]+)\}/g, (_, inner) => {
      const res = evalValueExpr(inner, vars, winState, line);
      return res.error ? `{${inner}}` : String(res.value);
    });
    return { value: out };
  }

  const strMatch = s.match(/^(['"])([\s\S]*)\1$/);
  if (strMatch && !s.slice(1, -1).includes(strMatch[1])) {
    return { value: strMatch[2] };
  }

  const strCall = s.match(/^str\(([\s\S]+)\)$/);
  if (strCall) {
    const inner = evalValueExpr(strCall[1], vars, winState, line);
    return inner.error ? inner : { value: String(inner.value) };
  }

  if (s.includes('+') && /['"]/.test(s)) {
    const parts = [];
    let cur = '';
    let q = null;
    let d = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) { cur += ch; if (ch === q) q = null; continue; }
      if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
      if (ch === '(') d++;
      else if (ch === ')') d--;
      if (ch === '+' && d === 0) { parts.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    if (parts.length > 1) {
      let acc = '';
      for (const p of parts) {
        const res = evalValueExpr(p, vars, winState, line);
        if (res.error) return res;
        acc += String(res.value);
      }
      return { value: acc };
    }
  }

  const num = evalNumExpr(s, vars, winState);
  if (num !== null) return { value: num };

  if (/^[a-zA-Z_]\w*$/.test(s)) {
    if (vars[s] !== undefined) return { value: vars[s] };
    return {
      error: {
        line,
        type: 'NameError',
        message: `Ім'я '${s}' не визначене. Якщо це текст або колір (напр. '${s}'), візьми його в лапки!`
      }
    };
  }
  return { value: s };
}
