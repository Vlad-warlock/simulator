import { botSay } from './bot.js';
import { escapeHtml } from './utils.js';
import { playMiss, playSuccess, playTick } from './sound.js';
import { spawnSparks } from './fx.js';

const ROUND_SECONDS = 30;
const MAX_TIME_MS = ROUND_SECONDS * 1000;

const PUZZLES = [
  { lang: 'html', prompt: 'Обов’язкове поле для введення email', tokens: ['<input', 'type="email"', 'required', '>'] },
  { lang: 'html', prompt: 'Підпис для поля з id="name"', tokens: ['<label', 'for="name">', 'Ім’я', '</label>'] },
  { lang: 'html', prompt: 'Кнопка відправлення форми', tokens: ['<button', 'type="submit">', 'Увійти', '</button>'] },
  { lang: 'html', prompt: 'Початок і кінець форми реєстрації', tokens: ['<form', 'id="regForm"', 'method="post">', '</form>'] },
  { lang: 'html', prompt: 'Поле пароля з підказкою', tokens: ['<input', 'type="password"', 'placeholder="Пароль"', '>'] },
  { lang: 'css', prompt: 'Гнучкий контейнер з інтервалом 12px', tokens: ['display:', 'flex;', 'gap:', '12px;'] },
  { lang: 'css', prompt: 'Акуратна рамка і заокруглення картки', tokens: ['border:', '1px solid #25344d;', 'border-radius:', '6px;'] },
  { lang: 'css', prompt: 'Внутрішні відступи та колір тексту', tokens: ['padding:', '8px 12px;', 'color:', '#e6edf7;'] },
  { lang: 'css', prompt: 'Темний фон картки з тінню', tokens: ['background:', '#162033;', 'box-shadow:', '0 4px 12px;'] },
  { lang: 'js', prompt: 'Отримати форму за її id', tokens: ['const', 'form =', 'document', '.getElementById(', "'regForm');"] },
  { lang: 'js', prompt: 'Заборонити перезавантаження при submit', tokens: ['form.addEventListener(', "'submit',", '(e) => {', 'e.preventDefault();', '});'] },
  { lang: 'js', prompt: 'Зчитати та обрізати текст із поля', tokens: ['const', 'val =', 'input', '.value', '.trim();'] }
];

function shuffleDiffering(tokens) {
  const indexed = tokens.map((text, idx) => ({ text, idx }));
  if (indexed.length < 2) return indexed;
  for (let attempt = 0; attempt < 6; attempt++) {
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    if (indexed.some((item, pos) => item.idx !== pos)) break;
  }
  return indexed;
}

function shuffleOrder(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createSyntaxPuzzleGame({
  paneEl,
  timerEl,
  timerFillEl,
  earnedEl,
  comboEl,
  rushBadgeEl,
  startBtn,
  onShardDelta,
  onShake,
  puzzles = PUZZLES
}) {
  let tickTimer = null;
  let nextTimer = null;
  let startedAt = 0;
  let endAt = 0;
  let timeLeft = ROUND_SECONDS;
  let earned = 0;
  let combo = 0;
  let solved = 0;
  let active = false;
  let locked = false;
  let order = [];
  let orderIdx = 0;
  let bank = [];
  let placed = [];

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
      rushBadgeEl.textContent = 'x2 Бонус';
      rushBadgeEl.classList.toggle('visible', active);
    }
  }

  function renderIdle() {
    paneEl.innerHTML = `
      <div class="edu-idle">
        <img class="edu-idle-icon" src="./assets/icons/icon-puzzle.png" alt="">
        <div class="edu-idle-title">Синтаксичний пазл</div>
        <p class="edu-idle-desc">Клікай по фрагментах у правильному порядку, щоб зібрати рядок коду. +3 🧩 за завдання (від серії ×2 — одразу +4 🧩!).</p>
      </div>
    `;
  }

  function currentPuzzle() {
    if (!order.length) order = shuffleOrder(puzzles);
    if (orderIdx >= order.length) {
      order = shuffleOrder(puzzles);
      orderIdx = 0;
    }
    return order[orderIdx];
  }

  function loadPuzzle() {
    const p = currentPuzzle();
    bank = shuffleDiffering(p.tokens);
    placed = [];
    renderPuzzle();
  }

  function renderPuzzle(stateClass = '', feedbackMsg = 'Натискай на фрагменти нижче по черзі.') {
    const p = currentPuzzle();
    const langTag = `tag-${p.lang}`;
    const placedIds = new Set(placed.map((t) => t.idx));

    const answerHtml = placed.length
      ? placed.map((tok, pos) => {
          const isWrong = stateClass === 'bad' && tok.text !== p.tokens[pos];
          return `<button class="sp-chip sp-placed${isWrong ? ' wrong' : ''}" type="button" data-placed-pos="${pos}">${escapeHtml(tok.text)}</button>`;
        }).join('')
      : '<span class="sp-placeholder">Тут з’явиться зібраний рядок коду…</span>';

    const bankHtml = bank.map((tok) => {
      const used = placedIds.has(tok.idx);
      return `<button class="sp-chip" type="button" data-bank-idx="${tok.idx}"${used ? ' disabled' : ''}>${escapeHtml(tok.text)}</button>`;
    }).join('');

    paneEl.innerHTML = `
      <div class="sp-wrap">
        <div class="sp-prompt">
          <span class="lang-tag ${langTag}">${escapeHtml(p.lang.toUpperCase())}</span>
          <span class="sp-prompt-text">${escapeHtml(p.prompt)}</span>
          <span class="sp-counter">${(orderIdx % order.length) + 1}/${order.length}</span>
        </div>
        <div class="sp-answer ${stateClass}" id="spAnswer">${answerHtml}</div>
        <div class="sp-bank">${bankHtml}</div>
        <div class="sp-bottom">
          <div class="sp-feedback ${stateClass}">${escapeHtml(feedbackMsg)}</div>
          <button class="sp-clear-btn" type="button" data-sp-clear ${placed.length && !locked ? '' : 'disabled'}>Очистити</button>
        </div>
      </div>
    `;

    paneEl.querySelectorAll('[data-bank-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!active || locked) return;
        const idx = Number(btn.dataset.bankIdx);
        const item = bank.find((b) => b.idx === idx);
        if (!item || placed.some((x) => x.idx === idx)) return;
        placed.push(item);
        playTick();
        checkOrRender();
      });
    });

    paneEl.querySelectorAll('[data-placed-pos]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!active || locked) return;
        const pos = Number(btn.dataset.placedPos);
        placed.splice(pos, 1);
        renderPuzzle();
      });
    });

    const clearBtn = paneEl.querySelector('[data-sp-clear]');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (!active || locked) return;
        placed = [];
        renderPuzzle();
      });
    }
  }

  function checkOrRender() {
    const p = currentPuzzle();
    if (placed.length < p.tokens.length) {
      renderPuzzle();
      return;
    }

    const ok = placed.every((tok, idx) => tok.text === p.tokens[idx]);
    if (ok) {
      locked = true;
      combo += 1;
      solved += 1;
      const gain = combo >= 2 ? 4 : 3;
      const res = onShardDelta(gain, earned);
      earned = Math.max(0, earned + res.roundDelta);
      playSuccess();
      renderPuzzle('ok', `Ідеально! +${gain} 🧩`);
      const ansEl = paneEl.querySelector('#spAnswer');
      if (ansEl) {
        const r = ansEl.getBoundingClientRect();
        spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#10b981', 16);
      }
      updateHud(Math.max(0, (endAt - performance.now()) / MAX_TIME_MS));
      nextTimer = setTimeout(() => {
        if (!active) return;
        orderIdx += 1;
        locked = false;
        loadPuzzle();
      }, 480);
    } else {
      combo = 0;
      playMiss();
      onShake();
      renderPuzzle('bad', 'Перевір порядок фрагментів (клікни по токену, щоб прибрати).');
      updateHud(Math.max(0, (endAt - performance.now()) / MAX_TIME_MS));
    }
  }

  function undoLast() {
    if (!active || locked || !placed.length) return;
    placed.pop();
    renderPuzzle();
  }

  function stop(resetBtn = true) {
    active = false;
    locked = false;
    clearInterval(tickTimer);
    clearTimeout(nextTimer);
    tickTimer = null;
    nextTimer = null;
    if (rushBadgeEl) rushBadgeEl.classList.remove('visible');
    if (resetBtn) {
      startBtn.disabled = false;
      startBtn.textContent = 'Почати';
    }
  }

  function finishRound() {
    stop(false);
    startBtn.disabled = false;
    startBtn.textContent = 'Ще раунд';
    renderIdle();
    botSay(`Синтаксичний пазл: зібрано ${solved} рядків, +${earned} 🪙!`, {
      emotion: earned >= 4 ? 'cool' : 'happy'
    });
  }

  function start() {
    stop(false);
    active = true;
    locked = false;
    timeLeft = ROUND_SECONDS;
    earned = 0;
    combo = 0;
    solved = 0;
    order = shuffleOrder(puzzles);
    orderIdx = 0;
    startedAt = performance.now();
    endAt = startedAt + MAX_TIME_MS;
    startBtn.disabled = false;
    startBtn.textContent = 'Стоп';
    loadPuzzle();
    updateHud(1);

    tickTimer = setInterval(() => {
      const rem = Math.max(0, endAt - performance.now());
      timeLeft = Math.ceil(rem / 1000);
      updateHud(rem / MAX_TIME_MS);
      if (rem <= 0) finishRound();
    }, 100);
  }

  function activate() {
    stop(true);
    timeLeft = ROUND_SECONDS;
    earned = 0;
    combo = 0;
    solved = 0;
    renderIdle();
    updateHud(1);
  }

  return {
    activate,
    stop: () => stop(true),
    start,
    finishManual: finishRound,
    isRunning: () => active,
    undoLast
  };
}
