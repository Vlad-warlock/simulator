import { escapeHtml } from '../utils.js';
import { toCssColor } from '../g7/tk-expr.js';
import { runTkWidgetsProgram } from './tk-widgets-runtime.js';

function parseTkFont(fontStr) {
  if (!fontStr) return {};
  const parts = String(fontStr).trim().split(/\s+/);
  const family = parts[0] || 'Segoe UI';
  const sizeNum = Number(parts.find((p) => /^\d+$/.test(p)));
  const bold = parts.some((p) => p.toLowerCase() === 'bold');
  return {
    fontFamily: `${family}, sans-serif`,
    fontSize: Number.isFinite(sizeNum) && sizeNum > 0 ? `${Math.min(22, Math.max(11, sizeNum))}px` : undefined,
    fontWeight: bold ? '700' : undefined
  };
}

export function createTkWidgetsPreview({ stageEl, consoleEl, statusEl, getCode, onButtonRun }) {
  let activeSession = null;
  let widgetInputs = new Map();
  let widgetLabels = new Map();

  function setConsole(type, message) {
    if (!consoleEl) return;
    consoleEl.className = `tk8-console tk8-console-${type}`;
    consoleEl.textContent = message;
  }

  function syncDomFromState(state) {
    for (const w of state.widgets || []) {
      if (w.type === 'Entry') {
        const inputEl = widgetInputs.get(w.name);
        if (inputEl && inputEl.value !== w.value) inputEl.value = w.value;
        if (inputEl) {
          if (w.bg) inputEl.style.background = toCssColor(w.bg);
          if (w.fg) inputEl.style.color = toCssColor(w.fg);
          if (w.width) inputEl.style.width = `${Math.max(90, Math.min(280, Number(w.width) * 10))}px`;
          const f = parseTkFont(w.font);
          if (f.fontFamily) inputEl.style.fontFamily = f.fontFamily;
          if (f.fontSize) inputEl.style.fontSize = f.fontSize;
        }
      } else if (w.type === 'Label') {
        const lblEl = widgetLabels.get(w.name);
        if (lblEl) lblEl.textContent = w.text || '';
      }
    }
  }

  function render() {
    const code = getCode();
    const runtime = runTkWidgetsProgram(code);
    activeSession = runtime.createSession();
    const state = activeSession.getState();

    widgetInputs = new Map();
    widgetLabels = new Map();

    if (statusEl) {
      statusEl.textContent = `${state.width}×${state.height} · Віджетів: ${state.widgets.length}`;
    }

    if (!runtime.ok && runtime.errors.length > 0) {
      const err = runtime.errors[0];
      setConsole('err', `Рядок ${err.line} (${err.type}): ${err.message}`);
    } else if (runtime.warnings.length > 0) {
      setConsole('warn', runtime.warnings[0]);
    } else if (state.widgets.length === 0) {
      setConsole('info', 'Додай віджети Entry / Label / Button і виклич .pack(), щоб побачити їх у вікні.');
    } else {
      setConsole('ok', 'Програма зібрана. Можеш вводити числа в поля й натискати кнопку!');
    }

    stageEl.innerHTML = '';
    const win = document.createElement('div');
    win.className = 'tk8-window';
    win.style.maxWidth = `${Math.max(250, Math.min(390, state.width))}px`;

    const titlebar = document.createElement('div');
    titlebar.className = 'tk8-titlebar';
    titlebar.innerHTML = `
      <span class="tk8-title-text">🪶 ${escapeHtml(state.title || 'Tkinter App')}</span>
      <span class="tk8-win-btns" aria-hidden="true"><span>_</span><span>□</span><span>×</span></span>
    `;
    win.appendChild(titlebar);

    const body = document.createElement('div');
    body.className = 'tk8-win-body';

    if (state.widgets.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tk8-empty';
      empty.textContent = 'Вікно Tkinter порожнє';
      body.appendChild(empty);
    }

    for (const w of state.widgets) {
      const wrap = document.createElement('div');
      wrap.className = 'tk8-widget-row';
      const padY = Math.min(12, Math.max(2, Math.round((Number(w.pady) || 4) * 0.55)));
      wrap.style.margin = `${padY}px 0`;

      if (w.type === 'Label') {
        const lbl = document.createElement('div');
        lbl.className = 'tk8-w-label';
        lbl.textContent = w.text || '';
        if (w.bg) lbl.style.background = toCssColor(w.bg);
        if (w.fg) lbl.style.color = toCssColor(w.fg);
        const f = parseTkFont(w.font);
        if (f.fontFamily) lbl.style.fontFamily = f.fontFamily;
        if (f.fontSize) lbl.style.fontSize = f.fontSize;
        widgetLabels.set(w.name, lbl);
        wrap.appendChild(lbl);
      } else if (w.type === 'Entry') {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'tk8-w-entry';
        inp.value = w.value || '';
        inp.setAttribute('aria-label', w.name);
        inp.placeholder = w.name;
        const wPx = Math.max(110, Math.min(280, (Number(w.width) || 20) * 10));
        inp.style.width = `${wPx}px`;
        if (w.bg) inp.style.background = toCssColor(w.bg);
        if (w.fg) inp.style.color = toCssColor(w.fg);
        if (w.bd !== undefined) inp.style.borderWidth = `${Math.max(1, Math.min(4, Number(w.bd)))}px`;
        const f = parseTkFont(w.font);
        if (f.fontFamily) inp.style.fontFamily = f.fontFamily;
        if (f.fontSize) inp.style.fontSize = f.fontSize;

        inp.addEventListener('input', () => {
          activeSession?.setEntryValue(w.name, inp.value);
        });
        widgetInputs.set(w.name, inp);
        wrap.appendChild(inp);
      } else if (w.type === 'Button') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tk8-w-button';
        btn.textContent = w.text || 'Button';
        if (w.bg) btn.style.background = toCssColor(w.bg);
        if (w.fg) btn.style.color = toCssColor(w.fg);
        if (w.width) btn.style.minWidth = `${Math.max(85, Math.min(240, Number(w.width) * 9))}px`;
        const f = parseTkFont(w.font);
        if (f.fontFamily) btn.style.fontFamily = f.fontFamily;
        if (f.fontSize) btn.style.fontSize = f.fontSize;

        btn.addEventListener('click', () => {
          if (!activeSession) return;
          for (const [entryName, el] of widgetInputs.entries()) {
            activeSession.setEntryValue(entryName, el.value);
          }
          const res = activeSession.clickButton(w.name);
          syncDomFromState(res.state);
          if (!res.ok && res.error) {
            setConsole('err', `Помилка при натисканні (${res.error.type}): ${res.error.message}`);
          } else {
            setConsole('ok', `Функцію ${w.command || 'обробник'}() виконано успішно!`);
          }
          if (onButtonRun) onButtonRun(res);
        });
        wrap.appendChild(btn);
      }

      body.appendChild(wrap);
    }

    win.appendChild(body);
    stageEl.appendChild(win);
  }

  return { render };
}
