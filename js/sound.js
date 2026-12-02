let audioCtx = null;
let muted = false;
let currentPack = 'default';

const PACK_OSC = {
  default: null,
  chiptune: 'square',
  mech: 'triangle',
  scifi: 'sawtooth'
};

function ensureContext() {
  if (muted) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0, endFreq = null) {
  const ctx = ensureContext();
  if (!ctx) return;

  const packType = PACK_OSC[currentPack] || type;
  const finalDur = currentPack === 'mech' ? Math.min(duration, 0.075) : duration;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = packType;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + finalDur);
  } else if (currentPack === 'scifi') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(50, freq * 1.18), now + finalDur);
  } else if (currentPack === 'mech') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.55), now + finalDur);
  }

  const scaledGain = packType === 'square' || packType === 'sawtooth' ? gainVal * 0.68 : gainVal;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(scaledGain, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + finalDur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + finalDur + 0.02);
}

export function setSoundPack(packId) {
  currentPack = Object.prototype.hasOwnProperty.call(PACK_OSC, packId) ? packId : 'default';
}

export function isMuted() {
  return muted;
}

export function setMuted(val) {
  muted = Boolean(val);
}

export function toggleMute() {
  muted = !muted;
  if (!muted) playTone(520, 0.07, 'triangle', 0.06);
  return muted;
}

export function playLever() {
  playTone(190, 0.08, 'sawtooth', 0.07, 0);
  playTone(130, 0.12, 'triangle', 0.08, 0.06);
}

export function playTick() {
  playTone(currentPack === 'mech' ? 920 : 680, 0.035, 'square', 0.035);
}

export function playCoin() {
  if (currentPack === 'chiptune') {
    playTone(987, 0.06, 'square', 0.07, 0);
    playTone(1318, 0.14, 'square', 0.07, 0.055);
  } else if (currentPack === 'scifi') {
    playTone(740, 0.09, 'sine', 0.08, 0, 1480);
    playTone(1180, 0.14, 'sine', 0.07, 0.07, 1760);
  } else if (currentPack === 'mech') {
    playTone(1150, 0.04, 'triangle', 0.09, 0);
    playTone(1580, 0.05, 'triangle', 0.08, 0.045);
  } else {
    playTone(987, 0.08, 'sine', 0.08, 0);
    playTone(1318, 0.16, 'sine', 0.09, 0.07);
  }
}

export function playBonk() {
  playTone(260, 0.07, 'triangle', 0.1, 0);
  playTone(150, 0.09, 'sine', 0.08, 0.04);
}

export function playBomb() {
  playTone(110, 0.22, 'sawtooth', 0.11, 0, 48);
  playTone(65, 0.28, 'square', 0.08, 0.08);
}

export function playTrash() {
  playTone(340, 0.06, 'triangle', 0.06, 0);
  playTone(210, 0.09, 'triangle', 0.05, 0.05);
}

export function playMiss() {
  playTone(145, 0.055, 'triangle', 0.05);
}

export function playArmorHit() {
  playTone(540, 0.045, 'square', 0.06, 0);
  playTone(760, 0.06, 'triangle', 0.05, 0.03);
}

export function playSuccess() {
  playTone(523, 0.1, 'triangle', 0.08, 0);
  playTone(659, 0.1, 'triangle', 0.08, 0.09);
  playTone(784, 0.14, 'triangle', 0.09, 0.18);
  playTone(1046, 0.24, 'sine', 0.1, 0.28);
}

export function playShopBuy() {
  playTone(587, 0.08, 'triangle', 0.08, 0);
  playTone(880, 0.1, 'sine', 0.09, 0.07);
  playTone(1174, 0.18, 'sine', 0.09, 0.15);
}

export function playSoundPackPreview(packId) {
  const prev = currentPack;
  setSoundPack(packId);
  playCoin();
  setTimeout(() => {
    playShopBuy();
    currentPack = prev;
  }, 150);
}
