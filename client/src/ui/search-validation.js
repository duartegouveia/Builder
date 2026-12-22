import { validSearchField, getFieldRefType, getFieldRefName } from './field-tree-selector.js';
import { compatibleTypes, numericType } from '../core/search-keys.js';

export function aggregateLabel(st, agg) {
  return agg.as || agg.fn + '_' + getFieldRefName(st, agg.col);
}

export function havingOperator(op) {
  return ({ '=': 'eq', '!=': 'neq', '≠': 'neq', '>': 'gt', '<': 'lt', '>=': 'gte', '<=': 'lte' })[op] ?? op;
}

function finite(v) {
  return (typeof v === 'number' || typeof v === 'string') && String(v).trim() !== '' && Number.isFinite(Number(v));
}

export function joinIssue(left, right, op, t) {
  if (op.joinType === 'cross') return '';
  if (!['inner','right','left'].includes(op.joinType) || !Array.isArray(op.onColumns) || !op.onColumns.length ||
      op.onColumns.some(m => !validSearchField(left, m?.left) || !validSearchField(right, m?.right))) {
    return t('relation.advsearch.bad_keys');
  }
  for (const pair of op.onColumns) {
    const a = getFieldRefType(left, pair.left), b = getFieldRefType(right, pair.right);
    if (!compatibleTypes(a, b)) return t('relation.advsearch.bad_types') + ` (${a} ≠ ${b})`;
  }
  return '';
}

// Every operation selects indices in the base layout. Neither HAVING nor a
// match filter exposes aggregate labels / right columns to subsequent steps.
export function inspectSearch(st, pipeline, entities, resolve, operators, t) {
  const missing = new Set(), regex = new Set(), shapes = new Set(), mismatches = new Set();
  const stageErrors = pipeline.map(op => {
    const errors = new Set();
    function field(ref, state = st, prefix = '') {
      if (validSearchField(state, ref)) return true;
      const name = ref == null ? '' : prefix + ref;
      if (name) missing.add(name);
      errors.add(t('relation.advsearch.bad_field') + (name ? ': ' + name : ''));
      return false;
    }
    if (op.type === 'set' || op.type === 'join') {
      const name = op.withRelation;
      const target = name && Object.hasOwn(entities, name) && entities[name];
      if (!target?.columns || !Array.isArray(target.items) || !Object.keys(target.columns).length) {
        if (name && !target) missing.add(name);
        errors.add(t('relation.advsearch.select_relation') + (name ? ': ' + name : ''));
      }
      const { names, types } = resolve(target?.columns || {});
      if (op.type === 'join') {
        if (op.joinType !== 'cross') {
          const right = { columnNames: names, columnTypes: types, relation: target };
          for (const pair of Array.isArray(op.onColumns) ? op.onColumns : []) {
            field(pair?.left);
            field(pair?.right, right, name + '.');
          }
          const issue = joinIssue(st, right, op, t);
          if (issue) errors.add(issue);
        }
      } else if (target?.columns) {
        if (!['intersection','difference','union'].includes(op.setOp)) errors.add(t('relation.advsearch.operation'));
        const common = st.columnNames.filter(n => names.includes(n));
        if (!common.length) {
          shapes.add(name + ' (none shared)');
          errors.add(t('relation.advsearch.no_shared_columns'));
        }
        const differences = [];
        for (const col of common) {
          const a = st.columnTypes[st.columnNames.indexOf(col)], b = types[names.indexOf(col)];
          if (!compatibleTypes(a,b)) differences.push(`${col}: ${a} ≠ ${b}`);
        }
        if (differences.length) {
          const detail = `${name} (${differences.join(', ')})`;
          mismatches.add(detail);
          errors.add(t('relation.advsearch.bad_types') + ': ' + detail);
        }
      }
    } else if (op.type === 'groupby') {
      if (!op.groupColumns?.length) errors.add(t('relation.advsearch.group_columns'));
      for (const ref of op.groupColumns || []) field(ref);
      const labels = [];
      for (const agg of op.aggregations || []) {
        const label = aggregateLabel(st, agg);
        field(agg.col);
        if (labels.includes(label) || !String(label).trim() || (agg.fn !== 'count' &&
          (!['sum','avg','min','max'].includes(agg.fn) || !numericType(getFieldRefType(st, agg.col))))) {
          errors.add(t('relation.advsearch.bad_agg'));
        }
        labels.push(label);
      }
      for (const c of op.having?.criteria || []) {
        const valid = Number.isInteger(c.col) ? c.col >= 0 && c.col < labels.length : labels.includes(c.col);
        if (!valid || !['and','or'].includes(op.having.logic ?? 'and') || !['eq','neq','lt','gt','lte','gte','between'].includes(havingOperator(c.op)) || !finite(c.value) ||
            (c.op === 'between' && (!finite(c.value2) || Number(c.value2) < Number(c.value)))) errors.add(t('relation.advsearch.bad_having'));
      }
    } else if (!op.type || op.type === 'filter') {
      if (!op.criteria?.length) errors.add(t('relation.advsearch.add_criterion'));
      for (const c of op.criteria || []) {
        const type = getFieldRefType(st, c.col);
        if (field(c.col) && (!operators(type).some(o => o.value === c.op) ||
            (numericType(type) && ['eq','neq','lt','gt','lte','gte','between'].includes(c.op) &&
            (!finite(c.value) || (c.op === 'between' && !finite(c.value2)))))) errors.add(t('relation.advsearch.bad_filter'));
        if (c.op === 'regex') {
          try { new RegExp(c.value, 'i'); } catch (e) { regex.add(e.message); errors.add(t('relation.advsearch.bad_filter') + ': ' + e.message); }
        }
      }
    } else errors.add(t('relation.advsearch.operation'));
    return [...errors].join(' · ');
  });
  return { valid: !stageErrors.some(Boolean), stageErrors, missingColumns: [...missing], regexErrors: [...regex],
    incompatibleSets: [...shapes], typeMismatchedSets: [...mismatches] };
}
