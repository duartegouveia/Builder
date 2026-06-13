/**
 * Regression tests for the import flow's XSS hardening — client/src/data/import.js.
 *
 * Cell values come from an arbitrary uploaded file and are displayed across
 * several import screens (preview, column mapping, the editable review/retry
 * step, and the overwrite-confirm diff). Task #302 escaped the preview; the rest
 * of the flow must NOT insert a raw imported value into the page via innerHTML.
 *
 * The screens built with innerHTML go through one of two safe paths:
 *   - the shared `escapeAttr` helper (preview cells, overwrite diff, review error
 *     messages, retry-input values), or
 *   - `textContent` (column-mapping source labels / dropdown options, toasts),
 *     which never interprets markup.
 *
 * `buildRetryInputHtml` is the exported HTML-building helper that renders an
 * imported value back into an editable control, so it is the surface this file
 * locks down: a crafted payload must come back as escaped raw text in every
 * editor variant, never as live markup that the browser would execute.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

const { buildRetryInputHtml: _buildRetryInputHtml } = await import('../client/src/data/import.js');

// buildRetryInputHtml resolves boolean option labels through an injected `t`.
// Pass an isolated stub via opts rather than mutating the shared global
// `window.t`, so this file neither perturbs nor is perturbed by other test
// files' globals and the editor variant under test renders deterministically.
const t = (k) => {
  if (k === 'relation.common.yes') return 'Yes';
  if (k === 'relation.common.no') return 'No';
  return k;
};

/** Wrapper that injects the isolated `t` stub into every call. */
function buildRetryInputHtml(st, field, raw, rowIndex, opts = {}) {
  return _buildRetryInputHtml(st, field, raw, rowIndex, { ...opts, t });
}

// A couple of classic injection payloads an uploaded file could carry.
const SCRIPT_PAYLOAD = '<script>alert(1)</script>';
const IMG_PAYLOAD = '"><img src=x onerror=alert(1)>';

// Mirrors the state shape getValueOptionsForColumn needs to resolve dropdown
// options (matches tests/import-retry-editors.test.js).
function makeState(columns) {
  const names = Object.keys(columns);
  const types = names.map((n) => {
    const def = columns[n];
    if (typeof def === 'string') {
      if (def === 'checkbox') return 'boolean';
      if (def === 'number') return 'number';
      if (def === 'date') return 'date';
      if (def === 'select' || def === 'radio_button') return 'select';
      return def;
    }
    return (def.attribute_kind && def.attribute_kind[0]) || 'string';
  });
  return {
    relation: { columns, items: [] },
    columnNames: names,
    columnTypes: types,
    columnAtts: names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null)),
    options: {},
  };
}

/**
 * Asserts the payload was neutralized: the raw value never appears verbatim and
 * no live `<script>`/`<img>` tag is emitted. Once `<`/`>`/`"` are escaped the
 * payload survives only as inert text (e.g. the bytes `onerror=alert(1)` may
 * remain as escaped text — that is harmless, so it is intentionally NOT flagged).
 */
function assertNoLiveMarkup(html, payload) {
  assert.ok(!html.includes(payload), 'the raw payload must not appear verbatim');
  assert.doesNotMatch(html, /<script/i, 'a live <script> tag must never be emitted');
  assert.doesNotMatch(html, /<img/i, 'a live <img> tag must never be emitted');
  // The payload's dangerous characters must be HTML-escaped, not raw.
  assert.ok(!/[<>]/.test(payload) || html.includes('&lt;') || html.includes('&gt;'),
    'angle brackets in the payload must be escaped');
}

test('text-input editor escapes a <script> payload', () => {
  const st = makeState({ name: 'text' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'name', kind: 'text' }, SCRIPT_PAYLOAD, 1);
  assertNoLiveMarkup(html, SCRIPT_PAYLOAD);
  assert.match(html, /&lt;script&gt;/);
});

test('text-input editor escapes an attribute-breaking img/onerror payload', () => {
  const st = makeState({ name: 'text' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'name', kind: 'text' }, IMG_PAYLOAD, 1);
  assertNoLiveMarkup(html, IMG_PAYLOAD);
  // The closing quote that would break out of value="..." must be escaped.
  assert.match(html, /&quot;&gt;&lt;img/);
});

test('numeric column falls back to a text input and still escapes the payload', () => {
  const st = makeState({ total: 'number' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'total', kind: 'number' }, IMG_PAYLOAD, 1);
  // A non-numeric value uses the text fallback; it must remain escaped.
  assert.match(html, /<input type="text"/);
  assertNoLiveMarkup(html, IMG_PAYLOAD);
});

test('date column falls back to a text input and still escapes the payload', () => {
  const st = makeState({ when: 'date' });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'when', kind: 'date' }, SCRIPT_PAYLOAD, 1);
  assert.match(html, /<input type="text"/);
  assertNoLiveMarkup(html, SCRIPT_PAYLOAD);
});

test('option-backed column escapes an out-of-list payload', () => {
  const st = makeState({ status: { attribute_kind: ['select'], options: { open: 'Open' } } });
  const html = buildRetryInputHtml(st, { srcIdx: 0, destCol: 'status', kind: 'select' }, IMG_PAYLOAD, 1);
  // Escaping is the invariant under test and holds whether the value renders as a
  // dropdown (when options resolve) or via the text fallback — in BOTH cases the
  // crafted payload must come back escaped, never as live markup.
  assertNoLiveMarkup(html, IMG_PAYLOAD);
  // When the dropdown does render, the preserved unknown value is injected into
  // both the <option> value attribute and its text — assert both are escaped.
  if (/<select/.test(html)) {
    assert.match(html, /<option value="&quot;&gt;&lt;img[^"]*" selected>&quot;&gt;&lt;img/);
  }
});
