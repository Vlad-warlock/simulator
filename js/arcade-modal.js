import { createMoleGame } from './mole-game.js?v=11';
import { createCodeRainGame } from './code-rain-game.js?v=11';
import { createBugFeatureGame } from './bug-feature-game.js';
import { createSyntaxPuzzleGame } from './syntax-puzzle-game.js';
import { playCoin } from './sound.js';

export const SHARDS_PER_COIN = 4;
export const MAX_CASUAL_PAID_ROUNDS = 3;
const TAB_STORAGE_KEY = 'kod_avtomat_arcade_tab';
const CASUAL_LIMIT_KEY = 'kod_avtomat_casual_limit_v1';
const VALID_TABS = new Set(['bugfix', 'puzzle', 'mole', 'rain']);
const CASUAL_TABS = new Set(['mole', 'rain']);

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadCasualUsage() {
  const today = todayKey();
  try {
    const raw = JSON.parse(localStorage.getItem(CASUAL_LIMIT_KEY) || '{}');
    if (raw.date === today && Number.isFinite(raw.used)) {
      return { date: today, used: Math.max(0, raw.used) };
    }
  } catch {
    // Ignore storage errors
  }
  return { date: today, used: 0 };
}

function saveCasualUsage(usage) {
  try {
    localStorage.setItem(CASUAL_LIMIT_KEY, JSON.stringify(usage));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedTab() {
  try {
    const val = localStorage.getItem(TAB_STORAGE_KEY);
    return VALID_TABS.has(val) ? val : 'bugfix';
  } catch {
    return 'bugfix';
  }
}

export function createArcadeModal({
  modalEl,
  dialogEl,
  tabBtns,
  bugfixPane,
  puzzlePane,
  molePane,
  rainPane,
  bugfixLegend,
  puzzleLegend,
  moleLegend,
  rainLegend,
  lawnEl,
  canvasEl,
  timerEl,
  timerFillEl,
  earnedEl,
  shardMeterEl,
  shardTextEl,
  comboEl,
  rushBadgeEl,
  casualLimitEl = null,
  startBtn,
  getCoins,
  getShards,
  onShardsChange,
  onCoinDelta,
  bugfixDeck,
  puzzleItems,
  rainTokenPool,
  rainPaddleLabel,
  rainShowcaseHint
}) {
  let activeTab = loadSavedTab();
  let currentRoundPaid = true;

  function renderCasualLimit() {
    if (!casualLimitEl) return;
    const isCasual = CASUAL_TABS.has(activeTab);
    casualLimitEl.classList.toggle('hidden', !isCasual);
    if (!isCasual) return;

    const { used } = loadCasualUsage();
    const left = Math.max(0, MAX_CASUAL_PAID_ROUNDS - used);
    const exhausted = left === 0;
    casualLimitEl.classList.toggle('exhausted', exhausted);
    casualLimitEl.textContent = exhausted
      ? `Ліміт розважальної аркади на сьогодні вичерпано (${used}/${MAX_CASUAL_PAID_ROUNDS}) — режим тренування без монет. Фарми монети у «Баг чи Фіча», «Пазлі» або «Вікторині Байта»!`
      : `Оплачуваних раундів у розважальній аркаді сьогодні: ${left} з ${MAX_CASUAL_PAID_ROUNDS} (освітні мініігри без ліміту)`;
  }

  function renderShards(minted = false) {
    const shards = Math.max(0, Math.min(SHARDS_PER_COIN - 1, getShards()));
    if (shardTextEl) shardTextEl.textContent = `${shards}/${SHARDS_PER_COIN}`;
    if (shardMeterEl) {
      shardMeterEl.querySelectorAll('.shard-seg').forEach((seg, idx) => {
        seg.classList.toggle('filled', idx < shards);
      });
      if (minted) {
        shardMeterEl.classList.remove('minted');
        void shardMeterEl.offsetWidth;
        shardMeterEl.classList.add('minted');
      }
    }
  }

  function applyShardDelta(delta, roundEarned) {
    if (CASUAL_TABS.has(activeTab) && !currentRoundPaid) {
      return { roundDelta: 0, minted: 0, lost: 0 };
    }
    let nextShards = getShards();
    if (delta > 0) {
      const total = nextShards + delta;
      const minted = Math.floor(total / SHARDS_PER_COIN);
      nextShards = total % SHARDS_PER_COIN;
      onShardsChange(nextShards);
      if (minted > 0) {
        onCoinDelta(minted);
        playCoin();
      }
      renderShards(minted > 0);
      return { roundDelta: minted, minted, lost: 0 };
    }

    if (delta < 0) {
      const total = nextShards + delta;
      if (total >= 0) {
        onShardsChange(total);
        renderShards(false);
        return { roundDelta: 0, minted: 0, lost: 0 };
      }
      const walletCoins = getCoins();
      const coinsNeeded = Math.ceil(Math.abs(total) / SHARDS_PER_COIN);
      const lost = Math.min(walletCoins, coinsNeeded);
      if (lost > 0) {
        onCoinDelta(-lost);
        nextShards = ((total % SHARDS_PER_COIN) + SHARDS_PER_COIN) % SHARDS_PER_COIN;
      } else {
        nextShards = 0;
      }
      onShardsChange(nextShards);
      renderShards(false);
      return { roundDelta: -Math.min(roundEarned, lost), minted: 0, lost };
    }

    return { roundDelta: 0, minted: 0, lost: 0 };
  }

  function triggerShake() {
    if (!dialogEl) return;
    dialogEl.classList.remove('modal-shake');
    void dialogEl.offsetWidth;
    dialogEl.classList.add('modal-shake');
    setTimeout(() => dialogEl.classList.remove('modal-shake'), 320);
  }

  const shared = {
    timerEl,
    timerFillEl,
    earnedEl,
    comboEl,
    rushBadgeEl,
    startBtn,
    onShardDelta: applyShardDelta,
    onShake: triggerShake
  };

  const games = {
    bugfix: createBugFeatureGame({ ...shared, paneEl: bugfixPane, ...(bugfixDeck ? { deck: bugfixDeck } : {}) }),
    puzzle: createSyntaxPuzzleGame({ ...shared, paneEl: puzzlePane, ...(puzzleItems ? { puzzles: puzzleItems } : {}) }),
    mole: createMoleGame({ ...shared, lawnEl }),
    rain: createCodeRainGame({
      ...shared,
      canvasEl,
      ...(rainTokenPool ? { tokenPool: rainTokenPool } : {}),
      ...(rainPaddleLabel ? { paddleLabel: rainPaddleLabel } : {}),
      ...(rainShowcaseHint ? { showcaseHint: rainShowcaseHint } : {})
    })
  };

  const panes = {
    bugfix: bugfixPane,
    puzzle: puzzlePane,
    mole: molePane,
    rain: rainPane
  };

  const legends = {
    bugfix: bugfixLegend,
    puzzle: puzzleLegend,
    mole: moleLegend,
    rain: rainLegend
  };

  function stopAllGames() {
    Object.values(games).forEach((g) => g.stop());
  }

  function selectTab(nextTab) {
    const target = VALID_TABS.has(nextTab) ? nextTab : 'bugfix';
    stopAllGames();
    activeTab = target;

    try {
      localStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignore storage quota errors
    }

    tabBtns.forEach((btn) => {
      const isSelected = btn.dataset.gameTab === activeTab;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    Object.entries(panes).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== activeTab);
    });
    Object.entries(legends).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== activeTab);
    });

    renderShards(false);
    renderCasualLimit();
    games[activeTab].activate();
  }

  function startActiveGame() {
    if (CASUAL_TABS.has(activeTab)) {
      const usage = loadCasualUsage();
      if (usage.used < MAX_CASUAL_PAID_ROUNDS) {
        usage.used += 1;
        saveCasualUsage(usage);
        currentRoundPaid = true;
      } else {
        currentRoundPaid = false;
      }
      renderCasualLimit();
    } else {
      currentRoundPaid = true;
    }
    games[activeTab].start();
  }

  function open() {
    modalEl.classList.add('open');
    selectTab(activeTab);
  }

  function close() {
    stopAllGames();
    modalEl.classList.remove('open');
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.gameTab !== activeTab) {
        selectTab(btn.dataset.gameTab);
      }
    });
  });

  startBtn.addEventListener('click', () => {
    if (games[activeTab].isRunning()) {
      games[activeTab].finishManual();
    } else {
      startActiveGame();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!modalEl.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.code === 'Space' && !games[activeTab].isRunning()) {
      e.preventDefault();
      startActiveGame();
      return;
    }
    if (activeTab === 'bugfix' && games.bugfix.isRunning()) {
      if (e.key === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        games.bugfix.choose(false);
      } else if (e.key === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        games.bugfix.choose(true);
      }
      return;
    }
    if (activeTab === 'puzzle' && games.puzzle.isRunning() && e.key === 'Backspace') {
      e.preventDefault();
      games.puzzle.undoLast();
      return;
    }
    if (activeTab === 'mole' && e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      games.mole.whackIndex(Number(e.key) - 1);
      return;
    }
    if (activeTab === 'rain') {
      if (e.key === 'ArrowLeft' || e.code === 'KeyA') games.rain.setKey('left', true);
      if (e.key === 'ArrowRight' || e.code === 'KeyD') games.rain.setKey('right', true);
    }
  });

  document.addEventListener('keyup', (e) => {
    if (activeTab !== 'rain') return;
    if (e.key === 'ArrowLeft' || e.code === 'KeyA') games.rain.setKey('left', false);
    if (e.key === 'ArrowRight' || e.code === 'KeyD') games.rain.setKey('right', false);
  });

  return { open, close };
}
