import { escapeHtml } from './utils.js';
import { playCoin, playMiss, playSuccess } from './sound.js';
import { unlockAchievement } from './achievements.js';
import { spawnSparks } from './fx.js';
import { QUESTIONS } from './quiz-questions.js';

const STORAGE_KEY = 'kod_avtomat_quiz_v1';

function formatText(str) {
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code>$1</code>');
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadSolvedIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function createQuizModal({
  onReward,
  onCorrect,
  onWrong,
  questions = QUESTIONS,
  storageKey = STORAGE_KEY
}) {
  const modalEl = document.getElementById('quizModal');
  const progressEl = document.getElementById('quizProgress');
  const streakEl = document.getElementById('quizStreak');
  const topicEl = document.getElementById('quizTopic');
  const questionEl = document.getElementById('quizQuestion');
  const optionsEl = document.getElementById('quizOptions');
  const explainEl = document.getElementById('quizExplain');
  const nextBtn = document.getElementById('quizNextBtn');
  const doneBoxEl = document.getElementById('quizDoneBox');
  const doneTitleEl = document.getElementById('quizDoneTitle');
  const cardEl = document.getElementById('quizCard');
  const practiceBtn = document.getElementById('quizPracticeBtn');

  const solvedIds = (() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  })();
  let queue = [];
  let currentQ = null;
  let answered = false;
  let practiceMode = false;
  let streak = 0;

  function saveSolved() {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...solvedIds]));
    } catch {
      // Ignore storage quota errors
    }
  }

  function refillQueue() {
    const unsolved = questions.filter((q) => !solvedIds.has(q.id));
    queue = unsolved.length ? shuffle(unsolved) : (practiceMode ? shuffle(questions) : []);
  }

  function updateHeaderStats() {
    progressEl.textContent = `${solvedIds.size} / ${questions.length}`;
    streakEl.textContent = streak > 0 ? `🔥 Серія: ${streak}` : 'Серія: 0';
  }

  function renderNextQuestion() {
    answered = false;
    explainEl.classList.add('hidden');
    explainEl.textContent = '';
    nextBtn.classList.add('hidden');
    updateHeaderStats();

    if (queue.length === 0) {
      refillQueue();
    }

    if (queue.length === 0) {
      if (doneTitleEl) doneTitleEl.textContent = `Усі ${questions.length} питань пройдено!`;
      cardEl.classList.add('hidden');
      doneBoxEl.classList.remove('hidden');
      return;
    }

    doneBoxEl.classList.add('hidden');
    cardEl.classList.remove('hidden');
    currentQ = queue.shift();

    const isReplay = solvedIds.has(currentQ.id);
    topicEl.textContent = isReplay ? `${currentQ.topic} · Тренування` : currentQ.topic;
    questionEl.innerHTML = formatText(currentQ.q);

    optionsEl.innerHTML = currentQ.options.map((opt, idx) => (
      `<button class="quiz-option" type="button" data-idx="${idx}">${formatText(opt)}</button>`
    )).join('');

    optionsEl.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => handleAnswer(Number(btn.dataset.idx), btn));
    });
  }

  function handleAnswer(idx, btnEl) {
    if (answered || !currentQ) return;
    answered = true;

    const buttons = optionsEl.querySelectorAll('.quiz-option');
    buttons.forEach((b) => { b.disabled = true; });
    buttons[currentQ.answer]?.classList.add('correct');

    const isRight = idx === currentQ.answer;
    if (isRight) {
      const firstSolve = !solvedIds.has(currentQ.id);
      streak += 1;
      if (firstSolve) {
        solvedIds.add(currentQ.id);
        saveSolved();
        const bonus = streak > 0 && streak % 3 === 0 ? 1 : 0;
        const reward = 1 + bonus;
        onReward?.(reward);
        playCoin();
        const r = btnEl.getBoundingClientRect();
        spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#f59e0b', 14);
        if (bonus) playSuccess();
        explainEl.innerHTML = bonus
          ? `<strong>🔥 Серія ${streak} підряд! +${reward} 🪙</strong><br>${formatText(currentQ.explain)}`
          : `<strong>✓ Правильно! +1 🪙</strong><br>${formatText(currentQ.explain)}`;
        onCorrect?.({ reward, streak, solvedCount: solvedIds.size });
      } else {
        playCoin();
        explainEl.innerHTML = `<strong>✓ Правильно (тренування)</strong><br>${formatText(currentQ.explain)}`;
      }
      if (solvedIds.size >= 5 || streak >= 3) {
        unlockAchievement('quiz_master');
      }
    } else {
      btnEl.classList.add('wrong');
      streak = 0;
      playMiss();
      // Push missed question back near the end of the queue for retry
      if (!solvedIds.has(currentQ.id) || practiceMode) {
        queue.push(currentQ);
      }
      explainEl.innerHTML = `<strong>✗ Не зовсім так.</strong> ${formatText(currentQ.explain)}`;
      onWrong?.();
    }

    explainEl.classList.remove('hidden');
    nextBtn.classList.remove('hidden');
    updateHeaderStats();
  }

  nextBtn.addEventListener('click', renderNextQuestion);
  practiceBtn.addEventListener('click', () => {
    practiceMode = true;
    queue = shuffle(questions);
    renderNextQuestion();
  });

  function open() {
    practiceMode = solvedIds.size >= questions.length ? practiceMode : false;
    if (!currentQ || answered) {
      renderNextQuestion();
    } else {
      updateHeaderStats();
    }
    modalEl.classList.add('open');
  }

  function close() {
    modalEl.classList.remove('open');
  }

  return {
    open,
    close,
    getSolvedCount: () => solvedIds.size
  };
}
