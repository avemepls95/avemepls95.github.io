import { MAX_BOX } from './leitner.js';

export const STORAGE_KEY = 'countries-erudite:v1';
const BACKUP_APP = 'countries-erudite';
const BACKUP_VERSION = 1;
const ANSWER_MODES = ['choices', 'input'];
const CUSTOM_ID = /^u-\d+(-\d+)?$/;

export function emptyState() {
  return { custom: [], edits: {}, deleted: [], progress: {}, settings: { answerMode: 'choices' } };
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

const isText = value => typeof value === 'string';

function cleanCustom(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .filter(f => isObject(f) && isText(f.id) && CUSTOM_ID.test(f.id) && isText(f.countryId) && isText(f.text))
    .filter(f => !seen.has(f.id) && seen.add(f.id))
    .map(({ id, countryId, text }) => ({ id, countryId, text }));
}

function cleanEdits(edits) {
  if (!isObject(edits)) return {};
  return Object.fromEntries(Object.entries(edits)
    .filter(([, e]) => isObject(e) && isText(e.countryId) && isText(e.text))
    .map(([id, { countryId, text }]) => [id, { countryId, text }]));
}

function isProgressRecord(r) {
  return isObject(r)
    && Number.isInteger(r.box) && r.box >= 1 && r.box <= MAX_BOX
    && [r.due, r.right, r.wrong, r.lastSeen].every(Number.isFinite);
}

function cleanProgress(progress) {
  if (!isObject(progress)) return {};
  return Object.fromEntries(Object.entries(progress)
    .filter(([, r]) => isProgressRecord(r))
    .map(([id, { box, due, right, wrong, lastSeen }]) => [id, { box, due, right, wrong, lastSeen }]));
}

// Данные приходят из localStorage и из чужих файлов, поэтому каждая запись проверяется по полям.
function normalizeState(stored) {
  const s = isObject(stored) ? stored : {};
  const mode = s.settings?.answerMode;
  return {
    custom: cleanCustom(s.custom),
    edits: cleanEdits(s.edits),
    deleted: (Array.isArray(s.deleted) ? s.deleted : []).filter(isText),
    progress: cleanProgress(s.progress),
    settings: { answerMode: ANSWER_MODES.includes(mode) ? mode : emptyState().settings.answerMode },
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
  if (!isObject(file) || file.app !== BACKUP_APP || (file.version ?? BACKUP_VERSION) > BACKUP_VERSION) return null;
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
