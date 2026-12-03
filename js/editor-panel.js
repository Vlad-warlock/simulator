import { highlightCode } from './highlighter.js';
import { spawnSparks } from './fx.js';
import { botSay, botTriggerMeme } from './bot.js';
import { pushSnapshot, codesEqual } from './code-guard.js';

const TAB_META = {
  html: 'index.html (тіло форми)',
  css: 'style.css (оформлення й валідація)',
  js: 'script.js (події, localStorage, API НБУ)'
};

const MAX_UNDO_HISTORY = 40;

export function createEditorPanel({
  editorEl,
  highlightEl,
  gutterEl,
  dropZoneEl,
  cursorPosEl,
  tabMetaEl,
  resetBtn,
  undoBtn,
  quickbarEl,
  quickUndoBtn,
  delLineBtn,
  doneBtn,
  getState,
  getLevel,
  onCodeChange,
  onImmediateSave,
  onOpenProfile,
  onInsertedWhileHidden,
  tabMeta = TAB_META,
  storagePrefix = '',
  indentUnit = '  '
}) {
  let resetArmTimer = null;
  let lastResetSnap = null;
  let lineHeights = [];
  let lastInputPushAt = 0;
  let lastSel = { start: 0, end: 0 };
  const undoHistory = [];

  const mirrorEl = document.createElement('div');
  mirrorEl.setAttribute('aria-hidden', 'true');
  mirrorEl.style.cssText = [
    'position:absolute',
    'left:-9999px',
    'top:0',
    'visibility:hidden',
    'pointer-events:none',
    'box-sizing:border-box',
    'z-index:-1'
  ].join(';');
  editorEl.parentElement.appendChild(mirrorEl);

  function rememberSelection() {
    lastSel = {
      start: editorEl.selectionStart ?? 0,
      end: editorEl.selectionEnd ?? 0
    };
  }

  function pushEditHistory(tab, value, start, end) {
    const top = undoHistory[undoHistory.length - 1];
    if (top && top.tab === tab && top.value === value) return;
    undoHistory.push({ tab, value, start, end });
    if (undoHistory.length > MAX_UNDO_HISTORY) undoHistory.shift();
    updateQuickUndoState();
  }

  function updateQuickUndoState() {
    if (quickUndoBtn) quickUndoBtn.disabled = undoHistory.length === 0;
  }

  function isWrapMode() {
    return getComputedStyle(editorEl).whiteSpace.startsWith('pre-wrap');
  }

  function syncGutterHeights(lines) {
    const cs = getComputedStyle(editorEl);
    const baseLineH = parseFloat(cs.lineHeight) || 20;

    if (!isWrapMode() || editorEl.clientWidth <= 0) {
      lineHeights = lines.map(() => baseLineH);
      gutterEl.innerHTML = lines.map((_, i) => `<div class="gutter-line">${i + 1}</div>`).join('');
      return;
    }

    mirrorEl.style.width = `${editorEl.clientWidth}px`;
    mirrorEl.style.padding = cs.padding;
    mirrorEl.style.fontFamily = cs.fontFamily;
    mirrorEl.style.fontSize = cs.fontSize;
    mirrorEl.style.lineHeight = cs.lineHeight;
    mirrorEl.style.tabSize = cs.tabSize;
    mirrorEl.style.letterSpacing = cs.letterSpacing;
    mirrorEl.style.fontVariantLigatures = cs.fontVariantLigatures;
    mirrorEl.style.whiteSpace = cs.whiteSpace;
    mirrorEl.style.overflowWrap = cs.overflowWrap;
    mirrorEl.style.wordBreak = cs.wordBreak;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < lines.length; i++) {
      const row = document.createElement('div');
      row.textContent = lines[i].length ? lines[i] : ' ';
      frag.appendChild(row);
    }
    mirrorEl.replaceChildren(frag);

    const measured = [];
    const children = mirrorEl.children;
    for (let i = 0; i < children.length; i++) {
      measured.push(Math.max(baseLineH, children[i].getBoundingClientRect().height));
    }
    lineHeights = measured;
    gutterEl.innerHTML = measured
      .map((h, i) => `<div class="gutter-line" style="height:${h.toFixed(1)}px">${i + 1}</div>`)
      .join('');
    gutterEl.scrollTop = editorEl.scrollTop;
  }

  function syncVisuals() {
    const val = editorEl.value;
    highlightEl.innerHTML = highlightCode(val, getState().activeTab);
    syncGutterHeights(val.split('\n'));
  }

  function updateCursorPos() {
    rememberSelection();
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
    tabMetaEl.textContent = tabMeta[tab] || TAB_META[tab] || tab;
    syncVisuals();
    updateCursorPos();
  }

  function applyEditorMutation(nextVal, nextStart, nextEnd, immediate = false) {
    const st = getState();
    pushEditHistory(st.activeTab, editorEl.value, lastSel.start, lastSel.end);
    editorEl.value = nextVal;
    st.code[st.activeTab] = nextVal;
    editorEl.selectionStart = nextStart;
    editorEl.selectionEnd = nextEnd;
    syncVisuals();
    updateCursorPos();
    onCodeChange(immediate);
  }

  function insertQuickText(text) {
    const start = editorEl.selectionStart ?? editorEl.value.length;
    const end = editorEl.selectionEnd ?? editorEl.value.length;
    const val = editorEl.value;
    const nextVal = val.slice(0, start) + text + val.slice(end);
    const caret = start + text.length;
    applyEditorMutation(nextVal, caret, caret, false);
  }

  function deleteCurrentLine() {
    const val = editorEl.value;
    if (!val) return;
    const pos = editorEl.selectionStart ?? 0;
    const lineStart = val.lastIndexOf('\n', Math.max(0, pos - 1)) + 1;
    let lineEnd = val.indexOf('\n', pos);
    let removeFrom = lineStart;
    let removeTo;
    if (lineEnd !== -1) {
      removeTo = lineEnd + 1;
    } else {
      removeTo = val.length;
      if (lineStart > 0) removeFrom = lineStart - 1;
    }
    const nextVal = val.slice(0, removeFrom) + val.slice(removeTo);
    const nextCaret = Math.min(removeFrom, nextVal.length);
    applyEditorMutation(nextVal, nextCaret, nextCaret, true);
  }

  function performQuickUndo() {
    const entry = undoHistory.pop();
    updateQuickUndoState();
    if (!entry) return;
    const st = getState();
    if (entry.tab !== st.activeTab) switchTab(entry.tab);
    editorEl.value = entry.value;
    st.code[st.activeTab] = entry.value;
    const maxLen = entry.value.length;
    editorEl.selectionStart = Math.min(entry.start ?? maxLen, maxLen);
    editorEl.selectionEnd = Math.min(entry.end ?? maxLen, maxLen);
    syncVisuals();
    updateCursorPos();
    onCodeChange(true);
  }

  function insertAtCursor(item, sparkX, sparkY) {
    const st = getState();
    if (item.lang && item.lang !== st.activeTab) switchTab(item.lang);

    pushEditHistory(st.activeTab, editorEl.value, editorEl.selectionStart ?? 0, editorEl.selectionEnd ?? 0);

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

    const isEditorVisible = dropZoneEl.offsetParent !== null;
    if (isEditorVisible) {
      editorEl.focus();
    } else {
      onInsertedWhileHidden?.();
    }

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

    syncGutterHeights(lines);
    let lineTop = 0;
    for (let i = 0; i < safeLine - 1; i++) lineTop += lineHeights[i] || 20;
    const lineH = lineHeights[safeLine - 1] || 20;

    const targetScroll = Math.max(0, lineTop - lineH * 2);
    editorEl.scrollTop = targetScroll;
    gutterEl.scrollTop = targetScroll;
    highlightEl.scrollTop = targetScroll;
    editorEl.setSelectionRange(offset, offset + (lines[safeLine - 1]?.length || 0));
    updateCursorPos();

    const stage = editorEl.parentElement;
    let beacon = stage.querySelector('.editor-line-beacon');
    if (!beacon) {
      beacon = document.createElement('div');
      beacon.className = 'editor-line-beacon';
      stage.appendChild(beacon);
    }
    const padTop = parseFloat(getComputedStyle(editorEl).paddingTop) || 10;
    const topPx = padTop + lineTop - editorEl.scrollTop;
    beacon.style.top = `${topPx}px`;
    beacon.style.height = `${lineH}px`;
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
    pushSnapshot('Перед відновленням', st.code, st.levelId, storagePrefix);
    pushEditHistory(st.activeTab, editorEl.value, lastSel.start, lastSel.end);
    st.code = { ...snap.code };
    editorEl.value = st.code[st.activeTab];
    syncVisuals();
    onImmediateSave();
    undoBtn.classList.add('hidden');
    botSay('Код відновлено зі збереженого знімка! 🛡️', { emotion: 'happy' });
  }

  editorEl.addEventListener('input', () => {
    const st = getState();
    const prevVal = st.code[st.activeTab] || '';
    const now = performance.now();
    if (prevVal.length - editorEl.value.length > 35) {
      pushSnapshot('Перед великим видаленням', st.code, st.levelId, storagePrefix);
      undoBtn.classList.remove('hidden');
      botTriggerMeme('bigDelete');
    }
    if (now - lastInputPushAt > 900 || Math.abs(editorEl.value.length - prevVal.length) > 2) {
      pushEditHistory(st.activeTab, prevVal, lastSel.start, lastSel.end);
      lastInputPushAt = now;
    }
    st.code[st.activeTab] = editorEl.value;
    syncVisuals();
    updateCursorPos();
    onCodeChange(false);
  });

  editorEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    insertQuickText(indentUnit);
  });

  editorEl.addEventListener('scroll', () => {
    gutterEl.scrollTop = editorEl.scrollTop;
    highlightEl.scrollTop = editorEl.scrollTop;
    highlightEl.scrollLeft = editorEl.scrollLeft;
  });
  editorEl.addEventListener('click', updateCursorPos);
  editorEl.addEventListener('keyup', updateCursorPos);
  editorEl.addEventListener('select', rememberSelection);

  if (typeof ResizeObserver !== 'undefined') {
    let lastObservedW = 0;
    const ro = new ResizeObserver(() => {
      if (editorEl.clientWidth === lastObservedW) return;
      lastObservedW = editorEl.clientWidth;
      syncGutterHeights(editorEl.value.split('\n'));
    });
    ro.observe(editorEl);
  }

  function handleQuickAction(btn) {
    if (!btn) return;
    if (btn.dataset.insert !== undefined) {
      insertQuickText(btn.dataset.insert);
    } else if (btn === quickUndoBtn) {
      performQuickUndo();
    } else if (btn === delLineBtn) {
      deleteCurrentLine();
    } else if (btn === doneBtn) {
      editorEl.blur();
    }
  }

  if (quickbarEl) {
    quickbarEl.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      e.preventDefault();
      handleQuickAction(btn);
    });
    quickbarEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      e.preventDefault();
      handleQuickAction(btn);
    });
  }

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
    const snaps = pushSnapshot('Перед скиданням', st.code, st.levelId, storagePrefix);
    lastResetSnap = snaps[0] || null;
    pushEditHistory(st.activeTab, editorEl.value, lastSel.start, lastSel.end);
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

  updateQuickUndoState();

  return { syncVisuals, updateCursorPos, switchTab, insertAtCursor, restoreFromSnapshot, focusLine };
}
