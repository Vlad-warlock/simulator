import { escapeHtml } from './utils.js';
import { downloadJsonFile, formatSnapshotTime, loadSnapshots } from './code-guard.js';

const PROFILES_KEY = 'kod_avtomat_profiles_v1';

const SCOPED_KEYS = [
  'kod_avtomat_state_v2',
  'kod_avtomat_achievements_v1',
  'kod_avtomat_quiz_v1',
  'kod_avtomat_shop_v1',
  'kod_avtomat_tutorial_v1',
  'kod_avtomat_snapshots_v1',
  'kod_avtomat_backup_last_v1',
  'kod_avtomat_arcade_tab',
  'kod_avtomat_g7_state_v1',
  'kod_avtomat_g7_quiz_v1',
  'kod_avtomat_g7_tutorial_v1',
  'kod_avtomat_g7_snapshots_v1',
  'kod_avtomat_g7_backup_last_v1',
  'kod_avtomat_g7_mentor_v1',
  'kod_avtomat_g8_v1',
  'g8_kod_avtomat_snapshots_v1'
];

function mixHash(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + ((h2 << 5) | (h2 >>> 27));
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export async function hashPin(pin, salt) {
  const payload = `${salt}:${String(pin).trim()}`;
  if (window.crypto?.subtle && window.TextEncoder) {
    try {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // Fallback for non-secure HTTP contexts
    }
  }
  return `m_${mixHash(payload)}`;
}

function loadStore() {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.profiles === 'object') {
      return { activeId: parsed.activeId || null, profiles: parsed.profiles };
    }
  } catch {
    // Fallback below
  }
  return { activeId: null, profiles: {} };
}

function saveStore(store) {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

function captureScopedKeys() {
  const data = {};
  SCOPED_KEYS.forEach((k) => {
    const val = localStorage.getItem(k);
    if (val !== null) data[k] = val;
  });
  return data;
}

function applyScopedKeys(data) {
  SCOPED_KEYS.forEach((k) => {
    localStorage.removeItem(k);
    if (data && typeof data[k] === 'string') {
      try {
        localStorage.setItem(k, data[k]);
      } catch {
        // Ignore quota error
      }
    }
  });
}

export function getActiveStudent() {
  const store = loadStore();
  if (!store.activeId || !store.profiles[store.activeId]) return null;
  const p = store.profiles[store.activeId];
  return { id: p.id, name: p.name, cls: p.cls };
}

export function hasUnsavedLegacyWork() {
  const store = loadStore();
  if (Object.keys(store.profiles).length > 0) return false;
  return Boolean(
    localStorage.getItem('kod_avtomat_state_v2') ||
    localStorage.getItem('kod_avtomat_g7_state_v1') ||
    localStorage.getItem('kod_avtomat_quiz_v1') ||
    localStorage.getItem('kod_avtomat_g7_quiz_v1') ||
    localStorage.getItem('kod_avtomat_shop_v1')
  );
}

export function syncActiveProfileSnapshot(scoreSummary = null) {
  const store = loadStore();
  if (!store.activeId || !store.profiles[store.activeId]) return;
  const prof = store.profiles[store.activeId];
  prof.data = captureScopedKeys();
  prof.updatedAt = Date.now();
  if (scoreSummary) prof.lastScore = scoreSummary;
  saveStore(store);
}

export function createProfileModal({
  onBeforeSwitch,
  onRestoreSnapshot,
  onProfileChanged,
  snapshotPrefix = '',
  defaultClass = '10 клас'
}) {
  const modalEl = document.getElementById('profileModal');
  const legacyNoteEl = document.getElementById('profileLegacyNote');
  const existingWrapEl = document.getElementById('profileExistingWrap');
  const existingListEl = document.getElementById('profileExistingList');
  const pinUnlockBoxEl = document.getElementById('profilePinUnlock');
  const unlockTargetEl = document.getElementById('unlockTargetLabel');
  const unlockPinInput = document.getElementById('unlockPinInput');
  const unlockConfirmBtn = document.getElementById('unlockConfirmBtn');
  const unlockCancelBtn = document.getElementById('unlockCancelBtn');
  const nameInput = document.getElementById('profileNameInput');
  const classInput = document.getElementById('profileClassInput');
  const pinInput = document.getElementById('profilePinInput');
  const loginBtn = document.getElementById('profileLoginBtn');
  const statusEl = document.getElementById('profileStatusMsg');
  const snapshotsEl = document.getElementById('profileSnapshotsList');
  const exportBtn = document.getElementById('exportBackupBtn');
  const importBtn = document.getElementById('importBackupBtn');
  const importFileEl = document.getElementById('importBackupFile');

  let pendingUnlockId = null;

  function setStatus(msg, isError = false) {
    statusEl.textContent = msg || '';
    statusEl.classList.toggle('error', isError);
    statusEl.classList.toggle('hidden', !msg);
  }

  function renderSnapshots() {
    const list = loadSnapshots(snapshotPrefix);
    if (!list.length) {
      snapshotsEl.innerHTML = '<div class="prof-empty">Автоматичні знімки з’являться перед скиданням або зміною рівня.</div>';
      return;
    }
    snapshotsEl.innerHTML = list.map((snap) => {
      const lenInfo = snap.code?.py != null
        ? `Python ${snap.code.py.length}`
        : `HTML ${(snap.code?.html || '').length}`;
      return `
      <div class="snap-row">
        <div>
          <div class="snap-title">${escapeHtml(snap.reason || 'Знімок коду')}</div>
          <div class="snap-meta">${formatSnapshotTime(snap.at)} · ${lenInfo} симв.</div>
        </div>
        <button class="btn-primary snap-restore-btn" type="button" data-snap-id="${escapeHtml(snap.id)}">Відновити</button>
      </div>
    `;
    }).join('');

    snapshotsEl.querySelectorAll('.snap-restore-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = loadSnapshots(snapshotPrefix).find((s) => s.id === btn.dataset.snapId);
        if (!target) return;
        onRestoreSnapshot?.(target);
        close();
      });
    });
  }

  function renderExistingProfiles() {
    const store = loadStore();
    const list = Object.values(store.profiles).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    existingWrapEl.classList.toggle('hidden', list.length === 0);
    if (!list.length) return;

    existingListEl.innerHTML = list.map((p) => {
      const isActive = p.id === store.activeId;
      const scoreBadge = p.lastScore ? ` · ${escapeHtml(p.lastScore)}` : '';
      return `
        <button type="button" class="prof-chip${isActive ? ' active' : ''}" data-profile-id="${escapeHtml(p.id)}">
          <span>${isActive ? '🟢' : '👤'} ${escapeHtml(p.name)} (${escapeHtml(p.cls)})${scoreBadge}</span>
        </button>
      `;
    }).join('');

    existingListEl.querySelectorAll('.prof-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.profileId;
        if (pid === store.activeId) {
          setStatus('Цей профіль уже активний.');
          return;
        }
        const target = store.profiles[pid];
        if (!target) return;
        pendingUnlockId = pid;
        unlockTargetEl.textContent = `${target.name} (${target.cls})`;
        unlockPinInput.value = '';
        pinUnlockBoxEl.classList.remove('hidden');
        unlockPinInput.focus();
        setStatus('');
      });
    });
  }

  async function submitNewOrLogin() {
    const name = nameInput.value.trim();
    const cls = classInput.value.trim() || defaultClass;
    const pin = pinInput.value.trim();

    if (name.length < 2) {
      setStatus('Введи прізвище та ім’я (мінімум 2 символи).', true);
      nameInput.focus();
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setStatus('PIN-код має складатися рівно з 4 цифр (напр. 1234).', true);
      pinInput.focus();
      return;
    }

    onBeforeSwitch?.();
    const store = loadStore();
    const normalized = `${name.toLowerCase()}__${cls.toLowerCase()}`;
    const existing = Object.values(store.profiles).find(
      (p) => `${p.name.toLowerCase()}__${p.cls.toLowerCase()}` === normalized
    );

    if (existing) {
      const checkHash = await hashPin(pin, existing.salt);
      if (checkHash !== existing.pinHash) {
        setStatus('Невірний PIN для цього профілю! Спробуй ще раз або вкажи інше ім’я.', true);
        return;
      }
      if (store.activeId && store.profiles[store.activeId]) {
        store.profiles[store.activeId].data = captureScopedKeys();
        store.profiles[store.activeId].updatedAt = Date.now();
      }
      store.activeId = existing.id;
      saveStore(store);
      applyScopedKeys(existing.data || {});
      location.reload();
      return;
    }

    const isFirstEver = Object.keys(store.profiles).length === 0;
    const salt = Math.random().toString(36).slice(2, 10);
    const pinHash = await hashPin(pin, salt);
    const id = `stu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (store.activeId && store.profiles[store.activeId]) {
      store.profiles[store.activeId].data = captureScopedKeys();
      store.profiles[store.activeId].updatedAt = Date.now();
    }

    const data = isFirstEver ? captureScopedKeys() : {};
    if (!isFirstEver) {
      applyScopedKeys({});
    }

    store.profiles[id] = {
      id,
      name,
      cls,
      salt,
      pinHash,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      data
    };
    store.activeId = id;
    saveStore(store);

    if (isFirstEver) {
      onProfileChanged?.({ id, name, cls });
      close();
    } else {
      location.reload();
    }
  }

  async function confirmUnlock() {
    if (!pendingUnlockId) return;
    const store = loadStore();
    const target = store.profiles[pendingUnlockId];
    if (!target) return;
    const pin = unlockPinInput.value.trim();
    const checkHash = await hashPin(pin, target.salt);
    if (checkHash !== target.pinHash) {
      setStatus('Невірний 4-значний PIN!', true);
      unlockPinInput.select();
      return;
    }

    onBeforeSwitch?.();
    if (store.activeId && store.profiles[store.activeId]) {
      store.profiles[store.activeId].data = captureScopedKeys();
      store.profiles[store.activeId].updatedAt = Date.now();
    }
    store.activeId = target.id;
    saveStore(store);
    applyScopedKeys(target.data || {});
    location.reload();
  }

  function exportBackup() {
    onBeforeSwitch?.();
    syncActiveProfileSnapshot();
    const active = getActiveStudent();
    const safeName = (active?.name || 'student').replace(/[^\p{L}\p{N}_-]+/gu, '_');
    downloadJsonFile(`kod_avtomat_${safeName}.kodsave.json`, {
      format: 'kod_avtomat_backup_v1',
      exportedAt: new Date().toISOString(),
      student: active || { name: 'Гість', cls: defaultClass },
      data: captureScopedKeys()
    });
    setStatus('Файл бекапу збережено! Його можна відкрити на іншому ПК.');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (parsed?.format !== 'kod_avtomat_backup_v1' || typeof parsed.data !== 'object') {
          setStatus('Невірний формат файлу бекапу.', true);
          return;
        }
        onBeforeSwitch?.();
        const store = loadStore();
        if (store.activeId && store.profiles[store.activeId]) {
          store.profiles[store.activeId].data = captureScopedKeys();
          store.profiles[store.activeId].updatedAt = Date.now();
          saveStore(store);
        }
        applyScopedKeys(parsed.data);
        if (parsed.student?.id && parsed.student?.name) {
          const existing = store.profiles[parsed.student.id];
          if (existing) {
            existing.data = parsed.data;
            existing.updatedAt = Date.now();
            store.activeId = existing.id;
            saveStore(store);
          }
        }
        location.reload();
      } catch {
        setStatus('Не вдалося прочитати файл бекапу.', true);
      }
    };
    reader.readAsText(file);
  }

  function open() {
    pendingUnlockId = null;
    pinUnlockBoxEl.classList.add('hidden');
    legacyNoteEl.classList.toggle('hidden', !hasUnsavedLegacyWork());
    const active = getActiveStudent();
    if (active) {
      nameInput.value = active.name;
      classInput.value = active.cls;
    }
    pinInput.value = '';
    setStatus('');
    renderExistingProfiles();
    renderSnapshots();
    modalEl.classList.add('open');
  }

  function close() {
    modalEl.classList.remove('open');
  }

  loginBtn.addEventListener('click', submitNewOrLogin);
  unlockConfirmBtn.addEventListener('click', confirmUnlock);
  unlockCancelBtn.addEventListener('click', () => {
    pendingUnlockId = null;
    pinUnlockBoxEl.classList.add('hidden');
    setStatus('');
  });
  exportBtn.addEventListener('click', exportBackup);
  importBtn.addEventListener('click', () => importFileEl.click());
  importFileEl.addEventListener('change', () => {
    handleImportFile(importFileEl.files?.[0]);
    importFileEl.value = '';
  });

  return { open, close };
}
