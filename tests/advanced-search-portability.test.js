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

import {
  setAdvancedSearchDeps,
  pipelineToPortable,
  pipelineFromPortable,
  validatePipeline,
  executeSetOp,
} from '../client/src/ui/advanced-search.js';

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
