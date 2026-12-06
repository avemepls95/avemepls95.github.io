import { COUNTRIES } from '../data/countries.js';
import { FACTS } from '../data/facts.js';
import { loadState, saveState, STORAGE_KEY } from './core/store.js';
import { mergeFacts } from './core/catalog.js';
import { renderHome } from './ui/home.js';
import { renderQuiz } from './ui/quiz.js';
import { renderFacts } from './ui/factsView.js';

const root = document.getElementById('screen');

const ctx = {
  countries: COUNTRIES,
  countryById: new Map(COUNTRIES.map(c => [c.id, c])),
  builtInById: new Map(FACTS.map(f => [f.id, f])),
  state: loadState(localStorage),
  session: null,
  question: null,
  summary: null,
  facts() {
    return mergeFacts(FACTS, this.state);
  },
  update(newState) {
    this.state = newState;
    saveState(localStorage, newState);
  },
  rerender() {
    render();
  },
};

function currentRoute() {
  return location.hash === '#/facts' ? '#/facts' : '#/';
}

function render() {
  const route = currentRoute();
  for (const tab of document.querySelectorAll('.tab')) {
    if (tab.dataset.route === route) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (route === '#/facts') renderFacts(root, ctx);
  else if (ctx.session || ctx.summary) renderQuiz(root, ctx);
  else renderHome(root, ctx);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
// Состояние берётся свежим после сохранения в другой открытой копии приложения.
window.addEventListener('storage', e => {
  if (e.key === STORAGE_KEY) ctx.state = loadState(localStorage);
});
// Страница, вернувшаяся из фона или из кеша истории, событий storage могла не получить.
const reloadState = () => {
  ctx.state = loadState(localStorage);
};
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') reloadState();
});
window.addEventListener('pageshow', e => {
  if (e.persisted) reloadState();
});
render();

// Локально service worker мешает видеть правки, поэтому включается только параметром ?sw.
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && (!isLocal || new URLSearchParams(location.search).has('sw'))) {
  // Новая версия показывается сразу после установки, без повторного запуска приложения.
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
  }
  navigator.serviceWorker.register('sw.js').then(registration => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
    });
  }).catch(() => {});
}
navigator.storage?.persist?.();
