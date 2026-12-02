import { LEVELS, getLevelById, buildCleanSampleSrcdoc } from './levels.js';
import { initBot, botSay, botFlyTo, botTriggerMeme, REACTIONS } from './bot.js';
import { evaluateCode } from './evaluator.js';
import { createSlotMachine, SPIN_COST } from './slot-machine.js';
import { createArcadeModal } from './arcade-modal.js';
import { createCertificateModal } from './certificate.js';
import { playCoin, playSuccess, toggleMute } from './sound.js';
import { escapeHtml, buildPreviewSrcdoc } from './utils.js';
import { highlightCode } from './highlighter.js';
import { spawnConfetti, spawnSparks } from './fx.js';
import { showFullscreenMeme, showMemeFromPool } from './meme-overlay.js';
import { unlockAchievement } from './achievements.js';
import { createQuizModal } from './quiz.js';
import { createShopModal } from './shop.js';
import { createTutorial } from './tutorial.js';

const HINT_COST = 2;

const STORAGE_KEY = 'kod_avtomat_state_v2';
const $ = (id) => document.getElementById(id);

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialLevel = LEVELS[0];
const saved = loadSavedState();

const state = {
  levelId: saved?.levelId || initialLevel.id,
  coins: typeof saved?.coins === 'number' ? saved.coins : 3,
  coinShards: typeof saved?.coinShards === 'number' ? Math.max(0, Math.min(3, saved.coinShards)) : 0,
  spins: typeof saved?.spins === 'number' ? saved.spins : 0,
  hintsUsed: typeof saved?.hintsUsed === 'number' ? saved.hintsUsed : 0,
  deckIndex: typeof saved?.deckIndex === 'number' ? saved.deckIndex : 0,
  activeTab: 'html',
  code: saved?.code || { ...initialLevel.starterCode },
  lastEval: null
};

let saveTimer = null;
let previewTimer = null;

function persistState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        levelId: state.levelId,
        coins: state.coins,
        coinShards: state.coinShards,
        spins: state.spins,
        hintsUsed: state.hintsUsed,
        deckIndex: state.deckIndex,
        code: state.code
      }));
    } catch {
      // Ignore storage quota errors
    }
  }, 180);
}

const editorEl = $('codeEditor');
const highlightEl = $('codeHighlight');
const gutterEl = $('lineGutter');
const dropZoneEl = $('editorDropZone');
const previewFrame = $('previewFrame');
const sampleFrame = $('sampleFrame');
const previewErrEl = $('previewError');
const coinCountEl = $('coinCount');
const farmBtn = $('farmBtn');
const scoreTextEl = $('scoreText');

function updateCoinsUI() {
  coinCountEl.textContent = String(state.coins);
  farmBtn.classList.toggle('btn-pulse', state.coins < SPIN_COST);
}

function syncEditorVisuals() {
  const val = editorEl.value;
  highlightEl.innerHTML = highlightCode(val, state.activeTab);
  const count = val.split('\n').length;
  gutterEl.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');
}

function updateCursorPos() {
  const before = editorEl.value.slice(0, editorEl.selectionStart);
  const lines = before.split('\n');
  $('cursorPos').textContent = `Рядок ${lines.length}, Кол ${lines[lines.length - 1].length + 1}`;
}

function renderPreview() {
  previewErrEl.textContent = '';
  previewErrEl.classList.remove('visible');
  previewFrame.srcdoc = buildPreviewSrcdoc(state.code);
}

function scheduleLivePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 350);
}

window.addEventListener('message', (e) => {
  if (e.data?.type === 'preview-error') {
    previewErrEl.textContent = `JS помилка: ${e.data.message}`;
    previewErrEl.classList.add('visible');
  }
});

function switchEditorTab(tab) {
  state.code[state.activeTab] = editorEl.value;
  state.activeTab = tab;
  editorEl.value = state.code[tab];
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  const metaMap = {
    html: 'index.html (тіло форми)',
    css: 'style.css (оформлення й валідація)',
    js: 'script.js (події, localStorage, API НБУ)'
  };
  $('activeTabMeta').textContent = metaMap[tab];
  syncEditorVisuals();
  updateCursorPos();
}

function insertAtCursor(item, sparkX, sparkY) {
  if (item.lang && item.lang !== state.activeTab) {
    switchEditorTab(item.lang);
  }
  const start = editorEl.selectionStart ?? editorEl.value.length;
  const end = editorEl.selectionEnd ?? editorEl.value.length;
  const before = editorEl.value.slice(0, start);
  const after = editorEl.value.slice(end);
  const prefix = before && !before.endsWith('\n') ? '\n' : '';
  const inserted = `${prefix}${item.code}\n`;

  editorEl.value = before + inserted + after;
  state.code[state.activeTab] = editorEl.value;
  const nextCaret = before.length + inserted.length;
  editorEl.selectionStart = editorEl.selectionEnd = nextCaret;
  editorEl.focus();

  syncEditorVisuals();
  updateCursorPos();
  renderPreview();
  persistState();

  if (sparkX && sparkY) {
    spawnSparks(sparkX, sparkY, item.isJunk ? '#f43f5e' : '#22d3ee', 12);
  }
}

function openCheckModal(evalRes) {
  $('checkModalScore').textContent = `${evalRes.score} / ${evalRes.maxScore}`;
  const rows = evalRes.criteria.map((c) => `
    <div class="check-item${c.ok ? ' ok' : ''}">
      <span class="check-dot">${c.ok ? '✓' : '○'}</span>
      <span>${escapeHtml(c.label)}</span>
      <span class="check-pts">${c.ok ? `+${c.pts}` : `0/${c.pts}`}</span>
    </div>
  `);
  if (evalRes.hasJunk) {
    rows.push(`
      <div class="check-item junk-warn">
        <span class="check-dot">!</span>
        <span>У коді знайдено сміттєвий блок, прибери зайве!</span>
        <span class="check-pts">-2</span>
      </div>
    `);
  }
  $('checkModalList').innerHTML = rows.join('');
  $('checkModal').classList.add('open');
}

function runEvaluation(showModal = false) {
  state.code[state.activeTab] = editorEl.value;
  renderPreview();
  const res = evaluateCode(state.code);
  state.lastEval = res;
  scoreTextEl.textContent = `${res.score} / ${res.maxScore}`;
  persistState();

  if (!showModal) return res;
  openCheckModal(res);

  if (res.hasJunk) {
    botFlyTo('editor');
    showMemeFromPool(['fire', 'spongebob']);
    botTriggerMeme('junkPenalty');
  } else if (res.score === res.maxScore) {
    playSuccess();
    spawnConfetti();
    showMemeFromPool(['gigachad', 'rainbow']);
    unlockAchievement('gigachad_12');
    if (state.hintsUsed === 0) unlockAchievement('no_hints_pro');
    botFlyTo('preview');
    botTriggerMeme('scorePerfect');
  } else if (res.score >= 8) {
    botFlyTo('preview');
    botSay(REACTIONS.scoreGood(res.score), { emotion: 'happy', sticker: { icon: '🔥', title: `${res.score} / 12`, accent: 'cyan' } });
  } else {
    botFlyTo('preview');
    showMemeFromPool(['thinking', 'gosling']);
    botSay(REACTIONS.scoreLow(res.score), { emotion: 'sus' });
  }
  return res;
}

function buyHint() {
  const res = runEvaluation(false);
  if (res.score === res.maxScore && !res.hasJunk) {
    botSay('У тебе вже 12 із 12, підказка не потрібна 😎', { emotion: 'cool' });
    return;
  }
  if (state.coins < HINT_COST) {
    showMemeFromPool(['pain', 'mort']);
    botTriggerMeme('noCoins');
    return;
  }

  state.coins -= HINT_COST;
  state.hintsUsed += 1;
  updateCoinsUI();
  persistState();
  playCoin();
  $('checkModal').classList.remove('open');
  botFlyTo('editor');

  if (res.hasJunk) {
    botSay('Платна підказка: видали з HTML зайві теги (<marquee> або фейкову кнопку «безкоштовні 12 балів»).', {
      emotion: 'sus',
      sticker: { icon: '💡', title: 'ПІДКАЗКА (-2 🪙)', accent: 'amber' },
      duration: 0,
      pinnableHint: true
    });
    return;
  }

  const nextMissing = res.criteria.find((c) => !c.ok);
  if (nextMissing) {
    botSay(nextMissing.hint, {
      emotion: 'happy',
      sticker: { icon: '💡', title: 'ПІДКАЗКА (-2 🪙)', accent: 'amber' },
      duration: 0,
      pinnableHint: true
    });
  }
}

function setPreviewMode(mode) {
  const showSample = mode === 'sample';
  previewFrame.classList.toggle('hidden', showSample);
  sampleFrame.classList.toggle('hidden', !showSample);
  $('viewMineBtn').classList.toggle('active', !showSample);
  $('viewMineBtn').setAttribute('aria-selected', String(!showSample));
  $('viewSampleBtn').classList.toggle('active', showSample);
  $('viewSampleBtn').setAttribute('aria-selected', String(showSample));
}

function populateLevelSelect() {
  const select = $('levelSelect');
  select.innerHTML = LEVELS.map((lvl) => (
    `<option value="${escapeHtml(lvl.id)}"${lvl.id === state.levelId ? ' selected' : ''}>${escapeHtml(lvl.title)}</option>`
  )).join('') + '<option value="soon" disabled>Рівень 2: Анкета замовлення (скоро)</option>';

  select.addEventListener('change', () => {
    const lvl = getLevelById(select.value);
    state.levelId = lvl.id;
    state.code = { ...lvl.starterCode };
    switchEditorTab('html');
    renderPreview();
    runEvaluation(false);
    persistState();
  });
}

const adjustCoinsBy = (delta) => {
  state.coins = Math.max(0, state.coins + delta);
  updateCoinsUI();
  persistState();
};

const tutorial = createTutorial({
  onReward: adjustCoinsBy,
  onMobileSwitch: (target) => {
    $('workspace').dataset.mobileView = target;
    document.querySelectorAll('.mobile-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobileTarget === target);
    });
  }
});

// Init modules
initBot({
  botElement: $('flyingBot'),
  dockElement: $('botDock'),
  dockStatusElement: $('botDockStatus'),
  getCoins: () => state.coins,
  adjustCoins: adjustCoinsBy
});
if (tutorial.shouldAutoStart()) {
  setTimeout(() => tutorial.open(), 420);
} else {
  setTimeout(() => botTriggerMeme('welcome'), 350);
}

createSlotMachine({
  leverEl: $('lever'),
  leverImgEl: $('leverImg'),
  reelEls: [$('reel0'), $('reel1'), $('reel2')],
  trayEl: $('tray'),
  spinCountEl: $('spinCount'),
  getLevel: () => getLevelById(state.levelId),
  getState: () => state,
  onSpendCoins: (cost) => adjustCoinsBy(-cost),
  onSpinDone: () => { state.spins += 1; state.deckIndex += 1; persistState(); },
  onInsertSnippet: insertAtCursor
});

const moleGame = createArcadeModal({
  modalEl: $('moleModal'),
  dialogEl: $('arcadeDialog'),
  tabBtns: document.querySelectorAll('.arcade-tab'),
  molePane: $('molePane'),
  rainPane: $('rainPane'),
  moleLegend: $('moleLegend'),
  rainLegend: $('rainLegend'),
  lawnEl: $('lawn'),
  canvasEl: $('rainCanvas'),
  timerEl: $('moleTimer'),
  timerFillEl: $('arcadeTimerFill'),
  earnedEl: $('moleEarned'),
  shardMeterEl: $('shardMeter'),
  shardTextEl: $('shardText'),
  comboEl: $('moleCombo'),
  rushBadgeEl: $('arcadeRush'),
  startBtn: $('startMoleBtn'),
  getCoins: () => state.coins,
  getShards: () => state.coinShards,
  onShardsChange: (val) => { state.coinShards = val; persistState(); },
  onCoinDelta: adjustCoinsBy
});

const certModal = createCertificateModal({
  modalEl: $('certModal'),
  nameInput: $('studentName'),
  classInput: $('studentClass'),
  scoreEl: $('certScore'),
  spinsEl: $('certSpins'),
  criteriaCountEl: $('certCriteriaCount'),
  breakdownEl: $('certBreakdown'),
  downloadBtn: $('downloadHtmlBtn'),
  copyBtn: $('copyReportBtn'),
  getReportData: () => ({
    evalResult: runEvaluation(false),
    spins: state.spins,
    hintsUsed: state.hintsUsed,
    code: { ...state.code },
    levelTitle: getLevelById(state.levelId).title
  })
});

const quizModal = createQuizModal({
  onReward: adjustCoinsBy,
  onCorrect: ({ reward, streak }) => {
    if (streak >= 3) showFullscreenMeme('rainbow');
    botSay(streak >= 3 ? `Серія ${streak}! +${reward} 🪙 на базу!` : 'Красава! Тримай монетку 🪙', { emotion: 'happy' });
  },
  onWrong: () => botSay('Нічого, глянь пояснення нижче. Це питання ще трапиться!', { emotion: 'sus' })
});

const shopModal = createShopModal({
  getCoins: () => state.coins,
  spendCoins: (cost) => adjustCoinsBy(-cost),
  onBuy: (_cat, item) => botSay(`Оновив «${item.name}», виглядає круто 🔥`, { emotion: 'cool' })
});

// Editor bindings + Drag & Drop
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchEditorTab(btn.dataset.tab));
});

editorEl.addEventListener('input', () => {
  const prevLen = (state.code[state.activeTab] || '').length;
  state.code[state.activeTab] = editorEl.value;
  syncEditorVisuals();
  updateCursorPos();
  scheduleLivePreview();
  persistState();
  if (prevLen - editorEl.value.length > 35) {
    botFlyTo('editor');
    showMemeFromPool(['huh', 'nervous', 'shocked']);
    botTriggerMeme('bigDelete');
  }
});

editorEl.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = editorEl.selectionStart;
    const end = editorEl.selectionEnd;
    editorEl.value = editorEl.value.slice(0, start) + '  ' + editorEl.value.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = start + 2;
    state.code[state.activeTab] = editorEl.value;
    syncEditorVisuals();
    scheduleLivePreview();
    persistState();
  }
});

editorEl.addEventListener('scroll', () => {
  gutterEl.scrollTop = editorEl.scrollTop;
  highlightEl.scrollTop = editorEl.scrollTop;
  highlightEl.scrollLeft = editorEl.scrollLeft;
});
editorEl.addEventListener('click', updateCursorPos);
editorEl.addEventListener('keyup', updateCursorPos);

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
    botFlyTo('editor');
    botSay(item.joke, {
      emotion: item.isJunk ? 'cringe' : item.isBuggy ? 'sus' : 'happy',
      sticker: item.isJunk ? { icon: '🔥', title: 'THIS IS FINE', accent: 'red' } : null
    });
  } catch {
    // Ignore invalid drag payload
  }
});

// Controls & Modals
$('viewMineBtn').addEventListener('click', () => setPreviewMode('mine'));
$('viewSampleBtn').addEventListener('click', () => setPreviewMode('sample'));
$('refreshPreviewBtn').addEventListener('click', () => {
  state.code[state.activeTab] = editorEl.value;
  renderPreview();
});

$('resetCodeBtn').addEventListener('click', () => {
  const lvl = getLevelById(state.levelId);
  state.code = { ...lvl.starterCode };
  editorEl.value = state.code[state.activeTab];
  syncEditorVisuals();
  renderPreview();
  runEvaluation(false);
  persistState();
  botSay('Код скинуто до стартового шаблону.');
});

$('checkBtn').addEventListener('click', () => runEvaluation(true));
$('hintBtn').addEventListener('click', buyHint);
$('checkHintBtn').addEventListener('click', buyHint);
$('farmBtn').addEventListener('click', moleGame.open);
$('shopBtn').addEventListener('click', shopModal.open);
$('quizBtn').addEventListener('click', quizModal.open);
$('submitBtn').addEventListener('click', certModal.open);
$('tourBtn').addEventListener('click', () => tutorial.open(0));
$('soundBtn').addEventListener('click', () => {
  $('soundBtn').textContent = toggleMute() ? '🔇' : '🔊';
});

const closeModalById = (id) => {
  if (id === 'moleModal') moleGame.close();
  else if (id === 'certModal') certModal.close();
  else if (id === 'quizModal') quizModal.close();
  else if (id === 'shopModal') shopModal.close();
  else if (id === 'checkModal') $('checkModal').classList.remove('open');
};

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => closeModalById(btn.dataset.closeModal));
});

document.querySelectorAll('.modal-backdrop').forEach((bg) => {
  bg.addEventListener('click', (e) => { if (e.target === bg) closeModalById(bg.id); });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['quizModal', 'shopModal', 'checkModal'].forEach(closeModalById);
  }
});

document.querySelectorAll('.mobile-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('workspace').dataset.mobileView = btn.dataset.mobileTarget;
    document.querySelectorAll('.mobile-tab').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

// Bootstrap
shopModal.applyEquipped();
populateLevelSelect();
sampleFrame.srcdoc = buildCleanSampleSrcdoc();
editorEl.value = state.code[state.activeTab];
$('spinCount').textContent = String(state.spins);
syncEditorVisuals();
updateCursorPos();
updateCoinsUI();
renderPreview();
runEvaluation(false);
