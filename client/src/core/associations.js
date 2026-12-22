/**
 * @module core/associations
 * @description Association attribute handling for the Relation Builder.
 *
 * Associations model many-to-many (or many-to-one) relationships between entities.
 * Each association attribute stores its linked records in a nested "association relation"
 * with columns: id, entity, [counterpart_attribute], foreign_key.
 *
 * Key concepts:
 * - **Counterparts**: each association defines which target entities (and optionally
 *   which specific association attribute on the target) it links to.
 * - **Display relations**: a derived read-only relation that resolves foreign keys
 *   into human-readable display attributes from the target entity.
 * - **Bidirectional validation**: counterpart associations are checked for symmetry
 *   (A→B must have B→A).
 *
 * Patterns:
 * - Dependency injection via `_deps` / `setAssociationDeps` for access to `all_entities`.
 * - Pure-function style for config accessors; mutation limited to relation building.
 */

import { makeSchemaError } from './schema-validation.js';

let _deps = {};

/**
 * Injects external dependencies required by this module.
 * Currently expects `{ all_entities }` — the global map of entity JSON definitions.
 *
 * @param {Object} deps - Dependencies object.
 * @param {Object} [deps.all_entities] - Map of entity name → entity JSON definition.
 */
export function setAssociationDeps(deps) {
  _deps = deps;
}

/**
 * Returns the global entity map from injected dependencies.
 * Falls back to an empty object if not yet injected.
 *
 * @returns {Object} Map of entity name → entity JSON definition.
 */
function getAllEntities() {
  return _deps.all_entities || {};
}

/**
 * Checks whether an attribute definition is an association kind.
 * An association att has `attribute_kind` as an array containing `'association'`.
 *
 * @param {Object|null|undefined} att - The attribute definition object.
 * @returns {boolean} `true` if the attribute is an association.
 */
export function isAssociationAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('association');
}

/**
 * Retrieves the association sub-config from an attribute definition.
 * If the attribute has an `.association` property, returns it directly;
 * otherwise returns a default config with empty counterparts and filters.
 *
 * @param {Object|null} att - The attribute definition object.
 * @returns {Object|null} The association config object, or `null` if not an association.
 *   Shape: `{ cardinality_min, cardinality_max, counterparts, filters, allow_new, allow_new_fast }`
 */
export function getAssociationConfig(att) {
  if (!isAssociationAtt(att)) return null;
  return att.association || { cardinality_min: 0, cardinality_max: null, counterparts: [], filters: {}, allow_new: false, allow_new_fast: false };
}

/**
 * Validates bidirectional integrity of all association counterparts in a relation.
 *
 * For each association column, checks that:
 * 1. Each counterpart entity exists in `all_entities`.
 * 2. If a specific counterpart attribute is referenced, it exists and is itself an association.
 * 3. The counterpart association points back to the originating relation+attribute (symmetry check).
 *
 * Returns an array of structured schema-validation errors (see core/schema-validation.js)
 * rather than logging — callers (relation-builder init) aggregate and surface them in the UI.
 * This performs validation only — it does not mutate any data.
 *
 * @param {string} relationName - The name of the relation being validated.
 * @param {string[]} columnNames - Ordered list of column names in the relation.
 * @param {Object} columns - Map of column name → attribute definition.
 * @returns {Array<Object>} Array of structured schema-validation error objects (empty when valid)
 */
export function validateAssociationCounterparts(relationName, columnNames, columns) {
  const all_entities = getAllEntities();
  const errors = [];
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
        errors.push(makeSchemaError({
          code: 'assoc_no_entity', relation: relationName, attribute: colName,
          messageKey: 'relation.schema.assoc_no_entity', params: { col: colName },
          message: `Association "${colName}": counterpart has no entity defined.`,
        }));
        continue;
      }
      const cpJson = all_entities[cpEntity];
      if (!cpJson) {
        errors.push(makeSchemaError({
          code: 'assoc_entity_not_found', relation: relationName, attribute: colName,
          messageKey: 'relation.schema.assoc_entity_not_found', params: { col: colName, entity: cpEntity },
          message: `Association "${colName}": counterpart entity "${cpEntity}" not found in all_entities.`,
        }));
        continue;
      }
      if (cpAtt) {
        const cpColDef = cpJson.columns ? cpJson.columns[cpAtt] : undefined;
        if (!cpColDef) {
          errors.push(makeSchemaError({
            code: 'assoc_attr_not_found', relation: relationName, attribute: colName,
            messageKey: 'relation.schema.assoc_attr_not_found', params: { col: colName, attr: cpAtt, entity: cpEntity },
            message: `Association "${colName}": counterpart attribute "${cpAtt}" not found in entity "${cpEntity}".`,
          }));
          continue;
        }
        if (!isAssociationAtt(cpColDef)) {
          errors.push(makeSchemaError({
            code: 'assoc_attr_not_association', relation: relationName, attribute: colName,
            messageKey: 'relation.schema.assoc_attr_not_association', params: { col: colName, attr: cpAtt, entity: cpEntity },
            message: `Association "${colName}": counterpart attribute "${cpAtt}" in entity "${cpEntity}" is not an association.`,
          }));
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
            errors.push(makeSchemaError({
              code: 'assoc_no_backref', relation: relationName, attribute: colName,
              messageKey: 'relation.schema.assoc_no_backref', params: { col: colName, entity: cpEntity, attr: cpAtt, relation: relationName },
              message: `Association "${colName}": counterpart "${cpEntity}.${cpAtt}" does not point back to "${relationName}.${colName}".`,
            }));
          }
        }
      }
    }
  }
  return errors;
}

/**
 * Resolves the column positions of an association relation's tuple by name, so callers
 * never assume a fixed index for the foreign key, entity, or counterpart attribute.
 *
 * Association rows are stored as `[id, entity, foreign_key]` or, when duplicate
 * counterpart entities require disambiguation, `[id, entity, counterpart_attribute,
 * foreign_key]` (see {@link configureAssociationRelation}). This accessor returns the
 * actual indices for whichever shape is in use.
 *
 * @param {Object} assocRelation - The association relation (must have `.columns`).
 * @returns {{id:number, entity:number, counterpartAttribute:number, foreignKey:number}}
 *   Index of each known tuple position; `-1` when a column is absent.
 */
export function getAssociationColumnIndices(assocRelation) {
  const colNames = (assocRelation && assocRelation.columns) ? Object.keys(assocRelation.columns) : [];
  return {
    id: colNames.indexOf('id'),
    entity: colNames.indexOf('entity'),
    counterpartAttribute: colNames.indexOf('counterpart_attribute'),
    foreignKey: colNames.indexOf('foreign_key'),
  };
}

/**
 * Extracts the foreign key from a single association tuple, using the relation's column
 * layout when available and falling back to the last tuple element otherwise.
 *
 * @param {Array} row - An association tuple (row of `assocRelation.items`).
 * @param {Object} [assocRelation] - The owning association relation (for column lookup).
 * @returns {*} The foreign-key value (may be `undefined` for malformed rows).
 */
export function getAssociationForeignKey(row, assocRelation) {
  if (!Array.isArray(row)) return undefined;
  const fkIdx = getAssociationColumnIndices(assocRelation).foreignKey;
  if (fkIdx >= 0) return row[fkIdx];
  return row[row.length - 1];
}

/**
 * Extracts the target entity name from a single association tuple.
 *
 * @param {Array} row - An association tuple (row of `assocRelation.items`).
 * @param {Object} [assocRelation] - The owning association relation (for column lookup).
 * @returns {*} The entity name (may be `undefined` for malformed rows).
 */
export function getAssociationEntity(row, assocRelation) {
  if (!Array.isArray(row)) return undefined;
  const entIdx = getAssociationColumnIndices(assocRelation).entity;
  return entIdx >= 0 ? row[entIdx] : row[1];
}

/**
 * Creates a minimal empty association relation structure.
 * This is the nested relation that stores the linked records for a single
 * association attribute value.
 *
 * Default columns: `id` (auto-id), `entity` (target entity name), `foreign_key` (target row id).
 * Default options disable editing, multicheck, stats, etc.
 *
 * @returns {Object} A fresh association relation JSON object with no items.
 */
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

/**
 * Configures an association relation based on the attribute's counterpart definitions.
 *
 * Handles two structural concerns:
 * 1. **Duplicate entity counterparts**: When the same target entity appears in multiple
 *    counterpart entries (e.g., two different association roles to the same entity),
 *    a `counterpart_attribute` column is added to disambiguate. Existing 3-column rows
 *    are migrated to 4-column format with best-effort counterpart attribute inference.
 * 2. **Column visibility**: Sets `columns_visible` based on whether there is a single
 *    counterpart (hides entity column) or multiple, and whether duplicate entities
 *    require the `counterpart_attribute` column to be shown.
 *
 * Also applies `counterpart_visible_columns` from the attribute if defined.
 *
 * @param {Object} assocRelation - The association relation to configure (mutated in place).
 * @param {Object} att - The parent attribute definition.
 * @returns {Object} The configured association relation (same reference).
 */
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

/**
 * Builds a display-oriented relation from an association relation by resolving
 * foreign keys into human-readable values from the target entities.
 *
 * For each counterpart that defines `counterpart_display_atts`, the function:
 * 1. Collects all unique display attribute names across all counterparts.
 * 2. Creates new columns for each display attribute (typed as `string`).
 * 3. For each association row, looks up the target entity's data, finds the
 *    matching row by foreign key, and extracts the display attribute values.
 *
 * The resulting relation is read-only and carries a `_sourceAssocRelation`
 * back-reference for later synchronization (see `syncAssociationDisplay`).
 *
 * Returns `null` if no counterpart defines display attributes.
 *
 * @param {Object} assocRelation - The source association relation with raw links.
 * @param {Object} att - The parent attribute definition (for counterpart config).
 * @returns {Object|null} A display relation with resolved values, or `null`.
 */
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

/**
 * Synchronizes a nested display relation state with its underlying source
 * association relation after the source has been modified (e.g., rows added/removed).
 *
 * Rebuilds the display relation from scratch via `buildAssociationDisplayRelation`
 * and patches the nested state's items, columns, column names, and column types
 * in place.
 *
 * No-op if the nested state has no `_sourceAssocRelation` back-reference or
 * no `_parentAssociation` context.
 *
 * @param {Object} nestedSt - The nested relation state (display relation instance).
 */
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
      // Live view state is read from uiState (getColumnsVisible), so write the
      // recomputed visibility there. Also mirror it onto the relation's persisted
      // default since the display relation is rebuilt from scratch on every sync.
      if (nestedSt.rel_options) {
        if (!nestedSt.rel_options.uiState) nestedSt.rel_options.uiState = {};
        nestedSt.rel_options.uiState.columns_visible = newDisplay.rel_options.columns_visible;
      }
      if (nestedSt.relation.rel_options) nestedSt.relation.rel_options.columns_visible = newDisplay.rel_options.columns_visible;
    }
    nestedSt.columnNames = Object.keys(newDisplay.columns);
    nestedSt.columnTypes = nestedSt.columnNames.map(n => {
      const c = newDisplay.columns[n];
      return typeof c === 'object' ? (c.kind || 'string') : c;
    });
  }
}

/**
 * Generates the next available ID for a new row in an association relation.
 *
 * Association rows use negative IDs (to distinguish unsaved/local records from
 * server-persisted ones). Returns the smallest existing ID minus 1, or `-1`
 * if the relation is empty.
 *
 * @param {Object} assocRelation - The association relation object.
 * @returns {string} The next ID as a string (e.g., `"-1"`, `"-2"`).
 */
export function getNextAssociationId(assocRelation) {
  if (!assocRelation || !assocRelation.items || assocRelation.items.length === 0) return '-1';
  const ids = assocRelation.items.map(row => parseInt(row[0]) || 0);
  const minId = Math.min(...ids);
  return String(minId <= 0 ? minId - 1 : -1);
}

/**
 * Resolves the column index of the `id` attribute in an entity's column map.
 * Recognizes both the bare `'id'` kind string and an object att flagged as an id
 * (via `kind === 'id'` or `attribute_kind` including `'id'`).
 *
 * @param {Object} entityJson - The entity JSON definition (with `.columns`).
 * @returns {number} The id column index, or `-1` when absent.
 */
export function findEntityIdColIdx(entityJson) {
  if (!entityJson || !entityJson.columns) return -1;
  const colNames = Object.keys(entityJson.columns);
  return colNames.findIndex(n => {
    const ct = entityJson.columns[n];
    return ct === 'id'
      || (ct && typeof ct === 'object'
        && (ct.kind === 'id' || (Array.isArray(ct.attribute_kind) && ct.attribute_kind.includes('id'))));
  });
}

/**
 * Builds a first-class association relation object for a single foreign-key id,
 * matching the shape produced by the main edit form (openAssociationSelect /
 * addAssociationBidirectional): a fresh association relation holding one item
 * `[localId, counterpartEntity, foreignKey]`.
 *
 * Used by the data-import path to turn a picked/typed counterpart id (otherwise
 * stored as a plain string) into a proper association object, so imported links
 * behave and render like associations created through the UI.
 *
 * Counterpart resolution mirrors the edit form for the common single-counterpart
 * case; with multiple counterparts it picks the counterpart entity that actually
 * contains a record with the given id (falling back to the first counterpart),
 * since the import id alone does not carry its entity.
 *
 * @param {Object} att - The association attribute definition.
 * @param {string|number} foreignKeyId - The counterpart record id.
 * @returns {{relation:Object, counterpartName:string, counterpartAttName:(string|null), foreignKey:string}|null}
 *   The built association relation plus counterpart metadata for bidirectional
 *   sync, or `null` when `att` is not an association, has no counterparts, or the
 *   id is empty.
 */
export function buildImportedAssociation(att, foreignKeyId) {
  if (!isAssociationAtt(att)) return null;
  const fk = foreignKeyId == null ? '' : String(foreignKeyId).trim();
  if (fk === '') return null;

  const config = getAssociationConfig(att);
  const counterparts = (config && Array.isArray(config.counterparts)) ? config.counterparts : [];
  if (counterparts.length === 0) return null;

  const all = getAllEntities();
  let chosen;
  if (counterparts.length === 1) {
    chosen = counterparts[0];
  } else {
    chosen = counterparts.find(cp => {
      const name = typeof cp === 'string' ? cp : (cp && cp.counterpart_entity);
      const cpJson = name ? all[name] : null;
      if (!cpJson || !Array.isArray(cpJson.items)) return false;
      const idIdx = findEntityIdColIdx(cpJson);
      if (idIdx < 0) return false;
      return cpJson.items.some(r => String(r[idIdx]) === fk);
    }) || counterparts[0];
  }

  const counterpartName = typeof chosen === 'string' ? chosen : (chosen && chosen.counterpart_entity);
  if (!counterpartName) return null;
  const counterpartAttName = (chosen && typeof chosen === 'object')
    ? (chosen.counterpart_association_att || null)
    : null;

  const assocRelation = createEmptyAssociationRelation();
  const newId = getNextAssociationId(assocRelation);
  assocRelation.items.push([newId, counterpartName, fk]);

  return { relation: assocRelation, counterpartName, counterpartAttName, foreignKey: fk };
}
