export const STORAGE_KEY = 'countries-erudite:v1';
const BACKUP_APP = 'countries-erudite';
const BACKUP_VERSION = 1;

export function emptyState() {
  return { custom: [], edits: {}, deleted: [], progress: {}, settings: { answerMode: 'choices' } };
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeState(stored) {
  const base = emptyState();
  if (!isObject(stored)) return base;
  return {
    custom: Array.isArray(stored.custom) ? stored.custom : base.custom,
    edits: isObject(stored.edits) ? stored.edits : base.edits,
    deleted: Array.isArray(stored.deleted) ? stored.deleted : base.deleted,
    progress: isObject(stored.progress) ? stored.progress : base.progress,
    settings: { ...base.settings, ...stored.settings },
  };
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function loadState(storage) {
  return normalizeState(parseJson(storage.getItem(STORAGE_KEY)));
}

export function saveState(storage, state) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function serializeBackup(state, now) {
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date(now).toISOString(), state }, null, 2);
}

export function parseBackup(text) {
  const backup = parseJson(text);
  if (!isObject(backup) || backup.app !== BACKUP_APP || !isObject(backup.state)) return null;
  return normalizeState(backup.state);
}

export function backupFileName(date) {
  const pad = n => String(n).padStart(2, '0');
  return `${BACKUP_APP}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
