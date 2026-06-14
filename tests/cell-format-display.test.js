/**
 * Safety-net tests for `formatCellValue` (client/src/core/cell-format.js).
 *
 * formatCellValue is the read-only cell renderer used by the table, cards, and
 * print/view surfaces: given a value + its column kind it returns the HTML
 * string shown in a cell. It was extracted into its own module with a clean
 * boundary, so this file pins down its output across the main data types so a
 * future refactor can't silently change what a cell displays (or stop escaping
 * untrusted text).
 *
 * A single jsdom window is installed as the ambient DOM because the shared
 * escapeHtml() helper builds a throwaway element to entity-encode text. `t` is a
 * runtime global the renderer reaches for on the `button` kind only.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
globalThis.t = (k) => k;
globalThis.tf = (k) => k;

const { formatCellValue } = await import('../client/src/core/cell-format.js');
const { state } = await import('../client/src/core/state.js');
const { setOptionsDeps, invalidateOptionsSourceCache } = await import('../client/src/core/options.js');

/* ------------------------------- empties --------------------------------- */

test('formatCellValue: null and undefined render as the empty string', () => {
  assert.equal(formatCellValue(null, 'string', 'c', null), '');
  assert.equal(formatCellValue(undefined, 'string', 'c', null), '');
  // Even kinds with rich renderers short-circuit on a null value.
  assert.equal(formatCellValue(null, 'number', 'c', null), '');
  assert.equal(formatCellValue(null, 'boolean', 'c', null), '');
});

/* ------------------------------- escaping -------------------------------- */

test('formatCellValue: plain strings are HTML-escaped, not passed through raw', () => {
  const out = formatCellValue('<b>x</b>', 'string', 'c', null);
  assert.equal(out, '&lt;b&gt;x&lt;/b&gt;');
  assert.ok(!out.includes('<b>'), 'raw markup must not survive');
});

test('formatCellValue: ampersands and quotes are entity-encoded', () => {
  assert.equal(formatCellValue('a & b', 'string', 'c', null), 'a &amp; b');
});

/* ------------------------------- numbers --------------------------------- */

test('formatCellValue: numbers render inside a number-cell-display span', () => {
  const out = formatCellValue(42, 'number', 'c', null);
  assert.ok(out.includes('number-cell-display'), 'wrapped in the number cell span');
  assert.ok(out.includes('42'), 'shows the value');
});

test('formatCellValue: numeric strings are parsed and displayed as numbers', () => {
  const out = formatCellValue('3.14', 'number', 'c', null);
  assert.ok(out.includes('number-cell-display'));
  assert.ok(out.includes('3.14'));
});

/* ------------------------------- booleans -------------------------------- */

test('formatCellValue: booleans render the true/false glyph spans', () => {
  const t = formatCellValue(true, 'boolean', 'c', null);
  const f = formatCellValue(false, 'boolean', 'c', null);
  assert.ok(t.includes('bool-display-true') && t.includes('✓'));
  assert.ok(f.includes('bool-display-false') && f.includes('✗'));
});

/* ------------------------------- textarea -------------------------------- */

test('formatCellValue: textarea is truncated to a 50-char preview with ellipsis', () => {
  const out = formatCellValue('a'.repeat(60), 'textarea', 'c', null);
  assert.ok(out.includes('multiline-preview'));
  assert.ok(out.endsWith('...</span>'), 'long text gets an ellipsis');
  // exactly 50 visible chars before the ellipsis
  assert.ok(out.includes('a'.repeat(50)));
  assert.ok(!out.includes('a'.repeat(51)));
});

test('formatCellValue: short textarea is shown without an ellipsis', () => {
  const out = formatCellValue('short', 'textarea', 'c', null);
  assert.ok(out.includes('>short</span>'));
  assert.ok(!out.includes('...'));
});

/* ----------------------------- select / radio ---------------------------- */

// The select/radio branch resolves the saved key against the column's options
// via getColumnOptions(state, ...), reading the imported `state` singleton (not
// the `st` argument). These tests seed `state.options` so the labeled-option
// branch (the common real case) is exercised, not just the raw-key fallback.

test('formatCellValue: select with no matching option falls back to the raw key', () => {
  const out = formatCellValue('UNKNOWN', 'select', 'noSuchCol', null);
  assert.ok(out.includes('select-display-key'));
  assert.ok(out.includes('UNKNOWN'));
});

test('formatCellValue: select resolves a saved key to its option label', () => {
  state.options = { status: { open: 'Open', closed: 'Closed' } };
  try {
    const out = formatCellValue('open', 'select', 'status', null);
    assert.ok(out.includes('select-display'), 'uses the select-display span');
    assert.ok(!out.includes('select-display-key'), 'not the raw-key fallback');
    assert.ok(out.includes('Open'), 'shows the option label');
    assert.ok(!out.includes('>open<'), 'does not show the raw key as the label');
  } finally {
    state.options = {};
  }
});

test('formatCellValue: radio resolves a saved key to its option label with the radio span', () => {
  state.options = { priority: { hi: 'High', lo: 'Low' } };
  try {
    const out = formatCellValue('hi', 'radio', 'priority', null);
    assert.ok(out.includes('radio-display'), 'uses the radio-display span');
    assert.ok(!out.includes('select-display-key'), 'not the raw-key fallback');
    assert.ok(out.includes('High'), 'shows the option label, not the key');
  } finally {
    state.options = {};
  }
});

test('formatCellValue: select still falls back to the raw key when that key is absent from the options', () => {
  state.options = { status: { open: 'Open' } };
  try {
    const out = formatCellValue('archived', 'select', 'status', null);
    assert.ok(out.includes('select-display-key'), 'unknown key uses the fallback span');
    assert.ok(out.includes('archived'), 'shows the unresolved raw key');
  } finally {
    state.options = {};
  }
});

test('formatCellValue: multi-value select renders each saved key as its label, joined with <br>', () => {
  state.options = { tags: { a: 'Alpha', b: 'Beta', c: 'Gamma' } };
  try {
    const out = formatCellValue(['a', 'c'], 'multi_select', 'tags', null);
    assert.equal(out, '<span class="select-display">Alpha</span><br><span class="select-display">Gamma</span>');
  } finally {
    state.options = {};
  }
});

test('formatCellValue: a single multi-value select value still resolves to its label', () => {
  state.options = { tags: { a: 'Alpha', b: 'Beta' } };
  try {
    const out = formatCellValue('b', 'multi_select', 'tags', null);
    assert.ok(out.includes('select-display'));
    assert.ok(out.includes('Beta'));
    assert.ok(!out.includes('select-display-key'));
  } finally {
    state.options = {};
  }
});

test('formatCellValue: inline att options on the relation are i18n-resolved to the current language', () => {
  const prevLang = global.window.currentLang;
  global.window.currentLang = 'pt';
  state.relation = {
    columns: {
      kind: { attribute_kind: ['select'], options: { x: { pt: 'Caixa', en: 'Box' } } }
    }
  };
  try {
    const out = formatCellValue('x', 'select', 'kind', null);
    assert.ok(out.includes('select-display'));
    assert.ok(out.includes('Caixa'), 'resolves the pt label');
    assert.ok(!out.includes('Box'), 'does not leak the other-language label');
    assert.ok(!out.includes('select-display-key'), 'not the raw-key fallback');
  } finally {
    state.relation = null;
    global.window.currentLang = prevLang;
  }
});

/* --------------------- select with external options_source ----------------
 * When a select/radio column declares `options_source: {entity, name}`,
 * getColumnOptions -> loadOptionsFromSource pulls the labels from another
 * entity's rows (name/key/value columns) instead of an inline option map.
 * These tests inject that source entity via setOptionsDeps({all_entities}) and
 * assert the cell shows the shared list's label, not the raw saved key.
 * loadOptionsFromSource caches per `entity::name`, so each test invalidates the
 * cache and resets the injected deps in its finally block.
 */

test('formatCellValue: select resolves a key to its label from an external options_source entity', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string' },
      items: [
        ['ticket_status', 'open', 'Open'],
        ['ticket_status', 'closed', 'Closed'],
        ['other_list', 'open', 'Should Not Win'],
      ],
    },
  } });
  state.relation = {
    columns: {
      status: { attribute_kind: ['select'], options_source: { entity: 'StatusList', name: 'ticket_status' } },
    },
  };
  try {
    const out = formatCellValue('open', 'select', 'status', null);
    assert.ok(out.includes('select-display'), 'uses the select-display span');
    assert.ok(!out.includes('select-display-key'), 'not the raw-key fallback');
    assert.ok(out.includes('Open'), 'shows the shared list label');
    assert.ok(!out.includes('>open<'), 'does not show the raw key as the label');
    assert.ok(!out.includes('Should Not Win'), 'rows for other source names are filtered out');
  } finally {
    state.relation = null;
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('formatCellValue: options_source value can be an i18n object resolved to the current language', () => {
  const prevLang = global.window.currentLang;
  global.window.currentLang = 'pt';
  setOptionsDeps({ all_entities: {
    KindList: {
      columns: { name: 'string', key: 'string', value: 'i18n' },
      items: [
        ['kinds', 'box', { pt: 'Caixa', en: 'Box' }],
      ],
    },
  } });
  state.relation = {
    columns: {
      kind: { attribute_kind: ['select'], options_source: { entity: 'KindList', name: 'kinds' } },
    },
  };
  try {
    const out = formatCellValue('box', 'select', 'kind', null);
    assert.ok(out.includes('select-display'), 'uses the select-display span');
    assert.ok(!out.includes('select-display-key'), 'not the raw-key fallback');
    assert.ok(out.includes('Caixa'), 'resolves the pt label from the source value');
    assert.ok(!out.includes('Box'), 'does not leak the other-language label');
  } finally {
    state.relation = null;
    global.window.currentLang = prevLang;
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('formatCellValue: options_source rows with active === false are excluded, so their key falls back', () => {
  setOptionsDeps({ all_entities: {
    StageList: {
      columns: { name: 'string', key: 'string', value: 'string', active: 'boolean' },
      items: [
        ['stage', 'draft', 'Draft', true],
        ['stage', 'retired', 'Retired', false],
      ],
    },
  } });
  state.relation = {
    columns: {
      stage: { attribute_kind: ['select'], options_source: { entity: 'StageList', name: 'stage' } },
    },
  };
  try {
    const active = formatCellValue('draft', 'select', 'stage', null);
    assert.ok(active.includes('select-display') && !active.includes('select-display-key'), 'active row resolves');
    assert.ok(active.includes('Draft'), 'shows the active row label');

    const inactive = formatCellValue('retired', 'select', 'stage', null);
    assert.ok(inactive.includes('select-display-key'), 'inactive key uses the fallback span');
    assert.ok(inactive.includes('retired'), 'shows the unresolved raw key');
    assert.ok(!inactive.includes('Retired'), 'the inactive row label is not used');
  } finally {
    state.relation = null;
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('formatCellValue: options_source colors render a colored dot before the label', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string', color: 'string' },
      items: [
        ['status', 'open', 'Open', '#00ff00'],
        ['status', 'closed', 'Closed', null],
      ],
    },
  } });
  state.relation = {
    columns: {
      status: { attribute_kind: ['select'], options_source: { entity: 'StatusList', name: 'status' } },
    },
  };
  try {
    const colored = formatCellValue('open', 'select', 'status', null);
    assert.ok(colored.includes('select-display'), 'uses the select-display span');
    assert.ok(colored.includes('select-option-dot'), 'renders the color dot');
    assert.ok(colored.includes('background:#00ff00'), 'dot carries the row color');
    assert.ok(colored.includes('Open'), 'still shows the label');

    // A row with no color value resolves the label but gets no dot.
    const uncolored = formatCellValue('closed', 'select', 'status', null);
    assert.ok(uncolored.includes('Closed'), 'still shows the label');
    assert.ok(!uncolored.includes('select-option-dot'), 'no dot when the row has no color');
  } finally {
    state.relation = null;
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('formatCellValue: inline-option selects render no color dot', () => {
  state.options = { status: { open: 'Open' } };
  try {
    const out = formatCellValue('open', 'select', 'status', null);
    assert.ok(out.includes('Open'));
    assert.ok(!out.includes('select-option-dot'), 'inline options carry no colors');
  } finally {
    state.options = {};
  }
});

/* ------------------------------- password -------------------------------- */

test('formatCellValue: passwords are masked, never revealing the value', () => {
  const out = formatCellValue('hunter2', 'password', 'c', null);
  assert.ok(out.includes('password-cell-mask'));
  assert.ok(!out.includes('hunter2'), 'secret must not appear in the output');
});

/* -------------------------------- color ---------------------------------- */

test('formatCellValue: color renders a swatch styled with the value plus the literal', () => {
  const out = formatCellValue('#ff0000', 'color', 'c', null);
  assert.ok(out.includes('color-cell-swatch'));
  assert.ok(out.includes('background:#ff0000'));
  assert.ok(out.includes('#ff0000'));
});

/* ------------------------------- url / email ----------------------------- */

test('formatCellValue: url renders a safe target=_blank anchor', () => {
  const out = formatCellValue('https://example.com', 'url', 'c', null);
  assert.ok(out.startsWith('<a href="https://example.com"'));
  assert.ok(out.includes('rel="noopener"'));
  assert.ok(out.includes('target="_blank"'));
});

test('formatCellValue: email renders a mailto anchor', () => {
  const out = formatCellValue('a@b.com', 'email', 'c', null);
  assert.equal(out, '<a href="mailto:a@b.com">a@b.com</a>');
});

/* ------------------------------- relation -------------------------------- */

test('formatCellValue: a non-association relation shows a row-count icon', () => {
  const out = formatCellValue({ items: [1, 2, 3] }, 'relation', 'r', null);
  assert.ok(out.includes('relation-cell-icon'));
  assert.ok(out.includes('📋 3'));
});

test('formatCellValue: an empty relation shows a zero count', () => {
  const out = formatCellValue({ items: [] }, 'relation', 'r', null);
  assert.ok(out.includes('📋 0'));
});

/* ------------------------- arrays / generic objects ---------------------- */

test('formatCellValue: arrays of scalars join with <br> and escape each item', () => {
  const out = formatCellValue(['x', '<y>'], 'string', 'c', null);
  assert.equal(out, 'x<br>&lt;y&gt;');
});

test('formatCellValue: generic objects render key/value pairs with escaped values', () => {
  const out = formatCellValue({ a: 1, b: '<z>' }, 'object', 'c', null);
  assert.ok(out.includes('<b>a</b>: 1'));
  assert.ok(out.includes('<b>b</b>: &lt;z&gt;'));
  assert.ok(out.includes('<br>'));
});

test('formatCellValue: an empty object renders as the empty string', () => {
  assert.equal(formatCellValue({}, 'object', 'c', null), '');
});
