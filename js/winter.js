import { spawnSparks } from './fx.js';

const STORAGE_KEY = 'kod_avtomat_winter_v1';
const CANVAS_ID = 'winterSnowCanvas';

let snowState = null;

/**
 * Returns whether winter mode is currently active on the document root.
 */
export function isWinterEnabled() {
  return document.documentElement.dataset.winter === 'on';
}

function createFlake(width, height, randomY) {
  const layer = Math.random();
  const radius = layer < 0.5 ? 1.1 + Math.random() * 1.1 : layer < 0.85 ? 2.0 + Math.random() * 1.3 : 3.1 + Math.random() * 1.4;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -8 - Math.random() * 24,
    r: radius,
    vy: 18 + radius * 14 + Math.random() * 14,
    vx: (Math.random() - 0.5) * 14,
    phase: Math.random() * Math.PI * 2,
    sway: 0.5 + Math.random() * 0.9,
    alpha: layer < 0.5 ? 0.35 + Math.random() * 0.25 : 0.55 + Math.random() * 0.35,
    isStar: layer >= 0.86
  };
}

function drawFlakes(ctx, flakes) {
  for (const f of flakes) {
    ctx.globalAlpha = f.alpha;
    ctx.fillStyle = '#e0f2fe';
    if (f.isStar) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.82)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const arm = f.r * 1.35;
      ctx.moveTo(f.x - arm, f.y);
      ctx.lineTo(f.x + arm, f.y);
      ctx.moveTo(f.x, f.y - arm);
      ctx.lineTo(f.x, f.y + arm);
      ctx.moveTo(f.x - arm * 0.7, f.y - arm * 0.7);
      ctx.lineTo(f.x + arm * 0.7, f.y + arm * 0.7);
      ctx.moveTo(f.x - arm * 0.7, f.y + arm * 0.7);
      ctx.lineTo(f.x + arm * 0.7, f.y - arm * 0.7);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function startSnow() {
  if (snowState) return;
  const canvas = document.createElement('canvas');
  canvas.id = CANVAS_ID;
  canvas.className = 'winter-snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  let width = window.innerWidth;
  let height = window.innerHeight;
  let flakes = [];

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = width >= 768 ? 64 : 32;
    if (flakes.length === 0) {
      flakes = Array.from({ length: targetCount }, () => createFlake(width, height, true));
    } else if (flakes.length < targetCount) {
      while (flakes.length < targetCount) flakes.push(createFlake(width, height, true));
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  };

  resize();

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    drawFlakes(ctx, flakes);
    window.addEventListener('resize', resize);
    snowState = {
      stop() {
        window.removeEventListener('resize', resize);
        canvas.remove();
      }
    };
    return;
  }

  let rafId = 0;
  let lastTime = performance.now();
  let stopped = false;

  const tick = (now) => {
    if (stopped || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const wind = Math.sin(now * 0.00045) * 14;

    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += f.sway * dt;
      f.x += (f.vx + wind + Math.sin(f.phase) * 12) * dt;
      f.y += f.vy * dt;

      if (f.y > height + 12) {
        f.y = -10;
        f.x = Math.random() * width;
      }
      if (f.x > width + 12) f.x = -10;
      else if (f.x < -12) f.x = width + 10;
    }
    drawFlakes(ctx, flakes);
    rafId = requestAnimationFrame(tick);
  };

  const onVisibility = () => {
    if (!document.hidden && !stopped && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  if (!document.hidden) rafId = requestAnimationFrame(tick);

  snowState = {
    stop() {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.remove();
    }
  };
}

function stopSnow() {
  if (!snowState) return;
  snowState.stop();
  snowState = null;
}

function readStoredWinter() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredWinter(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Initializes the toggleable winter theme & snowfall controller bound to the HUD button.
 */
export function initWinterMode(buttonId = 'winterBtn') {
  const btnEl = document.getElementById(buttonId);

  const apply = (enabled) => {
    if (enabled) {
      document.documentElement.dataset.winter = 'on';
      startSnow();
    } else {
      delete document.documentElement.dataset.winter;
      stopSnow();
    }
    if (btnEl) {
      btnEl.classList.toggle('is-active', enabled);
      btnEl.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btnEl.title = enabled ? 'Вимкнути зимовий режим' : 'Увімкнути зимовий режим';
    }
  };

  apply(readStoredWinter());

  if (btnEl) {
    btnEl.addEventListener('click', () => {
      const next = !isWinterEnabled();
      writeStoredWinter(next);
      apply(next);
      if (next) {
        const rect = btnEl.getBoundingClientRect();
        spawnSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, '#bae6fd', 18);
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) apply(e.newValue === '1');
  });
}
