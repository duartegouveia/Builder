/**
 * @module inheritance
 * @description Is_a/can_be inheritance engine for the relation builder.
 *
 * Implements a single-inheritance chain (is_a) with mixin support (can_be).
 * Entities can declare a parent via an `is_a` column whose `default_value` points
 * to the parent entity name. The module resolves inheritance chains, cascades
 * record creation/deletion across the hierarchy, and provides UI for specialization
 * and mixin management.
 *
 * Key patterns:
 * - **Dependency injection via `_deps`**: All external functions (entity access,
 *   GUID generation, rendering, toasts) are injected through `setInheritanceDeps`.
 * - **Visited-set cycle protection**: Chain traversal uses `Set` to prevent infinite
 *   loops in circular is_a references.
 * - **Instance identity via `_instance_id`**: A shared GUID links rows across
 *   multiple entity tables that represent the same real-world instance.
 *
 * Potential issues:
 * - `getRelOptions` falls back to `st.relation?.rel_options` but not all callers
 *   guarantee `st.relation` exists — could silently return null.
 * - `cascadeUpCreate` mutates `record` in-place (setting `_instance_id`), which
 *   may surprise callers expecting immutability.
 * - `resolveInstanceData` merges all columns by name across entities; if two
 *   unrelated entities share column names, data can collide silently.
 * - `buildSectionedForm` creates DOM sections but never populates `body` with
 *   actual field inputs — the `mode` parameter is accepted but unused. The caller
 *   must fill the section bodies after receiving the container.
 * - `cascadeDownCreate` does not propagate field values from the source row to
 *   newly created child rows (only sets id, _instance_id, _active_types).
 */

let _deps = {};

/**
 * @function setInheritanceDeps
 * @description Injects external dependencies used by this module.
 * Must be called before any other function in this module.
 * @param {Object} deps - Dependency map with keys: all_entities, getAtt,
 *   resolveColumnKind, generateGuid, getNextNegativeId, showToast, renderTable
 */
export function setInheritanceDeps(deps) {
  _deps = deps;
}

/**
 * @function getAllEntities
 * @description Returns the full entity registry from injected deps.
 * @returns {Object} Map of entity name → entity state
 */
function getAllEntities() { return _deps.all_entities || {}; }

/**
 * @function getAtt
 * @description Retrieves an attribute definition by column index from a relation state.
 * @param {Object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {Object|null} Attribute definition or null
 */
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }

/**
 * @function resolveColumnKind
 * @description Resolves the effective kind string for a column value/definition.
 * @param {*} colValue - Column definition or value
 * @returns {string} Resolved kind, defaults to 'string'
 */
function resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }

/**
 * @function generateGuid
 * @description Generates a new GUID for instance identity.
 * Falls back to `crypto.randomUUID()` if deps not injected.
 * @returns {string} A new unique identifier
 */
function generateGuid() { return _deps.generateGuid ? _deps.generateGuid() : crypto.randomUUID(); }

/**
 * @function getNextNegativeId
 * @description Generates a temporary negative ID for new rows (before server persistence).
 * Falls back to negated timestamp if deps not injected.
 * @returns {string} A negative numeric string ID
 */
function getNextNegativeId() { return _deps.getNextNegativeId ? _deps.getNextNegativeId() : String(-Date.now()); }

/**
 * @function showToast
 * @description Displays a toast notification via injected dependency.
 * @param {string} msg - Message text
 * @param {string} type - Toast type (e.g., 'success', 'warning', 'info')
 */
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }

/**
 * @function renderTable
 * @description Triggers a full table re-render via injected dependency.
 * @param {Object} st - Relation state to render
 */
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }

/**
 * @function t
 * @description Translation shortcut. Uses `window.t` if available, otherwise returns key as-is.
 * @param {string} k - Translation key
 * @returns {string} Translated string
 */
function t(k) { return (window.t || function(x) { return x; })(k); }

/**
 * @function tf
 * @description Parameterized translation shortcut. Uses `window.tf` if available.
 * @param {string} k - Translation key
 * @param {Object} v - Interpolation values
 * @returns {string} Translated string with interpolated values
 */
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }

/**
 * @function getEntityState
 * @description Looks up an entity's state object by name from the global entity registry.
 * @param {string} entityName - Entity name to look up
 * @returns {Object|null} Entity state or null if not found
 */
function getEntityState(entityName) {
  const all = getAllEntities();
  return all[entityName] || null;
}

/**
 * @function getRelOptions
 * @description Retrieves the `rel_options` configuration for a named entity.
 * Checks both `st.rel_options` and `st.relation.rel_options` for compatibility
 * with different state shapes.
 * @param {string} entityName - Entity name
 * @returns {Object|null} Relation options or null
 */
function getRelOptions(entityName) {
  const st = getEntityState(entityName);
  if (!st) return null;
  return st.rel_options || st.relation?.rel_options || null;
}

/**
 * @function getIsAChain
 * @description Resolves the full is_a inheritance chain for an entity, walking upward
 * from the entity to its ultimate ancestor. Uses a visited set to prevent infinite
 * loops from circular references.
 *
 * Algorithm: Starting from `entityName`, repeatedly looks up the `is_a` column's
 * `default_value` to find the parent entity, continuing until no parent is found
 * or a cycle is detected.
 *
 * @param {string} entityName - Starting entity name
 * @returns {string[]} Ordered array of ancestor entity names (immediate parent first)
 *
 * @note The `is_a` column name is configurable via `rel_options.is_a_column`, defaulting to 'is_a'.
 * @issue If the `is_a` column exists but has no `default_value` and is a plain string,
 *   it uses the string value directly — this could match unintended column definitions.
 */
export function getIsAChain(entityName) {
  const visited = new Set();
  const chain = [];
  let current = entityName;
  while (current && !visited.has(current)) {
    visited.add(current);
    const ro = getRelOptions(current);
    if (!ro || !ro.show_is_a) break;
    const isACol = ro.is_a_column || 'is_a';
    const st = getEntityState(current);
    if (!st) break;
    const cols = st.relation ? st.relation.columns : st.columns;
    if (!cols) break;
    const colNames = Object.keys(cols);
    const isAIdx = colNames.indexOf(isACol);
    if (isAIdx === -1) break;
    const colDef = cols[isACol];
    let parentEntity = null;
    if (typeof colDef === 'object' && colDef !== null && colDef.default_value) {
      parentEntity = colDef.default_value;
    } else if (typeof colDef === 'string') {
      parentEntity = colDef;
    }
    if (!parentEntity || parentEntity === current) break;
    chain.push(parentEntity);
    current = parentEntity;
  }
  return chain;
}

/**
 * @function getCanBeChildren
 * @description Finds all entities that declare `entityName` as their is_a parent.
 * Scans all registered entities and checks their `is_a` column's `default_value`.
 *
 * @param {string} entityName - Parent entity name to find children of
 * @returns {string[]} Array of child entity names
 *
 * @note Only considers entities with `show_is_a` enabled in their rel_options.
 *   Entities that use a plain string column definition (not object) are not matched
 *   here, unlike `getIsAChain` which handles both — potential inconsistency.
 */
export function getCanBeChildren(entityName) {
  const all = getAllEntities();
  const children = [];
  for (const [name, st] of Object.entries(all)) {
    if (name === entityName) continue;
    const ro = st.rel_options || (st.relation && st.relation.rel_options);
    if (!ro || !ro.show_is_a) continue;
    const cols = st.relation ? st.relation.columns : st.columns;
    if (!cols) continue;
    const isACol = ro.is_a_column || 'is_a';
    const colDef = cols[isACol];
    let parentRef = null;
    if (typeof colDef === 'object' && colDef !== null && colDef.default_value) {
      parentRef = colDef.default_value;
    }
    if (parentRef === entityName) {
      children.push(name);
    }
  }
  return children;
}

/**
 * @function getCanBeTree
 * @description Builds a recursive tree structure of all entities that can specialize
 * from `entityName`, using depth-first traversal. Uses a visited set to prevent
 * infinite recursion from circular can_be references.
 *
 * @param {string} entityName - Root entity name
 * @returns {Object|null} Tree node: `{ name: string, children: TreeNode[] }`, or null if already visited
 */
export function getCanBeTree(entityName) {
  const visited = new Set();
  function buildTree(name) {
    if (visited.has(name)) return null;
    visited.add(name);
    const children = getCanBeChildren(name);
    const node = { name, children: [] };
    for (const child of children) {
      const childNode = buildTree(child);
      if (childNode) node.children.push(childNode);
    }
    return node;
  }
  return buildTree(entityName);
}

/**
 * @function getInheritedColumns
 * @description Collects all columns from ancestor entities in the is_a chain.
 * Returns column definitions with their source entity name and index,
 * allowing the caller to merge inherited fields into the current entity's form.
 *
 * @param {string} entityName - Entity whose inherited columns to retrieve
 * @returns {Array<{name: string, colDef: *, sourceEntity: string, colIdx: number}>}
 *   Ordered array of inherited column descriptors (nearest parent's columns first)
 *
 * @issue Column indices (`colIdx`) are relative to each parent entity, not the
 *   current entity — callers must be aware they cannot use these indices directly
 *   against the current entity's items.
 */
export function getInheritedColumns(entityName) {
  const chain = getIsAChain(entityName);
  const result = [];
  for (const parentName of chain) {
    const st = getEntityState(parentName);
    if (!st) continue;
    const cols = st.relation ? st.relation.columns : st.columns;
    if (!cols) continue;
    const colNames = Object.keys(cols);
    for (let i = 0; i < colNames.length; i++) {
      result.push({
        name: colNames[i],
        colDef: cols[colNames[i]],
        sourceEntity: parentName,
        colIdx: i
      });
    }
  }
  return result;
}

/**
 * @function cascadeUpCreate
 * @description When creating a record in a child entity, cascades the creation upward
 * through the is_a chain, creating corresponding rows in each ancestor entity.
 * All cascaded rows share the same `_instance_id` to link them as one logical instance.
 *
 * Algorithm:
 * 1. Generates a shared `_instance_id` GUID
 * 2. Sets it on the current record (mutates `record` in-place)
 * 3. For each ancestor: creates a new row, copies matching column values by name,
 *    assigns the shared `_instance_id` and a new negative `id`
 *
 * @param {Object} st - Current entity's relation state
 * @param {Array} record - The row being created (mutated: `_instance_id` is set)
 * @param {string} entityName - Current entity name
 * @returns {{instanceId: string|null, created: number}} The shared instance ID and count of cascaded rows
 *
 * @issue Mutates `record` in-place by setting `_instance_id`, which may surprise callers.
 * @issue Copies values by column name matching — if parent has same-named columns with
 *   different semantics, incorrect data may be propagated.
 */
export function cascadeUpCreate(st, record, entityName) {
  const chain = getIsAChain(entityName);
  if (chain.length === 0) return { instanceId: null, created: 0 };

  const instanceId = generateGuid();
  let created = 0;

  const currentCols = st.relation ? st.relation.columns : st.columns;
  const currentColNames = Object.keys(currentCols || {});

  const instanceIdIdx = currentColNames.indexOf('_instance_id');
  if (instanceIdIdx !== -1 && record[instanceIdIdx] !== undefined) {
    record[instanceIdIdx] = instanceId;
  }

  for (const parentName of chain) {
    const parentSt = getEntityState(parentName);
    if (!parentSt) continue;
    const parentRel = parentSt.relation || parentSt;
    if (!parentRel || !parentRel.columns) continue;
    const parentColNames = Object.keys(parentRel.columns);
    const parentRow = new Array(parentColNames.length).fill(null);

    const idIdx = parentColNames.indexOf('id');
    if (idIdx !== -1) {
      parentRow[idIdx] = getNextNegativeId();
    }

    const piIdx = parentColNames.indexOf('_instance_id');
    if (piIdx !== -1) {
      parentRow[piIdx] = instanceId;
    }

    for (let i = 0; i < currentColNames.length; i++) {
      const colName = currentColNames[i];
      const parentIdx = parentColNames.indexOf(colName);
      if (parentIdx !== -1 && colName !== 'id' && colName !== '_instance_id') {
        if (record[i] !== null && record[i] !== undefined) {
          parentRow[parentIdx] = record[i];
        }
      }
    }

    if (!parentRel.items) parentRel.items = [];
    parentRel.items.push(parentRow);
    created++;
  }

  return { instanceId, created };
}

/**
 * @function cascadeUpDelete
 * @description Removes all rows across all entities that share the given `_instance_id`.
 * Used when deleting a record to clean up inherited/mixin rows.
 *
 * @param {Object} st - Current entity's relation state (unused but kept for API consistency)
 * @param {string} instanceId - The shared instance identifier to delete
 * @returns {number} Total number of rows removed across all entities
 *
 * @note Scans ALL registered entities, not just the is_a chain — this also removes
 *   mixin rows, which is intentional for full cleanup.
 */
export function cascadeUpDelete(st, instanceId) {
  if (!instanceId) return 0;
  const all = getAllEntities();
  let removed = 0;
  for (const [name, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.columns || !rel.items) continue;
    const colNames = Object.keys(rel.columns);
    const iiIdx = colNames.indexOf('_instance_id');
    if (iiIdx === -1) continue;
    const before = rel.items.length;
    rel.items = rel.items.filter(row => row[iiIdx] !== instanceId);
    removed += (before - rel.items.length);
  }
  return removed;
}

/**
 * @function cascadeDownCreate
 * @description Creates rows in child entities along a downward path from `sourceEntity`
 * to `targetEntity` in the can_be tree. Used when specializing a record into a
 * more specific type.
 *
 * Algorithm:
 * 1. Finds the path from source to target using `findPathDown`
 * 2. For each entity along the path (excluding the source), creates a new row
 *    with the shared `_instance_id`
 * 3. Skips entities where a row with that `_instance_id` already exists
 *
 * @param {Object} st - Current entity's relation state
 * @param {string} instanceId - Shared instance identifier
 * @param {string} sourceEntity - Starting entity in the hierarchy
 * @param {string} targetEntity - Target specialization entity
 * @returns {number} Number of rows created
 *
 * @issue Does not propagate field values from the source row to child rows —
 *   only sets id, _instance_id, and _active_types. Shared columns remain null.
 */
export function cascadeDownCreate(st, instanceId, sourceEntity, targetEntity) {
  const path = findPathDown(sourceEntity, targetEntity);
  if (!path || path.length <= 1) return 0;

  let created = 0;
  for (let i = 1; i < path.length; i++) {
    const entityName = path[i];
    const entitySt = getEntityState(entityName);
    if (!entitySt) continue;
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.columns) continue;
    const colNames = Object.keys(rel.columns);

    const iiIdx = colNames.indexOf('_instance_id');
    if (iiIdx !== -1) {
      const existing = (rel.items || []).find(row => row[iiIdx] === instanceId);
      if (existing) continue;
    }

    const newRow = new Array(colNames.length).fill(null);
    const idIdx = colNames.indexOf('id');
    if (idIdx !== -1) newRow[idIdx] = getNextNegativeId();
    if (iiIdx !== -1) newRow[iiIdx] = instanceId;

    const atIdx = colNames.indexOf('_active_types');
    if (atIdx !== -1) {
      newRow[atIdx] = [entityName];
    }

    if (!rel.items) rel.items = [];
    rel.items.push(newRow);
    created++;
  }
  return created;
}

/**
 * @function findPathDown
 * @description Finds the path from `fromEntity` to `toEntity` in the can_be tree
 * using depth-first search. Returns the ordered list of entity names from root
 * to target, or null if no path exists.
 *
 * @param {string} fromEntity - Starting entity
 * @param {string} toEntity - Target entity
 * @returns {string[]|null} Ordered path array or null if unreachable
 */
function findPathDown(fromEntity, toEntity) {
  const tree = getCanBeTree(fromEntity);
  if (!tree) return null;
  function dfs(node, path) {
    const current = [...path, node.name];
    if (node.name === toEntity) return current;
    for (const child of node.children) {
      const result = dfs(child, current);
      if (result) return result;
    }
    return null;
  }
  return dfs(tree, []);
}

/**
 * @function resolveInstanceData
 * @description Merges all column data for a given `_instance_id` across all entities.
 * Produces a unified view of the instance by collecting non-null values from every
 * entity table where a row with the matching `_instance_id` exists.
 *
 * @param {string} instanceId - The shared instance identifier
 * @returns {Object} Map of column name → `{ value: *, entity: string }`.
 *   For duplicate column names across entities, the last non-null value wins
 *   (except `id` which is only overwritten if not yet set).
 *
 * @issue The deduplication logic `colNames[i] !== 'id'` in the condition
 *   `!merged[colNames[i]] || colNames[i] !== 'id'` is equivalent to: always overwrite
 *   non-id columns, and overwrite id only if not yet set. This means the `id` from
 *   the first entity with data wins, while other columns take the last entity's value.
 *   This asymmetry may be intentional but is not obvious.
 */
export function resolveInstanceData(instanceId) {
  if (!instanceId) return {};
  const all = getAllEntities();
  const merged = {};
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.columns || !rel.items) continue;
    const colNames = Object.keys(rel.columns);
    const iiIdx = colNames.indexOf('_instance_id');
    if (iiIdx === -1) continue;
    const row = rel.items.find(r => r[iiIdx] === instanceId);
    if (!row) continue;
    for (let i = 0; i < colNames.length; i++) {
      if (row[i] !== null && row[i] !== undefined) {
        if (!merged[colNames[i]] || colNames[i] !== 'id') {
          merged[colNames[i]] = { value: row[i], entity: entityName };
        }
      }
    }
  }
  return merged;
}

/**
 * @function getActiveTypes
 * @description Returns the list of entity names where a row with the given
 * `_instance_id` exists. Represents all the "types" this instance currently
 * participates in (both inherited and mixin types).
 *
 * @param {string} instanceId - The shared instance identifier
 * @returns {string[]} Array of entity names containing this instance
 */
export function getActiveTypes(instanceId) {
  if (!instanceId) return [];
  const all = getAllEntities();
  const types = [];
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.columns || !rel.items) continue;
    const colNames = Object.keys(rel.columns);
    const iiIdx = colNames.indexOf('_instance_id');
    if (iiIdx === -1) continue;
    const row = rel.items.find(r => r[iiIdx] === instanceId);
    if (row) types.push(entityName);
  }
  return types;
}

/**
 * @function addMixinType
 * @description Adds a mixin type to an instance by creating a new row in the
 * target entity's table with the shared `_instance_id`. If the instance already
 * has a row in that entity, no action is taken (duplicate prevention).
 *
 * @param {string} instanceId - The shared instance identifier
 * @param {string} targetEntity - Entity to add as a mixin type
 * @returns {number} 1 if a row was created, 0 if already exists or entity not found
 */
export function addMixinType(instanceId, targetEntity) {
  const entitySt = getEntityState(targetEntity);
  if (!entitySt) return 0;
  const rel = entitySt.relation || entitySt;
  if (!rel || !rel.columns) return 0;
  const colNames = Object.keys(rel.columns);

  const iiIdx = colNames.indexOf('_instance_id');
  if (iiIdx !== -1) {
    const existing = (rel.items || []).find(row => row[iiIdx] === instanceId);
    if (existing) return 0;
  }

  const newRow = new Array(colNames.length).fill(null);
  const idIdx = colNames.indexOf('id');
  if (idIdx !== -1) newRow[idIdx] = getNextNegativeId();
  if (iiIdx !== -1) newRow[iiIdx] = instanceId;

  if (!rel.items) rel.items = [];
  rel.items.push(newRow);
  return 1;
}

/**
 * @function removeMixinType
 * @description Removes a mixin type from an instance by deleting the row with
 * the matching `_instance_id` from the specified entity's table.
 *
 * @param {string} instanceId - The shared instance identifier
 * @param {string} entityName - Entity to remove as a mixin type
 * @returns {boolean} true if a row was removed, false otherwise
 */
export function removeMixinType(instanceId, entityName) {
  const entitySt = getEntityState(entityName);
  if (!entitySt) return false;
  const rel = entitySt.relation || entitySt;
  if (!rel || !rel.columns || !rel.items) return false;
  const colNames = Object.keys(rel.columns);
  const iiIdx = colNames.indexOf('_instance_id');
  if (iiIdx === -1) return false;
  const before = rel.items.length;
  rel.items = rel.items.filter(row => row[iiIdx] !== instanceId);
  return rel.items.length < before;
}

/**
 * @function getEntityFieldsBySection
 * @description Organizes an instance's fields into sections by source entity,
 * separating inherited chain fields from mixin fields. Used to build sectioned
 * forms that group fields by their originating entity.
 *
 * Algorithm:
 * 1. Resolves the is_a chain and reverses it (root ancestor first)
 * 2. Appends the current entity to get the full chain
 * 3. For each entity in the chain, collects non-system fields (excluding id, _instance_id, _active_types)
 * 4. Then collects fields from any active mixin types not in the chain
 *
 * @param {string} instanceId - The shared instance identifier
 * @param {string} currentEntity - The current entity name
 * @returns {Array<{entity: string, fields: string[], columns: Object, isMixin: boolean, count: number}>}
 *   Ordered array of sections, chain sections first, then mixin sections
 *
 * @note The `chain.reverse()` call mutates the array returned by `getIsAChain`.
 *   This is safe since `getIsAChain` creates a new array each time.
 */
export function getEntityFieldsBySection(instanceId, currentEntity) {
  const chain = getIsAChain(currentEntity);
  const sections = [];

  const fullChain = [...chain.reverse(), currentEntity];

  for (const entityName of fullChain) {
    const entitySt = getEntityState(entityName);
    if (!entitySt) continue;
    const cols = entitySt.relation ? entitySt.relation.columns : (entitySt.columns || {});
    const colNames = Object.keys(cols);
    const fields = colNames.filter(n => n !== 'id' && n !== '_instance_id' && n !== '_active_types');
    if (fields.length > 0) {
      sections.push({
        entity: entityName,
        fields: fields,
        columns: cols,
        isMixin: false,
        count: fields.length
      });
    }
  }

  const activeTypes = getActiveTypes(instanceId);
  const chainSet = new Set(fullChain);
  for (const typeName of activeTypes) {
    if (chainSet.has(typeName)) continue;
    const entitySt = getEntityState(typeName);
    if (!entitySt) continue;
    const cols = entitySt.relation ? entitySt.relation.columns : (entitySt.columns || {});
    const colNames = Object.keys(cols);
    const fields = colNames.filter(n => n !== 'id' && n !== '_instance_id' && n !== '_active_types');
    if (fields.length > 0) {
      sections.push({
        entity: typeName,
        fields: fields,
        columns: cols,
        isMixin: true,
        count: fields.length
      });
    }
  }

  return sections;
}

/**
 * @function showSpecializeDialog
 * @description Opens a modal dialog allowing the user to specialize a record into
 * a more specific type within the can_be hierarchy. Renders the can_be tree as
 * a clickable tree structure, and on confirmation calls `cascadeDownCreate` to
 * create rows in the selected child entities.
 *
 * UI pattern: Creates a fixed overlay with a centered dialog, tree node selection,
 * and confirm/cancel buttons. Already-active types are shown with a checkmark
 * and reduced opacity.
 *
 * @param {Object} st - Current entity's relation state
 * @param {number} rowIdx - Index of the row to specialize in `st.relation.items`
 *
 * @note If the row has no `_instance_id`, one is generated on confirmation and
 *   set on the row in-place.
 */
export function showSpecializeDialog(st, rowIdx) {
  const entityName = st.entityName || st.relation?.name || '';
  if (!entityName) {
    showToast('No entity name found', 'warning');
    return;
  }

  const tree = getCanBeTree(entityName);
  if (!tree || tree.children.length === 0) {
    showToast(t('relation.is_a.no_can_be'), 'info');
    return;
  }

  const row = st.relation.items[rowIdx];
  if (!row) return;

  const colNames = Object.keys(st.relation.columns);
  const iiIdx = colNames.indexOf('_instance_id');
  const instanceId = iiIdx !== -1 ? row[iiIdx] : null;

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:400px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 12px 0;';
  title.textContent = t('relation.is_a.specialize_title');
  dialog.appendChild(title);

  const desc = document.createElement('p');
  desc.style.cssText = 'margin:0 0 12px 0;color:var(--text-muted,#666);';
  desc.textContent = t('relation.is_a.specialize_select');
  dialog.appendChild(desc);

  let selectedEntity = null;

  /**
   * @function renderTreeNode
   * @description Recursively renders a can_be tree node as a clickable DOM element.
   * Depth controls indentation. Already-active types are visually dimmed.
   * @param {Object} node - Tree node `{ name, children }`
   * @param {number} depth - Current depth (0 = root, skipped in rendering)
   * @returns {HTMLElement} Container div with the node and its children
   */
  function renderTreeNode(node, depth) {
    const container = document.createElement('div');
    if (depth > 0) {
      const item = document.createElement('div');
      item.style.cssText = `padding:6px 8px;margin:2px 0;border-radius:4px;cursor:pointer;padding-left:${depth * 20}px;border:1px solid transparent;`;
      item.textContent = (depth > 1 ? '└ ' : '') + node.name;

      const activeTypes = instanceId ? getActiveTypes(instanceId) : [];
      if (activeTypes.includes(node.name)) {
        item.textContent += ' ✓';
        item.style.opacity = '0.6';
      }

      item.addEventListener('click', () => {
        dialog.querySelectorAll('.tree-selected').forEach(el => {
          el.classList.remove('tree-selected');
          el.style.background = '';
          el.style.borderColor = 'transparent';
        });
        item.classList.add('tree-selected');
        item.style.background = 'var(--surface-subtle,#f0f0f0)';
        item.style.borderColor = 'var(--border-strong,#ccc)';
        selectedEntity = node.name;
      });
      container.appendChild(item);
    }
    for (const child of node.children) {
      container.appendChild(renderTreeNode(child, depth + 1));
    }
    return container;
  }

  dialog.appendChild(renderTreeNode(tree, 0));

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn-cancel';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'btn-confirm';
  confirmBtn.textContent = t('relation.is_a.specialize');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.addEventListener('click', () => {
    if (!selectedEntity) return;

    let effInstanceId = instanceId;
    if (!effInstanceId) {
      effInstanceId = generateGuid();
      if (iiIdx !== -1) row[iiIdx] = effInstanceId;
    }

    const created = cascadeDownCreate(st, effInstanceId, entityName, selectedEntity);
    overlay.remove();
    showToast(tf('relation.is_a.cascade_created', { count: created }), 'success');
    renderTable(st);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

/**
 * @function showSpecializeDialogForInstance
 * @description Opens a modal dialog for adding a mixin type to an existing instance.
 * Similar to `showSpecializeDialog` but operates on an `_instance_id` directly
 * and uses `addMixinType` instead of `cascadeDownCreate`.
 *
 * @param {string} instanceId - The instance to add a mixin to
 * @param {string} entityName - The current entity name (root of can_be tree)
 * @param {Object} st - Relation state (for context)
 * @param {Function} onUpdate - Callback invoked after mixin is added (e.g., to re-render)
 *
 * @note This is a private (non-exported) function, only called from `buildActiveTypeBadges`.
 */
function showSpecializeDialogForInstance(instanceId, entityName, st, onUpdate) {
  if (!entityName || !instanceId) return;

  const tree = getCanBeTree(entityName);
  if (!tree || tree.children.length === 0) {
    showToast(t('relation.is_a.no_can_be'), 'info');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:400px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 12px 0;';
  title.textContent = t('relation.is_a.mixin_add');
  dialog.appendChild(title);

  let selectedEntity = null;
  const activeTypes = getActiveTypes(instanceId);

  /**
   * @function renderTreeNode
   * @description Recursively renders a can_be tree node for mixin selection.
   * @param {Object} node - Tree node
   * @param {number} depth - Nesting depth
   * @returns {HTMLElement} Container element
   */
  function renderTreeNode(node, depth) {
    const container = document.createElement('div');
    if (depth > 0) {
      const item = document.createElement('div');
      item.style.cssText = 'padding:6px 8px;margin:2px 0;border-radius:4px;cursor:pointer;padding-left:' + (depth * 20) + 'px;border:1px solid transparent;';
      item.textContent = (depth > 1 ? '└ ' : '') + node.name;
      if (activeTypes.includes(node.name)) {
        item.textContent += ' ✓';
        item.style.opacity = '0.6';
      }
      item.addEventListener('click', () => {
        dialog.querySelectorAll('.tree-selected').forEach(el => {
          el.classList.remove('tree-selected');
          el.style.background = '';
          el.style.borderColor = 'transparent';
        });
        item.classList.add('tree-selected');
        item.style.background = 'var(--surface-subtle,#f0f0f0)';
        item.style.borderColor = 'var(--border-strong,#ccc)';
        selectedEntity = node.name;
      });
      container.appendChild(item);
    }
    for (const child of node.children) {
      container.appendChild(renderTreeNode(child, depth + 1));
    }
    return container;
  }

  dialog.appendChild(renderTreeNode(tree, 0));

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.is_a.mixin_add');
  confirmBtn.addEventListener('click', () => {
    if (!selectedEntity) return;
    addMixinType(instanceId, selectedEntity);
    overlay.remove();
    if (onUpdate) onUpdate();
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

/**
 * @function buildActiveTypeBadges
 * @description Builds a DOM container showing badge pills for each active type
 * of an instance. Non-chain (mixin) types include a remove button (✕).
 * Also includes an "+ Add" button that opens `showSpecializeDialogForInstance`.
 *
 * @param {string} instanceId - The shared instance identifier
 * @param {Object} st - Current entity's relation state
 * @param {Function} onUpdate - Callback invoked after type changes (add/remove)
 * @returns {HTMLElement} A flex container div with type badges and add button
 *
 * @note Chain types (inherited via is_a) cannot be removed — only mixin types
 *   show the remove button. This prevents breaking the inheritance hierarchy.
 */
export function buildActiveTypeBadges(instanceId, st, onUpdate) {
  const container = document.createElement('div');
  container.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0;';

  const types = getActiveTypes(instanceId);
  if (types.length === 0) return container;

  const entityName = st.entityName || st.relation?.name || '';
  const chain = getIsAChain(entityName);
  const chainSet = new Set([...chain, entityName]);

  for (const typeName of types) {
    const badge = document.createElement('span');
    badge.style.cssText = 'display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:12px;font-size:11px;background:var(--surface-subtle,#e8e8e8);border:1px solid var(--border-subtle,#ddd);';
    badge.textContent = typeName;

    if (!chainSet.has(typeName)) {
      const removeBtn = document.createElement('span');
      removeBtn.textContent = '✕';
      removeBtn.style.cssText = 'cursor:pointer;font-size:10px;opacity:0.6;margin-left:2px;';
      removeBtn.title = t('relation.is_a.mixin_remove');
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeMixinType(instanceId, typeName);
        if (onUpdate) onUpdate();
      });
      badge.appendChild(removeBtn);
    }

    container.appendChild(badge);
  }

  const addBtn = document.createElement('button');
  addBtn.style.cssText = 'padding:2px 8px;border-radius:12px;font-size:11px;border:1px dashed var(--border-subtle,#ddd);background:transparent;cursor:pointer;color:var(--text-muted,#666);';
  addBtn.textContent = '+ ' + t('relation.is_a.mixin_add');
  addBtn.addEventListener('click', () => {
    showSpecializeDialogForInstance(instanceId, entityName, st, onUpdate);
  });
  container.appendChild(addBtn);

  return container;
}

/**
 * @function buildSectionedForm
 * @description Creates a collapsible sectioned form container for displaying an
 * instance's fields organized by source entity. Each section has a clickable
 * header (with chevron toggle) and a body area. Mixin sections are tagged with
 * a visual label.
 *
 * @param {string} instanceId - The shared instance identifier
 * @param {string} currentEntity - The current entity name
 * @param {string} mode - Form mode (e.g., 'view', 'edit') — currently unused;
 *   the caller is responsible for populating the section bodies with actual field inputs
 * @returns {HTMLElement} A container div with collapsible sections
 *
 * @issue The `mode` parameter is accepted but never used within this function.
 *   Section bodies are created empty — the caller must find `.sectioned-form-body`
 *   elements and populate them, but there is no documented contract for this.
 * @issue Sections are not given data attributes or IDs identifying which entity
 *   they belong to, making it harder for callers to target specific sections.
 */
export function buildSectionedForm(instanceId, currentEntity, mode) {
  const sections = getEntityFieldsBySection(instanceId, currentEntity);
  const container = document.createElement('div');
  container.className = 'sectioned-form';

  for (const section of sections) {
    const sec = document.createElement('div');
    sec.className = 'sectioned-form-section';
    sec.style.cssText = 'margin-bottom:8px;border:1px solid var(--border-subtle,#ddd);border-radius:6px;overflow:hidden;';

    const header = document.createElement('div');
    header.className = 'sectioned-form-header';
    header.style.cssText = 'display:flex;align-items:center;gap:6px;padding:8px 12px;background:var(--surface-subtle,#f5f5f5);cursor:pointer;font-weight:600;font-size:13px;';

    const chevron = document.createElement('span');
    chevron.textContent = '▼';
    chevron.style.cssText = 'font-size:10px;transition:transform 0.2s;';
    header.appendChild(chevron);

    const label = document.createElement('span');
    const labelText = tf('relation.is_a.section_label', { entity: section.entity, count: section.count });
    label.textContent = labelText;
    header.appendChild(label);

    if (section.isMixin) {
      const mixinTag = document.createElement('span');
      mixinTag.textContent = t('relation.is_a.mixin_label');
      mixinTag.style.cssText = 'font-size:10px;padding:1px 6px;border-radius:8px;background:var(--color-3,#e0c040);color:#333;font-weight:400;';
      header.appendChild(mixinTag);
    }

    const body = document.createElement('div');
    body.className = 'sectioned-form-body';
    body.style.cssText = 'padding:8px 12px;';

    header.addEventListener('click', () => {
      const isOpen = body.style.display !== 'none';
      body.style.display = isOpen ? 'none' : '';
      chevron.style.transform = isOpen ? 'rotate(-90deg)' : '';
    });

    sec.appendChild(header);
    sec.appendChild(body);
    container.appendChild(sec);
  }

  return container;
}
