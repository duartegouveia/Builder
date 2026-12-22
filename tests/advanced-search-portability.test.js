/**
 * Roundtrip tests for saved-search portability in
 * client/src/ui/advanced-search.js.
 *
 * A pipeline (filter + group-by + aggregation + join) is built with internal
 * column-index references, serialized to the portable (column-name) form via
 * `pipelineToPortable`, persisted through a real JSON round-trip, then reloaded
 * via `pipelineFromPortable`. The key guarantees are:
 *   - resolvable refs follow their column NAME to the correct (possibly
 *     reordered) index, never silently collapsing to column 0;
 *   - HAVING criteria that reference an aggregation output label (a string that
 *     is not a column name) are preserved verbatim, not turned into column 0.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import {
  setAdvancedSearchDeps,
  pipelineToPortable,
  pipelineFromPortable,
  validatePipeline,
  executeSetOp,
  executeAdvancedSearchPreview,
  applyAdvancedSearchToState,
  clearAppliedAdvancedSearch,
  showAdvancedSearchPanel,
} from '../client/src/ui/advanced-search.js';
import { applyFilters, setFilteringDeps } from '../client/src/core/filtering.js';
import {
  createRelationState,
  getUiState,
  setCurrentPage,
  serializeUiState,
  deserializeUiState,
} from '../client/src/core/state.js';

/** Builds a minimal relation state object. */
function makeSt({ names, types }) {
  return {
    columnNames: names,
    columnTypes: types || names.map(() => 'string'),
    relation: { columns: Object.fromEntries(names.map((n) => [n, {}])) },
  };
}

// The join branch resolves the *other* relation's columns through injected deps.
const otherRelation = { columns: { oid: {}, label: {} } };
setAdvancedSearchDeps({
  all_entities: { Other: otherRelation },
  resolveAttColumns: (cols) => {
    const names = Object.keys(cols || {});
    return { names, types: names.map(() => 'string'), atts: [] };
  },
});
// Re-assert this file's module singletons before every test so another file's
// top-level setAdvancedSearchDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setAdvancedSearchDeps({
    all_entities: { Other: otherRelation },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });
});

/** Builds the internal (index-based) pipeline used across the tests. */
function buildInternalPipeline() {
  return [
    {
      type: 'filter',
      logic: 'and',
      criteria: [{ col: 1, op: 'contains', value: 'a', not: false }], // name
    },
    {
      type: 'groupby',
      groupColumns: [2], // age
      aggregations: [{ col: 3, fn: 'sum', as: 'sum_salary' }], // salary
      having: {
        logic: 'and',
        criteria: [{ col: 'sum_salary', op: '>', value: 1000, not: false }],
      },
    },
    {
      type: 'join',
      joinType: 'inner',
      withRelation: 'Other',
      onColumns: [{ left: 1, right: 1 }], // name <-> label
    },
  ];
}

test('pipelineToPortable converts every column ref to its portable name/label', () => {
  const st = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });
  const portable = pipelineToPortable(buildInternalPipeline(), st);

  assert.equal(portable[0].criteria[0].col, 'name');
  assert.deepEqual(portable[1].groupColumns, ['age']);
  assert.equal(portable[1].aggregations[0].col, 'salary');
  assert.equal(portable[1].aggregations[0].as, 'sum_salary');
  // The HAVING ref is an aggregation label, not a column — preserved as-is.
  assert.equal(portable[1].having.criteria[0].col, 'sum_salary');
  assert.deepEqual(portable[2].onColumns[0], { left: 'name', right: 'label' });
});

test('pipeline portable roundtrip against the same state restores exact indices', () => {
  const st = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });
  const portable = pipelineToPortable(buildInternalPipeline(), st);
  const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st);

  assert.equal(reloaded[0].criteria[0].col, 1);
  assert.deepEqual(reloaded[1].groupColumns, [2]);
  assert.equal(reloaded[1].aggregations[0].col, 3);
  assert.equal(reloaded[1].aggregations[0].as, 'sum_salary');
  assert.equal(reloaded[1].having.criteria[0].col, 'sum_salary');
  assert.equal(reloaded[2].onColumns[0].left, 1);
  assert.equal(reloaded[2].onColumns[0].right, 1);
});

test('pipeline reload after column reorder follows names — no col-0 fallback', () => {
  const st1 = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });
  // Reorder so that every referenced column lands on a NON-zero index, and the
  // unused "id" column sits at index 0. If anything fell back to col 0 it would
  // wrongly point at "id".
  const st2 = makeSt({
    names: ['id', 'salary', 'age', 'name'],
    types: ['int', 'number', 'int', 'string'],
  });

  const portable = pipelineToPortable(buildInternalPipeline(), st1);
  const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st2);

  // filter: name -> index 3 in st2
  assert.equal(reloaded[0].criteria[0].col, 3);
  assert.notEqual(reloaded[0].criteria[0].col, 0);

  // groupby: age -> index 2 in st2
  assert.deepEqual(reloaded[1].groupColumns, [2]);
  assert.notEqual(reloaded[1].groupColumns[0], 0);

  // aggregation: salary -> index 1 in st2
  assert.equal(reloaded[1].aggregations[0].col, 1);
  assert.notEqual(reloaded[1].aggregations[0].col, 0);

  // HAVING agg-label preserved verbatim, never collapsed to col 0
  assert.equal(reloaded[1].having.criteria[0].col, 'sum_salary');
  assert.notEqual(reloaded[1].having.criteria[0].col, 0);

  // join: name -> 3 (this relation), label -> 1 (other relation)
  assert.equal(reloaded[2].onColumns[0].left, 3);
  assert.equal(reloaded[2].onColumns[0].right, 1);
  assert.notEqual(reloaded[2].onColumns[0].left, 0);
});

test('pipeline reload preserves refs to columns removed from the relation', () => {
  const st1 = makeSt({ names: ['id', 'name', 'age', 'salary'] });
  // "name" no longer exists in the reloaded relation.
  const st2 = makeSt({ names: ['id', 'age', 'salary'] });

  const portable = pipelineToPortable(buildInternalPipeline(), st1);
  const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st2);

  // Unresolved "name" is preserved as the string token, not silenced to col 0.
  assert.equal(reloaded[0].criteria[0].col, 'name');
  assert.notEqual(reloaded[0].criteria[0].col, 0);
});

test('validatePipeline reports unresolved columns from a reloaded portable pipeline', () => {
  const st1 = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });
  // Reload against a relation where "name" was removed and "salary" was renamed
  // (to "wage"): the filter (name), join on-column (name) and aggregation
  // (salary) refs can no longer resolve, while group-by (age) still can.
  const st2 = makeSt({
    names: ['id', 'age', 'wage'],
    types: ['int', 'int', 'number'],
  });

  const portable = pipelineToPortable(buildInternalPipeline(), st1);
  const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st2);

  const { missingColumns, regexErrors } = validatePipeline(st2, reloaded);

  // Both renamed ("salary") and removed ("name") columns are surfaced.
  assert.ok(missingColumns.includes('name'), 'filter/join ref "name" should be missing');
  assert.ok(missingColumns.includes('salary'), 'aggregation ref "salary" should be missing');
  // The still-resolvable group-by column must NOT be flagged.
  assert.ok(!missingColumns.includes('age'), 'resolvable "age" should not be missing');
  // Each missing column is reported once even though "name" appears twice.
  assert.equal(missingColumns.filter((c) => c === 'name').length, 1);
  // No regex criteria in this pipeline.
  assert.deepEqual(regexErrors, []);
});

test('validatePipeline reports a renamed column on the joined (right) side of a join', () => {
  const st1 = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });

  // Serialize while the joined "Other" relation still has its "label" column.
  const portable = pipelineToPortable(buildInternalPipeline(), st1);

  // Now the joined relation renamed "label" -> "title": the join's right-side
  // on-column can no longer resolve against it.
  setAdvancedSearchDeps({
    all_entities: { Other: { columns: { oid: {}, title: {} } } },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });

  try {
    const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st1);
    const { missingColumns } = validatePipeline(st1, reloaded);

    // The unresolved right-side column is surfaced, attributed to the joined
    // relation so the user can tell which side broke.
    assert.ok(
      missingColumns.includes('Other.label'),
      'right-side join ref "label" on relation "Other" should be reported',
    );
    // The still-resolvable left-side column ("name") must not be flagged.
    assert.ok(!missingColumns.includes('name'), 'resolvable left ref "name" should not be missing');
  } finally {
    // Restore the module-level deps for subsequent tests.
    setAdvancedSearchDeps({
      all_entities: { Other: otherRelation },
      resolveAttColumns: (cols) => {
        const names = Object.keys(cols || {});
        return { names, types: names.map(() => 'string'), atts: [] };
      },
    });
  }
});

test('validatePipeline reports a set op whose target relation was removed/renamed', () => {
  const st = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });

  // Build a pipeline whose set op targets a relation that no longer exists
  // (the only registered entity is "Other", not "Archived").
  const pipeline = [
    { type: 'set', setOp: 'union', withRelation: 'Archived' },
    // A valid set op against the still-present "Other" relation must NOT warn.
    { type: 'set', setOp: 'intersection', withRelation: 'Other' },
  ];

  // Round-trip through the portable form to mirror how a saved search reloads.
  const portable = pipelineToPortable(pipeline, st);
  const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st);

  const { missingColumns, regexErrors } = validatePipeline(st, reloaded);

  assert.ok(
    missingColumns.includes('Archived'),
    'set op target relation "Archived" should be reported as missing',
  );
  // The set op targeting the still-resolvable "Other" relation must not warn.
  assert.ok(!missingColumns.includes('Other'), 'resolvable "Other" should not be missing');
  assert.deepEqual(regexErrors, []);
});

test('validatePipeline warns when a set op targets a relation with mismatched columns', () => {
  const st = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });

  // Register two relations the set ops can target:
  //  - "Mismatched" has a totally different column shape (no shared columns).
  //  - "Aligned" has exactly the same columns as the current relation.
  setAdvancedSearchDeps({
    all_entities: {
      Mismatched: { columns: { code: {}, label: {} } },
      Aligned: { columns: { id: {}, name: {}, age: {}, salary: {} } },
    },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });

  try {
    const pipeline = [
      { type: 'set', setOp: 'union', withRelation: 'Mismatched' },
      { type: 'set', setOp: 'intersection', withRelation: 'Aligned' },
    ];

    const portable = pipelineToPortable(pipeline, st);
    const reloaded = pipelineFromPortable(JSON.parse(JSON.stringify(portable)), st);

    const { incompatibleSets, missingColumns, regexErrors } = validatePipeline(st, reloaded);

    // The mismatched relation is flagged with a clear, named warning…
    assert.equal(incompatibleSets.length, 1);
    assert.ok(
      incompatibleSets[0].startsWith('Mismatched'),
      'incompatible set should name the "Mismatched" relation',
    );
    assert.ok(
      incompatibleSets[0].includes('none shared'),
      'warning should note there are no shared columns',
    );
    // …while the column-aligned relation must NOT be flagged.
    assert.ok(
      !incompatibleSets.some((d) => d.startsWith('Aligned')),
      'column-aligned "Aligned" relation should not be flagged',
    );
    // Both targets exist, so neither shows up as a missing relation.
    assert.deepEqual(missingColumns, []);
    assert.deepEqual(regexErrors, []);
  } finally {
    setAdvancedSearchDeps({
      all_entities: { Other: otherRelation },
      resolveAttColumns: (cols) => {
        const names = Object.keys(cols || {});
        return { names, types: names.map(() => 'string'), atts: [] };
      },
    });
  }
});

test('validatePipeline warns when a set op shares column names but differs in type', () => {
  const st = makeSt({
    names: ['id', 'name', 'score'],
    types: ['int', 'string', 'number'],
  });

  // Register two targets that share the SAME column names as the running shape
  // but resolve different per-column types (tagged via `__type` on each def):
  //  - "TypeMismatch": id and score are text here, but the running shape has
  //    id=int and score=number, so two shared names hold a different KIND of data.
  //  - "Compatible": types map to the same families as the running shape
  //    ('int'→number, 'string'→text, 'number'→number) → no warning.
  setAdvancedSearchDeps({
    all_entities: {
      TypeMismatch: {
        columns: { id: { __type: 'string' }, name: { __type: 'string' }, score: { __type: 'string' } },
      },
      Compatible: {
        columns: { id: { __type: 'int' }, name: { __type: 'string' }, score: { __type: 'number' } },
      },
    },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map((n) => (cols[n] && cols[n].__type) || 'string'), atts: [] };
    },
  });

  try {
    const pipeline = [
      { type: 'set', setOp: 'union', withRelation: 'TypeMismatch' },
      { type: 'set', setOp: 'intersection', withRelation: 'Compatible' },
    ];

    const { incompatibleSets, typeMismatchedSets, missingColumns, regexErrors } =
      validatePipeline(st, pipeline);

    // Names line up positionally for both targets, so there is no shape warning.
    assert.deepEqual(incompatibleSets, []);

    // Only the type-mismatched target is flagged, naming the differing columns.
    assert.equal(typeMismatchedSets.length, 1);
    assert.ok(
      typeMismatchedSets[0].startsWith('TypeMismatch'),
      'type-mismatch warning should name the "TypeMismatch" relation',
    );
    assert.ok(
      typeMismatchedSets[0].includes('id'),
      'warning should name the "id" column whose type differs',
    );
    assert.ok(
      typeMismatchedSets[0].includes('score'),
      'warning should name the "score" column whose type differs',
    );
    // The "name" column is text on both sides → must NOT be listed.
    assert.ok(
      !typeMismatchedSets[0].includes('name:'),
      'a column whose type matches must not appear in the warning',
    );
    // The fully compatible target must not be flagged at all.
    assert.ok(
      !typeMismatchedSets.some((d) => d.startsWith('Compatible')),
      'a target whose shared columns map to the same type families must not be flagged',
    );

    assert.deepEqual(missingColumns, []);
    assert.deepEqual(regexErrors, []);
  } finally {
    setAdvancedSearchDeps({
      all_entities: { Other: otherRelation },
      resolveAttColumns: (cols) => {
        const names = Object.keys(cols || {});
        return { names, types: names.map(() => 'string'), atts: [] };
      },
    });
  }
});

test('validatePipeline checks a set op against the post-group-by/join shape, not the base relation', () => {
  const st = makeSt({
    names: ['id', 'name', 'age', 'salary'],
    types: ['int', 'string', 'int', 'number'],
  });

  // After the group-by the running shape is ['age', 'sum_salary']; after the
  // join the joined relation's columns ('oid', 'label') are appended, giving
  // ['age', 'sum_salary', 'oid', 'label']. Register targets keyed off those
  // INTERMEDIATE shapes — not the base ['id','name','age','salary'].
  setAdvancedSearchDeps({
    all_entities: {
      Other: { columns: { oid: {}, label: {} } },
      // Matches the shape right after the group-by.
      Grouped: { columns: { age: {}, sum_salary: {} } },
      // Matches the shape right after the group-by + join.
      Joined: { columns: { age: {}, sum_salary: {}, oid: {}, label: {} } },
      // Matches the BASE relation only — should now be flagged because the
      // running shape has already changed.
      BaseShape: { columns: { id: {}, name: {}, age: {}, salary: {} } },
    },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });

  try {
    const pipeline = [
      {
        type: 'groupby',
        groupColumns: [2], // age
        aggregations: [{ col: 3, fn: 'sum', as: 'sum_salary' }], // salary
      },
      // Set op right after group-by: target matches the grouped shape → OK.
      { type: 'set', setOp: 'intersection', withRelation: 'Grouped' },
      // …but the base-shaped relation no longer matches → flagged.
      { type: 'set', setOp: 'intersection', withRelation: 'BaseShape' },
      {
        type: 'join',
        joinType: 'inner',
        withRelation: 'Other',
        onColumns: [{ left: 0, right: 0 }],
      },
      // Set op after the join: target matches grouped+joined shape → OK.
      { type: 'set', setOp: 'intersection', withRelation: 'Joined' },
    ];

    const { incompatibleSets, missingColumns, regexErrors } = validatePipeline(st, pipeline);

    // Only the base-shaped target is flagged; the intermediate-shaped ones pass.
    assert.equal(incompatibleSets.length, 1);
    assert.ok(
      incompatibleSets[0].startsWith('BaseShape'),
      'only the base-shaped target should be flagged after the group-by changed the shape',
    );
    assert.ok(
      !incompatibleSets.some((d) => d.startsWith('Grouped')),
      'a target matching the post-group-by shape must not be flagged',
    );
    assert.ok(
      !incompatibleSets.some((d) => d.startsWith('Joined')),
      'a target matching the post-join shape must not be flagged',
    );
    assert.deepEqual(missingColumns, []);
    assert.deepEqual(regexErrors, []);
  } finally {
    setAdvancedSearchDeps({
      all_entities: { Other: otherRelation },
      resolveAttColumns: (cols) => {
        const names = Object.keys(cols || {});
        return { names, types: names.map(() => 'string'), atts: [] };
      },
    });
  }
});

test('validatePipeline reports invalid regex criteria via regexErrors', () => {
  const st = makeSt({
    names: ['id', 'name'],
    types: ['int', 'string'],
  });
  const pipeline = [
    {
      type: 'filter',
      logic: 'and',
      criteria: [
        { col: 1, op: 'regex', value: '[unterminated', not: false },
        { col: 1, op: 'regex', value: '^ok$', not: false },
      ],
    },
  ];

  const { missingColumns, regexErrors } = validatePipeline(st, pipeline);

  assert.equal(missingColumns.length, 0);
  assert.equal(regexErrors.length, 1);
  assert.ok(regexErrors[0].includes('[unterminated'));
});

/**
 * Execution-level coverage for the set operations. Rows are plain arrays indexed
 * by column position (matching how executeSetOp reads `st.relation.items[i]`).
 * The "other" relation shares the id/name columns so rows match across both.
 */
function makeSetOpFixture() {
  // Current relation: rows 1..3.
  const st = {
    columnNames: ['id', 'name', 'age'],
    columnTypes: ['int', 'string', 'int'],
    relation: {
      columns: { id: {}, name: {}, age: {} },
      items: [
        [1, 'Ann', 30],
        [2, 'Bob', 25],
        [3, 'Cleo', 40],
      ],
    },
  };
  // Other relation shares id+name; one row (Bob) overlaps, two are new.
  // Columns are intentionally in a DIFFERENT order to exercise the name-based
  // shared-column mapping (id at index 1, name at index 0).
  const other = {
    columns: { name: {}, id: {}, city: {} },
    items: [
      ['Bob', 2, 'Paris'],   // overlaps current row 2 on shared id+name
      ['Dan', 4, 'Rome'],    // new
      ['Eve', 5, 'Berlin'],  // new
    ],
  };
  setAdvancedSearchDeps({
    all_entities: { Other: other },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });
  return { st, other };
}

function restoreSetOpDeps() {
  setAdvancedSearchDeps({
    all_entities: { Other: otherRelation },
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
  });
}

test('executeSetOp union merges deduplicated rows from both relations', () => {
  const { st } = makeSetOpFixture();
  try {
    const op = { setOp: 'union', withRelation: 'Other' };
    const current = [0, 1, 2];
    const result = executeSetOp(st, op, current);

    // The three original rows are kept, plus the two non-overlapping foreign
    // rows (Dan, Eve). The overlapping foreign row (Bob) reuses index 1.
    assert.equal(result.length, 5, 'union should yield 3 current + 2 new rows');
    assert.deepEqual(result, [0, 1, 2, 3, 4]);

    // The two new rows are materialized into the current relation's layout,
    // copying only the shared id/name columns; the non-shared "age" stays empty.
    assert.equal(st.relation.items.length, 5);
    assert.deepEqual(st.relation.items[3], [4, 'Dan', undefined]);
    assert.deepEqual(st.relation.items[4], [5, 'Eve', undefined]);

    // Re-running the same union must NOT duplicate the already-merged rows.
    const again = executeSetOp(st, op, [0, 1, 2, 3, 4]);
    assert.deepEqual(again, [0, 1, 2, 3, 4]);
    assert.equal(st.relation.items.length, 5, 'repeat union must not grow the data');
  } finally {
    restoreSetOpDeps();
  }
});

test('executeSetOp intersection keeps only rows matched in the other relation', () => {
  const { st } = makeSetOpFixture();
  try {
    const result = executeSetOp(st, { setOp: 'intersection', withRelation: 'Other' }, [0, 1, 2]);
    // Only Bob (index 1) exists in both relations on the shared columns.
    assert.deepEqual(result, [1]);
    assert.equal(st.relation.items.length, 3, 'intersection must not mutate items');
  } finally {
    restoreSetOpDeps();
  }
});

test('executeSetOp difference keeps only rows absent from the other relation', () => {
  const { st } = makeSetOpFixture();
  try {
    const result = executeSetOp(st, { setOp: 'difference', withRelation: 'Other' }, [0, 1, 2]);
    // Ann (0) and Cleo (2) are not in Other; Bob (1) is removed.
    assert.deepEqual(result, [0, 2]);
    assert.equal(st.relation.items.length, 3, 'difference must not mutate items');
  } finally {
    restoreSetOpDeps();
  }
});

test('advanced-search preview unions virtual rows repeatedly without mutating source rows', () => {
  const { st } = makeSetOpFixture();
  const originalItems = JSON.parse(JSON.stringify(st.relation.items));
  const pipeline = [{ type: 'set', setOp: 'union', withRelation: 'Other' }];

  const first = executeAdvancedSearchPreview(st, pipeline, 'subtractive');
  const second = executeAdvancedSearchPreview(st, pipeline, 'subtractive');

  assert.deepEqual(first.indices, [0, 1, 2, 3, 4]);
  assert.deepEqual(second.indices, first.indices);
  assert.deepEqual(st.relation.items, originalItems, 'preview must leave the source relation unchanged');
  assert.deepEqual(first.items[3], [4, 'Dan', undefined]);
  assert.deepEqual(first.items[4], [5, 'Eve', undefined]);
  assert.deepEqual(first.virtualRowOrigins.get(3), { relation: 'Other', virtual: true });
  assert.deepEqual(first.virtualRowOrigins.get(4), { relation: 'Other', virtual: true });
});

function makeAdvancedSearchFilterFixture() {
  const st = createRelationState();
  st.columnNames = ['id', 'name', 'price'];
  st.columnTypes = ['int', 'string', 'number'];
  st.relation = {
    columns: { id: {}, name: {}, price: {} },
    items: [
      [1, 'A', 10],
      [2, 'B', 20],
      [3, 'C', 30],
      [4, 'D', 40],
      [5, 'E', 50],
      [6, 'F', 60],
    ],
  };
  st.rel_options.show_hierarchy = false;
  getUiState(st).filters = {
    2: { type: 'criteria', criteria: { comparison: 'gte', value: 20 } },
  };
  setFilteringDeps({
    state: st,
    shouldShowHierarchy: () => false,
    getVisibleColumnIndices: () => [0, 1, 2],
  });
  setAdvancedSearchDeps({
    all_entities: {},
    resolveAttColumns: (cols) => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
    setCurrentPage,
    setFilteredIndices: (state, indices) => {
      getUiState(state).filteredIndices = indices;
    },
    getUiState,
    applyFilters,
    applySorting: () => {},
  });
  return st;
}

test('advanced search apply filters prices >= 40 and survives redraw and state restoration', () => {
  const st = makeAdvancedSearchFilterFixture();
  const pipeline = [{
    type: 'filter',
    logic: 'and',
    criteria: [{ col: 2, op: 'gte', value: '40', not: false }],
  }];
  const result = applyAdvancedSearchToState(st, pipeline, 'subtractive');

  assert.equal(result.ok, true);
  assert.deepEqual(getUiState(st).filteredIndices, [3, 4, 5], 'expected D, E, and F');
  assert.equal(getUiState(st).currentPage, 1);
  assert.deepEqual(st.relation.items.map(row => row[1]), ['A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(getUiState(st).filters, {
    2: { type: 'criteria', criteria: { comparison: 'gte', value: 20 } },
  });

  const draft = { mode: 'subtractive', pipeline: pipelineToPortable(pipeline, st) };
  getUiState(st).advancedSearch = draft;
  st.rel_options.uiState = deserializeUiState(serializeUiState(getUiState(st)));
  const restored = getUiState(st);
  assert.deepEqual(pipelineFromPortable(restored.advancedSearchApplied.pipeline, st), [{
    type: 'filter',
    logic: 'and',
    criteria: [{ col: 2, op: 'gte', value: '40', value2: undefined, not: false }],
  }]);
  assert.equal(restored.advancedSearchApplied.mode, 'subtractive');

  // A table redraw calls the same filtering path and must retain the applied pipeline.
  applyFilters(st);
  assert.deepEqual(getUiState(st).filteredIndices, [3, 4, 5]);

  const previousApplied = restored.advancedSearchApplied;
  const invalid = [{
    type: 'filter',
    logic: 'and',
    criteria: [{ col: 2, op: 'regex', value: '[invalid', not: false }],
  }];
  const rejected = applyAdvancedSearchToState(st, invalid, 'additive');
  assert.equal(rejected.ok, false);
  assert.deepEqual(getUiState(st).advancedSearchApplied, previousApplied, 'invalid criteria must not replace the last valid view');
  assert.deepEqual(getUiState(st).filteredIndices, [3, 4, 5]);

  clearAppliedAdvancedSearch(st);
  assert.equal(getUiState(st).advancedSearchApplied, null);
  assert.deepEqual(getUiState(st).filteredIndices, [1, 2, 3, 4, 5], 'regular price filter remains active');
  assert.deepEqual(getUiState(st).filters, {
    2: { type: 'criteria', criteria: { comparison: 'gte', value: 20 } },
  });
});

test('advanced search panel preview, invalid apply, reopen status, and clear use the instance state', () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const st = makeAdvancedSearchFilterFixture();
  const pipeline = [{
    type: 'filter',
    logic: 'and',
    criteria: [{ col: 2, op: 'gte', value: '40', value2: undefined, not: false }],
  }];
  const originalItems = JSON.stringify(st.relation.items);
  const toastKeys = [];
  let closeCount = 0;
  let renderCount = 0;

  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  setAdvancedSearchDeps({
    all_entities: {},
    t: key => key,
    tf: (key, params) => `${key}:${JSON.stringify(params || {})}`,
    el: () => null,
    getUiState,
    getAttDisplayName: (state, idx) => state.columnNames[idx],
    resolveAttColumns: cols => {
      const names = Object.keys(cols || {});
      return { names, types: names.map(() => 'string'), atts: [] };
    },
    showToast: key => toastKeys.push(key),
    showContentBasedOnMode: (state, build) => {
      const body = document.createElement('div');
      document.body.appendChild(body);
      build(body);
      return () => {
        closeCount++;
        body.remove();
      };
    },
    closeAllMenus: () => {},
    applyFilters,
    applySorting: () => {},
    setFilteredIndices: (state, indices) => {
      getUiState(state).filteredIndices = indices;
    },
    setCurrentPage,
    renderTable: () => {
      renderCount++;
      applyFilters(st);
    },
    updateJsonOutput: () => {},
    getDetailPanel: () => null,
  });

  try {
    getUiState(st).advancedSearch = {
      mode: 'subtractive',
      pipeline: pipelineToPortable(pipeline, st),
    };
    showAdvancedSearchPanel(st);
    document.querySelector('[data-testid="adv-execute"]').click();
    assert.equal(document.querySelectorAll('.adv-search-results tbody tr').length, 3);
    assert.equal(JSON.stringify(st.relation.items), originalItems, 'preview must not add rows');

    document.querySelector('[data-testid="adv-apply"]').click();
    assert.deepEqual(getUiState(st).filteredIndices, [3, 4, 5]);
    assert.equal(closeCount, 1, 'valid application closes the panel');
    assert.equal(renderCount, 1);
    assert.equal(JSON.stringify(st.relation.items), originalItems, 'application must not add rows');

    const validApplied = getUiState(st).advancedSearchApplied;
    const invalidPipeline = [{
      type: 'filter',
      logic: 'and',
      criteria: [{ col: 1, op: 'regex', value: '[invalid', value2: undefined, not: false }],
    }];
    getUiState(st).advancedSearch = {
      mode: 'additive',
      pipeline: pipelineToPortable(invalidPipeline, st),
    };
    showAdvancedSearchPanel(st);
    document.querySelector('[data-testid="adv-execute"]').click();
    document.querySelector('[data-testid="adv-apply"]').click();
    assert.ok(document.querySelector('.adv-search-criterion-invalid'), 'invalid criteria are highlighted');
    assert.equal(closeCount, 1, 'invalid application leaves the panel open');
    assert.equal(getUiState(st).advancedSearchApplied, validApplied, 'invalid criteria preserve the prior applied search');
    assert.equal(toastKeys.filter(key => key.startsWith('relation.toast.search_applied:')).length, 1);

    assert.match(document.querySelector('[data-testid="adv-applied-status"]').textContent, /3/);
    document.querySelector('[data-testid="adv-clear-applied"]').click();
    assert.equal(getUiState(st).advancedSearchApplied, null);
    assert.deepEqual(getUiState(st).filteredIndices, [1, 2, 3, 4, 5], 'clearing preserves the regular price filter');
    assert.equal(closeCount, 2, 'clearing the applied search closes the reopened panel');
  } finally {
    dom.window.close();
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('saved search reopens by column name after reload/reorder, keeping scope, author and live data', async t => {
  const { saveAdvancedSearch, loadAdvancedSearch, listVisibleSavedSearches } = await import('../client/src/ui/advanced-search.js');
  const { mergeRelOptions } = await import('../client/src/core/constants.js');
  const previous = global.window;
  global.window = { currentUser:'a' };
  t.after(()=>{ global.window=previous; });
  setAdvancedSearchDeps({ getUiState });
  const st = makeSt({names:['id','city','name']});
  st.rel_options = {};
  const pipeline = [{type:'filter',logic:'and',criteria:[{col:2,op:'contains',value:'Ann'}]}];
  saveAdvancedSearch(st,'A',pipeline,'subtractive','you');
  saveAdvancedSearch(st,'B',pipeline,'subtractive','everyone');
  pipeline[0].criteria[0].value='X';
  const other = makeSt({names:['id','name','city']});
  other.relation.items=[[4,'Edited','Porto']];
  other.rel_options=mergeRelOptions(JSON.parse(JSON.stringify(st.relation.rel_options)));
  const loaded=loadAdvancedSearch(other,'A','you','a');
  assert.equal(loaded.pipeline[0].criteria[0].col,1);
  assert.equal(loaded.pipeline[0].criteria[0].value,'Ann');
  loaded.pipeline[0].criteria[0].value='Y';
  assert.equal(other.rel_options.savedSearches[0].pipeline[0].criteria[0].value,'Ann');
  assert.deepEqual(other.relation.items,[[4,'Edited','Porto']]);
  window.currentUser='b';
  assert.deepEqual(listVisibleSavedSearches(other).map(s=>[s.name,s.scope,s.createdBy]),[['B','everyone','a']]);
});
