/**
 * Node harness for the circular `in_group` reporting in the relation integrity
 * check (client/src/data/integrity.js).
 *
 * The render layer breaks `in_group` cycles with a visited set and the structure
 * editor's `wouldCreateInGroupCycle` guard prevents users from *creating* one,
 * but raw/imported JSON can still encode a loop (A in_group B, B in_group A).
 * The integrity/health check must surface such a loop as an error that names the
 * columns involved, and must not false-positive on a clean container chain.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  configureIntegrityGlobals,
  checkRelationIntegrity,
} from '../server/validate/harness.js';

/** A container att (group/tabsheet/accordion) optionally nested in another. */
function container(kind, inGroup) {
  const att = { attribute_kind: [kind] };
  att[kind] = {};
  if (inGroup) att.in_group = inGroup;
  return att;
}

/** Builds a minimal relation object the integrity engine accepts. */
function relation(name, columns) {
  return { pot: 'relation', name, columns, items: [], rel_options: {} };
}

test('checkRelationIntegrity: flags a direct in_group loop (A → B → A) once, naming the columns', () => {
  const rel = relation('R', {
    id: 'id',
    A: container('group', 'B'),
    B: container('group', 'A'),
  });
  configureIntegrityGlobals({ R: rel }, 'en');

  const { issues } = checkRelationIntegrity(rel);
  const cycleIssues = issues.filter(i => /container cycle/i.test(i.msg));
  assert.equal(cycleIssues.length, 1, 'a single cycle should be reported once');
  assert.match(cycleIssues[0].msg, /A \u2192 B \u2192 A|B \u2192 A \u2192 B/);
});

test('checkRelationIntegrity: flags a 3-node loop (A → B → C → A)', () => {
  const rel = relation('R', {
    id: 'id',
    A: container('group', 'B'),
    B: container('tabsheet', 'C'),
    C: container('accordion', 'A'),
  });
  configureIntegrityGlobals({ R: rel }, 'en');

  const { issues } = checkRelationIntegrity(rel);
  const cycleIssues = issues.filter(i => /container cycle/i.test(i.msg));
  assert.equal(cycleIssues.length, 1, 'one 3-node cycle reported once');
  assert.match(cycleIssues[0].msg, /A.*B.*C.*A/);
});

test('checkRelationIntegrity: a clean container chain produces no cycle error', () => {
  const rel = relation('R', {
    id: 'id',
    Outer: container('group'),
    Inner: container('group', 'Outer'),
    Leaf: { attribute_kind: ['string'], in_group: 'Inner' },
  });
  configureIntegrityGlobals({ R: rel }, 'en');

  const { issues } = checkRelationIntegrity(rel);
  assert.equal(issues.some(i => /container cycle/i.test(i.msg)), false);
});
