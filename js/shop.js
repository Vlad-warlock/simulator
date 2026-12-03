import { escapeHtml } from './utils.js';
import { setBotModel, setBotTrailEnabled } from './bot.js';
import { setTrailStyle } from './bot-antics.js';
import { setSoundPack, playShopBuy, playSoundPackPreview, playMiss } from './sound.js';
import { unlockAchievement } from './achievements.js';
import { spawnConfetti, spawnSparks } from './fx.js';

const STORAGE_KEY = 'kod_avtomat_shop_v1';

const TABS = [
  { id: 'model', label: '🤖 Моделі бота' },
  { id: 'theme', label: '🎨 Теми сайту' },
  { id: 'trail', label: '✨ Слід польоту' },
  { id: 'sound', label: '🔊 Звуки' }
];

export const SHOP_CATALOG = {
  model: [
    {
      id: 'byte_classic',
      name: 'Байт Класичний',
      desc: 'Базовий бот із 6 емоціями',
      price: 0,
      rarity: 'База',
      previewImg: './assets/bot-idle.png'
    },
    {
      id: 'byte_neon',
      name: 'Неон-Байт',
      desc: 'Бот із рожево-неоновим фільтром (6 емоцій)',
      price: 10,
      rarity: 'Рідкісний',
      previewImg: './assets/bot-cool.png',
      previewClass: 'skin-neon'
    },
    {
      id: 'cat',
      name: 'Кібер-Кіт',
      desc: 'Кіт у навушниках зі світними очима',
      price: 16,
      rarity: 'Рідкісний',
      previewImg: './assets/bot-cat.png'
    },
    {
      id: 'crt',
      name: 'Ретро-CRT',
      desc: 'Старий пузатий монітор зі смайлом',
      price: 18,
      rarity: 'Епічний',
      previewImg: './assets/bot-crt.svg'
    },
    {
      id: 'ghost',
      name: 'Привид',
      desc: 'Напівпрозорий бот у неонових окулярах',
      price: 20,
      rarity: 'Епічний',
      previewImg: './assets/bot-ghost.png'
    },
    {
      id: 'byte_gold',
      name: 'Золотий Байт',
      desc: 'Золотий корпус із короною зверху',
      price: 24,
      rarity: 'Епічний',
      previewImg: './assets/bot-happy.png',
      previewClass: 'skin-gold'
    },
    {
      id: 'goose',
      name: 'Кібер-Гусак',
      desc: 'Гусак-бешкетник у темних окулярах',
      price: 30,
      rarity: 'Легендарний',
      previewImg: './assets/bot-goose.png'
    }
  ],
  theme: [
    {
      id: 'default',
      name: 'Космос',
      desc: 'Стандартна темна палітра сайту',
      price: 0,
      rarity: 'База',
      swatches: ['#090e1a', '#101828', '#22d3ee']
    },
    {
      id: 'matrix',
      name: 'Матриця',
      desc: 'Зелений екран у стилі термінала',
      price: 12,
      rarity: 'Рідкісний',
      swatches: ['#040d07', '#0a1f10', '#22c55e']
    },
    {
      id: 'cyberpunk',
      name: 'Кіберпанк',
      desc: 'Рожевий неон, фіолетовий фон і яскраві рамки',
      price: 16,
      rarity: 'Епічний',
      swatches: ['#110720', '#1d0d36', '#ec4899']
    },
    {
      id: 'amber',
      name: 'Ретро-Бурштин',
      desc: 'Теплий жовтогарячий екран, як на старих моніторах',
      price: 18,
      rarity: 'Епічний',
      swatches: ['#140e07', '#23180c', '#f59e0b']
    },
    {
      id: 'gold_vip',
      name: 'Золотий VIP',
      desc: 'Чорно-золота тема для тих, хто зібрав монет',
      price: 26,
      rarity: 'Легендарний',
      swatches: ['#0d0b08', '#1c170f', '#eab308']
    }
  ],
  trail: [
    {
      id: 'default',
      name: 'Біти 01',
      desc: 'Звичайний слід із нулів та одиниць у ривку',
      price: 0,
      rarity: 'База',
      icon: '01'
    },
    {
      id: 'matrix',
      name: 'Матричний потік',
      desc: 'Постійний зелений слід із коду під час польоту',
      price: 10,
      rarity: 'Рідкісний',
      icon: '🟩'
    },
    {
      id: 'fire',
      name: 'Вогняний слід',
      desc: 'Вогники й іскри за ботом',
      price: 14,
      rarity: 'Рідкісний',
      icon: '🔥'
    },
    {
      id: 'rainbow',
      name: 'Райдужний неон',
      desc: 'Різнокольорові зірочки під час польоту',
      price: 16,
      rarity: 'Епічний',
      icon: '🌈'
    },
    {
      id: 'stars',
      name: 'Золоті зірки',
      desc: 'Жовті зірочки за кожним рухом бота',
      price: 20,
      rarity: 'Епічний',
      icon: '✨'
    }
  ],
  sound: [
    {
      id: 'default',
      name: 'Стандарт',
      desc: 'Звичайні чисті звуки кнопок і монет',
      price: 0,
      rarity: 'База',
      icon: '🎹'
    },
    {
      id: 'chiptune',
      name: '8-біт Аркада',
      desc: 'Ретро-звуки як на старій приставці',
      price: 10,
      rarity: 'Рідкісний',
      icon: '👾'
    },
    {
      id: 'mech',
      name: 'Механічна клава',
      desc: 'Короткі кліки як на механічній клавіатурі',
      price: 12,
      rarity: 'Рідкісний',
      icon: '⌨️'
    },
    {
      id: 'scifi',
      name: 'Кібер-Лазер',
      desc: 'Космічні писки й лазерні ефекти',
      price: 16,
      rarity: 'Епічний',
      icon: '🛸'
    }
  ]
};

function defaultShopState() {
  return {
    owned: {
      model: ['byte_classic'],
      theme: ['default'],
      trail: ['default'],
      sound: ['default']
    },
    equipped: {
      model: 'byte_classic',
      theme: 'default',
      trail: 'default',
      sound: 'default'
    }
  };
}

function loadShopState() {
  const base = defaultShopState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    for (const cat of Object.keys(base.owned)) {
      if (Array.isArray(parsed?.owned?.[cat])) {
        base.owned[cat] = [...new Set([base.owned[cat][0], ...parsed.owned[cat]])];
      }
      if (typeof parsed?.equipped?.[cat] === 'string' && base.owned[cat].includes(parsed.equipped[cat])) {
        base.equipped[cat] = parsed.equipped[cat];
      }
    }
  } catch {
    // Fallback to default state
  }
  return base;
}

export function createShopModal({ getCoins, spendCoins, onBuy }) {
  const modalEl = document.getElementById('shopModal');
  const tabsEl = document.getElementById('shopTabs');
  const gridEl = document.getElementById('shopGrid');
  const balanceEl = document.getElementById('shopBalance');

  const shopState = loadShopState();
  let activeTab = 'model';

  function saveShop() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shopState));
    } catch {
      // Ignore storage quota errors
    }
  }

  function applyEquipped() {
    const { theme, model, trail, sound } = shopState.equipped;
    if (theme && theme !== 'default') {
      document.documentElement.dataset.theme = theme;
    } else {
      delete document.documentElement.dataset.theme;
    }
    setBotModel(model || 'byte_classic');
    setTrailStyle(trail || 'default');
    setBotTrailEnabled(Boolean(trail && trail !== 'default'));
    setSoundPack(sound || 'default');
  }

  function renderPreview(cat, item) {
    if (cat === 'model') {
      const extraCls = item.previewClass ? ` ${item.previewClass}` : '';
      return `<div class="shop-preview shop-preview-bot${extraCls}"><img src="${escapeHtml(item.previewImg)}" alt="${escapeHtml(item.name)}"></div>`;
    }
    if (cat === 'theme') {
      const dots = item.swatches.map((hex) => `<span class="shop-swatch" style="background:${escapeHtml(hex)}"></span>`).join('');
      return `<div class="shop-preview shop-preview-swatches">${dots}</div>`;
    }
    return `<div class="shop-preview shop-preview-icon">${escapeHtml(item.icon)}</div>`;
  }

  const RARITY_KEYS = {
    'База': 'base',
    'Рідкісний': 'rare',
    'Епічний': 'epic',
    'Легендарний': 'legendary'
  };

  function renderVisual(cat, item) {
    if (cat === 'trail') {
      if (item.id === 'default') {
        return `<div class="shop-visual shop-visual-trail trail-default" aria-hidden="true"><span>0101 1011 0010 1101</span></div>`;
      }
      if (item.id === 'matrix') {
        return `<div class="shop-visual shop-visual-trail trail-matrix" aria-hidden="true"><span>01 10 110 01 101 001 11</span></div>`;
      }
      if (item.id === 'fire') {
        return `
          <div class="shop-visual shop-visual-trail trail-fire" aria-hidden="true">
            <svg viewBox="0 0 220 38" preserveAspectRatio="none">
              <defs>
                <linearGradient id="tg-fire" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#f97316" stop-opacity="0.15"/>
                  <stop offset="55%" stop-color="#fb923c" stop-opacity="0.9"/>
                  <stop offset="100%" stop-color="#fde047"/>
                </linearGradient>
              </defs>
              <path d="M6 28 Q 65 26, 118 19 T 212 10" fill="none" stroke="url(#tg-fire)" stroke-width="5" stroke-linecap="round"/>
              <circle cx="92" cy="14" r="2" fill="#fde047"/><circle cx="148" cy="24" r="1.8" fill="#fb923c"/><circle cx="182" cy="11" r="2.2" fill="#fef08a"/>
            </svg>
          </div>`;
      }
      if (item.id === 'rainbow') {
        return `
          <div class="shop-visual shop-visual-trail trail-rainbow" aria-hidden="true">
            <svg viewBox="0 0 220 38" preserveAspectRatio="none">
              <defs>
                <linearGradient id="tg-rainbow" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#22d3ee"/><stop offset="35%" stop-color="#a855f7"/>
                  <stop offset="70%" stop-color="#ec4899"/><stop offset="100%" stop-color="#facc15"/>
                </linearGradient>
              </defs>
              <path d="M6 29 C 60 28, 120 10, 212 11" fill="none" stroke="url(#tg-rainbow)" stroke-width="5.5" stroke-linecap="round"/>
              <path d="M12 33 C 70 31, 130 16, 212 17" fill="none" stroke="url(#tg-rainbow)" stroke-width="2" stroke-opacity="0.55" stroke-linecap="round"/>
            </svg>
          </div>`;
      }
      if (item.id === 'stars') {
        return `
          <div class="shop-visual shop-visual-trail trail-stars" aria-hidden="true">
            <svg viewBox="0 0 220 38" preserveAspectRatio="none">
              <path d="M10 27 Q 95 24, 210 12" fill="none" stroke="#eab308" stroke-width="2" stroke-dasharray="4 5" stroke-opacity="0.65"/>
              <circle cx="38" cy="24" r="2.2" fill="#fde047"/><circle cx="88" cy="19" r="2.8" fill="#facc15"/>
              <circle cx="136" cy="15" r="2" fill="#fef08a"/><circle cx="184" cy="12" r="3" fill="#fde047"/>
            </svg>
          </div>`;
      }
    }

    if (cat === 'sound') {
      const palettes = {
        default: ['#22d3ee', '#38bdf8', 'M4 19 L28 19 L38 11 L48 27 L58 9 L70 29 L82 14 L94 24 L108 19 L126 19 L136 10 L148 28 L160 13 L172 25 L186 19 L216 19'],
        chiptune: ['#22d3ee', '#e879f9', 'M4 22 H26 V10 H44 V28 H62 V8 H80 V28 H98 V13 H116 V25 H134 V9 H152 V27 H170 V14 H188 V22 H216'],
        mech: ['#34d399', '#22d3ee', 'M4 19 H34 L38 7 L42 31 L46 19 H84 L88 6 L92 32 L96 19 H138 L142 8 L146 30 L150 19 H186 L190 11 L194 27 L198 19 H216'],
        scifi: ['#a855f7', '#22d3ee', 'M4 19 Q24 6 44 19 T84 19 T124 19 T164 19 T204 19 L216 19']
      };
      const [c1, c2, path] = palettes[item.id] || palettes.default;
      const gid = `wg-${escapeHtml(item.id)}`;
      return `
        <div class="shop-visual shop-visual-wave" aria-hidden="true">
          <svg viewBox="0 0 220 38" preserveAspectRatio="none">
            <defs>
              <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
              </linearGradient>
            </defs>
            <path d="${path}" fill="none" stroke="url(#${gid})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>`;
    }

    return '';
  }

  function handleAction(cat, item, btnEl) {
    const isOwned = shopState.owned[cat].includes(item.id);
    if (isOwned) {
      shopState.equipped[cat] = item.id;
      saveShop();
      applyEquipped();
      if (cat === 'sound') playSoundPackPreview(item.id);
      render();
      return;
    }

    const coins = getCoins();
    if (coins < item.price) {
      playMiss();
      btnEl.classList.add('shake-no');
      setTimeout(() => btnEl.classList.remove('shake-no'), 380);
      return;
    }

    spendCoins(item.price);
    shopState.owned[cat].push(item.id);
    shopState.equipped[cat] = item.id;
    saveShop();
    applyEquipped();
    playShopBuy();

    const r = btnEl.getBoundingClientRect();
    spawnSparks(r.left + r.width / 2, r.top + r.height / 2, '#f59e0b', 16);
    if (item.id === 'goose' || item.price >= 24) {
      spawnConfetti();
    }

    unlockAchievement('shopaholic');
    if (item.id === 'goose') unlockAchievement('goose_lord');
    onBuy?.(cat, item);
    render();
  }

  function render() {
    const coins = getCoins();
    balanceEl.textContent = `${coins} 🪙`;

    tabsEl.innerHTML = TABS.map((t) => (
      `<button class="shop-tab${t.id === activeTab ? ' active' : ''}" type="button" data-shop-tab="${t.id}">${escapeHtml(t.label)}</button>`
    )).join('');

    tabsEl.querySelectorAll('.shop-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.shopTab;
        render();
      });
    });

    const items = SHOP_CATALOG[activeTab] || [];
    const ownedList = shopState.owned[activeTab];
    const equippedId = shopState.equipped[activeTab];

    gridEl.innerHTML = items.map((item) => {
      const isOwned = ownedList.includes(item.id);
      const isEquipped = equippedId === item.id;
      const canAfford = coins >= item.price;

      let actionBtn;
      if (isEquipped) {
        actionBtn = `<button class="shop-action-btn equipped" type="button" disabled>✓ Обрано</button>`;
      } else if (isOwned) {
        actionBtn = `<button class="shop-action-btn equip" type="button" data-item-id="${escapeHtml(item.id)}">Одягнути</button>`;
      } else {
        actionBtn = `<button class="shop-action-btn buy${canAfford ? '' : ' locked'}" type="button" data-item-id="${escapeHtml(item.id)}">Купити · ${item.price} 🪙</button>`;
      }

      const testBtn = activeTab === 'sound'
        ? `<button class="btn-ghost shop-test-btn" type="button" data-sound-test="${escapeHtml(item.id)}" title="Прослухати">🔊 Тест</button>`
        : '';

      const rarityKey = RARITY_KEYS[item.rarity] || 'base';
      const visualHtml = renderVisual(activeTab, item);

      return `
        <div class="shop-card${isEquipped ? ' is-equipped' : ''}" data-rarity="${rarityKey}">
          <div class="shop-card-top">
            ${renderPreview(activeTab, item)}
            <span class="shop-rarity">${escapeHtml(item.rarity)}</span>
          </div>
          ${visualHtml}
          <div class="shop-card-name">${escapeHtml(item.name)}</div>
          <div class="shop-card-desc">${escapeHtml(item.desc)}</div>
          <div class="shop-card-foot">
            ${testBtn}
            ${actionBtn}
          </div>
        </div>
      `;
    }).join('');

    gridEl.querySelectorAll('.shop-action-btn[data-item-id]').forEach((btn) => {
      const item = items.find((i) => i.id === btn.dataset.itemId);
      if (item) btn.addEventListener('click', () => handleAction(activeTab, item, btn));
    });

    gridEl.querySelectorAll('[data-sound-test]').forEach((btn) => {
      btn.addEventListener('click', () => playSoundPackPreview(btn.dataset.soundTest));
    });
  }

  function open() {
    render();
    modalEl.classList.add('open');
  }

  function close() {
    modalEl.classList.remove('open');
  }

  return {
    open,
    close,
    applyEquipped,
    getEquipped: () => ({ ...shopState.equipped })
  };
}
