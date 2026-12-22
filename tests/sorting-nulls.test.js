import test from 'node:test';
import assert from 'node:assert/strict';
import { applySorting, compareValues } from '../client/src/core/sorting.js';
import { getSortedIndices, getSortCriteria, setFilteredIndices, setSortCriteria } from '../client/src/core/state.js';
import { handleColumnMenuAction } from '../client/src/ui/column-menu.js';

function fixture(items, type = 'int') {
  const st = { relation: { items }, columnTypes: [type, 'string'], columnNames: ['amount', 'name'], rel_options: {} };
  setFilteredIndices(st, items.map((_, i) => i));
  return st;
}

for (const direction of ['asc', 'desc']) {
  for (const nullsFirst of [false, true, undefined]) {
    test(`${direction}: nullsFirst=${nullsFirst}`, () => {
      const st = fixture([null, 20, 30, 40, 50, 60].map(v => [v]));
      const criterion = { column: 0, direction };
      if (nullsFirst !== undefined) criterion.options = { nullsFirst };
      setSortCriteria(st, [criterion]);
      applySorting(st);
      const present = direction === 'asc' ? [20, 30, 40, 50, 60] : [60, 50, 40, 30, 20];
      assert.deepEqual(getSortedIndices(st).map(i => st.relation.items[i][0]),
        nullsFirst ? [null, ...present] : [...present, null]);
    });
  }
}

test('missing numbers tie on name, including wrapped null and undefined', () => {
  const st = fixture([[null, 'Z'], [null, 'Y'], [{value: null}, 'C'], [undefined, 'B'],
    [{value: undefined}, 'A'], [{value: 0}, 'D'], [{value: 8}, 'E']], 'number');
  setSortCriteria(st, [{column: 0, direction: 'desc'}, {column: 1, direction: 'asc'}]);
  applySorting(st);
  assert.deepEqual(getSortedIndices(st), [6, 5, 4, 3, 2, 1, 0]);
});

for (const [type, value] of [['int', 0], ['boolean', false], ['string', '']]) {
  test(`${type}: falsy value is present`, () => {
    const st = fixture([[null], [value], [undefined]], type);
    setSortCriteria(st, [{column: 0, direction: 'desc'}]);
    applySorting(st);
    assert.deepEqual(getSortedIndices(st), [1, 0, 2]);
  });
}

test('direct comparison retains its null policy', () => {
  assert.equal(compareValues(null, 2, 'int'), 1);
  assert.equal(compareValues({value: null}, 2, 'number', {nullsFirst: true}), -1);
  assert.equal(compareValues(undefined, null, 'string'), 0);
});

test('quick sort retains explicit null placement only on the same column', () => {
  const st = fixture([[null, 'B'], [2, 'A']]);
  for (const nullsFirst of [true, false]) {
    setSortCriteria(st, [{column: 0, direction: 'asc', options: {nullsFirst}}]);
    for (const direction of ['desc', 'asc']) {
      handleColumnMenuAction(0, `sort-${direction}`, st);
      assert.equal(getSortCriteria(st)[0].options?.nullsFirst, nullsFirst);
      assert.equal(st.relation.log.at(-1).options.nullsFirst, nullsFirst);
    }
    handleColumnMenuAction(1, 'sort-desc', st);
    assert.equal(getSortCriteria(st)[0].options?.nullsFirst, undefined);
  }
});
