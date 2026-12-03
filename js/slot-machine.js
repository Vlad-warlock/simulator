import { botFlyTo, botSay, botTriggerMeme } from './bot.js';
import { playCoin, playLever, playTick, playTrash } from './sound.js';
import { playLootboxReveal } from './lootbox-overlay.js?v=8';
import { escapeHtml } from './utils.js';
import { highlightCode } from './highlighter.js';
import { spawnSparks } from './fx.js';
import { unlockAchievement } from './achievements.js';

export const SPIN_COST = 3;
export const CASE_COST = 1;
const MODE_KEY = 'kod_avtomat_dispenser_mode';

const REEL_SPRITES = [
  './assets/reel-html.png',
  './assets/reel-css.png',
  './assets/reel-js.png',
  './assets/reel-bug.png',
  './assets/reel-api.png'
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createSlotMachine({
  leverEl,
  leverImgEl,
  reelEls,
  trayEl,
  spinCountEl,
  modeTabBtns = [],
  slotCabinetEl = null,
  caseCabinetEl = null,
  openCaseBtn = null,
  trayHeadTextEl = null,
  getLevel,
  getState,
  getEvalResult = null,
  onSpendCoins,
  onSpinDone,
  onInsertSnippet
}) {
  let isSpinning = false;
  let dragging = false;
  let startY = 0;
  let triggeredByDrag = false;
  let lastBatchIdx = -1;
  let mode = loadMode();

  function loadMode() {
    try {
      return localStorage.getItem(MODE_KEY) === 'case' ? 'case' : 'slot';
    } catch {
      return 'slot';
    }
  }

  function applyMode(nextMode) {
    mode = nextMode === 'case' ? 'case' : 'slot';
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    modeTabBtns.forEach((btn) => {
      const selected = btn.dataset.dispenserMode === mode;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-selected', String(selected));
    });
    if (slotCabinetEl) slotCabinetEl.classList.toggle('hidden', mode !== 'slot');
    if (caseCabinetEl) caseCabinetEl.classList.toggle('hidden', mode !== 'case');
    if (trayHeadTextEl) {
      trayHeadTextEl.textContent = mode === 'case'
        ? 'Кейс 1 з 3: обери 1 картку в редактор'
        : 'Картки коду (перетягни в редактор або клікни)';
    }
    renderTray([]);
  }

  function getUnmetIndices() {
    const res = getEvalResult?.();
    if (!res?.criteria) return new Set();
    const unmet = new Set();
    res.criteria.forEach((c, idx) => {
      if (!c.ok) unmet.add(idx);
    });
    return unmet;
  }

  function batchHelpScore(batch, unmet) {
    if (!unmet.size) return 0;
    const covered = new Set();
    batch.forEach((item) => {
      if (item.isJunk || !item.helpsCriteria) return;
      item.helpsCriteria.forEach((idx) => {
        if (unmet.has(idx)) covered.add(idx);
      });
    });
    return covered.size;
  }

  function pickSmartBatch(level, state) {
    const batches = level.batches;
    const unmet = getUnmetIndices();
    const seqIdx = state.deckIndex % batches.length;

    if (state.deckIndex < batches.length) {
      const seqScore = batchHelpScore(batches[seqIdx], unmet);
      if (seqScore > 0 || !unmet.size) {
        lastBatchIdx = seqIdx;
        return { batch: batches[seqIdx], pityTriggered: false };
      }
    }

    if (unmet.size > 0) {
      let bestIdx = seqIdx;
      let bestScore = -1;
      batches.forEach((b, i) => {
        const sc = batchHelpScore(b, unmet);
        const tieBreaker = i === lastBatchIdx ? -0.1 : 0;
        if (sc + tieBreaker > bestScore) {
          bestScore = sc + tieBreaker;
          bestIdx = i;
        }
      });
      lastBatchIdx = bestIdx;
      return { batch: batches[bestIdx], pityTriggered: bestScore > 0 };
    }

    lastBatchIdx = seqIdx;
    return { batch: batches[seqIdx], pityTriggered: false };
  }

  function buildCaseBatch(level) {
    const unmet = getUnmetIndices();
    const allCards = level.batches.flat();
    const useful = allCards.filter((c) => !c.isJunk);
    const decoys = allCards.filter((c) => c.isJunk || c.isBuggy);

    const prioritized = shuffle(useful).sort((a, b) => {
      const sa = (a.helpsCriteria || []).filter((i) => unmet.has(i)).length;
      const sb = (b.helpsCriteria || []).filter((i) => unmet.has(i)).length;
      return sb - sa;
    });

    const picked = prioritized.slice(0, 2);
    const pickedIds = new Set(picked.map((c) => c.id));
    const decoyPool = shuffle(decoys.filter((c) => !pickedIds.has(c.id)));
    if (decoyPool.length) {
      picked.push(decoyPool[0]);
    } else if (prioritized[2]) {
      picked.push(prioritized[2]);
    }
    return shuffle(picked);
  }

  function selectCard(item, clientX, clientY, { pickOne = false } = {}) {
    onInsertSnippet(item, clientX, clientY);
    botSay(item.joke, {
      emotion: item.isJunk ? 'cringe' : item.isBuggy ? 'sus' : 'happy',
      sticker: item.isJunk ? { icon: '🔥', title: 'THIS IS FINE', accent: 'red' } : null
    });
    if (pickOne) {
      trayEl.innerHTML = `<div class="tray-empty">Картку додано в редактор! Відкрий наступний кейс (${CASE_COST} 🪙), коли будеш готовий.</div>`;
    }
  }

  function setReelSprite(reelEl, src) {
    const img = reelEl.querySelector('img');
    if (img) img.src = src;
  }

  function renderTray(batch, { pickOne = false } = {}) {
    if (!batch || !batch.length) {
      trayEl.innerHTML = mode === 'case'
        ? `<div class="tray-empty">Натисни «Відкрити кейс (${CASE_COST} 🪙)», щоб отримати 3 картки на вибір.</div>`
        : '<div class="tray-empty">Потягни червоний важіль униз або клікни, щоб отримати 3 картки коду.</div>';
      return;
    }

    trayEl.innerHTML = '';
    batch.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'chip chip-pop';
      card.style.animationDelay = `${idx * 75}ms`;
      card.draggable = !pickOne;

      const tagClass = `tag-${item.lang}`;
      const langLabel = item.lang.toUpperCase();
      const actionLabel = pickOne ? 'Обрати цю' : 'Вставити';
      const delHtml = pickOne
        ? ''
        : '<button class="chip-btn-del" type="button" data-action="discard" title="Викинути в смітник">✕</button>';

      card.innerHTML = `
        <div class="chip-top">
          <div class="chip-badges">
            <span class="lang-tag ${tagClass}">${escapeHtml(langLabel)}</span>
            <span class="chip-title">${escapeHtml(item.tag)}</span>
          </div>
          <div class="chip-actions">
            <button class="chip-btn-add" type="button" data-action="insert">${actionLabel}</button>
            ${delHtml}
          </div>
        </div>
        <pre class="chip-code"><code>${highlightCode(item.code, item.lang)}</code></pre>
      `;

      if (!pickOne) {
        card.addEventListener('dragstart', (e) => {
          card.classList.add('dragging');
          e.dataTransfer.setData('application/x-kod-snippet', JSON.stringify(item));
          e.dataTransfer.effectAllowed = 'copy';
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('dragging');
        });
      }

      card.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (!pickOne && actionBtn?.dataset.action === 'discard') {
          e.stopPropagation();
          const rect = card.getBoundingClientRect();
          spawnSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, '#f43f5e', 16);
          card.remove();
          playTrash();
          if (item.isJunk) unlockAchievement('clean_code');
          botTriggerMeme('discardJunk');
          if (!trayEl.children.length) {
            trayEl.innerHTML = '<div class="tray-empty">Лоток порожній, потягни важіль ще раз!</div>';
          }
          return;
        }
        selectCard(item, e.clientX, e.clientY, { pickOne });
      });

      trayEl.appendChild(card);
    });
  }

  function spin() {
    if (isSpinning) return;
    const state = getState();
    if (state.coins < SPIN_COST) {
      botFlyTo('slot');
      botTriggerMeme('noCoins');
      return;
    }

    botFlyTo('slot');
    onSpendCoins(SPIN_COST);
    isSpinning = true;
    playLever();
    leverEl.classList.add('pulled');
    const leverRect = leverEl.getBoundingClientRect();
    spawnSparks(leverRect.left + leverRect.width / 2, leverRect.top + 18, '#f59e0b', 14);
    reelEls.forEach((r) => r.classList.add('spinning'));

    const tickTimer = setInterval(() => {
      playTick();
      reelEls.forEach((r) => {
        const src = REEL_SPRITES[Math.floor(Math.random() * REEL_SPRITES.length)];
        setReelSprite(r, src);
      });
    }, 85);

    setTimeout(() => {
      clearInterval(tickTimer);
      reelEls.forEach((r) => r.classList.remove('spinning'));
      leverEl.classList.remove('pulled');
      if (leverImgEl) leverImgEl.style.transform = '';
      isSpinning = false;

      const level = getLevel();
      const { batch, pityTriggered } = pickSmartBatch(level, state);
      const langSprite = {
        html: './assets/reel-html.png',
        css: './assets/reel-css.png',
        js: './assets/reel-js.png',
        py: './assets/reel-js.png'
      };
      batch.forEach((item, i) => {
        if (reelEls[i]) {
          setReelSprite(reelEls[i], item.isJunk ? './assets/reel-bug.png' : (langSprite[item.lang] || './assets/reel-api.png'));
        }
      });

      onSpinDone();
      spinCountEl.textContent = String(getState().spins);
      renderTray(batch);
      if (pityTriggered && state.spins >= level.batches.length) {
        botSay('Підкрутив удачу: у цьому наборі точно є потрібний тобі блок 😉', { emotion: 'happy' });
      } else {
        botTriggerMeme('spin');
      }
    }, 640);
  }

  async function openCase() {
    if (isSpinning) return;
    const state = getState();
    if (state.coins < CASE_COST) {
      botFlyTo('slot');
      botTriggerMeme('noCoins');
      return;
    }

    isSpinning = true;
    if (openCaseBtn) openCaseBtn.disabled = true;

    botFlyTo('slot');
    onSpendCoins(CASE_COST);
    const batch = buildCaseBatch(getLevel());

    let revealResult = null;
    try {
      revealResult = await playLootboxReveal({ batch });
    } finally {
      isSpinning = false;
      if (openCaseBtn) openCaseBtn.disabled = false;
    }

    onSpinDone();
    spinCountEl.textContent = String(getState().spins);

    const hasTrap = batch.some((c) => c.isJunk);
    if (revealResult?.pickedItem) {
      const px = revealResult.clientX || window.innerWidth / 2;
      const py = revealResult.clientY || window.innerHeight / 2;
      spawnSparks(px, py, revealResult.pickedItem.isJunk ? '#f59e0b' : '#22d3ee', 18);
      selectCard(revealResult.pickedItem, px, py, { pickOne: true });
      return;
    }

    renderTray(batch, { pickOne: true });
    const trayRect = trayEl.getBoundingClientRect();
    spawnSparks(trayRect.left + trayRect.width / 2, trayRect.top + 32, hasTrap ? '#f59e0b' : '#22d3ee', 18);

    if (hasTrap) {
      botSay('Кейс відкрито! Уважно: серед 3 карток є пастка — забери лише потрібний код 🧠', { emotion: 'sus' });
    } else {
      botSay('Кейс відкрито! Уважно прочитай код і забери 1 потрібну картку 🧠', { emotion: 'happy' });
    }
  }

  modeTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.dispenserMode && btn.dataset.dispenserMode !== mode) {
        applyMode(btn.dataset.dispenserMode);
      }
    });
  });

  openCaseBtn?.addEventListener('click', openCase);
  applyMode(mode);

  leverEl.addEventListener('pointerdown', (e) => {
    if (isSpinning) return;
    dragging = true;
    triggeredByDrag = false;
    startY = e.clientY;
    leverEl.setPointerCapture?.(e.pointerId);
  });

  leverEl.addEventListener('pointermove', (e) => {
    if (!dragging || isSpinning) return;
    const dy = Math.max(0, Math.min(52, e.clientY - startY));
    if (leverImgEl) {
      leverImgEl.style.transform = `translateY(${dy * 0.45}px) scaleY(${1 - dy * 0.008})`;
    }
    if (dy >= 30 && !triggeredByDrag) {
      triggeredByDrag = true;
      dragging = false;
      spin();
    }
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    if (leverImgEl && !isSpinning) leverImgEl.style.transform = '';
    if (!triggeredByDrag) spin();
  };

  leverEl.addEventListener('pointerup', endDrag);
  leverEl.addEventListener('pointercancel', () => {
    dragging = false;
    if (leverImgEl && !isSpinning) leverImgEl.style.transform = '';
  });

  leverEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      spin();
    }
  });

  return { spin, openCase, renderTray };
}
