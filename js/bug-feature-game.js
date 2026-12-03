import { botSay } from './bot.js';
import { escapeHtml } from './utils.js';
import { highlightCode } from './highlighter.js';
import { playMiss, playSuccess } from './sound.js';
import { spawnSparks } from './fx.js';

const ROUND_SECONDS = 25;
const MAX_TIME_MS = ROUND_SECONDS * 1000;

const DECK = [
  { lang: 'html', code: '<input type="email" name="mail" required>', isFeature: true, explain: 'Коректне поле з перевіркою email та обов’язковим заповненням.' },
  { lang: 'html', code: '<input type="pasword" name="pass">', isFeature: false, explain: 'Описка в типі: має бути password (два "s"), інакше пароль буде видно!' },
  { lang: 'html', code: '<button type="submit">Надіслати</button>', isFeature: true, explain: 'Стандартна кнопка для відправлення форми.' },
  { lang: 'html', code: '<label for="age">Вік:<label>', isFeature: false, explain: 'Тег <label> не закрито: бракує слеша </label>.' },
  { lang: 'html', code: '<form action="/login" method="post">', isFeature: true, explain: 'Безпечна форма входу з методом POST.' },
  { lang: 'html', code: '<input type="text" placeholder="Ім’я" disabled="false">', isFeature: false, explain: 'Будь-який атрибут disabled робить поле неактивним, навіть disabled="false"!' },
  { lang: 'html', code: '<textarea rows="3" placeholder="Коментар"></textarea>', isFeature: true, explain: 'Багаторядкове текстове поле оформлено правильно.' },
  { lang: 'html', code: '<img src="logo.png" alt="Логотип">', isFeature: true, explain: 'Правильне зображення з описом alt для доступності.' },
  { lang: 'html', code: '<a href="https://school.ua" src="link">Сайт</a>', isFeature: false, explain: 'Для посилань працює href, зайвий атрибут src не потрібен.' },
  { lang: 'css', code: 'display: flex;\ngap: 12px;', isFeature: true, explain: 'Сучасне вирівнювання елементів із відступами.' },
  { lang: 'css', code: 'background-color: #ggg;', isFeature: false, explain: 'У HEX-кольорах допустимі лише цифри 0–9 та літери A–F, а не "g".' },
  { lang: 'css', code: 'border-radius: 6px;', isFeature: true, explain: 'Акуратне заокруглення кутів у пікселях.' },
  { lang: 'css', code: 'color: rgb(300, 0, 0);', isFeature: false, explain: 'Значення каналу в rgb() обмежене від 0 до 255, 300 — некоректно.' },
  { lang: 'css', code: 'padding: 8px 14px;', isFeature: true, explain: 'Внутрішній відступ: 8px зверху/знизу, 14px з боків.' },
  { lang: 'css', code: 'margin: 10px, 20px;', isFeature: false, explain: 'У CSS значення margin розділяються пробілом, а не комою!' },
  { lang: 'js', code: "const form = document.getElementById('regForm');", isFeature: true, explain: 'Класичний пошук форми за її id.' },
  { lang: 'js', code: "const el = document.getElementByID('regForm');", isFeature: false, explain: 'Помилка в регістрі: має бути getElementById (маленька "d").' },
  { lang: 'js', code: "form.addEventListener('submit', (e) => {\n  e.preventDefault();\n});", isFeature: true, explain: 'Перехоплення відправки форми без перезавантаження сторінки.' }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createBugFeatureGame({
  paneEl,
  timerEl,
  timerFillEl,
  earnedEl,
  comboEl,
  rushBadgeEl,
  startBtn,
  onShardDelta,
  onShake,
  deck: customDeck = DECK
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
  let deck = [];
  let deckIdx = 0;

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
        <img class="edu-idle-icon" src="./assets/icons/icon-bug-card.png" alt="">
        <div class="edu-idle-title">Баг чи Фіча?</div>
        <p class="edu-idle-desc">Свайпай картку або тисни <strong>Баг</strong> / <strong>Фіча</strong>. Освітня мінігра дає підвищену нагороду (+2 🧩, від серії ×3 — +3 🧩).</p>
      </div>
    `;
  }

  function currentCard() {
    if (!deck.length) deck = shuffle(customDeck);
    if (deckIdx >= deck.length) {
      const prev = deck[deck.length - 1];
      deck = shuffle(customDeck);
      if (deck[0] === prev && deck.length > 1) {
        [deck[0], deck[1]] = [deck[1], deck[0]];
      }
      deckIdx = 0;
    }
    return deck[deckIdx];
  }

  function renderCard() {
    const item = currentCard();
    const num = (deckIdx % deck.length) + 1;
    const langTag = `tag-${item.lang}`;
    paneEl.innerHTML = `
      <div class="bf-wrap">
        <div class="bf-meta">
          <span class="lang-tag ${langTag}">${escapeHtml(item.lang.toUpperCase())}</span>
          <span class="bf-counter">Картка ${num} / ${deck.length}</span>
        </div>
        <div class="bf-stage">
          <div class="bf-card" id="bfCard">
            <div class="bf-swipe-badge bf-badge-bug">БАГ</div>
            <div class="bf-swipe-badge bf-badge-feat">ФІЧА</div>
            <pre class="bf-code"><code>${highlightCode(item.code, item.lang)}</code></pre>
          </div>
        </div>
        <div class="bf-feedback" id="bfFeedback">Перетягни картку вліво (Баг) або вправо (Фіча), або натисни кнопку.</div>
        <div class="bf-actions">
          <button class="bf-btn bf-btn-bug" type="button" data-bf-choice="bug">🐛 Баг <kbd>A</kbd></button>
          <button class="bf-btn bf-btn-feat" type="button" data-bf-choice="feature">✅ Фіча <kbd>D</kbd></button>
        </div>
      </div>
    `;

    const cardEl = paneEl.querySelector('#bfCard');
    const bugBtn = paneEl.querySelector('[data-bf-choice="bug"]');
    const featBtn = paneEl.querySelector('[data-bf-choice="feature"]');

    bugBtn.addEventListener('click', () => choose(false));
    featBtn.addEventListener('click', () => choose(true));

    let dragging = false;
    let startX = 0;
    let dx = 0;

    cardEl.addEventListener('pointerdown', (e) => {
      if (!active || locked) return;
      dragging = true;
      startX = e.clientX;
      dx = 0;
      cardEl.classList.add('dragging');
      cardEl.setPointerCapture(e.pointerId);
    });

    cardEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      const rot = Math.max(-14, Math.min(14, dx * 0.06));
      cardEl.style.transform = `translateX(${dx}px) rotate(${rot}deg)`;
      cardEl.classList.toggle('hint-bug', dx < -24);
      cardEl.classList.toggle('hint-feat', dx > 24);
    });

    const release = () => {
      if (!dragging) return;
      dragging = false;
      cardEl.classList.remove('dragging', 'hint-bug', 'hint-feat');
      if (Math.abs(dx) >= 60) {
        choose(dx > 0);
      } else {
        cardEl.style.transform = '';
      }
    };

    cardEl.addEventListener('pointerup', release);
    cardEl.addEventListener('pointercancel', release);
  }

  function choose(isFeature) {
    if (!active || locked) return;
    locked = true;
    const item = currentCard();
    const cardEl = paneEl.querySelector('#bfCard');
    const feedbackEl = paneEl.querySelector('#bfFeedback');
    const ok = item.isFeature === isFeature;

    if (cardEl) {
      cardEl.classList.add(isFeature ? 'fly-right' : 'fly-left');
      cardEl.classList.add(ok ? 'is-ok' : 'is-bad');
    }

    if (ok) {
      combo += 1;
      solved += 1;
      const gain = combo >= 3 ? 3 : 2;
      const res = onShardDelta(gain, earned);
      earned = Math.max(0, earned + res.roundDelta);
      playSuccess();
      if (cardEl) {
        const r = cardEl.getBoundingClientRect();
        spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#10b981', 14);
      }
      if (feedbackEl) {
        feedbackEl.className = 'bf-feedback ok';
        feedbackEl.textContent = `Точно! +${gain} 🧩 — ${item.explain}`;
      }
      updateHud(Math.max(0, (endAt - performance.now()) / MAX_TIME_MS));
      nextTimer = setTimeout(() => {
        if (!active) return;
        deckIdx += 1;
        locked = false;
        renderCard();
      }, 420);
    } else {
      combo = 0;
      const res = onShardDelta(-1, earned);
      earned = Math.max(0, earned + res.roundDelta);
      playMiss();
      onShake();
      if (feedbackEl) {
        feedbackEl.className = 'bf-feedback bad';
        feedbackEl.textContent = `Помилка (-1 🧩): ${item.explain}`;
      }
      updateHud(Math.max(0, (endAt - performance.now()) / MAX_TIME_MS));
      nextTimer = setTimeout(() => {
        if (!active) return;
        deckIdx += 1;
        locked = false;
        renderCard();
      }, 1150);
    }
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
    botSay(`Баг чи Фіча: розібрано ${solved} карток, +${earned} 🪙!`, {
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
    deck = shuffle(customDeck);
    deckIdx = 0;
    startedAt = performance.now();
    endAt = startedAt + MAX_TIME_MS;
    startBtn.disabled = false;
    startBtn.textContent = 'Стоп';
    renderCard();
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
    choose
  };
}
