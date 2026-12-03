import { isMuted } from './sound.js';

let overlayEl = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;

  const el = document.createElement('div');
  el.className = 'lootbox-overlay';
  el.id = 'lootboxOverlay';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Відкриття кейса Байта');
  el.innerHTML = `
    <div class="lootbox-stage">
      <div class="lootbox-glow" aria-hidden="true"></div>
      <video class="lootbox-video-src" src="./assets/lootbox-open.mp4" playsinline preload="auto"></video>
      <canvas class="lootbox-canvas" width="640" height="360"></canvas>
      <div class="lootbox-hud">
        <span class="lootbox-pill" id="lootboxPill"></span>
        <button class="lootbox-skip-btn" type="button">Пропустити</button>
      </div>
    </div>
  `;
  document.body.appendChild(el);
  overlayEl = el;
  return el;
}

function getTierMeta(batch) {
  if (batch.some((c) => c.isJunk)) {
    return { tier: 'trap', label: '⚠️ Обережно: всередині є пастка!' };
  }
  if (batch.some((c) => c.isBuggy)) {
    return { tier: 'bug', label: '⚡ Увага: серед карток є хитрий баг!' };
  }
  return { tier: 'clean', label: '✨ Чистий кібер-кейс' };
}

function drawKeyedFrame(ctx, video, width, height) {
  if (video.readyState < 2) return;
  ctx.drawImage(video, 0, 0, width, height);
  const frame = ctx.getImageData(0, 0, width, height);
  const d = frame.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
    if (maxC <= 10) {
      d[i + 3] = 0;
    } else if (maxC < 28) {
      d[i + 3] = ((maxC - 10) * 255 / 18) | 0;
    }
  }
  ctx.putImageData(frame, 0, 0);
}

/**
 * Plays the Cyber Lootbox reveal video overlay with true alpha keying and resolves when finished or skipped.
 * @param {{ batch?: Array<object> }} [options]
 * @returns {Promise<void>}
 */
export function playLootboxReveal({ batch = [] } = {}) {
  const overlay = ensureOverlay();
  const video = overlay.querySelector('.lootbox-video-src');
  const canvas = overlay.querySelector('.lootbox-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pill = overlay.querySelector('#lootboxPill');
  const skipBtn = overlay.querySelector('.lootbox-skip-btn');

  const { tier, label } = getTierMeta(batch);
  overlay.dataset.tier = tier;
  pill.textContent = label;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  video.muted = isMuted();
  video.volume = 0.85;
  try {
    video.currentTime = 0;
  } catch {
    // Ignore if metadata is not yet loaded
  }

  overlay.classList.add('open');

  return new Promise((resolve) => {
    let settled = false;
    let canBackdropSkip = false;
    let rafId = 0;

    const renderFrame = () => {
      if (settled) return;
      drawKeyedFrame(ctx, video, canvas.width, canvas.height);
      rafId = requestAnimationFrame(renderFrame);
    };

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
      clearTimeout(guardTimer);
      video.removeEventListener('ended', finish);
      video.removeEventListener('error', finish);
      skipBtn.removeEventListener('click', onSkipClick);
      overlay.removeEventListener('click', onOverlayClick);
      document.removeEventListener('keydown', onKeyDown);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      overlay.classList.remove('open');
      setTimeout(() => {
        video.pause();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        try {
          video.currentTime = 0;
        } catch {
          // Ignore reset errors
        }
        resolve();
      }, 200);
    };

    const onSkipClick = (e) => {
      e.stopPropagation();
      finish();
    };

    const onOverlayClick = (e) => {
      if (!canBackdropSkip) return;
      if (e.target === overlay || e.target.closest('.lootbox-stage')) {
        finish();
      }
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        finish();
      }
    };

    const guardTimer = setTimeout(() => {
      canBackdropSkip = true;
    }, 300);

    const safetyTimer = setTimeout(finish, 7500);

    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    skipBtn.addEventListener('click', onSkipClick);
    overlay.addEventListener('click', onOverlayClick);
    document.addEventListener('keydown', onKeyDown);

    rafId = requestAnimationFrame(renderFrame);

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (settled) return;
        video.muted = true;
        const retry = video.play();
        if (retry && typeof retry.catch === 'function') {
          retry.catch(() => finish());
        }
      });
    }
  });
}
