import { botSay, botTriggerMeme, REACTIONS } from './bot.js';
import { playArmorHit, playBomb, playBonk, playMiss, playSuccess } from './sound.js';
import { spawnSparks } from './fx.js';
import { showMemeFromPool } from './meme-overlay.js';
import { unlockAchievement } from './achievements.js';

const ROUND_SECONDS = 15;
const MAX_TIME_MS = ROUND_SECONDS * 1000;

const SPRITES = {
  normal: './assets/mole-normal.png',
  gold: './assets/mole-gold.png',
  tank: './assets/mole-normal.png',
  bomb: './assets/mole-bomb.png'
};

export function createMoleGame({
  lawnEl,
  timerEl,
  timerFillEl,
  earnedEl,
  comboEl,
  rushBadgeEl,
  startBtn,
  onShardDelta,
  onShake
}) {
  const holeEls = [];
  const holeStates = Array.from({ length: 9 }, () => ({
    type: '',
    hp: 0,
    hideTimer: null,
    cooldownUntil: 0
  }));

  let tickTimer = null;
  let spawnTimer = null;
  let startedAt = 0;
  let endAt = 0;
  let timeLeft = ROUND_SECONDS;
  let earned = 0;
  let combo = 0;
  let active = false;
  let built = false;

  function getDifficulty() {
    const elapsedSec = active ? Math.max(0, (performance.now() - startedAt) / 1000) : 0;
    const level = 1 + Math.floor(earned / 2) + Math.floor(elapsedSec / 20);
    return { level, diff: Math.min(9, level - 1) };
  }

  function shiftTime(deltaMs) {
    const now = performance.now();
    const rem = Math.max(0, endAt - now);
    const nextRem = Math.min(MAX_TIME_MS, Math.max(0, rem + deltaMs));
    endAt = now + nextRem;
    timeLeft = Math.ceil(nextRem / 1000);
    return nextRem;
  }

  function updateHud(ratio = timeLeft / ROUND_SECONDS) {
    timerEl.textContent = `${timeLeft}с`;
    if (timerFillEl) {
      const clamped = Math.max(0, Math.min(1, ratio));
      timerFillEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
    }
    earnedEl.textContent = String(earned);
    if (comboEl) {
      comboEl.textContent = combo >= 2 ? `🔥 x${combo}` : '';
      comboEl.classList.toggle('visible', combo >= 2);
    }
    if (rushBadgeEl) {
      const { level } = getDifficulty();
      rushBadgeEl.textContent = level >= 4 ? `🔥 Рів. ${level}` : `⚡ Рів. ${level}`;
      rushBadgeEl.classList.toggle('visible', active);
    }
  }

  function showFloat(hole, text, tone = 'gold') {
    const pop = document.createElement('span');
    pop.className = `pop-txt pop-${tone}`;
    pop.textContent = text;
    hole.appendChild(pop);
    setTimeout(() => pop.remove(), 550);
  }

  function clearHole(idx, cooldownMs = 180) {
    const st = holeStates[idx];
    const hole = holeEls[idx];
    if (!st || !hole) return;
    clearTimeout(st.hideTimer);
    st.hideTimer = null;
    st.type = '';
    st.hp = 0;
    st.cooldownUntil = performance.now() + cooldownMs;
    hole.classList.remove('up', 'tank', 'helmet-cracked');
    hole.dataset.type = '';
  }

  function buildGrid() {
    if (built) return;
    built = true;
    lawnEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const hole = document.createElement('button');
      hole.type = 'button';
      hole.className = 'hole';
      hole.dataset.type = '';
      hole.setAttribute('aria-label', `Нора ${i + 1}`);

      const keyBadge = document.createElement('span');
      keyBadge.className = 'hole-key';
      keyBadge.textContent = String(i + 1);

      const wrap = document.createElement('span');
      wrap.className = 'mole-wrap';

      const img = document.createElement('img');
      img.className = 'mole-sprite';
      img.src = SPRITES.normal;
      img.alt = '';

      const helmet = document.createElement('span');
      helmet.className = 'helmet-badge';
      helmet.setAttribute('aria-hidden', 'true');
      helmet.textContent = '🛡️';

      const rim = document.createElement('span');
      rim.className = 'hole-rim';
      rim.setAttribute('aria-hidden', 'true');

      wrap.append(img, helmet);
      hole.append(keyBadge, wrap, rim);

      hole.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        whackHole(i, e.clientX, e.clientY);
      });
      lawnEl.appendChild(hole);
      holeEls.push(hole);
    }
  }

  function showPreviewShowcase() {
    const demo = [
      { idx: 0, type: 'normal', hp: 1 },
      { idx: 2, type: 'gold', hp: 1 },
      { idx: 4, type: 'tank', hp: 2 },
      { idx: 8, type: 'bomb', hp: 1 }
    ];
    for (let i = 0; i < 9; i++) clearHole(i, 0);
    demo.forEach(({ idx, type, hp }) => {
      const hole = holeEls[idx];
      if (!hole) return;
      hole.dataset.type = type;
      hole.querySelector('.mole-sprite').src = SPRITES[type];
      hole.classList.toggle('tank', type === 'tank' && hp === 2);
      hole.classList.add('up');
    });
  }

  function flashHole(hole, cls, ms = 180) {
    hole.classList.remove(cls);
    void hole.offsetWidth;
    hole.classList.add(cls);
    setTimeout(() => hole.classList.remove(cls), ms);
  }

  function getHoleCenter(hole) {
    const r = hole.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.45 };
  }

  function whackHole(idx, cx, cy) {
    if (!active) return;
    const hole = holeEls[idx];
    const st = holeStates[idx];
    if (!hole || !st) return;

    const pt = cx && cy ? { x: cx, y: cy } : getHoleCenter(hole);

    if (!st.type || !hole.classList.contains('up')) {
      if (combo > 0) {
        combo = 0;
        updateHud((endAt - performance.now()) / (ROUND_SECONDS * 1000));
      }
      playMiss();
      flashHole(hole, 'miss-flash', 180);
      showFloat(hole, 'Промах!', 'muted');
      return;
    }

    if (st.type === 'tank' && st.hp === 2) {
      st.hp = 1;
      combo += 1;
      hole.classList.remove('tank');
      hole.classList.add('helmet-cracked');
      clearTimeout(st.hideTimer);
      st.hideTimer = setTimeout(() => clearHole(idx), 520);
      playArmorHit();
      flashHole(hole, 'bonked', 150);
      spawnSparks(pt.x, pt.y, '#38bdf8', 9);
      showFloat(hole, 'Броня! Ще удар', 'cyan');
      if (combo >= 4) unlockAchievement('mole_sniper');
      updateHud((endAt - performance.now()) / (ROUND_SECONDS * 1000));
      return;
    }

    const hitType = st.type;
    clearHole(idx, 240);
    flashHole(hole, 'bonked', 180);
    flashHole(hole, 'hammer-hit', 180);

    if (hitType === 'bomb') {
      combo = 0;
      const res = onShardDelta(-3, earned);
      earned = Math.max(0, earned + res.roundDelta);
      const rem = shiftTime(-3000);
      playBomb();
      onShake?.();
      spawnSparks(pt.x, pt.y, '#f43f5e', 14);
      const bombTxt = res.lost > 0 ? `-1 🪙 💥 -3с!` : `-3 🧩 💥 -3с!`;
      showFloat(hole, bombTxt, 'red');
      botTriggerMeme('moleBomb');
      updateHud(rem / MAX_TIME_MS);
      if (rem <= 0) finishRound();
      return;
    }

    combo += 1;
    if (combo >= 4) unlockAchievement('mole_sniper');

    const { level } = getDifficulty();
    const baseSec = hitType === 'gold' ? 1.9 : hitType === 'tank' ? 1.5 : 1.15;
    const refillMs = Math.max(0.35, baseSec - (level - 1) * 0.08) * 1000;
    const rem = shiftTime(refillMs);

    const baseShards = hitType === 'gold' ? 3 : hitType === 'tank' ? 2 : 1;
    const comboBonus = combo > 0 && combo % 5 === 0 ? 2 : 0;
    const shardGain = baseShards + comboBonus;
    const res = onShardDelta(shardGain, earned);
    earned = earned + res.roundDelta;

    const sparkColor = res.minted > 0 || hitType === 'gold'
      ? '#f59e0b'
      : hitType === 'tank'
        ? '#34d399'
        : '#22d3ee';

    if (res.minted <= 0) playBonk();

    const label = res.minted > 0
      ? `+${res.minted} 🪙 МОНЕТА!`
      : comboBonus > 0
        ? `+${shardGain} 🧩 КОМБО x${combo}!`
        : hitType === 'gold'
          ? `+3 🧩 ЗОЛОТО!`
          : hitType === 'tank'
            ? `+2 🧩 ТАНК!`
            : `+1 🧩`;

    spawnSparks(pt.x, pt.y, sparkColor, res.minted > 0 ? 15 : 10);
    showFloat(hole, label, res.minted > 0 || hitType === 'gold' || comboBonus ? 'gold' : 'cyan');
    updateHud(rem / MAX_TIME_MS);
  }

  function scheduleSpawn() {
    if (!active) return;
    const { diff } = getDifficulty();
    const delay = Math.max(175, 500 - diff * 35) + Math.random() * 110;
    spawnTimer = setTimeout(() => {
      spawnOne();
      scheduleSpawn();
    }, delay);
  }

  function spawnOne() {
    if (!active) return;
    const now = performance.now();
    const { diff } = getDifficulty();
    const activeCount = holeStates.filter((s) => Boolean(s.type)).length;
    const maxConcurrent = Math.min(5, 2 + Math.floor(diff / 2));
    if (activeCount >= maxConcurrent) return;

    const free = [];
    for (let i = 0; i < 9; i++) {
      if (!holeStates[i].type && now >= holeStates[i].cooldownUntil) free.push(i);
    }
    if (!free.length) return;

    const idx = free[Math.floor(Math.random() * free.length)];
    const roll = Math.random();
    const bombChance = 0.16 + diff * 0.018;
    const goldChance = 0.14;
    const tankChance = 0.14 + diff * 0.014;
    const type = roll < bombChance
      ? 'bomb'
      : roll < bombChance + goldChance
        ? 'gold'
        : roll < bombChance + goldChance + tankChance
          ? 'tank'
          : 'normal';
    const stayMs = Math.max(380, 900 - diff * 55) + Math.random() * 140;

    const st = holeStates[idx];
    const hole = holeEls[idx];
    st.type = type;
    st.hp = type === 'tank' ? 2 : 1;
    hole.dataset.type = type;
    hole.querySelector('.mole-sprite').src = SPRITES[type];
    hole.classList.toggle('tank', type === 'tank');
    hole.classList.remove('helmet-cracked');
    hole.classList.add('up');

    st.hideTimer = setTimeout(() => clearHole(idx, 160), stayMs);
  }

  function stop(resetBtn = true) {
    active = false;
    clearInterval(tickTimer);
    clearTimeout(spawnTimer);
    tickTimer = null;
    spawnTimer = null;
    for (let i = 0; i < 9; i++) clearHole(i, 0);
    if (rushBadgeEl) rushBadgeEl.classList.remove('visible');
    if (resetBtn) {
      startBtn.disabled = false;
      startBtn.textContent = 'Почати';
    }
  }

  function finishRound() {
    stop(false);
    startBtn.disabled = false;
    startBtn.textContent = 'Ще забіг';
    if (earned >= 8) {
      playSuccess();
      showMemeFromPool(['stonks', 'rainbow']);
      botSay(`ТОП! +${earned} 🪙 за один забіг 📈`, { emotion: 'cool' });
    } else {
      botSay(REACTIONS.moleDone(earned), { emotion: 'happy' });
    }
  }

  function start() {
    buildGrid();
    stop(false);
    active = true;
    timeLeft = ROUND_SECONDS;
    earned = 0;
    combo = 0;
    startedAt = performance.now();
    endAt = startedAt + MAX_TIME_MS;
    updateHud(1);
    startBtn.disabled = false;
    startBtn.textContent = 'Стоп';

    spawnOne();
    scheduleSpawn();
    tickTimer = setInterval(() => {
      const rem = Math.max(0, endAt - performance.now());
      timeLeft = Math.ceil(rem / 1000);
      updateHud(rem / MAX_TIME_MS);
      if (rem <= 0) finishRound();
    }, 100);
  }

  function activate() {
    buildGrid();
    stop(true);
    showPreviewShowcase();
    timeLeft = ROUND_SECONDS;
    earned = 0;
    combo = 0;
    updateHud(1);
  }

  return {
    init: buildGrid,
    activate,
    stop: () => stop(true),
    start,
    finishManual: finishRound,
    isRunning: () => active,
    whackIndex: (idx) => whackHole(idx)
  };
}
