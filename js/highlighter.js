import { escapeHtml } from './utils.js';

function highlightHtml(code) {
  const escaped = escapeHtml(code);
  return escaped
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="hl-com">$1</span>')
    .replace(/(&lt;\/?)([a-zA-Z0-9-]+)([\s\S]*?)(\/?&gt;)/g, (_, open, tag, attrs, close) => {
      const styledAttrs = attrs.replace(
        /\b([a-zA-Z-:]+)(=)(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g,
        '<span class="hl-attr">$1</span><span class="hl-pun">$2</span><span class="hl-str">$3</span>'
      );
      return `<span class="hl-pun">${open}</span><span class="hl-tag">${tag}</span>${styledAttrs}<span class="hl-pun">${close}</span>`;
    });
}

function highlightCss(code) {
  const escaped = escapeHtml(code);
  return escaped
    .replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="hl-com">$1</span>')
    .replace(/([a-zA-Z-]+)(\s*:\s*)([^;{}]+)(;?)/g,
      '<span class="hl-attr">$1</span><span class="hl-pun">$2</span><span class="hl-str">$3</span><span class="hl-pun">$4</span>')
    .replace(/(^|\n)([^{}\n]+)(\s*\{)/g,
      '$1<span class="hl-tag">$2</span><span class="hl-pun">$3</span>');
}

function highlightJs(code) {
  const escaped = escapeHtml(code);
  const tokens = [];
  const mask = (cls, match) => {
    const id = `__HL_${tokens.length}__`;
    tokens.push(`<span class="${cls}">${match}</span>`);
    return id;
  };

  let out = escaped
    .replace(/(\/\/[^\n]*)/g, (m) => mask('hl-com', m))
    .replace(/(&#39;[^&#\n]*?&#39;|&quot;[^&\n]*?&quot;|`[^`]*?`)/g, (m) => mask('hl-str', m))
    .replace(/\b(const|let|var|function|return|if|else|try|catch|new|async|await|true|false|null)\b/g,
      '<span class="hl-kw">$1</span>')
    .replace(/\b(document|window|localStorage|fetch|console)\b/g,
      '<span class="hl-tag">$1</span>')
    .replace(/\b([a-zA-Z_$][\w$]*)(?=\s*\()/g,
      '<span class="hl-fn">$1</span>');

  tokens.forEach((html, i) => {
    out = out.replace(`__HL_${i}__`, html);
  });
  return out;
}

function highlightPython(code) {
  const escaped = escapeHtml(code);
  const tokens = [];
  const mask = (cls, match) => {
    const id = `__HL_${tokens.length}__`;
    tokens.push(`<span class="${cls}">${match}</span>`);
    return id;
  };

  let out = escaped
    .replace(
      /(&#39;(?:(?!&#39;)[^\n])*?&#39;|&quot;(?:(?!&quot;)[^\n])*?&quot;)|((?<!&)#[^\n]*)/g,
      (_, str, com) => (str ? mask('hl-str', str) : mask('hl-com', com))
    )
    .replace(/\b(from|import|def|return|if|elif|else|for|while|in|True|False|None|and|or|not|as|pass)\b/g,
      '<span class="hl-kw">$1</span>')
    .replace(/\b(Tk|Entry|Label|Button|END|messagebox|tkinter|print|input|int|str|float|round|len)\b/g,
      '<span class="hl-tag">$1</span>')
    .replace(/\b([a-zA-Z_][\w]*)(?=\s*\()/g,
      '<span class="hl-fn">$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="hl-attr">$1</span>');

  tokens.forEach((html, i) => {
    out = out.replace(`__HL_${i}__`, html);
  });
  return out;
}

export function highlightCode(code, lang) {
  if (!code) return '\n';
  if (lang === 'css') return highlightCss(code) + '\n';
  if (lang === 'js') return highlightJs(code) + '\n';
  if (lang === 'py' || lang === 'python') return highlightPython(code) + '\n';
  return highlightHtml(code) + '\n';
}
