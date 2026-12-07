import { GRADE8_LEVELS } from './levels-g8.js';
import { evaluateGrade8Level } from './evaluator-g8.js';
import { createTkWidgetsPreview } from './tk-preview-g8.js';
import { createConveyor } from './conveyor.js';
import { createCraftBench } from './craft-bench.js';
import { createGrade8ReportModal } from './report-g8.js';
import { highlightCode } from '../highlighter.js';
import { escapeHtml } from '../utils.js';
import { isMuted, setMuted, toggleMute, playCoin, playTick } from '../sound.js';
import { spawnConfetti } from '../fx.js';
import { initWinterMode } from '../winter.js';
import { pushSnapshot } from '../code-guard.js';
import { createProfileModal, getActiveStudent, syncActiveProfileSnapshot } from '../profiles.js';

const STORAGE_KEY = 'kod_avtomat_g8_v1';
const G8_PREFIX = 'g8_';
const $ = (id) => document.getElementById(id);

const levelSelect = $('levelSelect');
const modeButtons = document.querySelectorAll('.g8-mode-btn');
const conveyorView = $('conveyorView');
const craftView = $('craftView');
const previewHost = $('tkPreviewHost');
const previewSlotConveyor = $('previewSlotConveyor');
const previewSlotCraft = $('previewSlotCraft');

const codeInput = $('codeInput');
const codeHighlight = $('codeHighlight');
const lineNums = $('lineNums');
const editorDropZone = $('editorDropZone');
const dropZoneFunc = $('dropZoneFunc');
const dropZoneMain = $('dropZoneMain');
const undoBtn = $('undoBtn');
const craftCodePeek = $('craftCodePeek');
const levelDesc = $('levelDesc');
const scoreText = $('scoreText');
const craftScoreHud = $('craftScoreHud');
const byteImg = $('byteImg');
const byteText = $('byteText');

let state = loadState();
let currentLevel = GRADE8_LEVELS.find((l) => l.id === state.levelId) || GRADE8_LEVELS[0];
let activeMode = state.mode || 'conveyor';
let undoStacks = {};
let isDraggingBlock = false;
let selectedConvBlock = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { levelId: parsed.levelId || GRADE8_LEVELS[0].id, mode: parsed.mode || 'conveyor', points: parsed.points || 0, codes: parsed.codes || {} };
    }
  } catch {
    // Ignore storage errors
  }
  return { levelId: GRADE8_LEVELS[0].id, mode: 'conveyor', points: 0, codes: {} };
}

function saveState() {
  try {
    state.levelId = currentLevel.id;
    state.mode = activeMode;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function setByte(mood, text) {
  const safeMood = ['idle', 'happy', 'shock', 'sus', 'cool'].includes(mood) ? mood : 'idle';
  if (byteImg) byteImg.src = `./assets/bot-${safeMood}.png`;
  if (byteText) byteText.textContent = text;
}

function updateUndoBtn() {
  const stack = undoStacks[currentLevel.id] || [];
  if (undoBtn) undoBtn.disabled = stack.length === 0;
}

function pushUndo(prevCode) {
  const id = currentLevel.id;
  if (!undoStacks[id]) undoStacks[id] = [];
  const stack = undoStacks[id];
  if (stack[stack.length - 1] !== prevCode) {
    stack.push(prevCode);
    if (stack.length > 25) stack.shift();
  }
  updateUndoBtn();
}

function performUndo() {
  const stack = undoStacks[currentLevel.id] || [];
  if (stack.length === 0) return;
  const prev = stack.pop();
  updateUndoBtn();
  setCode(prev, false);
  playTick();
  setByte('idle', 'Повернув попередній крок у редакторі.');
}

function insertSnippetIntoCode(source, snippet, insertTarget = 'end') {
  const linesToAdd = String(snippet).split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const existingLines = new Set(source.split('\n').map((l) => l.trim()));
  const filtered = linesToAdd.filter((l) => !existingLines.has(l.trim()));
  if (filtered.length === 0) return source;

  if (insertTarget === 'func') {
    const lines = source.split('\n');
    const defIdx = lines.findIndex((l) => /^def\s+click\s*\(\s*\)\s*:/.test(l.trim()));
    if (defIdx !== -1) {
      let endIdx = defIdx + 1;
      while (endIdx < lines.length && (lines[endIdx].startsWith('    ') || lines[endIdx].trim() === '')) {
        if (/^\s*(pass|#\s*Зчитай|#\s*Задай)/.test(lines[endIdx])) {
          lines.splice(endIdx, 1);
          continue;
        }
        endIdx += 1;
      }
      const indented = filtered.map((l) => `    ${l}`);
      lines.splice(endIdx, 0, ...indented);
      return lines.join('\n').replace(/\n{3,}/g, '\n\n');
    }
  }
  return `${source.replace(/\s+$/, '')}\n${filtered.join('\n')}`;
}

function updateDropZoneHighlight() {
  const active = isDraggingBlock || Boolean(selectedConvBlock);
  dropZoneFunc.classList.toggle('is-active-target', active);
  dropZoneMain.classList.toggle('is-active-target', active);
}

const preview = createTkWidgetsPreview({
  stageEl: $('tkStage'),
  consoleEl: $('tkConsole'),
  statusEl: $('tkStatusHud'),
  getCode: () => codeInput.value,
  onButtonRun: (res) => {
    if (!res.ok && res.error) setByte('shock', res.error.message);
    else setByte('happy', 'Кнопка спрацювала! Перевір результат у вікні.');
  }
});

const conveyor = createConveyor({
  trackEl: $('convTrack'),
  shredderEl: $('shredderGate'),
  energyFillEl: $('energyFill'),
  scoreEl: craftScoreHud,
  noteEl: $('convNote'),
  pauseBtn: $('convPauseBtn'),
  slowBtn: $('convSlowBtn'),
  waveBtn: $('convWaveBtn'),
  onSelectBlock: (block) => {
    selectedConvBlock = block;
    updateDropZoneHighlight();
    if (block) setByte('idle', 'Блок вибрано — клікни потрібну зону вставки над редактором.');
  },
  onDragStateChange: (dragging, block) => {
    isDraggingBlock = dragging;
    if (dragging && block) selectedConvBlock = block;
    else if (!dragging) selectedConvBlock = null;
    updateDropZoneHighlight();
  },
  onScoreChange: (newScore) => {
    state.points = newScore;
    saveState();
  },
  onByteReact: setByte
});

const craftBench = createCraftBench({
  inventoryEl: $('craftInventory'),
  slotsEl: $('craftSlots'),
  outputEl: $('craftOutput'),
  feedbackEl: $('craftFeedback'),
  craftBtn: $('craftBtn'),
  recipeTabsEl: $('recipeTabs'),
  recipeHintEl: $('recipeHint'),
  clearBtn: $('craftClearBtn'),
  onCraftCode: (recipe) => {
    setCode(insertSnippetIntoCode(codeInput.value, recipe.resultCode, recipe.insertTarget));
    conveyor.addScore(35);
  },
  onByteReact: setByte
});

function renderEditorHighlight() {
  const code = codeInput.value;
  codeHighlight.innerHTML = highlightCode(code, 'py');
  const count = Math.max(1, code.split('\n').length);
  lineNums.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
  if (craftCodePeek) craftCodePeek.textContent = code;
}

function updateScoreBadge() {
  const res = evaluateGrade8Level(currentLevel.id, codeInput.value);
  scoreText.textContent = `${res.score} / ${res.maxScore}`;
  return res;
}

function setCode(nextCode, recordUndo = true) {
  if (recordUndo && nextCode !== codeInput.value) pushUndo(codeInput.value);
  codeInput.value = nextCode;
  state.codes[currentLevel.id] = nextCode;
  renderEditorHighlight();
  preview.render();
  const res = updateScoreBadge();
  saveState();
  syncActiveProfileSnapshot(`${res.score}/12 (${currentLevel.id})`);
}

function applyBlockDrop(blockId, target, coords = null) {
  const block = conveyor.consumeBlock(blockId, coords);
  if (!block) return;
  const finalTarget = target || block.insertTarget || 'end';
  setCode(insertSnippetIntoCode(codeInput.value, block.code, finalTarget));
  selectedConvBlock = null;
  isDraggingBlock = false;
  updateDropZoneHighlight();
}

function switchMode(mode) {
  activeMode = mode === 'craft' ? 'craft' : 'conveyor';
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mode === activeMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  conveyorView.classList.toggle('hidden', activeMode !== 'conveyor');
  craftView.classList.toggle('hidden', activeMode !== 'craft');
  (activeMode === 'craft' ? previewSlotCraft : previewSlotConveyor).appendChild(previewHost);
  saveState();
}

function loadLevel(levelId) {
  currentLevel = GRADE8_LEVELS.find((l) => l.id === levelId) || GRADE8_LEVELS[0];
  levelSelect.value = currentLevel.id;
  levelDesc.textContent = currentLevel.description;
  dropZoneFunc.classList.toggle('hidden', !currentLevel.hasClickFn);
  const saved = state.codes[currentLevel.id];
  codeInput.value = typeof saved === 'string' && saved.trim() ? saved : currentLevel.starterCode;
  renderEditorHighlight();
  preview.render();
  updateScoreBadge();
  updateUndoBtn();
  conveyor.setLevel(currentLevel, state.points);
  craftBench.setLevel(currentLevel);
  setByte('idle', `Завантажено «${currentLevel.title}». Збери код без помилок!`);
  saveState();
}

function updateProfileBtn() {
  const st = getActiveStudent();
  $('profileBtn').textContent = st ? `👤 ${st.name.split(' ')[0]} · ${st.cls}` : '👤 Увійти';
}

const profileModal = createProfileModal({
  onBeforeSwitch: () => {
    state.codes[currentLevel.id] = codeInput.value;
    saveState();
  },
  onRestoreSnapshot: (snap) => {
    if (!snap?.code?.py) return;
    setCode(snap.code.py);
    setByte('idle', 'Відновив код зі знімка!');
  },
  onProfileChanged: () => {
    state = loadState();
    updateProfileBtn();
    loadLevel(state.levelId);
    switchMode(state.mode);
  },
  snapshotPrefix: G8_PREFIX,
  defaultClass: '8 клас'
});

const reportModal = createGrade8ReportModal({
  modalEl: $('submitModal'),
  nameInput: $('studentName'),
  classInput: $('studentClass'),
  summaryListEl: $('subLevelsList'),
  totalScoreEl: $('subScore'),
  avgScoreEl: $('subAvg'),
  pointsEl: $('subPoints'),
  sigBoxEl: $('subSigBox'),
  downloadBtn: $('downloadPyBtn'),
  copyBtn: $('copyReportBtn'),
  verifyInputEl: $('verifyPyInput'),
  verifyResultEl: $('verifyPyResult'),
  getReportContext: () => ({
    levels: GRADE8_LEVELS,
    codesByLevel: state.codes,
    currentLevel,
    points: state.points,
    activeStudent: getActiveStudent()
  })
});

GRADE8_LEVELS.forEach((lvl) => {
  const opt = document.createElement('option');
  opt.value = lvl.id;
  opt.textContent = lvl.title;
  levelSelect.appendChild(opt);
});

levelSelect.addEventListener('change', () => {
  pushSnapshot('Перед зміною вправи', { py: codeInput.value }, currentLevel.id, G8_PREFIX);
  playTick();
  loadLevel(levelSelect.value);
});

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => { playTick(); switchMode(btn.dataset.mode); });
});

codeInput.addEventListener('input', () => setCode(codeInput.value));

codeInput.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    const val = codeInput.value;
    const next = `${val.slice(0, start)}    ${val.slice(end)}`;
    setCode(next);
    codeInput.selectionStart = codeInput.selectionEnd = start + 4;
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    if ((undoStacks[currentLevel.id] || []).length > 0) {
      e.preventDefault();
      performUndo();
    }
  }
});

codeInput.addEventListener('scroll', () => {
  codeHighlight.scrollTop = codeInput.scrollTop;
  codeHighlight.scrollLeft = codeInput.scrollLeft;
  lineNums.scrollTop = codeInput.scrollTop;
});

[dropZoneFunc, dropZoneMain].forEach((zone) => {
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('is-drag-over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-drag-over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('is-drag-over');
    const blockId = e.dataTransfer?.getData('text/plain');
    if (blockId) applyBlockDrop(blockId, zone.dataset.dropTarget, { x: e.clientX, y: e.clientY });
  });
  zone.addEventListener('click', (e) => {
    const id = conveyor.getSelectedBlockId();
    if (!id) {
      setByte('sus', 'Спочатку клікни або перетягни блок зі стрічки конвеєра!');
      return;
    }
    applyBlockDrop(id, zone.dataset.dropTarget, { x: e.clientX, y: e.clientY });
  });
});

editorDropZone.addEventListener('dragover', (e) => { e.preventDefault(); editorDropZone.classList.add('is-drop-target'); });
editorDropZone.addEventListener('dragleave', () => editorDropZone.classList.remove('is-drop-target'));
editorDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  editorDropZone.classList.remove('is-drop-target');
  const blockId = e.dataTransfer?.getData('text/plain');
  if (blockId) applyBlockDrop(blockId, null, { x: e.clientX, y: e.clientY });
});

undoBtn.addEventListener('click', performUndo);
$('runBtn').addEventListener('click', () => { playTick(); preview.render(); });
$('resetBtn').addEventListener('click', () => {
  pushSnapshot('Перед скиданням', { py: codeInput.value }, currentLevel.id, G8_PREFIX);
  playTick();
  setCode(currentLevel.starterCode);
  conveyor.setLevel(currentLevel, state.points);
  craftBench.setLevel(currentLevel);
  setByte('idle', 'Скинув код до початкового шаблону.');
});

$('checkBtn').addEventListener('click', () => {
  const res = updateScoreBadge();
  $('checkLevelName').textContent = currentLevel.title;
  $('checkModalScore').textContent = `${res.score} / ${res.maxScore}`;
  $('checkModalList').innerHTML = res.criteria.map((c) => `
    <div class="check-item ${c.ok ? 'pass' : 'fail'}">
      <span>${c.ok ? '✅' : '⬜'} ${escapeHtml(c.label)}</span>
      <strong>${c.ok ? `+${c.points}` : `0/${c.points}`}</strong>
    </div>
  `).join('');
  if (res.score === res.maxScore) {
    playCoin();
    spawnConfetti();
    setByte('cool', `Краса! Вправа «${currentLevel.title}» на 12/12!`);
  } else {
    playTick();
    setByte('sus', `Зараз ${res.score}/12. Глянь підказку в чеклисті перевірки.`);
  }
  $('checkModal').classList.add('open');
});

$('submitBtn').addEventListener('click', () => reportModal.open());
$('profileBtn').addEventListener('click', () => profileModal.open());
$('guideBtn').addEventListener('click', () => $('guideModal').classList.add('open'));

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(btn.dataset.closeModal)?.classList.remove('open'));
});
document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.remove('open'); });
});

const soundBtn = $('soundBtn');
setMuted(localStorage.getItem('kod_avtomat_muted') === '1');
soundBtn.textContent = isMuted() ? '🔇' : '🔊';
soundBtn.addEventListener('click', () => {
  const muted = toggleMute();
  localStorage.setItem('kod_avtomat_muted', muted ? '1' : '0');
  soundBtn.textContent = muted ? '🔇' : '🔊';
});

initWinterMode('winterBtn');
updateProfileBtn();
if (craftScoreHud) craftScoreHud.textContent = String(state.points || 0);
switchMode(activeMode);
loadLevel(currentLevel.id);
