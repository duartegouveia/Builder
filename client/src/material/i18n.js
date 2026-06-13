/**
 * @file i18n.js — Lightweight bilingual (PT/EN) language state for the Material section.
 *
 * The Material section is fully data-driven: deck and slide content carry `{pt, en}`
 * objects, and the UI chrome uses the small `UI_STRINGS` dictionary below. The active
 * language is shared with the rest of the app through the `relation_lang` localStorage
 * key, but the Material section only ever exposes two languages: Portuguese and English.
 *
 * @module material/i18n
 */

const STORAGE_KEY = 'relation_lang';
const SUPPORTED = ['pt', 'en'];

const listeners = new Set();

/**
 * Returns the active Material language, coerced to one of the supported codes.
 * @returns {'pt'|'en'}
 */
export function getLang() {
  let v = 'pt';
  try { v = localStorage.getItem(STORAGE_KEY) || 'pt'; } catch (_) { /* ignore */ }
  return SUPPORTED.indexOf(v) >= 0 ? v : 'pt';
}

/**
 * Sets the active Material language and notifies subscribers.
 * @param {'pt'|'en'} lang
 */
export function setLang(lang) {
  const next = SUPPORTED.indexOf(lang) >= 0 ? lang : 'pt';
  try { localStorage.setItem(STORAGE_KEY, next); } catch (_) { /* ignore */ }
  if (typeof window !== 'undefined') window.currentLang = next;
  listeners.forEach((fn) => { try { fn(next); } catch (_) { /* ignore */ } });
}

/**
 * Subscribes to language changes. Returns an unsubscribe function.
 * @param {(lang:string)=>void} fn
 * @returns {()=>void}
 */
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Resolves a bilingual value (`{pt, en}` object or plain string) to a display string.
 * @param {string|{pt?:string, en?:string}|null|undefined} value
 * @param {string} [lang] - Override language; defaults to the active language.
 * @returns {string}
 */
export function L(value, lang) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  const l = lang || getLang();
  return value[l] || value.pt || value.en || '';
}

/**
 * UI chrome strings for the Material section, keyed by a dot-notation id.
 * @type {Object<string, {pt:string, en:string}>}
 */
export const UI_STRINGS = {
  'material.title': { pt: 'Material', en: 'Material' },
  'material.subtitle': {
    pt: 'Apresentações e exemplos guiados para conhecer as ferramentas.',
    en: 'Guided presentations and examples for getting to know the tools.',
  },
  'material.lens.interface': { pt: 'Por interface', en: 'By interface' },
  'material.lens.level': { pt: 'Por nível', en: 'By level' },
  'material.lens.features': { pt: 'Por funcionalidade avançada', en: 'By advanced feature' },
  'material.level.iniciacao': { pt: 'Iniciação', en: 'Beginner' },
  'material.level.intermedio': { pt: 'Intermédio', en: 'Intermediate' },
  'material.level.avancado': { pt: 'Avançado', en: 'Advanced' },
  'material.card.minutes': { pt: 'min', en: 'min' },
  'material.card.slides': { pt: 'slides', en: 'slides' },
  'material.card.preview': { pt: 'Primeiro slide', en: 'First slide' },
  'material.action.present': { pt: 'Apresentar', en: 'Present' },
  'material.action.handout': { pt: 'Folha de apoio', en: 'Handout' },
  'material.action.example': { pt: 'Abrir exemplo', en: 'Open example' },
  'material.action.mark_done': { pt: 'Marcar como concluído', en: 'Mark as completed' },
  'material.action.mark_undone': { pt: 'Marcar como não concluído', en: 'Mark as not completed' },
  'material.card.completed': { pt: 'Concluído', en: 'Completed' },
  'material.progress.completed': { pt: 'concluídos', en: 'completed' },
  'material.empty': { pt: 'Sem material nesta categoria.', en: 'No material in this category.' },
  'material.deck.prev': { pt: 'Anterior', en: 'Previous' },
  'material.deck.next': { pt: 'Seguinte', en: 'Next' },
  'material.deck.exit': { pt: 'Fechar', en: 'Close' },
  'material.deck.notes': { pt: 'Notas do orador', en: 'Speaker notes' },
  'material.deck.method': { pt: 'Método', en: 'Method' },
  'material.deck.fullscreen': { pt: 'Ecrã inteiro', en: 'Fullscreen' },
  'material.deck.play': { pt: 'Reproduzir', en: 'Play' },
  'material.deck.pause': { pt: 'Pausar', en: 'Pause' },
  'material.deck.suggested': { pt: 'sugerido', en: 'suggested' },
  'material.handout.title': { pt: 'Folha de apoio', en: 'Handout' },
  'material.handout.print': { pt: 'Imprimir', en: 'Print' },
  'material.handout.summary': { pt: 'Resumo', en: 'Summary' },
  'material.handout.notes': { pt: 'Notas', en: 'Notes' },
  'material.handout.method': { pt: 'Método', en: 'Method' },
  'material.handout.estimated': { pt: 'Duração estimada', en: 'Estimated duration' },
  'material.lang.toggle': { pt: 'EN', en: 'PT' },
  'material.theme.toggle': { pt: 'Tema', en: 'Theme' },
};

/**
 * Translates a UI chrome key to the active language.
 * @param {string} key
 * @param {string} [lang]
 * @returns {string}
 */
export function tUI(key, lang) {
  const entry = UI_STRINGS[key];
  if (!entry) return key;
  return L(entry, lang);
}
