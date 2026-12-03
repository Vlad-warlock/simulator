import { isMuted } from './sound.js';
import { escapeHtml } from './utils.js';
import { highlightCode } from './highlighter.js';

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
      <div class="lootbox-reveal-panel">
        <div class="lootbox-reveal-head">
          <span class="lootbox-pill" id="lootboxPill"></span>
        </div>
        <div class="lootbox-cards" id="lootboxCards"></div>
        <div class="lootbox-reveal-actions">
          <button class="lootbox-tray-btn" type="button">Згорнути в лоток</button>
        </div>
      </div>
      <div class="lootbox-hud">
        <button class="lootbox-skip-btn" type="button">Пропустити</button>
      </div>
    </div>
  `;

  const video = el.querySelector('.lootbox-video-src');
  video.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';

  document.body.appendChild(el);
  overlayEl = el;
  return el;
}

function getTierMeta(batch) {
  if (batch.some((c) => c.isJunk)) {
    return { tier: 'trap', label: '⚠️ Обережно: серед карток є пастка!' };
  }
  if (batch.some((c) => c.isBuggy)) {
    return { tier: 'bug', label: '⚡ Увага: серед карток є хитрий баг!' };
  }
  return { tier: 'clean', label: '✨ Чистий кібер-кейс — обери 1 картку' };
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
 * Plays the Cyber Lootbox reveal, then presents 3 selectable cards at peak explosion.
 * @param {{ batch?: Array<object> }} [options]
 * @returns {Promise<{ pickedItem: object | null, clientX?: number, clientY?: number }>}
 */
export function playLootboxReveal({ batch = [] } = {}) {
  const overlay = ensureOverlay();
  const video = overlay.querySelector('.lootbox-video-src');
  const canvas = overlay.querySelector('.lootbox-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pill = overlay.querySelector('#lootboxPill');
  const cardsEl = overlay.querySelector('#lootboxCards');
  const skipBtn = overlay.querySelector('.lootbox-skip-btn');
  const trayBtn = overlay.querySelector('.lootbox-tray-btn');

  const { tier, label } = getTierMeta(batch);

  overlay.dataset.phase = 'playing';
  overlay.dataset.tier = 'suspense';
  pill.textContent = '';
  cardsEl.innerHTML = '';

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
    let inPickPhase = false;
    let canBackdropSkip = false;
    let rafId = 0;

    const renderFrame = () => {
      if (settled) return;
      if (!video.paused && !video.ended) {
        drawKeyedFrame(ctx, video, canvas.width, canvas.height);
      }
      if (!inPickPhase && video.currentTime >= 3.8) {
        enterPickPhase();
      }
      if (!video.ended) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const enterPickPhase = () => {
      if (inPickPhase || settled) return;
      inPickPhase = true;
      clearTimeout(safetyTimer);
      overlay.dataset.phase = 'pick';
      overlay.dataset.tier = tier;
      pill.textContent = label;

      cardsEl.innerHTML = '';
      batch.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'lootbox-card';
        card.style.animationDelay = `${idx * 90}ms`;
        const tagClass = `tag-${item.lang}`;
        const langLabel = item.lang.toUpperCase();
        card.innerHTML = `
          <div class="chip-top">
            <div class="chip-badges">
              <span class="lang-tag ${tagClass}">${escapeHtml(langLabel)}</span>
              <span class="chip-title">${escapeHtml(item.tag)}</span>
            </div>
            <button class="chip-btn-add" type="button">Обрати цю</button>
          </div>
          <pre class="chip-code lootbox-card-code"><code>${highlightCode(item.code, item.lang)}</code></pre>
        `;
        card.addEventListener('click', (e) => {
          finish({ pickedItem: item, clientX: e.clientX, clientY: e.clientY });
        });
        cardsEl.appendChild(card);
      });
    };

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      clearTimeout(safetyTimer);
      clearTimeout(guardTimer);
      video.removeEventListener('ended', onVideoEndOrError);
      video.removeEventListener('error', onVideoEndOrError);
      skipBtn.removeEventListener('click', onSkipClick);
      trayBtn.removeEventListener('click', onTrayClick);
      overlay.removeEventListener('click', onOverlayClick);
      document.removeEventListener('keydown', onKeyDown);
    };

    const finish = (result) => {
      if (settled) return;
      settled = true;
      cleanup();
      overlay.classList.remove('open');
      setTimeout(() => {
        video.pause();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        cardsEl.innerHTML = '';
        try {
          video.currentTime = 0;
        } catch {
          // Ignore reset errors
        }
        resolve(result);
      }, 200);
    };

    const onVideoEndOrError = () => {
      cancelAnimationFrame(rafId);
      enterPickPhase();
    };

    const onSkipClick = (e) => {
      e.stopPropagation();
      video.pause();
      enterPickPhase();
    };

    const onTrayClick = (e) => {
      e.stopPropagation();
      finish({ pickedItem: null });
    };

    const onOverlayClick = (e) => {
      if (inPickPhase || !canBackdropSkip) return;
      if (e.target === overlay || e.target.closest('.lootbox-stage')) {
        video.pause();
        enterPickPhase();
      }
    };

    const onKeyDown = (e) => {
      if (!inPickPhase && (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        video.pause();
        enterPickPhase();
      } else if (inPickPhase && e.key === 'Escape') {
        e.preventDefault();
        finish({ pickedItem: null });
      }
    };

    const guardTimer = setTimeout(() => {
      canBackdropSkip = true;
    }, 300);

    const safetyTimer = setTimeout(() => {
      video.pause();
      enterPickPhase();
    }, 7500);

    video.addEventListener('ended', onVideoEndOrError);
    video.addEventListener('error', onVideoEndOrError);
    skipBtn.addEventListener('click', onSkipClick);
    trayBtn.addEventListener('click', onTrayClick);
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
          retry.catch(() => enterPickPhase());
        }
      });
    }
  });
}
