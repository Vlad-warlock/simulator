import { MENTOR_LESSONS_CORE } from './mentor-lessons-core.js';
import { MENTOR_LESSONS_TK } from './mentor-lessons-tk.js';
import { runConsolePython } from './py-console-runner.js';
import { createTkDesktopView } from './tk-desktop.js';
import { highlightCode } from '../highlighter.js';
import { escapeHtml } from '../utils.js';
import { playCoin, playMiss, playSuccess } from '../sound.js';
import { spawnConfetti } from '../fx.js';
import { getActiveStudent, syncActiveProfileSnapshot } from '../profiles.js';
import { initWinterMode } from '../winter.js?v=2';

const LESSONS = [...MENTOR_LESSONS_CORE, ...MENTOR_LESSONS_TK];
const MENTOR_KEY = 'kod_avtomat_g7_mentor_v1';
const G7_STATE_KEY = 'kod_avtomat_g7_state_v1';
const $ = (id) => document.getElementById(id);

function loadMentorState() {
  try {
    const raw = JSON.parse(localStorage.getItem(MENTOR_KEY) || '{}');
    return {
      activeId: raw.activeId || 'm1',
      completed: Array.isArray(raw.completed) ? raw.completed : [],
      quizDone: Array.isArray(raw.quizDone) ? raw.quizDone : [],
      taskDone: Array.isArray(raw.taskDone) ? raw.taskDone : [],
      drafts: raw.drafts && typeof raw.drafts === 'object' ? raw.drafts : {}
    };
  } catch {
    return { activeId: 'm1', completed: [], quizDone: [], taskDone: [], drafts: {} };
  }
}

function loadG7Coins() {
  try {
    const raw = JSON.parse(localStorage.getItem(G7_STATE_KEY) || '{}');
    return typeof raw.coins === 'number' ? raw.coins : 3;
  } catch {
    return 3;
  }
}

function addG7Coins(delta) {
  try {
    const raw = JSON.parse(localStorage.getItem(G7_STATE_KEY) || '{}');
    const cur = typeof raw.coins === 'number' ? raw.coins : 3;
    raw.coins = Math.max(0, cur + delta);
    localStorage.setItem(G7_STATE_KEY, JSON.stringify(raw));
    $('mentorCoinsHud').textContent = String(raw.coins);
  } catch {
    // Ignore storage errors
  }
}

const mentorState = loadMentorState();
let activeStage = 'theory';

function saveMentorState() {
  try {
    localStorage.setItem(MENTOR_KEY, JSON.stringify(mentorState));
  } catch {
    // Ignore storage errors
  }
  syncActiveProfileSnapshot();
}

function getLesson(id = mentorState.activeId) {
  return LESSONS.find((l) => l.id === id) || LESSONS[0];
}

function setBot(text, emotion = 'idle') {
  const sprites = {
    idle: './assets/bot-idle.png',
    happy: './assets/bot-happy.png',
    sus: './assets/bot-sus.png',
    cool: './assets/bot-cool.png'
  };
  $('mentorAvatar').src = sprites[emotion] || sprites.idle;
  $('mentorSpeech').textContent = text;
}

const demoTk = createTkDesktopView({
  windowEl: $('demoTkWin'), emptyEl: $('demoTkEmpty'), geomHudEl: $('demoTkHud'),
  zeroBadgeEl: $('demoTkZero'), titleEl: $('demoTkTitle'),
  keyBtn: $('demoTkKeyBtn'), clickBtn: $('demoTkClickBtn'), resetBtn: $('demoTkResetBtn'),
  screenEl: $('demoTkScreen'), msgBackdropEl: $('demoTkMsgBox'),
  msgTitleEl: $('demoTkMsgTitle'), msgTextEl: $('demoTkMsgText'),
  msgOkBtn: $('demoTkMsgOk'), msgCloseXBtn: $('demoTkMsgX'),
  previewErrEl: $('demoTkErr'),
  getPythonCode: () => getLesson().demoCode
});

const practiceTk = createTkDesktopView({
  windowEl: $('practiceTkWin'), emptyEl: $('practiceTkEmpty'), geomHudEl: $('practiceTkHud'),
  zeroBadgeEl: $('practiceTkZero'), titleEl: $('practiceTkTitle'),
  keyBtn: $('practiceTkKeyBtn'), clickBtn: $('practiceTkClickBtn'), resetBtn: $('practiceTkResetBtn'),
  screenEl: $('practiceTkScreen'), msgBackdropEl: $('practiceTkMsgBox'),
  msgTitleEl: $('practiceTkMsgTitle'), msgTextEl: $('practiceTkMsgText'),
  msgOkBtn: $('practiceTkMsgOk'), msgCloseXBtn: $('practiceTkMsgX'),
  previewErrEl: $('practiceTkErr'),
  getPythonCode: () => $('practiceEditor').value
});

function parseInputs(str) {
  return String(str || '').split(',').map((s) => s.trim()).filter((s) => s.length > 0);
}

function renderSidebar() {
  const doneSet = new Set(mentorState.completed);
  $('mentorProgressHud').textContent = `${doneSet.size} / ${LESSONS.length}`;
  $('mentorSideCount').textContent = `${doneSet.size}/${LESSONS.length}`;
  $('mentorProgressFill').style.width = `${Math.round((doneSet.size / LESSONS.length) * 100)}%`;
  $('mentorCoinsHud').textContent = String(loadG7Coins());

  $('lessonList').innerHTML = LESSONS.map((l) => {
    const isDone = doneSet.has(l.id);
    const isActive = l.id === mentorState.activeId;
    return `
      <button type="button" class="mentor-lesson-item${isActive ? ' active' : ''}${isDone ? ' done' : ''}" data-lesson-id="${escapeHtml(l.id)}">
        <span class="mentor-item-num">${isDone ? '✅' : '⬜'} ${l.num}.</span>
        <span class="mentor-item-label">${escapeHtml(l.shortTitle)}</span>
      </button>
    `;
  }).join('');

  $('lessonList').querySelectorAll('.mentor-lesson-item').forEach((btn) => {
    btn.addEventListener('click', () => selectLesson(btn.dataset.lessonId));
  });
}

function setStage(stage) {
  activeStage = stage;
  document.querySelectorAll('.mentor-stage-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.stage === stage);
  });
  $('stageTheory').classList.toggle('hidden', stage !== 'theory');
  $('stageDemo').classList.toggle('hidden', stage !== 'demo');
  $('stagePractice').classList.toggle('hidden', stage !== 'practice');
}

function renderTheory(lesson) {
  $('theoryCardsGrid').innerHTML = lesson.cards.map((c) => `
    <div class="mentor-card">
      <h3>${escapeHtml(c.heading)}</h3>
      <p>${escapeHtml(c.text)}</p>
      ${c.snippet ? `<pre class="mentor-snippet"><code>${highlightCode(c.snippet, 'py')}</code></pre>` : ''}
    </div>
  `).join('');
}

function renderDemo(lesson) {
  const isTk = lesson.mode === 'tk';
  $('demoCodePre').innerHTML = `<code>${highlightCode(lesson.demoCode, 'py')}</code>`;
  $('demoNote').textContent = lesson.demoNote || '';
  $('demoInputsRow').classList.toggle('hidden', !lesson.demoInputs);
  if (lesson.demoInputs) $('demoInputsField').value = lesson.demoInputs.join(', ');

  $('demoConsole').classList.toggle('hidden', isTk);
  $('demoConsole').classList.remove('error');
  $('demoConsole').textContent = 'Натисни «▶ Запустити приклад», щоб побачити результат.';
  $('demoTkWrap').classList.toggle('hidden', !isTk);
  if (isTk) demoTk.render();
}

function syncPracticeEditor() {
  const ed = $('practiceEditor');
  $('practiceHighlight').innerHTML = highlightCode(ed.value, 'py');
}

function renderPractice(lesson) {
  const isTk = lesson.mode === 'tk';
  const quizOk = mentorState.quizDone.includes(lesson.id);
  const taskOk = mentorState.taskDone.includes(lesson.id);

  $('quizDoneBadge').textContent = quizOk ? '✅ Зараховано' : '⬜ Обери відповідь';
  $('practiceQuizQ').textContent = lesson.quiz.q;
  $('practiceQuizOpts').innerHTML = lesson.quiz.options.map((opt, idx) => (
    `<button type="button" class="mentor-quiz-opt${quizOk && idx === lesson.quiz.answer ? ' ok' : ''}" data-q-idx="${idx}">${escapeHtml(opt)}</button>`
  )).join('');

  const explainEl = $('practiceQuizExplain');
  if (quizOk) {
    explainEl.className = 'mentor-feedback ok';
    explainEl.textContent = `✓ ${lesson.quiz.explain}`;
  } else {
    explainEl.className = 'mentor-feedback hidden';
    explainEl.textContent = '';
  }

  $('practiceQuizOpts').querySelectorAll('.mentor-quiz-opt').forEach((btn) => {
    btn.addEventListener('click', () => handleQuizPick(lesson, Number(btn.dataset.qIdx), btn));
  });

  $('taskDoneBadge').textContent = taskOk ? '✅ Виконано' : '⬜ Потрібно виконати';
  $('practicePrompt').textContent = lesson.task.prompt;
  $('practiceEditor').value = mentorState.drafts[lesson.id] ?? lesson.task.starterCode;
  syncPracticeEditor();

  $('practiceInputsRow').classList.toggle('hidden', !lesson.task.defaultInputs);
  if (lesson.task.defaultInputs) $('practiceInputsField').value = lesson.task.defaultInputs.join(', ');

  $('practiceFeedback').className = 'mentor-feedback hidden';
  $('practiceConsole').classList.toggle('hidden', isTk);
  $('practiceConsole').classList.remove('error');
  $('practiceConsole').textContent = 'Натисни «▶ Запустити» або «✓ Перевірити».';
  $('practiceTkWrap').classList.toggle('hidden', !isTk);
  if (isTk) practiceTk.render();

  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  $('nextLessonBtn').textContent = idx === LESSONS.length - 1 ? '🚀 Перейти до ПР №4' : 'Наступна тема';
}

function tryCompleteLesson(lesson) {
  const quizOk = mentorState.quizDone.includes(lesson.id);
  const taskOk = mentorState.taskDone.includes(lesson.id);
  if (!quizOk || !taskOk) return;
  if (!mentorState.completed.includes(lesson.id)) {
    mentorState.completed.push(lesson.id);
    addG7Coins(2);
    saveMentorState();
    playCoin();
    playSuccess();
    spawnConfetti();
    setBot(`Тему ${lesson.num} зараховано, на гаманець додано +2 🪙.`, 'cool');
  } else {
    saveMentorState();
  }
  $('lessonStatusBadge').textContent = '✅ Пройдено';
  renderSidebar();
}

function handleQuizPick(lesson, idx, btnEl) {
  const btns = $('practiceQuizOpts').querySelectorAll('.mentor-quiz-opt');
  const explainEl = $('practiceQuizExplain');
  if (idx === lesson.quiz.answer) {
    btns.forEach((b, i) => { b.classList.toggle('ok', i === idx); b.classList.remove('bad'); });
    explainEl.className = 'mentor-feedback ok';
    explainEl.textContent = `✓ Точно! ${lesson.quiz.explain}`;
    if (!mentorState.quizDone.includes(lesson.id)) {
      mentorState.quizDone.push(lesson.id);
      saveMentorState();
    }
    $('quizDoneBadge').textContent = '✅ Зараховано';
    playSuccess();
    const taskAlreadyDone = mentorState.taskDone.includes(lesson.id);
    if (!taskAlreadyDone) {
      setBot('Вірно, тепер виконай міні-задачу нижче.', 'happy');
    } else if (mentorState.completed.includes(lesson.id)) {
      setBot('Вірно, тему вже пройдено.', 'cool');
    }
    tryCompleteLesson(lesson);
  } else {
    btnEl.classList.add('bad');
    explainEl.className = 'mentor-feedback bad';
    explainEl.textContent = '✗ Не зовсім так. Спробуй інший варіант або переглянь «1. Пояснення».';
    playMiss();
    setBot('Майже! Спробуй інший варіант.', 'sus');
  }
}

function runCodeIntoConsole(code, inputs, outEl) {
  const res = runConsolePython(code, inputs);
  if (!res.ok) {
    outEl.className = 'mentor-console error';
    outEl.textContent = `${res.error.type} (рядок ${res.error.line}): ${res.error.message}`;
    return res;
  }
  outEl.className = 'mentor-console';
  outEl.textContent = res.output.length ? res.output.join('\n') : '(програма завершилась без виводу print)';
  return res;
}

function selectLesson(id) {
  mentorState.activeId = id;
  saveMentorState();
  const lesson = getLesson(id);
  const done = mentorState.completed.includes(lesson.id);
  $('lessonBadge').textContent = `Тема ${lesson.num} з ${LESSONS.length}`;
  $('lessonTitle').textContent = lesson.title;
  $('lessonStatusBadge').textContent = done ? '✅ Пройдено' : '⬜ У процесі';
  setBot(lesson.botIntro, done ? 'cool' : 'idle');
  renderSidebar();
  renderTheory(lesson);
  renderDemo(lesson);
  renderPractice(lesson);
  setStage('theory');
}

function computeMentorSig(student, cls, doneIds) {
  const payload = `${student}|${cls}|${doneIds.slice().sort().join(',')}`;
  let h1 = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h1 ^= payload.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  return `KM7-${h1.toString(36).toUpperCase().padStart(6, '0').slice(0, 6)}`;
}

function openReportModal() {
  const active = getActiveStudent();
  if (active) {
    if (!$('mentorStudentName').value.trim()) $('mentorStudentName').value = active.name;
    if (!$('mentorStudentClass').value.trim()) $('mentorStudentClass').value = active.cls;
  }
  const doneSet = new Set(mentorState.completed);
  $('mentorReportCount').textContent = `${doneSet.size} / ${LESSONS.length}`;
  $('mentorReportCoins').textContent = `${doneSet.size * 2} 🪙`;
  $('mentorReportList').innerHTML = LESSONS.map((l) => (
    `<div class="chk-line">${doneSet.has(l.id) ? '✅' : '⬜'} ${l.num}. ${escapeHtml(l.shortTitle)}</div>`
  )).join('');

  const updateSig = () => {
    const st = $('mentorStudentName').value.trim() || 'Учень';
    const cl = $('mentorStudentClass').value.trim() || '7 клас';
    const sig = computeMentorSig(st, cl, mentorState.completed);
    $('mentorReportSigBox').innerHTML = `<div class="cert-sig-line">Код звіту: <strong class="cert-sig-code">#${escapeHtml(sig)}</strong></div>`;
  };
  updateSig();
  $('mentorStudentName').oninput = updateSig;
  $('mentorStudentClass').oninput = updateSig;
  $('mentorReportModal').classList.add('open');
}

// Events
document.querySelectorAll('.mentor-stage-btn').forEach((btn) => {
  btn.addEventListener('click', () => setStage(btn.dataset.stage));
});
$('toDemoBtn').addEventListener('click', () => setStage('demo'));
$('backToTheoryBtn').addEventListener('click', () => setStage('theory'));
$('toPracticeBtn').addEventListener('click', () => setStage('practice'));
$('backToDemoBtn').addEventListener('click', () => setStage('demo'));

$('runDemoBtn').addEventListener('click', () => {
  const lesson = getLesson();
  if (lesson.mode === 'tk') {
    demoTk.render();
    playSuccess();
    setBot('Вікно запущено! Спробуй кнопки подій над екраном або клікни по вікну.', 'happy');
  } else {
    const inputs = parseInputs($('demoInputsField').value);
    const res = runCodeIntoConsole(lesson.demoCode, inputs, $('demoConsole'));
    if (res.ok) playSuccess();
  }
});

$('practiceEditor').addEventListener('input', () => {
  const lesson = getLesson();
  mentorState.drafts[lesson.id] = $('practiceEditor').value;
  syncPracticeEditor();
  saveMentorState();
});
$('practiceEditor').addEventListener('scroll', () => {
  $('practiceHighlight').scrollTop = $('practiceEditor').scrollTop;
  $('practiceHighlight').scrollLeft = $('practiceEditor').scrollLeft;
});
$('practiceEditor').addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  const ed = $('practiceEditor');
  const s = ed.selectionStart;
  const end = ed.selectionEnd;
  ed.value = ed.value.slice(0, s) + '    ' + ed.value.slice(end);
  ed.selectionStart = ed.selectionEnd = s + 4;
  mentorState.drafts[getLesson().id] = ed.value;
  syncPracticeEditor();
  saveMentorState();
});

$('runPracticeBtn').addEventListener('click', () => {
  const lesson = getLesson();
  const code = $('practiceEditor').value;
  if (lesson.mode === 'tk') {
    practiceTk.render();
  } else {
    runCodeIntoConsole(code, parseInputs($('practiceInputsField').value), $('practiceConsole'));
  }
});

$('checkPracticeBtn').addEventListener('click', () => {
  const lesson = getLesson();
  const code = $('practiceEditor').value;
  if (lesson.mode === 'tk') {
    practiceTk.render();
  } else {
    runCodeIntoConsole(code, parseInputs($('practiceInputsField').value), $('practiceConsole'));
  }
  const checkRes = lesson.task.check(code);
  const fb = $('practiceFeedback');
  fb.className = `mentor-feedback ${checkRes.ok ? 'ok' : 'bad'}`;
  fb.textContent = checkRes.feedback;
  if (checkRes.ok) {
    if (!mentorState.taskDone.includes(lesson.id)) {
      mentorState.taskDone.push(lesson.id);
      saveMentorState();
    }
    $('taskDoneBadge').textContent = '✅ Виконано';
    playSuccess();
    setBot(checkRes.feedback, 'happy');
    tryCompleteLesson(lesson);
  } else {
    playMiss();
    setBot(checkRes.feedback, 'sus');
  }
});

$('hintPracticeBtn').addEventListener('click', () => {
  const lesson = getLesson();
  setBot(`Підказка: ${lesson.task.hint}`, 'cool');
});

$('resetPracticeBtn').addEventListener('click', () => {
  const lesson = getLesson();
  delete mentorState.drafts[lesson.id];
  $('practiceEditor').value = lesson.task.starterCode;
  syncPracticeEditor();
  saveMentorState();
  if (lesson.mode === 'tk') practiceTk.render();
  setBot('Код скинуто до початкового стану.', 'idle');
});

$('nextLessonBtn').addEventListener('click', () => {
  const idx = LESSONS.findIndex((l) => l.id === mentorState.activeId);
  if (idx >= LESSONS.length - 1) {
    window.location.href = './grade7.html';
    return;
  }
  selectLesson(LESSONS[idx + 1].id);
});

$('mentorReportBtn').addEventListener('click', openReportModal);
$('closeReportModalBtn').addEventListener('click', () => $('mentorReportModal').classList.remove('open'));
$('mentorReportModal').addEventListener('click', (e) => {
  if (e.target === $('mentorReportModal')) $('mentorReportModal').classList.remove('open');
});
$('copyMentorReportBtn').addEventListener('click', async () => {
  const st = $('mentorStudentName').value.trim() || 'Учень';
  const cl = $('mentorStudentClass').value.trim() || '7 клас';
  const doneSet = new Set(mentorState.completed);
  const sig = computeMentorSig(st, cl, mentorState.completed);
  const text = [
    `Ментор-кімната Байта (7 клас, Python)`,
    `Учень: ${st} (${cl})`,
    `Пройдено тем: ${doneSet.size} / ${LESSONS.length}`,
    ...LESSONS.map((l) => `  ${doneSet.has(l.id) ? '[+]' : '[ ]'} ${l.num}. ${l.shortTitle}`),
    `Код звіту: #${sig}`
  ].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    $('copyMentorReportBtn').textContent = '✓ Скопійовано!';
    setTimeout(() => { $('copyMentorReportBtn').textContent = 'Скопіювати звіт для Google Classroom'; }, 2000);
  } catch {
    // Ignore clipboard fallback error
  }
});

initWinterMode('winterBtn');
selectLesson(mentorState.activeId);
