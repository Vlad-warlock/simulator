import { runTkinterProgram, toCssColor } from './tkinter-runtime.js';
import { playMiss, playSuccess } from '../sound.js';
import { botSay } from '../bot.js';

export function createTkDesktopView({
  windowEl,
  emptyEl,
  geomHudEl,
  zeroBadgeEl,
  titleEl,
  keyBtn,
  clickBtn,
  resetBtn,
  screenEl,
  msgBackdropEl,
  msgTitleEl,
  msgTextEl,
  msgOkBtn,
  msgCloseXBtn,
  previewErrEl,
  getPythonCode,
  onBeforeInteraction
}) {
  let activeSession = null;

  function showMsgBox(box) {
    if (!box) {
      msgBackdropEl.classList.add('hidden');
      return;
    }
    msgTitleEl.textContent = box.title || 'Повідомлення';
    msgTextEl.textContent = box.message || '';
    msgBackdropEl.classList.remove('hidden');
  }

  function applyWindowVisual(winState, meta) {
    if (!winState || !meta?.hasWindow) {
      windowEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      geomHudEl.textContent = 'Очікування Tk()';
      keyBtn.disabled = true;
      clickBtn.disabled = true;
      showMsgBox(null);
      return;
    }

    emptyEl.classList.add('hidden');
    windowEl.classList.remove('hidden');
    keyBtn.disabled = false;
    clickBtn.disabled = false;

    const leftPct = Math.max(0, Math.min(92, (winState.x / 800) * 100));
    const topPct = Math.max(0, Math.min(88, (winState.y / 600) * 100));
    const visualW = winState.width <= 0 ? 96 : Math.max(88, winState.width);
    const widthPct = Math.max(11, Math.min(100 - leftPct, (visualW / 800) * 100));
    const heightPct = Math.max(12, Math.min(100 - topPct, (Math.max(48, winState.height) / 600) * 100));

    windowEl.style.left = `${leftPct.toFixed(2)}%`;
    windowEl.style.top = `${topPct.toFixed(2)}%`;
    windowEl.style.width = `${widthPct.toFixed(2)}%`;
    windowEl.style.height = `${heightPct.toFixed(2)}%`;
    windowEl.style.backgroundColor = toCssColor(winState.bg);
    windowEl.classList.toggle('is-zero-width', winState.width <= 0);
    zeroBadgeEl.classList.toggle('hidden', winState.width > 0);
    titleEl.textContent = winState.title || 'tk';

    const bgLabel = winState.hasExplicitBg ? winState.bg : 'стандарт';
    geomHudEl.textContent = `${winState.width}×${winState.height} +${winState.x}+${winState.y} | ${bgLabel}`;
  }

  function render() {
    previewErrEl.textContent = '';
    previewErrEl.classList.remove('visible');
    showMsgBox(null);

    const runtime = runTkinterProgram(getPythonCode());
    if (!runtime.ok) {
      activeSession = null;
      applyWindowVisual(null, runtime.meta);
      previewErrEl.textContent = `${runtime.error.type} (рядок ${runtime.error.line}): ${runtime.error.message}`;
      previewErrEl.classList.add('visible');
      return;
    }

    activeSession = runtime.createSession();
    applyWindowVisual(activeSession.getState(), runtime.meta);
    if (runtime.initialState?.messageboxes?.length) {
      showMsgBox(runtime.initialState.messageboxes[runtime.initialState.messageboxes.length - 1]);
    }
  }

  function triggerEvent(kind) {
    onBeforeInteraction?.();
    if (!activeSession) {
      playMiss();
      botSay('Спочатку виправ помилки в коді та створи вікно Tk()!', { emotion: 'sus' });
      return;
    }
    const res = kind === 'key' ? activeSession.triggerKeyPress() : activeSession.triggerClick();
    if (!res.ok) {
      previewErrEl.textContent = `${res.error.type} (рядок ${res.error.line}): ${res.error.message}`;
      previewErrEl.classList.add('visible');
      playMiss();
      return;
    }
    if (!res.handled) {
      playMiss();
      botSay(
        kind === 'key'
          ? "Подію <KeyPress> ще не прив'язано: додай root.bind('<KeyPress>', ...)"
          : "Подію кліку ще не прив'язано: додай root.bind('<Button-1>', ...)",
        { emotion: 'sus' }
      );
      return;
    }
    previewErrEl.classList.remove('visible');
    applyWindowVisual(res.state, { hasWindow: true });
    if (res.messageboxes?.length) {
      showMsgBox(res.messageboxes[res.messageboxes.length - 1]);
    }
    playSuccess();
  }

  keyBtn.addEventListener('click', () => triggerEvent('key'));
  clickBtn.addEventListener('click', () => triggerEvent('click'));
  resetBtn.addEventListener('click', render);
  windowEl.addEventListener('click', () => triggerEvent('click'));
  screenEl.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key === 'Escape') return;
    e.preventDefault();
    triggerEvent('key');
  });
  msgOkBtn.addEventListener('click', () => showMsgBox(null));
  msgCloseXBtn.addEventListener('click', () => showMsgBox(null));

  return { render, triggerEvent };
}
