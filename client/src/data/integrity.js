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
// - `all_entities` is referenced as a free variable (assumed global) inside
//   association bidirectional checks — if not defined, throws ReferenceError.
// - `t()` and `tf()` translation functions are also assumed global.
// - `CALENDAR_DEFINITIONS` is referenced as a free variable in date checks.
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
export const KNOWN_COLUMN_KINDS = new Set(['id', 'string', 'int', 'float', 'boolean', 'textarea', 'relation', 'date', 'datetime', 'time', 'select', 'password', 'email', 'tel', 'url', 'search', 'color', 'radio', 'file', 'multi_text', 'multi_string', 'multi_int', 'multi_float', 'multi_boolean', 'multi_date', 'multi_datetime', 'multi_time', 'multi_select', 'multi_textarea', 'multi_email', 'multi_tel', 'multi_url', 'multi_color', 'multi_search', 'guid', 'ulid', 'credit_card', 'bank_account', 'isbn', 'regular_expression', 'fid', 'code', 'object', 'set', 'bag', 'tuple', 'variable', 'constant', 'addition', 'subtraction', 'multiplication', 'division', 'exponentiation', 'square_root', 'nth_root', 'modulus', 'negation_sign', 'sine', 'cosine', 'tangent', 'arcsine', 'arccosine', 'arctangent', 'cosecant', 'secant', 'cotangent', 'arccosecant', 'arcsecant', 'arccotangent', 'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch', 'arcsinh', 'arccosh', 'arctanh', 'arccoth', 'arcsech', 'arccsch', 'natural_log', 'logarithm', 'derivative', 'integral', 'summation', 'product_op', 'factorial', 'parentheses', 'equals', 'not_equals', 'greater_than', 'less_than', 'greater_or_equal', 'less_or_equal', 'not', 'and', 'or', 'xor', 'implies', 'equivalent', 'belongs_to', 'not_belongs_to', 'contained_in', 'not_contained_in', 'strictly_contained_in', 'not_strictly_contained_in', 'contains', 'strictly_contains', 'universal_quantifier', 'existential_quantifier', 'monomial', 'polynomial', 'floor', 'ceiling', 'min', 'max', 'gcd', 'lcm', 'binomial_coefficient', 'percentage', 'union_set', 'intersection_set', 'set_difference', 'complement', 'cartesian_product', 'power_set', 'cardinality', 'empty_set', 'interval', 'function_application', 'function_definition', 'composition', 'partial_derivative', 'limit', 'vector', 'matrix', 'determinant', 'transpose', 'dot_product', 'cross_product', 'nand', 'nor', 'tautology', 'contradiction', 'unique_existence', 'pi', 'euler_number', 'imaginary_unit', 'number_set']);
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
  'qr_code', 'tabsheet', 'accordion', 'object', 'group',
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
  'interface_width', 'mandatory', 'recomended', 'prefix', 'suffix',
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
  'showhide', 'setvalue'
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
export const KNOWN_RELATION_KEYS = new Set(['pot', 'name', 'guid', 'columns', 'items', 'options', 'rel_options', 'saved', 'log', 'title']);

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

  if (!relation || typeof relation !== 'object') {
    issues.push({ path, severity: 'error', msg: 'Relation is not a valid object.' });
    return { issues, warnings, info };
  }

  if (relation.pot !== 'relation') {
    issues.push({ path, severity: 'error', msg: `"pot" deve ser "relation", encontrado: "${relation.pot}".` });
  }

  Object.keys(relation).forEach(key => {
    if (!KNOWN_RELATION_KEYS.has(key)) {
      warnings.push({ path, severity: 'warning', msg: `Atributo desconhecido na relation: "${key}".` });
    }
  });

  if (typeof relation.columns !== 'object' || relation.columns === null || Array.isArray(relation.columns)) {
    issues.push({ path, severity: 'error', msg: '"columns" deve ser um objecto.' });
    return { issues, warnings, info };
  }

  const columnNames = Object.keys(relation.columns);
  const columnKinds = Object.values(relation.columns);
  const numCols = columnNames.length;

  if (numCols === 0) {
    warnings.push({ path, severity: 'warning', msg: 'Relation não tem colunas definidas.' });
  }

  let hasId = false;
  columnKinds.forEach((kind, idx) => {
    const colName = columnNames[idx];
    if (typeof kind === 'string') {
      if (!KNOWN_COLUMN_KINDS.has(kind)) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": kind desconhecido "${kind}".` });
      }
      if (kind === 'id') hasId = true;
    } else if (typeof kind === 'object' && kind !== null && !Array.isArray(kind)) {
      if (Array.isArray(kind.attribute_kind)) {
        kind.attribute_kind.forEach(ak => {
          if (!KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE.has(ak)) {
            warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": attribute_kind desconhecido "${ak}".` });
          }
        });
        Object.keys(kind).forEach(attKey => {
          if (!KNOWN_ATT_KEYS.has(attKey)) {
            info.push({ path, severity: 'info', msg: `Coluna "${colName}": propriedade att desconhecida "${attKey}".` });
          }
        });
      } else {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": objecto att sem "attribute_kind" válido.` });
      }
    } else {
      issues.push({ path, severity: 'error', msg: `Coluna "${colName}": kind deve ser uma string ou um objecto att, encontrado ${typeof kind}.` });
    }
  });

  if (!hasId) {
    warnings.push({ path, severity: 'warning', msg: 'Nenhuma coluna do tipo "id" encontrada.' });
  }

  // ShowHide / SetValue: validate that referenced columns exist.
  const columnNameSet = new Set(columnNames);
  /** @param {Array} list @param {string} colName @param {string} ctx @description Reports condition columns that do not exist. */
  const checkConditionColumns = (list, colName, ctx) => {
    if (!Array.isArray(list)) return;
    list.forEach(cond => {
      if (!cond || typeof cond !== 'object') return;
      if (!cond.column) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${ctx}): condição sem "column".` });
        return;
      }
      if (!columnNameSet.has(cond.column)) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" (${ctx}): condição refere coluna inexistente "${cond.column}".` });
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
            if (!action.target) {
              warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (setvalue[${ri}].actions[${ai}]): acção sem "target".` });
            } else if (!columnNameSet.has(action.target)) {
              issues.push({ path, severity: 'error', msg: `Coluna "${colName}" (setvalue[${ri}].actions[${ai}]): "target" refere coluna inexistente "${action.target}".` });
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
      warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": association sem counterparts definidos.` });
      return;
    }
    assocCfg.counterparts.forEach((cp, cpIdx) => {
      const cpEntity = cp.counterpart_entity;
      const cpAtt = cp.counterpart_association_att;
      if (!cpEntity) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" counterpart #${cpIdx + 1}: "counterpart_entity" em falta.` });
        return;
      }
      if (!cpAtt) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" → "${cpEntity}": "counterpart_association_att" em falta.` });
        return;
      }
      const cpJson = all_entities[cpEntity];
      if (!cpJson) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" → "${cpEntity}": entidade não encontrada em all_entities.` });
        return;
      }
      const cpColumns = cpJson.columns;
      if (!cpColumns || typeof cpColumns !== 'object') {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" → "${cpEntity}": entidade sem columns válidas.` });
        return;
      }
      const cpColDef = cpColumns[cpAtt];
      if (cpColDef === undefined) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" → "${cpEntity}": atributo "${cpAtt}" não existe na entidade.` });
        return;
      }
      if (typeof cpColDef !== 'object' || cpColDef === null || !Array.isArray(cpColDef.attribute_kind) || !cpColDef.attribute_kind.includes('association')) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" → "${cpEntity}.${cpAtt}": atributo não é do tipo association.` });
        return;
      }
      const cpAssoc = cpColDef.association;
      if (!cpAssoc || !Array.isArray(cpAssoc.counterparts) || cpAssoc.counterparts.length === 0) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" → "${cpEntity}.${cpAtt}": association sem counterparts.` });
        return;
      }
      const backRef = cpAssoc.counterparts.find(
        bcp => bcp.counterpart_entity === relationName && bcp.counterpart_association_att === colName
      );
      if (!backRef) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" → "${cpEntity}.${cpAtt}": não tem referência de volta para "${relationName}.${colName}".` });
      } else {
        info.push({ path, severity: 'info', msg: `Coluna "${colName}" ↔ "${cpEntity}.${cpAtt}": associação bidirecional válida.` });
      }
    });
  });

  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const colName = columnNames[idx];
    const inGroup = kind.in_group;
    if (inGroup && typeof inGroup === 'string' && inGroup !== '') {
      if (inGroup === colName) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}": in_group referencia a si própria.` });
      } else if (!columnNames.includes(inGroup)) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}": in_group referencia "${inGroup}" que não existe.` });
      } else {
        const targetDef = relation.columns[inGroup];
        if (!targetDef || typeof targetDef !== 'object' || !Array.isArray(targetDef.attribute_kind)) {
          issues.push({ path, severity: 'error', msg: `Coluna "${colName}": in_group referencia "${inGroup}" que não é um atributo att.` });
        } else {
          const targetActiveKind = targetDef._active_kind || targetDef.attribute_kind[0];
          if (targetActiveKind !== 'group' && targetActiveKind !== 'tabsheet' && targetActiveKind !== 'accordion') {
            issues.push({ path, severity: 'error', msg: `Coluna "${colName}": in_group referencia "${inGroup}" que não é um contentor (group/tabsheet/accordion) (é "${targetActiveKind}").` });
          }
        }
      }
    }
    const activeKind = kind._active_kind || kind.attribute_kind[0];
    if ((activeKind === 'group' || activeKind === 'tabsheet' || activeKind === 'accordion') && kind[activeKind] && Array.isArray(kind[activeKind].dynamic_items)) {
      kind[activeKind].dynamic_items.forEach(memberName => {
        if (!columnNames.includes(memberName)) {
          warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${activeKind}): dynamic_items contém "${memberName}" que não existe como coluna.` });
        }
      });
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
          warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${activeKind}): filtro para "${filterColName}" tem formato inválido.` });
          return;
        }
        if (!filterDef.type || (filterDef.type !== 'values' && filterDef.type !== 'criteria')) {
          warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${activeKind}): filtro para "${filterColName}" tem tipo inválido "${filterDef.type}" (esperado "values" ou "criteria").` });
        }
        if (filterDef.type === 'values' && !Array.isArray(filterDef.values)) {
          warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${activeKind}): filtro "values" para "${filterColName}" não contém array de valores.` });
        }
        if (filterDef.type === 'criteria' && (!filterDef.criteria || typeof filterDef.criteria !== 'object')) {
          warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}" (${activeKind}): filtro "criteria" para "${filterColName}" não contém objecto de critérios.` });
        }
      });
    }
  });

  if (!Array.isArray(relation.items)) {
    issues.push({ path, severity: 'error', msg: '"items" deve ser um array.' });
  } else {
    info.push({ path, severity: 'info', msg: `${relation.items.length} registos, ${numCols} colunas.` });

    const idColIdx = columnNames.indexOf(columnNames.find((_, i) => _rb('resolveColumnKind')(columnKinds[i]) === 'id'));
    const seenIds = new Set();

    relation.items.forEach((row, rowIdx) => {
      if (!Array.isArray(row)) {
        issues.push({ path, severity: 'error', msg: `Registo #${rowIdx + 1}: deve ser um array, encontrado ${typeof row}.` });
        return;
      }

      if (row.length !== numCols) {
        issues.push({ path, severity: 'error', msg: `Registo #${rowIdx + 1}: tem ${row.length} valores, esperados ${numCols}.` });
      }

      row.forEach((cellValue, colIdx) => {
        if (colIdx >= numCols) return;
        const kindRaw = columnKinds[colIdx];
        const kind = _rb('resolveColumnKind')(kindRaw);
        const colName = columnNames[colIdx];
        const cellPath = `${path} → registo #${rowIdx + 1} → "${colName}"`;

        if (cellValue === null || cellValue === undefined || cellValue === '') return;

        if (kind === 'int') {
          const parsed = Number(cellValue);
          if (isNaN(parsed) || (typeof cellValue === 'string' && cellValue.trim() === '')) {
            warnings.push({ path: cellPath, severity: 'warning', msg: `Valor "${cellValue}" não é um inteiro válido.` });
          } else if (!Number.isInteger(parsed) && typeof cellValue !== 'string') {
            warnings.push({ path: cellPath, severity: 'warning', msg: `Valor ${cellValue} é decimal, esperado inteiro.` });
          }
        } else if (kind === 'float' || kind === 'range') {
          const parsed = Number(cellValue);
          if (isNaN(parsed) || (typeof cellValue === 'string' && cellValue.trim() === '')) {
            warnings.push({ path: cellPath, severity: 'warning', msg: `Valor "${cellValue}" não é um número válido.` });
          }
        } else if (kind === 'boolean') {
          const valid = [true, false, 'true', 'false', '0', '1', 0, 1];
          if (!valid.includes(cellValue)) {
            warnings.push({ path: cellPath, severity: 'warning', msg: `Valor "${cellValue}" não é booleano válido.` });
          }
        } else if (kind === 'file') {
          if (typeof cellValue === 'object' && cellValue !== null && cellValue.pot === 'relation') {
            if (cellValue.columns && cellValue.columns.data) {
              warnings.push({ path: cellPath, severity: 'warning', msg: `Coluna ficheiro "${colName}" contém coluna "data" com dados base64. Esta coluna não deve existir.` });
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
            issues.push({ path: cellPath, severity: 'error', msg: `ID duplicado: "${cellValue}".` });
          }
          seenIds.add(String(cellValue));
        }
      });
    });
  }

  if (relation.rel_options && typeof relation.rel_options === 'object') {
    Object.keys(relation.rel_options).forEach(key => {
      if (!getKnownRelOptionsKeys().has(key)) {
        warnings.push({ path, severity: 'warning', msg: `rel_options: propriedade desconhecida "${key}".` });
      }
    });

    const ro = relation.rel_options;
    if (ro.editable !== undefined && typeof ro.editable !== 'boolean') {
      warnings.push({ path, severity: 'warning', msg: `rel_options.editable deve ser boolean, encontrado ${typeof ro.editable}.` });
    }
    if (ro.show_multicheck !== undefined && typeof ro.show_multicheck !== 'boolean') {
      warnings.push({ path, severity: 'warning', msg: `rel_options.show_multicheck deve ser boolean, encontrado ${typeof ro.show_multicheck}.` });
    }
    ['general_view_options', 'general_always_visible_options', 'general_line_options', 'general_multi_options'].forEach(arrKey => {
      if (ro[arrKey] !== undefined && !Array.isArray(ro[arrKey])) {
        issues.push({ path, severity: 'error', msg: `rel_options.${arrKey} deve ser um array.` });
      }
    });
    if (ro.hierarchy_show_column && typeof ro.hierarchy_show_column === 'string' && ro.hierarchy_show_column !== '') {
      if (!columnNames.includes(ro.hierarchy_show_column)) {
        issues.push({ path, severity: 'error', msg: `rel_options.hierarchy_show_column: coluna "${ro.hierarchy_show_column}" não existe na relação.` });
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
      warnings.push({ path, severity: 'warning', msg: `rel_options.order: DragDrop_Order está ativo mas a coluna "${orderColName}" não existe na relação.` });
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
        warnings.push({ path, severity: 'warning', msg: `Coluna "${orderColName}": contém valores não numéricos.` });
      }
      if (hasNonOdd) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${orderColName}": contém valores que não são ímpares. Os valores de ordem devem ser números ímpares (1, 3, 5, ...).` });
      }
      if (hasDuplicate) {
        issues.push({ path, severity: 'error', msg: `Coluna "${orderColName}": contém valores de ordem duplicados.` });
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
          info.push({ path, severity: 'info', msg: `Coluna "${orderColName}": os valores de ordem não estão em sequência crescente.` });
        }
      }

      if (orderValues.length > 0 && !hasNonNumeric && !hasNonOdd && !hasDuplicate) {
        info.push({ path, severity: 'info', msg: `Coluna "${orderColName}": ${orderValues.length} valores de ordem válidos (ímpares).` });
      }
    }
  }

  if (relation.options && typeof relation.options !== 'object') {
    warnings.push({ path, severity: 'warning', msg: '"options" deve ser um objecto.' });
  }

  if (relation.title && typeof relation.title !== 'object') {
    warnings.push({ path, severity: 'warning', msg: '"title" deve ser um objecto i18n (ex: {pt: "...", en: "..."}).' });
  }

  columnKinds.forEach((kind, idx) => {
    if (typeof kind !== 'object' || kind === null || !Array.isArray(kind.attribute_kind)) return;
    const colName = columnNames[idx];
    if (kind.attribute_kind.includes('select') || kind.attribute_kind.includes('radio_button')) {
      const hasAttOptions = kind.options && typeof kind.options === 'object' && Object.keys(kind.options).length > 0;
      const hasExternalOptions = relation.options && relation.options[colName] && typeof relation.options[colName] === 'object' && Object.keys(relation.options[colName]).length > 0;
      if (!hasAttOptions && hasExternalOptions) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": options de select/radio estão em .options["${colName}"] em vez de dentro do att .options. Mover para dentro do att para melhor encapsulamento.` });
      }
      if (!hasAttOptions && !hasExternalOptions) {
        warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": attribute_kind "${kind.attribute_kind[0]}" sem options definidas.` });
      }
    }
    if (!kind.attribute_kind.includes('date')) return;
    const dateCfg = kind.date;
    if (!dateCfg || typeof dateCfg !== 'object') {
      warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": attribute_kind "date" sem configuração "date".` });
      return;
    }
    if (!Array.isArray(dateCfg.calendar_s) || dateCfg.calendar_s.length === 0) {
      warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": "date.calendar_s" deve ser um array não vazio de calendários.` });
      return;
    }
    dateCfg.calendar_s.forEach((calEntry, cIdx) => {
      const calId = calEntry.calendar;
      if (!calId) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" calendar_s[${cIdx}]: "calendar" em falta.` });
        return;
      }
      const calDef = CALENDAR_DEFINITIONS[calId];
      if (!calDef) {
        issues.push({ path, severity: 'error', msg: `Coluna "${colName}" calendar_s[${cIdx}]: calendário desconhecido "${calId}".` });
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
              warnings.push({ path, severity: 'warning', msg: `Coluna "${colName}": ${msg}` });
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
      const pathSpan = entry.path !== 'root' ? `<span class="integrity-path">${entry.path}</span> ` : '';
      row.innerHTML = `<span class="integrity-icon">${icon}</span>${pathSpan}<span class="integrity-msg">${entry.msg}</span>`;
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

