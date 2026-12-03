import { pickMeme, REACTIONS } from './bot-memes.js';
import { createAnticsEngine, createStickyNote, spawnBitTrail } from './bot-antics.js';
import { escapeHtml } from './utils.js';
import { spawnSparks } from './fx.js';
import { showRandomChaosMeme } from './meme-overlay.js';
import { isMobileCodeView, showEditorBanner, hideEditorBanner } from './mobile-shell.js';

export { REACTIONS };

const EMOTION_SPRITES = {
  idle: './assets/bot-idle.png',
  happy: './assets/bot-happy.png',
  shock: './assets/bot-shock.png',
  sus: './assets/bot-sus.png',
  cool: './assets/bot-cool.png',
  cringe: './assets/bot-cringe.png'
};

const MODEL_SPRITES = {
  cat: './assets/bot-cat.png',
  crt: './assets/bot-crt.svg',
  ghost: './assets/bot-ghost.png',
  goose: './assets/bot-goose.png'
};

let currentModel = 'byte_classic';
let alwaysTrail = false;

function isByteVariant(modelId) {
  return !MODEL_SPRITES[modelId];
}

let botEl = null;
let imgEl = null;
let bubbleEl = null;
let dockEl = null;
let dockStatusEl = null;
let antics = null;

const pos = { x: 0, y: 0 };
const mouse = { x: 0, y: 0, seen: false };
let flight = null;
let isDragging = false;
let isParked = false;
let dragMoved = false;
let dragOffset = { x: 0, y: 0 };
let lastDragPos = { x: 0, y: 0 };
let shakeScore = 0;
let bubbleTimer = null;
let emotionTimer = null;
let chaosTimer = null;
let lastTrailAt = 0;
let currentEmotion = 'idle';
let tourActive = false;
let codingUntil = 0;
let editorFocused = false;

export function syncMobileBotMode(view) {
  const activeView = view ?? document.getElementById('workspace')?.dataset.mobileView;
  const suppress = window.innerWidth <= 980 && activeView === 'code';
  botEl?.classList.toggle('mobile-suppressed', suppress);
  if (suppress) {
    antics?.cancelAll();
    hideBubble();
  } else {
    hideEditorBanner();
  }
}

function isUserCoding() {
  return editorFocused || performance.now() < codingUntil;
}

function clampPoint(x, y) {
  const pad = window.innerWidth <= 640 ? 32 : 42;
  const maxY = window.innerWidth <= 980 ? window.innerHeight - 92 : window.innerHeight - 64;
  return {
    x: Math.max(pad, Math.min(window.innerWidth - pad, x)),
    y: Math.max(66, Math.min(Math.max(80, maxY), y))
  };
}

function getDockPoint() {
  if (!dockEl) return { x: window.innerWidth - 80, y: window.innerHeight - 80 };
  const r = dockEl.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) {
    return { x: window.innerWidth - 58, y: window.innerHeight - 86 };
  }
  return { x: r.left + 38, y: r.top + r.height / 2 - 4 };
}

function getZonePoint(zone) {
  if (zone === 'dock') return getDockPoint();
  const selMap = {
    slot: '.arcade-cabinet',
    editor: '#editorDropZone',
    preview: '.preview-panel'
  };
  const target = document.querySelector(selMap[zone]);
  if (!target) return getDockPoint();
  const r = target.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return getDockPoint();

  if (zone === 'slot') return clampPoint(r.right - 26, r.top + 36);
  if (zone === 'editor') return clampPoint(r.right - 46, r.top + 48);
  if (zone === 'preview') return clampPoint(r.left + 44, r.top + 52);
  return getDockPoint();
}

export function setBotModel(modelId) {
  currentModel = (MODEL_SPRITES[modelId] || modelId === 'byte_neon' || modelId === 'byte_gold')
    ? modelId
    : 'byte_classic';
  if (botEl) {
    botEl.dataset.botSkin = currentModel;
    botEl.classList.add('talk');
    setTimeout(() => botEl?.classList.remove('talk'), 260);
  }
  if (imgEl) {
    imgEl.src = isByteVariant(currentModel)
      ? (EMOTION_SPRITES[currentEmotion] || EMOTION_SPRITES.idle)
      : MODEL_SPRITES[currentModel];
  }
}

export function setBotTrailEnabled(enabled) {
  alwaysTrail = Boolean(enabled);
}

export function setBotEmotion(emotion, holdMs = 4500) {
  const next = EMOTION_SPRITES[emotion] ? emotion : 'idle';
  currentEmotion = next;
  clearTimeout(emotionTimer);

  if (!isByteVariant(currentModel)) {
    if (imgEl) imgEl.src = MODEL_SPRITES[currentModel];
    if (next !== 'idle' && botEl) {
      botEl.classList.add('talk');
      setTimeout(() => botEl?.classList.remove('talk'), 240);
    }
    return;
  }

  if (imgEl) imgEl.src = EMOTION_SPRITES[next];
  if (next !== 'idle' && holdMs > 0) {
    emotionTimer = setTimeout(() => {
      currentEmotion = 'idle';
      if (imgEl && isByteVariant(currentModel)) imgEl.src = EMOTION_SPRITES.idle;
    }, holdMs);
  }
}

function updateBubblePlacement() {
  if (!bubbleEl) return;
  bubbleEl.classList.toggle('align-right', pos.x > window.innerWidth - 290);
  bubbleEl.classList.toggle('align-below', pos.y < 165);
}

function hideBubble() {
  clearTimeout(bubbleTimer);
  if (!bubbleEl) return;
  bubbleEl.classList.remove('visible', 'has-actions');
}

export function setBotTourMode(active) {
  tourActive = Boolean(active);
  if (tourActive) {
    antics?.cancelAll();
    hideBubble();
    isParked = false;
  } else {
    setBotEmotion('idle');
  }
}

export function botSay(text, options = {}) {
  if (!bubbleEl || !botEl) return;
  const { emotion = null, sticker = null, duration = 5000, pinnableHint = false } = options;
  if (emotion) setBotEmotion(emotion, duration > 0 ? duration : 0);
  if (isMobileCodeView()) {
    const avatarSrc = isByteVariant(currentModel)
      ? (EMOTION_SPRITES[emotion] || EMOTION_SPRITES.idle)
      : MODEL_SPRITES[currentModel];
    showEditorBanner(text, { avatarSrc, sticker, duration });
    return;
  }

  const stickerHtml = sticker
    ? `<div class="meme-sticker meme-${escapeHtml(sticker.accent || 'cyan')}">
         <span>${escapeHtml(sticker.icon || '⚡')}</span>
         <strong>${escapeHtml(sticker.title)}</strong>
       </div>`
    : '';

  const actionsHtml = pinnableHint
    ? `<div class="bubble-actions">
         <button class="bubble-btn bubble-pin-btn" type="button">📌 Забрати на екран</button>
         <button class="bubble-btn bubble-close-btn" type="button" aria-label="Закрити">✕</button>
       </div>`
    : '';

  bubbleEl.innerHTML = `${stickerHtml}<div class="meme-text">${escapeHtml(text)}</div>${actionsHtml}`;
  bubbleEl.classList.toggle('has-actions', Boolean(pinnableHint));
  updateBubblePlacement();
  bubbleEl.classList.add('visible');

  if (pinnableHint) {
    const pinBtn = bubbleEl.querySelector('.bubble-pin-btn');
    const closeBtn = bubbleEl.querySelector('.bubble-close-btn');
    pinBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = bubbleEl.getBoundingClientRect();
      createStickyNote({
        badge: '💡 ПІДКАЗКА',
        title: 'Підказка Байта',
        body: text,
        x: r.left,
        y: r.top,
        tilt: 0,
        hintStyle: true
      });
      const br = pinBtn.getBoundingClientRect();
      spawnSparks(br.left + br.width / 2, br.top + br.height / 2, '#fbbf24', 12);
      hideBubble();
    });
    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      hideBubble();
    });
  }

  botEl.classList.add('talk');
  setTimeout(() => botEl.classList.remove('talk'), 260);

  clearTimeout(bubbleTimer);
  if (duration > 0) {
    bubbleTimer = setTimeout(hideBubble, duration);
  }
}

export function botTriggerMeme(category, fallbackText = null) {
  const meme = pickMeme(category);
  if (meme) {
    botSay(meme.text, { emotion: meme.emotion, sticker: meme.sticker });
  } else if (fallbackText) {
    botSay(fallbackText);
  }
}

// Silky-smooth quadratic Bezier curved flight
export function flyCurveTo(tx, ty, { duration = 900, trail = false } = {}) {
  const dest = clampPoint(tx, ty);
  const dx = dest.x - pos.x;
  const dy = dest.y - pos.y;
  const dist = Math.hypot(dx, dy);
  const arcSign = Math.random() > 0.5 ? 1 : -1;
  const arc = Math.min(130, dist * 0.28) * arcSign;

  // Control point perpendicular to path midpoint for organic drone arc
  const midX = (pos.x + dest.x) / 2;
  const midY = (pos.y + dest.y) / 2;
  const nx = dist > 1 ? -dy / dist : 0;
  const ny = dist > 1 ? dx / dist : 0;

  flight = {
    sx: pos.x,
    sy: pos.y,
    cx: midX + nx * arc,
    cy: midY + ny * arc,
    ex: dest.x,
    ey: dest.y,
    start: performance.now(),
    duration: Math.max(320, duration),
    trail
  };
}

export function botFlyTo(zone, parked = false) {
  if (isDragging) return;
  if (parked && antics) antics.cancelAll();
  isParked = parked;
  const pt = getZonePoint(zone);
  flyCurveTo(pt.x, pt.y, { duration: 850, trail: alwaysTrail && !parked });

  if (dockEl) dockEl.classList.toggle('docked', zone === 'dock');
  if (dockStatusEl) {
    dockStatusEl.textContent = parked
      ? 'На базі, тихий режим 🔋'
      : zone === 'dock'
        ? 'На базі, заряд 100% ⚡'
        : 'У польоті, стежу за кодом 🪿';
  }
}

function scheduleNextChaos() {
  clearTimeout(chaosTimer);
  const delayMs = 25000 + Math.random() * 13000;
  chaosTimer = setTimeout(() => {
    const readingHint = bubbleEl?.classList.contains('visible') && bubbleEl?.classList.contains('has-actions');
    if (!tourActive && !isDragging && !isParked && !isUserCoding() && !isMobileCodeView() && !readingHint && antics && !antics.isBusy()) {
      if (dockEl) dockEl.classList.remove('docked');
      if (dockStatusEl) dockStatusEl.textContent = 'У польоті, стежу осторонь 🪿';
      antics.runRandomAntic();
    }
    scheduleNextChaos();
  }, delayMs);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animate(now) {
  if (botEl && !isDragging) {
    let tilt = 0;

    if (flight) {
      const rawT = Math.min(1, (now - flight.start) / flight.duration);
      const t = easeInOutCubic(rawT);
      const inv = 1 - t;
      const nx = inv * inv * flight.sx + 2 * inv * t * flight.cx + t * t * flight.ex;
      const ny = inv * inv * flight.sy + 2 * inv * t * flight.cy + t * t * flight.ey;
      const vx = nx - pos.x;

      pos.x = nx;
      pos.y = ny;
      tilt = Math.max(-20, Math.min(20, vx * 2.1));

      if (flight.trail && now - lastTrailAt > 55) {
        lastTrailAt = now;
        spawnBitTrail(pos.x, pos.y + 18);
      }

      if (rawT >= 1) flight = null;
    } else if (!isParked && mouse.seen) {
      // Subtle organic gaze lean toward user's cursor while hovering
      const dx = mouse.x - pos.x;
      tilt = Math.max(-7, Math.min(7, dx * 0.015));
    }

    const bob = isParked ? 0 : Math.sin(now * 0.0032) * 3.5;
    botEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${(pos.y + bob).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
    updateBubblePlacement();
    if (antics) antics.syncAttachments(pos.x, pos.y + bob);
  }
  requestAnimationFrame(animate);
}

export function initBot({ botElement, dockElement, dockStatusElement, getCoins, adjustCoins }) {
  botEl = botElement;
  dockEl = dockElement;
  dockStatusEl = dockStatusElement;
  imgEl = botEl.querySelector('.flying-bot-img');
  bubbleEl = botEl.querySelector('.flying-bot-bubble');

  const startPt = getDockPoint();
  pos.x = startPt.x;
  pos.y = startPt.y;

  antics = createAnticsEngine({
    getPos: () => pos,
    getMouse: () => mouse,
    getCoins,
    adjustCoins,
    flyCurveTo,
    setEmotion: setBotEmotion,
    say: botSay
  });

  document.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;
  });

  const codeEditorEl = document.getElementById('codeEditor');
  if (codeEditorEl) {
    const stepAsideForCoding = () => {
      editorFocused = true;
      codingUntil = performance.now() + 7000;
      if (antics?.isBusy()) antics.cancelAll();
      if (!isDragging && !tourActive && !isParked) {
        const dockPt = getDockPoint();
        if (Math.hypot(pos.x - dockPt.x, pos.y - dockPt.y) > 90) {
          flyCurveTo(dockPt.x, dockPt.y, { duration: 650, trail: false });
        }
      }
    };
    codeEditorEl.addEventListener('focus', stepAsideForCoding);
    codeEditorEl.addEventListener('input', () => {
      codingUntil = performance.now() + 7000;
    });
    codeEditorEl.addEventListener('blur', () => {
      editorFocused = false;
      codingUntil = performance.now() + 2500;
    });
  }

  // Escape always cancels any active prank safely
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && antics?.isBusy()) {
      antics.cancelAll();
    }
  });

  // Grab, drag, shake or catch Bot Byte!
  botEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.flying-bot-bubble')) return;
    if (antics?.hasStolenCoin()) {
      antics.returnStolenCoin(true);
    }
    isDragging = true;
    isParked = false;
    flight = null;
    dragMoved = false;
    shakeScore = 0;
    dragOffset.x = e.clientX - pos.x;
    dragOffset.y = e.clientY - pos.y;
    lastDragPos.x = e.clientX;
    lastDragPos.y = e.clientY;
    botEl.classList.add('dragging');
    botEl.setPointerCapture?.(e.pointerId);
    setBotEmotion('shock', 2500);
    if (dockEl) dockEl.classList.remove('docked');
  });

  botEl.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const step = Math.hypot(e.clientX - lastDragPos.x, e.clientY - lastDragPos.y);
    if (step > 4) dragMoved = true;
    shakeScore += step;
    lastDragPos.x = e.clientX;
    lastDragPos.y = e.clientY;

    const pt = clampPoint(e.clientX - dragOffset.x, e.clientY - dragOffset.y);
    pos.x = pt.x;
    pos.y = pt.y;
    botEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) scale(1.08)`;
    if (shakeScore > 240 && currentEmotion !== 'cringe') {
      setBotEmotion('cringe', 2500);
    }
    updateBubblePlacement();
    if (antics) antics.syncAttachments(pos.x, pos.y);
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    botEl.classList.remove('dragging');
    if (dragMoved) {
      spawnSparks(pos.x, pos.y, '#f59e0b', 12);
      botTriggerMeme('dragged');
    } else {
      spawnSparks(pos.x, pos.y, '#22d3ee', 10);
      botTriggerMeme('poked');
    }
  };

  botEl.addEventListener('pointerup', endDrag);
  botEl.addEventListener('pointercancel', endDrag);
  botEl.addEventListener('dblclick', (e) => {
    if (e.target.closest('.flying-bot-bubble')) return;
    showRandomChaosMeme();
  });

  // Charging dock toggles park (quiet mode) / active chaos
  if (dockEl) {
    dockEl.addEventListener('click', () => {
      if (isParked) {
        isParked = false;
        botFlyTo('editor', false);
        botTriggerMeme('poked');
      } else {
        botFlyTo('dock', true);
        botTriggerMeme('charging');
      }
    });
  }

  window.addEventListener('resize', () => {
    syncMobileBotMode();
    if (isParked) {
      const pt = getDockPoint();
      pos.x = pt.x;
      pos.y = pt.y;
    } else {
      const pt = clampPoint(pos.x, pos.y);
      pos.x = pt.x;
      pos.y = pt.y;
    }
  });

  syncMobileBotMode();
  scheduleNextChaos();
  requestAnimationFrame(animate);
}
