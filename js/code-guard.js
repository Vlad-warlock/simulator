const BACKUP_KEY = 'kod_avtomat_backup_last_v1';
const SNAPSHOTS_KEY = 'kod_avtomat_snapshots_v1';
const MAX_SNAPSHOTS = 6;

export function saveRollingBackup(snapshotObj) {
  try {
    localStorage.setItem(BACKUP_KEY, JSON.stringify({
      savedAt: Date.now(),
      data: snapshotObj
    }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRollingBackup() {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.data && typeof parsed.data === 'object' ? parsed.data : null;
  } catch {
    return null;
  }
}

export function loadSnapshots() {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function pushSnapshot(reason, code, levelId) {
  if (!code || typeof code !== 'object') return [];
  const nextItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    reason,
    levelId,
    code: { html: String(code.html || ''), css: String(code.css || ''), js: String(code.js || '') }
  };

  const prev = loadSnapshots();
  const top = prev[0];
  if (
    top &&
    top.code.html === nextItem.code.html &&
    top.code.css === nextItem.code.css &&
    top.code.js === nextItem.code.js
  ) {
    return prev;
  }

  const updated = [nextItem, ...prev].slice(0, MAX_SNAPSHOTS);
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearSnapshots() {
  try {
    localStorage.removeItem(SNAPSHOTS_KEY);
  } catch {
    // Ignore
  }
}

export function codesEqual(a, b) {
  if (!a || !b) return false;
  return (a.html || '') === (b.html || '') &&
    (a.css || '') === (b.css || '') &&
    (a.js || '') === (b.js || '');
}

export function formatSnapshotTime(ts) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function downloadJsonFile(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
