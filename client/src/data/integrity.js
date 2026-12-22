// ─── Integrity Check ───────────────────────────────────────────────────
// This module provides structural integrity checking for relation definitions.
// It validates column kinds, attribute configurations, data rows, rel_options,
// association bidirectionality, in_group references, association/pointer filters,
// date/calendar configurations, and order column values.
// It also renders a dialog UI (performIntegrityCheck) showing errors, warnings, and info.
//
// Potential improvements / issues flagged:
// - The `_rb` accessor relies on `window._rb` being populated at call time;
//   if called before registration, all _rb() calls silently return undefined,
//   which could cause runtime errors (e.g., `_rb('resolveColumnKind')(...)`).
// - `all_entities` and `CALENDAR_DEFINITIONS` are resolved through the `_rb`
//   registry at the top of checkRelationIntegrity (no longer free globals).
// - `t()` and `tf()` translation functions are also assumed global.
// - No check for `pointer` counterpart validity (only associations are checked).
// - No check for circular `in_group` references (A → B → A).

/**
 * Retrieves a registered function or value from the global `window._rb` registry.
 * Used to access shared utilities (e.g., `resolveColumnKind`, `checkCalendarConsistency`,
 * `DEFAULT_REL_OPTIONS`) without direct imports, decoupling this module from the main builder.
 * @param {string} name - The key to look up in `window._rb`.
 * @returns {*} The registered value, or `undefined` if `window._rb` is not set or the key is missing.
 */
function _rb(name) { return window._rb && window._rb[name]; }


/**
 * Set of all recognized column kind strings for simple (non-att-object) column definitions.
 * Includes primitive types (id, string, int, float, boolean), composite types (relation, file),
 * input types (date, datetime, time, select, password, email, tel, url, search, color, radio),
 * multi-value variants, special kinds (guid, ulid, credit_card, bank_account, isbn, fid, code),
 * structured kinds (object, set, bag, tuple), and all mathematical/logical expression kinds.
 * Used in `checkRelationIntegrity` to warn about unknown column kinds.
 * @type {Set<string>}
 */
export const KNOWN_COLUMN_KINDS = new Set(['id', 'string', 'int', 'float', 'boolean', 'textarea', 'relation', 'date', 'datetime', 'time', 'select', 'password', 'email', 'tel', 'url', 'search', 'color', 'radio', 'file', 'multi_text', 'multi_string', 'multi_int', 'multi_float', 'multi_boolean', 'multi_date', 'multi_datetime', 'multi_time', 'multi_select', 'multi_textarea', 'multi_email', 'multi_tel', 'multi_url', 'multi_color', 'multi_search', 'guid', 'ulid', 'credit_card', 'bank_account', 'isbn', 'regular_expression', 'fid', 'code', 'object', 'set', 'bag', 'tuple', 'sequence', 'variable', 'constant', 'addition', 'subtraction', 'multiplication', 'division', 'exponentiation', 'square_root', 'nth_root', 'modulus', 'negation_sign', 'sine', 'cosine', 'tangent', 'arcsine', 'arccosine', 'arctangent', 'cosecant', 'secant', 'cotangent', 'arccosecant', 'arcsecant', 'arccotangent', 'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch', 'arcsinh', 'arccosh', 'arctanh', 'arccoth', 'arcsech', 'arccsch', 'natural_log', 'logarithm', 'derivative', 'integral', 'summation', 'product_op', 'factorial', 'parentheses', 'equals', 'not_equals', 'greater_than', 'less_than', 'greater_or_equal', 'less_or_equal', 'not', 'and', 'or', 'xor', 'implies', 'equivalent', 'belongs_to', 'not_belongs_to', 'contained_in', 'not_contained_in', 'strictly_contained_in', 'not_strictly_contained_in', 'contains', 'strictly_contains', 'universal_quantifier', 'existential_quantifier', 'monomial', 'polynomial', 'floor', 'ceiling', 'min', 'max', 'gcd', 'lcm', 'binomial_coefficient', 'percentage', 'union_set', 'intersection_set', 'set_difference', 'complement', 'cartesian_product', 'power_set', 'cardinality', 'empty_set', 'interval', 'function_application', 'function_definition', 'composition', 'partial_derivative', 'limit', 'vector', 'matrix', 'determinant', 'transpose', 'dot_product', 'cross_product', 'nand', 'nor', 'tautology', 'contradiction', 'unique_existence', 'pi', 'euler_number', 'imaginary_unit', 'number_set']);
/**
 * Set of all recognized attribute kind strings for att-object column definitions.
 * These are the values that can appear in the `attribute_kind` array of an att object.
 * Includes UI input types (text, checkbox, color, date, number, password, etc.),
 * relational types (association, pointer, lookup), layout types (tabsheet, group),
 * special types (qr_code, gps, html, button, object, i18n, code),
 * audit trail types (created_by, last_modified_by, created_when, last_modified_when),
 * multi-value variants, and identifier types (guid, ulid, credit_card, etc.).
 * Used to validate `attribute_kind` entries in `checkRelationIntegrity`.
 * @type {Set<string>}
 */
export const KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE = new Set([
  'text', 'checkbox', 'color', 'date', 'number', 'password', 'media',
  'radio_button', 'association', 'search', 'select', 'textarea', 'range',
  'button', 'file', 'gps', 'html', 'lookup', 'pointer',
  'multi_text', 'multi_string', 'multi_int', 'multi_float', 'multi_boolean',
  'multi_date', 'multi_datetime', 'multi_time', 'multi_select', 'multi_textarea',
  'multi_email', 'multi_tel', 'multi_url', 'multi_color', 'multi_search',
  'qr_code', 'tabsheet', 'accordion', 'object', 'group', 'bundle',
  'set', 'bag', 'tuple', 'sequence',
  'email', 'tel', 'url', 'i18n',
  'created_by', 'last_modified_by', 'created_when', 'last_modified_when',
  'guid', 'ulid', 'credit_card', 'bank_account', 'isbn', 'regular_expression', 'fid', 'code'
]);
/**
 * Set of all recognized property keys that can appear on an att-object column definition.
 * Covers: core properties (attribute_kind, name, kind, display_name, etc.),
 * layout/visibility flags (visible_in_edit, visible_in_new, etc.),
 * sub-config keys for specific kinds (association, lookup, pointer, range, date, number,
 * group, tabsheet, object, html, button, qr_code, gps, credit_card, bank_account, regexp,
 * guid, ulid, fid, isbn_sites, code),
 * demo data generation properties, validation/conditions, cardinality constraints,
 * association/pointer-specific keys (counterparts, counterpart_display_atts, filters,
 * allow_new, allow_new_fast), and the group membership key (in_group).
 * Unknown keys produce an 'info' entry in integrity checks.
 * @type {Set<string>}
 */
export const KNOWN_ATT_KEYS = new Set([
  'attribute_kind', 'name', 'short_name', 'association', 'lookup', 'pointer',
  'range', 'date', 'label', 'field_decoration', 'validation', 'visibility',
  'readonly', 'layout', 'new_fast', 'kind', 'display_name', 'multiple',
  'entity', 'entity_as', 'visible', 'autocomplete', 'save_to_database',
  'display_orientation', 'label_field_orientation', 'show_label',
  'label_prefix', 'label_suffix', 'show_description', 'description',
  'interface_width', 'mandatory', 'recommended', 'recomended', 'prefix', 'suffix',
  'class', 'datapot_show_attribute_details', 'datapot_temporal',
  'datapot_objective', 'datapot_subjective', 'calendar', 'min_unit', 'max_unit',
  'datapot_subjective_fuzzy_belief', 'datapot_subjective_justified',
  'datapot_subjective_justified_fuzzy_belief',
  'visible_in_edit', 'visible_in_new', 'visible_in_view', 'visible_in_list',
  'visible_in_delete', 'visible_in_copy', 'visible_in_advanced_search',
  'visible_in_multi_copy', 'visible_in_multi_delete', 'visible_in_multi_view',
  'visible_in_multi_edit', 'visible_in_multi_merge', 'visible_in_multi_group_edit',
  'visible_in_export_csv', 'visible_in_export_pdf', 'visible_in_export_excel',
  'cardinality_min', 'cardinality_max',
  'counterparts', 'counterpart_display_atts', 'counterpart_visible_columns', '_active_kind',
  'options', 'unique_in_relation', 'unique_in_multiple', 'validation_regex', 'options_source',
  'default_value', 'length_max', 'length_min',
  'demo_data_use_ai', 'demo_data_relevant_attributes', 'demo_data_skip',
  'demo_data_fn', 'demo_data_distributions',
  'validations', 'conditions',
  'number', 'group', 'tabsheet', 'accordion', 'object', 'html', 'button', 'qr_code', 'gps',
  'credit_card', 'bank_account', 'regexp', 'guid', 'ulid',
  'fid', 'isbn_sites', 'code',
  'in_group', 'filters', 'allow_new', 'allow_new_fast',
  'showhide', 'setvalue', 'multikind', 'element_kind', 'bundle',
  'omit_label_in_composite'
]);
/** @type {Set<string>|null} Lazily-initialized cache for known rel_options keys. */
let _knownRelOptionsKeys = null;
/**
 * Returns the set of recognized keys for `rel_options` objects.
 * Lazily computed on first call by extracting keys from `DEFAULT_REL_OPTIONS`
 * (accessed via `_rb`) plus the `'uiState'` key used for transient UI state.
 * The result is cached for subsequent calls.
 *
 * Note: If `DEFAULT_REL_OPTIONS` is not yet registered in `window._rb` when
 * first called, the set will only contain `'uiState'` — this could lead to
 * false positive warnings. Consider calling after builder initialization.
 *
 * @returns {Set<string>} The set of known rel_options property names.
 */
export function getKnownRelOptionsKeys() {
  if (!_knownRelOptionsKeys) {
    _knownRelOptionsKeys = new Set([...Object.keys(_rb('DEFAULT_REL_OPTIONS') || {}), 'uiState']);
  }
  return _knownRelOptionsKeys;
}
/**
 * Set of recognized top-level keys in a relation definition object.
 * Used to warn about unknown/unexpected keys at the relation root level.
 * @type {Set<string>}
 */
export const KNOWN_RELATION_KEYS = new Set(['pot', 'name', 'guid', 'columns', 'items', 'options', 'rel_options', 'saved', 'log', 'title', 'template_items']);

/**
 * Detects a circular IS-A inheritance chain starting from the given relation.
 *
 * The runtime engine (core/inheritance.js) protects itself with a visited-set
 * guard so a circular configuration (A is_a B, B is_a A) terminates instead of
 * looping forever — but that means such a loop is silently truncated mid-walk
 * and never surfaced. The save-time guard (`wouldCreateIsACycle`) blocks *new*
 * loops, but configs saved/imported before that guard, or edited directly in
 * JSON, can still contain one. This walker lets the integrity check flag them.
 *
 * Resolution mirrors `getIsAChain`: the `is_a_parent` rel_option takes priority,
 * otherwise the parent is read from the `is_a` column's `default_value` (or a
 * bare string column definition). It reads from the already-resolved
 * `allEntities` map so it works in both the browser and the server validation
 * harness without wiring the inheritance module's dependency injection.
 *
 * @param {Object} relation - The relation being checked (its own parent is read directly).
 * @param {string} relationName - The name of `relation`.
 * @param {Object<string,Object>} allEntities - Map of entity name → entity entry.
 * @returns {string[]|null} The loop path (e.g. `['A','B','A']`) when a cycle of
 *   two or more distinct entities is found, otherwise null. A direct self-parent
 *   (`A is_a A`) returns null because it is reported separately as an error.
 */
export function detectIsACycle(relation, relationName, allEntities) {
  if (!relation || !relationName || !allEntities) return null;
  const getParent = (rel) => {
    const ro = (rel && rel.rel_options && typeof rel.rel_options === 'object') ? rel.rel_options : null;
    if (!ro || !ro.show_is_a) return null;
    if (ro.is_a_parent && typeof ro.is_a_parent === 'string' && ro.is_a_parent !== '') return ro.is_a_parent;
    const isACol = ro.is_a_column || 'is_a';
    const colDef = rel.columns ? rel.columns[isACol] : null;
    if (colDef && typeof colDef === 'object' && !Array.isArray(colDef) && colDef.default_value) return colDef.default_value;
    if (typeof colDef === 'string' && colDef !== '') return colDef;
    return null;
  };
  const getRel = (name) => {
    const entry = allEntities[name];
    if (!entry) return null;
    return entry.relation || entry;
  };
  const path = [relationName];
  const visited = new Set([relationName]);
  let currentRel = relation;
  while (currentRel) {
    const parent = getParent(currentRel);
    if (!parent) return null;
    path.push(parent);
    if (visited.has(parent)) {
      // A loop only counts here when it spans two or more distinct entities.
      // A direct self-parent (A → A, path length 2) is reported as an error
      // elsewhere, so don't double-report it as a cycle warning.
      return path.length > 2 ? path : null;
    }
    visited.add(parent);
    currentRel = getRel(parent);
  }
  return null;
}

/**
 * Performs a comprehensive structural integrity check on a relation definition.
 * Validates the following aspects in order:
 *
 * 1. **Root structure**: Checks `pot === 'relation'`, validates unknown top-level keys.
 * 2. **Columns**: Verifies `columns` is an object with at least one entry.
 * 3. **Column kinds**: For each column:
 *    - Simple string kinds are validated against `KNOWN_COLUMN_KINDS`.
 *    - Att-object kinds are validated: `attribute_kind` array entries against
 *      `KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE`, property keys against `KNOWN_ATT_KEYS`.
 * 4. **ID column**: Warns if no column of kind `'id'` is found.
 * 5. **Association bidirectionality**: For association atts with counterparts, verifies
 *    the target entity exists (in global `all_entities`), the target att exists and is
 *    an association, and a back-reference exists from the target to this relation.
 * 6. **`in_group` references**: Validates that `in_group` points to an existing column
 *    of kind `'group'`, and that it doesn't self-reference.
 * 7. **Group `dynamic_items`**: Warns if a group's `dynamic_items` references non-existent columns.
 * 8. **Association/pointer filters**: Validates filter format (type, values/criteria).
 * 9. **Items (data rows)**: Validates each row is an array with the correct length,
 *    checks data types (int, float, boolean), duplicate IDs, nested relation integrity,
 *    and file column data presence.
 * 10. **`rel_options`**: Validates known keys, types of specific options (editable, show_multicheck),
 *     array-type options, and hierarchy_show_column existence.
 * 11. **Order column**: Validates order values are numeric, odd, non-duplicate, and sorted.
 * 12. **Options/title**: Basic type checks for root-level `options` and `title`.
 * 13. **Select/radio options**: Warns if select/radio_button atts lack options definitions.
 * 14. **Date/calendar config**: Validates calendar_s entries against `CALENDAR_DEFINITIONS`,
 *     checks multi-calendar consistency via `_rb('checkCalendarConsistency')`.
 *
 * @param {Object} relation - The relation definition object to check.
 * @param {string} [path='root'] - The path prefix for nested checks (used recursively for nested relations).
 * @returns {{issues: Array<{path:string,severity:string,msg:string}>, warnings: Array, info: Array}}
 *   An object with three arrays: `issues` (errors), `warnings`, and `info` messages.
 *   Each entry has `path`, `severity` ('error'|'warning'|'info'), and `msg` properties.
 */
export function checkRelationIntegrity(relation, path = 'root') {
  const issues = [];
  const warnings = [];
  const info = [];

  // Resolve globals through the _rb registry (decoupled from the main builder).
  // These shadow the historical free-variable references below so the engine
  // works without relying on `all_entities`/`CALENDAR_DEFINITIONS` being on window.
  const all_entities = _rb('all_entities') || {};
  const CALENDAR_DEFINITIONS = _rb('CALENDAR_DEFINITIONS') || {};

  if (!relation || typeof relation !== 'object') {
    issues.push({ path, severity: 'error', msg: t('relation.integrity.not_valid_object') });
    return { issues, warnings, info };
  }

  if (relation.pot !== 'relation') {
    issues.push({ path, severity: 'error', msg: tf('relation.integrity.pot_invalid', { pot: relation.pot }) });
  }

  Object.keys(relation).forEach(key => {
    if (!KNOWN_RELATION_KEYS.has(key)) {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.unknown_relation_key', { key }) });
    }
  });

  // Optional root template_items: { [templateName]: Array<Array<cell>> }.
  // Empty maps, empty template lists and empty row arrays are all valid.
  if (Object.hasOwn(relation, 'template_items')) {
    const templates = relation.template_items;
    const root = `${path}.template_items`;
    if (!templates || typeof templates !== 'object' || Array.isArray(templates)) {
      issues.push({ path: root, severity: 'error', msg: t('relation.integrity.template_map') });
    } else {
      for (const [name, rows] of Object.entries(templates)) {
        const location = `${root}[${JSON.stringify(name)}]`;
        if (!Array.isArray(rows)) {
          issues.push({ path: location, severity: 'error', msg: t('relation.integrity.template_list') });
          continue;
        }
        rows.forEach((row, i) => {
          if (!Array.isArray(row)) issues.push({ path: `${location}[${i}]`, severity: 'error',
            msg: tf('relation.integrity.row_not_array', { n: i + 1, type: row === null ? 'null' : typeof row }) });
        });
      }
    }
  }

  if (typeof relation.columns !== 'object' || relation.columns === null || Array.isArray(relation.columns)) {
    issues.push({ path, severity: 'error', msg: t('relation.integrity.columns_not_object') });
    return { issues, warnings, info };
  }

  const columnNames = Object.keys(relation.columns);
  const columnKinds = Object.values(relation.columns);
  const numCols = columnNames.length;

  if (numCols === 0) {
    warnings.push({ path, severity: 'warning', msg: t('relation.integrity.no_columns') });
  }

  let hasId = false;
  columnKinds.forEach((kind, idx) => {
    const colName = columnNames[idx];
    if (typeof kind === 'string') {
      if (!KNOWN_COLUMN_KINDS.has(kind)) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.col_unknown_kind', { col: colName, kind }) });
      }
      if (kind === 'id') hasId = true;
    } else if (typeof kind === 'object' && kind !== null && !Array.isArray(kind)) {
      if (Array.isArray(kind.attribute_kind)) {
        kind.attribute_kind.forEach(ak => {
          if (!KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE.has(ak)) {
            warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.col_unknown_attribute_kind', { col: colName, kind: ak }) });
          }
        });
        Object.keys(kind).forEach(attKey => {
          if (!KNOWN_ATT_KEYS.has(attKey)) {
            info.push({ path, severity: 'info', msg: tf('relation.integrity.col_unknown_att_prop', { col: colName, prop: attKey }) });
          }
        });
      } else {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.col_att_no_kind', { col: colName }) });
      }
    } else {
      issues.push({ path, severity: 'error', msg: tf('relation.integrity.col_kind_wrong_type', { col: colName, type: typeof kind }) });
    }
  });

  if (!hasId) {
    warnings.push({ path, severity: 'warning', msg: t('relation.integrity.no_id_column') });
  }

  // ShowHide / SetValue: validate that referenced columns exist.
  const columnNameSet = new Set(columnNames);
  /** @param {Array} list @param {string} colName @param {string} ctx @description Reports condition columns that do not exist. */
  const checkConditionColumns = (list, colName, ctx) => {
    if (!Array.isArray(list)) return;
    list.forEach(cond => {
      if (!cond || typeof cond !== 'object') return;
      if (!cond.column) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.condition_no_column', { col: colName, ctx }) });
        return;
      }
      if (!columnNameSet.has(cond.column)) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.condition_col_not_exist', { col: colName, ctx, column: cond.column }) });
      }
    });
  };
  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const colName = columnNames[idx];
    const sh = kind.showhide;
    if (sh && typeof sh === 'object') {
      checkConditionColumns(sh.conditions_and, colName, 'showhide AND');
      checkConditionColumns(sh.conditions_or, colName, 'showhide OR');
    }
    const sv = kind.setvalue;
    if (Array.isArray(sv)) {
      sv.forEach((rule, ri) => {
        if (!rule || typeof rule !== 'object') return;
        checkConditionColumns(rule.conditions_and, colName, `setvalue[${ri}] AND`);
        checkConditionColumns(rule.conditions_or, colName, `setvalue[${ri}] OR`);
        if (Array.isArray(rule.actions)) {
          rule.actions.forEach((action, ai) => {
            if (!action || typeof action !== 'object') return;
            const actionCtx = `setvalue[${ri}].actions[${ai}]`;
            if (!action.target) {
              warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.action_no_target', { col: colName, ctx: actionCtx }) });
            } else if (!columnNameSet.has(action.target)) {
              issues.push({ path, severity: 'error', msg: tf('relation.integrity.action_target_not_exist', { col: colName, ctx: actionCtx, target: action.target }) });
            }
          });
        }
      });
    }
  });

  const relationName = relation.name || '(sem nome)';
  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    if (!kind.attribute_kind.includes('association')) return;
    const colName = columnNames[idx];
    const assocCfg = kind.association;
    if (!assocCfg || !Array.isArray(assocCfg.counterparts) || assocCfg.counterparts.length === 0) {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.assoc_no_counterparts', { col: colName }) });
      return;
    }
    assocCfg.counterparts.forEach((cp, cpIdx) => {
      const cpEntity = cp.counterpart_entity;
      const cpAtt = cp.counterpart_association_att;
      if (!cpEntity) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.assoc_missing_entity', { col: colName, n: cpIdx + 1 }) });
        return;
      }
      if (!cpAtt) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.assoc_missing_att', { col: colName, entity: cpEntity }) });
        return;
      }
      const cpJson = all_entities[cpEntity];
      if (!cpJson) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.assoc_entity_not_found', { col: colName, entity: cpEntity }) });
        return;
      }
      const cpColumns = cpJson.columns;
      if (!cpColumns || typeof cpColumns !== 'object') {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.assoc_entity_no_columns', { col: colName, entity: cpEntity }) });
        return;
      }
      const cpColDef = cpColumns[cpAtt];
      if (cpColDef === undefined) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.assoc_att_not_exist', { col: colName, entity: cpEntity, att: cpAtt }) });
        return;
      }
      if (typeof cpColDef !== 'object' || cpColDef === null || !Array.isArray(cpColDef.attribute_kind) || !cpColDef.attribute_kind.includes('association')) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.assoc_att_not_association', { col: colName, entity: cpEntity, att: cpAtt }) });
        return;
      }
      const cpAssoc = cpColDef.association;
      if (!cpAssoc || !Array.isArray(cpAssoc.counterparts) || cpAssoc.counterparts.length === 0) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.assoc_back_no_counterparts', { col: colName, entity: cpEntity, att: cpAtt }) });
        return;
      }
      const backRef = cpAssoc.counterparts.find(
        bcp => bcp.counterpart_entity === relationName && bcp.counterpart_association_att === colName
      );
      if (!backRef) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.assoc_no_backref', { col: colName, entity: cpEntity, att: cpAtt, relation: relationName }) });
      } else {
        info.push({ path, severity: 'info', msg: tf('relation.integrity.assoc_bidirectional_ok', { col: colName, entity: cpEntity, att: cpAtt }) });
      }
    });
  });

  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const colName = columnNames[idx];
    const inGroup = kind.in_group;
    if (inGroup && typeof inGroup === 'string' && inGroup !== '') {
      if (inGroup === colName) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.in_group_self', { col: colName }) });
      } else if (!columnNames.includes(inGroup)) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.in_group_missing', { col: colName, group: inGroup }) });
      } else {
        const targetDef = relation.columns[inGroup];
        if (!targetDef || typeof targetDef !== 'object' || !Array.isArray(targetDef.attribute_kind)) {
          issues.push({ path, severity: 'error', msg: tf('relation.integrity.in_group_not_att', { col: colName, group: inGroup }) });
        } else {
          const targetActiveKind = _rb('getActiveKind')(targetDef);
          if (targetActiveKind !== 'group' && targetActiveKind !== 'tabsheet' && targetActiveKind !== 'accordion') {
            issues.push({ path, severity: 'error', msg: tf('relation.integrity.in_group_not_group', { col: colName, group: inGroup, kind: targetActiveKind }) });
          }
        }
      }
    }
    const activeKind = _rb('getActiveKind')(kind);
    if ((activeKind === 'group' || activeKind === 'tabsheet' || activeKind === 'accordion') && kind[activeKind] && Array.isArray(kind[activeKind].dynamic_items)) {
      kind[activeKind].dynamic_items.forEach(memberName => {
        if (!columnNames.includes(memberName)) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.group_dynamic_missing', { col: colName, kind: activeKind, member: memberName }) });
        }
      });
    }
    if (activeKind === 'bundle' && kind.bundle && Array.isArray(kind.bundle.members)) {
      const FORBIDDEN_BUNDLE_MEMBER_KINDS = ['group', 'tabsheet', 'accordion'];
      const checkBundleMembers = (members) => {
        members.forEach(m => {
          if (!m || typeof m !== 'object') return;
          const mk = m.attribute_kind || m.kind || m.type;
          if (FORBIDDEN_BUNDLE_MEMBER_KINDS.includes(mk)) {
            issues.push({ path, severity: 'error', msg: tf('relation.integrity.bundle_member_container', { col: colName, member: m.name || m.key || mk, kind: mk }) });
          }
          if (Array.isArray(m.members)) checkBundleMembers(m.members);
        });
      };
      checkBundleMembers(kind.bundle.members);
    }

    var filterCfg = null;
    if (activeKind === 'association' && kind.association && kind.association.filters) {
      filterCfg = kind.association.filters;
    } else if (activeKind === 'pointer' && kind.pointer && kind.pointer.filters) {
      filterCfg = kind.pointer.filters;
    }
    if (filterCfg && typeof filterCfg === 'object' && Object.keys(filterCfg).length > 0) {
      Object.keys(filterCfg).forEach(filterColName => {
        var filterDef = filterCfg[filterColName];
        if (!filterDef || typeof filterDef !== 'object') {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.filter_invalid_format', { col: colName, kind: activeKind, filter: filterColName }) });
          return;
        }
        if (!filterDef.type || (filterDef.type !== 'values' && filterDef.type !== 'criteria')) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.filter_invalid_type', { col: colName, kind: activeKind, filter: filterColName, type: filterDef.type }) });
        }
        if (filterDef.type === 'values' && !Array.isArray(filterDef.values)) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.filter_values_not_array', { col: colName, kind: activeKind, filter: filterColName }) });
        }
        if (filterDef.type === 'criteria' && (!filterDef.criteria || typeof filterDef.criteria !== 'object')) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.filter_criteria_not_object', { col: colName, kind: activeKind, filter: filterColName }) });
        }
      });
    }
  });

  // Circular in_group references (A → B → A). The render layer breaks cycles with
  // a visited set and the structure editor prevents creating them, but raw/imported
  // JSON can still encode a cycle. Walk each column's in_group chain and report any
  // cycle once, keyed by its normalized member set so the same loop isn't re-reported.
  const inGroupOf = {};
  columnKinds.forEach((kind, idx) => {
    if (kind && typeof kind === 'object' && Array.isArray(kind.attribute_kind)) {
      const ig = kind.in_group;
      if (ig && typeof ig === 'string' && ig !== '' && columnNames.includes(ig)) {
        inGroupOf[columnNames[idx]] = ig;
      }
    }
  });
  const reportedInGroupCycles = new Set();
  Object.keys(inGroupOf).forEach(startCol => {
    const seen = [];
    const seenSet = new Set();
    let cursor = startCol;
    while (cursor && inGroupOf[cursor] !== undefined) {
      if (seenSet.has(cursor)) {
        const loopStart = seen.indexOf(cursor);
        const loop = seen.slice(loopStart);
        const cycleKey = loop.slice().sort().join('\u0000');
        if (!reportedInGroupCycles.has(cycleKey)) {
          reportedInGroupCycles.add(cycleKey);
          issues.push({ path, severity: 'error', msg: tf('relation.integrity.in_group_cycle', { col: loop[0], cycle: loop.concat(loop[0]).join(' → ') }) });
        }
        break;
      }
      seen.push(cursor);
      seenSet.add(cursor);
      cursor = inGroupOf[cursor];
    }
  });

  // ─── Multi-kind (variantes) ──────────────────────────────────────────
  // A multi-kind attribute declares 2+ kinds in `attribute_kind`. The active
  // kind (`_active_kind`) must be one of those declared kinds, and any stored
  // `multikind` snapshot should be a well-formed object.
  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    if (kind.attribute_kind.length < 2) return;
    const colName = columnNames[idx];
    if (kind._active_kind !== undefined && kind._active_kind !== null && kind._active_kind !== '') {
      if (!kind.attribute_kind.includes(kind._active_kind)) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.multikind_active_invalid', { col: colName, active: kind._active_kind, kinds: kind.attribute_kind.join(', ') }) });
      }
    }
    if (kind.multikind !== undefined && (typeof kind.multikind !== 'object' || kind.multikind === null || Array.isArray(kind.multikind))) {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.multikind_snapshot_invalid', { col: colName }) });
    }
  });

  // ─── Coleções (sequence / tuple / set / bag) ─────────────────────────
  // Collection attributes use `element_kind` to type their elements. When
  // present it must be a recognised primitive/simple kind. Collection kinds:
  // sequence (ordered list), tuple (fixed-size sequence), set (unique), bag (multiset).
  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const activeKind = _rb('getActiveKind')(kind);
    if (activeKind !== 'sequence' && activeKind !== 'tuple' && activeKind !== 'set' && activeKind !== 'bag') return;
    const colName = columnNames[idx];
    if (kind.element_kind !== undefined && kind.element_kind !== null && kind.element_kind !== '') {
      if (typeof kind.element_kind !== 'string') {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.collection_element_kind_not_string', { col: colName, kind: activeKind }) });
      } else if (!KNOWN_COLUMN_KINDS.has(kind.element_kind) && !KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE.has(kind.element_kind)) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.collection_element_kind_unknown', { col: colName, kind: activeKind, element: kind.element_kind }) });
      }
    }
  });

  // ─── Herança IS_A / _instance_id ─────────────────────────────────────
  // When inheritance is enabled (rel_options.show_is_a) the relation must have
  // an is_a column and an _instance_id column to support cascade linking across
  // entities. The is_a default_value (parent entity) should resolve, and
  // _instance_id values must be unique within this relation (one row per
  // instance per entity).
  {
    const defaultRo = _rb('DEFAULT_REL_OPTIONS') || {};
    const ro = (relation.rel_options && typeof relation.rel_options === 'object') ? relation.rel_options : {};
    const showIsA = ro.show_is_a !== undefined ? ro.show_is_a : defaultRo.show_is_a;
    if (showIsA) {
      // Surface pre-existing inheritance loops (A is_a B, B is_a A) that the
      // save-time guard didn't block — the runtime silently truncates them.
      if (relationName && relationName !== '(sem nome)') {
        const cyclePath = detectIsACycle(relation, relationName, all_entities);
        if (cyclePath) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.isa_cycle', { path: cyclePath.join(' \u2192 ') }) });
        }
      }
      const isAColName = ro.is_a_column || defaultRo.is_a_column || 'is_a';
      const canBeColName = ro.can_be_column || defaultRo.can_be_column || 'can_be';
      // The parent entity can be configured either via rel_options.is_a_parent
      // (settings UI) or via the is_a column's default_value (legacy/data).
      const roParent = (ro.is_a_parent && typeof ro.is_a_parent === 'string') ? ro.is_a_parent : null;
      if (roParent) {
        if (!all_entities[roParent]) {
          warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.isa_parent_not_found', { parent: roParent, col: 'is_a_parent' }) });
        }
      } else if (!columnNames.includes(isAColName)) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.isa_column_missing', { col: isAColName }) });
      } else {
        const isADef = relation.columns[isAColName];
        const parentEntity = (isADef && typeof isADef === 'object' && !Array.isArray(isADef)) ? isADef.default_value : null;
        if (parentEntity && typeof parentEntity === 'string' && parentEntity !== '') {
          if (!all_entities[parentEntity]) {
            warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.isa_parent_not_found', { parent: parentEntity, col: isAColName }) });
          }
        }
      }
      // can_be_children (settings UI) must reference existing entities.
      if (Array.isArray(ro.can_be_children)) {
        ro.can_be_children.forEach(child => {
          if (child && typeof child === 'string' && !all_entities[child]) {
            warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.isa_parent_not_found', { parent: child, col: 'can_be_children' }) });
          }
        });
      }
      if (!roParent && !columnNames.includes(canBeColName)) {
        info.push({ path, severity: 'info', msg: tf('relation.integrity.isa_canbe_missing', { col: canBeColName }) });
      }
      const instanceIdIdx = columnNames.indexOf('_instance_id');
      if (instanceIdIdx < 0) {
        warnings.push({ path, severity: 'warning', msg: t('relation.integrity.isa_instance_id_missing') });
      } else if (Array.isArray(relation.items)) {
        const seenInstanceIds = new Set();
        relation.items.forEach((row, rowIdx) => {
          if (!Array.isArray(row) || instanceIdIdx >= row.length) return;
          const iid = row[instanceIdIdx];
          if (iid === null || iid === undefined || iid === '') return;
          const key = String(iid);
          if (seenInstanceIds.has(key)) {
            issues.push({ path, severity: 'error', msg: tf('relation.integrity.isa_instance_id_duplicate', { n: rowIdx + 1, id: key }) });
          }
          seenInstanceIds.add(key);
        });
      }
    }
  }

  if (!Array.isArray(relation.items)) {
    issues.push({ path, severity: 'error', msg: t('relation.integrity.items_not_array') });
  } else {
    info.push({ path, severity: 'info', msg: tf('relation.integrity.summary_records_columns', { records: relation.items.length, columns: numCols }) });

    const idColIdx = columnNames.indexOf(columnNames.find((_, i) => _rb('resolveColumnKind')(columnKinds[i]) === 'id'));
    const seenIds = new Set();

    relation.items.forEach((row, rowIdx) => {
      if (!Array.isArray(row)) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.row_not_array', { n: rowIdx + 1, type: typeof row }) });
        return;
      }

      if (row.length !== numCols) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.row_wrong_length', { n: rowIdx + 1, found: row.length, expected: numCols }) });
      }

      row.forEach((cellValue, colIdx) => {
        if (colIdx >= numCols) return;
        const kindRaw = columnKinds[colIdx];
        const kind = _rb('resolveColumnKind')(kindRaw);
        const colName = columnNames[colIdx];
        const cellPath = `${path} → registo #${rowIdx + 1} → "${colName}"`;

        if (cellValue === null || cellValue === undefined || cellValue === '') return;

        // Multi-kind cells store a variant container object keyed by kind
        // (e.g. { string: 'a', int: 1 }); skip primitive type validation for them.
        const isMultiKindCol = kindRaw && typeof kindRaw === 'object' && Array.isArray(kindRaw.attribute_kind) && kindRaw.attribute_kind.length >= 2;
        if (isMultiKindCol && typeof cellValue === 'object' && cellValue !== null && cellValue.pot !== 'relation') return;

        if (kind === 'int') {
          const parsed = Number(cellValue);
          if (isNaN(parsed) || (typeof cellValue === 'string' && cellValue.trim() === '')) {
            warnings.push({ path: cellPath, severity: 'warning', msg: tf('relation.integrity.value_not_integer', { value: cellValue }) });
          } else if (!Number.isInteger(parsed) && typeof cellValue !== 'string') {
            warnings.push({ path: cellPath, severity: 'warning', msg: tf('relation.integrity.value_decimal_expected_int', { value: cellValue }) });
          }
        } else if (kind === 'float' || kind === 'range') {
          const parsed = Number(cellValue);
          if (isNaN(parsed) || (typeof cellValue === 'string' && cellValue.trim() === '')) {
            warnings.push({ path: cellPath, severity: 'warning', msg: tf('relation.integrity.value_not_number', { value: cellValue }) });
          }
        } else if (kind === 'boolean') {
          const valid = [true, false, 'true', 'false', '0', '1', 0, 1];
          if (!valid.includes(cellValue)) {
            warnings.push({ path: cellPath, severity: 'warning', msg: tf('relation.integrity.value_not_boolean', { value: cellValue }) });
          }
        } else if (kind === 'file') {
          if (typeof cellValue === 'object' && cellValue !== null && cellValue.pot === 'relation') {
            if (cellValue.columns && cellValue.columns.data) {
              warnings.push({ path: cellPath, severity: 'warning', msg: tf('relation.integrity.file_has_data_column', { col: colName }) });
            }
            const nested = checkRelationIntegrity(cellValue, `${path} → "${colName}" (registo #${rowIdx + 1})`);
            issues.push(...nested.issues);
            warnings.push(...nested.warnings);
            info.push(...nested.info);
          }
        } else if (kind === 'relation') {
          if (typeof cellValue === 'object' && cellValue !== null && cellValue.pot === 'relation') {
            const nested = checkRelationIntegrity(cellValue, `${path} → "${colName}" (registo #${rowIdx + 1})`);
            issues.push(...nested.issues);
            warnings.push(...nested.warnings);
            info.push(...nested.info);
          } else if (typeof cellValue === 'string') {
            try {
              const parsed = JSON.parse(cellValue);
              if (parsed && parsed.pot === 'relation') {
                const nested = checkRelationIntegrity(parsed, `${path} → "${colName}" (registo #${rowIdx + 1})`);
                issues.push(...nested.issues);
                warnings.push(...nested.warnings);
                info.push(...nested.info);
              }
            } catch (_) { /* not a JSON relation, that's fine */ }
          }
        } else if (kind === 'id') {
          if (seenIds.has(String(cellValue))) {
            issues.push({ path: cellPath, severity: 'error', msg: tf('relation.integrity.duplicate_id', { id: cellValue }) });
          }
          seenIds.add(String(cellValue));
        }
      });
    });
  }

  if (relation.rel_options && typeof relation.rel_options === 'object') {
    Object.keys(relation.rel_options).forEach(key => {
      if (!getKnownRelOptionsKeys().has(key)) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.rel_options_unknown', { key }) });
      }
    });

    const ro = relation.rel_options;
    if (ro.editable !== undefined && typeof ro.editable !== 'boolean') {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.rel_options_editable_type', { type: typeof ro.editable }) });
    }
    if (ro.spreadsheet_editable !== undefined && typeof ro.spreadsheet_editable !== 'boolean') {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.rel_options_spreadsheet_editable_type', { type: typeof ro.spreadsheet_editable }) });
    }
    if (ro.show_multicheck !== undefined && typeof ro.show_multicheck !== 'boolean') {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.rel_options_multicheck_type', { type: typeof ro.show_multicheck }) });
    }
    ['general_view_options', 'general_always_visible_options', 'general_line_options', 'general_multi_options'].forEach(arrKey => {
      if (ro[arrKey] !== undefined && !Array.isArray(ro[arrKey])) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.rel_options_array', { key: arrKey }) });
      }
    });
    if (ro.hierarchy_show_column && typeof ro.hierarchy_show_column === 'string' && ro.hierarchy_show_column !== '') {
      if (!columnNames.includes(ro.hierarchy_show_column)) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.hierarchy_column_missing', { col: ro.hierarchy_show_column }) });
      }
    }

    if (ro.show_is_a) {
      const isACol = ro.is_a_column || 'is_a';
      const allEnt = _rb('all_entities') || (typeof all_entities !== 'undefined' ? all_entities : {});
      let parentEntity = null;
      if (!columnNames.includes(isACol)) {
        warnings.push({ path, severity: 'warning', msg: `Herança (is_a) ativa mas a coluna "${isACol}" não existe na relação.` });
      } else {
        const isAColDef = relation.columns[isACol];
        if (isAColDef && typeof isAColDef === 'object' && isAColDef.default_value) parentEntity = isAColDef.default_value;
        else if (typeof isAColDef === 'string') parentEntity = isAColDef;
        if (parentEntity) {
          if (parentEntity === relationName) {
            issues.push({ path, severity: 'error', msg: `Herança (is_a): a entidade "${relationName}" referencia-se a si própria como pai.` });
          } else if (!allEnt[parentEntity]) {
            warnings.push({ path, severity: 'warning', msg: `Herança (is_a): entidade pai "${parentEntity}" não encontrada em all_entities.` });
          }
        }
      }

      const iiIdx = columnNames.indexOf('_instance_id');
      if (iiIdx === -1) {
        info.push({ path, severity: 'info', msg: `Herança (is_a): coluna "_instance_id" ainda não existe — será criada automaticamente ao criar registos.` });
      } else if (parentEntity && allEnt[parentEntity] && Array.isArray(relation.items)) {
        const parentEntry = allEnt[parentEntity];
        const parentRel = (parentEntry && parentEntry.relation) ? parentEntry.relation : parentEntry;
        const parentCols = (parentRel && parentRel.columns) ? Object.keys(parentRel.columns) : [];
        const pIiIdx = parentCols.indexOf('_instance_id');
        if (pIiIdx !== -1 && Array.isArray(parentRel.items)) {
          const parentIds = new Set(parentRel.items.map(r => r[pIiIdx]).filter(v => v !== null && v !== undefined));
          let orphans = 0;
          relation.items.forEach(r => {
            const iid = r[iiIdx];
            if (iid !== null && iid !== undefined && !parentIds.has(iid)) orphans++;
          });
          if (orphans > 0) {
            warnings.push({ path, severity: 'warning', msg: `Herança (is_a): ${orphans} registo(s) com "_instance_id" sem linha correspondente em "${parentEntity}".` });
          }
        }
      }
    }
  }

  {
    const orderCfg = (relation.rel_options && relation.rel_options.order && typeof relation.rel_options.order === 'object')
      ? relation.rel_options.order
      : (_rb('DEFAULT_REL_OPTIONS') || {}).order;
    const orderColName = orderCfg.Coluna_Order || 'order';
    const orderColIdx = columnNames.indexOf(orderColName);

    if (orderCfg.DragDrop_Order !== false && orderColIdx < 0 && relation.rel_options && relation.rel_options.order) {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.order_column_missing', { col: orderColName }) });
    }

    if (orderColIdx >= 0 && Array.isArray(relation.items) && relation.items.length > 0) {
      const orderValues = [];
      const seenOrderVals = new Set();
      let hasNonOdd = false;
      let hasDuplicate = false;
      let hasNonNumeric = false;

      relation.items.forEach((row, rowIdx) => {
        if (!Array.isArray(row) || orderColIdx >= row.length) return;
        const val = row[orderColIdx];
        if (val === null || val === undefined || val === '') return;
        const num = Number(val);
        if (isNaN(num)) {
          hasNonNumeric = true;
          return;
        }
        if (!Number.isInteger(num) || num % 2 === 0) {
          hasNonOdd = true;
        }
        const strVal = String(num);
        if (seenOrderVals.has(strVal)) {
          hasDuplicate = true;
        }
        seenOrderVals.add(strVal);
        orderValues.push(num);
      });

      if (hasNonNumeric) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.order_non_numeric', { col: orderColName }) });
      }
      if (hasNonOdd) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.order_non_odd', { col: orderColName }) });
      }
      if (hasDuplicate) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.order_duplicate', { col: orderColName }) });
      }

      if (orderValues.length > 1) {
        let isSorted = true;
        for (let i = 1; i < orderValues.length; i++) {
          if (orderValues[i] <= orderValues[i - 1]) {
            isSorted = false;
            break;
          }
        }
        if (!isSorted) {
          info.push({ path, severity: 'info', msg: tf('relation.integrity.order_not_sorted', { col: orderColName }) });
        }
      }

      if (orderValues.length > 0 && !hasNonNumeric && !hasNonOdd && !hasDuplicate) {
        info.push({ path, severity: 'info', msg: tf('relation.integrity.order_valid', { col: orderColName, count: orderValues.length }) });
      }
    }
  }

  if (relation.options && typeof relation.options !== 'object') {
    warnings.push({ path, severity: 'warning', msg: t('relation.integrity.options_not_object') });
  }

  if (relation.title && typeof relation.title !== 'object') {
    warnings.push({ path, severity: 'warning', msg: t('relation.integrity.title_not_i18n') });
  }

  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const colName = columnNames[idx];
    if (kind.attribute_kind.includes('select') || kind.attribute_kind.includes('radio_button')) {
      const hasAttOptions = kind.options && typeof kind.options === 'object' && Object.keys(kind.options).length > 0;
      const hasExternalOptions = relation.options && relation.options[colName] && typeof relation.options[colName] === 'object' && Object.keys(relation.options[colName]).length > 0;
      if (!hasAttOptions && hasExternalOptions) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.select_options_external', { col: colName }) });
      }
      if (!hasAttOptions && !hasExternalOptions) {
        warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.select_no_options', { col: colName, kind: kind.attribute_kind[0] }) });
      }
    }
    if (!kind.attribute_kind.includes('date')) return;
    const dateCfg = kind.date;
    if (!dateCfg || typeof dateCfg !== 'object') {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.date_no_config', { col: colName }) });
      return;
    }
    if (!Array.isArray(dateCfg.calendar_s) || dateCfg.calendar_s.length === 0) {
      warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.date_calendars_empty', { col: colName }) });
      return;
    }
    dateCfg.calendar_s.forEach((calEntry, cIdx) => {
      const calId = calEntry.calendar;
      if (!calId) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.date_calendar_missing', { col: colName, idx: cIdx }) });
        return;
      }
      const calDef = CALENDAR_DEFINITIONS[calId];
      if (!calDef) {
        issues.push({ path, severity: 'error', msg: tf('relation.integrity.date_calendar_unknown', { col: colName, idx: cIdx, calendar: calId }) });
        return;
      }
      if (dateCfg.calendar_s.length > 1 && cIdx === dateCfg.calendar_s.length - 1) {
        const calObjects = dateCfg.calendar_s.map(cs => {
          const def = CALENDAR_DEFINITIONS[cs.calendar];
          if (!def) return null;
          return { ...def, min_unit: cs.min_unit || def.min_unit, max_unit: cs.max_unit || def.max_unit, active: true };
        }).filter(Boolean);
        if (calObjects.length > 1) {
          const consistency = _rb('checkCalendarConsistency')(calObjects);
          if (consistency && consistency.length > 0) {
            consistency.forEach(w => {
              const msg = typeof w === 'string' ? w : `${w.cal1} / ${w.cal2}: ${w.type}`;
              warnings.push({ path, severity: 'warning', msg: tf('relation.integrity.date_calendar_consistency', { col: colName, msg }) });
            });
          }
        }
      }
    });
  });

  return { issues, warnings, info };
}

/**
 * Runs the integrity check on the current relation and displays results in a modal dialog.
 * Calls `checkRelationIntegrity` with `st.relation`, then builds a DOM overlay containing:
 * - A header with the title (translated via `t('relation.integrity.title')`) and a close button.
 * - A summary bar showing counts of errors, warnings, and info entries
 *   (using `tf()` for pluralized/parameterized translations).
 * - A scrollable body listing each entry with severity icon (❌/⚠️/ℹ️), optional path, and message.
 * The dialog is appended to `document.body` and can be dismissed by clicking the close button
 * or clicking outside the dialog on the overlay.
 *
 * Pattern: Imperative DOM construction (no framework). Uses CSS classes from relation-instance.css
 * (integrity-check-dialog, integrity-check-header, etc.) and confirm-dialog-overlay for the backdrop.
 *
 * Note: The function assumes `t()` and `tf()` are available as globals. If the relation has
 * many nested relations (in file or relation columns), the check is recursive and the dialog
 * could become very long.
 *
 * @param {Object} st - The application state object, must have `st.relation` as the relation definition.
 * @returns {void}
 */
export function performIntegrityCheck(st) {
  const result = checkRelationIntegrity(st.relation);
  const allEntries = [
    ...result.issues,
    ...result.warnings,
    ...result.info
  ];

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'integrity-check-dialog';

  const header = document.createElement('div');
  header.className = 'integrity-check-header';
  const title = document.createElement('h3');
  title.textContent = t('relation.integrity.title');
  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn btn-outline integrity-check-close';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => overlay.remove());
  header.appendChild(title);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  const summary = document.createElement('div');
  summary.className = 'integrity-check-summary';
  const errCount = result.issues.length;
  const warnCount = result.warnings.length;
  const infoCount = result.info.length;

  if (errCount === 0 && warnCount === 0) {
    summary.innerHTML = `<span class="integrity-ok">✔ ${t('relation.integrity.all_ok')}</span>`;
  } else {
    summary.innerHTML = `<span class="integrity-errors">${tf('relation.integrity.error_count', {count: errCount})}</span> · <span class="integrity-warnings">${tf('relation.integrity.warning_count', {count: warnCount})}</span> · <span class="integrity-info">${tf('relation.integrity.info_count', {count: infoCount})}</span>`;
  }
  dialog.appendChild(summary);

  const body = document.createElement('div');
  body.className = 'integrity-check-body';

  if (allEntries.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.textContent = t('relation.integrity.no_issues');
    body.appendChild(emptyMsg);
  } else {
    allEntries.forEach(entry => {
      const row = document.createElement('div');
      row.className = `integrity-entry integrity-${entry.severity}`;
      const icon = entry.severity === 'error' ? '❌' : entry.severity === 'warning' ? '⚠️' : 'ℹ️';
      for (const [cls, text] of [['icon', icon], ['path', entry.path === 'root' ? '' : entry.path], ['msg', entry.msg]]) {
        if (!text) continue;
        const span = document.createElement('span');
        span.className = 'integrity-' + cls;
        span.textContent = text;
        row.append(span, ' ');
      }
      body.appendChild(row);
    });
  }

  dialog.appendChild(body);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
}

