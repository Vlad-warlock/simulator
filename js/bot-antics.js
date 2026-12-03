import { escapeHtml } from './utils.js';
import { spawnSparks } from './fx.js';
import { unlockAchievement } from './achievements.js';

const STICKY_NOTES = [
  { badge: '📌 ЗАПИСКА БАЙТА', title: 'Працює? Не чіпай!', body: 'Головне правило програміста у 10 класі.' },
  { badge: '🔥 МЕМ ДНЯ', title: 'HTML це мова програмування?', body: 'Тсс... не кажи вчителю, що я це спитав 😏' },
  { badge: '☕ ПЕРЕВІРКА', title: '404: Сон не знайдено', body: 'Не забудь зберегти дані в localStorage!' },
  { badge: '🕶️ СЕКРЕТ', title: 'Як отримати 12 балів?', body: '1) Виправ баги  2) Прибери сміття  3) Профіт 📈' },
  { badge: '🐛 БАГ-РЕПОРТ', title: 'Це не баг, це фіча!', body: 'Але перевірка все одно зніме бали, хе-хе.' }
];

const CURSOR_SVG = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
  <path d="M4 2L4 20L9.2 15.2L13 22L15.6 20.6L11.8 13.8L18.5 13.8L4 2Z" fill="#ffffff" stroke="#090e1a" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

let currentTrailStyle = 'default';

export function setTrailStyle(styleId) {
  currentTrailStyle = styleId || 'default';
}

const TRAIL_CHARS = {
  default: ['0', '1'],
  matrix: ['0', '1', '#', '$', 'λ'],
  fire: ['🔥', '✦', '•'],
  rainbow: ['★', '◆', '✦'],
  stars: ['✦', '★', '✨']
};

export function spawnBitTrail(x, y) {
  const el = document.createElement('span');
  const chars = TRAIL_CHARS[currentTrailStyle] || TRAIL_CHARS.default;
  el.className = currentTrailStyle === 'default'
    ? 'bit-trail'
    : `bit-trail bit-trail--${currentTrailStyle}`;
  el.textContent = chars[Math.floor(Math.random() * chars.length)];
  if (currentTrailStyle === 'rainbow') {
    const hue = Math.floor(Math.random() * 360);
    el.style.color = `hsl(${hue}, 95%, 65%)`;
    el.style.textShadow = `0 0 10px hsl(${hue}, 95%, 60%)`;
  }
  el.style.left = `${x + (Math.random() - 0.5) * 18}px`;
  el.style.top = `${y + (Math.random() - 0.5) * 18}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function makeNoteDraggable(note) {
  let dragging = false;
  let ox = 0;
  let oy = 0;
  note.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.note-close')) return;
    dragging = true;
    const r = note.getBoundingClientRect();
    ox = e.clientX - r.left;
    oy = e.clientY - r.top;
    note.setPointerCapture?.(e.pointerId);
  });
  note.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const w = note.offsetWidth || 220;
    note.style.left = `${Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - ox))}px`;
    note.style.top = `${Math.max(56, Math.min(window.innerHeight - 110, e.clientY - oy))}px`;
  });
  note.addEventListener('pointerup', () => { dragging = false; });
}

export function createStickyNote({
  badge,
  title,
  body,
  x = null,
  y = null,
  tilt = null,
  beingDragged = false,
  hintStyle = false
}) {
  if (hintStyle) {
    const existing = [...document.querySelectorAll('.goose-note--hint')].find(
      (el) => el.querySelector('.note-body')?.textContent === body
    );
    if (existing) {
      existing.classList.remove('pulse-dup');
      void existing.offsetWidth;
      existing.classList.add('pulse-dup');
      return existing;
    }
  }

  const note = document.createElement('div');
  note.className = `goose-note${beingDragged ? ' being-dragged' : ''}${hintStyle ? ' goose-note--hint' : ''}`;
  const deg = tilt !== null ? tilt : Number(((Math.random() - 0.5) * 6).toFixed(1));
  note.style.setProperty('--tilt', `${deg}deg`);
  if (typeof x === 'number' && typeof y === 'number') {
    const w = hintStyle ? 248 : 210;
    note.style.left = `${Math.max(10, Math.min(window.innerWidth - w - 10, x))}px`;
    note.style.top = `${Math.max(56, Math.min(window.innerHeight - 140, y))}px`;
  }
  note.innerHTML = `
    <div class="note-tape"></div>
    <div class="note-head">
      <span>${escapeHtml(badge)}</span>
      <button class="note-close" type="button" aria-label="Закрити">✕</button>
    </div>
    ${title ? `<div class="note-title">${escapeHtml(title)}</div>` : ''}
    <div class="note-body">${escapeHtml(body)}</div>
  `;
  note.querySelector('.note-close').addEventListener('click', () => {
    const r = note.getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#22d3ee', 10);
    note.remove();
  });
  makeNoteDraggable(note);
  document.body.appendChild(note);
  return note;
}

export function createAnticsEngine(ctx) {
  let activeAntic = null;
  let fakeCursorEl = null;
  let heldNoteEl = null;
  let heldCoinEl = null;
  let stolenCoin = false;
  let anticTimers = [];

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    anticTimers.push(id);
    return id;
  }

  function clearTimers() {
    anticTimers.forEach((id) => clearTimeout(id));
    anticTimers = [];
  }

  function releaseCursor() {
    document.body.classList.remove('goose-no-cursor');
    if (fakeCursorEl) {
      fakeCursorEl.remove();
      fakeCursorEl = null;
    }
  }

  function returnStolenCoin(caughtByUser = false) {
    if (!stolenCoin) return;
    stolenCoin = false;
    if (heldCoinEl) {
      heldCoinEl.remove();
      heldCoinEl = null;
    }
    ctx.adjustCoins?.(1);
    if (caughtByUser) unlockAchievement('goose_catcher');
    const p = ctx.getPos();
    spawnSparks(p.x, p.y, '#f59e0b', 16);
    ctx.say(
      caughtByUser
        ? 'Ой, спіймав!! Тримай свою монетку назад, більше не буду... мабуть 😏'
        : 'Жартую! Повернув монетку назад у гаманець 🪙',
      { emotion: caughtByUser ? 'shock' : 'happy', sticker: { icon: '🪙', title: '+1 ПОВЕРНУТО', accent: 'amber' } }
    );
  }

  function cancelAll() {
    clearTimers();
    releaseCursor();
    if (heldNoteEl) {
      heldNoteEl.classList.remove('being-dragged');
      heldNoteEl = null;
    }
    if (stolenCoin) returnStolenCoin(false);
    activeAntic = null;
  }

  // Antic 1: Pull a meme sticky-note from off-screen edge
  function pullMemeNote() {
    const existing = document.querySelectorAll('.goose-note:not(.goose-note--hint)');
    if (existing.length >= 2) {
      turboDash();
      return;
    }

    activeAntic = 'note';
    const fromRight = Math.random() > 0.5;
    const edgeX = fromRight ? window.innerWidth - 18 : 18;
    const edgeY = 120 + Math.random() * Math.max(120, window.innerHeight - 280);
    const dropX = fromRight ? window.innerWidth - 260 - Math.random() * 140 : 60 + Math.random() * 140;
    const dropY = 110 + Math.random() * Math.max(100, window.innerHeight - 280);

    ctx.setEmotion('sus', 3000);
    ctx.flyCurveTo(edgeX, edgeY, { duration: 750, trail: false });

    later(() => {
      if (activeAntic !== 'note') return;
      const data = STICKY_NOTES[Math.floor(Math.random() * STICKY_NOTES.length)];
      const note = createStickyNote({
        badge: data.badge,
        title: data.title,
        body: data.body,
        beingDragged: true
      });
      heldNoteEl = note;

      ctx.setEmotion('cool', 2600);
      ctx.flyCurveTo(dropX + 100, dropY + 20, { duration: 1050, trail: true });

      later(() => {
        if (heldNoteEl) {
          heldNoteEl.classList.remove('being-dragged');
          heldNoteEl = null;
        }
        ctx.say('Приніс тобі важливу записку! Можеш відсунути або закрити ✕', { emotion: 'happy' });
        ctx.flyCurveTo(dropX + (fromRight ? -110 : 120), dropY - 50, { duration: 700, trail: false });
        activeAntic = null;
      }, 1100);
    }, 800);
  }

  // Antic 2: Desktop Goose cursor steal!
  function stealCursor() {
    const m = ctx.getMouse();
    if (!m.seen) {
      turboDash();
      return;
    }

    activeAntic = 'cursor';
    ctx.setEmotion('sus', 2500);
    ctx.say('О, яка смачна стрілочка курсора... 😈', { emotion: 'sus', duration: 2200 });
    ctx.flyCurveTo(m.x, m.y, { duration: 950, trail: false });

    later(() => {
      if (activeAntic !== 'cursor') return;
      const grab = ctx.getMouse();
      document.body.classList.add('goose-no-cursor');
      fakeCursorEl = document.createElement('div');
      fakeCursorEl.className = 'goose-cursor';
      fakeCursorEl.innerHTML = CURSOR_SVG;
      fakeCursorEl.style.left = `${grab.x}px`;
      fakeCursorEl.style.top = `${grab.y}px`;
      document.body.appendChild(fakeCursorEl);

      const fleeX = grab.x > window.innerWidth / 2 ? 90 + Math.random() * 140 : window.innerWidth - 110 - Math.random() * 140;
      const fleeY = 100 + Math.random() * Math.max(120, window.innerHeight - 240);
      ctx.say('ХА-ХА! Вкрав твій курсор! Спробуй дожени!', {
        emotion: 'cool',
        sticker: { icon: '🪿', title: 'УКРАВ КУРСОР!', accent: 'amber' },
        duration: 2800
      });
      ctx.flyCurveTo(fleeX, fleeY, { duration: 1250, trail: true });

      const stopOnClick = () => {
        releaseCursor();
        activeAntic = null;
        window.removeEventListener('pointerdown', stopOnClick, true);
      };
      window.addEventListener('pointerdown', stopOnClick, true);

      later(() => {
        window.removeEventListener('pointerdown', stopOnClick, true);
        if (activeAntic === 'cursor') {
          releaseCursor();
          activeAntic = null;
        }
      }, 2300);
    }, 1000);
  }

  // Antic 3: Steal 1 coin from HUD and flee (returns on click or after 5.5s)
  function stealCoin() {
    if (!ctx.getCoins || ctx.getCoins() <= 0) {
      pullMemeNote();
      return;
    }
    const coinEl = document.getElementById('coinCount');
    if (!coinEl) {
      turboDash();
      return;
    }

    activeAntic = 'coin';
    const r = coinEl.getBoundingClientRect();
    ctx.setEmotion('sus', 2500);
    ctx.flyCurveTo(r.left, r.top + 36, { duration: 850, trail: false });

    later(() => {
      if (activeAntic !== 'coin' || ctx.getCoins() <= 0) {
        activeAntic = null;
        return;
      }
      ctx.adjustCoins(-1);
      stolenCoin = true;
      heldCoinEl = document.createElement('img');
      heldCoinEl.className = 'goose-coin';
      heldCoinEl.src = './assets/coin.png';
      heldCoinEl.alt = '';
      document.body.appendChild(heldCoinEl);

      ctx.say('Хе-хе, позичив 1 монетку! Клікни на мене, щоб забрати назад!', {
        emotion: 'cool',
        sticker: { icon: '🪙', title: 'ПОГРАБУВАННЯ!', accent: 'amber' },
        duration: 4200
      });

      const fleeX = 90 + Math.random() * Math.max(120, window.innerWidth - 180);
      const fleeY = 140 + Math.random() * Math.max(120, window.innerHeight - 260);
      ctx.flyCurveTo(fleeX, fleeY, { duration: 950, trail: true });

      later(() => {
        if (stolenCoin) {
          ctx.flyCurveTo(r.left, r.top + 36, { duration: 850, trail: true });
          later(() => {
            returnStolenCoin(false);
            activeAntic = null;
          }, 880);
        }
      }, 4800);
    }, 900);
  }

  // Antic 4: Smooth curved turbo dash with neon 0/1 trail
  function turboDash() {
    activeAntic = 'dash';
    const tx = 80 + Math.random() * Math.max(120, window.innerWidth - 160);
    const ty = 90 + Math.random() * Math.max(120, window.innerHeight - 190);
    ctx.setEmotion('happy', 1800);
    ctx.flyCurveTo(tx, ty, { duration: 950, trail: true });
    later(() => {
      if (activeAntic === 'dash') activeAntic = null;
    }, 1000);
  }

  function runRandomAntic() {
    if (activeAntic) return;
    const roll = Math.random();
    if (roll < 0.25) stealCursor();
    else if (roll < 0.5) pullMemeNote();
    else if (roll < 0.72) stealCoin();
    else turboDash();
  }

  function syncAttachments(x, y) {
    if (fakeCursorEl) {
      fakeCursorEl.style.left = `${x - 24}px`;
      fakeCursorEl.style.top = `${y + 6}px`;
    }
    if (heldNoteEl) {
      heldNoteEl.style.left = `${Math.max(8, Math.min(window.innerWidth - 210, x - 96))}px`;
      heldNoteEl.style.top = `${Math.max(56, Math.min(window.innerHeight - 120, y - 10))}px`;
    }
    if (heldCoinEl) {
      heldCoinEl.style.left = `${x + 22}px`;
      heldCoinEl.style.top = `${y - 18}px`;
    }
  }

  return {
    runRandomAntic,
    syncAttachments,
    cancelAll,
    hasStolenCoin: () => stolenCoin,
    returnStolenCoin,
    isBusy: () => Boolean(activeAntic)
  };
}
