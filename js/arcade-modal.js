import { createMoleGame } from './mole-game.js';
import { createCodeRainGame } from './code-rain-game.js';
import { playCoin } from './sound.js';

export const SHARDS_PER_COIN = 4;
const TAB_STORAGE_KEY = 'kod_avtomat_arcade_tab';

function loadSavedTab() {
  try {
    const val = localStorage.getItem(TAB_STORAGE_KEY);
    return val === 'rain' ? 'rain' : 'mole';
  } catch {
    return 'mole';
  }
}

export function createArcadeModal({
  modalEl,
  dialogEl,
  tabBtns,
  molePane,
  rainPane,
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
  startBtn,
  getCoins,
  getShards,
  onShardsChange,
  onCoinDelta
}) {
  let activeTab = loadSavedTab();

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
    mole: createMoleGame({ ...shared, lawnEl }),
    rain: createCodeRainGame({ ...shared, canvasEl })
  };

  function selectTab(nextTab) {
    const target = nextTab === 'rain' ? 'rain' : 'mole';
    games.mole.stop();
    games.rain.stop();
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

    molePane.classList.toggle('hidden', activeTab !== 'mole');
    rainPane.classList.toggle('hidden', activeTab !== 'rain');
    moleLegend.classList.toggle('hidden', activeTab !== 'mole');
    rainLegend.classList.toggle('hidden', activeTab !== 'rain');

    renderShards(false);
    games[activeTab].activate();
  }

  function open() {
    modalEl.classList.add('open');
    selectTab(activeTab);
  }

  function close() {
    games.mole.stop();
    games.rain.stop();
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
      games[activeTab].start();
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
      games[activeTab].start();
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
