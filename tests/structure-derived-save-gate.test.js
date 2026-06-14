/**
 * Tests for the SAVE-TIME gate that blocks broken calculated (derived) columns
 * in the structure (column) editor — client/src/views/structure.js.
 *
 * tests/derived-config-validation.test.js already covers the engine check
 * (validateDerivedConfig) in isolation. These tests cover the *editor save
 * path* that wraps it, so a future refactor of structure.js can't silently
 * bypass the gate and start persisting columns that would throw at render time.
 *
 * The save path is exercised through the thin module-level helpers extracted
 * from the editor closure:
 *   - getDerivedSaveErrorsFor(att, columnNames): the localized error mapping.
 *   - applyValidatedRowChanges(st, structureRows, rowIdx, rowChanges): gates the
 *     write — when the pending change targets a broken derived att it returns
 *     { applied:false, errors:[...] } and writes NOTHING; when valid it returns
 *     { applied:true } and the change is persisted onto the attribute.
 *
 * Both applyRowChanges (the editor closure) and applyValidatedRowChanges share
 * the same code, so asserting on the helper asserts on what the editor does.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  getDerivedSaveErrorsFor,
  applyValidatedRowChanges,
  applyValidatedAllChanges,
  setStructureDeps,
} from '../client/src/views/structure.js';
import { isAttObject } from '../client/src/core/column-introspection.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

// structure.js reads window.t / window.tf (with a key-passthrough fallback) to
// localize save-error messages. In node there is no window, so provide one whose
// t/tf simply echo the translation key — enough to prove a message was produced.
registerGlobalsTeardown();
globalThis.window = { t: (k) => k, tf: (k) => k };

/* ------------------------------------------------------------------ *
 * Dependency injection. The write path (applyAllStructureChanges →
 * applySingleStructureChange) needs isAttObject to recognize the existing
 * column as a rich attribute, plus resolveAttColumns / buildColumnDependencies
 * which only run after a successful write (their results aren't asserted here).
 * ------------------------------------------------------------------ */
setStructureDeps({
  isAttObject,
  resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
  buildColumnDependencies: () => {},
});
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps({
    isAttObject,
    resolveAttColumns: (columns) => ({ names: Object.keys(columns), types: [], atts: [] }),
    buildColumnDependencies: () => {},
  });
});

// t()/tf() fall back to the key when window.t/tf are absent, so error messages
// come back as the translation keys — enough to prove a message was produced.

/** Builds a fresh state with one base column `qty` and one derived column `calc`. */
function makeState(derivedExpression) {
  return {
    relation: {
      columns: {
        qty: 'int',
        calc: {
          attribute_kind: ['derived'],
          derived: { mode: 'expression', expression: derivedExpression },
        },
      },
      items: [],
    },
  };
}

/** The structure rows the editor would pass for the two columns above. */
const STRUCTURE_ROWS = [
  { name: 'qty', originalKind: 'int' },
  { name: 'calc', originalKind: 'derived' },
];

/** A pending change that rewrites `calc`'s derived config. */
function changeWith(derived) {
  return { att: { attribute_kind: ['derived'], derived } };
}

/* ================================================================== *
 * getDerivedSaveErrorsFor — the error surface
 * ================================================================== */

test('getDerivedSaveErrorsFor: clean for a non-derived att', () => {
  assert.deepEqual(getDerivedSaveErrorsFor({ attribute_kind: ['string'] }, ['qty']), []);
  assert.deepEqual(getDerivedSaveErrorsFor(null, ['qty']), []);
});

test('getDerivedSaveErrorsFor: reports an unparseable expression', () => {
  const errs = getDerivedSaveErrorsFor(
    { attribute_kind: ['derived'], derived: { mode: 'expression', expression: '1 + * 2' } },
    ['qty']
  );
  assert.equal(errs.length, 1);
});

test('getDerivedSaveErrorsFor: reports a missing dependency att', () => {
  const errs = getDerivedSaveErrorsFor(
    {
      attribute_kind: ['derived'],
      derived: { mode: 'expression', expression: 'ghost + 1', dependencies: { atts: ['ghost'] } },
    },
    ['qty']
  );
  assert.equal(errs.length, 1);
});

/* ================================================================== *
 * applyValidatedRowChanges — the gate + write
 * ================================================================== */

test('save is REFUSED for an unparseable expression and nothing is written', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'expression', expression: '1 + * 2' })
  );
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  // The attribute keeps its previous (valid) expression — the broken one never lands.
  assert.equal(st.relation.columns.calc.derived.expression, '1');
});

test('save is REFUSED for a broken function body and nothing is written', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'function', fn: 'return (1 +' })
  );
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  assert.equal(st.relation.columns.calc.derived.expression, '1');
  assert.equal(st.relation.columns.calc.derived.mode, 'expression');
});

test('save is REFUSED for a missing dependency att and nothing is written', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'expression', expression: 'ghost + 1', dependencies: { atts: ['ghost'] } })
  );
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  assert.equal(st.relation.columns.calc.derived.expression, '1');
});

test('save is REFUSED for an empty formula and nothing is written', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'expression', expression: '   ' })
  );
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  assert.equal(st.relation.columns.calc.derived.expression, '1');
});

test('a valid config saves through the same path and is written to the attribute', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'expression', expression: 'qty * 2', dependencies: { atts: ['qty'] } })
  );
  assert.equal(result.applied, true);
  assert.deepEqual(result.errors, []);
  assert.equal(st.relation.columns.calc.derived.expression, 'qty * 2');
});

test('a valid function-mode config saves through the same path', () => {
  const st = makeState('1');
  const result = applyValidatedRowChanges(
    st,
    STRUCTURE_ROWS,
    1,
    changeWith({ mode: 'function', fn: 'return ctx.record.qty * 2;' })
  );
  assert.equal(result.applied, true);
  assert.equal(st.relation.columns.calc.derived.mode, 'function');
  assert.equal(st.relation.columns.calc.derived.fn, 'return ctx.record.qty * 2;');
});

test('a non-derived change is not gated and applies normally', () => {
  const st = makeState('1');
  // Convert nothing derived — just a plain att change on a non-derived column.
  st.relation.columns.note = { attribute_kind: ['string'], name: 'Note' };
  const rows = [...STRUCTURE_ROWS, { name: 'note', originalKind: 'string' }];
  const result = applyValidatedRowChanges(st, rows, 2, {
    att: { attribute_kind: ['string'], name: 'Renamed' },
  });
  assert.equal(result.applied, true);
  assert.equal(st.relation.columns.note.name, 'Renamed');
});

/* ================================================================== *
 * applyValidatedAllChanges — the bulk "Apply all" gate (all-or-nothing)
 *
 * The structure editor's "Apply all" button loops over every pending column
 * change and applies them together. It must refuse the WHOLE batch when any one
 * pending change is a broken calculated column — so a single bad column can't
 * slip through just because it was saved alongside good ones.
 * ================================================================== */

/** Builds a state with one base column `qty` and two derived columns `calcA`/`calcB`. */
function makeBulkState(exprA, exprB) {
  return {
    relation: {
      columns: {
        qty: 'int',
        calcA: {
          attribute_kind: ['derived'],
          derived: { mode: 'expression', expression: exprA },
        },
        calcB: {
          attribute_kind: ['derived'],
          derived: { mode: 'expression', expression: exprB },
        },
      },
      items: [],
    },
  };
}

/** Structure rows for the bulk state: qty (0), calcA (1), calcB (2). */
const BULK_STRUCTURE_ROWS = [
  { name: 'qty', originalKind: 'int' },
  { name: 'calcA', originalKind: 'derived' },
  { name: 'calcB', originalKind: 'derived' },
];

test('bulk apply is REFUSED when ANY pending change is a broken calculated column, and NOTHING is written', () => {
  const st = makeBulkState('1', '2');
  // Two pending changes saved together: calcA rewritten to a valid expression,
  // calcB rewritten to an unparseable one. The whole batch must be refused.
  const pendingChanges = {
    1: changeWith({ mode: 'expression', expression: 'qty * 2', dependencies: { atts: ['qty'] } }),
    2: changeWith({ mode: 'expression', expression: '1 + * 2' }),
  };
  const result = applyValidatedAllChanges(st, BULK_STRUCTURE_ROWS, pendingChanges);
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  // Neither column was touched — the valid one did not land either.
  assert.equal(st.relation.columns.calcA.derived.expression, '1');
  assert.equal(st.relation.columns.calcB.derived.expression, '2');
});

test('bulk apply is REFUSED for a missing dependency in one change, blocking the batch', () => {
  const st = makeBulkState('1', '2');
  const pendingChanges = {
    1: changeWith({ mode: 'expression', expression: 'qty + 1', dependencies: { atts: ['qty'] } }),
    2: changeWith({ mode: 'expression', expression: 'ghost + 1', dependencies: { atts: ['ghost'] } }),
  };
  const result = applyValidatedAllChanges(st, BULK_STRUCTURE_ROWS, pendingChanges);
  assert.equal(result.applied, false);
  assert.ok(result.errors.length > 0);
  assert.equal(st.relation.columns.calcA.derived.expression, '1');
  assert.equal(st.relation.columns.calcB.derived.expression, '2');
});

test('bulk apply writes ALL changes when every calculated column is valid', () => {
  const st = makeBulkState('1', '2');
  const pendingChanges = {
    1: changeWith({ mode: 'expression', expression: 'qty * 2', dependencies: { atts: ['qty'] } }),
    2: changeWith({ mode: 'expression', expression: 'qty + 5', dependencies: { atts: ['qty'] } }),
  };
  const result = applyValidatedAllChanges(st, BULK_STRUCTURE_ROWS, pendingChanges);
  assert.equal(result.applied, true);
  assert.deepEqual(result.errors, []);
  assert.equal(st.relation.columns.calcA.derived.expression, 'qty * 2');
  assert.equal(st.relation.columns.calcB.derived.expression, 'qty + 5');
});

test('bulk apply with no pending changes applies cleanly', () => {
  const st = makeBulkState('1', '2');
  const result = applyValidatedAllChanges(st, BULK_STRUCTURE_ROWS, {});
  assert.equal(result.applied, true);
  assert.deepEqual(result.errors, []);
});
