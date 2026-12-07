import { GRADE8_LEVELS } from './levels-g8.js';
import { evaluateGrade8Level } from './evaluator-g8.js';
import { createTkWidgetsPreview } from './tk-preview-g8.js';
import { createConveyor } from './conveyor.js';
import { createCraftBench } from './craft-bench.js';
import { highlightCode } from '../highlighter.js';
import { escapeHtml } from '../utils.js';
import { isMuted, setMuted, toggleMute, playCoin, playTick } from '../sound.js';
import { spawnConfetti } from '../fx.js';
import { initWinterMode } from '../winter.js';

const STORAGE_KEY = 'kod_avtomat_g8_v1';

const levelSelect = document.getElementById('levelSelect');
const modeButtons = document.querySelectorAll('.g8-mode-btn');
const conveyorView = document.getElementById('conveyorView');
const craftView = document.getElementById('craftView');
const previewHost = document.getElementById('tkPreviewHost');
const previewSlotConveyor = document.getElementById('previewSlotConveyor');
const previewSlotCraft = document.getElementById('previewSlotCraft');

const codeInput = document.getElementById('codeInput');
const codeHighlight = document.getElementById('codeHighlight');
const lineNums = document.getElementById('lineNums');
const editorDropZone = document.getElementById('editorDropZone');
const craftCodePeek = document.getElementById('craftCodePeek');
const levelDesc = document.getElementById('levelDesc');
const scoreText = document.getElementById('scoreText');
const craftScoreHud = document.getElementById('craftScoreHud');

const state = loadState();
let currentLevel = GRADE8_LEVELS.find((l) => l.id === state.levelId) || GRADE8_LEVELS[0];
let activeMode = state.mode || 'conveyor';
let totalPoints = state.points || 0;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return { levelId: GRADE8_LEVELS[0].id, mode: 'conveyor', points: 0, codes: {} };
}

function saveState() {
  try {
    state.levelId = currentLevel.id;
    state.mode = activeMode;
    state.points = totalPoints;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function getCurrentCode() {
  return codeInput.value;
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

const preview = createTkWidgetsPreview({
  stageEl: document.getElementById('tkStage'),
  consoleEl: document.getElementById('tkConsole'),
  statusEl: document.getElementById('tkStatusHud'),
  getCode: getCurrentCode
});

const conveyor = createConveyor({
  trackEl: document.getElementById('convTrack'),
  shredderEl: document.getElementById('shredderGate'),
  energyFillEl: document.getElementById('energyFill'),
  scoreEl: craftScoreHud,
  noteEl: document.getElementById('convNote'),
  pauseBtn: document.getElementById('convPauseBtn'),
  slowBtn: document.getElementById('convSlowBtn'),
  waveBtn: document.getElementById('convWaveBtn'),
  onInsertBlock: (block) => {
    setCode(insertSnippetIntoCode(codeInput.value, block.code, block.insertTarget));
    totalPoints += block.isTrap ? 0 : 25;
    if (craftScoreHud) craftScoreHud.textContent = String(totalPoints);
    saveState();
  }
});

const craftBench = createCraftBench({
  inventoryEl: document.getElementById('craftInventory'),
  slotsEl: document.getElementById('craftSlots'),
  outputEl: document.getElementById('craftOutput'),
  craftBtn: document.getElementById('craftBtn'),
  recipeTabsEl: document.getElementById('recipeTabs'),
  recipeHintEl: document.getElementById('recipeHint'),
  clearBtn: document.getElementById('craftClearBtn'),
  onCraftCode: (recipe) => {
    setCode(insertSnippetIntoCode(codeInput.value, recipe.resultCode, recipe.insertTarget));
    totalPoints += 35;
    if (craftScoreHud) craftScoreHud.textContent = String(totalPoints);
    saveState();
  }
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

function setCode(nextCode) {
  codeInput.value = nextCode;
  state.codes[currentLevel.id] = nextCode;
  renderEditorHighlight();
  preview.render();
  updateScoreBadge();
  saveState();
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

  if (activeMode === 'craft') {
    previewSlotCraft.appendChild(previewHost);
  } else {
    previewSlotConveyor.appendChild(previewHost);
  }
  saveState();
}

function loadLevel(levelId) {
  currentLevel = GRADE8_LEVELS.find((l) => l.id === levelId) || GRADE8_LEVELS[0];
  levelSelect.value = currentLevel.id;
  levelDesc.textContent = currentLevel.description;
  const saved = state.codes[currentLevel.id];
  codeInput.value = typeof saved === 'string' && saved.trim() ? saved : currentLevel.starterCode;
  renderEditorHighlight();
  preview.render();
  updateScoreBadge();
  conveyor.setLevel(currentLevel);
  craftBench.setLevel(currentLevel);
  saveState();
}

function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// Populate level selector
GRADE8_LEVELS.forEach((lvl) => {
  const opt = document.createElement('option');
  opt.value = lvl.id;
  opt.textContent = lvl.title;
  levelSelect.appendChild(opt);
});

levelSelect.addEventListener('change', () => {
  playTick();
  loadLevel(levelSelect.value);
});

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    playTick();
    switchMode(btn.dataset.mode);
  });
});

codeInput.addEventListener('input', () => {
  setCode(codeInput.value);
});

codeInput.addEventListener('scroll', () => {
  codeHighlight.scrollTop = codeInput.scrollTop;
  codeHighlight.scrollLeft = codeInput.scrollLeft;
  lineNums.scrollTop = codeInput.scrollTop;
});

editorDropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  editorDropZone.classList.add('is-drop-target');
});

editorDropZone.addEventListener('dragleave', () => {
  editorDropZone.classList.remove('is-drop-target');
});

editorDropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  editorDropZone.classList.remove('is-drop-target');
  const blockId = e.dataTransfer?.getData('text/plain');
  if (blockId) conveyor.pickById(blockId);
});

document.getElementById('runBtn').addEventListener('click', () => {
  playTick();
  preview.render();
});

document.getElementById('resetBtn').addEventListener('click', () => {
  playTick();
  setCode(currentLevel.starterCode);
  conveyor.setLevel(currentLevel);
  craftBench.setLevel(currentLevel);
});

document.getElementById('sampleBtn').addEventListener('click', () => {
  playTick();
  setCode(currentLevel.solutionCode);
});

document.getElementById('checkBtn').addEventListener('click', () => {
  const res = updateScoreBadge();
  document.getElementById('checkLevelName').textContent = currentLevel.title;
  document.getElementById('checkModalScore').textContent = `${res.score} / ${res.maxScore}`;
  document.getElementById('checkModalList').innerHTML = res.criteria.map((c) => `
    <div class="check-item ${c.ok ? 'pass' : 'fail'}">
      <span>${c.ok ? '✅' : '⬜'} ${escapeHtml(c.label)}</span>
      <strong>${c.ok ? `+${c.points}` : `0/${c.points}`}</strong>
    </div>
  `).join('');
  if (res.score === res.maxScore) {
    playCoin();
    spawnConfetti();
  } else {
    playTick();
  }
  openModal('checkModal');
});

function buildSignature(student, cls, res) {
  const raw = `${student}|${cls}|${currentLevel.id}|${res.score}|${codeInput.value}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `KA8-${h.toString(36).toUpperCase().padStart(6, '0')}`;
}

document.getElementById('submitBtn').addEventListener('click', () => {
  const res = updateScoreBadge();
  const passed = res.criteria.filter((c) => c.ok).length;
  const student = document.getElementById('studentName').value.trim() || 'Учень';
  const cls = document.getElementById('studentClass').value.trim() || '8 клас';
  document.getElementById('subScore').textContent = `${res.score} / ${res.maxScore}`;
  document.getElementById('subPoints').textContent = String(totalPoints);
  document.getElementById('subCrit').textContent = `${passed} / ${res.criteria.length}`;
  document.getElementById('subSigBox').textContent = `Підпис: ${buildSignature(student, cls, res)}`;
  openModal('submitModal');
});

document.getElementById('downloadPyBtn').addEventListener('click', () => {
  const res = updateScoreBadge();
  const student = document.getElementById('studentName').value.trim() || 'Учень';
  const cls = document.getElementById('studentClass').value.trim() || '8 клас';
  const sig = buildSignature(student, cls, res);
  const content = `# ${student} | ${cls} | ${currentLevel.title} | ${res.score}/${res.maxScore} | ${sig}\n${codeInput.value.trimEnd()}\n`;
  const blob = new Blob([content], { type: 'text/x-python;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${currentLevel.id}.py`;
  a.click();
  URL.revokeObjectURL(a.href);
});

document.getElementById('copyReportBtn').addEventListener('click', async () => {
  const res = updateScoreBadge();
  const student = document.getElementById('studentName').value.trim() || 'Учень';
  const cls = document.getElementById('studentClass').value.trim() || '8 клас';
  const sig = buildSignature(student, cls, res);
  const text = `${student} (${cls}) — ${currentLevel.title}: ${res.score}/${res.maxScore} | Очки: ${totalPoints} | ${sig}`;
  try {
    await navigator.clipboard.writeText(text);
    playCoin();
  } catch {
    // Ignore clipboard restrictions
  }
});

document.getElementById('guideBtn').addEventListener('click', () => openModal('guideModal'));

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) backdrop.classList.remove('open');
  });
});

const soundBtn = document.getElementById('soundBtn');
setMuted(localStorage.getItem('kod_avtomat_muted') === '1');
soundBtn.textContent = isMuted() ? '🔇' : '🔊';
soundBtn.addEventListener('click', () => {
  const muted = toggleMute();
  localStorage.setItem('kod_avtomat_muted', muted ? '1' : '0');
  soundBtn.textContent = muted ? '🔇' : '🔊';
});

initWinterMode('winterBtn');
if (craftScoreHud) craftScoreHud.textContent = String(totalPoints);
switchMode(activeMode);
loadLevel(currentLevel.id);
