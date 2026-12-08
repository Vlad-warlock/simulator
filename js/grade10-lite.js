import {
  SHIFTS,
  SIZES,
  TOPPINGS,
  PIZZA_ORDERS,
  VALIDATION_TICKETS,
  API_STEPS,
  QA_TERMINAL_BUGS,
  FINAL_VIP_ORDER
} from './grade10-lite-data.js?v=4';
import { escapeHtml } from './utils.js';
import { playCoin, playSuccess, playTick, playMiss, toggleMute, isMuted } from './sound.js';

const SAVE_KEY = 'pizzeria_g10_state_v1';
const CASH_LOG_KEY = 'pizzeria_g10_cash_log_v1';

// Sequence of 11 playable tasks across 4 lessons
const TASKS = [
  { kind: 'pizza', shift: 0, orderIdx: 0 },
  { kind: 'pizza', shift: 0, orderIdx: 1 },
  { kind: 'ticket', shift: 1, ticketIdx: 0 },
  { kind: 'ticket', shift: 1, ticketIdx: 1 },
  { kind: 'ticket', shift: 1, ticketIdx: 2 },
  { kind: 'ticket', shift: 1, ticketIdx: 3 },
  { kind: 'api', shift: 2, apiIdx: 0 },
  { kind: 'api', shift: 2, apiIdx: 1 },
  { kind: 'api', shift: 2, apiIdx: 2 },
  { kind: 'qa', shift: 3 },
  { kind: 'vip', shift: 3 }
];

const dom = {
  shiftBar: document.getElementById('shiftBar'),
  doneCount: document.getElementById('doneCount'),
  totalCount: document.getElementById('totalCount'),
  cheatBtn: document.getElementById('cheatBtn'),
  cheatOverlay: document.getElementById('cheatOverlay'),
  closeCheatBtn: document.getElementById('closeCheatBtn'),
  soundBtn: document.getElementById('soundBtn'),
  resetBtn: document.getElementById('resetBtn'),
  theoryTitle: document.getElementById('theoryTitle'),
  shiftTag: document.getElementById('shiftTag'),
  theoryText: document.getElementById('theoryText'),
  theoryCode: document.getElementById('theoryCode'),
  feedbackBar: document.getElementById('feedbackBar'),
  controlsBody: document.getElementById('controlsBody'),
  nextWrap: document.getElementById('nextWrap'),
  nextBtn: document.getElementById('nextBtn'),
  nextBtnText: document.getElementById('nextBtnText'),
  stageTitle: document.getElementById('stageTitle'),
  stagePills: document.getElementById('stagePills'),
  stageCanvas: document.getElementById('stageCanvas'),
  finishOverlay: document.getElementById('finishOverlay'),
  finishStats: document.getElementById('finishStats'),
  downloadCardBtn: document.getElementById('downloadCardBtn'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  confettiCanvas: document.getElementById('confettiCanvas')
};

function defaultState() {
  return {
    taskIdx: 0,
    solved: false,
    size: 'medium',
    toppings: [],
    vipChecked: false,
    baked: false,
    cashLog: [],
    apiRoute: false,
    apiRain: false,
    apiDelivered: false,
    lastJson: '',
    qaFixed: { email: false, password: false, submit: false },
    pizzasBaked: 0,
    bugsFound: 0,
    completed: false
  };
}

let state = loadState();
let confettiRaf = null;

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      toppings: Array.isArray(parsed.toppings) ? parsed.toppings : [],
      cashLog: Array.isArray(parsed.cashLog) ? parsed.cashLog : [],
      qaFixed: { ...base.qaFixed, ...(parsed.qaFixed || {}) }
    };
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    localStorage.setItem(CASH_LOG_KEY, JSON.stringify(state.cashLog));
  } catch {
    // Ignore private mode storage limits
  }
}

function setFeedback(text, mode = '') {
  dom.feedbackBar.textContent = text;
  dom.feedbackBar.className = 'feedback-bar' + (mode ? ` ${mode}` : '');
}

function renderHud() {
  const curShift = TASKS[state.taskIdx].shift;
  dom.shiftBar.innerHTML = SHIFTS.map((sh) => {
    const cls = state.completed || sh.id < curShift
      ? 'shift-pill done'
      : sh.id === curShift
        ? 'shift-pill active'
        : 'shift-pill';
    return `<div class="${cls}">${escapeHtml(sh.label)}: ${escapeHtml(sh.name)}</div>`;
  }).join('');
  dom.doneCount.textContent = String(state.completed ? TASKS.length : state.taskIdx + (state.solved ? 1 : 0));
  dom.totalCount.textContent = String(TASKS.length);
}

function renderPizzaSvg(sizeId, toppings, baked) {
  const sizeObj = SIZES.find((s) => s.id === sizeId) || SIZES[1];
  const r = sizeObj.radius;
  const has = (id) => toppings.includes(id);

  const sauceSvg = has('sauce')
    ? `<circle cx="150" cy="150" r="${r - 12}" fill="#dc2626" opacity="0.92" />`
    : '';

  const cheeseSvg = has('cheese')
    ? `<circle cx="150" cy="150" r="${r - 16}" fill="#fde047" opacity="0.88" stroke="#facc15" stroke-width="4" stroke-dasharray="12 6" />`
    : '';

  const pepCoords = [[-36, -24], [32, -30], [0, 4], [-32, 34], [36, 26], [0, -44]];
  const pepSvg = has('pepperoni')
    ? pepCoords.map(([dx, dy]) => {
      const k = r / 108;
      return `<circle cx="${150 + dx * k}" cy="${150 + dy * k}" r="${12 * k}" fill="#991b1b" stroke="#ef4444" stroke-width="2" />`;
    }).join('')
    : '';

  const mushCoords = [[-44, 6], [42, -4], [-10, -34], [14, 42], [-18, 16]];
  const mushSvg = has('mushrooms')
    ? mushCoords.map(([dx, dy]) => {
      const k = r / 108;
      const x = 150 + dx * k;
      const y = 150 + dy * k;
      return `<g transform="translate(${x},${y})">
        <path d="M-9,2 A9,8 0 0,1 9,2 Z" fill="#d6d3d1" />
        <rect x="-3" y="2" width="6" height="7" rx="2" fill="#a8a29e" />
      </g>`;
    }).join('')
    : '';

  const oliveCoords = [[22, -12], [-22, -10], [8, 22], [-26, -34], [28, 36]];
  const oliveSvg = has('olives')
    ? oliveCoords.map(([dx, dy]) => {
      const k = r / 108;
      return `<circle cx="${150 + dx * k}" cy="${150 + dy * k}" r="${6.5 * k}" fill="none" stroke="#1e293b" stroke-width="4" />`;
    }).join('')
    : '';

  const crustColor = baked ? '#b45309' : '#d97706';
  const doughColor = baked ? '#f59e0b' : '#fcd34d';

  return `
    <svg class="pizza-svg" viewBox="0 0 300 300" aria-label="Піца на дошці">
      <circle cx="150" cy="150" r="134" fill="#451a03" stroke="#78350f" stroke-width="8" />
      <circle cx="150" cy="150" r="${r}" fill="${crustColor}" />
      <circle cx="150" cy="150" r="${r - 10}" fill="${doughColor}" />
      ${sauceSvg}
      ${cheeseSvg}
      ${pepSvg}
      ${mushSvg}
      ${oliveSvg}
    </svg>
  `;
}

function renderMapSvg() {
  const courierX = state.apiDelivered ? 395 : (state.apiRoute ? 140 : 62);
  const rainSvg = state.apiRain
    ? `<g stroke="#38bdf8" stroke-width="2" opacity="0.85">
        <line x1="150" y1="36" x2="144" y2="52" />
        <line x1="185" y1="30" x2="179" y2="46" />
        <line x1="220" y1="38" x2="214" y2="54" />
        <line x1="260" y1="32" x2="254" y2="48" />
      </g>`
    : '';

  const routeSvg = state.apiRoute
    ? `<path d="M 70 155 Q 170 95, 240 140 T 405 115" fill="none" stroke="#22d3ee" stroke-width="6" stroke-dasharray="10 8" />`
    : `<path d="M 70 155 Q 170 95, 240 140 T 405 115" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="6 8" />`;

  return `
    <svg class="map-svg" viewBox="0 0 460 220" aria-label="Карта доставки піци">
      <rect x="0" y="0" width="460" height="220" rx="8" fill="#0b1324" />
      <rect x="25" y="135" width="76" height="50" rx="6" fill="#7c2d12" stroke="#f59e0b" stroke-width="2" />
      <text x="63" y="165" text-anchor="middle" fill="#fef3c7" font-size="13" font-weight="700">Піцерія</text>

      <rect x="366" y="88" width="72" height="50" rx="6" fill="#1e3a5f" stroke="#22d3ee" stroke-width="2" />
      <text x="402" y="118" text-anchor="middle" fill="#e0f2fe" font-size="13" font-weight="700">Клієнт</text>

      ${routeSvg}
      ${rainSvg}

      <g transform="translate(${courierX}, 126)" style="transition: transform 0.7s ease;">
        <circle cx="0" cy="0" r="18" fill="${state.apiDelivered ? '#10b981' : '#f59e0b'}" />
        <text x="0" y="5" text-anchor="middle" fill="#090e1a" font-size="12" font-weight="800">${state.apiDelivered ? 'OK' : 'GO'}</text>
      </g>
    </svg>
  `;
}

function renderTask() {
  const task = TASKS[state.taskIdx];
  renderHud();

  dom.nextWrap.hidden = !state.solved;
  dom.nextBtnText.textContent = state.taskIdx === TASKS.length - 1 ? 'Завершити зміну' : 'Далі';

  if (task.kind === 'pizza' || task.kind === 'vip') {
    renderPizzaTask(task);
  } else if (task.kind === 'ticket') {
    renderTicketTask(task);
  } else if (task.kind === 'api') {
    renderApiTask(task);
  } else if (task.kind === 'qa') {
    renderQaTask();
  }
}

function renderPizzaTask(task) {
  const isVip = task.kind === 'vip';
  const order = isVip ? FINAL_VIP_ORDER : PIZZA_ORDERS[task.orderIdx];

  dom.shiftTag.textContent = isVip ? 'Урок 25 · Фінал' : 'Урок 22 · Форми';
  dom.theoryTitle.textContent = isVip ? 'Урок 25. Фінальне замовлення' : order.theoryTitle;
  dom.theoryText.textContent = isVip
    ? 'Збери піцу за замовленням, постав галочку підтвердження (валідація required) і відправ у піч.'
    : order.theoryText;
  dom.theoryCode.textContent = isVip
    ? '<form> + radio + checkbox + required + localStorage'
    : order.codeHint;

  dom.stageTitle.textContent = 'Кухня піцерії';
  dom.stagePills.innerHTML = `<span class="stage-pill">Розмір: radio</span><span class="stage-pill">Начинки: checkbox</span>`;

  const sizeBtns = SIZES.map((s, idx) => `
    <button type="button" class="big-btn ${state.size === s.id ? 'selected' : ''}" data-size="${s.id}" ${state.solved ? 'disabled' : ''}>
      <span class="kbd-chip">${idx + 1}</span>
      <span>${escapeHtml(s.label)}</span>
    </button>
  `).join('');

  const topBtns = TOPPINGS.map((t) => {
    const active = state.toppings.includes(t.id);
    return `
      <button type="button" class="big-btn ${active ? 'good' : ''}" data-topping="${t.id}" ${state.solved ? 'disabled' : ''}>
        <span class="kbd-chip">${active ? '✓' : '+'}</span>
        <span>${escapeHtml(t.label)}</span>
      </button>
    `;
  }).join('');

  const vipCheckHtml = isVip ? `
    <button type="button" class="big-btn ${state.vipChecked ? 'good' : ''}" data-vip-check="1" ${state.solved ? 'disabled' : ''}>
      <span class="kbd-chip">${state.vipChecked ? '✓' : ''}</span>
      <span>Підтвердити замовлення (required)</span>
    </button>
  ` : '';

  dom.controlsBody.innerHTML = `
    <div>
      <div class="ctrl-section-label">Розмір піци (radio — один варіант):</div>
      <div class="btn-grid">${sizeBtns}</div>
    </div>
    <div>
      <div class="ctrl-section-label">Начинки (checkbox — можна кілька):</div>
      <div class="btn-grid">${topBtns}</div>
    </div>
    ${vipCheckHtml}
    <button type="button" class="bake-btn" data-bake="1" ${state.solved ? 'disabled' : ''}>
      <span>Відправити піцу в піч (submit)</span>
      <span class="kbd-chip">Enter</span>
    </button>
  `;

  dom.stageCanvas.innerHTML = `
    <div class="client-row">
      <img class="client-img" src="${order.sprite}" alt="${escapeHtml(order.clientName)}">
      <div>
        <div class="client-name">${escapeHtml(order.clientName)}</div>
        <div class="client-speech">${escapeHtml(order.speech)}</div>
      </div>
    </div>
    <div class="pizza-board-wrap ${state.baked ? 'baking' : ''}">
      ${renderPizzaSvg(state.size, state.toppings, state.baked)}
      ${state.baked ? '<div class="oven-badge">Піца спечена</div>' : ''}
    </div>
  `;
}

function checkPizzaOrder() {
  const task = TASKS[state.taskIdx];
  const isVip = task.kind === 'vip';
  const order = isVip ? FINAL_VIP_ORDER : PIZZA_ORDERS[task.orderIdx];

  if (state.size !== order.needSize) {
    const needLabel = SIZES.find((s) => s.id === order.needSize).label;
    playMiss();
    setFeedback(`Не той розмір. Клієнт просив: ${needLabel}.`, 'warn');
    return;
  }

  const missing = order.needToppings.filter((t) => !state.toppings.includes(t));
  if (missing.length > 0) {
    const names = missing.map((id) => TOPPINGS.find((t) => t.id === id).label).join(', ');
    playMiss();
    setFeedback(`Забув додати: ${names}.`, 'warn');
    return;
  }

  const extra = state.toppings.filter((t) => !order.needToppings.includes(t));
  if (extra.length > 0) {
    const names = extra.map((id) => TOPPINGS.find((t) => t.id === id).label).join(', ');
    playMiss();
    setFeedback(`Є зайва начинка: ${names}. Клікни по ній, щоб прибрати.`, 'warn');
    return;
  }

  if (isVip && !state.vipChecked) {
    playMiss();
    setFeedback('Спрацювала валідація (required): постав галочку підтвердження перед випічкою.', 'warn');
    return;
  }

  state.baked = true;
  state.solved = true;
  state.pizzasBaked += 1;
  if (isVip) {
    state.cashLog.push(`VIP: ${order.clientName} — мала піца`);
  }
  playSuccess();
  setFeedback(`${order.clientName} задоволений! Піца готова, тисни «Далі».`, 'ok');
  saveState();
  renderTask();
}

function renderTicketTask(task) {
  const ticket = VALIDATION_TICKETS[task.ticketIdx];
  dom.shiftTag.textContent = `Урок 23 · Чек ${task.ticketIdx + 1} з ${VALIDATION_TICKETS.length}`;
  dom.theoryTitle.textContent = 'Урок 23. Валідація та збереження в localStorage';
  dom.theoryText.textContent = 'Перед збереженням форма перевіряє дані (валідація): чи не порожнє ім’я, чи є @ у пошті, чи правильно вказано телефон. Добрі чеки записуються в localStorage браузера.';
  dom.theoryCode.textContent = 'required · type="email" · localStorage.setItem("orders", data)';

  dom.stageTitle.textContent = 'Каса та журнал localStorage';
  dom.stagePills.innerHTML = `<span class="stage-pill">Валідація</span><span class="stage-pill">Збережено: ${state.cashLog.length}</span>`;

  dom.controlsBody.innerHTML = `
    <div class="ctrl-section-label">Перевір чек праворуч і прийми рішення:</div>
    <div class="btn-stack">
      <button type="button" class="big-btn ${state.solved && ticket.valid ? 'good' : ''}" data-ticket-choice="valid" ${state.solved ? 'disabled' : ''}>
        <span class="kbd-chip">1</span>
        <span>У роботу (усі поля правильні)</span>
      </button>
      <button type="button" class="big-btn ${state.solved && !ticket.valid ? 'good' : ''}" data-ticket-choice="invalid" ${state.solved ? 'disabled' : ''}>
        <span class="kbd-chip">2</span>
        <span>Відхилити (у чеку є помилка)</span>
      </button>
    </div>
  `;

  const logHtml = state.cashLog.length > 0
    ? state.cashLog.map((item) => `<div class="storage-item">${escapeHtml(item)}</div>`).join('')
    : '<div class="ticket-key">Поки що журнал порожній.</div>';

  dom.stageCanvas.innerHTML = `
    <div class="ticket-card">
      <div class="ctrl-section-label">Чек замовлення #${task.ticketIdx + 1}</div>
      <div class="ticket-row"><span class="ticket-key">Ім’я:</span><span class="ticket-val">${escapeHtml(ticket.client)}</span></div>
      <div class="ticket-row"><span class="ticket-key">Телефон:</span><span class="ticket-val">${escapeHtml(ticket.phone)}</span></div>
      <div class="ticket-row"><span class="ticket-key">Пошта:</span><span class="ticket-val">${escapeHtml(ticket.email)}</span></div>
      <div class="ticket-row"><span class="ticket-key">Замовлення:</span><span class="ticket-val">${escapeHtml(ticket.pizza)}</span></div>
    </div>
    <div class="storage-log">
      <div class="storage-log-title">Журнал каси (localStorage):</div>
      ${logHtml}
    </div>
  `;
}

function handleTicketChoice(choice) {
  if (state.solved) return;
  const ticket = VALIDATION_TICKETS[TASKS[state.taskIdx].ticketIdx];
  const pickedValid = choice === 'valid';

  if (pickedValid === ticket.valid) {
    state.solved = true;
    if (ticket.valid) {
      state.cashLog.push(`${ticket.client} (${ticket.email}) — ${ticket.pizza}`);
    } else {
      state.bugsFound += 1;
    }
    playCoin();
    setFeedback(ticket.reason, 'ok');
    saveState();
    renderTask();
  } else {
    playMiss();
    const hint = ticket.valid
      ? 'Подивись ще раз: у цьому чеку ім’я, телефон і пошта з @ заповнені без помилок.'
      : 'Придивись уважніше до полів імені, телефону та пошти — там є помилка.';
    setFeedback(hint, 'warn');
  }
}

function renderApiTask(task) {
  const step = API_STEPS[task.apiIdx];
  dom.shiftTag.textContent = `Урок 24 · API (${task.apiIdx + 1}/${API_STEPS.length})`;
  dom.theoryTitle.textContent = step.theoryTitle;
  dom.theoryText.textContent = step.theoryText;
  dom.theoryCode.textContent = step.codeHint;

  dom.stageTitle.textContent = 'Карта доставки піци';
  dom.stagePills.innerHTML = `<span class="stage-pill">fetch()</span><span class="stage-pill">JSON</span>`;

  dom.controlsBody.innerHTML = `
    <div class="ctrl-section-label">${escapeHtml(step.question)}</div>
    <div class="btn-stack">
      ${step.options.map((opt, idx) => `
        <button type="button" class="big-btn ${state.solved && opt.correct ? 'good' : ''}" data-api-opt="${idx}" ${state.solved ? 'disabled' : ''}>
          <span class="kbd-chip">${idx + 1}</span>
          <span>${escapeHtml(opt.label)}<span class="big-btn-sub">${escapeHtml(opt.sub)}</span></span>
        </button>
      `).join('')}
    </div>
  `;

  dom.stageCanvas.innerHTML = `
    <div class="map-wrap">${renderMapSvg()}</div>
    <div class="api-json-box">
      ${state.lastJson ? `Відповідь сервера (JSON): ${escapeHtml(state.lastJson)}` : 'Очікування API-запиту від сайту піцерії...'}
    </div>
  `;
}

function handleApiChoice(idx) {
  if (state.solved) return;
  const step = API_STEPS[TASKS[state.taskIdx].apiIdx];
  const opt = step.options[idx];
  if (!opt) return;

  if (opt.correct) {
    state.solved = true;
    state.lastJson = step.jsonReply;
    if (step.id === 'route') state.apiRoute = true;
    if (step.id === 'weather') state.apiRain = true;
    if (step.id === 'payment') state.apiDelivered = true;
    playCoin();
    setFeedback(step.successMsg, 'ok');
    saveState();
    renderTask();
  } else {
    playMiss();
    setFeedback('Цей варіант не підходить для зв’язку із сервісом. Обери потрібний API.', 'warn');
  }
}

function renderQaTask() {
  const fixedCount = QA_TERMINAL_BUGS.filter((b) => state.qaFixed[b.id]).length;
  const allFixed = fixedCount === QA_TERMINAL_BUGS.length;

  dom.shiftTag.textContent = 'Урок 25 · Ремонт каси';
  dom.theoryTitle.textContent = 'Урок 25. Знайди 3 помилки на касі';
  dom.theoryText.textContent = 'На касі зламалися 3 елементи: пошта пропускає адресу без @, пароль видно звичайними літерами, а кнопка оплати не натискається. Клікни по кожному багу, щоб полагодити.';
  dom.theoryCode.textContent = 'type="email" · type="password" · <button type="submit">';

  dom.stageTitle.textContent = 'Термінал каси (QA-перевірка)';
  dom.stagePills.innerHTML = `<span class="stage-pill">Виправлено: ${fixedCount} / 3</span>`;

  dom.controlsBody.innerHTML = `
    <div class="ctrl-section-label">Клікай по кнопках нижче або прямо по полях терміналу праворуч:</div>
    <div class="btn-stack">
      ${QA_TERMINAL_BUGS.map((bug) => {
        const done = Boolean(state.qaFixed[bug.id]);
        return `
          <button type="button" class="big-btn ${done ? 'good' : ''}" data-qa-id="${bug.id}">
            <span class="kbd-chip">${done ? '✓' : bug.key}</span>
            <span>${escapeHtml(bug.label)}<span class="big-btn-sub">${escapeHtml(done ? bug.fixedTag : bug.brokenTag)}</span></span>
          </button>
        `;
      }).join('')}
    </div>
  `;

  dom.stageCanvas.innerHTML = `
    <div class="terminal-card ${allFixed ? 'fixed-all' : ''}">
      <div class="ctrl-section-label">Термінал піцерії</div>
      ${QA_TERMINAL_BUGS.map((bug) => {
        const done = Boolean(state.qaFixed[bug.id]);
        return `
          <button type="button" class="bug-field-btn ${done ? 'fixed' : ''}" data-qa-id="${bug.id}">
            <div class="bug-head">
              <span>${escapeHtml(bug.label)}</span>
              <span class="bug-tag">${escapeHtml(done ? bug.fixedTag : bug.brokenTag)}</span>
            </div>
            <div class="bug-input-mock">${escapeHtml(done ? bug.fixedVal : bug.brokenVal)}</div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function handleQaClick(bugId) {
  const bug = QA_TERMINAL_BUGS.find((b) => b.id === bugId);
  if (!bug) return;
  if (!state.qaFixed[bugId]) {
    state.qaFixed[bugId] = true;
    state.bugsFound += 1;
    playCoin();
  } else {
    playTick();
  }
  const allFixed = QA_TERMINAL_BUGS.every((b) => state.qaFixed[b.id]);
  if (allFixed && !state.solved) {
    state.solved = true;
    playSuccess();
    setFeedback('Усі 3 помилки на касі виправлено. Тисни «Далі» до останнього замовлення.', 'ok');
  } else {
    setFeedback(bug.feedback, 'ok');
  }
  saveState();
  renderTask();
}

function advanceTask() {
  if (!state.solved) return;
  if (state.taskIdx >= TASKS.length - 1) {
    state.completed = true;
    saveState();
    showFinish();
    return;
  }
  state.taskIdx += 1;
  state.solved = false;
  state.size = 'medium';
  state.toppings = [];
  state.vipChecked = false;
  state.baked = false;
  setFeedback('Нове завдання готове. Клікай по кнопках нижче.');
  playTick();
  saveState();
  renderTask();
}

function showFinish() {
  dom.finishStats.innerHTML = `
    <div>Спечено піц: ${state.pizzasBaked}</div>
    <div>Знайдено помилок (валідація та QA): ${state.bugsFound}</div>
    <div>Збережено чеків у localStorage: ${state.cashLog.length}</div>
  `;
  dom.finishOverlay.hidden = false;
  playSuccess();
  launchConfetti();
}

function downloadCardPng() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 960, 540);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 912, 492);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px Segoe UI, sans-serif';
  ctx.fillText('ПІЦЕРІЯ: ЗМІНУ ЗАВЕРШЕНО', 480, 150);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px Segoe UI, sans-serif';
  ctx.fillText('10 клас · Уроки 22–25 (Форми, Валідація, localStorage, API)', 480, 215);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '24px Segoe UI, sans-serif';
  ctx.fillText(`Спечено піц: ${state.pizzasBaked}  ·  Знайдено помилок: ${state.bugsFound}  ·  Чеків у пам’яті: ${state.cashLog.length}`, 480, 295);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px Segoe UI, sans-serif';
  ctx.fillText(`Дата: ${new Date().toLocaleDateString('uk-UA')}`, 480, 420);

  const a = document.createElement('a');
  a.download = 'pizzeria-10klas-done.png';
  a.href = canvas.toDataURL('image/png');
  a.click();
}

function launchConfetti() {
  const c = dom.confettiCanvas;
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const colors = ['#f59e0b', '#10b981', '#22d3ee', '#ef4444'];
  const pts = Array.from({ length: 60 }, () => ({
    x: Math.random() * c.width,
    y: -20 - Math.random() * 120,
    vx: (Math.random() - 0.5) * 4,
    vy: 2.5 + Math.random() * 4,
    size: 6 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  if (confettiRaf) cancelAnimationFrame(confettiRaf);
  function loop() {
    ctx.clearRect(0, 0, c.width, c.height);
    let alive = false;
    for (const p of pts) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < c.height + 20) alive = true;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size * 0.65);
    }
    if (alive) confettiRaf = requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, c.width, c.height);
  }
  confettiRaf = requestAnimationFrame(loop);
}

function resetGame() {
  dom.finishOverlay.hidden = true;
  state = defaultState();
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(CASH_LOG_KEY);
  } catch {
    // Ignore
  }
  setFeedback('Нова зміна почалася. Збери першу піцу для Кота Марселя.');
  playTick();
  renderTask();
}

// Events
dom.controlsBody.addEventListener('click', (ev) => {
  const sizeBtn = ev.target.closest('[data-size]');
  if (sizeBtn) {
    state.size = sizeBtn.dataset.size;
    playTick();
    renderTask();
    return;
  }
  const topBtn = ev.target.closest('[data-topping]');
  if (topBtn) {
    const id = topBtn.dataset.topping;
    state.toppings = state.toppings.includes(id)
      ? state.toppings.filter((t) => t !== id)
      : [...state.toppings, id];
    playTick();
    renderTask();
    return;
  }
  if (ev.target.closest('[data-vip-check]')) {
    state.vipChecked = !state.vipChecked;
    playTick();
    renderTask();
    return;
  }
  if (ev.target.closest('[data-bake]')) {
    checkPizzaOrder();
    return;
  }
  const tickBtn = ev.target.closest('[data-ticket-choice]');
  if (tickBtn) {
    handleTicketChoice(tickBtn.dataset.ticketChoice);
    return;
  }
  const apiBtn = ev.target.closest('[data-api-opt]');
  if (apiBtn) {
    handleApiChoice(Number(apiBtn.dataset.apiOpt));
    return;
  }
  const qaBtn = ev.target.closest('[data-qa-id]');
  if (qaBtn) {
    handleQaClick(qaBtn.dataset.qaId);
  }
});

dom.stageCanvas.addEventListener('click', (ev) => {
  const qaBtn = ev.target.closest('[data-qa-id]');
  if (qaBtn) handleQaClick(qaBtn.dataset.qaId);
});

dom.nextBtn.addEventListener('click', advanceTask);
dom.resetBtn.addEventListener('click', resetGame);
dom.playAgainBtn.addEventListener('click', resetGame);
dom.downloadCardBtn.addEventListener('click', downloadCardPng);
dom.cheatBtn.addEventListener('click', () => {
  dom.cheatOverlay.hidden = false;
  playTick();
});
dom.closeCheatBtn.addEventListener('click', () => {
  dom.cheatOverlay.hidden = true;
  playTick();
});
dom.cheatOverlay.addEventListener('click', (ev) => {
  if (ev.target === dom.cheatOverlay) dom.cheatOverlay.hidden = true;
});
dom.soundBtn.addEventListener('click', () => {
  toggleMute();
  dom.soundBtn.textContent = isMuted() ? 'Звук: вимк' : 'Звук: увімк';
});

document.addEventListener('keydown', (ev) => {
  if (!dom.cheatOverlay.hidden) {
    if (ev.key === 'Escape') dom.cheatOverlay.hidden = true;
    return;
  }
  if (!dom.finishOverlay.hidden) return;
  const task = TASKS[state.taskIdx];
  if (ev.key === 'Enter') {
    ev.preventDefault();
    if (state.solved) advanceTask();
    else if (task.kind === 'pizza' || task.kind === 'vip') checkPizzaOrder();
    return;
  }
  const num = Number(ev.key);
  if (num >= 1 && num <= 5) {
    if ((task.kind === 'pizza' || task.kind === 'vip') && num <= 3 && !state.solved) {
      state.size = SIZES[num - 1].id;
      playTick();
      renderTask();
    } else if (task.kind === 'ticket' && num <= 2) {
      handleTicketChoice(num === 1 ? 'valid' : 'invalid');
    } else if (task.kind === 'api' && num <= 3) {
      handleApiChoice(num - 1);
    } else if (task.kind === 'qa' && num <= 3) {
      handleQaClick(QA_TERMINAL_BUGS[num - 1].id);
    }
  }
});

renderTask();
if (state.completed) showFinish();
