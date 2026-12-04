import { escapeHtml } from './utils.js';
import { flyCurveTo, setBotEmotion, setBotTourMode, botSay } from './bot.js';
import { playCoin, playSuccess } from './sound.js';
import { spawnSparks } from './fx.js';

const STORAGE_KEY = 'kod_avtomat_tutorial_v1';

const STEPS = [
  {
    target: '.preview-panel',
    mobileView: 'preview',
    emotion: 'happy',
    badge: 'Крок 1 · Мета',
    title: 'Звірся зі «Зразком замовника»',
    body: 'Праворуч показується твоя форма в реальному часі. Перемкни на «Зразок замовника», щоб побачити, які поля, стилі та перевірки треба зібрати.'
  },
  {
    target: '.slot-panel',
    mobileView: 'slot',
    emotion: 'cool',
    badge: 'Крок 2 · Автомат',
    title: 'Крути важіль і пали сміття',
    body: 'Потягни червоний важіль (3 🪙), і випадуть 3 картки коду. Корисне перетягуй у редактор, а фейки одразу пали кнопкою ✕ (за сміття в коді знімають −2 бали).'
  },
  {
    target: '.editor-panel',
    mobileView: 'code',
    emotion: 'sus',
    badge: 'Крок 3 · Редактор',
    title: 'HTML, CSS та JS в одному місці',
    body: 'Картки самі перемикають потрібну вкладку, але код можна вільно правити руками. Усе одразу зберігається в браузері.'
  },
  {
    target: '#farmBtn',
    mobileView: null,
    emotion: 'happy',
    badge: 'Крок 4 · Монети',
    title: 'Фарм монет і Вікторина',
    body: 'Закінчилися монети? Залітай у «🕹️ Фарм монет» (Бий крота або Код-Дощ) чи відповідай у «🧠 Питання» праворуч унизу. 4 частинки дають +1 🪙!'
  },
  {
    target: '#checkBtn',
    mobileView: null,
    emotion: 'cool',
    badge: 'Крок 5 · Оцінка й Стікери',
    title: 'Перевірка та підказки-стікери',
    body: 'Натискай «Перевірити», щоб бачити бал до 12 / 12. Якщо застряг, бери «💡 Підказка (2 🪙)» і закріплюй її на екран кнопкою «📌 Забрати на екран».'
  },
  {
    target: '#submitBtn',
    mobileView: null,
    emotion: 'happy',
    badge: 'Крок 6 · Фініш і Фішки',
    title: 'Магазин, меми та здача роботи',
    body: 'У «🛍️ Магазині» є скіни й теми, подвійний клік по мені покаже мем, а коли набереш 12 / 12, тисни «Здати роботу» та завантажуй HTML!'
  }
];

function loadState(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      seen: Boolean(parsed?.seen),
      rewarded: Boolean(parsed?.rewarded)
    };
  } catch {
    return { seen: false, rewarded: false };
  }
}

function saveState(st, storageKey) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(st));
  } catch {
    // Ignore storage quota errors
  }
}

export function createTutorial({
  onReward,
  onMobileSwitch,
  onOpen,
  onClose,
  steps = STEPS,
  storageKey = STORAGE_KEY,
  doneMessage = 'Гайд пройдено! Тримай +2 🪙 на старт, погнали збирати форму 🚀'
}) {
  const state = loadState(storageKey);
  let isOpen = false;
  let stepIndex = 0;
  let rootEl = null;
  let spotEl = null;
  let cardEl = null;

  function ensureDom() {
    if (rootEl) return;
    rootEl = document.createElement('div');
    rootEl.className = 'tour-layer';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', 'Інтерактивний гайд від Байта');

    rootEl.innerHTML = `
      <div class="tour-click-shield"></div>
      <div class="tour-spotlight"></div>
      <div class="tour-card"></div>
    `;

    spotEl = rootEl.querySelector('.tour-spotlight');
    cardEl = rootEl.querySelector('.tour-card');

    rootEl.querySelector('.tour-click-shield').addEventListener('click', () => close(false));
    document.body.appendChild(rootEl);

    window.addEventListener('resize', () => {
      if (isOpen) positionStep();
    });

    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
      }
    });
  }

  function positionStep() {
    if (!isOpen || !rootEl) return;
    const step = steps[stepIndex];
    if (step.mobileView) onMobileSwitch?.(step.mobileView);

    const targetEl = document.querySelector(step.target);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    let rect = targetEl ? targetEl.getBoundingClientRect() : null;
    if (!rect || rect.width === 0 || rect.height === 0) {
      rect = { left: vw / 2 - 140, top: vh / 2 - 80, right: vw / 2 + 140, bottom: vh / 2 + 80, width: 280, height: 160 };
    }

    const sl = Math.max(4, rect.left - pad);
    const st = Math.max(4, rect.top - pad);
    const sw = Math.min(vw - sl - 4, rect.width + pad * 2);
    const sh = Math.min(vh - st - 4, rect.height + pad * 2);

    spotEl.style.left = `${sl}px`;
    spotEl.style.top = `${st}px`;
    spotEl.style.width = `${sw}px`;
    spotEl.style.height = `${sh}px`;

    // Position tour card neatly beside or below/above spotlight
    const cardW = Math.min(340, vw - 24);
    cardEl.style.width = `${cardW}px`;
    const cardH = cardEl.offsetHeight || 205;
    const gap = 14;

    let cx;
    let cy;
    if (rect.right + gap + cardW <= vw - 12) {
      cx = rect.right + gap;
      cy = Math.max(58, Math.min(vh - cardH - 14, rect.top + 12));
    } else if (rect.left - gap - cardW >= 12) {
      cx = rect.left - gap - cardW;
      cy = Math.max(58, Math.min(vh - cardH - 14, rect.top + 12));
    } else if (rect.bottom + gap + cardH <= vh - 12) {
      cx = Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
      cy = rect.bottom + gap;
    } else {
      cx = Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
      cy = Math.max(58, rect.top - gap - cardH);
    }

    cardEl.style.left = `${cx}px`;
    cardEl.style.top = `${cy}px`;

    // Fly Byte right next to the tour card header
    const botX = cx + cardW - 24 > vw - 46 ? cx + 22 : cx + cardW - 22;
    const botY = Math.max(70, cy - 16);
    setBotEmotion(step.emotion, 0);
    flyCurveTo(botX, botY, { duration: 680, trail: true });
  }

  function renderStep() {
    const step = steps[stepIndex];
    const isFirst = stepIndex === 0;
    const isLast = stepIndex === steps.length - 1;
    const nextLabel = isLast
      ? (state.rewarded ? 'Готово!' : 'Завершити (+2 🪙)')
      : 'Далі';

    const dots = steps.map((_, i) => (
      `<span class="tour-dot${i === stepIndex ? ' active' : i < stepIndex ? ' done' : ''}"></span>`
    )).join('');

    const actionHtml = step.actionLabel
      ? `<div class="tour-action-row"><button class="tour-action-btn" type="button">${escapeHtml(step.actionLabel)}</button></div>`
      : '';

    cardEl.innerHTML = `
      <div class="tour-card-top">
        <span class="tour-badge">${escapeHtml(step.badge)}</span>
        <button class="btn-ghost tour-skip-x" type="button" aria-label="Пропустити гайд">✕</button>
      </div>
      <h3 class="tour-title">${escapeHtml(step.title)}</h3>
      <p class="tour-body">${escapeHtml(step.body)}</p>
      ${actionHtml}
      <div class="tour-foot">
        <div class="tour-dots" aria-label="Крок ${stepIndex + 1} з ${steps.length}">${dots}</div>
        <div class="tour-btns">
          ${isFirst ? '<button class="btn-ghost tour-skip-btn" type="button">Пропустити</button>' : '<button class="btn-ghost tour-prev-btn" type="button">Назад</button>'}
          <button class="btn-primary tour-next-btn" type="button">${escapeHtml(nextLabel)}</button>
        </div>
      </div>
    `;

    cardEl.querySelector('.tour-action-btn')?.addEventListener('click', () => {
      step.onAction?.();
      const btn = cardEl.querySelector('.tour-action-btn');
      if (btn) {
        btn.classList.add('done');
        btn.textContent = step.actionDoneLabel || '✓ Виконано! Тисни «Далі»';
      }
    });
    cardEl.querySelector('.tour-skip-x')?.addEventListener('click', () => close(false));
    cardEl.querySelector('.tour-skip-btn')?.addEventListener('click', () => close(false));
    cardEl.querySelector('.tour-prev-btn')?.addEventListener('click', prev);
    cardEl.querySelector('.tour-next-btn')?.addEventListener('click', next);

    positionStep();
  }

  function open(startAt = 0) {
    ensureDom();
    onOpen?.();
    stepIndex = Math.max(0, Math.min(steps.length - 1, startAt));
    isOpen = true;
    setBotTourMode(true);
    rootEl.classList.add('open');
    renderStep();
  }

  function close(completed = false) {
    if (!isOpen) return;
    isOpen = false;
    rootEl?.classList.remove('open');
    setBotTourMode(false);
    onClose?.(completed);
    state.seen = true;

    if (completed && !state.rewarded) {
      state.rewarded = true;
      saveState(state, storageKey);
      onReward?.(2);
      playCoin();
      playSuccess();
      const r = cardEl?.getBoundingClientRect();
      if (r) spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#fbbf24', 18);
      botSay(doneMessage, {
        emotion: 'cool',
        sticker: { icon: '🎓', title: 'ГАЙД ПРОЙДЕНО +2 🪙', accent: 'green' },
        duration: 6000
      });
    } else {
      saveState(state, storageKey);
      if (completed) {
        botSay('Повторили основи! Якщо що, гайд завжди є вгорі праворуч 😉', { emotion: 'happy' });
      }
    }
  }

  function next() {
    if (stepIndex >= steps.length - 1) {
      close(true);
      return;
    }
    stepIndex += 1;
    renderStep();
  }

  function prev() {
    if (stepIndex <= 0) return;
    stepIndex -= 1;
    renderStep();
  }

  return {
    open,
    close,
    shouldAutoStart: () => !state.seen
  };
}
