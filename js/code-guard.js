const BACKUP_KEY = 'kod_avtomat_backup_last_v1';
const SNAPSHOTS_KEY = 'kod_avtomat_snapshots_v1';
const MAX_SNAPSHOTS = 6;

const keyFor = (base, prefix = '') => (prefix ? `${prefix}${base}` : base);

function cloneCode(code) {
  const out = {};
  Object.keys(code || {}).forEach((k) => {
    out[k] = String(code[k] ?? '');
  });
  return out;
}

export function saveRollingBackup(snapshotObj, prefix = '') {
  try {
    localStorage.setItem(keyFor(BACKUP_KEY, prefix), JSON.stringify({
      savedAt: Date.now(),
      data: snapshotObj
    }));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadRollingBackup(prefix = '') {
  try {
    const raw = localStorage.getItem(keyFor(BACKUP_KEY, prefix));
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.data && typeof parsed.data === 'object' ? parsed.data : null;
  } catch {
    return null;
  }
}

export function loadSnapshots(prefix = '') {
  try {
    const raw = localStorage.getItem(keyFor(SNAPSHOTS_KEY, prefix));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function pushSnapshot(reason, code, levelId, prefix = '') {
  if (!code || typeof code !== 'object') return [];
  const nextItem = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    at: Date.now(),
    reason,
    levelId,
    code: cloneCode(code)
  };

  const prev = loadSnapshots(prefix);
  const top = prev[0];
  if (top && codesEqual(top.code, nextItem.code)) {
    return prev;
  }

  const updated = [nextItem, ...prev].slice(0, MAX_SNAPSHOTS);
  try {
    localStorage.setItem(keyFor(SNAPSHOTS_KEY, prefix), JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function clearSnapshots(prefix = '') {
  try {
    localStorage.removeItem(keyFor(SNAPSHOTS_KEY, prefix));
  } catch {
    // Ignore
  }
}

export function codesEqual(a, b) {
  if (!a || !b) return false;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (String(a[k] ?? '') !== String(b[k] ?? '')) return false;
  }
  return true;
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
