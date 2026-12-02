import { escapeHtml } from './utils.js';
import { playSuccess } from './sound.js';

const STORAGE_KEY = 'kod_avtomat_achievements_v1';

export const ACHIEVEMENTS = {
  clean_code: {
    icon: '🧹',
    title: 'Чистий код',
    desc: 'Викинув сміттєвий блок у смітник'
  },
  mole_sniper: {
    icon: '🎯',
    title: 'Снайпер кротів',
    desc: 'Набив комбо x4 у «Бий крота»'
  },
  clean_pipeline: {
    icon: '🌧️',
    title: 'Без жодного бага',
    desc: 'Зібрав 4 монети в «Код-Дощі» і не спіймав жодного бага'
  },
  goose_catcher: {
    icon: '🪿',
    title: 'Спіймав злодія',
    desc: 'Відібрав у Байта вкрадену монетку'
  },
  no_hints_pro: {
    icon: '🧠',
    title: 'Без підказок',
    desc: 'Набрав 12/12, не купивши жодної підказки'
  },
  gigachad_12: {
    icon: '🕶️',
    title: 'Гігачад 12/12',
    desc: 'Зібрав усю форму на 12 балів'
  },
  quiz_master: {
    icon: '🧠',
    title: 'Знавець теорії',
    desc: 'Відповів правильно на 5 питань або зібрав серію x3'
  },
  shopaholic: {
    icon: '🛍️',
    title: 'Модний кодер',
    desc: 'Купив перший апгрейд у магазині'
  },
  goose_lord: {
    icon: '🪿',
    title: 'Король гусаків',
    desc: 'Придбав Кібер-Гусака в магазині'
  }
};

function loadUnlocked() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

const unlocked = loadUnlocked();
let toastStack = null;

function ensureToastStack() {
  if (toastStack) return toastStack;
  toastStack = document.createElement('div');
  toastStack.className = 'ach-stack';
  document.body.appendChild(toastStack);
  return toastStack;
}

export function unlockAchievement(id) {
  const item = ACHIEVEMENTS[id];
  if (!item || unlocked.has(id)) return false;

  unlocked.add(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
  } catch {
    // Ignore storage errors
  }

  playSuccess();
  const stack = ensureToastStack();
  const toast = document.createElement('div');
  toast.className = 'ach-toast';
  toast.innerHTML = `
    <span class="ach-icon">${escapeHtml(item.icon)}</span>
    <div>
      <div class="ach-kicker">Нова ачівка!</div>
      <div class="ach-title">${escapeHtml(item.title)}</div>
      <div class="ach-desc">${escapeHtml(item.desc)}</div>
    </div>
  `;
  stack.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 3600);
  return true;
}

export function getUnlockedAchievements() {
  return [...unlocked].map((id) => ACHIEVEMENTS[id]).filter(Boolean);
}
