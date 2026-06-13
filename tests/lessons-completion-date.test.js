import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installFakeDocument,
  installFakeLocalStorage,
  installFakeFetch
} from './helpers/fake-dom.js';

// Install DOM / storage / network doubles BEFORE importing the module: its
// top-level pulls in state.js and rendering helpers read `document`,
// `localStorage`, and `fetch`, so they must already be global at import time.
installFakeDocument();
installFakeLocalStorage();
installFakeFetch();

const {
  formatCompletionDate,
  getLessonCompletionDate
} = await import('../client/src/ui/lesson-panel.js');

function setLang(lang) {
  globalThis.window = globalThis.window || {};
  globalThis.window.currentLang = lang;
}

function seedCompletedLessons(map) {
  globalThis.localStorage.setItem('lesson_completed_lessons', JSON.stringify(map));
}

/* ---------------------------------------------------------------------------
 * formatCompletionDate — valid input
 * ------------------------------------------------------------------------- */

test('formatCompletionDate: a valid ISO instant yields a non-empty localized date', () => {
  setLang('pt');
  const out = formatCompletionDate('2026-06-13T10:30:00.000Z');
  assert.equal(typeof out, 'string');
  assert.ok(out.length > 0, 'a renderable date string is produced');
  // The 2026 year is part of a { year:'numeric' } short date in every locale.
  assert.ok(out.includes('2026'), 'the formatted date carries the year');
});

test('formatCompletionDate: accepts a date-only ISO value', () => {
  setLang('en');
  const out = formatCompletionDate('2026-06-13');
  assert.ok(out.length > 0, 'a date-only ISO is still formatted');
  assert.ok(out.includes('2026'), 'the formatted date carries the year');
});

/* ---------------------------------------------------------------------------
 * formatCompletionDate — missing / unparseable input degrades to ''
 * ------------------------------------------------------------------------- */

test('formatCompletionDate: missing / empty / unparseable input returns ""', () => {
  setLang('pt');
  assert.equal(formatCompletionDate(undefined), '', 'undefined → ""');
  assert.equal(formatCompletionDate(null), '', 'null → ""');
  assert.equal(formatCompletionDate(''), '', 'empty string → ""');
  assert.equal(formatCompletionDate('not-a-date'), '', 'garbage → ""');
  assert.equal(formatCompletionDate('2026-13-45'), '', 'out-of-range parts → ""');
});

/* ---------------------------------------------------------------------------
 * formatCompletionDate — locale follows window.currentLang
 * ------------------------------------------------------------------------- */

test('formatCompletionDate: passes window.currentLang as the locale', () => {
  // The actual localized rendering depends on the runtime's ICU data (which may
  // be trimmed), so assert on the locale argument the formatter selects rather
  // than on locale-specific output.
  const iso = '2026-01-05T12:00:00.000Z';
  const orig = Date.prototype.toLocaleDateString;
  const seen = [];
  Date.prototype.toLocaleDateString = function (locale, opts) {
    seen.push(locale);
    return orig.call(this, locale, opts);
  };
  try {
    setLang('de');
    formatCompletionDate(iso);
    setLang('fr');
    formatCompletionDate(iso);
  } finally {
    Date.prototype.toLocaleDateString = orig;
  }

  assert.deepEqual(seen, ['de', 'fr'], 'the current language drives the locale');
});

test('formatCompletionDate: falls back to pt when no language is set', () => {
  globalThis.window = globalThis.window || {};
  delete globalThis.window.currentLang;
  const out = formatCompletionDate('2026-06-13T10:30:00.000Z');
  assert.ok(out.length > 0, 'an absent language still yields a date (pt fallback)');
});

/* ---------------------------------------------------------------------------
 * getLessonCompletionDate — reads the synced completion cache
 * ------------------------------------------------------------------------- */

test('getLessonCompletionDate: returns the formatted date for a completed lesson', () => {
  setLang('pt');
  seedCompletedLessons({ L1: { date: '2026-06-13T10:30:00.000Z', points: 50 } });

  const out = getLessonCompletionDate('L1');
  assert.ok(out.length > 0, 'a completed lesson yields a formatted date');
  assert.ok(out.includes('2026'), 'the cached date is formatted');
});

test('getLessonCompletionDate: returns "" for an unknown lesson', () => {
  setLang('pt');
  seedCompletedLessons({ L1: { date: '2026-06-13T10:30:00.000Z', points: 50 } });

  assert.equal(getLessonCompletionDate('UNKNOWN'), '', 'no cache entry → ""');
});

test('getLessonCompletionDate: returns "" when the cached entry has no usable date', () => {
  setLang('pt');
  seedCompletedLessons({ L1: { points: 50 }, L2: { date: 'garbage', points: 30 } });

  assert.equal(getLessonCompletionDate('L1'), '', 'missing date → ""');
  assert.equal(getLessonCompletionDate('L2'), '', 'unparseable cached date → ""');
});
