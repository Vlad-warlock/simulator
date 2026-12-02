import { escapeHtml } from './utils.js';

const MEME_CATALOG = {
  fire: {
    src: './assets/memes/meme-this-is-fine.jpg',
    top: 'КОЛИ ВСТАВИВ СМІТТЯ В ПРОД',
    bottom: 'ТА НОРМАЛЬНО 🔥 (-2 БАЛИ)'
  },
  huh: {
    src: './assets/memes/meme-huh-cat.jpg',
    top: 'ХТОСЬ СТЕР ПІВ КОДУ...',
    bottom: 'А ДЕ МОЯ ФОРМА?!'
  },
  stonks: {
    src: './assets/memes/meme-stonks.jpg',
    top: 'НАФАРМИВ МОНЕТ НА МАКСИМУМ',
    bottom: 'STONKS 📈 МОНЕТИ ПІШЛИ!'
  },
  gigachad: {
    src: './assets/memes/meme-gigachad.jpg',
    top: 'ЗІБРАВ ФОРМУ + API НБУ',
    bottom: '12 ІЗ 12 БАЛІВ · ГІГАЧАД 🕶️'
  },
  skeleton: {
    src: './assets/memes/meme-skeleton.jpg',
    top: 'Я ЧЕКАЮ, ПОКИ ТИ',
    bottom: 'ЗНАЙДЕШ БАГ У КОДІ 💀'
  },
  boom: {
    src: './assets/memes/meme-sad-mort.jpg',
    top: 'НАТРАПИВ НА БОМБУ 404',
    bottom: 'МІНУС МОНЕТА Й КОМБО 💥'
  },
  blep: {
    src: './assets/memes/meme-blep-cat.jpg',
    top: 'ТИЦНУВ У БАЙТА, А ВІН ТОБІ:',
    bottom: 'БЕЕЕ 😛 ЛОВИ КОД НАЗАД!'
  },
  thinking: {
    src: './assets/memes/meme-thinking-cat.jpg',
    top: 'НАПРУЖЕНО ДУМАЮ, ДЕ ЗАБУВ',
    bottom: 'ОДНУ КРАПКУ З КОМОЮ 🤔'
  },
  pain: {
    src: './assets/memes/meme-crying-pain.jpg',
    top: '0 МОНЕТ НА БАЛАНСІ...',
    bottom: 'ЧАС ІТИ НА ФАРМ МОНЕТ 😭'
  },
  watching: {
    src: './assets/memes/meme-cat-watching.jpg',
    top: 'БАЙТ ЗАВЖДИ ДИВИТЬСЯ, ЯК ТИ',
    bottom: 'КОДИШ БЕЗ ПЕРЕВІРКИ 👀'
  },
  gosling: {
    src: './assets/memes/meme-gosling.jpg',
    top: 'Я ПІСЛЯ ТРЬОХ СПРОБ',
    bottom: 'ЗРОЗУМІТИ, ЧОМУ НЕ ПРАЦЮЄ JS 🕶️'
  },
  nervous: {
    src: './assets/memes/meme-nervous-dog.jpg',
    top: 'СТЕР ПІВ ФАЙЛУ Й РОБЛЮ ВИГЛЯД',
    bottom: 'ЩО ТАК І БУЛО ЗАДУМАНО 😬'
  },
  spongebob: {
    src: './assets/memes/meme-evil-spongebob.jpg',
    top: 'ОПА, ВСТАВИВ СМІТТЯ В ПРОД?!',
    bottom: 'ЗЛОВІСНИЙ СМІХ БАЙТА 😈'
  },
  mort: {
    src: './assets/memes/meme-sad-mort.jpg',
    top: 'МОНЕТ НЕМА, НАСТРІЙ НА НУЛІ...',
    bottom: 'ІДИ У ФАРМ АБО ВІКТОРИНУ 🥺'
  },
  rainbow: {
    src: './assets/memes/meme-rainbow-cat.jpg',
    top: 'КОЛИ ЗАПРАЦЮВАЛО З ПЕРШОГО РАЗУ',
    bottom: 'ЧИСТИЙ КАЙФ 🌈✨'
  },
  shocked: {
    src: './assets/memes/meme-shocked-cats.jpg',
    top: 'ЗНЕСЛО ПІВ КОДУ ОДНИМ РУХОМ',
    bottom: 'ХТО ЦЕ НАРОБИВ?! 😱'
  }
};

const CHAOS_POOL = [
  'huh',
  'skeleton',
  'stonks',
  'fire',
  'blep',
  'thinking',
  'watching',
  'gosling',
  'nervous',
  'spongebob',
  'rainbow',
  'shocked'
];

let overlayEl = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement('div');
  overlayEl.className = 'meme-fullscreen';
  overlayEl.setAttribute('role', 'dialog');
  overlayEl.setAttribute('aria-label', 'Мем від Байта');
  overlayEl.addEventListener('click', hideFullscreenMeme);
  document.body.appendChild(overlayEl);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideFullscreenMeme();
  });
  return overlayEl;
}

export function hideFullscreenMeme() {
  if (overlayEl) overlayEl.classList.remove('open');
}

export function showFullscreenMeme(key) {
  const meme = MEME_CATALOG[key] || MEME_CATALOG.huh;
  const el = ensureOverlay();

  el.innerHTML = `
    <div class="meme-stage">
      <div class="meme-cap meme-top">${escapeHtml(meme.top)}</div>
      <img class="meme-pic" src="${meme.src}" alt="${escapeHtml(meme.bottom)}">
      <div class="meme-cap meme-bottom">${escapeHtml(meme.bottom)}</div>
      <div class="meme-skip">Клікни або натисни Esc, щоб закрити</div>
    </div>
  `;
  el.classList.add('open');
}

export function showMemeFromPool(keys) {
  const pool = Array.isArray(keys) && keys.length ? keys : CHAOS_POOL;
  const key = pool[Math.floor(Math.random() * pool.length)];
  showFullscreenMeme(key);
}

export function showRandomChaosMeme() {
  showMemeFromPool(CHAOS_POOL);
}
