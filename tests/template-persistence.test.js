/**
 * Unit tests for data-template persistence in client/src/core/templates.js.
 *
 * Templates are snapshotted to localStorage (key `relbuilder_templates_v1`) by
 * `persistTemplates` and re-hydrated per relation by
 * `restoreTemplatesForRelation`. The private `readTemplatesStore` /
 * `writeTemplatesStore` helpers are exercised indirectly through those two
 * exports (they are the only callers).
 *
 * These tests lock in:
 *   - a persist → restore round-trip (templates survive a simulated reload),
 *   - loaded entities whose templates were all removed dropping out of the store,
 *   - the merge that preserves persisted templates of entities NOT currently
 *     loaded (e.g. lazily-loaded schema entities),
 *   - graceful handling of corrupt / empty localStorage.
 *
 * The DOM/localStorage doubles must be installed BEFORE importing the module:
 * its top-level reads `window.templateName` and the functions touch
 * `localStorage` at call time.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installFakeDocument,
  installFakeLocalStorage
} from './helpers/fake-dom.js';

installFakeDocument();
const ls = installFakeLocalStorage();

const {
  persistTemplates,
  restoreTemplatesForRelation,
  setTemplateDeps
} = await import('../client/src/core/templates.js');

const STORAGE_KEY = 'relbuilder_templates_v1';

/**
 * Builds a relation object in the `{ name, template_items, items }` shape used
 * across the relation builder.
 */
function rel(name, template_items) {
  return { name, items: [], template_items };
}

/**
 * Registers the given relations as the global entity map seen by the module.
 * Accepts either bare relation objects (used directly) or `{ relation }`
 * wrappers — both shapes are tolerated by the module.
 */
function loadEntities(entities) {
  setTemplateDeps({ all_entities: entities });
}

/** Resets localStorage and the injected entity map before each test. */
function reset() {
  ls.clear();
  setTemplateDeps({ all_entities: {} });
}

/* --------------------------- round-trip ---------------------------------- */

test('persist + restore: templates survive a simulated reload', () => {
  reset();
  const tmpl = {
    Onboarding: [['-1', 'Alice'], ['-2', 'Bob']],
    Empty: [] // kept here, but see drop-out test for the all-empty case
  };
  loadEntities({ person: rel('person', tmpl) });

  persistTemplates();

  // What landed in storage mirrors the in-memory shape, keyed by relation name.
  const stored = ls.json(STORAGE_KEY);
  assert.deepEqual(stored, { person: tmpl });

  // A fresh relation (post-reload) restores the persisted templates.
  const fresh = rel('person', undefined);
  restoreTemplatesForRelation(fresh);
  assert.deepEqual(fresh.template_items, tmpl);
});

test('restore: stored templates win, untouched in-memory ones are kept', () => {
  reset();
  loadEntities({ person: rel('person', { Saved: [['-1', 'persisted']] }) });
  persistTemplates();

  // In-memory relation already has a Local template and a stale Saved one.
  const fresh = rel('person', {
    Local: [['-9', 'kept']],
    Saved: [['-99', 'stale']]
  });
  restoreTemplatesForRelation(fresh);

  assert.deepEqual(fresh.template_items.Saved, [['-1', 'persisted']], 'stored wins');
  assert.deepEqual(fresh.template_items.Local, [['-9', 'kept']], 'unrelated in-memory kept');
});

test('restore: relation with no name or no stored entry is a no-op', () => {
  reset();
  loadEntities({ person: rel('person', { T: [['-1']] }) });
  persistTemplates();

  const noName = { items: [], template_items: { Keep: [['x']] } };
  restoreTemplatesForRelation(noName);
  assert.deepEqual(noName.template_items, { Keep: [['x']] });

  const unknown = rel('not-in-store', { Keep: [['y']] });
  restoreTemplatesForRelation(unknown);
  assert.deepEqual(unknown.template_items, { Keep: [['y']] });
});

/* ----------------------- empty entities drop out -------------------------- */

test('persist: a loaded entity whose templates were all removed drops out', () => {
  reset();
  // Pre-seed the store as if "person" had templates from a previous session.
  ls.store[STORAGE_KEY] = JSON.stringify({ person: { Old: [['-1']] } });

  // It is now loaded with an empty template map (user deleted them).
  loadEntities({ person: rel('person', {}) });
  persistTemplates();

  const stored = ls.json(STORAGE_KEY);
  assert.deepEqual(stored, {}, 'person removed from store');
});

test('persist: an entity with no template_items at all drops out', () => {
  reset();
  ls.store[STORAGE_KEY] = JSON.stringify({ person: { Old: [['-1']] } });

  const noTemplates = { name: 'person', items: [] }; // no template_items key
  loadEntities({ person: noTemplates });
  persistTemplates();

  assert.deepEqual(ls.json(STORAGE_KEY), {});
});

/* --------------------- merge preserves unloaded entities ------------------ */

test('persist: templates of NOT-loaded entities are preserved (merge)', () => {
  reset();
  // "company" is persisted but never loaded in this session (lazy entity).
  ls.store[STORAGE_KEY] = JSON.stringify({
    company: { Defaults: [['-1', 'Acme']] }
  });

  // Only "person" is loaded and gets new templates.
  loadEntities({ person: rel('person', { Team: [['-2', 'Eve']] }) });
  persistTemplates();

  const stored = ls.json(STORAGE_KEY);
  assert.deepEqual(stored, {
    company: { Defaults: [['-1', 'Acme']] }, // untouched
    person: { Team: [['-2', 'Eve']] }        // added
  });
});

test('persist: a loaded entity overwrites only its own store slot', () => {
  reset();
  ls.store[STORAGE_KEY] = JSON.stringify({
    person: { Old: [['-1', 'stale']] },
    company: { Defaults: [['-9']] }
  });

  loadEntities({ person: rel('person', { New: [['-2', 'fresh']] }) });
  persistTemplates();

  assert.deepEqual(ls.json(STORAGE_KEY), {
    person: { New: [['-2', 'fresh']] }, // replaced wholesale
    company: { Defaults: [['-9']] }     // preserved
  });
});

/* ----------------------- corrupt / empty storage -------------------------- */

test('persist: corrupt stored JSON is treated as empty, then overwritten', () => {
  reset();
  ls.store[STORAGE_KEY] = '{ this is not json';

  loadEntities({ person: rel('person', { T: [['-1']] }) });
  assert.doesNotThrow(() => persistTemplates());

  assert.deepEqual(ls.json(STORAGE_KEY), { person: { T: [['-1']] } });
});

test('persist: a stored array (wrong type) is treated as empty', () => {
  reset();
  ls.store[STORAGE_KEY] = JSON.stringify([1, 2, 3]);

  loadEntities({ person: rel('person', { T: [['-1']] }) });
  persistTemplates();

  assert.deepEqual(ls.json(STORAGE_KEY), { person: { T: [['-1']] } });
});

test('restore: corrupt localStorage does not throw and leaves relation intact', () => {
  reset();
  ls.store[STORAGE_KEY] = 'not-json-at-all';

  const fresh = rel('person', { Keep: [['z']] });
  assert.doesNotThrow(() => restoreTemplatesForRelation(fresh));
  assert.deepEqual(fresh.template_items, { Keep: [['z']] });
});

test('restore: empty localStorage is a no-op', () => {
  reset();
  const fresh = rel('person', undefined);
  restoreTemplatesForRelation(fresh);
  // No store entry → template_items is never initialized.
  assert.equal(fresh.template_items, undefined);
});

test('persist: writes valid JSON for an empty entity map', () => {
  reset();
  loadEntities({});
  persistTemplates();
  assert.deepEqual(ls.json(STORAGE_KEY), {});
});

/* --------------------- `{ relation }` wrapper shape ----------------------- */

test('persist + restore: tolerates the { relation } wrapper shape', () => {
  reset();
  const wrapped = { relation: rel('event', { Recurring: [['-1', 'standup']] }) };
  loadEntities({ event: wrapped });
  persistTemplates();

  assert.deepEqual(ls.json(STORAGE_KEY), { event: { Recurring: [['-1', 'standup']] } });

  const fresh = rel('event', undefined);
  restoreTemplatesForRelation(fresh);
  assert.deepEqual(fresh.template_items, { Recurring: [['-1', 'standup']] });
});
