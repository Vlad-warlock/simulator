import { botFlyTo, botSay, botTriggerMeme } from './bot.js';
import { playLever, playTick, playTrash } from './sound.js';
import { escapeHtml } from './utils.js';
import { highlightCode } from './highlighter.js';
import { spawnSparks } from './fx.js';
import { showMemeFromPool } from './meme-overlay.js';
import { unlockAchievement } from './achievements.js';

export const SPIN_COST = 3;

const REEL_SPRITES = [
  './assets/reel-html.png',
  './assets/reel-css.png',
  './assets/reel-js.png',
  './assets/reel-bug.png',
  './assets/reel-api.png'
];

export function createSlotMachine({
  leverEl,
  leverImgEl,
  reelEls,
  trayEl,
  spinCountEl,
  getLevel,
  getState,
  onSpendCoins,
  onSpinDone,
  onInsertSnippet
}) {
  let isSpinning = false;
  let dragging = false;
  let startY = 0;
  let triggeredByDrag = false;

  function setReelSprite(reelEl, src) {
    const img = reelEl.querySelector('img');
    if (img) img.src = src;
  }

  function renderTray(batch) {
    if (!batch || !batch.length) {
      trayEl.innerHTML = '<div class="tray-empty">Потягни червоний важіль униз або клікни, щоб отримати 3 картки коду.</div>';
      return;
    }

    trayEl.innerHTML = '';
    batch.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'chip chip-pop';
      card.style.animationDelay = `${idx * 75}ms`;
      card.draggable = true;

      const tagClass = `tag-${item.lang}`;
      const langLabel = item.lang.toUpperCase();

      card.innerHTML = `
        <div class="chip-top">
          <div class="chip-badges">
            <span class="lang-tag ${tagClass}">${escapeHtml(langLabel)}</span>
            <span class="chip-title">${escapeHtml(item.tag)}</span>
          </div>
          <div class="chip-actions">
            <button class="chip-btn-add" type="button" data-action="insert">Вставити</button>
            <button class="chip-btn-del" type="button" data-action="discard" title="Викинути в смітник">✕</button>
          </div>
        </div>
        <pre class="chip-code"><code>${highlightCode(item.code, item.lang)}</code></pre>
      `;

      card.addEventListener('dragstart', (e) => {
        card.classList.add('dragging');
        e.dataTransfer.setData('application/x-kod-snippet', JSON.stringify(item));
        e.dataTransfer.effectAllowed = 'copy';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
      });

      card.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn?.dataset.action === 'discard') {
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
        onInsertSnippet(item, e.clientX, e.clientY);
        botFlyTo('editor');
        if (item.isJunk) {
          showMemeFromPool(['fire', 'spongebob']);
        }
        botSay(item.joke, {
          emotion: item.isJunk ? 'cringe' : item.isBuggy ? 'sus' : 'happy'
        });
      });

      trayEl.appendChild(card);
    });
  }

  function spin() {
    if (isSpinning) return;
    const state = getState();
    if (state.coins < SPIN_COST) {
      botFlyTo('slot');
      showMemeFromPool(['pain', 'mort']);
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
      const batch = level.batches[state.deckIndex % level.batches.length];
      const langSprite = {
        html: './assets/reel-html.png',
        css: './assets/reel-css.png',
        js: './assets/reel-js.png'
      };
      batch.forEach((item, i) => {
        if (reelEls[i]) {
          setReelSprite(reelEls[i], item.isJunk ? './assets/reel-bug.png' : (langSprite[item.lang] || './assets/reel-api.png'));
        }
      });

      onSpinDone();
      spinCountEl.textContent = String(getState().spins);
      renderTray(batch);
      botTriggerMeme('spin');
    }, 640);
  }

  // Interactive drag-down + click on 3D lever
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

  return { spin, renderTray };
}
