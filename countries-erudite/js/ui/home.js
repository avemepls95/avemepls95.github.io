import { h, hero, pluralFacts } from './dom.js';
import { boxCounts } from '../core/leitner.js';
import { createSession } from '../core/session.js';
import { serializeBackup, parseBackup, backupFileName } from '../core/store.js';

export const BOXES = [
  { key: 'new', label: 'Новые', color: 'var(--box-new)' },
  { key: 'b1', label: 'Коробка 1', color: 'var(--box-1)' },
  { key: 'b2', label: 'Коробка 2', color: 'var(--box-2)' },
  { key: 'b3', label: 'Коробка 3', color: 'var(--box-3)' },
  { key: 'b4', label: 'Коробка 4', color: 'var(--box-4)' },
  { key: 'b5', label: 'Выучено', color: 'var(--box-5)' },
];

export function renderHome(root, ctx) {
  const facts = ctx.facts();
  const counts = boxCounts(facts, ctx.state.progress);
  const total = facts.length || 1;
  const mode = ctx.state.settings.answerMode;

  const setMode = answerMode => {
    ctx.update({ ...ctx.state, settings: { ...ctx.state.settings, answerMode } });
    ctx.rerender();
  };

  const start = () => {
    ctx.session = createSession();
    ctx.rerender();
  };

  const fileInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const state = parseBackup(await file.text());
    if (!state) {
      alert('Это не файл выгрузки «Эрудита по странам».');
      return;
    }
    if (!confirm('Текущие данные заменятся данными из файла. Продолжить?')) return;
    ctx.update(state);
    ctx.rerender();
  });

  root.replaceChildren(
    hero('Эрудит по странам'),
    h('section', { class: 'sheet' },
      h('h2', null, pluralFacts(facts.length)),
      h('div', { class: 'distribution', role: 'img', 'aria-label': 'Распределение фактов по коробкам' },
        BOXES.filter(b => b.key !== 'new' && counts[b.key]).map(b =>
          h('span', { style: `width:${(counts[b.key] / total) * 100}%;background:${b.color}` }))),
      h('div', { class: 'group' },
        BOXES.map(b => h('div', { class: 'row' },
          h('span', { class: 'dot', style: `background:${b.color}` }),
          h('span', { class: 'row-label' }, b.label),
          h('span', { class: 'row-value' }, counts[b.key])))),
      h('h2', null, 'Как отвечать'),
      h('div', { class: 'segmented', role: 'group', 'aria-label': 'Режим ответа' },
        h('button', { type: 'button', 'aria-pressed': String(mode === 'choices'), onClick: () => setMode('choices') }, 'Варианты'),
        h('button', { type: 'button', 'aria-pressed': String(mode === 'input'), onClick: () => setMode('input') }, 'Ввод')),
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn-primary', type: 'button', onClick: start, disabled: facts.length === 0 }, 'Начать тест'),
        facts.length === 0 ? h('p', { class: 'field-hint' }, 'Фактов нет. Добавьте их на экране «Факты».') : null),
      h('h2', null, 'Данные'),
      h('div', { class: 'button-row' },
        h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => exportData(ctx.state) }, 'Выгрузить'),
        h('button', { class: 'btn btn-secondary', type: 'button', onClick: () => fileInput.click() }, 'Загрузить')),
      fileInput),
  );
}

function exportData(state) {
  const now = Date.now();
  const file = new File([serializeBackup(state, now)], backupFileName(new Date(now)), { type: 'application/json' });
  // Меню «Поделиться» на iPhone позволяет сохранить файл в «Файлы» или отправить его.
  if (navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
