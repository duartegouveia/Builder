/**
 * Tests for keeping a VIRTUAL (editable join) relation consistent when the cell
 * the join is BUILT ON (a join key) is edited —
 * client/src/core/virtual-relations.js (writeBackVirtualCell join-key cascade,
 * getVirtualJoinKeyLinks, describeVirtualJoinKeyEdit).
 *
 * Bug being fixed: editing a join-key cell (e.g. Customer.name when joined to
 * Order.customer) used to update only the source Customer record; the linked
 * Order's foreign-key column was left untouched, so the two records silently
 * stopped matching and the join went stale.
 *
 * Now the new value is cascaded into the paired join column on every linked
 * source record so the join stays consistent. When the paired column cannot be
 * rewritten safely (id / derived / read-only) the cascade is skipped and the
 * result reports `joinKeyBroke` so the UI can warn.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  setVirtualRelationsDeps,
  buildVirtualRelationFromPipeline,
  writeBackVirtualCell,
  getVirtualJoinKeyLinks,
  describeVirtualJoinKeyEdit,
} from '../client/src/core/virtual-relations.js';

/** Minimal resolveAttColumns: column def is either a kind string or an att obj. */
function resolveAttColumns(cols) {
  const names = Object.keys(cols || {});
  const types = names.map((n) => {
    const def = cols[n];
    if (typeof def === 'string') return def;
    if (def && def.attribute_kind) return def.attribute_kind[0];
    return 'string';
  });
  const atts = names.map((n) => (cols[n] && typeof cols[n] === 'object' ? cols[n] : null));
  return { names, types, atts };
}

/** Builds the base relation state for buildVirtualRelationFromPipeline. */
function makeBaseState(rel) {
  const r = resolveAttColumns(rel.columns);
  return {
    relation: rel,
    columnNames: r.names,
    columnTypes: r.types,
    columnAtts: r.atts,
  };
}

/**
 * Customer ⋈ Order joined on Customer.name == Order.customer (a VALUE join, both
 * sides editable). Alice owns two orders so her Customer record is shared by two
 * composite rows. Returns { rel, entities }.
 */
function makeValueJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [20, 'Bob', 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Customer ⋈ Order joined on Customer.id == Order.customer_id (a KEY join where
 * the left side is the read-only id column). Used to exercise the "cannot
 * cascade, link will break" path. Returns { rel, entities }.
 */
function makeIdJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer_id: 'int', total: 'number' },
    items: [
      [10, 1, 100],
      [20, 2, 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'inner', withRelation: 'Order', onColumns: [{ left: 0, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Person ⋈ Contact joined on TWO value columns at once:
 *   Person.first_name == Contact.first  AND  Person.last_name == Contact.last
 * (a composite VALUE join, every join column editable on both sides). Ada has
 * two contacts so her Person record is shared by two composite rows, letting us
 * confirm a cascade reaches every linked record. Returns { rel, entities }.
 */
function makeCompositeValueJoinWorld() {
  const Person = {
    pot: 'relation',
    name: 'Person',
    columns: { id: 'id', first_name: 'string', last_name: 'string' },
    items: [
      [1, 'Ada', 'Lovelace'],
      [2, 'Alan', 'Turing'],
    ],
    log: [],
  };
  const Contact = {
    pot: 'relation',
    name: 'Contact',
    columns: { id: 'id', first: 'string', last: 'string', phone: 'string' },
    items: [
      [10, 'Ada', 'Lovelace', '111'],
      [11, 'Ada', 'Lovelace', '222'],
      [20, 'Alan', 'Turing', '333'],
    ],
    log: [],
  };
  const entities = { Person, Contact };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  // Person cols: id=0, first_name=1, last_name=2. Contact cols: first=1, last=2.
  const pipeline = [
    {
      type: 'join',
      joinType: 'inner',
      withRelation: 'Contact',
      onColumns: [
        { left: 1, right: 1 },
        { left: 2, right: 2 },
      ],
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Person), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Person ⋈ Account joined on TWO columns where one counterpart is editable and
 * the other is the read-only id:
 *   Person.id == Account.person_id  (left side is the read-only id column)
 *   Person.last_name == Account.surname  (both editable)
 * Used to confirm that, within ONE composite join, editing the value column
 * cascades while editing the column paired to the id reports a broken link.
 * Returns { rel, entities }.
 */
function makeCompositeIdJoinWorld() {
  const Person = {
    pot: 'relation',
    name: 'Person',
    columns: { id: 'id', last_name: 'string' },
    items: [
      [1, 'Lovelace'],
      [2, 'Turing'],
    ],
    log: [],
  };
  const Account = {
    pot: 'relation',
    name: 'Account',
    columns: { id: 'id', person_id: 'int', surname: 'string', balance: 'number' },
    items: [
      [10, 1, 'Lovelace', 500],
      [20, 2, 'Turing', 900],
    ],
    log: [],
  };
  const entities = { Person, Account };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  // Person cols: id=0, last_name=1. Account cols: person_id=1, surname=2.
  const pipeline = [
    {
      type: 'join',
      joinType: 'inner',
      withRelation: 'Account',
      onColumns: [
        { left: 0, right: 1 },
        { left: 1, right: 2 },
      ],
    },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Person), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** Finds the virtual column index for a (segmentId, sourceColName) pair. */
function colIndex(rel, segmentId, sourceColName) {
  return rel._virtual.colProv.findIndex(
    (cp) => cp.segmentId === segmentId && cp.sourceColName === sourceColName
  );
}

/** Finds the first composite row index whose segment-0 (Customer) record == id. */
function rowForCustomer(rel, customerId) {
  return rel._virtual.rowProv.findIndex(
    (rp) => rp[0] && String(rp[0].recordId) === String(customerId)
  );
}

test('getVirtualJoinKeyLinks pairs the two sides of a value join', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const totalCol = colIndex(rel, 1, 'total');

  // Editing the left (Customer.name) points at the right (Order.customer).
  assert.deepEqual(getVirtualJoinKeyLinks(rel, nameCol), [{ pairedColIdx: customerCol }]);
  // Editing the right (Order.customer) points back at the left (Customer.name).
  assert.deepEqual(getVirtualJoinKeyLinks(rel, customerCol), [{ pairedColIdx: nameCol }]);
  // A non-join column has no links.
  assert.deepEqual(getVirtualJoinKeyLinks(rel, totalCol), []);
});

test('editing a join key cascades into the linked records so the join stays consistent', () => {
  const { rel, entities } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // Both of Alice's orders had their foreign-key column updated.
  assert.equal(res.joinKeyCascaded, 2);
  assert.deepEqual(res.joinKeyRelations, ['Order']);
  assert.equal(res.joinKeyBroke, false);

  // Source side updated.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  // Linked orders' FK column kept in sync (Bob's order untouched).
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Bob');

  // The join still matches: every composite row has equal name/customer cells.
  const customerCol = colIndex(rel, 1, 'customer');
  for (let r = 0; r < rel.items.length; r++) {
    assert.equal(String(rel.items[r][nameCol]), String(rel.items[r][customerCol]));
  }

  // A cascade write-back was logged on the linked relation.
  const cascadeLog = entities.Order.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(cascadeLog.length, 2);
});

test('the cascade also mirrors into the virtual view cells', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const aliceRow = rowForCustomer(rel, 1);

  writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  const aliceRows = rel._virtual.rowProv
    .map((rp, i) => (rp[0] && String(rp[0].recordId) === '1' ? i : -1))
    .filter((i) => i >= 0);
  assert.equal(aliceRows.length, 2);
  for (const i of aliceRows) {
    assert.equal(rel.items[i][nameCol], 'Alicia');
    assert.equal(rel.items[i][customerCol], 'Alicia');
  }
});

test('editing the foreign-key side cascades back to the linked record', () => {
  const { rel, entities } = makeValueJoinWorld();
  const customerCol = colIndex(rel, 1, 'customer');
  // Bob's single order row.
  const bobOrderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '20'
  );

  const res = writeBackVirtualCell(rel, bobOrderRow, customerCol, 'Robert');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 1);
  assert.deepEqual(res.joinKeyRelations, ['Customer']);
  // FK changed on the order, and the linked Customer name kept consistent.
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Robert');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Robert');
});

test('a join key whose counterpart is read-only (id) reports a broken link, no cascade', () => {
  const { rel, entities } = makeIdJoinWorld();
  const fkCol = colIndex(rel, 1, 'customer_id');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const res = writeBackVirtualCell(rel, orderRow, fkCol, 99);

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, true);
  // The FK was written, but the Customer id was NOT (it is read-only).
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 99);
  assert.ok(entities.Customer.items.some((r) => r[0] === 1));
});

test('cascadeJoinKeys:false suppresses the cascade and flags the break', () => {
  const { rel, entities } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia', { cascadeJoinKeys: false });

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, true);
  // Source side changed; the linked FK columns were intentionally left stale.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
});

test('describeVirtualJoinKeyEdit reports cascadable links before a write', () => {
  const { rel } = makeValueJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const aliceRow = rowForCustomer(rel, 1);

  const info = describeVirtualJoinKeyEdit(rel, aliceRow, nameCol);
  assert.equal(info.isJoinKey, true);
  assert.equal(info.cascadable, true);
  assert.equal(info.breaks, false);
  assert.equal(info.pairs.length, 1);
  assert.equal(info.pairs[0].relationName, 'Order');
  assert.equal(info.pairs[0].sourceColName, 'customer');
  assert.equal(info.pairs[0].recordCount, 2);
  assert.equal(info.pairs[0].editable, true);
});

test('describeVirtualJoinKeyEdit flags a non-cascadable (breaking) link', () => {
  const { rel } = makeIdJoinWorld();
  const fkCol = colIndex(rel, 1, 'customer_id');
  const orderRow = rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === '10'
  );

  const info = describeVirtualJoinKeyEdit(rel, orderRow, fkCol);
  assert.equal(info.isJoinKey, true);
  assert.equal(info.cascadable, false);
  assert.equal(info.breaks, true);
  assert.equal(info.pairs[0].relationName, 'Customer');
  assert.equal(info.pairs[0].editable, false);
});

test('describeVirtualJoinKeyEdit returns isJoinKey:false for a normal column', () => {
  const { rel } = makeValueJoinWorld();
  const totalCol = colIndex(rel, 1, 'total');
  const aliceRow = rowForCustomer(rel, 1);
  const info = describeVirtualJoinKeyEdit(rel, aliceRow, totalCol);
  assert.equal(info.isJoinKey, false);
  assert.equal(info.pairs.length, 0);
});

// --- Composite (multi-column) joins ----------------------------------------

test('getVirtualJoinKeyLinks pairs each column of a two-column join independently', () => {
  const { rel } = makeCompositeValueJoinWorld();
  const firstNameCol = colIndex(rel, 0, 'first_name');
  const lastNameCol = colIndex(rel, 0, 'last_name');
  const contactFirstCol = colIndex(rel, 1, 'first');
  const contactLastCol = colIndex(rel, 1, 'last');
  const phoneCol = colIndex(rel, 1, 'phone');

  // Each join column links ONLY to its own counterpart, not the other mapping.
  assert.deepEqual(getVirtualJoinKeyLinks(rel, firstNameCol), [{ pairedColIdx: contactFirstCol }]);
  assert.deepEqual(getVirtualJoinKeyLinks(rel, lastNameCol), [{ pairedColIdx: contactLastCol }]);
  assert.deepEqual(getVirtualJoinKeyLinks(rel, contactFirstCol), [{ pairedColIdx: firstNameCol }]);
  assert.deepEqual(getVirtualJoinKeyLinks(rel, contactLastCol), [{ pairedColIdx: lastNameCol }]);
  // A non-join column has no links.
  assert.deepEqual(getVirtualJoinKeyLinks(rel, phoneCol), []);
});

test('editing the first join column of a composite join cascades to every linked record', () => {
  const { rel, entities } = makeCompositeValueJoinWorld();
  const firstNameCol = colIndex(rel, 0, 'first_name');
  const lastNameCol = colIndex(rel, 0, 'last_name');
  const contactFirstCol = colIndex(rel, 1, 'first');
  const contactLastCol = colIndex(rel, 1, 'last');
  const adaRow = rel._virtual.rowProv.findIndex((rp) => rp[0] && String(rp[0].recordId) === '1');

  const res = writeBackVirtualCell(rel, adaRow, firstNameCol, 'Adele');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // Both of Ada's contacts had their `first` column updated; the other join
  // column (`last`) was left untouched.
  assert.equal(res.joinKeyCascaded, 2);
  assert.deepEqual(res.joinKeyRelations, ['Contact']);
  assert.equal(res.joinKeyBroke, false);

  // Source side updated, Alan untouched.
  assert.equal(entities.Person.items.find((r) => r[0] === 1)[1], 'Adele');
  assert.equal(entities.Person.items.find((r) => r[0] === 2)[1], 'Alan');
  // Linked contacts' `first` kept in sync; `last` unchanged; Alan's contact intact.
  assert.equal(entities.Contact.items.find((r) => r[0] === 10)[1], 'Adele');
  assert.equal(entities.Contact.items.find((r) => r[0] === 10)[2], 'Lovelace');
  assert.equal(entities.Contact.items.find((r) => r[0] === 11)[1], 'Adele');
  assert.equal(entities.Contact.items.find((r) => r[0] === 11)[2], 'Lovelace');
  assert.equal(entities.Contact.items.find((r) => r[0] === 20)[1], 'Alan');

  // The join still matches on BOTH columns for every composite row.
  for (let r = 0; r < rel.items.length; r++) {
    assert.equal(String(rel.items[r][firstNameCol]), String(rel.items[r][contactFirstCol]));
    assert.equal(String(rel.items[r][lastNameCol]), String(rel.items[r][contactLastCol]));
  }
});

test('editing the second join column of a composite join cascades to every linked record', () => {
  const { rel, entities } = makeCompositeValueJoinWorld();
  const firstNameCol = colIndex(rel, 0, 'first_name');
  const lastNameCol = colIndex(rel, 0, 'last_name');
  const contactFirstCol = colIndex(rel, 1, 'first');
  const contactLastCol = colIndex(rel, 1, 'last');
  const adaRow = rel._virtual.rowProv.findIndex((rp) => rp[0] && String(rp[0].recordId) === '1');

  const res = writeBackVirtualCell(rel, adaRow, lastNameCol, 'King');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 2);
  assert.deepEqual(res.joinKeyRelations, ['Contact']);
  assert.equal(res.joinKeyBroke, false);

  // Source side updated; the other join column (`first`) left untouched.
  assert.equal(entities.Person.items.find((r) => r[0] === 1)[2], 'King');
  assert.equal(entities.Contact.items.find((r) => r[0] === 10)[2], 'King');
  assert.equal(entities.Contact.items.find((r) => r[0] === 10)[1], 'Ada');
  assert.equal(entities.Contact.items.find((r) => r[0] === 11)[2], 'King');
  assert.equal(entities.Contact.items.find((r) => r[0] === 11)[1], 'Ada');
  // Alan's contact untouched.
  assert.equal(entities.Contact.items.find((r) => r[0] === 20)[2], 'Turing');

  // Both join columns still consistent across every composite row.
  for (let r = 0; r < rel.items.length; r++) {
    assert.equal(String(rel.items[r][firstNameCol]), String(rel.items[r][contactFirstCol]));
    assert.equal(String(rel.items[r][lastNameCol]), String(rel.items[r][contactLastCol]));
  }

  // A cascade write-back was logged on the linked relation for both contacts.
  const cascadeLog = entities.Contact.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(cascadeLog.length, 2);
});

test('in a composite join, the value-key column cascades but the id-paired column breaks', () => {
  const { rel, entities } = makeCompositeIdJoinWorld();
  const surnameCol = colIndex(rel, 1, 'surname');
  const personIdFkCol = colIndex(rel, 1, 'person_id');
  const lastNameCol = colIndex(rel, 0, 'last_name');
  const lovelaceRow = rel._virtual.rowProv.findIndex((rp) => rp[1] && String(rp[1].recordId) === '10');

  // (a) Editing the surname (counterpart Person.last_name, editable) cascades.
  const cascadeInfo = describeVirtualJoinKeyEdit(rel, lovelaceRow, surnameCol);
  assert.equal(cascadeInfo.isJoinKey, true);
  assert.equal(cascadeInfo.cascadable, true);
  assert.equal(cascadeInfo.breaks, false);
  assert.equal(cascadeInfo.pairs[0].relationName, 'Person');
  assert.equal(cascadeInfo.pairs[0].sourceColName, 'last_name');
  assert.equal(cascadeInfo.pairs[0].editable, true);

  const cascadeRes = writeBackVirtualCell(rel, lovelaceRow, surnameCol, 'King');
  assert.equal(cascadeRes.ok, true);
  assert.equal(cascadeRes.joinKey, true);
  assert.equal(cascadeRes.joinKeyCascaded, 1);
  assert.equal(cascadeRes.joinKeyBroke, false);
  assert.deepEqual(cascadeRes.joinKeyRelations, ['Person']);
  assert.equal(entities.Account.items.find((r) => r[0] === 10)[2], 'King');
  assert.equal(entities.Person.items.find((r) => r[0] === 1)[1], 'King');
  // Join still consistent on the surname/last_name column.
  assert.equal(String(rel.items[lovelaceRow][surnameCol]), String(rel.items[lovelaceRow][lastNameCol]));

  // (b) Editing the FK whose counterpart is the read-only Person.id breaks.
  const breakInfo = describeVirtualJoinKeyEdit(rel, lovelaceRow, personIdFkCol);
  assert.equal(breakInfo.isJoinKey, true);
  assert.equal(breakInfo.cascadable, false);
  assert.equal(breakInfo.breaks, true);
  assert.equal(breakInfo.pairs[0].relationName, 'Person');
  assert.equal(breakInfo.pairs[0].sourceColName, 'id');
  assert.equal(breakInfo.pairs[0].editable, false);

  const breakRes = writeBackVirtualCell(rel, lovelaceRow, personIdFkCol, 99);
  assert.equal(breakRes.ok, true);
  assert.equal(breakRes.joinKey, true);
  assert.equal(breakRes.joinKeyCascaded, 0);
  assert.equal(breakRes.joinKeyBroke, true);
  // The FK was written, but the read-only Person.id was NOT cascaded.
  assert.equal(entities.Account.items.find((r) => r[0] === 10)[1], 99);
  assert.ok(entities.Person.items.some((r) => r[0] === 1));
});

// --- Outer joins (LEFT / RIGHT) --------------------------------------------
// The cascade must reach only GENUINELY linked records. Outer joins produce
// composite rows where one side is null (a left record with no right match, or a
// right record with no left match). Editing the join key on such a null-side row
// must cascade to nothing AND must not report a broken link — there is simply no
// counterpart to keep in sync.

/**
 * Customer ⋈ Order LEFT-joined on Customer.name == Order.customer. Alice owns two
 * orders (shared record), Bob owns one, and Carol owns NONE — so Carol's
 * composite row has a null Order (right) side. Returns { rel, entities }.
 */
function makeLeftJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
      [3, 'Carol'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [20, 'Bob', 200],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'left', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/**
 * Customer ⋈ Order RIGHT-joined on Customer.name == Order.customer. Zoe's order
 * has no matching customer, so its composite row has a null Customer (left) side.
 * Returns { rel, entities }.
 */
function makeRightJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
    ],
    log: [],
  };
  const Order = {
    pot: 'relation',
    name: 'Order',
    columns: { id: 'id', customer: 'string', total: 'number' },
    items: [
      [10, 'Alice', 100],
      [11, 'Alice', 150],
      [20, 'Bob', 200],
      [30, 'Zoe', 300],
    ],
    log: [],
  };
  const entities = { Customer, Order };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'right', withRelation: 'Order', onColumns: [{ left: 1, right: 1 }] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** Finds the composite row index whose segment-1 (right) record == id. */
function rowForRightRecord(rel, recordId) {
  return rel._virtual.rowProv.findIndex(
    (rp) => rp[1] && String(rp[1].recordId) === String(recordId)
  );
}

test('LEFT join: editing a matched join key cascades only to genuinely linked records', () => {
  const { rel, entities } = makeLeftJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const aliceRow = rowForCustomer(rel, 1);

  const res = writeBackVirtualCell(rel, aliceRow, nameCol, 'Alicia');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // Both of Alice's orders cascaded; Carol's null-side row is not a link.
  assert.equal(res.joinKeyCascaded, 2);
  assert.deepEqual(res.joinKeyRelations, ['Order']);
  assert.equal(res.joinKeyBroke, false);

  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alicia');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alicia');
  // Bob's order untouched.
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Bob');

  // The matched composite rows stay consistent on the join columns.
  for (let r = 0; r < rel.items.length; r++) {
    if (rel.items[r][customerCol] == null) continue; // skip the null-side row
    assert.equal(String(rel.items[r][nameCol]), String(rel.items[r][customerCol]));
  }
});

test('LEFT join: editing the join key on an unmatched (null-side) row cascades to nothing and does not break', () => {
  const { rel, entities } = makeLeftJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const customerCol = colIndex(rel, 1, 'customer');
  const carolRow = rowForCustomer(rel, 3);
  // Sanity: Carol's Order (right) side is null on this composite row.
  assert.equal(rel.items[carolRow][customerCol], null);
  assert.equal(rel._virtual.rowProv[carolRow][1], null);

  const res = writeBackVirtualCell(rel, carolRow, nameCol, 'Caroline');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // No genuine link exists, so nothing cascades and nothing is reported broken.
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, false);
  assert.deepEqual(res.joinKeyRelations, []);

  // Carol's own record updated, but every order is left untouched.
  assert.equal(entities.Customer.items.find((r) => r[0] === 3)[1], 'Caroline');
  assert.equal(entities.Order.items.find((r) => r[0] === 10)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 11)[1], 'Alice');
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Bob');

  // No cascade write-back was logged on the linked relation.
  const cascadeLog = entities.Order.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(cascadeLog.length, 0);
});

test('RIGHT join: editing a matched foreign key cascades back to the linked record', () => {
  const { rel, entities } = makeRightJoinWorld();
  const customerCol = colIndex(rel, 1, 'customer');
  const bobOrderRow = rowForRightRecord(rel, 20);

  const res = writeBackVirtualCell(rel, bobOrderRow, customerCol, 'Robert');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  assert.equal(res.joinKeyCascaded, 1);
  assert.deepEqual(res.joinKeyRelations, ['Customer']);
  assert.equal(res.joinKeyBroke, false);
  // FK changed on the order, the linked Customer name kept consistent, Alice left alone.
  assert.equal(entities.Order.items.find((r) => r[0] === 20)[1], 'Robert');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Robert');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
});

test('RIGHT join: editing the foreign key on an unmatched (null-side) row cascades to nothing and does not break', () => {
  const { rel, entities } = makeRightJoinWorld();
  const customerCol = colIndex(rel, 1, 'customer');
  const nameCol = colIndex(rel, 0, 'name');
  const zoeOrderRow = rowForRightRecord(rel, 30);
  // Sanity: the Customer (left) side is null on Zoe's order row.
  assert.equal(rel._virtual.rowProv[zoeOrderRow][0], null);
  assert.equal(rel.items[zoeOrderRow][nameCol], null);

  const res = writeBackVirtualCell(rel, zoeOrderRow, customerCol, 'Zara');

  assert.equal(res.ok, true);
  assert.equal(res.joinKey, true);
  // No matching customer to cascade into, and that is not a broken link.
  assert.equal(res.joinKeyCascaded, 0);
  assert.equal(res.joinKeyBroke, false);
  assert.deepEqual(res.joinKeyRelations, []);

  // The order's FK updated, but no customer is touched.
  assert.equal(entities.Order.items.find((r) => r[0] === 30)[1], 'Zara');
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Bob');

  // No cascade write-back was logged on the linked relation.
  const cascadeLog = entities.Customer.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(cascadeLog.length, 0);
});

// --- Cross joins (cartesian product) ---------------------------------------
// A CROSS join pairs EVERY left row with EVERY right row and has NO join key, so
// there is no key to cascade. Each source record nonetheless appears in several
// composite rows (Alice pairs with every product, Widget pairs with every
// customer). Editing a value cell must write back to that one source record and
// mirror only into the rows that genuinely reference it — never bleeding across
// the unrelated pairings of the cartesian product.

/**
 * Customer × Product CROSS-joined (no onColumns). Two customers and two products
 * produce a 2×2 = 4-row cartesian product; every customer record is shared by
 * two composite rows and every product record by two. Returns { rel, entities }.
 */
function makeCrossJoinWorld() {
  const Customer = {
    pot: 'relation',
    name: 'Customer',
    columns: { id: 'id', name: 'string' },
    items: [
      [1, 'Alice'],
      [2, 'Bob'],
    ],
    log: [],
  };
  const Product = {
    pot: 'relation',
    name: 'Product',
    columns: { id: 'id', label: 'string', price: 'number' },
    items: [
      [10, 'Widget', 5],
      [20, 'Gadget', 9],
    ],
    log: [],
  };
  const entities = { Customer, Product };
  setVirtualRelationsDeps({ getAllEntities: () => entities, resolveAttColumns });

  const pipeline = [
    { type: 'join', joinType: 'cross', withRelation: 'Product', onColumns: [] },
  ];
  const built = buildVirtualRelationFromPipeline(makeBaseState(Customer), pipeline, 'subtractive');
  assert.ok(built.ok, `virtual build failed: ${built.error}`);
  return { rel: built.relation, entities };
}

/** Finds the composite row whose segment-0 (left) record == leftId AND segment-1 (right) record == rightId. */
function rowForPair(rel, leftId, rightId) {
  return rel._virtual.rowProv.findIndex(
    (rp) =>
      rp[0] && String(rp[0].recordId) === String(leftId) &&
      rp[1] && String(rp[1].recordId) === String(rightId)
  );
}

test('CROSS join: a value column is not a join key and has no links', () => {
  const { rel } = makeCrossJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const labelCol = colIndex(rel, 1, 'label');

  // A cross join carries no onColumns, so nothing is a join key.
  assert.deepEqual(getVirtualJoinKeyLinks(rel, nameCol), []);
  assert.deepEqual(getVirtualJoinKeyLinks(rel, labelCol), []);

  const aliceWidget = rowForPair(rel, 1, 10);
  const info = describeVirtualJoinKeyEdit(rel, aliceWidget, nameCol);
  assert.equal(info.isJoinKey, false);
  assert.equal(info.pairs.length, 0);
});

test('CROSS join: the build is a full cartesian product', () => {
  const { rel } = makeCrossJoinWorld();
  // 2 customers × 2 products = 4 composite rows, every pairing present once.
  assert.equal(rel.items.length, 4);
  assert.ok(rowForPair(rel, 1, 10) >= 0);
  assert.ok(rowForPair(rel, 1, 20) >= 0);
  assert.ok(rowForPair(rel, 2, 10) >= 0);
  assert.ok(rowForPair(rel, 2, 20) >= 0);
});

test('CROSS join: editing a left value cell writes back without cascading to any right record', () => {
  const { rel, entities } = makeCrossJoinWorld();
  const nameCol = colIndex(rel, 0, 'name');
  const labelCol = colIndex(rel, 1, 'label');
  const aliceWidget = rowForPair(rel, 1, 10);

  const res = writeBackVirtualCell(rel, aliceWidget, nameCol, 'Alicia');

  assert.equal(res.ok, true);
  assert.equal(res.relationName, 'Customer');
  // No join key => no cascade machinery engaged at all.
  assert.equal(res.joinKey, undefined);
  assert.equal(res.joinKeyCascaded, undefined);
  assert.equal(res.joinKeyBroke, undefined);
  // Alice is shared by two composite rows (one per product), so both mirror.
  assert.equal(res.affectedRows, 2);

  // Source side updated; Bob untouched.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alicia');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Bob');
  // No product was mis-cascaded into.
  assert.equal(entities.Product.items.find((r) => r[0] === 10)[1], 'Widget');
  assert.equal(entities.Product.items.find((r) => r[0] === 20)[1], 'Gadget');

  // The view mirrors only Alice's rows; Bob's pairings keep his name.
  assert.equal(rel.items[rowForPair(rel, 1, 10)][nameCol], 'Alicia');
  assert.equal(rel.items[rowForPair(rel, 1, 20)][nameCol], 'Alicia');
  assert.equal(rel.items[rowForPair(rel, 2, 10)][nameCol], 'Bob');
  assert.equal(rel.items[rowForPair(rel, 2, 20)][nameCol], 'Bob');
  // The product label column is left exactly as it was on every row.
  assert.equal(rel.items[rowForPair(rel, 1, 10)][labelCol], 'Widget');
  assert.equal(rel.items[rowForPair(rel, 1, 20)][labelCol], 'Gadget');

  // No cascade write-back was logged on either relation.
  const custCascade = entities.Customer.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  const prodCascade = entities.Product.log.filter((o) => o.op === 'virtual_writeback' && o.joinKeyCascade);
  assert.equal(custCascade.length, 0);
  assert.equal(prodCascade.length, 0);
});

test('CROSS join: editing a right value cell writes back without cascading to any left record', () => {
  const { rel, entities } = makeCrossJoinWorld();
  const labelCol = colIndex(rel, 1, 'label');
  const nameCol = colIndex(rel, 0, 'name');
  const aliceWidget = rowForPair(rel, 1, 10);

  const res = writeBackVirtualCell(rel, aliceWidget, labelCol, 'Gizmo');

  assert.equal(res.ok, true);
  assert.equal(res.relationName, 'Product');
  assert.equal(res.joinKey, undefined);
  // Widget is shared by two composite rows (one per customer), so both mirror.
  assert.equal(res.affectedRows, 2);

  // Source side updated; the other product untouched.
  assert.equal(entities.Product.items.find((r) => r[0] === 10)[1], 'Gizmo');
  assert.equal(entities.Product.items.find((r) => r[0] === 20)[1], 'Gadget');
  // No customer was mis-cascaded into.
  assert.equal(entities.Customer.items.find((r) => r[0] === 1)[1], 'Alice');
  assert.equal(entities.Customer.items.find((r) => r[0] === 2)[1], 'Bob');

  // The view mirrors only Widget's rows; Gadget's pairings keep their label.
  assert.equal(rel.items[rowForPair(rel, 1, 10)][labelCol], 'Gizmo');
  assert.equal(rel.items[rowForPair(rel, 2, 10)][labelCol], 'Gizmo');
  assert.equal(rel.items[rowForPair(rel, 1, 20)][labelCol], 'Gadget');
  assert.equal(rel.items[rowForPair(rel, 2, 20)][labelCol], 'Gadget');
  // Every customer name cell is left exactly as it was.
  assert.equal(rel.items[rowForPair(rel, 1, 10)][nameCol], 'Alice');
  assert.equal(rel.items[rowForPair(rel, 2, 10)][nameCol], 'Bob');
});
