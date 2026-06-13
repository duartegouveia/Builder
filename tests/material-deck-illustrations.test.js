/**
 * Guard: every training-deck illustration stays valid.
 *
 * The Material training decks (the four method-variant decks per topic, built via
 * decks/_method.js) carry inline-SVG illustrations from decks/_illustrations.js,
 * referenced through the slide `image.svg` field. These were originally validated
 * by a one-off script; this test is the standing automated guard so a future edit
 * can't silently drop an illustration or ship a broken SVG.
 *
 * It asserts, by importing the real deck registry:
 *   - the shared illustration library is well-formed, theme-tokenised SVG;
 *   - every slide that declares an image has a well-formed SVG and bilingual alt;
 *   - EVERY method-variant deck has at least one valid illustration, except for an
 *     explicit, self-pruning allowlist of topics that are not yet illustrated. The
 *     allowlist is the migration backlog ("Add visuals to the remaining training
 *     topics"): the test forces each entry to (a) name a real topic and (b) actually
 *     have no illustrations, so once a topic is illustrated its allowlist entry must
 *     be removed — the list can only shrink and cannot hide a dropped illustration.
 *
 * A minimal localStorage double is installed before import because the registry
 * pulls in the custom-deck store.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal localStorage double — the registry imports the custom-deck store.
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => { store.clear(); },
};

const { DECKS } = await import('../client/src/material/content-registry.js');
const { ILLUSTRATIONS } = await import('../client/src/material/decks/_illustrations.js');

/**
 * Migration backlog: topic base ids whose method-variant decks are NOT yet
 * illustrated (tracked by the separate "Add visuals to the remaining training
 * topics" task). Every other method-variant deck MUST carry an illustration.
 *
 * This list is self-pruning: the tests below assert each entry names a real topic
 * AND currently has zero illustrations, so the moment a topic is illustrated its
 * entry must be removed here or the suite fails. The list can only shrink, and it
 * cannot be used to hide a silently-dropped illustration on an already-done topic.
 */
const PENDING_ILLUSTRATION_TOPICS = [
  'relation-validation',
  'relation-formulas',
  'relation-advanced',
  'relation-analytics',
  'relation-datapot',
  'error-propagation',
  'logic-basics',
];

/** Method-variant decks are the ones stamped by decks/_method.js (carry `method`). */
const methodVariantDecks = DECKS.filter((d) => d && d.method);

/** Strips the trailing `--method` suffix to get a topic base id. */
function topicId(deck) {
  return deck.id.replace(/--[a-z]+$/, '');
}

/* ---------------------------------------------------------- SVG validation */

/**
 * Verifies that an SVG string is well-formed: it is rooted in a single <svg>
 * element and every non-self-closing tag is balanced. Throws via assert on failure.
 * @param {string} svg
 * @param {string} label - context for assertion messages
 */
function assertWellFormedSvg(svg, label) {
  assert.equal(typeof svg, 'string', `${label}: svg must be a string`);
  assert.ok(svg.trim().startsWith('<svg'), `${label}: must start with <svg`);
  assert.ok(svg.trim().endsWith('</svg>'), `${label}: must end with </svg>`);

  const open = (svg.match(/<svg[\s>]/g) || []).length;
  const close = (svg.match(/<\/svg>/g) || []).length;
  assert.equal(open, 1, `${label}: expected exactly one <svg> root, found ${open}`);
  assert.equal(close, 1, `${label}: expected exactly one </svg>, found ${close}`);

  // Stack-based balance check over every element tag.
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^>]*?)(\/?)>/g;
  const stack = [];
  let m;
  while ((m = tagRe.exec(svg)) !== null) {
    const closing = m[1] === '/';
    const name = m[2];
    const selfClosing = m[4] === '/';
    if (closing) {
      const top = stack.pop();
      assert.equal(top, name, `${label}: mismatched closing </${name}> (top was <${top}>)`);
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  assert.equal(stack.length, 0, `${label}: unbalanced tags, leftover: ${stack.join(',')}`);
}

/**
 * Verifies the SVG paints with theme tokens and avoids hardcoded colors. The only
 * literal color permitted is white (#fff/#ffffff), used for contrast on top of
 * `var(--primary)` fills. Throws via assert on failure.
 * @param {string} svg
 * @param {string} label
 */
function assertThemeTokenColors(svg, label) {
  assert.ok(svg.includes('var(--'), `${label}: must use at least one theme token (var(--…))`);

  // Hex literals: only white is allowed.
  const hexes = svg.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  for (const hex of hexes) {
    const h = hex.toLowerCase();
    assert.ok(
      h === '#fff' || h === '#ffffff',
      `${label}: hardcoded color ${hex} is not allowed (only white for contrast)`,
    );
  }

  // No rgb()/hsl() functional colors.
  assert.ok(!/\b(rgb|hsl)a?\(/i.test(svg), `${label}: rgb()/hsl() colors are not allowed; use theme tokens`);

  // No CSS named colors on fill/stroke (white is allowed; none/currentColor/inherit are not colors).
  const namedRe = /(?:fill|stroke)="([a-zA-Z]+)"/g;
  const allowedWords = new Set(['none', 'currentcolor', 'inherit', 'white', 'transparent']);
  let nm;
  while ((nm = namedRe.exec(svg)) !== null) {
    const word = nm[1].toLowerCase();
    assert.ok(allowedWords.has(word), `${label}: hardcoded named color "${nm[1]}" is not allowed; use theme tokens`);
  }
}

/** Asserts a value is a bilingual text object with non-empty pt and en strings. */
function assertBilingual(value, label) {
  assert.ok(value && typeof value === 'object', `${label}: must be a {pt,en} object`);
  for (const lang of ['pt', 'en']) {
    assert.equal(typeof value[lang], 'string', `${label}: ${lang} must be a string`);
    assert.ok(value[lang].trim().length > 0, `${label}: ${lang} must be non-empty`);
  }
}

/* ----------------------------------------------------- shared library tests */

test('illustration library exposes at least one illustration', () => {
  assert.ok(ILLUSTRATIONS && typeof ILLUSTRATIONS === 'object');
  assert.ok(Object.keys(ILLUSTRATIONS).length > 0, 'ILLUSTRATIONS map is empty');
});

for (const [name, svg] of Object.entries(ILLUSTRATIONS)) {
  test(`illustration "${name}" is well-formed, theme-tokenised SVG`, () => {
    assertWellFormedSvg(svg, `illustration ${name}`);
    assertThemeTokenColors(svg, `illustration ${name}`);
  });
}

/* ------------------------------------------------ per-slide image validation */

test('every slide image across all decks is a valid SVG with bilingual alt', () => {
  let imagesSeen = 0;
  for (const deck of DECKS) {
    for (const slide of deck.slides || []) {
      if (!slide.image) continue;
      const label = `deck ${deck.id} slide ${slide.id || '?'}`;
      assert.ok('svg' in slide.image, `${label}: image must use the inline-SVG field "svg"`);
      assertWellFormedSvg(slide.image.svg, label);
      assertThemeTokenColors(slide.image.svg, label);
      assertBilingual(slide.image.alt, `${label} alt`);
      imagesSeen++;
    }
  }
  assert.ok(imagesSeen > 0, 'expected at least one illustrated slide in the registry');
});

/* ------------------------- every method-variant deck must be illustrated ----
 * …except topics still on the migration backlog. The backlog is validated to be
 * accurate and self-pruning so it cannot mask a regression.
 */

/** True if the deck has at least one slide carrying an inline-SVG image. */
function isIllustrated(deck) {
  return (deck.slides || []).some((s) => s.image && typeof s.image.svg === 'string');
}

test('there is at least one method-variant deck to guard', () => {
  assert.ok(methodVariantDecks.length > 0, 'no method-variant decks found in the registry');
});

const pendingSet = new Set(PENDING_ILLUSTRATION_TOPICS);

test('pending-illustration allowlist is accurate and self-pruning', () => {
  const topics = new Set(methodVariantDecks.map(topicId));
  for (const topic of PENDING_ILLUSTRATION_TOPICS) {
    // (a) the entry must name a real method-variant topic (no stale ids)
    assert.ok(topics.has(topic), `pending topic "${topic}" is not a registered method-variant topic`);
    // (b) the entry must currently have NO illustrations — once illustrated, remove it here
    const variants = methodVariantDecks.filter((d) => topicId(d) === topic);
    const anyIllustrated = variants.some(isIllustrated);
    assert.ok(
      !anyIllustrated,
      `topic "${topic}" is now illustrated; remove it from PENDING_ILLUSTRATION_TOPICS so the guard enforces it`,
    );
  }
});

for (const deck of methodVariantDecks) {
  if (pendingSet.has(topicId(deck))) continue;
  test(`method-variant deck "${deck.id}" has at least one valid illustration`, () => {
    assert.ok(
      isIllustrated(deck),
      `deck ${deck.id} (${deck.method}) has no illustration: no slide has image.svg ` +
        `(if this topic is intentionally not illustrated yet, add its base id to PENDING_ILLUSTRATION_TOPICS)`,
    );
  });
}
