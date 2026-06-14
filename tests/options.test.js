/**
 * Safety-net tests for `loadOptionsFromSource` (client/src/core/options.js).
 *
 * loadOptionsFromSource pulls a shared option list out of another entity's rows
 * (a source entity with `name`/`key`/`value` columns, plus optional `color`,
 * `active`, and `order` columns). Task #491 pinned down label resolution, i18n
 * values, and the `active` filter. This file covers the two branches that were
 * left out of scope and that nothing else exercises:
 *
 *   - the `order` column, which re-sorts the returned options, and
 *   - the `color` column, which builds a per-key colors map (null when absent).
 *
 * A regression in either would silently scramble a shared list's choice order or
 * drop its color coding with no test catching it.
 *
 * The module is driven directly (no DOM needed): the source entity is injected
 * via setOptionsDeps({ all_entities }) and the per-`entity::name` cache is
 * cleared between cases so each test sees a fresh load.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { loadOptionsFromSource, getColumnOptionColors, setOptionsDeps, invalidateOptionsSourceCache } =
  await import('../client/src/core/options.js');

function att(entity, name) {
  return { options_source: { entity, name } };
}

/* --------------------------------- order --------------------------------- */

test('loadOptionsFromSource: an order column re-sorts the options by that order', () => {
  setOptionsDeps({ all_entities: {
    PriorityList: {
      columns: { name: 'string', key: 'string', value: 'string', order: 'number' },
      items: [
        ['priority', 'low', 'Low', 3],
        ['priority', 'high', 'High', 1],
        ['priority', 'medium', 'Medium', 2],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('PriorityList', 'priority'));
    assert.ok(res, 'source resolves');
    // Insertion order of the returned options map reflects the `order` column,
    // not the original row order.
    assert.deepEqual(Object.keys(res.options), ['high', 'medium', 'low']);
    assert.deepEqual(res.options, { high: 'High', medium: 'Medium', low: 'Low' });
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: a missing order value sorts as 0 (ahead of positive orders)', () => {
  setOptionsDeps({ all_entities: {
    PriorityList: {
      columns: { name: 'string', key: 'string', value: 'string', order: 'number' },
      items: [
        ['priority', 'b', 'B', 2],
        ['priority', 'noorder', 'NoOrder', null],
        ['priority', 'a', 'A', 1],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('PriorityList', 'priority'));
    // null order falls back to 0, landing ahead of the order-1 and order-2 rows.
    assert.deepEqual(Object.keys(res.options), ['noorder', 'a', 'b']);
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: rows sharing an order value keep their source order (stable sort)', () => {
  setOptionsDeps({ all_entities: {
    PriorityList: {
      columns: { name: 'string', key: 'string', value: 'string', order: 'number' },
      items: [
        ['priority', 'first', 'First', 1],
        ['priority', 'second', 'Second', 1],
        ['priority', 'third', 'Third', 1],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('PriorityList', 'priority'));
    // Equal order values must not be reshuffled — source order wins.
    assert.deepEqual(Object.keys(res.options), ['first', 'second', 'third']);
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: without an order column the original row order is preserved', () => {
  setOptionsDeps({ all_entities: {
    PriorityList: {
      columns: { name: 'string', key: 'string', value: 'string' },
      items: [
        ['priority', 'low', 'Low'],
        ['priority', 'high', 'High'],
        ['priority', 'medium', 'Medium'],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('PriorityList', 'priority'));
    assert.deepEqual(Object.keys(res.options), ['low', 'high', 'medium']);
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

/* --------------------------------- colors -------------------------------- */

test('loadOptionsFromSource: a color column builds a per-key colors map', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string', color: 'string' },
      items: [
        ['status', 'open', 'Open', '#00ff00'],
        ['status', 'closed', 'Closed', '#ff0000'],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('StatusList', 'status'));
    assert.ok(res, 'source resolves');
    assert.deepEqual(res.colors, { open: '#00ff00', closed: '#ff0000' });
    // labels still resolve alongside the colors map
    assert.deepEqual(res.options, { open: 'Open', closed: 'Closed' });
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: colors is null when the source has no color column', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string' },
      items: [
        ['status', 'open', 'Open'],
        ['status', 'closed', 'Closed'],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('StatusList', 'status'));
    assert.ok(res, 'source resolves');
    assert.equal(res.colors, null);
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: a missing color value maps to null while present colors are kept', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string', color: 'string' },
      items: [
        ['status', 'open', 'Open', '#00ff00'],
        ['status', 'closed', 'Closed', null],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('StatusList', 'status'));
    assert.deepEqual(res.colors, { open: '#00ff00', closed: null });
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('loadOptionsFromSource: order and colors compose — colors follow the re-sorted keys', () => {
  setOptionsDeps({ all_entities: {
    LabelList: {
      columns: { name: 'string', key: 'string', value: 'string', color: 'string', order: 'number' },
      items: [
        ['labels', 'b', 'B', '#0000ff', 2],
        ['labels', 'a', 'A', '#ff0000', 1],
      ],
    },
  } });
  try {
    const res = loadOptionsFromSource(att('LabelList', 'labels'));
    assert.deepEqual(Object.keys(res.options), ['a', 'b']);
    assert.deepEqual(res.colors, { a: '#ff0000', b: '#0000ff' });
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

/* --------------------------- getColumnOptionColors ----------------------- */

test('getColumnOptionColors: returns the per-key colors map for a source-backed column', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string', color: 'string' },
      items: [
        ['status', 'open', 'Open', '#00ff00'],
        ['status', 'closed', 'Closed', '#ff0000'],
      ],
    },
  } });
  const st = { relation: { columns: {
    status: { attribute_kind: ['select'], options_source: { entity: 'StatusList', name: 'status' } },
  } } };
  try {
    assert.deepEqual(getColumnOptionColors(st, 'status'), { open: '#00ff00', closed: '#ff0000' });
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('getColumnOptionColors: returns null when the source has no color column', () => {
  setOptionsDeps({ all_entities: {
    StatusList: {
      columns: { name: 'string', key: 'string', value: 'string' },
      items: [['status', 'open', 'Open']],
    },
  } });
  const st = { relation: { columns: {
    status: { attribute_kind: ['select'], options_source: { entity: 'StatusList', name: 'status' } },
  } } };
  try {
    assert.equal(getColumnOptionColors(st, 'status'), null);
  } finally {
    invalidateOptionsSourceCache();
    setOptionsDeps({});
  }
});

test('getColumnOptionColors: returns null for an inline-options column (no source)', () => {
  const st = { relation: { columns: {
    status: { attribute_kind: ['select'], options: { open: 'Open' } },
  } } };
  assert.equal(getColumnOptionColors(st, 'status'), null);
});
