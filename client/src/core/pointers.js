let _deps = {};

export function setPointerDeps(deps) {
  _deps = deps;
}

function getAllEntities() {
  return _deps.all_entities || {};
}

export function isPointerAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('pointer');
}

export function getPointerConfig(att) {
  if (!isPointerAtt(att)) return null;
  const cfg = att.pointer || {};
  return { targets: cfg.targets || [], cardinality_min: cfg.cardinality_min ?? 0, cardinality_max: cfg.cardinality_max ?? 1, filters: cfg.filters || {}, allow_new: cfg.allow_new ?? false, allow_new_fast: cfg.allow_new_fast ?? false };
}

export function validatePointerTargets(relationName, columnNames, columns) {
  const all_entities = getAllEntities();
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isPointerAtt(colDef)) continue;
    const cfg = getPointerConfig(colDef);
    if (!cfg || !cfg.targets) continue;
    for (const t of cfg.targets) {
      const targetEntity = t.target_entity;
      if (!targetEntity) {
        console.error(`[Relation "${relationName}"] Pointer "${colName}": target has no entity defined.`);
        continue;
      }
      const targetJson = all_entities[targetEntity];
      if (!targetJson) {
        console.error(`[Relation "${relationName}"] Pointer "${colName}": target entity "${targetEntity}" not found in all_entities.`);
      }
    }
  }
}
