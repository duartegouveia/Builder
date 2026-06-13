/**
 * @file _method.js — Shared helpers for the four pedagogical teaching methods.
 *
 * Every topic in the Material section is taught through FOUR methods:
 *
 *   - demonstrativo  (base / default)  — the trainer demonstrates each step live
 *   - expositivo     (quick)           — a short, lecture-style overview
 *   - desafio        (challenge)       — learners solve a posed problem
 *   - grupo          (group work)      — learners work in teams with assigned roles
 *
 * Each method is published as its own deck (so all four are independently
 * discoverable in the hub) but the four variants of a topic share the same
 * `interface`, `level`, `features` and live `example`. {@link methodDeck} stamps a
 * single method variant from a topic `base` plus the method-specific content, keeping
 * each topic file focused on the actual teaching material.
 *
 * This is content/config only — it does not touch the slide engine, the hub, the
 * handout system or the example launcher (the foundation).
 *
 * @module material/decks/_method
 */

/** Ordered method keys (demonstrativo is always the base/default). */
export const METHOD_KEYS = ['demonstrativo', 'expositivo', 'desafio', 'grupo'];

/**
 * Bilingual metadata per method: a short label and a one-word "kind" tag used to
 * decorate the deck subtitle so the method is obvious in the hub without any engine
 * change.
 * @type {Object<string, {label:{pt:string,en:string}, tag:{pt:string,en:string}}>}
 */
export const METHOD_META = {
  demonstrativo: {
    label: { pt: 'Demonstrativo', en: 'Demonstrative' },
    tag: { pt: 'base', en: 'base' },
  },
  expositivo: {
    label: { pt: 'Expositivo', en: 'Expository' },
    tag: { pt: 'rápido', en: 'quick' },
  },
  desafio: {
    label: { pt: 'Desafio proposto', en: 'Proposed challenge' },
    tag: { pt: 'prática', en: 'practice' },
  },
  grupo: {
    label: { pt: 'Trabalho de grupo', en: 'Group work' },
    tag: { pt: 'equipa', en: 'team' },
  },
};

/**
 * Joins a base subtitle with a method-specific framing line, bilingually.
 * @param {{pt:string,en:string}} base
 * @param {{pt:string,en:string}} extra
 * @returns {{pt:string,en:string}}
 */
export function subtitleWith(base, extra) {
  return {
    pt: (extra && extra.pt) || base.pt,
    en: (extra && extra.en) || base.en,
  };
}

/**
 * Builds a single method-variant deck from a topic base and method-specific content.
 *
 * @param {object} base - Shared topic definition:
 *   `{ id, interface, level, features:string[], title:{pt,en}, subtitle:{pt,en}, example? }`.
 * @param {('demonstrativo'|'expositivo'|'desafio'|'grupo')} methodKey
 * @param {object} content - Method-specific content:
 *   `{ estimatedMinutes:number, subtitle?:{pt,en}, handout:{pt:string[],en:string[]}, slides:Array }`.
 * @returns {object} A complete deck object conforming to the registry schema.
 */
export function methodDeck(base, methodKey, content) {
  const meta = METHOD_META[methodKey];
  const label = meta ? meta.label : { pt: methodKey, en: methodKey };
  const deck = {
    id: base.id + '--' + methodKey,
    interface: base.interface,
    level: base.level,
    features: base.features || [],
    method: methodKey,
    methodLabel: label,
    title: {
      pt: base.title.pt + ' — ' + label.pt,
      en: base.title.en + ' — ' + label.en,
    },
    subtitle: content.subtitle || base.subtitle,
    estimatedMinutes: content.estimatedMinutes,
    handout: content.handout,
    slides: content.slides,
  };
  if (base.example) deck.example = base.example;
  return deck;
}

/**
 * Convenience: builds all four method decks for a topic in canonical order.
 * @param {object} base - Shared topic definition (see {@link methodDeck}).
 * @param {Object<string, object>} byMethod - Map of methodKey → method content.
 * @returns {object[]} Four decks (demonstrativo, expositivo, desafio, grupo).
 */
export function buildTopicDecks(base, byMethod) {
  return METHOD_KEYS.filter((k) => byMethod[k]).map((k) => methodDeck(base, k, byMethod[k]));
}
