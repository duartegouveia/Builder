/**
 * Unit tests for the data-template *engine* in client/src/core/templates.js.
 *
 * Companion to template-persistence.test.js (which covers only the localStorage
 * snapshot/restore round-trip). This file locks in the three remaining
 * engine operations that were previously verified only by hand:
 *
 *   - applyTemplate: copies template rows into each entity's real `items`,
 *     deep-cloning every cell (no shared nested refs), regenerating identity
 *     columns (id/guid/ulid/fid), clearing derived columns, leaving group
 *     columns untouched, and stamping `_template_source` when that column exists.
 *   - renameTemplate: renames across every entity, merges-on-collision into an
 *     existing target, and updates the active `window.templateName`.
 *   - deleteTemplate: removes across entities, returns the affected count, and
 *     exits template mode when the deleted template is the active one.
 *
 * The DOM/localStorage doubles must be installed BEFORE importing the module:
 * its top-level reads `window.templateName` and the functions touch
 * `localStorage`/`document` at call time. The default fake document has no
 * `documentElement`/`getElementById`, which the enter/exit-mode paths use, so
 * we patch in inert stubs for those.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  installFakeDocument,
  installFakeLocalStorage
} from './helpers/fake-dom.js';

installFakeDocument();
installFakeLocalStorage();

// The enter/exit-mode + top-bar paths touch document.documentElement and
// document.getElementById, which the minimal fake document doesn't model.
// Inert stubs keep persist/exit from throwing during delete-while-active.
const _docAttrs = new Set();
globalThis.document.documentElement = {
  setAttribute(k) { _docAttrs.add(k); },
  removeAttribute(k) { _docAttrs.delete(k); },
  hasAttribute(k) { return _docAttrs.has(k); }
};
globalThis.document.getElementById = function() { return null; };

const {
  applyTemplate,
  renameTemplate,
  deleteTemplate,
  setTemplateDeps
} = await import('../client/src/core/templates.js');

/** Resets injected deps + the global active-template name before each test. */
function reset() {
  setTemplateDeps({ all_entities: {} });
  window.templateName = '';
}

/**
 * Installs the entity map plus the identity/kind generators applyTemplate needs.
 * Generators are deterministic counters so assertions can check exact values
 * and uniqueness. `resolveColumnKind` reads a `kind` field off the column def
 * (defaulting to 'string'); `isDerivedColumn` separately keys off the `derived`
 * flag, so a derived column is `{ derived: true }`.
 */
function loadEntities(entities) {
  let idN = 0, guidN = 0, ulidN = 0, fidN = 0;
  setTemplateDeps({
    all_entities: entities,
    getNextNegativeId: () => String(-(++idN)),
    generateGuid: () => 'guid-' + (++guidN),
    generateUlid: () => 'ulid-' + (++ulidN),
    generateFid: (cfg, rel) => 'fid-' + (++fidN),
    resolveColumnKind: (c) => (c && typeof c === 'object' && c.kind) || 'string'
  });
}

/* ============================ applyTemplate ============================== */

test('applyTemplate: deep-clones cells so applied rows share no nested refs', () => {
  reset();
  const bundleCell = { city: 'Lisbon', tags: ['a', 'b'] };
  const rel = {
    name: 'person',
    items: [],
    columns: { name: { kind: 'string' }, profile: { kind: 'bundle' } },
    template_items: { T: [['Alice', bundleCell]] }
  };
  loadEntities({ person: rel });

  const res = applyTemplate('T');
  assert.deepEqual(res, { totalCreated: 1, entityCount: 1 });
  assert.equal(rel.items.length, 1);

  const appliedCell = rel.items[0][1];
  assert.deepEqual(appliedCell, bundleCell, 'value copied faithfully');
  assert.notEqual(appliedCell, bundleCell, 'top-level object is a fresh ref');
  assert.notEqual(appliedCell.tags, bundleCell.tags, 'nested array is a fresh ref');

  // Mutating the applied row must NOT bleed back into the template row.
  appliedCell.city = 'Porto';
  appliedCell.tags.push('c');
  assert.equal(bundleCell.city, 'Lisbon');
  assert.deepEqual(bundleCell.tags, ['a', 'b']);
});

test('applyTemplate: regenerates id/guid/ulid/fid identity columns', () => {
  reset();
  const rel = {
    name: 'person',
    items: [],
    columns: {
      id: { kind: 'id' },
      gid: { kind: 'guid' },
      uid: { kind: 'ulid' },
      ref: { kind: 'fid', fid: { prefix: 'P' } },
      name: { kind: 'string' }
    },
    template_items: { T: [['old-id', 'old-guid', 'old-ulid', 'old-fid', 'Alice']] }
  };
  loadEntities({ person: rel });

  applyTemplate('T');
  const [id, gid, uid, ref, name] = rel.items[0];
  assert.equal(id, '-1', 'id regenerated via getNextNegativeId');
  assert.equal(gid, 'guid-1', 'guid regenerated');
  assert.equal(uid, 'ulid-1', 'ulid regenerated');
  assert.equal(ref, 'fid-1', 'fid regenerated from its cfg');
  assert.equal(name, 'Alice', 'non-identity column copied through');
});

test('applyTemplate: threads a state with columnTypes to the real getNextNegativeId', () => {
  reset();
  // Mirror the real getNextNegativeId(st): it needs st.columnTypes to locate the
  // id column and st.relation.items to find the current minimum id. Throws if st
  // (or its columnTypes) is undefined — the exact crash this task fixes.
  const realLikeNextNegativeId = (st) => {
    const idColIdx = st.columnTypes.findIndex(t => t === 'id');
    if (idColIdx === -1) return -1;
    let minId = 0;
    st.relation.items.forEach(row => {
      const id = parseInt(row[idColIdx]);
      if (!isNaN(id) && id < minId) minId = id;
    });
    return minId - 1;
  };

  const rel = {
    name: 'person',
    items: [[-3, 'Existing']],
    columns: { id: { kind: 'id' }, name: { kind: 'string' } },
    template_items: { T: [['old', 'Alice'], ['old', 'Bob']] }
  };
  setTemplateDeps({
    all_entities: { person: rel },
    getNextNegativeId: realLikeNextNegativeId,
    generateGuid: () => 'g',
    generateUlid: () => 'u',
    generateFid: () => 'f',
    resolveColumnKind: (c) => (c && typeof c === 'object' && c.kind) || 'string'
  });

  assert.doesNotThrow(() => applyTemplate('T'), 'no columnTypes-of-undefined crash');
  // Both applied rows compute their id off the live items array as it grows.
  assert.equal(rel.items[1][0], -4, 'first applied id is min(existing)-1');
  assert.equal(rel.items[2][0], -5, 'second applied id accounts for the just-added row');
});

test('applyTemplate: fid column without a fid cfg is left as the cloned value', () => {
  reset();
  const rel = {
    name: 'person',
    items: [],
    columns: { ref: { kind: 'fid' }, name: { kind: 'string' } },
    template_items: { T: [['kept-fid', 'Alice']] }
  };
  loadEntities({ person: rel });

  applyTemplate('T');
  assert.equal(rel.items[0][0], 'kept-fid', 'no cfg → not regenerated');
});

test('applyTemplate: clears derived columns, leaves group columns untouched', () => {
  reset();
  const rel = {
    name: 'person',
    items: [],
    columns: {
      total: { derived: true },
      formulaCol: { formula: 'a+b' },
      kindDerived: { kind: 'derived' },
      section: { kind: 'group' },
      name: { kind: 'string' }
    },
    template_items: { T: [['99', '42', '7', 'group-val', 'Alice']] }
  };
  loadEntities({ person: rel });

  applyTemplate('T');
  const [total, formulaCol, kindDerived, section, name] = rel.items[0];
  assert.equal(total, null, 'derived flag cleared');
  assert.equal(formulaCol, null, 'formula flag cleared');
  assert.equal(kindDerived, null, 'derived kind cleared');
  assert.equal(section, 'group-val', 'group column untouched');
  assert.equal(name, 'Alice', 'plain column untouched');
});

test('applyTemplate: stamps _template_source when that column is present', () => {
  reset();
  const rel = {
    name: 'person',
    items: [],
    columns: { name: { kind: 'string' }, _template_source: { kind: 'string' } },
    template_items: { Onboarding: [['Alice', 'stale']] }
  };
  loadEntities({ person: rel });

  applyTemplate('Onboarding');
  assert.equal(rel.items[0][1], 'Onboarding', 'source stamped with template name');
});

test('applyTemplate: spans all entities and accumulates the summary counts', () => {
  reset();
  const person = {
    name: 'person', items: [],
    columns: { name: { kind: 'string' } },
    template_items: { T: [['Alice'], ['Bob']] }
  };
  const company = {
    name: 'company', items: [],
    columns: { title: { kind: 'string' } },
    template_items: { T: [['Acme']] }
  };
  const other = {
    name: 'other', items: [],
    columns: { x: { kind: 'string' } },
    template_items: { Different: [['nope']] } // no "T" → untouched
  };
  loadEntities({ person, company, other });

  const res = applyTemplate('T');
  assert.deepEqual(res, { totalCreated: 3, entityCount: 2 });
  assert.equal(person.items.length, 2);
  assert.equal(company.items.length, 1);
  assert.equal(other.items.length, 0, 'entity without the template is skipped');
});

test('applyTemplate: unknown template name is a no-op', () => {
  reset();
  const rel = {
    name: 'person', items: [],
    columns: { name: { kind: 'string' } },
    template_items: { T: [['Alice']] }
  };
  loadEntities({ person: rel });

  const res = applyTemplate('does-not-exist');
  assert.deepEqual(res, { totalCreated: 0, entityCount: 0 });
  assert.equal(rel.items.length, 0);
});

test('applyTemplate: tolerates the { relation } wrapper shape', () => {
  reset();
  const wrapped = {
    relation: {
      name: 'event', items: [],
      columns: { id: { kind: 'id' }, label: { kind: 'string' } },
      template_items: { T: [['x', 'standup']] }
    }
  };
  loadEntities({ event: wrapped });

  applyTemplate('T');
  assert.equal(wrapped.relation.items.length, 1);
  assert.equal(wrapped.relation.items[0][0], '-1');
  assert.equal(wrapped.relation.items[0][1], 'standup');
});

/* ============================ renameTemplate ============================ */

test('renameTemplate: renames across every entity that defines it', () => {
  reset();
  const person = { name: 'person', items: [], template_items: { Old: [['-1', 'Alice']] } };
  const company = { name: 'company', items: [], template_items: { Old: [['-2', 'Acme']] } };
  loadEntities({ person, company });

  const changed = renameTemplate('Old', 'New');
  assert.equal(changed, true);
  assert.deepEqual(person.template_items, { New: [['-1', 'Alice']] });
  assert.deepEqual(company.template_items, { New: [['-2', 'Acme']] });
});

test('renameTemplate: merges rows into an existing target (collision)', () => {
  reset();
  const rel = {
    name: 'person', items: [],
    template_items: { Old: [['-1', 'Alice']], New: [['-9', 'Existing']] }
  };
  loadEntities({ person: rel });

  const changed = renameTemplate('Old', 'New');
  assert.equal(changed, true);
  assert.equal(rel.template_items.Old, undefined, 'old name removed');
  assert.deepEqual(
    rel.template_items.New,
    [['-9', 'Existing'], ['-1', 'Alice']],
    'old rows appended onto the existing target'
  );
});

test('renameTemplate: updates the active window.templateName when it matches', () => {
  reset();
  window.templateName = 'Old';
  const rel = { name: 'person', items: [], template_items: { Old: [['-1']] } };
  loadEntities({ person: rel });

  renameTemplate('Old', 'New');
  assert.equal(window.templateName, 'New', 'active name follows the rename');
});

test('renameTemplate: leaves an unrelated active name alone', () => {
  reset();
  window.templateName = 'Other';
  const rel = { name: 'person', items: [], template_items: { Old: [['-1']] } };
  loadEntities({ person: rel });

  renameTemplate('Old', 'New');
  assert.equal(window.templateName, 'Other');
});

test('renameTemplate: no-ops on empty/identical names or missing template', () => {
  reset();
  const rel = { name: 'person', items: [], template_items: { Old: [['-1']] } };
  loadEntities({ person: rel });

  assert.equal(renameTemplate('', 'New'), false);
  assert.equal(renameTemplate('Old', ''), false);
  assert.equal(renameTemplate('Old', 'Old'), false);
  assert.equal(renameTemplate('Missing', 'New'), false);
  assert.deepEqual(rel.template_items, { Old: [['-1']] }, 'untouched');
});

/* ============================ deleteTemplate ============================ */

test('deleteTemplate: removes across entities and returns the count', () => {
  reset();
  const person = { name: 'person', items: [], template_items: { T: [['-1']], Keep: [['-9']] } };
  const company = { name: 'company', items: [], template_items: { T: [['-2']] } };
  const other = { name: 'other', items: [], template_items: { Different: [['-3']] } };
  loadEntities({ person, company, other });

  const removed = deleteTemplate('T');
  assert.equal(removed, 2, 'two entities had the template');
  assert.deepEqual(person.template_items, { Keep: [['-9']] });
  assert.deepEqual(company.template_items, {});
  assert.deepEqual(other.template_items, { Different: [['-3']] }, 'unrelated entity untouched');
});

test('deleteTemplate: returns 0 for an unknown template and no name', () => {
  reset();
  const rel = { name: 'person', items: [], template_items: { T: [['-1']] } };
  loadEntities({ person: rel });

  assert.equal(deleteTemplate('nope'), 0);
  assert.equal(deleteTemplate(''), 0);
  assert.deepEqual(rel.template_items, { T: [['-1']] });
});

test('deleteTemplate: exits template mode when the active template is deleted', () => {
  reset();
  const realItems = [['real']];
  const rel = {
    name: 'person',
    items: [], // currently swapped to the template array
    _baseItems: realItems,
    template_items: { Active: [['-1']] }
  };
  // Simulate being in template mode for "Active".
  window.templateName = 'Active';
  rel.items = rel.template_items.Active;
  loadEntities({ person: rel });

  const removed = deleteTemplate('Active', { relation: rel });
  assert.equal(removed, 1);
  assert.equal(window.templateName, '', 'template mode exited');
  assert.equal(rel.items, realItems, 'items restored from _baseItems');
  assert.equal(rel.template_items.Active, undefined, 'template removed');
});

test('deleteTemplate: deleting a non-active template keeps template mode on', () => {
  reset();
  const rel = {
    name: 'person', items: [],
    template_items: { Active: [['-1']], Other: [['-2']] }
  };
  window.templateName = 'Active';
  loadEntities({ person: rel });

  const removed = deleteTemplate('Other', { relation: rel });
  assert.equal(removed, 1);
  assert.equal(window.templateName, 'Active', 'still in mode for the active template');
  assert.deepEqual(rel.template_items, { Active: [['-1']] });
});
