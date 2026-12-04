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
  const isCrystal = layer >= 0.82;
  const radius = layer < 0.48
    ? 1.1 + Math.random() * 1.1
    : isCrystal
      ? 3.8 + Math.random() * 2.2
      : 2.1 + Math.random() * 1.5;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 28,
    r: radius,
    vy: (layer < 0.48 ? 20 : isCrystal ? 46 : 32) + Math.random() * 20,
    vx: (Math.random() - 0.5) * 16,
    phase: Math.random() * Math.PI * 2,
    sway: 0.7 + Math.random() * 1.1,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 1.6,
    alpha: layer < 0.48 ? 0.36 + Math.random() * 0.24 : 0.62 + Math.random() * 0.34,
    isCrystal,
    isSoftHalo: !isCrystal && layer >= 0.48
  };
}

function createStar(width, height) {
  return {
    x: Math.random() * width,
    y: Math.random() * (height * 0.82),
    r: 0.9 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    speed: 1.3 + Math.random() * 2.2
  };
}

function drawCrystal(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rot);
  ctx.strokeStyle = 'rgba(232, 246, 255, 0.92)';
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  const arm = f.r * 1.45;
  const branch = arm * 0.38;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = ca * arm;
    const py = sa * arm;
    ctx.moveTo(0, 0);
    ctx.lineTo(px, py);

    const bx = ca * arm * 0.62;
    const by = sa * arm * 0.62;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a + 0.58) * branch, by + Math.sin(a + 0.58) * branch);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - 0.58) * branch, by + Math.sin(a - 0.58) * branch);
  }
  ctx.stroke();
  ctx.restore();
}

function drawScene(ctx, width, height, stars, flakes, timeSec) {
  ctx.clearRect(0, 0, width, height);

  // Subtle icy frost mist along bottom edge
  const mist = ctx.createLinearGradient(0, height - 24, 0, height);
  mist.addColorStop(0, 'rgba(224, 242, 254, 0)');
  mist.addColorStop(1, 'rgba(224, 242, 254, 0.14)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, height - 24, width, 24);

  // Twinkling night-sky frost stars
  for (const s of stars) {
    const pulse = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(s.phase + timeSec * s.speed));
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Multi-layer falling snow & rotating crystals
  for (const f of flakes) {
    ctx.globalAlpha = f.alpha;
    if (f.isCrystal) {
      drawCrystal(ctx, f);
    } else if (f.isSoftHalo) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#e0f2fe';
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
  let stars = [];

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetFlakes = width >= 768 ? 95 : 48;
    if (flakes.length === 0) {
      flakes = Array.from({ length: targetFlakes }, () => createFlake(width, height, true));
    } else if (flakes.length < targetFlakes) {
      while (flakes.length < targetFlakes) flakes.push(createFlake(width, height, true));
    } else if (flakes.length > targetFlakes) {
      flakes.length = targetFlakes;
    }

    const targetStars = width >= 768 ? 28 : 16;
    stars = Array.from({ length: targetStars }, () => createStar(width, height));
  };

  resize();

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
    const t = now * 0.001;
    const wind = Math.sin(t * 0.55) * 26 + Math.sin(t * 1.3) * 10;

    for (const f of flakes) {
      f.phase += f.sway * dt;
      f.rot += f.rotSpeed * dt;
      f.x += (f.vx + wind + Math.sin(f.phase) * 16) * dt;
      f.y += f.vy * dt;

      if (f.y > height + 16) {
        f.y = -12;
        f.x = Math.random() * width;
      }
      if (f.x > width + 16) f.x = -12;
      else if (f.x < -16) f.x = width + 12;
    }
    drawScene(ctx, width, height, stars, flakes, t);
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
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        spawnSparks(cx, cy, '#e0f2fe', 20);
        setTimeout(() => spawnSparks(cx - 24, cy + 14, '#7dd3fc', 10), 90);
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) apply(e.newValue === '1');
  });
}
