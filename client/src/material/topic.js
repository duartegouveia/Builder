/**
 * @file topic.js — Content-layer helper that expands a commercial "topic" into the four
 * time-variant deck objects (2 / 5 / 10 / 20 minutes) consumed unchanged by the foundation
 * deck engine and hub.
 *
 * A *topic* groups the shared identity of a piece of commercial material (interface, level,
 * advanced-feature tags, the live example, a printable handout) with four independent slide
 * decks — one per supported duration. Each duration tells a coherent, self-contained story
 * for its length (an elevator pitch at 2 min, a full walkthrough at 20 min), not a truncation
 * of the longest variant.
 *
 * `defineTopic` returns an array of four standard deck objects (see
 * {@link module:material/content-registry} for the deck schema). This keeps content authoring
 * DRY while reusing the existing engine, hub, example launcher and handout system as-is.
 *
 * @module material/topic
 */

/** Supported deck durations, in minutes. */
export const TOPIC_DURATIONS = [2, 5, 10, 20];

/**
 * Expands a topic specification into the four time-variant deck objects.
 *
 * @param {object} spec
 * @param {string} spec.id - Stable topic id; each variant becomes `<id>-<min>min`.
 * @param {string} spec.interface - Tool key (see INTERFACE_LABELS).
 * @param {'iniciacao'|'intermedio'|'avancado'} spec.level
 * @param {string[]} [spec.features] - Advanced-feature tags (see FEATURE_LABELS).
 * @param {{pt:string,en:string}} spec.title
 * @param {{pt:string,en:string}} [spec.subtitle]
 * @param {object} [spec.example] - Shared live example ({tool,label,href?|relation?}).
 * @param {{pt:string[],en:string[]}} [spec.handout] - Default handout for every variant.
 * @param {Object<number,{slides:Array<object>, handout?:{pt:string[],en:string[]}, subtitle?:{pt:string,en:string}}>} spec.variants
 *   Map keyed by duration (2/5/10/20). Each entry carries that variant's slides and may
 *   override the handout/subtitle.
 * @returns {Array<object>} Four deck objects, in ascending duration order.
 */
export function defineTopic(spec) {
  return TOPIC_DURATIONS.filter((min) => spec.variants && spec.variants[min]).map((min) => {
    const v = spec.variants[min];
    return {
      id: spec.id + '-' + min + 'min',
      topic: spec.id,
      durationVariant: min,
      interface: spec.interface,
      level: spec.level,
      features: spec.features || [],
      title: {
        pt: spec.title.pt + ' · ' + min + ' min',
        en: spec.title.en + ' · ' + min + ' min',
      },
      subtitle: v.subtitle || spec.subtitle,
      estimatedMinutes: min,
      example: spec.example,
      handout: v.handout || spec.handout,
      slides: v.slides,
    };
  });
}
