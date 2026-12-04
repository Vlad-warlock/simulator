import { LEVELS_G7, getLevelG7ById } from './levels-py.js';
import { evaluatePythonCode } from './evaluator-py.js';
import { QUIZ_QUESTIONS_PY, BUG_FEATURE_DECK_PY, SYNTAX_PUZZLES_PY, CODE_RAIN_POOL_PY } from './arcade-data-py.js';
import { createPythonCertificateModal } from './certificate-py.js';
import { createTkDesktopView } from './tk-desktop.js';
import { createG7TourDemo } from './tour-demo.js';
import { initBot, botSay, botFlyTo, flyCurveTo, botTriggerMeme, syncMobileBotMode, REACTIONS } from '../bot.js';
import { createSlotMachine, SPIN_COST } from '../slot-machine.js?v=9';
import { createArcadeModal } from '../arcade-modal.js?v=11';
import { playCoin, playSuccess, toggleMute } from '../sound.js';
import { escapeHtml } from '../utils.js';
import { spawnConfetti } from '../fx.js';
import { showFullscreenMeme, showMemeFromPool } from '../meme-overlay.js';
import { unlockAchievement } from '../achievements.js';
import { createQuizModal } from '../quiz.js';
import { createShopModal } from '../shop.js?v=9';
import { createTutorial } from '../tutorial.js';
import { saveRollingBackup, loadRollingBackup } from '../code-guard.js';
import { createProfileModal, getActiveStudent, syncActiveProfileSnapshot } from '../profiles.js';
import { createEditorPanel } from '../editor-panel.js';
import { createMobileShell } from '../mobile-shell.js';
import { initWinterMode } from '../winter.js?v=2';

const HINT_COST = 2;
const STORAGE_KEY = 'kod_avtomat_g7_state_v1';
const G7_PREFIX = 'kod_avtomat_g7_';
const $ = (id) => document.getElementById(id);

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : loadRollingBackup(G7_PREFIX);
  } catch {
    return loadRollingBackup(G7_PREFIX);
  }
}

const initialLevel = LEVELS_G7[0];
const saved = loadSavedState();

const state = {
  levelId: saved?.levelId || initialLevel.id,
  coins: typeof saved?.coins === 'number' ? saved.coins : 3,
  coinShards: typeof saved?.coinShards === 'number' ? Math.max(0, Math.min(3, saved.coinShards)) : 0,
  spins: typeof saved?.spins === 'number' ? saved.spins : 0,
  hintsUsed: typeof saved?.hintsUsed === 'number' ? saved.hintsUsed : 0,
  deckIndex: typeof saved?.deckIndex === 'number' ? saved.deckIndex : 0,
  activeTab: 'py',
  code: saved?.code?.py !== undefined ? saved.code : { ...initialLevel.starterCode },
  lastEval: null
};

let saveTimer = null;
let previewTimer = null;

function flushPersist() {
  clearTimeout(saveTimer);
  const payload = {
    levelId: state.levelId,
    coins: state.coins,
    coinShards: state.coinShards,
    spins: state.spins,
    hintsUsed: state.hintsUsed,
    deckIndex: state.deckIndex,
    code: state.code
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
  saveRollingBackup(payload, G7_PREFIX);
  syncActiveProfileSnapshot(state.lastEval ? `${state.lastEval.score}/${state.lastEval.maxScore}` : null);
}

function persistState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushPersist();
  }, 180);
}

function flushIfPending() {
  if (saveTimer !== null) {
    saveTimer = null;
    flushPersist();
  }
}

const editorEl = $('codeEditor');
const coinCountEl = $('coinCount');
const farmBtn = $('farmBtn');
const scoreTextEl = $('scoreText');

function updateCoinsUI() {
  coinCountEl.textContent = String(state.coins);
  farmBtn.classList.toggle('btn-pulse', state.coins < SPIN_COST);
}

const tkDesktop = createTkDesktopView({
  windowEl: $('tkWindow'),
  emptyEl: $('tkEmptyState'),
  geomHudEl: $('tkGeomHud'),
  zeroBadgeEl: $('tkZeroBadge'),
  titleEl: $('tkWindowTitle'),
  keyBtn: $('tkKeyBtn'),
  clickBtn: $('tkClickBtn'),
  resetBtn: $('tkResetBtn'),
  screenEl: $('tkScreen'),
  msgBackdropEl: $('tkMsgBoxBackdrop'),
  msgTitleEl: $('tkMsgBoxTitle'),
  msgTextEl: $('tkMsgBoxText'),
  msgOkBtn: $('tkMsgBoxOk'),
  msgCloseXBtn: $('tkMsgBoxCloseX'),
  previewErrEl: $('previewError'),
  getPythonCode: () => state.code.py,
  onBeforeInteraction: () => {
    if (previewTimer !== null) renderDesktopNow();
  }
});

function renderDesktopNow() {
  clearTimeout(previewTimer);
  previewTimer = null;
  tkDesktop.render();
  runEvaluation(false);
}

function scheduleLivePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderDesktopNow, 320);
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
  if (showModal) renderDesktopNow();
  const res = evaluatePythonCode(state.code);
  state.lastEval = res;
  scoreTextEl.textContent = `${res.score} / ${res.maxScore}`;
  persistState();

  if (!showModal) return res;
  openCheckModal(res);

  if (res.hasJunk) {
    botFlyTo('preview');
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
    botSay(REACTIONS.scoreLow(res.score), { emotion: 'sus' });
  }
  return res;
}

function pointByteToTarget(target, message, emotion = 'happy') {
  if (window.innerWidth <= 980) {
    mobileShell.setMobileView('code');
  }
  const pt = target ? editorPanel.focusLine(target.lang, target.line) : null;
  if (pt) {
    flyCurveTo(pt.x, pt.y, { duration: 700, trail: true });
  } else {
    botFlyTo('editor');
  }
  botSay(message, {
    emotion,
    sticker: { icon: '💡', title: 'ПІДКАЗКА (-2 🪙)', accent: 'amber' },
    duration: 0,
    pinnableHint: true
  });
}

function buyHint() {
  const res = runEvaluation(false);
  if (res.score === res.maxScore && !res.hasJunk) {
    botSay('У тебе вже 12 із 12, підказка не потрібна 😎', { emotion: 'cool' });
    return;
  }
  if (state.coins < HINT_COST) {
    botTriggerMeme('noCoins');
    return;
  }

  state.coins -= HINT_COST;
  state.hintsUsed += 1;
  updateCoinsUI();
  persistState();
  playCoin();
  $('checkModal').classList.remove('open');

  if (res.hasJunk) {
    pointByteToTarget(
      res.junkTarget,
      `Видали у рядку ${res.junkTarget?.line || 1} сміттєвий або небезпечний код (while True, destroy, ВІРУС чи eval).`,
      'sus'
    );
    return;
  }

  const nextMissing = res.criteria.find((c) => !c.ok);
  if (nextMissing) {
    pointByteToTarget(nextMissing.target, nextMissing.hint, 'happy');
  }
}

function setPreviewMode(mode) {
  const showTask = mode === 'sample';
  $('tkDesktopPane').classList.toggle('hidden', showTask);
  $('taskPane').classList.toggle('hidden', !showTask);
  $('viewMineBtn').classList.toggle('active', !showTask);
  $('viewMineBtn').setAttribute('aria-selected', String(!showTask));
  $('viewSampleBtn').classList.toggle('active', showTask);
  $('viewSampleBtn').setAttribute('aria-selected', String(showTask));
}

const adjustCoinsBy = (delta) => {
  state.coins = Math.max(0, state.coins + delta);
  updateCoinsUI();
  persistState();
};

const mobileShell = createMobileShell({
  editorEl,
  onCodeViewVisible: () => editorPanel.syncVisuals(),
  onQuickPreview: () => {
    state.code[state.activeTab] = editorEl.value;
    setPreviewMode('mine');
    renderDesktopNow();
  },
  onMobileViewChange: syncMobileBotMode
});

initBot({
  botElement: $('flyingBot'),
  dockElement: $('botDock'),
  dockStatusElement: $('botDockStatus'),
  getCoins: () => state.coins,
  adjustCoins: adjustCoinsBy
});

const editorPanel = createEditorPanel({
  editorEl,
  highlightEl: $('codeHighlight'),
  gutterEl: $('lineGutter'),
  dropZoneEl: $('editorDropZone'),
  cursorPosEl: $('cursorPos'),
  tabMetaEl: $('activeTabMeta'),
  resetBtn: $('resetCodeBtn'),
  undoBtn: $('undoResetBtn'),
  quickbarEl: $('editorQuickbar'),
  quickUndoBtn: $('editorUndoBtn'),
  delLineBtn: $('editorDelLineBtn'),
  doneBtn: $('editorDoneBtn'),
  getState: () => state,
  getLevel: () => getLevelG7ById(state.levelId),
  onCodeChange: (immediate) => {
    if (immediate) renderDesktopNow();
    else scheduleLivePreview();
    persistState();
  },
  onImmediateSave: () => {
    renderDesktopNow();
    runEvaluation(false);
    flushPersist();
  },
  onOpenProfile: () => profileModal.open(),
  onInsertedWhileHidden: mobileShell.notifyHiddenCodeInsert,
  tabMeta: { py: 'практична_4.py (Python · Tkinter)' },
  storagePrefix: G7_PREFIX,
  indentUnit: '    '
});

function populateLevelSelect() {
  const select = $('levelSelect');
  select.innerHTML = LEVELS_G7.map((lvl) => (
    `<option value="${escapeHtml(lvl.id)}"${lvl.id === state.levelId ? ' selected' : ''}>${escapeHtml(lvl.title)}</option>`
  )).join('') + '<option value="soon" disabled>ПР №5: Олімпійський прапор (скоро)</option>';
}

const slotMachine = createSlotMachine({
  leverEl: $('lever'),
  leverImgEl: $('leverImg'),
  reelEls: [$('reel0'), $('reel1'), $('reel2')],
  trayEl: $('tray'),
  spinCountEl: $('spinCount'),
  modeTabBtns: document.querySelectorAll('.dispenser-mode-btn'),
  slotCabinetEl: $('slotCabinet'),
  caseCabinetEl: $('caseCabinet'),
  openCaseBtn: $('openCaseBtn'),
  trayHeadTextEl: $('trayHeadText'),
  getLevel: () => getLevelG7ById(state.levelId),
  getState: () => state,
  getEvalResult: () => runEvaluation(false),
  onSpendCoins: (cost) => adjustCoinsBy(-cost),
  onSpinDone: () => { state.spins += 1; state.deckIndex += 1; persistState(); },
  onInsertSnippet: editorPanel.insertAtCursor
});

const tourDemo = createG7TourDemo({
  getState: () => state,
  editorEl,
  editorPanel,
  getSlotMachine: () => slotMachine,
  tkDesktop,
  renderDesktopNow,
  setPreviewMode,
  runEvaluation
});

const tutorial = createTutorial({
  onReward: adjustCoinsBy,
  onMobileSwitch: mobileShell.setMobileView,
  onOpen: tourDemo.onOpen,
  onClose: tourDemo.onClose,
  steps: tourDemo.steps,
  storageKey: 'kod_avtomat_g7_tutorial_v1',
  doneMessage: 'Розбір пройдено! Тримай +2 🪙, час зібрати ПР №4 🚀'
});

const activeOnBoot = getActiveStudent();
if (activeOnBoot && state.spins === 0 && tutorial.shouldAutoStart()) {
  setTimeout(() => tutorial.open(), 420);
} else if (activeOnBoot) {
  setTimeout(() => botTriggerMeme('welcome'), 350);
}

const moleGame = createArcadeModal({
  modalEl: $('moleModal'), dialogEl: $('arcadeDialog'), tabBtns: document.querySelectorAll('.arcade-tab'),
  bugfixPane: $('bugfixPane'), puzzlePane: $('puzzlePane'), molePane: $('molePane'), rainPane: $('rainPane'),
  bugfixLegend: $('bugfixLegend'), puzzleLegend: $('puzzleLegend'), moleLegend: $('moleLegend'), rainLegend: $('rainLegend'),
  lawnEl: $('lawn'), canvasEl: $('rainCanvas'), timerEl: $('moleTimer'), timerFillEl: $('arcadeTimerFill'),
  earnedEl: $('moleEarned'), shardMeterEl: $('shardMeter'), shardTextEl: $('shardText'),
  comboEl: $('moleCombo'), rushBadgeEl: $('arcadeRush'), casualLimitEl: $('casualLimitBanner'),
  startBtn: $('startMoleBtn'),
  getCoins: () => state.coins,
  getShards: () => state.coinShards,
  onShardsChange: (val) => { state.coinShards = val; persistState(); },
  onCoinDelta: adjustCoinsBy,
  bugfixDeck: BUG_FEATURE_DECK_PY,
  puzzleItems: SYNTAX_PUZZLES_PY,
  rainTokenPool: CODE_RAIN_POOL_PY,
  rainPaddleLabel: 'Tk()',
  rainShowcaseHint: 'Лови команди Tkinter · Уникай SyntaxError'
});

const certModal = createPythonCertificateModal({
  modalEl: $('certModal'),
  nameInput: $('studentName'),
  classInput: $('studentClass'),
  scoreEl: $('certScore'),
  spinsEl: $('certSpins'),
  criteriaCountEl: $('certCriteriaCount'),
  breakdownEl: $('certBreakdown'),
  sigBoxEl: $('certSigBox'),
  verifyInputEl: $('verifyPyInput'),
  verifyResultEl: $('verifyPyResult'),
  downloadBtn: $('downloadPyBtn'),
  copyBtn: $('copyReportBtn'),
  getActiveStudent,
  getReportData: () => ({
    evalResult: runEvaluation(false),
    spins: state.spins,
    hintsUsed: state.hintsUsed,
    code: { ...state.code },
    levelTitle: getLevelG7ById(state.levelId).title
  })
});

const quizModal = createQuizModal({
  onReward: adjustCoinsBy,
  onCorrect: ({ reward, streak }) => {
    if (streak >= 3) showFullscreenMeme('rainbow');
    botSay(streak >= 3 ? `Серія ${streak}! +${reward} 🪙 на базу!` : 'Красава! Тримай монетку 🪙', { emotion: 'happy' });
  },
  onWrong: () => botSay('Нічого, глянь пояснення нижче. Це питання ще трапиться!', { emotion: 'sus' }),
  questions: QUIZ_QUESTIONS_PY,
  storageKey: 'kod_avtomat_g7_quiz_v1'
});

const shopModal = createShopModal({
  getCoins: () => state.coins,
  spendCoins: (cost) => adjustCoinsBy(-cost),
  onBuy: (_cat, item) => botSay(`Оновив «${item.name}», виглядає круто 🔥`, { emotion: 'cool' })
});

function updateProfileBtn() {
  const st = getActiveStudent();
  $('profileBtn').textContent = st ? `👤 ${st.name.split(' ')[0]} · ${st.cls}` : '👤 Увійти';
}

const profileModal = createProfileModal({
  onBeforeSwitch: () => {
    state.code[state.activeTab] = editorEl.value;
    flushPersist();
  },
  onRestoreSnapshot: editorPanel.restoreFromSnapshot,
  onProfileChanged: () => {
    updateProfileBtn();
    if (state.spins === 0 && tutorial.shouldAutoStart()) setTimeout(() => tutorial.open(), 320);
  },
  snapshotPrefix: G7_PREFIX,
  defaultClass: '7 клас'
});

$('viewMineBtn').addEventListener('click', () => setPreviewMode('mine'));
$('viewSampleBtn').addEventListener('click', () => setPreviewMode('sample'));
$('refreshPreviewBtn').addEventListener('click', () => {
  state.code[state.activeTab] = editorEl.value;
  setPreviewMode('mine');
  renderDesktopNow();
});

$('checkBtn').addEventListener('click', () => runEvaluation(true));
$('hintBtn').addEventListener('click', buyHint);
$('checkHintBtn').addEventListener('click', buyHint);
$('farmBtn').addEventListener('click', moleGame.open);
$('shopBtn').addEventListener('click', shopModal.open);
$('quizBtn').addEventListener('click', quizModal.open);
$('submitBtn').addEventListener('click', certModal.open);
$('profileBtn').addEventListener('click', profileModal.open);
$('tourBtn').addEventListener('click', () => tutorial.open(0));
$('soundBtn').addEventListener('click', () => { $('soundBtn').textContent = toggleMute() ? '🔇' : '🔊'; });

const closeModalById = (id) => {
  if (id === 'moleModal') moleGame.close();
  else if (id === 'certModal') certModal.close();
  else if (id === 'quizModal') quizModal.close();
  else if (id === 'shopModal') shopModal.close();
  else if (id === 'profileModal') profileModal.close();
  else if (id === 'checkModal') $('checkModal').classList.remove('open');
};

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => closeModalById(btn.dataset.closeModal));
});
document.querySelectorAll('.modal-backdrop').forEach((bg) => {
  bg.addEventListener('click', (e) => { if (e.target === bg) closeModalById(bg.id); });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') ['quizModal', 'shopModal', 'checkModal', 'profileModal'].forEach(closeModalById);
});

window.addEventListener('beforeunload', flushIfPending);
window.addEventListener('pagehide', flushIfPending);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushIfPending(); });

// Bootstrap
updateProfileBtn();
shopModal.applyEquipped();
initWinterMode('winterBtn');
populateLevelSelect();
editorEl.value = state.code[state.activeTab];
$('spinCount').textContent = String(state.spins);
editorPanel.syncVisuals();
editorPanel.updateCursorPos();
updateCoinsUI();
renderDesktopNow();
runEvaluation(false);
if (!activeOnBoot) {
  setTimeout(() => profileModal.open(), 220);
}
