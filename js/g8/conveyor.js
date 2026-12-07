import { escapeHtml } from '../utils.js';
import { playCoin, playTrash, playTick } from '../sound.js';
import { spawnSparks } from '../fx.js';

export function createConveyor({
  trackEl,
  shredderEl,
  energyFillEl,
  scoreEl,
  noteEl,
  pauseBtn,
  slowBtn,
  waveBtn,
  onInsertBlock
}) {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let blocks = [];
  let items = [];
  let collectedIds = new Set();
  let paused = Boolean(prefersReduced);
  let hoverPaused = false;
  let slowMode = false;
  let score = 0;
  let energy = 100;
  let rafId = null;
  let lastTs = 0;
  let spawnCursor = 0;
  let spawnTimer = 0;

  function updateHud() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (energyFillEl) {
      energyFillEl.style.width = `${Math.max(0, Math.min(100, energy))}%`;
      energyFillEl.dataset.low = energy <= 30 ? '1' : '0';
    }
    if (pauseBtn) {
      pauseBtn.textContent = paused ? '▶ Пуск' : '⏸ Пауза';
      pauseBtn.classList.toggle('is-active', paused);
    }
    if (slowBtn) {
      slowBtn.classList.toggle('is-active', slowMode);
    }
  }

  function setNote(text, tone = 'info') {
    if (!noteEl) return;
    noteEl.textContent = text;
    noteEl.dataset.tone = tone;
  }

  function getTrackWidth() {
    return Math.max(520, trackEl.clientWidth || 760);
  }

  function spawnNextBlock(initialX = null) {
    if (blocks.length === 0) return;
    const pool = blocks.filter((b) => !collectedIds.has(b.id));
    const list = pool.length > 0 ? pool : blocks;
    const block = list[spawnCursor % list.length];
    spawnCursor += 1;

    // Avoid overlapping too closely on spawn
    if (initialX === null && items.some((it) => it.x < 180)) return;

    const el = document.createElement('button');
    el.type = 'button';
    el.draggable = true;
    el.className = `conv-capsule kind-${block.kind}`;
    el.dataset.blockId = block.id;
    el.title = 'Клікни або перетягни в редактор коду';
    el.innerHTML = `
      <span class="conv-code">${escapeHtml(block.code)}</span>
      <span class="conv-grip" aria-hidden="true">✋</span>
    `;

    const item = { id: `${block.id}-${Date.now()}-${Math.random()}`, block, x: initialX ?? -10, el };

    el.addEventListener('click', () => pickItem(item));
    el.addEventListener('dragstart', (e) => {
      e.dataTransfer?.setData('text/plain', block.id);
      el.classList.add('is-dragging');
      playTick();
    });
    el.addEventListener('dragend', () => el.classList.remove('is-dragging'));

    trackEl.appendChild(el);
    items.push(item);
    applyItemTransform(item);
  }

  function applyItemTransform(item) {
    item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, -50%, 0)`;
  }

  function removeItem(item) {
    item.el.remove();
    items = items.filter((it) => it !== item);
  }

  function pickItem(item) {
    const rect = item.el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const { block } = item;

    if (block.isTrap) {
      energy = Math.max(15, energy - 15);
      playTrash();
      spawnSparks(cx, cy, '#f43f5e', 14);
      setNote(block.hint || 'Увага: це пастка! За бажанням видали цей рядок з редактора.', 'warn');
    } else {
      collectedIds.add(block.id);
      score += 25;
      energy = Math.min(100, energy + 8);
      playCoin();
      spawnSparks(cx, cy, '#22d3ee', 16);
      setNote(block.hint || 'Блок додано в редактор!', 'ok');
    }

    removeItem(item);
    updateHud();
    if (onInsertBlock) onInsertBlock(block);
  }

  function pickById(blockId) {
    const match = items.find((it) => it.block.id === blockId);
    if (match) {
      pickItem(match);
      return;
    }
    const block = blocks.find((b) => b.id === blockId);
    if (!block) return;
    if (!block.isTrap) {
      collectedIds.add(block.id);
      score += 25;
      playCoin();
    }
    updateHud();
    if (onInsertBlock) onInsertBlock(block);
  }

  function hitShredder(item) {
    const gateRect = shredderEl?.getBoundingClientRect();
    const sx = gateRect ? gateRect.left + 8 : window.innerWidth - 60;
    const sy = gateRect ? gateRect.top + gateRect.height / 2 : 130;

    if (item.block.isTrap) {
      score += 10;
      spawnSparks(sx, sy, '#10b981', 12);
      setNote('Пастку утилізовано шредером! +10', 'ok');
    } else {
      energy = Math.max(15, energy - 8);
      playTrash();
      spawnSparks(sx, sy, '#f43f5e', 14);
      shredderEl?.classList.remove('is-hit');
      void shredderEl?.offsetWidth;
      shredderEl?.classList.add('is-hit');
      setNote('Корисний блок потрапив у шредер — лови на наступній хвилі!', 'warn');
    }
    removeItem(item);
    updateHud();
  }

  function seedWave() {
    items.forEach((it) => it.el.remove());
    items = [];
    spawnCursor = 0;
    const width = getTrackWidth();
    const count = prefersReduced ? Math.min(blocks.length, 5) : 3;
    for (let i = 0; i < count; i++) {
      const startX = Math.max(12, Math.round((width - 220) * (i / Math.max(1, count))));
      spawnNextBlock(startX);
    }
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!paused && !hoverPaused && trackEl.offsetParent !== null) {
      const width = getTrackWidth();
      const speed = slowMode ? 48 : 92;
      spawnTimer += dt;
      if (spawnTimer >= (slowMode ? 3.2 : 2.1) && items.length < 4) {
        spawnTimer = 0;
        spawnNextBlock();
      }
      for (const item of [...items]) {
        item.x += speed * dt;
        const w = item.el.offsetWidth || 190;
        if (item.x + w >= width - 44) {
          hitShredder(item);
        } else {
          applyItemTransform(item);
        }
      }
      if (energy < 100) {
        energy = Math.min(100, energy + dt * 1.5);
        if (energyFillEl) energyFillEl.style.width = `${energy.toFixed(0)}%`;
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function setLevel(level) {
    blocks = [...(level?.conveyorBlocks || [])];
    collectedIds = new Set();
    spawnTimer = 0;
    setNote('Клікай по потрібних блоках або перетягуй у редактор, а пастки пропускай у шредер.', 'info');
    seedWave();
    updateHud();
  }

  pauseBtn?.addEventListener('click', () => {
    paused = !paused;
    updateHud();
  });

  slowBtn?.addEventListener('click', () => {
    slowMode = !slowMode;
    updateHud();
  });

  waveBtn?.addEventListener('click', () => {
    seedWave();
    playTick();
  });

  trackEl.addEventListener('pointerenter', () => { hoverPaused = true; });
  trackEl.addEventListener('pointerleave', () => { hoverPaused = false; });

  rafId = requestAnimationFrame(tick);

  return {
    setLevel,
    pickById,
    getScore: () => score,
    destroy: () => {
      if (rafId) cancelAnimationFrame(rafId);
    }
  };
}
