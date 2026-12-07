import { escapeHtml } from '../utils.js';
import { playCoin, playTrash, playTick } from '../sound.js';
import { spawnSparks } from '../fx.js';

const MIN_GAP = 36;

export function createConveyor({
  trackEl,
  shredderEl,
  energyFillEl,
  scoreEl,
  noteEl,
  pauseBtn,
  slowBtn,
  waveBtn,
  onSelectBlock,
  onDragStateChange,
  onScoreChange,
  onByteReact
}) {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let blocks = [];
  let items = [];
  let collectedIds = new Set();
  let selectedId = null;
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
    if (slowBtn) slowBtn.classList.toggle('is-active', slowMode);
  }

  function setNote(text, tone = 'info') {
    if (!noteEl) return;
    noteEl.textContent = text;
    noteEl.dataset.tone = tone;
  }

  function getTrackWidth() {
    return Math.max(520, trackEl.clientWidth || 760);
  }

  function measureWidth(el) {
    return el.offsetWidth || 200;
  }

  function canSpawnAtLeft(estWidth = 220) {
    if (items.length === 0) return true;
    const minX = Math.min(...items.map((it) => it.x));
    return minX >= estWidth + MIN_GAP;
  }

  function createCapsuleElement(block) {
    const el = document.createElement('button');
    el.type = 'button';
    el.draggable = true;
    el.className = `conv-capsule kind-${block.kind}`;
    el.dataset.blockId = block.id;
    el.title = 'Перетягни в зону редактора або клікни для вибору';
    el.innerHTML = `
      <span class="conv-code">${escapeHtml(block.code)}</span>
      <span class="conv-grip" aria-hidden="true">✋</span>
    `;
    return el;
  }

  function applyItemTransform(item) {
    item.el.style.transform = `translate3d(${item.x.toFixed(1)}px, -50%, 0)`;
    item.el.classList.toggle('is-selected', item.block.id === selectedId);
  }

  function spawnBlock(block, startX) {
    const el = createCapsuleElement(block);
    const item = { id: `${block.id}-${Date.now()}-${Math.random()}`, block, x: startX, el };

    el.addEventListener('click', () => {
      selectedId = selectedId === block.id ? null : block.id;
      items.forEach(applyItemTransform);
      playTick();
      const chosen = selectedId ? block : null;
      if (chosen) {
        setNote('Блок вибрано! Тепер клікни зону вставки над редактором.', 'info');
      }
      if (onSelectBlock) onSelectBlock(chosen);
    });

    el.addEventListener('dragstart', (e) => {
      selectedId = block.id;
      e.dataTransfer?.setData('text/plain', block.id);
      el.classList.add('is-dragging');
      playTick();
      if (onDragStateChange) onDragStateChange(true, block);
    });

    el.addEventListener('dragend', () => {
      el.classList.remove('is-dragging');
      if (onDragStateChange) onDragStateChange(false, null);
    });

    trackEl.appendChild(el);
    items.push(item);
    applyItemTransform(item);
    return item;
  }

  function spawnNextFromQueue() {
    if (blocks.length === 0) return;
    const pool = blocks.filter((b) => !collectedIds.has(b.id));
    const list = pool.length > 0 ? pool : blocks;
    const activeIds = new Set(items.map((it) => it.block.id));
    const candidate = list.find((_, idx) => {
      const b = list[(spawnCursor + idx) % list.length];
      return !activeIds.has(b.id);
    }) || list[spawnCursor % list.length];
    spawnCursor += 1;

    if (!canSpawnAtLeft(240)) return;
    const item = spawnBlock(candidate, 0);
    const w = measureWidth(item.el);
    item.x = -Math.min(w * 0.45, 80);
    if (!canSpawnAtLeft(w)) {
      const minX = Math.min(...items.filter((it) => it !== item).map((it) => it.x));
      item.x = minX - w - MIN_GAP;
    }
    applyItemTransform(item);
  }

  function removeItem(item) {
    item.el.remove();
    items = items.filter((it) => it !== item);
  }

  function consumeBlock(blockId, dropCoords = null) {
    const match = items.find((it) => it.block.id === blockId);
    const block = match?.block || blocks.find((b) => b.id === blockId);
    if (!block) return null;

    const rect = match?.el.getBoundingClientRect();
    const cx = dropCoords?.x ?? (rect ? rect.left + rect.width / 2 : 300);
    const cy = dropCoords?.y ?? (rect ? rect.top + rect.height / 2 : 140);

    if (match) removeItem(match);
    if (selectedId === blockId) {
      selectedId = null;
      if (onSelectBlock) onSelectBlock(null);
    }

    if (block.isTrap) {
      energy = Math.max(15, energy - 12);
      playTrash();
      spawnSparks(cx, cy, '#f43f5e', 14);
      setNote(block.hint, 'warn');
      if (onByteReact) onByteReact('shock', block.hint);
    } else {
      collectedIds.add(block.id);
      score += 25;
      energy = Math.min(100, energy + 8);
      playCoin();
      spawnSparks(cx, cy, '#22d3ee', 16);
      setNote(block.hint, 'ok');
      if (onByteReact) onByteReact('happy', block.hint);
    }

    updateHud();
    if (onScoreChange) onScoreChange(score);
    return block;
  }

  function hitShredder(item) {
    const gateRect = shredderEl?.getBoundingClientRect();
    const sx = gateRect ? gateRect.left + 8 : window.innerWidth - 60;
    const sy = gateRect ? gateRect.top + gateRect.height / 2 : 130;

    if (item.block.isTrap) {
      score += 10;
      spawnSparks(sx, sy, '#10b981', 14);
      setNote('Пастку утилізовано шредером! +10', 'ok');
      if (onByteReact) onByteReact('cool', 'Чітко! Пастка згоріла у шредері (+10).');
    } else {
      energy = Math.max(15, energy - 8);
      playTrash();
      spawnSparks(sx, sy, '#f43f5e', 14);
      shredderEl?.classList.remove('is-hit');
      void shredderEl?.offsetWidth;
      shredderEl?.classList.add('is-hit');
      setNote('Корисний блок потрапив у шредер — лови на наступній хвилі!', 'warn');
      if (onByteReact) onByteReact('sus', 'Корисний блок пішов у шредер! Повернеться в наступній хвилі.');
    }
    if (selectedId === item.block.id) {
      selectedId = null;
      if (onSelectBlock) onSelectBlock(null);
    }
    removeItem(item);
    updateHud();
    if (onScoreChange) onScoreChange(score);
  }

  function seedWave() {
    items.forEach((it) => it.el.remove());
    items = [];
    selectedId = null;
    if (onSelectBlock) onSelectBlock(null);
    spawnCursor = 0;

    const width = getTrackWidth() - 56;
    const pool = blocks.filter((b) => !collectedIds.has(b.id));
    const list = pool.length > 0 ? pool : blocks;
    let cursorX = 14;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const item = spawnBlock(b, cursorX);
      const w = measureWidth(item.el);
      if (cursorX + w > width && i > 0) {
        removeItem(item);
        break;
      }
      cursorX += w + MIN_GAP;
      spawnCursor = i + 1;
    }
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!paused && !hoverPaused && trackEl.offsetParent !== null) {
      const width = getTrackWidth();
      const speed = slowMode ? 44 : 84;
      spawnTimer += dt;
      if (spawnTimer >= (slowMode ? 2.4 : 1.5) && items.length < 4) {
        spawnTimer = 0;
        spawnNextFromQueue();
      }
      for (const item of [...items]) {
        item.x += speed * dt;
        const w = measureWidth(item.el);
        if (item.x + w >= width - 48) {
          hitShredder(item);
        } else {
          applyItemTransform(item);
        }
      }
      if (energy < 100) {
        energy = Math.min(100, energy + dt * 1.6);
        if (energyFillEl) energyFillEl.style.width = `${energy.toFixed(0)}%`;
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function setLevel(level, savedScore = null) {
    if (savedScore !== null) score = savedScore;
    blocks = [...(level?.conveyorBlocks || [])];
    collectedIds = new Set();
    spawnTimer = 0;
    setNote('Перетягни блок у зону редактора або клікни блок і вибери куди вставити.', 'info');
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
    consumeBlock,
    getSelectedBlockId: () => selectedId,
    getScore: () => score,
    addScore: (delta) => { score += delta; updateHud(); if (onScoreChange) onScoreChange(score); },
    destroy: () => { if (rafId) cancelAnimationFrame(rafId); }
  };
}
