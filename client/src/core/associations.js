let _deps = {};

export function setAssociationDeps(deps) {
  _deps = deps;
}

function getAllEntities() {
  return _deps.all_entities || {};
}

export function isAssociationAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('association');
}

export function getAssociationConfig(att) {
  if (!isAssociationAtt(att)) return null;
  return att.association || { cardinality_min: 0, cardinality_max: null, counterparts: [], filters: {}, allow_new: false, allow_new_fast: false };
}

export function validateAssociationCounterparts(relationName, columnNames, columns) {
  const all_entities = getAllEntities();
  for (let i = 0; i < columnNames.length; i++) {
    const colName = columnNames[i];
    const colDef = columns[colName];
    if (!colDef || typeof colDef !== 'object') continue;
    if (!isAssociationAtt(colDef)) continue;
    const cfg = getAssociationConfig(colDef);
    if (!cfg || !cfg.counterparts) continue;
    for (const cp of cfg.counterparts) {
      const cpEntity = typeof cp === 'string' ? cp : cp.counterpart_entity;
      const cpAtt = typeof cp === 'string' ? null : cp.counterpart_association_att;
      if (!cpEntity) {
        console.error(`[Relation "${relationName}"] Association "${colName}": counterpart has no entity defined.`);
        continue;
      }
      const cpJson = all_entities[cpEntity];
      if (!cpJson) {
        console.error(`[Relation "${relationName}"] Association "${colName}": counterpart entity "${cpEntity}" not found in all_entities.`);
        continue;
      }
      if (cpAtt) {
        const cpColDef = cpJson.columns ? cpJson.columns[cpAtt] : undefined;
        if (!cpColDef) {
          console.error(`[Relation "${relationName}"] Association "${colName}": counterpart attribute "${cpAtt}" not found in entity "${cpEntity}".`);
          continue;
        }
        if (!isAssociationAtt(cpColDef)) {
          console.error(`[Relation "${relationName}"] Association "${colName}": counterpart attribute "${cpAtt}" in entity "${cpEntity}" is not an association.`);
          continue;
        }
        const cpCfg = getAssociationConfig(cpColDef);
        if (cpCfg && cpCfg.counterparts) {
          const pointsBack = cpCfg.counterparts.some(back => {
            const backEntity = typeof back === 'string' ? back : back.counterpart_entity;
            const backAtt = typeof back === 'string' ? null : back.counterpart_association_att;
            return backEntity === relationName && (!backAtt || backAtt === colName);
          });
          if (!pointsBack) {
            console.error(`[Relation "${relationName}"] Association "${colName}": counterpart "${cpEntity}.${cpAtt}" does not point back to "${relationName}.${colName}".`);
          }
        }
      }
    }
  }
}

export function createEmptyAssociationRelation() {
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: {
      editable: false,
      show_multicheck: false,
      show_natural_order: false,
      show_id: true,
      show_column_kind: false,
      show_stats: false,
      cardinality_min: 0,
      cardinality_max: null,
      general_view_options: [],
      general_always_visible_options: [],
      general_line_options: [],
      general_multi_options: []
    },
    items: []
  };
}

export function configureAssociationRelation(assocRelation, att) {
  if (!att || !isAssociationAtt(att)) return assocRelation;
  const cfg = getAssociationConfig(att);
  if (!cfg || !cfg.counterparts || cfg.counterparts.length === 0) return assocRelation;

  const counterparts = cfg.counterparts;
  const entityCounts = {};
  for (const cp of counterparts) {
    const entity = typeof cp === 'string' ? cp : cp.counterpart_entity;
    entityCounts[entity] = (entityCounts[entity] || 0) + 1;
  }
  const hasDuplicateEntities = Object.values(entityCounts).some(c => c > 1);
  const singleCounterpart = counterparts.length === 1;

  if (hasDuplicateEntities && !assocRelation.columns.counterpart_attribute) {
    const oldColumns = { ...assocRelation.columns };
    assocRelation.columns = { id: 'id', entity: 'string', counterpart_attribute: 'string', foreign_key: 'string' };
    if (assocRelation.items) {
      const colKeys = Object.keys(oldColumns);
      const hasExistingCpAttr = colKeys.includes('counterpart_attribute');
      if (!hasExistingCpAttr) {
        const usedCps = {};
        assocRelation.items = assocRelation.items.map(row => {
          if (row.length === 3) {
            const entity = row[1];
            const fk = row[2];
            const matchingCps = counterparts.filter(cp => {
              const cpEntity = typeof cp === 'string' ? cp : cp.counterpart_entity;
              return cpEntity === entity;
            });
            let cpAtt = '';
            if (matchingCps.length === 1) {
              cpAtt = typeof matchingCps[0] !== 'string' ? matchingCps[0].counterpart_association_att || '' : '';
            } else if (matchingCps.length > 1) {
              const key = `${entity}:${fk}`;
              const idx = usedCps[key] || 0;
              const cp = matchingCps[Math.min(idx, matchingCps.length - 1)];
              cpAtt = typeof cp !== 'string' ? cp.counterpart_association_att || '' : '';
              usedCps[key] = idx + 1;
            }
            return [row[0], entity, cpAtt, fk];
          }
          return row;
        });
      }
    }
  }

  const visibleColumns = att.counterpart_visible_columns;
  if (visibleColumns && Array.isArray(visibleColumns) && visibleColumns.length > 0) {
    const cv = {};
    for (const col of visibleColumns) {
      if (col in assocRelation.columns) {
        cv[col] = 0;
      }
    }
    if (!assocRelation.rel_options) assocRelation.rel_options = {};
    assocRelation.rel_options.columns_visible = cv;
  } else if (!assocRelation.rel_options?.columns_visible) {
    const cv = {};
    if (!singleCounterpart) {
      cv.entity = 0;
    }
    if (hasDuplicateEntities) {
      cv.counterpart_attribute = 0;
    }
    cv.foreign_key = 0;
    if (!assocRelation.rel_options) assocRelation.rel_options = {};
    assocRelation.rel_options.columns_visible = cv;
  }

  return assocRelation;
}

export function buildAssociationDisplayRelation(assocRelation, att) {
  const all_entities = getAllEntities();
  const cfg = getAssociationConfig(att);
  if (!cfg || !cfg.counterparts || cfg.counterparts.length === 0) return null;

  const counterparts = cfg.counterparts;
  const hasDisplayAtts = counterparts.some(cp =>
    typeof cp === 'object' && Array.isArray(cp.counterpart_display_atts) && cp.counterpart_display_atts.length > 0
  );
  if (!hasDisplayAtts) return null;

  const allDisplayAtts = new Set();
  const singleCounterpart = counterparts.length === 1;
  for (const cp of counterparts) {
    if (typeof cp === 'object' && Array.isArray(cp.counterpart_display_atts)) {
      cp.counterpart_display_atts.forEach(a => allDisplayAtts.add(a));
    }
  }

  const displayColumns = { id: 'id' };
  if (!singleCounterpart) displayColumns.entity = 'string';
  displayColumns.foreign_key = 'string';
  for (const attName of allDisplayAtts) {
    displayColumns[attName] = 'string';
  }

  const displayItems = [];
  const srcItems = assocRelation.items || [];
  const srcColNames = Object.keys(assocRelation.columns);
  const srcEntityIdx = srcColNames.indexOf('entity');
  const srcFkIdx = srcColNames.indexOf('foreign_key');
  for (const row of srcItems) {
    const srcId = row[0];
    const entity = srcEntityIdx >= 0 ? row[srcEntityIdx] : row[1];
    const fk = srcFkIdx >= 0 ? row[srcFkIdx] : row[2];

    const displayRow = [srcId];
    if (!singleCounterpart) displayRow.push(entity);
    displayRow.push(fk);

    const cpJson = all_entities[entity];
    const resolvedVals = {};
    if (cpJson && cpJson.columns && cpJson.items) {
      const cpColNames = Object.keys(cpJson.columns);
      const cpIdColIdx = cpColNames.findIndex(n => {
        const t = cpJson.columns[n];
        return t === 'id' || (typeof t === 'object' && t !== null && t.kind === 'id');
      });
      const targetRow = cpIdColIdx >= 0 ? cpJson.items.find(r => String(r[cpIdColIdx]) === String(fk)) : null;
      if (targetRow) {
        for (const attName of allDisplayAtts) {
          const idx = cpColNames.indexOf(attName);
          if (idx >= 0 && targetRow[idx] != null) {
            resolvedVals[attName] = String(targetRow[idx]);
          }
        }
      }
    }

    for (const attName of allDisplayAtts) {
      displayRow.push(resolvedVals[attName] || '');
    }
    displayItems.push(displayRow);
  }

  const displayRelation = {
    pot: 'relation',
    guid: assocRelation.guid || '',
    name: assocRelation.name || '',
    columns: displayColumns,
    rel_options: {
      ...(assocRelation.rel_options || {}),
      editable: false,
      show_id: false
    },
    options: assocRelation.options || {},
    items: displayItems,
    _sourceAssocRelation: assocRelation
  };

  const cv = {};
  if (!singleCounterpart) cv.entity = 0;
  cv.foreign_key = 0;
  for (const attName of allDisplayAtts) {
    cv[attName] = 0;
  }
  displayRelation.rel_options.columns_visible = cv;

  return displayRelation;
}

export function syncAssociationDisplay(nestedSt) {
  if (!nestedSt || !nestedSt.relation || !nestedSt.relation._sourceAssocRelation) return;
  const srcRelation = nestedSt.relation._sourceAssocRelation;
  const pa = nestedSt._parentAssociation;
  if (!pa) return;
  const att = pa.att;
  const newDisplay = buildAssociationDisplayRelation(srcRelation, att);
  if (newDisplay) {
    nestedSt.relation.items = newDisplay.items;
    nestedSt.relation.columns = newDisplay.columns;
    if (newDisplay.rel_options.columns_visible) {
      if (nestedSt.rel_options) nestedSt.rel_options.columns_visible = newDisplay.rel_options.columns_visible;
      if (nestedSt.relation.rel_options) nestedSt.relation.rel_options.columns_visible = newDisplay.rel_options.columns_visible;
    }
    nestedSt.columnNames = Object.keys(newDisplay.columns);
    nestedSt.columnTypes = nestedSt.columnNames.map(n => {
      const c = newDisplay.columns[n];
      return typeof c === 'object' ? (c.kind || 'string') : c;
    });
  }
}

export function getNextAssociationId(assocRelation) {
  if (!assocRelation || !assocRelation.items || assocRelation.items.length === 0) return '-1';
  const ids = assocRelation.items.map(row => parseInt(row[0]) || 0);
  const minId = Math.min(...ids);
  return String(minId <= 0 ? minId - 1 : -1);
}
