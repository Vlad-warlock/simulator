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
      previewImg: './assets/bot-cat.svg'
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
      previewImg: './assets/bot-goose.svg'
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

      return `
        <div class="shop-card${isEquipped ? ' is-equipped' : ''}">
          <div class="shop-card-top">
            ${renderPreview(activeTab, item)}
            <span class="shop-rarity">${escapeHtml(item.rarity)}</span>
          </div>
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
