import { botSay, botTriggerMeme, REACTIONS } from './bot.js';
import { playBomb, playBonk, playSuccess } from './sound.js';
import { spawnSparks } from './fx.js';
import { showMemeFromPool } from './meme-overlay.js';
import { unlockAchievement } from './achievements.js';

const ROUND_SECONDS = 15;
const MAX_TIME_MS = ROUND_SECONDS * 1000;
const PADDLE_W = 112;
const PADDLE_H = 26;

const TOKEN_POOL = {
  valid: ['<form>', 'required', ':valid', 'fetch()', '<input>', 'JSON.parse'],
  gold: ['200 OK · НБУ', 'localStorage'],
  bug: ['404 Error', '<marquee>', 'SyntaxError', 'undefined']
};

const PALETTES = {
  gold: { bg: 'rgba(245, 158, 11, 0.26)', top: 'rgba(253, 224, 71, 0.42)', border: '#fbbf24', text: '#fef3c7', glow: 'rgba(245, 158, 11, 0.65)', spark: '#fde047' },
  bug: { bg: 'rgba(244, 63, 94, 0.26)', top: 'rgba(253, 164, 175, 0.40)', border: '#fb7185', text: '#ffe4e6', glow: 'rgba(244, 63, 94, 0.65)', spark: '#fda4af' },
  valid: { bg: 'rgba(14, 165, 233, 0.22)', top: 'rgba(165, 243, 252, 0.36)', border: '#38bdf8', text: '#e0f2fe', glow: 'rgba(34, 211, 238, 0.58)', spark: '#67e8f9' }
};

export function createCodeRainGame({
  canvasEl, timerEl, timerFillEl, earnedEl, comboEl, rushBadgeEl, startBtn, onShardDelta, onShake,
  tokenPool = TOKEN_POOL, paddleLabel = '</> ФОРМА', showcaseHint = 'Лови валідні теги · Уникай багів 404'
}) {
  const ctx = canvasEl.getContext('2d');
  const keys = { left: false, right: false };

  let logicalW = 460;
  let logicalH = 316;
  const getPaddleY = () => logicalH - 34;

  let rafId = null;
  let showcaseRafId = null;
  let active = false;
  let startedAt = 0;
  let endAt = 0;
  let lastFrameAt = 0;
  let nextSpawnAt = 0;
  let timeLeft = ROUND_SECONDS;
  let earned = 0;
  let combo = 0;
  let bugsCaught = 0;
  let flashRed = 0;

  const paddle = {
    x: logicalW / 2,
    targetX: logicalW / 2,
    vx: 0,
    tilt: 0,
    squash: 0,
    pointerControl: false
  };

  let tokens = [];
  let popups = [];

  function syncCanvasDpr() {
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width >= 240 && rect.height >= 200) {
      logicalW = Math.round(rect.width);
      logicalH = Math.round(rect.height);
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const needW = Math.round(logicalW * dpr);
    const needH = Math.round(logicalH * dpr);
    if (canvasEl.width !== needW || canvasEl.height !== needH) {
      canvasEl.width = needW;
      canvasEl.height = needH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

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

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawBackground() {
    ctx.fillStyle = '#070f1d';
    ctx.fillRect(0, 0, logicalW, logicalH);

    const glow = ctx.createRadialGradient(paddle.x, getPaddleY() - 8, 6, paddle.x, getPaddleY() - 8, 140);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, logicalW, logicalH);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 24; x < logicalW; x += 36) { ctx.moveTo(x, 0); ctx.lineTo(x, logicalH); }
    for (let y = 24; y < logicalH; y += 36) { ctx.moveTo(0, y); ctx.lineTo(logicalW, y); }
    ctx.stroke();

    if (flashRed > 0.01) {
      ctx.fillStyle = `rgba(244, 63, 94, ${(flashRed * 0.28).toFixed(3)})`;
      ctx.fillRect(0, 0, logicalW, logicalH);
    }
  }

  function drawSparks(cx, cy, color, t, count, spreadX, height) {
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const phase = (t * 0.55 + i / count) % 1;
      ctx.globalAlpha = (1 - phase) * 0.85;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.4 + t * 1.4) * spreadX, cy - phase * height, i % 2 === 0 ? 1.5 : 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawToken(tok, t = performance.now() / 1000) {
    const p = PALETTES[tok.kind] || PALETTES.valid;
    ctx.save();
    const colGrad = ctx.createLinearGradient(tok.x, tok.y - 56, tok.x, tok.y);
    colGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    colGrad.addColorStop(1, p.bg);
    ctx.fillStyle = colGrad;
    ctx.fillRect(tok.x - tok.w * 0.34, tok.y - 56, tok.w * 0.68, 52);
    drawSparks(tok.x, tok.y - 8, p.spark, t + tok.x * 0.01, 4, tok.w * 0.28, 44);

    ctx.translate(tok.x, tok.y);
    if (tok.tilt) ctx.rotate(tok.tilt);
    ctx.shadowColor = p.glow;
    ctx.shadowBlur = 16;
    roundRectPath(-tok.w / 2, -tok.h / 2, tok.w, tok.h, 7);
    const bodyGrad = ctx.createLinearGradient(0, -tok.h / 2, 0, tok.h / 2);
    bodyGrad.addColorStop(0, p.top);
    bodyGrad.addColorStop(0.28, p.bg);
    bodyGrad.addColorStop(1, 'rgba(8, 15, 29, 0.84)');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.border;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.fillRect(-tok.w / 2 + 8, -tok.h / 2 + 2, tok.w - 16, 1.5);
    ctx.fillStyle = p.text;
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tok.label, 0, 0.5);
    ctx.restore();
  }

  function drawPaddle(t = performance.now() / 1000) {
    const py = getPaddleY();
    drawSparks(paddle.x, py - 10, '#67e8f9', t, 7, PADDLE_W * 0.3, 46);
    ctx.save();
    ctx.translate(paddle.x, py);
    ctx.rotate(paddle.tilt);
    ctx.scale(1 + paddle.squash * 0.14, 1 - paddle.squash * 0.18);

    const hw = PADDLE_W / 2;
    const hh = PADDLE_H / 2;
    ctx.beginPath();
    ctx.moveTo(-hw - 8, -hh - 6);
    ctx.lineTo(-hw + 10, -hh - 6);
    ctx.lineTo(-hw + 14, -hh + 3);
    ctx.lineTo(hw - 14, -hh + 3);
    ctx.lineTo(hw - 10, -hh - 6);
    ctx.lineTo(hw + 8, -hh - 6);
    ctx.lineTo(hw + 2, hh + 3);
    ctx.lineTo(-hw - 2, hh + 3);
    ctx.closePath();

    const hullGrad = ctx.createLinearGradient(0, -hh - 6, 0, hh + 3);
    hullGrad.addColorStop(0, '#273d5c');
    hullGrad.addColorStop(0.55, '#122136');
    hullGrad.addColorStop(1, '#09111f');
    ctx.shadowColor = 'rgba(45, 212, 191, 0.58)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#2dd4bf';
    ctx.stroke();

    ctx.shadowBlur = 0;
    roundRectPath(-hw + 13, -hh + 4, PADDLE_W - 26, PADDLE_H - 4, 4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 12px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(paddleLabel, 0, 4);
    ctx.restore();
  }

  function drawPopups() {
    popups.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.font = '800 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });
  }

  function drawShowcaseFrame() {
    if (active || canvasEl.closest('.hidden')) {
      showcaseRafId = null;
      return;
    }
    const t = performance.now() / 1000;
    syncCanvasDpr();
    paddle.x = logicalW / 2;
    paddle.tilt = paddle.squash = 0;
    drawBackground();
    const samples = [
      { x: Math.round(logicalW * 0.21), y: Math.round(logicalH * 0.28), w: 88, h: 28, kind: 'valid', label: tokenPool.valid[0], tilt: -0.09 },
      { x: Math.round(logicalW * 0.50), y: Math.round(logicalH * 0.43), w: 112, h: 28, kind: 'gold', label: tokenPool.gold[0], tilt: 0 },
      { x: Math.round(logicalW * 0.79), y: Math.round(logicalH * 0.30), w: 94, h: 28, kind: 'bug', label: tokenPool.bug[0], tilt: 0.08 }
    ];
    samples.forEach((tok) => drawToken(tok, t));
    drawPaddle(t);
    ctx.fillStyle = 'rgba(165, 243, 252, 0.85)';
    ctx.font = '600 11.5px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(showcaseHint, logicalW / 2, getPaddleY() - 56);
    showcaseRafId = requestAnimationFrame(drawShowcaseFrame);
  }

  function drawShowcase() {
    cancelAnimationFrame(showcaseRafId);
    showcaseRafId = requestAnimationFrame(drawShowcaseFrame);
  }

  function spawnToken() {
    const { diff } = getDifficulty();
    const roll = Math.random();
    const bugChance = 0.20 + diff * 0.02;
    const kind = roll < bugChance ? 'bug' : roll < bugChance + 0.16 ? 'gold' : 'valid';
    const list = tokenPool[kind];
    const label = list[Math.floor(Math.random() * list.length)];
    ctx.font = '700 11.5px "Cascadia Code", Consolas, monospace';
    const w = Math.max(70, Math.ceil(ctx.measureText(label).width) + 22);
    const margin = w / 2 + 12;
    let x = margin + Math.random() * Math.max(20, logicalW - margin * 2);
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = margin + Math.random() * Math.max(20, logicalW - margin * 2);
      if (!tokens.some((t) => t.y < 64 && Math.abs(t.x - candidate) < (t.w + w) * 0.55)) { x = candidate; break; }
      x = candidate;
    }
    const baseSpeed = 135 + diff * 20 + Math.random() * 45;
    tokens.push({ x, y: -18, w, h: 28, vy: kind === 'gold' ? baseSpeed * 1.12 : baseSpeed, kind, label, tilt: kind === 'gold' ? 0 : (Math.random() - 0.5) * 0.16 });
  }

  function canvasToClient(lx, ly) {
    const r = canvasEl.getBoundingClientRect();
    return { x: r.left + (lx / logicalW) * r.width, y: r.top + (ly / logicalH) * r.height };
  }

  function handleCatch(tok) {
    const paddleY = getPaddleY();
    const screenPt = canvasToClient(tok.x, paddleY - 8);
    paddle.squash = 1;

    if (tok.kind === 'bug') {
      bugsCaught += 1;
      combo = 0;
      flashRed = 1;
      const res = onShardDelta(-3, earned);
      earned = Math.max(0, earned + res.roundDelta);
      const rem = shiftTime(-3000);
      playBomb();
      onShake?.();
      spawnSparks(screenPt.x, screenPt.y, '#f43f5e', 14);
      const bombTxt = res.lost > 0 ? '-1 🪙 💥 -3с!' : '-3 🧩 💥 -3с!';
      popups.push({ x: tok.x, y: paddleY - 18, text: bombTxt, color: '#fda4af', alpha: 1 });
      botTriggerMeme('moleBomb');
      updateHud(rem / MAX_TIME_MS);
      if (rem <= 0) finishRound();
      return;
    }

    combo += 1;
    const { level } = getDifficulty();
    const baseSec = tok.kind === 'gold' ? 1.7 : 0.95;
    const rem = shiftTime(Math.max(0.3, baseSec - (level - 1) * 0.07) * 1000);

    const baseShards = tok.kind === 'gold' ? 3 : 1;
    const comboBonus = combo > 0 && combo % 5 === 0 ? 2 : 0;
    const shardGain = baseShards + comboBonus;
    const res = onShardDelta(shardGain, earned);
    earned = earned + res.roundDelta;
    if (earned >= 6 && bugsCaught === 0) unlockAchievement('clean_pipeline');

    if (res.minted <= 0) playBonk();

    const sparkColor = res.minted > 0 || tok.kind === 'gold' ? '#f59e0b' : '#22d3ee';
    const text = res.minted > 0
      ? `+${res.minted} 🪙 МОНЕТА!`
      : comboBonus > 0
        ? `+${shardGain} 🧩 КОМБО x${combo}!`
        : tok.kind === 'gold'
          ? '+3 🧩 200 OK!'
          : '+1 🧩';
    spawnSparks(screenPt.x, screenPt.y, sparkColor, res.minted > 0 ? 15 : 9);
    const color = res.minted > 0 || tok.kind === 'gold' || comboBonus ? '#fde68a' : '#67e8f9';
    popups.push({ x: tok.x, y: paddleY - 18, text, color, alpha: 1 });
    updateHud(rem / MAX_TIME_MS);
  }

  function finishRound() {
    stop(false);
    startBtn.disabled = false;
    startBtn.textContent = 'Ще забіг';
    if (earned >= 8) {
      playSuccess();
      showMemeFromPool(['stonks', 'rainbow']);
      botSay(`ТОП! +${earned} 🪙 у Код-Дощі 📈`, { emotion: 'cool' });
    } else {
      botSay(REACTIONS.moleDone(earned), { emotion: 'happy' });
    }
  }

  function step(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;
    const remMs = Math.max(0, endAt - now);
    const nextSec = Math.ceil(remMs / 1000);
    if (nextSec !== timeLeft) timeLeft = nextSec;
    updateHud(remMs / MAX_TIME_MS);
    if (remMs <= 0) { finishRound(); return; }

    const { diff } = getDifficulty();
    if (now >= nextSpawnAt) {
      spawnToken();
      nextSpawnAt = now + Math.max(190, 500 - diff * 34);
    }

    // Paddle movement (keyboard overrides pointer only while keys held)
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const prevX = paddle.x;
    if (dir !== 0) {
      paddle.pointerControl = false;
      paddle.x += dir * 420 * dt;
    } else if (paddle.pointerControl) {
      paddle.x += (paddle.targetX - paddle.x) * Math.min(1, dt * 18);
    }
    paddle.x = Math.max(PADDLE_W / 2 + 6, Math.min(logicalW - PADDLE_W / 2 - 6, paddle.x));
    paddle.vx = (paddle.x - prevX) / Math.max(0.001, dt);
    paddle.tilt += (Math.max(-0.14, Math.min(0.14, paddle.vx * 0.00028)) - paddle.tilt) * Math.min(1, dt * 16);
    paddle.squash = Math.max(0, paddle.squash - dt * 5.2);
    flashRed = Math.max(0, flashRed - dt * 3.2);

    const paddleY = getPaddleY();
    const alive = [];
    for (const tok of tokens) {
      tok.y += tok.vy * dt;
      const hitY = tok.y + tok.h / 2 >= paddleY - PADDLE_H / 2 && tok.y - tok.h / 2 <= paddleY + PADDLE_H / 2;
      const hitX = Math.abs(tok.x - paddle.x) <= (PADDLE_W + tok.w) * 0.48;
      if (hitY && hitX) {
        handleCatch(tok);
        if (!active) return;
        continue;
      }
      if (tok.y - tok.h / 2 > logicalH + 10) {
        if (tok.kind !== 'bug' && combo > 0) combo = 0;
        continue;
      }
      alive.push(tok);
    }
    tokens = alive;
    popups.forEach((p) => { p.y -= 36 * dt; p.alpha -= dt * 1.65; });
    popups = popups.filter((p) => p.alpha > 0.02);

    const t = now / 1000;
    syncCanvasDpr();
    drawBackground();
    tokens.forEach((tok) => drawToken(tok, t));
    drawPaddle(t);
    drawPopups();
    rafId = requestAnimationFrame(step);
  }

  function stop(resetBtn = true) {
    active = false;
    flashRed = 0;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(showcaseRafId);
    rafId = null;
    showcaseRafId = null;
    keys.left = keys.right = false;
    if (rushBadgeEl) rushBadgeEl.classList.remove('visible');
    if (resetBtn) {
      startBtn.disabled = false;
      startBtn.textContent = 'Почати';
    }
  }

  function start() {
    syncCanvasDpr();
    stop(false);
    active = true;
    timeLeft = ROUND_SECONDS;
    earned = combo = bugsCaught = flashRed = 0;
    tokens = [];
    popups = [];
    paddle.x = paddle.targetX = logicalW / 2;
    paddle.tilt = paddle.squash = 0;
    const now = performance.now();
    startedAt = lastFrameAt = now;
    endAt = now + MAX_TIME_MS;
    nextSpawnAt = now + 120;
    updateHud(1);
    startBtn.disabled = false;
    startBtn.textContent = 'Стоп';
    rafId = requestAnimationFrame(step);
  }

  function activate() {
    stop(true);
    timeLeft = ROUND_SECONDS;
    earned = combo = flashRed = 0;
    updateHud(1);
    drawShowcase();
  }

  function setPointerClientX(clientX) {
    const r = canvasEl.getBoundingClientRect();
    if (r.width <= 0) return;
    paddle.targetX = ((clientX - r.left) / r.width) * logicalW;
    paddle.pointerControl = true;
  }

  canvasEl.addEventListener('pointermove', (e) => setPointerClientX(e.clientX));
  canvasEl.addEventListener('pointerdown', (e) => setPointerClientX(e.clientX));

  return {
    init: drawShowcase,
    activate,
    stop: () => stop(true),
    start,
    finishManual: finishRound,
    isRunning: () => active,
    setKey: (dir, pressed) => {
      if (dir === 'left') keys.left = pressed;
      if (dir === 'right') keys.right = pressed;
    }
  };
}
