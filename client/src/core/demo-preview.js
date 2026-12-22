import { findEntityIdColIdx } from './associations.js';
import { writable, requireValid, writeBatch } from './row-batch.js';

// Follow reference definitions even inside nested bundles, before drawing rows.
export function demoDependencies(columns) {
  const names = new Set();
  function visit(value) {
    if (!value || typeof value !== 'object') return;
    if (value.options_source?.entity) names.add(value.options_source.entity);
    for (const cp of value.association?.counterparts || []) {
      names.add(typeof cp === 'string' ? cp : cp.counterpart_entity);
    }
    for (const target of value.pointer?.targets || []) names.add(target.target_entity);
    for (const child of Object.values(value)) visit(child);
  }
  visit(columns);
  return [...names].filter(Boolean);
}

const snapshot = rel => JSON.stringify([rel.name, rel.columns, rel.items]);

export function createDemoDraft(st) {
  const rel = st.relation;
  const copy = structuredClone({columns:rel.columns, items:rel.items, columnAtts:st.columnAtts});
  return { ...st, relation:{...rel, columns:copy.columns, items:copy.items}, columnAtts:copy.columnAtts,
    original:rel, baseline:snapshot(rel), attributes:JSON.stringify(st.columnAtts) };
}

export function prepareDemo(st, draft, count, config, deps) {
  const registry = deps.all_entities || {};
  const targets = Object.create(null);
  const dependencies = [];
  for (const name of demoDependencies(draft.relation.columns)) {
    const rel = registry[name];
    if (!rel) continue;
    targets[name] = structuredClone({columns:rel.columns, items:rel.items});
    dependencies.push({name, rel, baseline:snapshot(rel)});
  }
  const rows = deps.generateDemoDataForEntity(draft, count, config, targets);
  const edits = [];
  const rel = draft.original;
  for (const {name, rel:target} of dependencies) {
    targets[name].items.forEach((row,i) => row.forEach((cell,j) => {
      if (JSON.stringify(cell) === JSON.stringify(target.items[i][j])) return;
      const col = Object.keys(target.columns)[j];
      const max = target.columns[col]?.association?.cardinality_max;
      edits.push({target, i, j, cell, max, label:`${name}.${col}`});
    }));
  }
  const settings = [];
  draft.columnAtts?.forEach((att,i) => {
    if (!att) return;
    for (const prop of ['number','demo_data_distributions']) {
      if (JSON.stringify(att[prop]) !== JSON.stringify(st.columnAtts[i][prop])) settings.push({i,prop,value:att[prop]});
    }
  });
  let committed = false;
  function commit() {
    requireValid(!committed && Number.isInteger(count) && count > 0 && count <= 1000);
    requireValid(rows.length === count && st.relation === rel && writable(st, rel, 'create', deps));
    requireValid(snapshot(rel) === draft.baseline && JSON.stringify(st.columnAtts) === draft.attributes);
    const idCol = findEntityIdColIdx(rel);
    if (idCol >= 0) {
      const used = new Set(rel.items.map(row => String(row[idCol])));
      for (const row of rows) {
        const id = row[idCol];
        requireValid(Number.isSafeInteger(id) && id < 0 && !used.has(String(id)));
        used.add(String(id));
      }
    }
    const max = st.rel_options?.cardinality_max ?? rel.rel_options?.cardinality_max;
    requireValid(max == null || rel.items.length + rows.length <= max);
    if (settings.length) requireValid(writable(st, rel, 'update', deps));
    for (const dep of dependencies) requireValid(registry[dep.name] === dep.rel && snapshot(dep.rel) === dep.baseline);
    for (const edit of edits) {
      requireValid(writable(st, edit.target, 'update', deps) && (edit.max == null || edit.cell.items.length <= edit.max));
    }
    writeBatch(st, deps, rollback => {
      const length = rel.items.length;
      rel.items.push(...rows);
      rollback(() => rel.items.splice(length, rows.length));
      for (const {target,i,j,cell} of edits) {
        const previous = target.items[i][j];
        target.items[i][j] = cell;
        rollback(() => { target.items[i][j] = previous; });
      }
      for (const {i,prop,value} of settings) {
        const column = rel.columns[Object.keys(rel.columns)[i]];
        for (const att of new Set([st.columnAtts[i], column])) {
          if (!att || typeof att !== 'object') continue;
          const previous = att[prop], had = Object.hasOwn(att, prop);
          att[prop] = structuredClone(value);
          rollback(() => { if (had) att[prop] = previous; else delete att[prop]; });
        }
      }
    }, {op:'demo_data', count, settings:settings.map(s => s.prop)});
    committed = true;
  }
  return {rows, edits, settings, commit};
}
