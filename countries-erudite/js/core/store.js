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

function exportHeader(kind, now) {
  return { app: BACKUP_APP, kind, version: BACKUP_VERSION, exportedAt: new Date(now).toISOString() };
}

export function serializeBackup(state, now) {
  return JSON.stringify({ ...exportHeader('backup', now), state }, null, 2);
}

// Встроенные факты у получателя те же, поэтому список передаётся своими фактами, правками и удалениями.
export function serializeFacts(state, now) {
  const { custom, edits, deleted } = state;
  return JSON.stringify({ ...exportHeader('facts', now), facts: { custom, edits, deleted } }, null, 2);
}

export function parseImport(text) {
  const file = parseJson(text);
  if (!isObject(file) || file.app !== BACKUP_APP) return null;
  if (file.kind === 'facts') {
    if (!isObject(file.facts)) return null;
    const { custom, edits, deleted } = normalizeState(file.facts);
    return { kind: 'facts', facts: { custom, edits, deleted } };
  }
  // В первой версии выгрузки поля kind не было, такие файлы содержат резервную копию.
  if (!isObject(file.state)) return null;
  return { kind: 'backup', state: normalizeState(file.state) };
}

export function applyImport(state, parsed) {
  return parsed.kind === 'facts' ? { ...state, ...parsed.facts } : parsed.state;
}

export function exportFileName(kind, date) {
  const pad = n => String(n).padStart(2, '0');
  return `${BACKUP_APP}-${kind}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}
