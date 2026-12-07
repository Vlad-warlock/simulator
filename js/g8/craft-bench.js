import { escapeHtml } from '../utils.js';
import { playCoin, playTick, playMiss } from '../sound.js';
import { spawnSparks } from '../fx.js';

export function createCraftBench({
  inventoryEl,
  slotsEl,
  outputEl,
  feedbackEl,
  craftBtn,
  recipeTabsEl,
  recipeHintEl,
  clearBtn,
  onCraftCode,
  onByteReact
}) {
  let inventory = [];
  let recipes = [];
  let trapHints = {};
  let activeRecipeIdx = 0;
  let slots = [null, null, null];
  let craftedIds = new Set();

  function getUsedCount(itemId) {
    return slots.filter((id) => id === itemId).length;
  }

  function getItemById(itemId) {
    return inventory.find((it) => it.id === itemId) || null;
  }

  function isMatch() {
    const recipe = recipes[activeRecipeIdx];
    if (!recipe) return false;
    return recipe.slots.every((expectedId, idx) => slots[idx] === expectedId);
  }

  function diagnoseMismatch() {
    const recipe = recipes[activeRecipeIdx];
    if (!recipe) return '';
    if (slots.some((s) => s === null)) return 'Заповни всі 3 слоти верстака з інвентарю.';
    if (isMatch()) return 'Комбінація вірна! Натискай «Скрафтити».';

    for (const id of slots) {
      if (trapHints[id]) return trapHints[id];
    }
    const expectedSet = new Set(recipe.slots);
    const hasForeign = slots.some((id) => !expectedSet.has(id));
    if (hasForeign) {
      return 'Один із блоків не підходить до цього кроку. Перечитай підказку рецепту вгорі.';
    }
    return 'Усі блоки правильні, але переплутано порядок! Постав їх у слотах 1 → 2 → 3 зліва направо.';
  }

  function renderRecipeTabs() {
    recipeTabsEl.innerHTML = recipes.map((r, idx) => {
      const active = idx === activeRecipeIdx ? 'active' : '';
      const done = craftedIds.has(r.id) ? 'done' : '';
      return `<button type="button" class="craft-tab ${active} ${done}" data-idx="${idx}">${idx + 1}. ${escapeHtml(r.title)}${craftedIds.has(r.id) ? ' ✓' : ''}</button>`;
    }).join('');

    recipeTabsEl.querySelectorAll('.craft-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRecipeIdx = Number(btn.dataset.idx);
        slots = [null, null, null];
        playTick();
        renderAll();
      });
    });

    const cur = recipes[activeRecipeIdx];
    if (recipeHintEl) {
      recipeHintEl.textContent = cur ? cur.targetHint : 'Усі рецепти зібрано!';
    }
  }

  function renderInventory() {
    inventoryEl.innerHTML = inventory.map((item) => {
      const remaining = Math.max(0, item.count - getUsedCount(item.id));
      const disabled = remaining === 0 ? 'disabled' : '';
      return `
        <button type="button" class="inv-tile cat-${escapeHtml(item.category)}" data-item-id="${escapeHtml(item.id)}" ${disabled}>
          <span class="inv-badge">×${remaining}</span>
          <span class="inv-label">${escapeHtml(item.label)}</span>
        </button>
      `;
    }).join('');

    inventoryEl.querySelectorAll('.inv-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.itemId;
        const emptyIdx = slots.findIndex((s) => s === null);
        if (emptyIdx === -1) {
          playMiss();
          return;
        }
        slots[emptyIdx] = id;
        playTick();
        renderAll();
      });
    });
  }

  function renderSlotsAndOutput() {
    slotsEl.innerHTML = slots.map((itemId, idx) => {
      const item = itemId ? getItemById(itemId) : null;
      const cls = item ? `craft-slot filled cat-${escapeHtml(item.category)}` : 'craft-slot';
      const label = item ? escapeHtml(item.label) : 'Порожньо';
      const connector = idx < 2 ? '<span class="slot-link" aria-hidden="true"></span>' : '';
      return `
        <button type="button" class="${cls}" data-slot-idx="${idx}" title="${item ? 'Натисни, щоб повернути в інвентар' : 'Обери блок з інвентарю'}">
          <span class="slot-num">${idx + 1}</span>
          <span class="slot-text">${label}</span>
        </button>${connector}
      `;
    }).join('');

    slotsEl.querySelectorAll('.craft-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.slotIdx);
        if (slots[idx] !== null) {
          slots[idx] = null;
          playTick();
          renderAll();
        }
      });
    });

    const matched = isMatch();
    const allFilled = slots.every((s) => s !== null);
    const recipe = recipes[activeRecipeIdx];
    const assembled = slots.map((id) => getItemById(id)?.label || '___').join(' ');

    outputEl.classList.toggle('is-ready', matched);
    outputEl.textContent = matched && recipe ? recipe.resultCode.split('\n')[0] : assembled;

    if (feedbackEl) {
      feedbackEl.textContent = diagnoseMismatch();
      feedbackEl.dataset.state = matched ? 'ok' : allFilled ? 'err' : 'idle';
    }

    if (craftBtn) craftBtn.disabled = !matched;
  }

  function renderAll() {
    renderRecipeTabs();
    renderInventory();
    renderSlotsAndOutput();
  }

  clearBtn?.addEventListener('click', () => {
    slots = [null, null, null];
    playTick();
    renderAll();
  });

  craftBtn?.addEventListener('click', () => {
    if (!isMatch()) return;
    const recipe = recipes[activeRecipeIdx];
    craftedIds.add(recipe.id);
    playCoin();
    const rect = craftBtn.getBoundingClientRect();
    spawnSparks(rect.left + rect.width / 2, rect.top + rect.height / 2, '#10b981', 18);

    if (onCraftCode) onCraftCode(recipe);
    if (onByteReact) onByteReact('happy', `Скрафчено: ${recipe.title}!`);

    const nextIdx = recipes.findIndex((r, i) => i > activeRecipeIdx && !craftedIds.has(r.id));
    const fallbackIdx = recipes.findIndex((r) => !craftedIds.has(r.id));
    if (nextIdx !== -1) activeRecipeIdx = nextIdx;
    else if (fallbackIdx !== -1) activeRecipeIdx = fallbackIdx;

    slots = [null, null, null];
    renderAll();
  });

  function setLevel(level) {
    inventory = level?.inventory || [];
    recipes = level?.craftRecipes || [];
    trapHints = level?.trapHints || {};
    activeRecipeIdx = 0;
    slots = [null, null, null];
    craftedIds = new Set();
    renderAll();
  }

  return { setLevel, renderAll };
}
