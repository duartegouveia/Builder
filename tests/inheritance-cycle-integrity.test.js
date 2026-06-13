/**
 * Node harness for the IS-A cycle reporting in the relation integrity check
 * (client/src/data/integrity.js).
 *
 * The save-time guard (`wouldCreateIsACycle`) blocks users from *creating* a
 * circular IS-A configuration, but configs saved/imported before that guard
 * existed — or edited directly in JSON — can still contain a loop (A is_a B,
 * B is_a A). The runtime engine silently truncates such chains via its
 * visited-set guard, so the loop is otherwise invisible. The integrity/health
 * check must surface it as a warning that names the entities involved.
 *
 * These tests exercise both the pure `detectIsACycle` walker and the full
 * `checkRelationIntegrity` engine through the same server-side harness the
 * validator uses (so the globals `_rb`/`t`/`tf` are wired exactly once).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  configureIntegrityGlobals,
  checkRelationIntegrity,
} from '../server/validate/harness.js';
import { detectIsACycle } from '../client/src/data/integrity.js';

/** Builds a minimal relation object the integrity engine accepts. */
function relation(name, relOptions = {}, columns = { id: 'id' }) {
  return { pot: 'relation', name, columns, items: [], rel_options: relOptions };
}

test('detectIsACycle: direct A→B→A loop returns the loop path', () => {
  const entities = {
    A: relation('A', { show_is_a: true, is_a_parent: 'B' }),
    B: relation('B', { show_is_a: true, is_a_parent: 'A' }),
  };
  assert.deepEqual(detectIsACycle(entities.A, 'A', entities), ['A', 'B', 'A']);
  assert.deepEqual(detectIsACycle(entities.B, 'B', entities), ['B', 'A', 'B']);
});

test('detectIsACycle: a clean chain has no loop', () => {
  const entities = {
    Animal: relation('Animal', {}),
    Dog: relation('Dog', { show_is_a: true, is_a_parent: 'Animal' }),
  };
  assert.equal(detectIsACycle(entities.Dog, 'Dog', entities), null);
});

test('detectIsACycle: a direct self-parent is not reported here (errored separately)', () => {
  const entities = {
    A: relation('A', { show_is_a: true, is_a_parent: 'A' }),
  };
  assert.equal(detectIsACycle(entities.A, 'A', entities), null);
});

test('detectIsACycle: resolves the loop through the is_a column default_value', () => {
  const entities = {
    A: relation('A', { show_is_a: true, is_a_column: 'is_a' }, {
      id: 'id',
      is_a: { attribute_kind: ['string'], default_value: 'B' },
    }),
    B: relation('B', { show_is_a: true, is_a_column: 'is_a' }, {
      id: 'id',
      is_a: { attribute_kind: ['string'], default_value: 'A' },
    }),
  };
  assert.deepEqual(detectIsACycle(entities.A, 'A', entities), ['A', 'B', 'A']);
});

test('checkRelationIntegrity: flags a pre-existing inheritance loop with a warning naming the entities', () => {
  const entities = {
    A: relation('A', { show_is_a: true, is_a_parent: 'B' }),
    B: relation('B', { show_is_a: true, is_a_parent: 'A' }),
  };
  configureIntegrityGlobals(entities, 'en');

  const { warnings } = checkRelationIntegrity(entities.A);
  const loopWarning = warnings.find(w => /loop detected/i.test(w.msg));
  assert.ok(loopWarning, 'expected an inheritance-loop warning');
  assert.match(loopWarning.msg, /A \u2192 B \u2192 A/);
});

test('checkRelationIntegrity: a non-circular hierarchy produces no loop warning', () => {
  const entities = {
    Animal: relation('Animal', {}),
    Dog: relation('Dog', { show_is_a: true, is_a_parent: 'Animal' }),
  };
  configureIntegrityGlobals(entities, 'en');

  const { warnings } = checkRelationIntegrity(entities.Dog);
  assert.equal(warnings.some(w => /loop detected/i.test(w.msg)), false);
});
