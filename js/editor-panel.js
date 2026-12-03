import { highlightCode } from './highlighter.js';
import { spawnSparks } from './fx.js';
import { botSay, botTriggerMeme } from './bot.js';
import { pushSnapshot, codesEqual } from './code-guard.js';

const TAB_META = {
  html: 'index.html (тіло форми)',
  css: 'style.css (оформлення й валідація)',
  js: 'script.js (події, localStorage, API НБУ)'
};

export function createEditorPanel({
  editorEl,
  highlightEl,
  gutterEl,
  dropZoneEl,
  cursorPosEl,
  tabMetaEl,
  resetBtn,
  undoBtn,
  getState,
  getLevel,
  onCodeChange,
  onImmediateSave,
  onOpenProfile
}) {
  let resetArmTimer = null;
  let lastResetSnap = null;

  function syncVisuals() {
    const val = editorEl.value;
    highlightEl.innerHTML = highlightCode(val, getState().activeTab);
    const count = val.split('\n').length;
    gutterEl.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
  }

  function updateCursorPos() {
    const before = editorEl.value.slice(0, editorEl.selectionStart);
    const lines = before.split('\n');
    cursorPosEl.textContent = `Рядок ${lines.length}, Кол ${lines[lines.length - 1].length + 1}`;
  }

  function switchTab(tab) {
    const st = getState();
    st.code[st.activeTab] = editorEl.value;
    st.activeTab = tab;
    editorEl.value = st.code[tab];
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    tabMetaEl.textContent = TAB_META[tab];
    syncVisuals();
    updateCursorPos();
  }

  function insertAtCursor(item, sparkX, sparkY) {
    const st = getState();
    if (item.lang && item.lang !== st.activeTab) switchTab(item.lang);

    let start = editorEl.selectionStart ?? editorEl.value.length;
    let end = editorEl.selectionEnd ?? editorEl.value.length;

    // Smart placement: keep HTML form fields inside <form>...</form> when cursor was left outside
    if (
      st.activeTab === 'html' &&
      !item.isJunk &&
      /<(label|input|button|div class="radio)/i.test(item.code)
    ) {
      const val = editorEl.value;
      const openIdx = val.search(/<form\b[^>]*>/i);
      const closeIdx = val.search(/<\/form>/i);
      if (openIdx !== -1 && closeIdx !== -1 && (start < openIdx || start > closeIdx)) {
        const placeholderIdx = val.indexOf('<!-- Поля форми сюди -->');
        if (placeholderIdx !== -1 && placeholderIdx > openIdx && placeholderIdx < closeIdx) {
          start = end = placeholderIdx + '<!-- Поля форми сюди -->'.length;
        } else {
          start = end = closeIdx;
        }
      }
    }

    const before = editorEl.value.slice(0, start);
    const after = editorEl.value.slice(end);
    const prefix = before && !before.endsWith('\n') ? '\n' : '';
    const suffix = after && !after.startsWith('\n') ? '\n' : '';
    const inserted = `${prefix}${item.code}${suffix || '\n'}`;

    editorEl.value = before + inserted + after;
    st.code[st.activeTab] = editorEl.value;
    const nextCaret = before.length + inserted.length;
    editorEl.selectionStart = editorEl.selectionEnd = nextCaret;
    editorEl.focus();

    syncVisuals();
    updateCursorPos();
    onCodeChange(true);
    if (sparkX && sparkY) {
      spawnSparks(sparkX, sparkY, item.isJunk ? '#f43f5e' : '#22d3ee', 12);
    }
  }

  let beaconTimer = null;
  function focusLine(lang, lineNumber = 1) {
    const st = getState();
    if (lang && lang !== st.activeTab) switchTab(lang);

    const lines = editorEl.value.split('\n');
    const safeLine = Math.max(1, Math.min(lines.length, Number(lineNumber) || 1));
    let offset = 0;
    for (let i = 0; i < safeLine - 1; i++) offset += lines[i].length + 1;

    const lineH = 20;
    const targetScroll = Math.max(0, (safeLine - 3) * lineH);
    editorEl.scrollTop = targetScroll;
    gutterEl.scrollTop = targetScroll;
    highlightEl.scrollTop = targetScroll;
    editorEl.setSelectionRange(offset, offset + (lines[safeLine - 1]?.length || 0));

    const stage = editorEl.parentElement;
    let beacon = stage.querySelector('.editor-line-beacon');
    if (!beacon) {
      beacon = document.createElement('div');
      beacon.className = 'editor-line-beacon';
      stage.appendChild(beacon);
    }
    const topPx = 10 + (safeLine - 1) * lineH - editorEl.scrollTop;
    beacon.style.top = `${topPx}px`;
    beacon.classList.remove('active');
    void beacon.offsetWidth;
    beacon.classList.add('active');
    clearTimeout(beaconTimer);
    beaconTimer = setTimeout(() => beacon.classList.remove('active'), 4200);

    const r = stage.getBoundingClientRect();
    return {
      x: r.left + Math.min(r.width * 0.72, 340),
      y: Math.max(r.top + 28, Math.min(r.bottom - 28, r.top + topPx + 10))
    };
  }

  function restoreFromSnapshot(snap) {
    const st = getState();
    pushSnapshot('Перед відновленням', st.code, st.levelId);
    st.code = { ...snap.code };
    editorEl.value = st.code[st.activeTab];
    syncVisuals();
    onImmediateSave();
    undoBtn.classList.add('hidden');
    botSay('Код відновлено зі збереженого знімка! 🛡️', { emotion: 'happy' });
  }

  editorEl.addEventListener('input', () => {
    const st = getState();
    const prevLen = (st.code[st.activeTab] || '').length;
    if (prevLen - editorEl.value.length > 35) {
      pushSnapshot('Перед великим видаленням', st.code, st.levelId);
      undoBtn.classList.remove('hidden');
      botTriggerMeme('bigDelete');
    }
    st.code[st.activeTab] = editorEl.value;
    syncVisuals();
    updateCursorPos();
    onCodeChange(false);
  });

  editorEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const start = editorEl.selectionStart;
    const end = editorEl.selectionEnd;
    editorEl.value = editorEl.value.slice(0, start) + '  ' + editorEl.value.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = start + 2;
    getState().code[getState().activeTab] = editorEl.value;
    syncVisuals();
    onCodeChange(false);
  });

  editorEl.addEventListener('scroll', () => {
    gutterEl.scrollTop = editorEl.scrollTop;
    highlightEl.scrollTop = editorEl.scrollTop;
    highlightEl.scrollLeft = editorEl.scrollLeft;
  });
  editorEl.addEventListener('click', updateCursorPos);
  editorEl.addEventListener('keyup', updateCursorPos);

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  dropZoneEl.addEventListener('dragover', (e) => {
    if (e.dataTransfer.types.includes('application/x-kod-snippet')) {
      e.preventDefault();
      dropZoneEl.classList.add('drag-over');
    }
  });
  dropZoneEl.addEventListener('dragleave', () => dropZoneEl.classList.remove('drag-over'));
  dropZoneEl.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZoneEl.classList.remove('drag-over');
    const raw = e.dataTransfer.getData('application/x-kod-snippet');
    if (!raw) return;
    try {
      const item = JSON.parse(raw);
      insertAtCursor(item, e.clientX, e.clientY);
      botSay(item.joke, {
        emotion: item.isJunk ? 'cringe' : item.isBuggy ? 'sus' : 'happy',
        sticker: item.isJunk ? { icon: '🔥', title: 'THIS IS FINE', accent: 'red' } : null
      });
    } catch {
      // Ignore invalid drag payload
    }
  });

  resetBtn.addEventListener('click', () => {
    const st = getState();
    const lvl = getLevel();
    if (codesEqual(st.code, lvl.starterCode)) {
      botSay('Код вже у стартовому стані.');
      return;
    }
    if (!resetBtn.classList.contains('reset-armed')) {
      resetBtn.classList.add('reset-armed');
      resetBtn.textContent = 'Точно скинути?';
      clearTimeout(resetArmTimer);
      resetArmTimer = setTimeout(() => {
        resetBtn.classList.remove('reset-armed');
        resetBtn.textContent = 'Скинути';
      }, 3500);
      return;
    }
    clearTimeout(resetArmTimer);
    resetBtn.classList.remove('reset-armed');
    resetBtn.textContent = 'Скинути';
    const snaps = pushSnapshot('Перед скиданням', st.code, st.levelId);
    lastResetSnap = snaps[0] || null;
    st.code = { ...lvl.starterCode };
    editorEl.value = st.code[st.activeTab];
    syncVisuals();
    onImmediateSave();
    if (lastResetSnap) undoBtn.classList.remove('hidden');
    botSay('Код скинуто. Якщо передумав — тисни «Відновити»!', { emotion: 'sus' });
  });

  undoBtn.addEventListener('click', () => {
    if (lastResetSnap) restoreFromSnapshot(lastResetSnap);
    else onOpenProfile();
  });

  return { syncVisuals, updateCursorPos, switchTab, insertAtCursor, restoreFromSnapshot, focusLine };
}
