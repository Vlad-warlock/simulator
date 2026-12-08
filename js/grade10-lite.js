import { STAGES, PRESET_AVATARS, PRESET_GAMES, API_RESPONSES, QA_BUGS, STEPS } from './grade10-lite-data.js';
import { escapeHtml } from './utils.js';
import { playCoin, playSuccess, playTick, playMiss, toggleMute, isMuted } from './sound.js';

const STORAGE_KEY = 'grade10_lite_progress_v2';
const PROFILE_KEY = 'grade10_lite_gamer_profile_v1';

const dom = {
  stageBar: document.getElementById('stageBar'),
  starCount: document.getElementById('starCount'),
  speakBtn: document.getElementById('speakBtn'),
  speakBtnLabel: document.getElementById('speakBtnLabel'),
  cardSpeakBtn: document.getElementById('cardSpeakBtn'),
  soundBtn: document.getElementById('soundBtn'),
  resetBtn: document.getElementById('resetBtn'),
  botImg: document.getElementById('botImg'),
  botSpeech: document.getElementById('botSpeech'),
  lessonTag: document.getElementById('lessonTag'),
  theoryTitle: document.getElementById('theoryTitle'),
  theoryText: document.getElementById('theoryText'),
  theoryCode: document.getElementById('theoryCode'),
  taskQuestion: document.getElementById('taskQuestion'),
  optionsList: document.getElementById('optionsList'),
  nextRow: document.getElementById('nextRow'),
  nextBtn: document.getElementById('nextBtn'),
  previewBadges: document.getElementById('previewBadges'),
  previewStage: document.getElementById('previewStage'),
  certOverlay: document.getElementById('certOverlay'),
  certSummary: document.getElementById('certSummary'),
  downloadCertBtn: document.getElementById('downloadCertBtn'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  confettiCanvas: document.getElementById('confettiCanvas')
};

function createDefaultState() {
  return {
    stepIndex: 0,
    stepSolved: false,
    stars: 0,
    unlocked: {
      shell: false,
      controls: false,
      submitBtn: false,
      validation: false,
      storage: false,
      apiBadge: false,
      apiWidget: false
    },
    profile: {
      avatarId: PRESET_AVATARS[0].id,
      gameId: PRESET_GAMES[0].id,
      rulesAccepted: false,
      savedOnce: false
    },
    practice: {
      picked: false,
      saved: false,
      apiTested: false
    },
    qaFixed: {
      email: false,
      password: false,
      button: false
    },
    apiIndex: 0,
    apiData: null,
    apiFlying: false,
    previewFeedback: null,
    rulesError: false,
    completed: false
  };
}

let state = loadState();
let speaking = false;
let confettiParticles = [];
let confettiRaf = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const base = createDefaultState();
    return {
      ...base,
      ...parsed,
      unlocked: { ...base.unlocked, ...(parsed.unlocked || {}) },
      profile: { ...base.profile, ...(parsed.profile || {}) },
      practice: { ...base.practice, ...(parsed.practice || {}) },
      qaFixed: { ...base.qaFixed, ...(parsed.qaFixed || {}) },
      apiFlying: false,
      previewFeedback: null,
      rulesError: false
    };
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      stepIndex: state.stepIndex,
      stepSolved: state.stepSolved,
      stars: state.stars,
      unlocked: state.unlocked,
      profile: state.profile,
      practice: state.practice,
      qaFixed: state.qaFixed,
      apiIndex: state.apiIndex,
      apiData: state.apiData,
      completed: state.completed
    }));
  } catch {
    // Ignore quota errors in private mode
  }
}

function setBot(mood, text, tone = '') {
  const sprites = {
    idle: './assets/bot-idle.png',
    happy: './assets/bot-happy.png',
    cool: './assets/bot-cool.png',
    hint: './assets/bot-sus.png'
  };
  dom.botImg.src = sprites[mood] || sprites.idle;
  dom.botImg.classList.remove('bounce');
  void dom.botImg.offsetWidth;
  dom.botImg.classList.add('bounce');

  dom.botSpeech.textContent = text;
  dom.botSpeech.className = 'bot-speech' + (tone ? ` is-${tone}` : '');
}

function stopSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  speaking = false;
  dom.speakBtn.classList.remove('speaking');
  dom.speakBtnLabel.textContent = 'Озвучити';
}

function speakCurrentStep() {
  if (!('speechSynthesis' in window)) {
    setBot('hint', 'Твій браузер не підтримує озвучку тексту, але всі підказки є на екрані!', 'hint');
    return;
  }
  if (speaking) {
    stopSpeech();
    return;
  }
  const step = STEPS[state.stepIndex];
  const fullText = `${step.theoryTitle}. ${step.theoryText}. Завдання: ${step.question}`;
  const utter = new SpeechSynthesisUtterance(fullText);
  utter.lang = 'uk-UA';
  utter.rate = 0.96;

  const voices = window.speechSynthesis.getVoices();
  const ukVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('uk'));
  if (ukVoice) utter.voice = ukVoice;

  utter.onstart = () => {
    speaking = true;
    dom.speakBtn.classList.add('speaking');
    dom.speakBtnLabel.textContent = 'Зупинити';
  };
  utter.onend = stopSpeech;
  utter.onerror = stopSpeech;

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

function renderStages() {
  const currentStage = STEPS[state.stepIndex].stage;
  dom.stageBar.innerHTML = STAGES.map((st) => {
    const cls = state.completed || st.id < currentStage
      ? 'stage-pill done'
      : st.id === currentStage
        ? 'stage-pill active'
        : 'stage-pill';
    const mark = state.completed || st.id < currentStage ? '✓ ' : '';
    return `<div class="${cls}">${mark}${escapeHtml(st.short)}: ${escapeHtml(st.title)}</div>`;
  }).join('');
  dom.starCount.textContent = String(state.stars);
}

function renderStep() {
  stopSpeech();
  const step = STEPS[state.stepIndex];
  dom.lessonTag.textContent = step.lessonTag;
  dom.theoryTitle.textContent = step.theoryTitle;
  dom.theoryText.textContent = step.theoryText;
  dom.theoryCode.textContent = step.theoryCode;
  dom.taskQuestion.textContent = step.question;

  if (!state.stepSolved) {
    setBot('idle', step.botPrompt);
  }

  if (step.isQa) {
    renderQaControls();
  } else if (step.isPractice) {
    renderPracticeControls();
  } else {
    renderQuizOptions(step);
  }

  const readyToAdvance = step.isQa
    ? QA_BUGS.every((b) => state.qaFixed[b.id])
    : step.isPractice
      ? (state.practice.picked && state.practice.saved && state.practice.apiTested)
      : state.stepSolved;

  dom.nextRow.hidden = !readyToAdvance;
  dom.nextBtn.querySelector('span').textContent = step.isPractice
    ? 'Отримати сертифікат «Роботу виконано!»'
    : 'Далі до наступного кроку';

  renderStages();
  renderPreview();
}

function renderQaControls() {
  dom.optionsList.innerHTML = QA_BUGS.map((bug) => {
    const done = Boolean(state.qaFixed[bug.id]);
    return `
      <button class="option-btn ${done ? 'is-correct' : ''}" type="button" data-qa-bug="${bug.id}">
        <span class="key-badge">${done ? '✓' : bug.key}</span>
        <span class="option-body">
          <span class="option-title">${escapeHtml(bug.btnTitle)}</span>
          <span class="option-sub">${escapeHtml(done ? bug.fixedBadge : bug.btnSub)}</span>
        </span>
      </button>
    `;
  }).join('');
}

function handleQaFix(bugId) {
  const bug = QA_BUGS.find((b) => b.id === bugId);
  if (!bug) return;
  if (!state.qaFixed[bugId]) {
    state.qaFixed[bugId] = true;
    playCoin();
  } else {
    playTick();
  }
  const allFixed = QA_BUGS.every((b) => state.qaFixed[b.id]);
  if (allFixed && !state.stepSolved) {
    state.stepSolved = true;
    state.stars = Math.min(STEPS.length, state.stars + 1);
    playSuccess();
    setBot('cool', 'Усі 3 помилки знайдено й виправлено! Ти справжній QA-тестувальник! Тисни «Далі»!', 'success');
  } else {
    setBot('happy', bug.botFeedback, 'success');
  }
  saveState();
  renderStep();
}

function renderQuizOptions(step) {
  dom.optionsList.innerHTML = step.options.map((opt, idx) => {
    const solvedCorrect = state.stepSolved && opt.correct;
    const cls = solvedCorrect ? 'option-btn is-correct' : 'option-btn';
    const disabled = state.stepSolved ? 'disabled' : '';
    return `
      <button class="${cls}" type="button" data-opt-index="${idx}" ${disabled}>
        <span class="key-badge">${idx + 1}</span>
        <span class="option-body">
          <span class="option-title">${escapeHtml(opt.label)}</span>
          <span class="option-sub">${escapeHtml(opt.sub)}</span>
        </span>
      </button>
    `;
  }).join('');
}

function renderPracticeControls() {
  const items = [
    {
      key: '1',
      action: 'pick',
      done: state.practice.picked,
      title: '1. Обрати гру та поставити галочку правил',
      sub: state.practice.picked ? 'Готово! Вибір зроблено.' : 'Клікни тут або прямо у формі праворуч'
    },
    {
      key: '2',
      action: 'save',
      done: state.practice.saved,
      title: '2. Натиснути «Зберегти профіль» (Валідація + localStorage)',
      sub: state.practice.saved ? 'Готово! Профіль збережено в пам’яті.' : 'Перевірить галочку й збереже профіль'
    },
    {
      key: '3',
      action: 'api',
      done: state.practice.apiTested,
      title: '3. Натиснути «Перевірити сервер (API)»',
      sub: state.practice.apiTested ? 'Готово! API-відповідь отримано.' : 'Відправить fetch-запит і покаже пінг'
    }
  ];

  dom.optionsList.innerHTML = items.map((it) => `
    <button class="option-btn ${it.done ? 'is-correct' : ''}" type="button" data-practice-action="${it.action}">
      <span class="key-badge">${it.done ? '✓' : it.key}</span>
      <span class="option-body">
        <span class="option-title">${escapeHtml(it.title)}</span>
        <span class="option-sub">${escapeHtml(it.sub)}</span>
      </span>
    </button>
  `).join('');
}

function handleQuizOption(idx) {
  const step = STEPS[state.stepIndex];
  if (!step || step.isPractice || state.stepSolved) return;
  const opt = step.options[idx];
  if (!opt) return;

  const btn = dom.optionsList.querySelector(`[data-opt-index="${idx}"]`);
  if (opt.correct) {
    state.stepSolved = true;
    state.stars = Math.min(STEPS.length, state.stars + 1);
    if (step.unlock) state.unlocked[step.unlock] = true;
    playCoin();
    setBot('happy', opt.feedback, 'success');
    if (step.unlock === 'apiWidget') {
      triggerApiRequest(false);
    }
    saveState();
    renderStep();
  } else {
    playMiss();
    if (btn) {
      btn.classList.remove('is-wrong');
      void btn.offsetWidth;
      btn.classList.add('is-wrong');
    }
    setBot('hint', opt.feedback, 'hint');
  }
}

function handlePracticeAction(action) {
  if (action === 'pick') {
    const nextGameIdx = (PRESET_GAMES.findIndex((g) => g.id === state.profile.gameId) + 1) % PRESET_GAMES.length;
    state.profile.gameId = PRESET_GAMES[nextGameIdx].id;
    state.profile.rulesAccepted = true;
    state.rulesError = false;
    state.practice.picked = true;
    state.previewFeedback = { text: 'Обрано гру та підтверджено правила!', warn: false };
    playTick();
    setBot('happy', 'Чудово! Гру обрано, галочку поставлено. Тепер збережи профіль!', 'success');
  } else if (action === 'save') {
    handlePreviewSave();
  } else if (action === 'api') {
    triggerApiRequest(true);
  }
  checkPracticeComplete();
  saveState();
  renderStep();
}

function handlePreviewSave() {
  if (!state.unlocked.submitBtn) return;
  if (state.unlocked.validation && !state.profile.rulesAccepted) {
    state.rulesError = true;
    state.previewFeedback = {
      text: 'Валідація (required): спочатку постав галочку «Згоден з правилами»!',
      warn: true
    };
    playMiss();
    setBot('hint', 'Спрацювала валідація! Форма не пустила без галочки правил — постав її і спробуй знову.', 'hint');
    renderPreview();
    return;
  }

  state.rulesError = false;
  state.profile.savedOnce = true;
  if (state.unlocked.storage) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
    } catch {
      // Ignore storage error
    }
  }
  state.previewFeedback = {
    text: state.unlocked.storage
      ? 'Профіль збережено в localStorage браузера!'
      : 'Форму успішно відправлено!',
    warn: false
  };
  if (STEPS[state.stepIndex].isPractice) {
    state.practice.saved = true;
  }
  playCoin();
  setBot('happy', 'Супер! Дані пройшли перевірку і збереглися!', 'success');
}

function triggerApiRequest(fromPractice) {
  if (!state.unlocked.apiWidget) return;
  state.apiFlying = true;
  playTick();
  renderPreview();

  setTimeout(() => {
    state.apiFlying = false;
    state.apiData = API_RESPONSES[state.apiIndex % API_RESPONSES.length];
    state.apiIndex += 1;
    if (fromPractice || STEPS[state.stepIndex].isPractice) {
      state.practice.apiTested = true;
      checkPracticeComplete();
    }
    playCoin();
    setBot('cool', `API відповів: ${state.apiData.server}, пінг ${state.apiData.ping}!`, 'success');
    saveState();
    renderStep();
  }, 850);
}

function checkPracticeComplete() {
  if (state.practice.picked && state.practice.saved && state.practice.apiTested && !state.stepSolved) {
    state.stepSolved = true;
    state.stars = STEPS.length;
    playSuccess();
    launchConfetti();
    setBot('cool', 'Усі 3 тести пройдено! Натискай зелену кнопку, щоб отримати сертифікат!', 'success');
  }
}

function renderPreview() {
  const step = STEPS[state.stepIndex];
  if (step && step.isQa) {
    const fixedCount = QA_BUGS.filter((b) => state.qaFixed[b.id]).length;
    const allFixed = fixedCount === QA_BUGS.length;
    dom.previewBadges.innerHTML = `<span class="mini-status-pill ${allFixed ? 'green' : ''}">🐞 Виправлено: ${fixedCount} / ${QA_BUGS.length}</span>`;
    dom.previewStage.innerHTML = `
      <div class="qa-card ${allFixed ? 'all-fixed' : ''}">
        <div class="qa-header">
          <div class="qa-title">🐞 Зламана форма турніру — клікни по багу!</div>
        </div>
        ${QA_BUGS.map((bug) => {
          const done = Boolean(state.qaFixed[bug.id]);
          return `
            <button type="button" class="qa-bug-btn ${done ? 'fixed' : ''}" data-qa-bug="${bug.id}">
              <div class="qa-bug-top">
                <span>${escapeHtml(bug.fieldLabel)}</span>
                <span class="qa-badge">${escapeHtml(done ? bug.fixedBadge : bug.brokenBadge)}</span>
              </div>
              <div class="qa-field-mock">${escapeHtml(done ? bug.fixedValue : bug.brokenValue)}</div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    return;
  }

  const badges = [];
  if (state.unlocked.shell) badges.push('<span class="mini-status-pill">&lt;form&gt;</span>');
  if (state.unlocked.validation) badges.push('<span class="mini-status-pill green">🛡️ required</span>');
  if (state.unlocked.storage) badges.push('<span class="mini-status-pill purple">💾 localStorage</span>');
  if (state.unlocked.apiBadge || state.unlocked.apiWidget) badges.push('<span class="mini-status-pill">🌐 API</span>');
  dom.previewBadges.innerHTML = badges.join('');

  if (!state.unlocked.shell) {
    dom.previewStage.innerHTML = `
      <div class="empty-preview">
        <div class="empty-preview-icon">🎮</div>
        <strong>Тут оживе твій «Профіль геймера»</strong>
        <span>Клікни на правильну картку ліворуч — і форма одразу з’явиться на екрані!</span>
      </div>
    `;
    return;
  }

  const avatar = PRESET_AVATARS.find((a) => a.id === state.profile.avatarId) || PRESET_AVATARS[0];
  const avatarBtns = PRESET_AVATARS.map((a) => `
    <button type="button" class="chip-btn ${a.id === avatar.id ? 'selected' : ''}" data-avatar-id="${a.id}">
      ${a.emoji} ${escapeHtml(a.label)}
    </button>
  `).join('');

  const controlsHtml = state.unlocked.controls ? `
    <div class="preview-block">
      <div class="preview-label">Улюблена гра (radio — один варіант):</div>
      <div class="game-chips">
        ${PRESET_GAMES.map((g) => `
          <button type="button" class="chip-btn ${g.id === state.profile.gameId ? 'selected' : ''}" data-game-id="${g.id}">
            ${g.icon} ${escapeHtml(g.label)}
          </button>
        `).join('')}
      </div>
    </div>
    <div class="preview-block">
      <button type="button" id="previewRulesBtn" class="rules-toggle ${state.profile.rulesAccepted ? 'checked' : ''} ${state.rulesError ? 'invalid' : ''}">
        <span>${state.profile.rulesAccepted ? '☑️' : '⬜'}</span>
        <span>Я погоджуюсь із правилами гри (checkbox${state.unlocked.validation ? ' · required' : ''})</span>
      </button>
    </div>
  ` : '';

  const submitHtml = state.unlocked.submitBtn ? `
    <button type="button" id="previewSubmitBtn" class="preview-submit-btn">
      💾 Зберегти профіль
    </button>
  ` : '';

  const feedbackHtml = state.previewFeedback ? `
    <div class="preview-feedback ${state.previewFeedback.warn ? 'warn' : ''}">
      ${escapeHtml(state.previewFeedback.text)}
    </div>
  ` : '';

  const apiHtml = state.unlocked.apiWidget ? `
    <div class="api-card">
      <div class="api-header">
        <span class="api-title">🌐 Віджет API · Статус сервера</span>
        <button type="button" id="previewApiBtn" class="api-btn">
          🔄 Перевірити сервер (fetch)
        </button>
      </div>
      <div class="api-pipe">
        <span>Твій сайт</span>
        <div class="api-track"><div class="api-packet ${state.apiFlying ? 'flying' : ''}"></div></div>
        <span>Сервер API</span>
      </div>
      ${state.apiData ? `
        <div class="api-result">
          <span>{ "server": "${escapeHtml(state.apiData.server)}", "ping": "${escapeHtml(state.apiData.ping)}", "status": "${escapeHtml(state.apiData.status)}" }</span>
        </div>
      ` : '<div class="api-result">Натисни кнопку вище, щоб відправити API-запит!</div>'}
    </div>
  ` : (state.unlocked.apiBadge ? `
    <div class="api-card">
      <div class="api-title">🌐 API-міст підготовлено — залишилось додати fetch()!</div>
    </div>
  ` : '');

  dom.previewStage.innerHTML = `
    <div class="gamer-card">
      <div class="gamer-header">
        <div class="gamer-identity">
          <div class="gamer-avatar-big">${avatar.emoji}</div>
          <div>
            <div class="gamer-nick">${escapeHtml(avatar.nick)}</div>
            <div class="gamer-role">Профіль геймера · 10 клас</div>
          </div>
        </div>
      </div>
      <div class="preview-block">
        <div class="preview-label">Обери аватар кліком (без клавіатури):</div>
        <div class="avatar-switch-row">${avatarBtns}</div>
      </div>
      ${controlsHtml}
      ${submitHtml}
      ${feedbackHtml}
    </div>
    ${apiHtml}
  `;
}

function advanceStep() {
  const step = STEPS[state.stepIndex];
  if (step.isPractice) {
    state.completed = true;
    saveState();
    showCertificate();
    return;
  }
  state.stepIndex += 1;
  state.stepSolved = false;
  playTick();
  saveState();
  renderStep();
}

function showCertificate() {
  stopSpeech();
  const avatar = PRESET_AVATARS.find((a) => a.id === state.profile.avatarId) || PRESET_AVATARS[0];
  const game = PRESET_GAMES.find((g) => g.id === state.profile.gameId) || PRESET_GAMES[0];
  dom.certSummary.innerHTML = `
    <div><strong>Гравець:</strong> ${avatar.emoji} ${escapeHtml(avatar.nick)}</div>
    <div><strong>Обрана гра:</strong> ${game.icon} ${escapeHtml(game.label)}</div>
    <div><strong>Опановані теми:</strong> HTML-форми, Валідація, localStorage, API та Практична 5</div>
  `;
  dom.certOverlay.hidden = false;
  playSuccess();
  launchConfetti();
}

function downloadCertificatePng() {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 960, 540);
  grad.addColorStop(0, '#090e1a');
  grad.addColorStop(1, '#162033');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 540);

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 912, 492);

  const avatar = PRESET_AVATARS.find((a) => a.id === state.profile.avatarId) || PRESET_AVATARS[0];
  const game = PRESET_GAMES.find((g) => g.id === state.profile.gameId) || PRESET_GAMES[0];

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 34px Segoe UI, sans-serif';
  ctx.fillText('★ ★ ★ ★ ★ ★ ★ ★', 480, 105);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 46px Segoe UI, sans-serif';
  ctx.fillText('СЕРТИФІКАТ: РОБОТУ ВИКОНАНО!', 480, 175);

  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 28px Segoe UI, sans-serif';
  ctx.fillText(`Веб-майстерня з Байтом · 10 клас`, 480, 230);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '24px Segoe UI, sans-serif';
  ctx.fillText(`Профіль: ${avatar.nick}  ·  Гра: ${game.label}`, 480, 295);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '22px Segoe UI, sans-serif';
  ctx.fillText('Уроки 22–25: HTML-форми, Валідація, localStorage, API, Практична 5', 480, 355);

  const dateStr = new Date().toLocaleDateString('uk-UA');
  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px Segoe UI, sans-serif';
  ctx.fillText(`Дата виконання: ${dateStr}`, 480, 445);

  const link = document.createElement('a');
  link.download = `sertyfikat-10klas-${avatar.nick}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function launchConfetti() {
  const c = dom.confettiCanvas;
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  const colors = ['#22d3ee', '#10b981', '#f59e0b', '#a855f7', '#f43f5e'];
  confettiParticles = Array.from({ length: 70 }, () => ({
    x: Math.random() * c.width,
    y: -20 - Math.random() * 140,
    vx: (Math.random() - 0.5) * 4,
    vy: 2.5 + Math.random() * 4.5,
    size: 6 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2
  }));

  if (confettiRaf) cancelAnimationFrame(confettiRaf);
  function frame() {
    ctx.clearRect(0, 0, c.width, c.height);
    let alive = false;
    for (const p of confettiParticles) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += 0.08;
      if (p.y < c.height + 20) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }
    if (alive) {
      confettiRaf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, c.width, c.height);
    }
  }
  confettiRaf = requestAnimationFrame(frame);
}

function resetGame() {
  stopSpeech();
  dom.certOverlay.hidden = true;
  state = createDefaultState();
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Ignore
  }
  playTick();
  renderStep();
}

// Event delegation
dom.optionsList.addEventListener('click', (ev) => {
  const optBtn = ev.target.closest('[data-opt-index]');
  if (optBtn) {
    handleQuizOption(Number(optBtn.dataset.optIndex));
    return;
  }
  const pracBtn = ev.target.closest('[data-practice-action]');
  if (pracBtn) {
    handlePracticeAction(pracBtn.dataset.practiceAction);
    return;
  }
  const qaBtn = ev.target.closest('[data-qa-bug]');
  if (qaBtn) {
    handleQaFix(qaBtn.dataset.qaBug);
  }
});

dom.previewStage.addEventListener('click', (ev) => {
  const qaBtn = ev.target.closest('[data-qa-bug]');
  if (qaBtn) {
    handleQaFix(qaBtn.dataset.qaBug);
    return;
  }
  const avatarBtn = ev.target.closest('[data-avatar-id]');
  if (avatarBtn) {
    state.profile.avatarId = avatarBtn.dataset.avatarId;
    playTick();
    saveState();
    renderPreview();
    return;
  }
  const gameBtn = ev.target.closest('[data-game-id]');
  if (gameBtn) {
    state.profile.gameId = gameBtn.dataset.gameId;
    if (STEPS[state.stepIndex].isPractice && state.profile.rulesAccepted) {
      state.practice.picked = true;
      checkPracticeComplete();
    }
    playTick();
    saveState();
    renderStep();
    return;
  }
  if (ev.target.closest('#previewRulesBtn')) {
    state.profile.rulesAccepted = !state.profile.rulesAccepted;
    state.rulesError = false;
    if (STEPS[state.stepIndex].isPractice && state.profile.rulesAccepted) {
      state.practice.picked = true;
      checkPracticeComplete();
    }
    playTick();
    saveState();
    renderStep();
    return;
  }
  if (ev.target.closest('#previewSubmitBtn')) {
    handlePreviewSave();
    checkPracticeComplete();
    saveState();
    renderStep();
    return;
  }
  if (ev.target.closest('#previewApiBtn')) {
    triggerApiRequest(STEPS[state.stepIndex].isPractice);
  }
});

dom.nextBtn.addEventListener('click', advanceStep);
dom.speakBtn.addEventListener('click', speakCurrentStep);
dom.cardSpeakBtn.addEventListener('click', speakCurrentStep);
dom.soundBtn.addEventListener('click', () => {
  toggleMute();
  dom.soundBtn.textContent = isMuted() ? '🔇' : '🔊';
});
dom.resetBtn.addEventListener('click', resetGame);
dom.playAgainBtn.addEventListener('click', resetGame);
dom.downloadCertBtn.addEventListener('click', downloadCertificatePng);

// Keyboard accessibility: 1, 2, 3, Enter/Space, R
document.addEventListener('keydown', (ev) => {
  if (!dom.certOverlay.hidden) return;
  if (ev.key === '1' || ev.key === '2' || ev.key === '3') {
    const idx = Number(ev.key) - 1;
    const step = STEPS[state.stepIndex];
    if (step.isQa) {
      handleQaFix(QA_BUGS[idx].id);
    } else if (step.isPractice) {
      handlePracticeAction(['pick', 'save', 'api'][idx]);
    } else {
      handleQuizOption(idx);
    }
  } else if ((ev.key === 'Enter' || ev.key === ' ') && !dom.nextRow.hidden) {
    ev.preventDefault();
    advanceStep();
  } else if (ev.key.toLowerCase() === 'r' || ev.key.toLowerCase() === 'к') {
    speakCurrentStep();
  }
});

// Init
renderStep();
if (state.completed) {
  showCertificate();
}
