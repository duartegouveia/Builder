/**
 * @file content-registry.js — Central registry of Material decks and the three-lens taxonomy.
 *
 * A *deck* is a bilingual, data-driven presentation. Its schema:
 *
 *   {
 *     id: string,                       // stable unique id
 *     interface: string,               // tool key: 'relation' | 'error-propagator' | ...
 *     level: 'iniciacao'|'intermedio'|'avancado',
 *     features: string[],              // advanced-feature tags
 *     title: {pt, en},
 *     subtitle: {pt, en},
 *     estimatedMinutes: number,        // time-variant: deck duration
 *     example?: {                      // optional out-of-sequence live example
 *       tool: string,
 *       label: {pt, en},
 *       href?: string,                 // direct page to open, OR
 *       relation?: object,             // curated relation (with items) to preload
 *     },
 *     handout: {pt: string[], en: string[]},   // printable summary bullets
 *     slides: Array<{
 *       id, title:{pt,en}, subtitle?:{pt,en},
 *       body: ({pt,en} | Array<{pt,en}>),
 *       image?: {src, alt:{pt,en}, caption?:{pt,en}},
 *       notes?: {pt,en},               // speaker notes
 *       method?: {pt,en},              // pedagogical "how to teach this" note
 *       seconds?: number,              // time-variant: per-slide timing
 *     }>
 *   }
 *
 * The hub presents the same deck set through three *lenses* (groupings): by interface,
 * by level, and by advanced feature.
 *
 * Two complementary content families are registered here:
 *  - Pedagogical/training decks (decks/*.js): each topic publishes four method variants
 *    (demonstrativo / expositivo / desafio / grupo) via decks/_method.js.
 *  - Commercial topic decks (topics/*.js): each topic expands into four time-variant decks
 *    (2/5/10/20 min) via defineTopic().
 * Every deck carries `interface`, `level` and `features`, so the same set surfaces under
 * all three lenses with no per-lens duplication.
 *
 * @module material/content-registry
 */

import { RELATION_BASICS_DECKS } from './decks/relation-basics.js';
import { VALIDATION_DECKS } from './decks/relation-validation.js';
import { FORMULAS_DECKS } from './decks/relation-formulas.js';
import { ADVANCED_DECKS } from './decks/relation-advanced.js';
import { ANALYTICS_DECKS } from './decks/relation-analytics.js';
import { DATAPOT_DECKS } from './decks/relation-datapot.js';
import { ERROR_PROPAGATION_DECKS } from './decks/error-propagation.js';
import { KEYBOARD_DECKS } from './decks/keyboard-basics.js';
import { AGENDA_DECKS } from './decks/agenda-basics.js';
import { LOGIC_DECKS } from './decks/logic-basics.js';

// Commercial topics — each expands into four time-variant decks (2/5/10/20 min).
import { RELATION_TOUR } from './topics/relation-tour.js';
import { RELATION_FORMULAS } from './topics/relation-formulas.js';
import { RELATION_ANALYSIS } from './topics/relation-analysis.js';
import { RELATION_RBAC } from './topics/relation-rbac.js';
import { ERROR_PROPAGATOR_TOPIC } from './topics/error-propagator.js';
import { AGENDA_TOPIC } from './topics/agenda.js';
import { KEYBOARD_TOPIC } from './topics/keyboard.js';
import { LOGIC_BUILDER_TOPIC } from './topics/logic-builder.js';

import { getCustomDecks } from './custom-decks.js';

/** @type {Array<Array<object>>} Commercial topic decks, grouped by topic. */
const TOPIC_DECKS = [
  RELATION_TOUR,
  RELATION_FORMULAS,
  RELATION_ANALYSIS,
  RELATION_RBAC,
  ERROR_PROPAGATOR_TOPIC,
  AGENDA_TOPIC,
  KEYBOARD_TOPIC,
  LOGIC_BUILDER_TOPIC,
];

/**
 * @type {Array<object>} All registered decks.
 *
 * Pedagogical/training decks (4 method variants per topic) plus commercial topic decks
 * (4 time-variant decks per topic). Each deck carries `interface`, `level` and `features`,
 * so the same set surfaces under all three lenses with no per-lens duplication.
 */
export const DECKS = [
  ...RELATION_BASICS_DECKS,
  ...VALIDATION_DECKS,
  ...FORMULAS_DECKS,
  ...ADVANCED_DECKS,
  ...ANALYTICS_DECKS,
  ...DATAPOT_DECKS,
  ...ERROR_PROPAGATION_DECKS,
  ...KEYBOARD_DECKS,
  ...AGENDA_DECKS,
  ...LOGIC_DECKS,
  ...TOPIC_DECKS.flat(),
];

/** Human-readable, bilingual labels for interface keys. */
export const INTERFACE_LABELS = {
  relation: { pt: 'Relation Builder', en: 'Relation Builder' },
  'error-propagator': { pt: 'Propagador de Erros', en: 'Error Propagator' },
  keyboard: { pt: 'Teclado Virtual', en: 'Virtual Keyboard' },
  agenda: { pt: 'Agenda', en: 'Agenda' },
  logic: { pt: 'Logic Builder', en: 'Logic Builder' },
};

/** Bilingual labels for advanced-feature tags. */
export const FEATURE_LABELS = {
  table: { pt: 'Tabela', en: 'Table' },
  filter: { pt: 'Filtros', en: 'Filters' },
  validation: { pt: 'Validações', en: 'Validation' },
  formula: { pt: 'Fórmulas', en: 'Formulas' },
  pivot: { pt: 'Pivot', en: 'Pivot' },
  analysis: { pt: 'Análise', en: 'Analysis' },
  correlation: { pt: 'Correlação', en: 'Correlation' },
  clustering: { pt: 'Agrupamento', en: 'Clustering' },
  matrix: { pt: 'Matriz', en: 'Matrix' },
  rbac: { pt: 'Controlo de acesso', en: 'Access control' },
  datapot: { pt: 'Camada epistémica', en: 'Epistemic layer' },
  keyboard: { pt: 'Teclado Virtual', en: 'Virtual Keyboard' },
  agenda: { pt: 'Agenda', en: 'Agenda' },
  calendar: { pt: 'Calendário', en: 'Calendar' },
  logic: { pt: 'Lógica', en: 'Logic' },
};

/** Ordered level keys. */
export const LEVEL_ORDER = ['iniciacao', 'intermedio', 'avancado'];

/**
 * Returns all decks currently available: the built-in set plus any user-authored
 * custom decks read from storage. Custom decks carry `_custom: true`.
 * @returns {object[]}
 */
export function getAllDecks() {
  return DECKS.concat(getCustomDecks());
}

/**
 * Returns a deck by id (built-in or custom), or undefined.
 * @param {string} id
 * @returns {object|undefined}
 */
export function getDeck(id) {
  return getAllDecks().find((d) => d.id === id);
}

/**
 * Groups decks by a lens.
 * @param {'interface'|'level'|'features'} lens
 * @returns {Array<{key:string, label:{pt,en}, decks:object[]}>}
 *   Ordered groups; each group is non-empty.
 */
export function groupByLens(lens) {
  const groups = new Map();

  function push(key, label, deck) {
    if (!groups.has(key)) groups.set(key, { key, label, decks: [] });
    groups.get(key).decks.push(deck);
  }

  getAllDecks().forEach((deck) => {
    if (lens === 'interface') {
      const key = deck.interface || 'other';
      push(key, INTERFACE_LABELS[key] || { pt: key, en: key }, deck);
    } else if (lens === 'level') {
      const key = deck.level || 'iniciacao';
      push(key, { pt: 'material.level.' + key, en: 'material.level.' + key }, deck);
    } else if (lens === 'features') {
      (deck.features || []).forEach((f) => {
        push(f, FEATURE_LABELS[f] || { pt: f, en: f }, deck);
      });
    }
  });

  let ordered = Array.from(groups.values());
  if (lens === 'level') {
    ordered.sort((a, b) => LEVEL_ORDER.indexOf(a.key) - LEVEL_ORDER.indexOf(b.key));
  } else {
    ordered.sort((a, b) => a.key.localeCompare(b.key));
  }
  return ordered;
}

/**
 * Launches a deck's example out of sequence.
 *
 * For relation-backed examples, the curated relation JSON is written to storage under a
 * one-time token and the Relation Builder page is opened with `?open_tab_token=…`,
 * reusing the existing relation-loading + rendering pipeline. For examples that only
 * declare an `href`, the page is opened directly.
 *
 * @param {object} deck
 */
export function launchExample(deck) {
  const ex = deck && deck.example;
  if (!ex) return;

  if (ex.relation) {
    const token = 'mat_ex_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const serialized = JSON.stringify(ex.relation);
    try {
      sessionStorage.setItem(token, serialized);
    } catch (e) {
      try { localStorage.setItem(token, serialized); } catch (_) { /* ignore */ }
    }
    const relName = (ex.relation.name) || deck.id;
    window.open(
      '/relation.html?open_tab_token=' + encodeURIComponent(token) + '&open_tab_rel=' + encodeURIComponent(relName),
      '_blank',
    );
    return;
  }

  if (ex.href) {
    window.open(ex.href, '_blank');
  }
}
