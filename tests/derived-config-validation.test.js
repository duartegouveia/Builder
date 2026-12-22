/**
 * Tests for the save-time validation of calculated (derived) columns in
 * client/src/core/derived.js — specifically validateDerivedConfig().
 *
 * validateDerivedConfig() compiles a derived config WITHOUT executing it, so a
 * column that would throw at render time can be blocked before it is persisted:
 *   - expression mode: parsed with mathjs `parse` (syntax-only)
 *   - function mode: compiled with the Function constructor (same implicit
 *     `return` wrap the engine uses), so a broken body is caught without running
 *     user code
 *   - an empty formula (either mode) is rejected
 *   - declared dependency atts are resolved against opts.columnNames
 *   - declared dependency relations are resolved against the injected
 *     all_entities (via setDerivedDeps)
 *
 * Each error is tagged with a field: 'expression' | 'fn' | 'dep_att' | 'dep_rel'.
 * These tests exercise the failing cases (one per field) plus valid configs in
 * both modes, mirroring the existing tests/ style that imports from
 * client/src/core/.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  validateDerivedConfig,
  setDerivedDeps,
} from '../client/src/core/derived.js';
import { validateSpreadsheetFormula } from '../client/src/core/spreadsheet-engine.js';

/* ------------------------------------------------------------------ *
 * Dependency injection.
 *
 * Relation dependencies are resolved against _deps.all_entities, injected via
 * setDerivedDeps. We register a couple of known relations so dep_rel checks can
 * pass (known names) or fail (unknown names). att dependencies are resolved
 * against opts.columnNames passed per call, so they need no global state.
 * ------------------------------------------------------------------ */

setDerivedDeps({
  all_entities: {
    Orders: { columns: {}, items: [] },
    Customers: { columns: {}, items: [] },
  },
  validateSpreadsheetFormula,
});
// Re-assert this file's module singletons before every test so another file's
// top-level setDerivedDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setDerivedDeps({
    all_entities: {
      Orders: { columns: {}, items: [] },
      Customers: { columns: {}, items: [] },
    },
    validateSpreadsheetFormula,
  });
});

/* ================================================================== *
 * Expression mode — compile (syntax) checks
 * ================================================================== */

test('expression mode: unparseable expression is rejected', () => {
  const res = validateDerivedConfig({ mode: 'expression', expression: '1 + * 2' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.field === 'expression'));
});

test('expression mode: empty expression is rejected', () => {
  const res = validateDerivedConfig({ mode: 'expression', expression: '   ' });
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.field === 'expression');
  assert.ok(err);
  assert.equal(err.message, 'empty');
});

test('expression mode: a valid expression passes', () => {
  const res = validateDerivedConfig({ mode: 'expression', expression: 'a + b * 2' });
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
});

/* ================================================================== *
 * Function mode — compile (syntax) checks
 * ================================================================== */

test('function mode: broken function body is rejected', () => {
  const res = validateDerivedConfig({ mode: 'function', fn: 'return (1 +' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.field === 'fn'));
});

test('function mode: empty function body is rejected', () => {
  const res = validateDerivedConfig({ mode: 'function', fn: '' });
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.field === 'fn');
  assert.ok(err);
  assert.equal(err.message, 'empty');
});

test('function mode: a valid function body passes', () => {
  const res = validateDerivedConfig({ mode: 'function', fn: 'return ctx.record.a + 1;' });
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
});

test('function mode: an expression-style body without return passes (implicit return wrap)', () => {
  const res = validateDerivedConfig({ mode: 'function', fn: 'ctx.record.a + 1' });
  assert.equal(res.valid, true);
});

/* ================================================================== *
 * Dependency atts — resolved against opts.columnNames
 * ================================================================== */

test('missing dependency att is rejected when columnNames is provided', () => {
  const res = validateDerivedConfig(
    { mode: 'expression', expression: 'a + 1', dependencies: { atts: ['ghost'] } },
    { columnNames: ['a', 'b'] }
  );
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.field === 'dep_att');
  assert.ok(err);
  assert.equal(err.message, 'ghost');
});

test('present dependency att passes against columnNames', () => {
  const res = validateDerivedConfig(
    { mode: 'expression', expression: 'a + 1', dependencies: { atts: ['a'] } },
    { columnNames: ['a', 'b'] }
  );
  assert.equal(res.valid, true);
});

test('dependency atts are not checked when columnNames is omitted', () => {
  const res = validateDerivedConfig(
    { mode: 'expression', expression: 'a + 1', dependencies: { atts: ['ghost'] } }
  );
  assert.equal(res.valid, true);
});

/* ================================================================== *
 * Dependency relations — resolved against injected all_entities
 * ================================================================== */

test('missing dependency relation is rejected', () => {
  const res = validateDerivedConfig({
    mode: 'expression',
    expression: '1',
    dependencies: { relations: ['Nope'] },
  });
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.field === 'dep_rel');
  assert.ok(err);
  assert.equal(err.message, 'Nope');
});

test('present dependency relation passes', () => {
  const res = validateDerivedConfig({
    mode: 'expression',
    expression: '1',
    dependencies: { relations: ['Orders'] },
  });
  assert.equal(res.valid, true);
});

/* ================================================================== *
 * Combined and edge cases
 * ================================================================== */

test('a fully valid config with both kinds of dependencies passes', () => {
  const res = validateDerivedConfig(
    {
      mode: 'function',
      fn: 'return ctx.record.qty * 2;',
      dependencies: { atts: ['qty'], relations: ['Orders', 'Customers'] },
    },
    { columnNames: ['qty', 'price'] }
  );
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
});

test('multiple problems are all reported together', () => {
  const res = validateDerivedConfig(
    {
      mode: 'expression',
      expression: '1 + * 2',
      dependencies: { atts: ['ghost'], relations: ['Nope'] },
    },
    { columnNames: ['a'] }
  );
  assert.equal(res.valid, false);
  const fields = res.errors.map((e) => e.field).sort();
  assert.deepEqual(fields, ['dep_att', 'dep_rel', 'expression']);
});

test('non-object config is treated as valid (nothing to validate)', () => {
  assert.equal(validateDerivedConfig(null).valid, true);
  assert.equal(validateDerivedConfig(undefined).valid, true);
});

/* ================================================================== *
 * Spreadsheet mode — compile / formula checks
 * ================================================================== */

test('spreadsheet mode: empty formula is rejected', () => {
  const res = validateDerivedConfig({ mode: 'spreadsheet', formula: '  ' });
  assert.equal(res.valid, false);
  const err = res.errors.find((e) => e.field === 'formula');
  assert.ok(err);
  assert.equal(err.code, 'empty');
});

test('spreadsheet mode: unparseable formula is rejected', () => {
  const res = validateDerivedConfig({ mode: 'spreadsheet', formula: '=A1 +' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.field === 'formula'));
});

test('spreadsheet mode: valid formula passes', () => {
  const res = validateDerivedConfig({ mode: 'spreadsheet', formula: '=A1*B1' });
  assert.equal(res.valid, true);
  assert.deepEqual(res.errors, []);
});
