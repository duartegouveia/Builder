import { findEntityIdColIdx, getAssociationEntity, getAssociationForeignKey, getAssociationColumnIndices } from './associations.js';
import { removeRowsAt, restoreRowsAt, writable, requireValid, writeBatch } from './row-batch.js';

// Type tags prevent collisions between absent cells, null, strings and numbers.
function encode(v) {
  if (v === null) return ['null'];
  if (Array.isArray(v)) return ['array', Array.from(v, encode)];
  if (v instanceof Date) return ['date', v.toISOString()];
  if (typeof v === 'object') return ['object', Object.keys(v).sort().map(k => [k, encode(v[k])])];
  return [typeof v, String(v)];
}
const key = value => JSON.stringify(encode(value));
const validId = id => Number.isFinite(id) || (typeof id === 'string' && id.trim() !== '');
function reference(cell, tuple) {
  const role = getAssociationColumnIndices(cell).counterpartAttribute;
  const pair = [getAssociationEntity(tuple, cell), getAssociationForeignKey(tuple, cell)];
  if (role >= 0) pair.push(tuple[role]);
  return pair;
}
function links(cell) {
  if (!Array.isArray(cell?.items)) return cell;
  if (cell.columns && !('foreign_key' in cell.columns)) return cell.items;
  return cell.items.map(tuple => reference(cell, tuple)).sort((a,b) => key(a).localeCompare(key(b)));
}

// Use the member's own cardinality, not the enclosing bundle's limits.
function* referenceCells(cell, path, cfg) {
  if (!cell || typeof cell !== 'object' || Array.isArray(cell)) return;
  if (Array.isArray(cell.items)) {
    if (!cell.columns || 'foreign_key' in cell.columns) yield {cell, path, cfg};
    return;
  }
  const members = cfg?.bundle?.members ?? cfg?.object?.properties ?? cfg?.members ?? cfg?.properties;
  for (const [name, value] of Object.entries(cell)) {
    const member = Array.isArray(members)
      ? members.find(m => (m?.name || m?.key) === name)
      : members?.[name];
    yield* referenceCells(value, `${path}.${name}`, member);
  }
}

// Also collect incoming associations and pointers, including bundle members.
// A newly added incoming link invalidates the review just like an outgoing edit.
function incoming(st, entities) {
  const result = new Map();
  const add = (id, entry) => {
    if (!result.has(String(id))) result.set(String(id), []);
    result.get(String(id)).push(entry);
  };
  for (const rel of new Set([st.relation, ...Object.values(entities)])) {
    if (!rel?.columns || !Array.isArray(rel.items)) continue;
    const names = Object.keys(rel.columns);
    const idCol = findEntityIdColIdx(rel);
    const parent = (rel === st.relation ? st.rel_options : rel.rel_options)?.hierarchy_column || 'parent';
    for (const row of rel.items) {
      if (!Array.isArray(row)) continue;
      names.forEach((n,i) => {
        const v = row[i];
        if (rel === st.relation && n === parent && validId(v)) add(v, {rel, row, description:[rel.name, row[idCol], n]});
        for (const {cell, path, cfg} of referenceCells(v, n, rel.columns[n])) {
          for (const tuple of cell.items) {
            const [entity, fk, role] = reference(cell, tuple);
            if (entity === st.relation.name) add(fk, {rel, row, cell, tuple, cfg, description:[rel.name, row[idCol], path, role]});
          }
        }
      });
    }
  }
  return result;
}

export function detectDuplicates(st, entities = {}) {
  const rel = st.relation;
  const { columnNames:names, columnTypes:types } = st;
  const ids = [], fields = [], refs = [];
  names.forEach((n,i) => {
    const att = st.columnAtts?.[i] || rel.columns[n];
    const kind = att?.attribute_kind || [];
    if (types[i] === 'id' || n.toLowerCase() === 'id' || kind.includes('id') || att?.kind === 'id') ids.push(i);
    else if (['relation','association','pointer'].some(t => types[i] === t || kind.includes(t)) ||
      n === (st.rel_options?.hierarchy_column || 'parent') || n === '_instance_id') refs.push(i);
    else if (!['lookup','derived','group'].includes(types[i]) && n !== (st.rel_options?.order?.Coluna_Order || 'order')) fields.push(i);
  });
  const idCol = ids[0];
  const schema = key([rel.name, names, types, Object.keys(rel.columns), rel.columns, fields, refs]);
  const result = {rel, idCol, schema, groups:[], records:new Map()};
  if (ids.length > 1) result.ambiguous = true;
  if (ids.length !== 1 || !fields.length) return result;
  const buckets = new Map();
  const seen = new Set();
  for (const row of rel.items) {
    const id = row?.[idCol];
    if (!Array.isArray(row) || row.length !== names.length || !validId(id) || seen.has(String(id))) { result.ambiguous = true; return result; }
    seen.add(String(id));
    const values = fields.map(i => row[i]);
    if (!values.some(v => v != null && v !== '')) continue;
    const signature = key(values);
    if (!buckets.has(signature)) buckets.set(signature, []);
    buckets.get(signature).push(row);
  }
  const duplicates = [...buckets.values()].filter(group => group.length > 1);
  if (!duplicates.length) return result;
  const inbound = incoming(st, entities);
  result.groups = duplicates.map(group => group.map(row => {
    const id = row[idCol];
    const values = fields.map(i => [names[i], row[i]]);
    const back = inbound.get(String(id)) || [];
    const relations = refs.map(i => [names[i], links(row[i])]);
    const from = back.map(b => b.description).sort((a,b) => key(a).localeCompare(key(b)));
    const record = {id, values, relations, from, back, row, signature:key([id, values, relations, from])};
    result.records.set(id, record);
    return record;
  }));
  return result;
}

function validate(relations, deps) {
  for (const rel of relations) {
    const report = deps.checkRelationIntegrity?.(rel);
    requireValid(!report?.issues?.length && report !== false);
  }
}

export function applyDuplicates(st, plan, ids, deps) {
  if (!ids.length) return;
  const rel = st.relation;
  const registry = deps.all_entities || {};
  const current = detectDuplicates(st, registry);
  requireValid(writable(st, rel, 'delete', deps) && rel === plan.rel && !current.ambiguous && current.schema === plan.schema);
  const options = new Map(plan.groups.flatMap(([keep,...others]) => others.map(r => [r.id, keep])));
  const chosen = new Set(ids);
  requireValid(chosen.size === ids.length && rel.items.length - ids.length >= (st.rel_options?.cardinality_min ?? rel.rel_options?.cardinality_min ?? 0));
  const removals = new Set(), cells = new Map(), touched = new Set([rel]);
  for (const id of ids) {
    const keep = options.get(id), item = current.records.get(id);
    requireValid(keep && item && item.signature === plan.records.get(id).signature && current.records.get(keep.id)?.signature === keep.signature);
    // Inheritance requires a separate cascade decision. Never implicitly delete another type.
    requireValid(!item.row[st.columnNames.indexOf('_instance_id')]);
    removals.add(item.row);
  }
  for (const id of ids) {
    for (const edge of current.records.get(id).back) {
      if (removals.has(edge.row)) continue;
      requireValid(edge.cell && writable(st, edge.rel, 'update', deps));
      touched.add(edge.rel);
      if (!cells.has(edge.cell)) cells.set(edge.cell, {edge, tuples:new Set()});
      cells.get(edge.cell).tuples.add(edge.tuple);
    }
  }
  const changes = [];
  for (const [cell, {edge, tuples}] of cells) {
    const cfg = edge.cfg?.association || edge.cfg?.pointer || cell.rel_options;
    requireValid(cell.items.length - tuples.size >= (cfg?.cardinality_min || 0));
    changes.push({items:cell.items, indices:cell.items.flatMap((r,i) => tuples.has(r) ? [i] : []), edge});
  }
  changes.push({items:rel.items, indices:rel.items.flatMap((r,i) => removals.has(r) ? [i] : [])});
  // Do not restore a link into a target that disappeared while Undo was offered.
  const destinations = [];
  for (const row of removals) {
    for (const {cell} of row.flatMap(value => [...referenceCells(value, '')])) {
      for (const tuple of cell.items) {
        const [name, fk] = reference(cell, tuple);
        const target = name === rel.name ? rel : registry[name];
        if (!target) continue;
        const col = findEntityIdColIdx(target);
        const matches = target.items.filter(r => String(r[col]) === String(fk));
        requireValid(col >= 0 && matches.length === 1);
        if (!removals.has(matches[0])) destinations.push({target, col, fk, name});
      }
    }
  }
  const before = rel.items.length;
  const expected = rel.items.filter(row => !removals.has(row));
  writeBatch(st, deps, rollback => {
    for (const change of changes) {
      change.removed = removeRowsAt(change.items, change.indices);
      rollback(() => restoreRowsAt(change.items, change.removed));
      if (change.edge) change.after = key(change.edge.cell);
    }
    validate(touched, deps);
    requireValid(rel.items.length === before - ids.length && rel.items.every((row,i) => row === expected[i] && !chosen.has(row[plan.idCol])));
    const back = incoming(st, deps.all_entities || {});
    requireValid(ids.every(id => !back.has(String(id))));
  }, {op:'remove_duplicates', removed:ids.length, removed_ids:ids});

  const removedSignatures = changes.map(change => key(change.removed));
  return () => {
    requireValid(changes.every((change,i) => removedSignatures[i] === key(change.removed)));
    requireValid(st.relation === rel && rel.items === changes.at(-1).items && writable(st, rel, 'create', deps));
    for (const {target, col, fk, name} of destinations) {
      requireValid((target === rel || registry[name] === target) && findEntityIdColIdx(target) === col &&
        target.items.filter(row => String(row[col]) === String(fk)).length === 1);
    }
    const now = detectDuplicates(st, deps.all_entities);
    requireValid(!now.ambiguous && now.schema === plan.schema);
    const live = new Set(rel.items.map(row => String(row[plan.idCol])));
    requireValid(ids.every(id => !live.has(String(id))) && live.size === rel.items.length);
    const max = st.rel_options?.cardinality_max ?? rel.rel_options?.cardinality_max;
    requireValid(max == null || live.size + ids.length <= max);
    for (const {edge, after, items} of changes) {
      if (!edge) continue;
      requireValid(writable(st, edge.rel, 'update', deps) && edge.rel.items.includes(edge.row) &&
        (edge.rel === rel || deps.all_entities?.[edge.rel.name] === edge.rel) &&
        edge.cell.items === items && key(edge.cell) === after && containsCell(edge.row, edge.cell));
    }
    writeBatch(st, deps, rollback => {
      for (const {items, removed} of changes) {
        restoreRowsAt(items, removed);
        rollback(() => removeRowsAt(items, removed.map(r => items.indexOf(r.row))));
      }
      validate(touched, deps);
      const restored = detectDuplicates(st, deps.all_entities);
      requireValid(rel.items.length === live.size + ids.length && !restored.ambiguous);
      for (const {items, removed} of changes) requireValid(removed.every(({row}) => items.includes(row)));
    }, {op:'restore_removed', count:ids.length, ids});
  };
}

function containsCell(value, cell) {
  return value === cell || (value && typeof value === 'object' && Object.values(value).some(v => containsCell(v, cell)));
}
