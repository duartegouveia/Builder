import { CARDINALITY_BLOCKED_ALWAYS_VISIBLE } from '../core/constants.js';

let _deps = {};

export function setAdvancedSearchDeps(deps) {
  _deps = deps;
}

function t(k) { return (_deps.t || (typeof window !== 'undefined' && window.t) || function(x) { return x; })(k); }
function tf(k, p) { return (_deps.tf || (typeof window !== 'undefined' && window.tf) || function(x) { return x; })(k, p); }
function el(sel, st) { return _deps.el ? _deps.el(sel, st) : null; }
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : ''; }
function isAssociationAtt(att) { return _deps.isAssociationAtt ? _deps.isAssociationAtt(att) : false; }
function getAssociationConfig(att) { return _deps.getAssociationConfig ? _deps.getAssociationConfig(att) : null; }
function isPointerAtt(att) { return _deps.isPointerAtt ? _deps.isPointerAtt(att) : false; }
function getPointerConfig(att) { return _deps.getPointerConfig ? _deps.getPointerConfig(att) : null; }
function resolveAttColumns(cols) { return _deps.resolveAttColumns ? _deps.resolveAttColumns(cols) : { names: [], types: [], atts: [] }; }
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }
function applyFilters(st) { if (_deps.applyFilters) _deps.applyFilters(st); }
function applySorting(st) { if (_deps.applySorting) _deps.applySorting(st); }
function updateJsonOutput(st) { if (_deps.updateJsonOutput) _deps.updateJsonOutput(st); }
function showContentBasedOnMode(st, cb, title, footer) { return _deps.showContentBasedOnMode ? _deps.showContentBasedOnMode(st, cb, title, footer) : null; }
function getDetailPanel(st) { return _deps.getDetailPanel ? _deps.getDetailPanel(st) : null; }
function closeAllMenus() { if (_deps.closeAllMenus) _deps.closeAllMenus(); }
function isCardinalityMaxReached(st) { return _deps.isCardinalityMaxReached ? _deps.isCardinalityMaxReached(st) : false; }
function getHighlightedRow(st) { return _deps.getHighlightedRow ? _deps.getHighlightedRow(st) : null; }
function handleRowOperation(st, idx, action) { if (_deps.handleRowOperation) _deps.handleRowOperation(st, idx, action); }
function openSelectOneDialog(st) { if (_deps.openSelectOneDialog) _deps.openSelectOneDialog(st); }
function openSelectManyDialog(st) { if (_deps.openSelectManyDialog) _deps.openSelectManyDialog(st); }
function openChooseManyDialog(st) { if (_deps.openChooseManyDialog) _deps.openChooseManyDialog(st); }
function showImportDialog(st) { if (_deps.showImportDialog) _deps.showImportDialog(st); }
function showExportDialog(st) { if (_deps.showExportDialog) _deps.showExportDialog(st); }
function performIntegrityCheck(st) { if (_deps.performIntegrityCheck) _deps.performIntegrityCheck(st); }
function logOperation(st, op) { if (_deps.logOperation) _deps.logOperation(st, op); }
function getRowId(st, row) { return _deps.getRowId ? _deps.getRowId(st, row) : null; }
function getRelationContainer(st) { return _deps.getRelationContainer ? _deps.getRelationContainer(st) : null; }
function parseTimeToMs(s) { return _deps.parseTimeToMs ? _deps.parseTimeToMs(s) : 0; }
function setFilteredIndices(st, arr) { if (_deps.setFilteredIndices) _deps.setFilteredIndices(st, arr); }
function setSortedIndices(st, arr) { if (_deps.setSortedIndices) _deps.setSortedIndices(st, arr); }
function getFilteredIndices(st) { return _deps.getFilteredIndices ? _deps.getFilteredIndices(st) : []; }
function getUiState(st) { return _deps.getUiState ? _deps.getUiState(st) : {}; }
function clearDetailPanel(st) { if (_deps.clearDetailPanel) _deps.clearDetailPanel(st); }
function outputRelationState(st) { if (_deps.outputRelationState) _deps.outputRelationState(st); }
function outputRelationStateFull(st) { if (_deps.outputRelationStateFull) _deps.outputRelationStateFull(st); }
function getColumnOptions(st, name) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, name) : {}; }
function getAllEntities() { return _deps.all_entities || {}; }
function showTemplateEnterDialog(st) { if (_deps.showTemplateEnterDialog) _deps.showTemplateEnterDialog(st); }
function showTemplateApplyDialog(st) { if (_deps.showTemplateApplyDialog) _deps.showTemplateApplyDialog(st); }
function isTemplateModeActive() { return _deps.isTemplateMode ? _deps.isTemplateMode() : false; }
function getActiveItemsForSt(st) { return _deps.getActiveItems ? _deps.getActiveItems(st) : (st.relation ? st.relation.items : []); }
function generateDemoDataForEntity(st, count) { return _deps.generateDemoDataForEntity ? _deps.generateDemoDataForEntity(st, count) : []; }
function getColumnGenerationInfo(st) { return _deps.getColumnGenerationInfo ? _deps.getColumnGenerationInfo(st) : { generate: [], skip: [] }; }

export function getOperatorsForType(type) {
  const common = [
    { value: 'is_null', label: t('relation.filter.op_is_null') },
    { value: 'is_not_null', label: t('relation.filter.op_is_not_null') },
    { value: 'in_list', label: t('relation.filter.op_in_list') },
    { value: 'not_in_list', label: t('relation.filter.op_not_in_list') }
  ];
  if (type === 'boolean') {
    return [
      { value: 'is_true', label: t('relation.filter.op_is_true') },
      { value: 'is_false', label: t('relation.filter.op_is_false') },
      { value: 'is_null', label: t('relation.filter.op_is_null') }
    ];
  }
  if (type === 'string' || type === 'textarea' || type === 'select') {
    return [
      { value: 'equals', label: t('relation.filter.op_equals') },
      { value: 'not_equals', label: t('relation.filter.op_not_equals') },
      { value: 'contains', label: t('relation.filter.op_contains') },
      { value: 'starts_with', label: t('relation.filter.op_starts_with') },
      { value: 'ends_with', label: t('relation.filter.op_ends_with') },
      { value: 'regex', label: t('relation.filter.op_regex') },
      ...common
    ];
  }
  if (type === 'int' || type === 'float' || type === 'range' || type === 'number') {
    return [
      { value: 'eq', label: '=' },
      { value: 'neq', label: '≠' },
      { value: 'gt', label: '>' },
      { value: 'gte', label: '≥' },
      { value: 'lt', label: '<' },
      { value: 'lte', label: '≤' },
      { value: 'between', label: t('relation.filter.op_between') },
      ...common
    ];
  }
  if (type === 'date' || type === 'datetime' || type === 'time') {
    return [
      { value: 'eq', label: '=' },
      { value: 'neq', label: '≠' },
      { value: 'gt', label: '>' },
      { value: 'gte', label: '≥' },
      { value: 'lt', label: '<' },
      { value: 'lte', label: '≤' },
      { value: 'between', label: t('relation.filter.op_between') },
      ...common
    ];
  }
  return [
    { value: 'equals', label: t('relation.filter.op_equals') },
    ...common
  ];
}

export function getInputTypeForColumn(type, op) {
  if (op === 'in_list' || op === 'not_in_list') return 'text';
  if (type === 'int' || type === 'float' || type === 'range' || type === 'number') return 'number';
  if (type === 'date') return 'date';
  if (type === 'datetime') return 'datetime-local';
  if (type === 'time') return 'time';
  return 'text';
}

export function buildCriterionRow(st, criterion, onChange, onRemove) {
  const row = document.createElement('div');
  row.className = 'adv-search-criterion';
  row.setAttribute('data-testid', 'adv-search-criterion');

  const colSelect = document.createElement('select');
  colSelect.className = 'col-select';
  colSelect.setAttribute('data-testid', 'adv-criterion-col');
  st.columnNames.forEach((name, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = getAttDisplayName(st, idx);
    if (idx === criterion.col) opt.selected = true;
    colSelect.appendChild(opt);
  });

  const opSelect = document.createElement('select');
  opSelect.className = 'op-select';
  opSelect.setAttribute('data-testid', 'adv-criterion-op');

  function populateOps() {
    const colType = st.columnTypes[criterion.col] || 'string';
    const ops = getOperatorsForType(colType);
    opSelect.innerHTML = '';
    ops.forEach(o => {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      if (o.value === criterion.op) opt.selected = true;
      opSelect.appendChild(opt);
    });
    if (!ops.find(o => o.value === criterion.op)) {
      criterion.op = ops[0].value;
      opSelect.value = ops[0].value;
    }
  }
  populateOps();

  const valContainer = document.createElement('span');
  valContainer.style.display = 'inline-flex';
  valContainer.style.gap = '4px';
  valContainer.style.alignItems = 'center';

  function buildValueInputs() {
    valContainer.innerHTML = '';
    const op = criterion.op;
    const noValueOps = ['is_null', 'is_not_null', 'is_true', 'is_false'];
    if (noValueOps.includes(op)) return;

    const colType = st.columnTypes[criterion.col] || 'string';
    const inputType = getInputTypeForColumn(colType, op);

    const inp = document.createElement('input');
    inp.type = inputType;
    inp.className = 'val-input';
    inp.setAttribute('data-testid', 'adv-criterion-value');
    inp.value = criterion.value != null ? criterion.value : '';
    if (op === 'in_list' || op === 'not_in_list') {
      inp.placeholder = t('relation.advsearch.val_placeholder');
    }
    inp.addEventListener('input', () => {
      criterion.value = inp.value;
      onChange();
    });
    valContainer.appendChild(inp);

    if (op === 'between') {
      const lbl = document.createElement('span');
      lbl.textContent = '–';
      lbl.style.color = 'var(--muted-foreground)';
      valContainer.appendChild(lbl);
      const inp2 = document.createElement('input');
      inp2.type = inputType;
      inp2.className = 'val-input';
      inp2.setAttribute('data-testid', 'adv-criterion-value2');
      inp2.value = criterion.value2 != null ? criterion.value2 : '';
      inp2.addEventListener('input', () => {
        criterion.value2 = inp2.value;
        onChange();
      });
      valContainer.appendChild(inp2);
    }
  }
  buildValueInputs();

  const notBtn = document.createElement('button');
  notBtn.className = 'not-toggle' + (criterion.not ? ' active' : '');
  notBtn.textContent = t('relation.advsearch.not');
  notBtn.setAttribute('data-testid', 'adv-criterion-not');
  notBtn.addEventListener('click', () => {
    criterion.not = !criterion.not;
    notBtn.className = 'not-toggle' + (criterion.not ? ' active' : '');
    onChange();
  });

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove-criterion';
  removeBtn.textContent = '✕';
  removeBtn.setAttribute('data-testid', 'adv-criterion-remove');
  removeBtn.addEventListener('click', onRemove);

  colSelect.addEventListener('change', () => {
    criterion.col = parseInt(colSelect.value);
    populateOps();
    criterion.op = opSelect.value;
    criterion.value = '';
    criterion.value2 = '';
    buildValueInputs();
    onChange();
  });

  opSelect.addEventListener('change', () => {
    criterion.op = opSelect.value;
    criterion.value = '';
    criterion.value2 = '';
    buildValueInputs();
    onChange();
  });

  row.appendChild(notBtn);
  row.appendChild(colSelect);
  row.appendChild(opSelect);
  row.appendChild(valContainer);
  row.appendChild(removeBtn);
  return row;
}

export function evaluateCriterion(row, criterion, st) {
  const colIdx = criterion.col;
  const value = row[colIdx];
  const op = criterion.op;
  const colType = st.columnTypes[colIdx] || 'string';
  let result = false;

  if (op === 'is_null') {
    result = value === null || value === undefined || value === '';
  } else if (op === 'is_not_null') {
    result = value !== null && value !== undefined && value !== '';
  } else if (op === 'is_true') {
    result = value === true || value === 'true' || value === 1;
  } else if (op === 'is_false') {
    result = value === false || value === 'false' || value === 0;
  } else if (op === 'in_list' || op === 'not_in_list') {
    const listStr = String(criterion.value || '');
    const list = listStr.split(',').map(v => v.trim()).filter(v => v !== '');
    const strVal = value != null ? String(value) : '';
    const found = list.some(v => v === strVal);
    result = op === 'in_list' ? found : !found;
  } else if (op === 'equals') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase() === String(criterion.value).toLowerCase(); }
  } else if (op === 'not_equals') {
    if (value === null || value === undefined) { result = true; }
    else { result = String(value).toLowerCase() !== String(criterion.value).toLowerCase(); }
  } else if (op === 'contains') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().includes(String(criterion.value).toLowerCase()); }
  } else if (op === 'starts_with') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().startsWith(String(criterion.value).toLowerCase()); }
  } else if (op === 'ends_with') {
    if (value === null || value === undefined) { result = false; }
    else { result = String(value).toLowerCase().endsWith(String(criterion.value).toLowerCase()); }
  } else if (op === 'regex') {
    if (value === null || value === undefined) { result = false; }
    else {
      try { result = new RegExp(criterion.value, 'i').test(String(value)); }
      catch { result = false; }
    }
  } else if (op === 'eq' || op === 'neq' || op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte' || op === 'between') {
    if (value === null || value === undefined) { result = false; }
    else {
      let numVal = value, compVal = criterion.value, compVal2 = criterion.value2;
      if (colType === 'int' || colType === 'float' || colType === 'range') {
        numVal = Number(value); compVal = Number(compVal);
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = Number(compVal2);
      } else if (colType === 'date' || colType === 'datetime') {
        numVal = new Date(value).getTime(); compVal = new Date(compVal).getTime();
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = new Date(compVal2).getTime();
      } else if (colType === 'time') {
        numVal = parseTimeToMs(value); compVal = parseTimeToMs(compVal);
        if (compVal2 !== undefined && compVal2 !== '') compVal2 = parseTimeToMs(compVal2);
      } else {
        numVal = String(value); compVal = String(compVal);
      }
      switch (op) {
        case 'eq': result = numVal === compVal; break;
        case 'neq': result = numVal !== compVal; break;
        case 'gt': result = numVal > compVal; break;
        case 'gte': result = numVal >= compVal; break;
        case 'lt': result = numVal < compVal; break;
        case 'lte': result = numVal <= compVal; break;
        case 'between': result = numVal >= compVal && numVal <= compVal2; break;
        default: result = true;
      }
    }
  } else {
    result = true;
  }

  return criterion.not ? !result : result;
}

export function evaluateGroup(row, group, st) {
  if (!group.criteria || group.criteria.length === 0) return true;
  if (group.logic === 'or') {
    return group.criteria.some(c => evaluateCriterion(row, c, st));
  }
  return group.criteria.every(c => evaluateCriterion(row, c, st));
}

export function executePipelineOp(st, op, currentIndices) {
  if (!op.type || op.type === 'filter') {
    return currentIndices.filter(i => evaluateGroup(st.relation.items[i], op, st));
  }
  if (op.type === 'set') return executeSetOp(st, op, currentIndices);
  if (op.type === 'join') return executeJoinOp(st, op, currentIndices);
  if (op.type === 'groupby') return executeGroupByOp(st, op, currentIndices);
  return currentIndices;
}

export function findSharedColumns(st, otherRelation) {
  const otherResolved = resolveAttColumns(otherRelation.columns);
  const shared = [];
  for (let i = 0; i < st.columnNames.length; i++) {
    const name = st.columnNames[i];
    const otherIdx = otherResolved.names.indexOf(name);
    if (otherIdx !== -1) {
      shared.push({ leftIdx: i, rightIdx: otherIdx, name: name });
    }
  }
  return { shared, otherResolved };
}

export function rowMatchesOnColumns(leftRow, rightRow, sharedCols) {
  for (const sc of sharedCols) {
    const lv = String(leftRow[sc.leftIdx] ?? '');
    const rv = String(rightRow[sc.rightIdx] ?? '');
    if (lv !== rv) return false;
  }
  return true;
}

export function executeSetOp(st, op, currentIndices) {
  const otherRelation = getAllEntities()[op.withRelation];
  if (!otherRelation || !otherRelation.items) return currentIndices;
  const { shared } = findSharedColumns(st, otherRelation);
  if (shared.length === 0) return currentIndices;
  const otherResolved = resolveAttColumns(otherRelation.columns);
  const otherItems = otherRelation.items;

  if (op.setOp === 'union') {
    return currentIndices;
  }
  if (op.setOp === 'intersection') {
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return otherItems.some(oRow => rowMatchesOnColumns(row, oRow, shared));
    });
  }
  if (op.setOp === 'difference') {
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return !otherItems.some(oRow => rowMatchesOnColumns(row, oRow, shared));
    });
  }
  return currentIndices;
}

export function executeJoinOp(st, op, currentIndices) {
  const otherRelation = getAllEntities()[op.withRelation];
  if (!otherRelation || !otherRelation.items) return currentIndices;
  const otherResolved = resolveAttColumns(otherRelation.columns);
  const onColumns = op.onColumns || [];

  if (op.joinType === 'left' || op.joinType === 'cross') {
    return currentIndices;
  }

  if (op.joinType === 'inner' || op.joinType === 'right') {
    if (onColumns.length === 0) return currentIndices;
    return currentIndices.filter(i => {
      const row = st.relation.items[i];
      return otherRelation.items.some(oRow => {
        return onColumns.every(mapping => {
          const lv = String(row[mapping.left] ?? '');
          const rv = String(oRow[mapping.right] ?? '');
          return lv === rv;
        });
      });
    });
  }
  return currentIndices;
}

export function executeGroupByOp(st, op, currentIndices) {
  const groupColumns = op.groupColumns || [];
  const aggregations = op.aggregations || [];
  const having = op.having;

  if (groupColumns.length === 0) return currentIndices;

  const groups = new Map();
  for (const idx of currentIndices) {
    const row = st.relation.items[idx];
    const key = groupColumns.map(c => String(row[c] ?? '')).join('\x00');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(idx);
  }

  if (!having || !having.criteria || having.criteria.length === 0) {
    return currentIndices;
  }

  const result = [];
  for (const [key, indices] of groups) {
    const aggResults = [];
    for (let ai = 0; ai < aggregations.length; ai++) {
      const agg = aggregations[ai];
      const vals = indices.map(i => {
        const v = st.relation.items[i][agg.col];
        return v !== null && v !== undefined && v !== '' ? parseFloat(v) : NaN;
      }).filter(v => !isNaN(v));

      let computed = 0;
      switch (agg.fn) {
        case 'count': computed = indices.length; break;
        case 'sum': computed = vals.reduce((a, b) => a + b, 0); break;
        case 'avg': computed = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0; break;
        case 'min': computed = vals.length > 0 ? Math.min(...vals) : 0; break;
        case 'max': computed = vals.length > 0 ? Math.max(...vals) : 0; break;
      }
      const label = agg.as || (agg.fn + '_' + agg.col);
      aggResults.push({ index: ai, label, value: computed });
    }

    let passes = true;
    for (const hc of having.criteria) {
      const aggIdx = typeof hc.col === 'number' ? hc.col : aggResults.findIndex(a => a.label === hc.col);
      const val = aggIdx >= 0 && aggIdx < aggResults.length ? aggResults[aggIdx].value : 0;
      const compVal = parseFloat(hc.value) || 0;
      const compVal2 = parseFloat(hc.value2) || 0;
      let match = true;
      switch (hc.op) {
        case 'eq': match = val === compVal; break;
        case 'neq': match = val !== compVal; break;
        case 'gt': match = val > compVal; break;
        case 'gte': match = val >= compVal; break;
        case 'lt': match = val < compVal; break;
        case 'lte': match = val <= compVal; break;
        case 'between': match = val >= compVal && val <= compVal2; break;
        default: match = true;
      }
      if (hc.not) match = !match;
      if (!match) { passes = false; break; }
    }

    if (passes) result.push(...indices);
  }

  return result.sort((a, b) => a - b);
}

export function executeAdvancedSearch(st, pipeline, mode) {
  const items = st.relation.items;
  const totalIndices = items.map((_, i) => i);

  if (!pipeline || pipeline.length === 0) {
    return totalIndices;
  }

  if (mode === 'additive') {
    const resultSet = new Set();
    for (const op of pipeline) {
      const matches = executePipelineOp(st, op, totalIndices);
      matches.forEach(i => resultSet.add(i));
    }
    return Array.from(resultSet).sort((a, b) => a - b);
  } else {
    let currentIndices = [...totalIndices];
    for (const op of pipeline) {
      currentIndices = executePipelineOp(st, op, currentIndices);
    }
    return currentIndices;
  }
}

export function criteriaToPortable(criteria, st) {
  return criteria.map(c => ({
    col: st.columnNames[c.col] || c.col,
    op: c.op,
    value: c.value,
    value2: c.value2,
    not: c.not
  }));
}

export function criteriaFromPortable(criteria, st) {
  return criteria.map(c => {
    let colIdx = typeof c.col === 'string' ? st.columnNames.indexOf(c.col) : c.col;
    if (colIdx < 0) colIdx = 0;
    return { col: colIdx, op: c.op, value: c.value, value2: c.value2, not: !!c.not };
  });
}

export function pipelineToPortable(pipeline, st) {
  return pipeline.map(op => {
    if (!op.type || op.type === 'filter') {
      return { type: 'filter', logic: op.logic, criteria: criteriaToPortable(op.criteria || [], st) };
    }
    if (op.type === 'set') {
      return { type: 'set', setOp: op.setOp, withRelation: op.withRelation };
    }
    if (op.type === 'join') {
      const otherRelation = getAllEntities()[op.withRelation];
      const otherNames = otherRelation ? resolveAttColumns(otherRelation.columns).names : [];
      return {
        type: 'join', joinType: op.joinType, withRelation: op.withRelation,
        onColumns: (op.onColumns || []).map(m => ({
          left: st.columnNames[m.left] || m.left,
          right: otherNames[m.right] || m.right
        }))
      };
    }
    if (op.type === 'groupby') {
      return {
        type: 'groupby',
        groupColumns: (op.groupColumns || []).map(c => st.columnNames[c] || c),
        aggregations: (op.aggregations || []).map(a => ({
          col: st.columnNames[a.col] || a.col,
          fn: a.fn, as: a.as
        })),
        having: op.having ? { logic: op.having.logic, criteria: criteriaToPortable(op.having.criteria || [], st) } : null
      };
    }
    return op;
  });
}

export function pipelineFromPortable(pipeline, st) {
  return pipeline.map(op => {
    if (!op.type || op.type === 'filter') {
      return { type: 'filter', logic: op.logic, criteria: criteriaFromPortable(op.criteria || [], st) };
    }
    if (op.type === 'set') {
      return { type: 'set', setOp: op.setOp, withRelation: op.withRelation };
    }
    if (op.type === 'join') {
      const otherRelation = getAllEntities()[op.withRelation];
      const otherNames = otherRelation ? resolveAttColumns(otherRelation.columns).names : [];
      return {
        type: 'join', joinType: op.joinType, withRelation: op.withRelation,
        onColumns: (op.onColumns || []).map(m => ({
          left: typeof m.left === 'string' ? Math.max(0, st.columnNames.indexOf(m.left)) : m.left,
          right: typeof m.right === 'string' ? Math.max(0, otherNames.indexOf(m.right)) : m.right
        }))
      };
    }
    if (op.type === 'groupby') {
      return {
        type: 'groupby',
        groupColumns: (op.groupColumns || []).map(c => typeof c === 'string' ? Math.max(0, st.columnNames.indexOf(c)) : c),
        aggregations: (op.aggregations || []).map(a => ({
          col: typeof a.col === 'string' ? Math.max(0, st.columnNames.indexOf(a.col)) : a.col,
          fn: a.fn, as: a.as
        })),
        having: op.having ? { logic: op.having.logic, criteria: criteriaFromPortable(op.having.criteria || [], st) } : null
      };
    }
    return op;
  });
}

export function saveAdvancedSearch(st, name, pipeline, mode) {
  if (!st.rel_options.savedSearches) st.rel_options.savedSearches = [];
  const existing = st.rel_options.savedSearches.findIndex(s => s.name === name);
  const entry = { name, pipeline: pipelineToPortable(pipeline, st), mode };
  if (existing >= 0) {
    st.rel_options.savedSearches[existing] = entry;
  } else {
    st.rel_options.savedSearches.push(entry);
  }
  updateJsonOutput(st);
}

export function loadAdvancedSearch(st, name) {
  if (!st.rel_options.savedSearches) return null;
  const entry = st.rel_options.savedSearches.find(s => s.name === name);
  if (!entry) return null;
  return { pipeline: pipelineFromPortable(entry.pipeline, st), mode: entry.mode };
}

export function deleteAdvancedSearch(st, name) {
  if (!st.rel_options.savedSearches) return;
  st.rel_options.savedSearches = st.rel_options.savedSearches.filter(s => s.name !== name);
  updateJsonOutput(st);
}

export function showSaveSearchDialog(existingNames, onSave) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.4);z-index:10000;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card,#fff);border:1px solid var(--border,#ddd);border-radius:8px;padding:16px 20px;min-width:320px;max-width:400px;box-shadow:0 4px 16px rgba(0,0,0,0.15);';

  const title = document.createElement('div');
  title.style.cssText = 'font-size:14px;font-weight:600;color:var(--foreground);margin-bottom:12px;';
  title.textContent = t('relation.advsearch.save_title');

  const label = document.createElement('label');
  label.style.cssText = 'font-size:12px;color:var(--muted-foreground,#888);display:block;margin-bottom:4px;';
  label.textContent = t('relation.advsearch.search_name');

  const input = document.createElement('input');
  input.type = 'text';
  input.style.cssText = 'width:100%;box-sizing:border-box;padding:6px 8px;font-size:13px;border:1px solid var(--border,#ddd);border-radius:4px;background:var(--card,#fff);color:var(--foreground);font-family:inherit;';
  input.setAttribute('data-testid', 'save-search-name-input');
  input.placeholder = t('relation.advsearch.enter_name');

  const error = document.createElement('div');
  error.style.cssText = 'font-size:11px;color:#e53e3e;margin-top:4px;min-height:16px;';

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:12px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'adv-btn';
  cancelBtn.textContent = t('relation.filter.cancel_btn');
  cancelBtn.setAttribute('data-testid', 'save-search-cancel');

  const saveBtn = document.createElement('button');
  saveBtn.className = 'adv-btn adv-btn-primary';
  saveBtn.textContent = t('relation.objecteditor.save_title');
  saveBtn.setAttribute('data-testid', 'save-search-confirm');

  function close() { overlay.remove(); }

  cancelBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

  saveBtn.addEventListener('click', () => {
    const name = input.value.trim();
    if (!name) {
      error.textContent = t('relation.advsearch.name_empty');
      input.focus();
      return;
    }
    if (existingNames.some(n => n.toLowerCase() === name.toLowerCase())) {
      error.textContent = t('relation.advsearch.name_exists');
      input.focus();
      return;
    }
    close();
    onSave(name);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveBtn.click();
    if (e.key === 'Escape') close();
  });

  input.addEventListener('input', () => { error.textContent = ''; });

  dialog.appendChild(title);
  dialog.appendChild(label);
  dialog.appendChild(input);
  dialog.appendChild(error);
  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(saveBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  input.focus();
}

export function showAdvancedSearchPanel(st) {
  closeAllMenus();

  let mode = 'subtractive';
  let pipeline = [];

  const uiState = getUiState(st);
  if (uiState.advancedSearch) {
    mode = uiState.advancedSearch.mode || 'subtractive';
    pipeline = uiState.advancedSearch.pipeline ? pipelineFromPortable(uiState.advancedSearch.pipeline, st) : [];
  }

  const tableWrapper = el('.view-table .relation-table-wrapper', st) || el('.relation-table-wrapper', st);
  if (tableWrapper) tableWrapper.style.display = 'none';

  function persistState() {
    getUiState(st).advancedSearch = { mode, pipeline: pipelineToPortable(pipeline, st) };
  }

  function buildFilterCard(body, group, gIdx) {
    const groupEl = document.createElement('div');
    groupEl.className = 'adv-search-group';
    groupEl.setAttribute('data-testid', 'adv-search-group-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header';

    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = tf('relation.advsearch.filter_group', {}) + ' ' + (gIdx + 1);

    const logicBtn = document.createElement('button');
    logicBtn.className = 'logic-btn ' + (group.logic === 'and' ? 'logic-and' : 'logic-or');
    logicBtn.textContent = group.logic.toUpperCase();
    logicBtn.setAttribute('data-testid', 'adv-group-logic-' + gIdx);
    logicBtn.addEventListener('click', () => {
      group.logic = group.logic === 'and' ? 'or' : 'and';
      persistState();
      rebuildPipeline(body);
    });

    const removeGroupBtn = document.createElement('button');
    removeGroupBtn.className = 'btn-remove-group';
    removeGroupBtn.textContent = '✕';
    removeGroupBtn.setAttribute('data-testid', 'adv-group-remove-' + gIdx);
    removeGroupBtn.addEventListener('click', () => {
      pipeline.splice(gIdx, 1);
      persistState();
      rebuildPipeline(body);
    });

    header.appendChild(label);
    header.appendChild(logicBtn);
    header.appendChild(removeGroupBtn);
    groupEl.appendChild(header);

    const groupBody = document.createElement('div');
    groupBody.className = 'adv-search-group-body';

    group.criteria.forEach((criterion, cIdx) => {
      const cRow = buildCriterionRow(st, criterion, () => { persistState(); }, () => {
        group.criteria.splice(cIdx, 1);
        persistState();
        rebuildPipeline(body);
      });
      groupBody.appendChild(cRow);
    });

    groupEl.appendChild(groupBody);

    const groupFooter = document.createElement('div');
    groupFooter.className = 'adv-search-group-footer';
    const addCritBtn = document.createElement('button');
    addCritBtn.className = 'btn-add-criterion';
    addCritBtn.textContent = t('relation.advsearch.add_criterion');
    addCritBtn.setAttribute('data-testid', 'adv-add-criterion-' + gIdx);
    addCritBtn.addEventListener('click', () => {
      group.criteria.push({ col: 0, op: getOperatorsForType(st.columnTypes[0] || 'string')[0].value, value: '', value2: '', not: false });
      persistState();
      rebuildPipeline(body);
    });
    groupFooter.appendChild(addCritBtn);
    groupEl.appendChild(groupFooter);

    return groupEl;
  }

  function buildRelationSelect(op, field, onChange) {
    const sel = document.createElement('select');
    sel.className = 'adv-op-select';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = t('relation.advsearch.select_relation');
    sel.appendChild(emptyOpt);
    Object.keys(getAllEntities()).forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      if (op[field] === name) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', () => {
      op[field] = sel.value;
      persistState();
      if (onChange) onChange();
    });
    return sel;
  }

  function buildSetCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-set';
    card.setAttribute('data-testid', 'adv-search-set-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-set';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.set_operation');
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const row1 = document.createElement('div');
    row1.className = 'adv-op-field';
    const lbl1 = document.createElement('label');
    lbl1.textContent = t('relation.advsearch.operation');
    const opSel = document.createElement('select');
    opSel.className = 'adv-op-select';
    ['union', 'intersection', 'difference'].forEach(v => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t('relation.advsearch.' + v);
      if (op.setOp === v) o.selected = true;
      opSel.appendChild(o);
    });
    opSel.addEventListener('change', () => { op.setOp = opSel.value; persistState(); });
    row1.appendChild(lbl1);
    row1.appendChild(opSel);
    cardBody.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'adv-op-field';
    const lbl2 = document.createElement('label');
    lbl2.textContent = t('relation.advsearch.with_relation');
    row2.appendChild(lbl2);
    row2.appendChild(buildRelationSelect(op, 'withRelation', () => {
      rebuildSetInfo();
    }));
    cardBody.appendChild(row2);

    const infoDiv = document.createElement('div');
    infoDiv.className = 'adv-op-info';
    cardBody.appendChild(infoDiv);

    function rebuildSetInfo() {
      infoDiv.innerHTML = '';
      if (op.withRelation && getAllEntities()[op.withRelation]) {
        const otherRel = getAllEntities()[op.withRelation];
        const otherCols = Object.keys(otherRel.columns);
        const shared = st.columnNames.filter(n => otherCols.includes(n));
        const info = document.createElement('span');
        info.className = 'adv-op-info-text';
        info.textContent = shared.length > 0
          ? tf('relation.advsearch.shared_columns', {cols: shared.join(', '), count: shared.length})
          : t('relation.advsearch.no_shared_columns');
        infoDiv.appendChild(info);
      }
    }
    rebuildSetInfo();

    card.appendChild(cardBody);
    return card;
  }

  function buildJoinCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-join';
    card.setAttribute('data-testid', 'adv-search-join-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-join';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.join');
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const row1 = document.createElement('div');
    row1.className = 'adv-op-field';
    const lbl1 = document.createElement('label');
    lbl1.textContent = t('relation.advsearch.join_type');
    const jtSel = document.createElement('select');
    jtSel.className = 'adv-op-select';
    [['inner', 'relation.advsearch.inner'], ['left', 'relation.advsearch.left'], ['right', 'relation.advsearch.right'], ['cross', 'relation.advsearch.cross']].forEach(([v, tKey]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t(tKey);
      if (op.joinType === v) o.selected = true;
      jtSel.appendChild(o);
    });
    jtSel.addEventListener('change', () => { op.joinType = jtSel.value; persistState(); });
    row1.appendChild(lbl1);
    row1.appendChild(jtSel);
    cardBody.appendChild(row1);

    const row2 = document.createElement('div');
    row2.className = 'adv-op-field';
    const lbl2 = document.createElement('label');
    lbl2.textContent = t('relation.advsearch.with_relation');
    row2.appendChild(lbl2);
    row2.appendChild(buildRelationSelect(op, 'withRelation', () => {
      rebuildJoinMappings();
    }));
    cardBody.appendChild(row2);

    const mappingContainer = document.createElement('div');
    mappingContainer.className = 'adv-join-mapping';
    cardBody.appendChild(mappingContainer);

    function getOtherColumnNames() {
      if (!op.withRelation || !getAllEntities()[op.withRelation]) return [];
      return Object.keys(getAllEntities()[op.withRelation].columns);
    }

    function rebuildJoinMappings() {
      mappingContainer.innerHTML = '';
      if (!op.onColumns) op.onColumns = [];
      const otherNames = getOtherColumnNames();

      const mappingLabel = document.createElement('div');
      mappingLabel.className = 'adv-op-field-label';
      mappingLabel.textContent = t('relation.advsearch.column_mappings');
      mappingContainer.appendChild(mappingLabel);

      op.onColumns.forEach((mapping, mIdx) => {
        const mRow = document.createElement('div');
        mRow.className = 'adv-join-mapping-row';

        const leftSel = document.createElement('select');
        leftSel.className = 'adv-op-select';
        st.columnNames.forEach((name, i) => {
          const o = document.createElement('option');
          o.value = i;
          o.textContent = getAttDisplayName(st, i);
          if (mapping.left === i) o.selected = true;
          leftSel.appendChild(o);
        });
        leftSel.addEventListener('change', () => { mapping.left = parseInt(leftSel.value); persistState(); });

        const arrow = document.createElement('span');
        arrow.className = 'adv-join-arrow';
        arrow.textContent = '→';

        const rightSel = document.createElement('select');
        rightSel.className = 'adv-op-select';
        otherNames.forEach((name, i) => {
          const o = document.createElement('option');
          o.value = i;
          o.textContent = name;
          if (mapping.right === i) o.selected = true;
          rightSel.appendChild(o);
        });
        rightSel.addEventListener('change', () => { mapping.right = parseInt(rightSel.value); persistState(); });

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.onColumns.splice(mIdx, 1);
          persistState();
          rebuildJoinMappings();
        });

        mRow.appendChild(leftSel);
        mRow.appendChild(arrow);
        mRow.appendChild(rightSel);
        mRow.appendChild(rmBtn);
        mappingContainer.appendChild(mRow);
      });

      const btnRow = document.createElement('div');
      btnRow.className = 'adv-join-mapping-actions';

      const addMappingBtn = document.createElement('button');
      addMappingBtn.className = 'btn-add-criterion';
      addMappingBtn.textContent = t('relation.advsearch.add_mapping');
      addMappingBtn.addEventListener('click', () => {
        op.onColumns.push({ left: 0, right: 0 });
        persistState();
        rebuildJoinMappings();
      });
      btnRow.appendChild(addMappingBtn);

      const autoBtn = document.createElement('button');
      autoBtn.className = 'btn-add-criterion';
      autoBtn.textContent = t('relation.advsearch.auto_detect');
      autoBtn.setAttribute('data-testid', 'adv-join-autodetect-' + gIdx);
      autoBtn.addEventListener('click', () => {
        const detectedMappings = autoDetectJoinColumns(st, op.withRelation);
        if (detectedMappings.length > 0) {
          op.onColumns = detectedMappings;
          persistState();
          rebuildJoinMappings();
          showToast(tf('relation.toast.mappings_detected', {count: detectedMappings.length}), 'info');
        } else {
          showToast(t('relation.toast.no_mappings'), 'warning');
        }
      });
      btnRow.appendChild(autoBtn);

      mappingContainer.appendChild(btnRow);
    }
    rebuildJoinMappings();

    card.appendChild(cardBody);
    return card;
  }

  function autoDetectJoinColumns(st, targetRelation) {
    if (!targetRelation || !getAllEntities()[targetRelation]) return [];
    const mappings = [];
    const otherNames = Object.keys(getAllEntities()[targetRelation].columns);

    for (let i = 0; i < st.columnNames.length; i++) {
      const att = getAtt(st, i);
      if (att && isAssociationAtt(att)) {
        const cfg = getAssociationConfig(att);
        if (cfg && cfg.counterparts) {
          for (const cp of cfg.counterparts) {
            const cpEntity = typeof cp === 'string' ? cp : cp.counterpart_entity;
            if (cpEntity === targetRelation) {
              const rightIdx = otherNames.indexOf('id');
              mappings.push({ left: i, right: rightIdx >= 0 ? rightIdx : 0 });
            }
          }
        }
      }
      if (att && isPointerAtt(att)) {
        const cfg = getPointerConfig(att);
        if (cfg && cfg.targets) {
          for (const t of cfg.targets) {
            const tEntity = typeof t === 'string' ? t : t.entity;
            if (tEntity === targetRelation) {
              const rightIdx = otherNames.indexOf('id');
              mappings.push({ left: i, right: rightIdx >= 0 ? rightIdx : 0 });
            }
          }
        }
      }
    }

    if (mappings.length === 0) {
      for (let i = 0; i < st.columnNames.length; i++) {
        const rIdx = otherNames.indexOf(st.columnNames[i]);
        if (rIdx !== -1 && st.columnNames[i] !== 'id') {
          mappings.push({ left: i, right: rIdx });
        }
      }
    }

    return mappings;
  }

  function buildGroupByCard(body, op, gIdx) {
    const card = document.createElement('div');
    card.className = 'adv-search-group adv-search-op-groupby';
    card.setAttribute('data-testid', 'adv-search-groupby-' + gIdx);

    const header = document.createElement('div');
    header.className = 'adv-search-group-header adv-op-header adv-op-header-groupby';
    const label = document.createElement('span');
    label.className = 'group-label';
    label.textContent = t('relation.advsearch.group_by');
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn-remove-group';
    removeBtn.textContent = '✕';
    removeBtn.addEventListener('click', () => { pipeline.splice(gIdx, 1); persistState(); rebuildPipeline(body); });
    header.appendChild(label);
    header.appendChild(removeBtn);
    card.appendChild(header);

    const cardBody = document.createElement('div');
    cardBody.className = 'adv-search-group-body';

    const gcSection = document.createElement('div');
    gcSection.className = 'adv-op-field';
    const gcLabel = document.createElement('label');
    gcLabel.textContent = t('relation.advsearch.group_columns');
    gcSection.appendChild(gcLabel);

    const gcCheckboxes = document.createElement('div');
    gcCheckboxes.className = 'adv-groupby-columns';
    if (!op.groupColumns) op.groupColumns = [];
    st.columnNames.forEach((name, i) => {
      const cbWrap = document.createElement('label');
      cbWrap.className = 'adv-groupby-col-label';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = op.groupColumns.includes(i);
      cb.addEventListener('change', () => {
        if (cb.checked) {
          if (!op.groupColumns.includes(i)) op.groupColumns.push(i);
        } else {
          op.groupColumns = op.groupColumns.filter(c => c !== i);
        }
        persistState();
      });
      cbWrap.appendChild(cb);
      cbWrap.appendChild(document.createTextNode(' ' + getAttDisplayName(st, i)));
      gcCheckboxes.appendChild(cbWrap);
    });
    gcSection.appendChild(gcCheckboxes);
    cardBody.appendChild(gcSection);

    const aggSection = document.createElement('div');
    aggSection.className = 'adv-op-field';
    const aggLabel = document.createElement('label');
    aggLabel.textContent = t('relation.advsearch.aggregations');
    aggSection.appendChild(aggLabel);

    const aggContainer = document.createElement('div');
    aggContainer.className = 'adv-groupby-agg-container';
    aggSection.appendChild(aggContainer);
    if (!op.aggregations) op.aggregations = [];

    function rebuildAggregations() {
      aggContainer.innerHTML = '';
      op.aggregations.forEach((agg, aIdx) => {
        const aggRow = document.createElement('div');
        aggRow.className = 'adv-groupby-agg';

        const colSel = document.createElement('select');
        colSel.className = 'adv-op-select';
        st.columnNames.forEach((name, i) => {
          const o = document.createElement('option');
          o.value = i;
          o.textContent = getAttDisplayName(st, i);
          if (agg.col === i) o.selected = true;
          colSel.appendChild(o);
        });
        colSel.addEventListener('change', () => { agg.col = parseInt(colSel.value); persistState(); });

        const fnSel = document.createElement('select');
        fnSel.className = 'adv-op-select';
        ['count', 'sum', 'avg', 'min', 'max'].forEach(f => {
          const o = document.createElement('option');
          o.value = f;
          o.textContent = f.toUpperCase();
          if (agg.fn === f) o.selected = true;
          fnSel.appendChild(o);
        });
        fnSel.addEventListener('change', () => { agg.fn = fnSel.value; persistState(); });

        const asInput = document.createElement('input');
        asInput.type = 'text';
        asInput.className = 'adv-op-input';
        asInput.placeholder = t('relation.advsearch.label_placeholder');
        asInput.value = agg.as || '';
        asInput.addEventListener('input', () => { agg.as = asInput.value; persistState(); });

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.aggregations.splice(aIdx, 1);
          persistState();
          rebuildAggregations();
        });

        aggRow.appendChild(colSel);
        aggRow.appendChild(fnSel);
        aggRow.appendChild(asInput);
        aggRow.appendChild(rmBtn);
        aggContainer.appendChild(aggRow);
      });

      const addAggBtn = document.createElement('button');
      addAggBtn.className = 'btn-add-criterion';
      addAggBtn.textContent = t('relation.advsearch.add_aggregation');
      addAggBtn.addEventListener('click', () => {
        op.aggregations.push({ col: 0, fn: 'count', as: '' });
        persistState();
        rebuildAggregations();
      });
      aggContainer.appendChild(addAggBtn);
    }
    rebuildAggregations();
    cardBody.appendChild(aggSection);

    const havingSection = document.createElement('div');
    havingSection.className = 'adv-op-field';
    const havingLabel = document.createElement('label');
    havingLabel.textContent = t('relation.advsearch.having_label');
    havingSection.appendChild(havingLabel);

    if (!op.having) op.having = { logic: 'and', criteria: [] };
    const havingBody = document.createElement('div');
    havingBody.className = 'adv-groupby-having';

    function rebuildHaving() {
      havingBody.innerHTML = '';

      const havingLogicBtn = document.createElement('button');
      havingLogicBtn.className = 'logic-btn ' + (op.having.logic === 'and' ? 'logic-and' : 'logic-or');
      havingLogicBtn.textContent = op.having.logic.toUpperCase();
      havingLogicBtn.style.cssText = 'margin-bottom:6px;';
      havingLogicBtn.addEventListener('click', () => {
        op.having.logic = op.having.logic === 'and' ? 'or' : 'and';
        persistState();
        rebuildHaving();
      });
      if (op.having.criteria.length > 1) havingBody.appendChild(havingLogicBtn);

      op.having.criteria.forEach((hc, hIdx) => {
        const hRow = document.createElement('div');
        hRow.className = 'adv-groupby-having-row';

        const aggLabels = op.aggregations.map(a => a.as || (a.fn + '_' + st.columnNames[a.col]));
        const colSel = document.createElement('select');
        colSel.className = 'adv-op-select';
        aggLabels.forEach((name, i) => {
          const o = document.createElement('option');
          o.value = name;
          o.textContent = name;
          if (hc.col === name) o.selected = true;
          colSel.appendChild(o);
        });
        colSel.addEventListener('change', () => { hc.col = colSel.value; persistState(); });

        const opSel = document.createElement('select');
        opSel.className = 'adv-op-select';
        [['eq', '='], ['neq', '≠'], ['gt', '>'], ['gte', '≥'], ['lt', '<'], ['lte', '≤'], ['between', t('relation.filter.op_between')]].forEach(([v, lbl]) => {
          const o = document.createElement('option');
          o.value = v;
          o.textContent = lbl;
          if (hc.op === v) o.selected = true;
          opSel.appendChild(o);
        });
        opSel.addEventListener('change', () => { hc.op = opSel.value; persistState(); rebuildHaving(); });

        const valInput = document.createElement('input');
        valInput.type = 'number';
        valInput.className = 'adv-op-input';
        valInput.placeholder = t('relation.advsearch.value_placeholder');
        valInput.value = hc.value || '';
        valInput.addEventListener('input', () => { hc.value = valInput.value; persistState(); });

        const rmBtn = document.createElement('button');
        rmBtn.className = 'btn-remove-criterion';
        rmBtn.textContent = '✕';
        rmBtn.addEventListener('click', () => {
          op.having.criteria.splice(hIdx, 1);
          persistState();
          rebuildHaving();
        });

        hRow.appendChild(colSel);
        hRow.appendChild(opSel);
        hRow.appendChild(valInput);

        if (hc.op === 'between') {
          const val2Input = document.createElement('input');
          val2Input.type = 'number';
          val2Input.className = 'adv-op-input';
          val2Input.placeholder = t('relation.advsearch.value2_placeholder');
          val2Input.value = hc.value2 || '';
          val2Input.addEventListener('input', () => { hc.value2 = val2Input.value; persistState(); });
          hRow.appendChild(val2Input);
        }

        const notBtn = document.createElement('button');
        notBtn.className = 'not-toggle' + (hc.not ? ' active' : '');
        notBtn.textContent = t('relation.advsearch.not');
        notBtn.addEventListener('click', () => { hc.not = !hc.not; persistState(); rebuildHaving(); });
        hRow.appendChild(notBtn);

        hRow.appendChild(rmBtn);
        havingBody.appendChild(hRow);
      });

      const addHavingBtn = document.createElement('button');
      addHavingBtn.className = 'btn-add-criterion';
      addHavingBtn.textContent = t('relation.advsearch.add_having');
      addHavingBtn.addEventListener('click', () => {
        const defaultLabel = op.aggregations.length > 0 ? (op.aggregations[0].as || op.aggregations[0].fn + '_' + st.columnNames[op.aggregations[0].col]) : '';
        op.having.criteria.push({ col: defaultLabel, op: 'gt', value: '', value2: '', not: false });
        persistState();
        rebuildHaving();
      });
      havingBody.appendChild(addHavingBtn);
    }
    rebuildHaving();
    havingSection.appendChild(havingBody);
    cardBody.appendChild(havingSection);

    card.appendChild(cardBody);
    return card;
  }

  function rebuildPipeline(body) {
    const pipelineContainer = body.querySelector('.adv-search-pipeline');
    if (!pipelineContainer) return;
    pipelineContainer.innerHTML = '';

    if (pipeline.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'adv-search-empty';
      empty.textContent = t('relation.advsearch.no_operations');
      pipelineContainer.appendChild(empty);
    }

    pipeline.forEach((op, gIdx) => {
      if (gIdx > 0) {
        const sep = document.createElement('div');
        sep.className = 'adv-search-mode-separator';
        sep.textContent = mode === 'subtractive' ? 'AND' : 'OR';
        pipelineContainer.appendChild(sep);
      }

      const opType = op.type || 'filter';
      let card;
      if (opType === 'filter') {
        card = buildFilterCard(body, op, gIdx);
      } else if (opType === 'set') {
        card = buildSetCard(body, op, gIdx);
      } else if (opType === 'join') {
        card = buildJoinCard(body, op, gIdx);
      } else if (opType === 'groupby') {
        card = buildGroupByCard(body, op, gIdx);
      }

      if (card) pipelineContainer.appendChild(card);
    });

    rebuildSavedSection(body);
    persistState();
  }

  function rebuildSavedSection(body) {
    const savedSection = body.querySelector('.adv-search-saved');
    if (!savedSection) return;
    savedSection.innerHTML = '';

    const searches = st.rel_options.savedSearches || [];
    if (searches.length === 0) return;

    const header = document.createElement('div');
    header.className = 'saved-header';
    header.textContent = t('relation.advsearch.saved_searches');
    savedSection.appendChild(header);

    const list = document.createElement('div');
    list.className = 'adv-search-saved-list';

    searches.forEach(s => {
      const item = document.createElement('div');
      item.className = 'adv-search-saved-item';
      item.setAttribute('data-testid', 'adv-saved-item-' + s.name);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'saved-name';
      nameSpan.textContent = s.name;

      const modeSpan = document.createElement('span');
      modeSpan.className = 'saved-mode';
      modeSpan.textContent = s.mode;

      const loadBtn = document.createElement('button');
      loadBtn.textContent = t('relation.advsearch.load');
      loadBtn.setAttribute('data-testid', 'adv-load-search-' + s.name);
      loadBtn.addEventListener('click', () => {
        const loaded = loadAdvancedSearch(st, s.name);
        if (loaded) {
          mode = loaded.mode;
          pipeline = loaded.pipeline;
          const subBtn = body.querySelector('[data-testid="adv-mode-subtractive"]');
          const addBtn = body.querySelector('[data-testid="adv-mode-additive"]');
          if (subBtn && addBtn) {
            subBtn.className = 'mode-btn' + (mode === 'subtractive' ? ' active' : '');
            addBtn.className = 'mode-btn' + (mode === 'additive' ? ' active' : '');
          }
          persistState();
          rebuildPipeline(body);
          showToast(tf('relation.toast.search_loaded', {name: s.name}), 'info');
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-delete-saved';
      delBtn.textContent = t('relation.advsearch.delete_btn');
      delBtn.setAttribute('data-testid', 'adv-delete-search-' + s.name);
      delBtn.addEventListener('click', () => {
        deleteAdvancedSearch(st, s.name);
        rebuildSavedSection(body);
        showToast(tf('relation.toast.search_deleted', {name: s.name}), 'info');
      });

      item.appendChild(nameSpan);
      item.appendChild(modeSpan);
      item.appendChild(loadBtn);
      item.appendChild(delBtn);
      list.appendChild(item);
    });

    savedSection.appendChild(list);
  }

  const closeHandler = showContentBasedOnMode(st, (body) => {
    const panel = document.createElement('div');
    panel.className = 'adv-search-panel';

    const modeToggle = document.createElement('div');
    modeToggle.className = 'adv-search-mode-toggle';

    const modeLabel = document.createElement('label');
    modeLabel.textContent = t('relation.advsearch.mode');

    const subBtn = document.createElement('button');
    subBtn.className = 'mode-btn' + (mode === 'subtractive' ? ' active' : '');
    subBtn.textContent = t('relation.advsearch.mode_and');
    subBtn.setAttribute('data-testid', 'adv-mode-subtractive');

    const addBtn = document.createElement('button');
    addBtn.className = 'mode-btn' + (mode === 'additive' ? ' active' : '');
    addBtn.textContent = t('relation.advsearch.mode_or');
    addBtn.setAttribute('data-testid', 'adv-mode-additive');

    subBtn.addEventListener('click', () => {
      mode = 'subtractive';
      subBtn.className = 'mode-btn active';
      addBtn.className = 'mode-btn';
      persistState();
      rebuildPipeline(body);
    });
    addBtn.addEventListener('click', () => {
      mode = 'additive';
      addBtn.className = 'mode-btn active';
      subBtn.className = 'mode-btn';
      persistState();
      rebuildPipeline(body);
    });

    modeToggle.appendChild(modeLabel);
    modeToggle.appendChild(subBtn);
    modeToggle.appendChild(addBtn);
    panel.appendChild(modeToggle);

    const pipelineContainer = document.createElement('div');
    pipelineContainer.className = 'adv-search-pipeline';
    panel.appendChild(pipelineContainer);

    const actions = document.createElement('div');
    actions.className = 'adv-search-actions';

    const addOpWrapper = document.createElement('div');
    addOpWrapper.className = 'adv-add-op-wrapper';
    addOpWrapper.style.position = 'relative';
    addOpWrapper.style.display = 'inline-block';

    const addOpBtn = document.createElement('button');
    addOpBtn.className = 'adv-btn';
    addOpBtn.textContent = t('relation.advsearch.add_operation');
    addOpBtn.setAttribute('data-testid', 'adv-add-operation');

    const addOpMenu = document.createElement('div');
    addOpMenu.className = 'adv-add-op-menu';
    addOpMenu.style.display = 'none';

    const menuItems = [
      { label: t('relation.advsearch.add_filter_group'), type: 'filter', testid: 'adv-add-group' },
      { label: t('relation.advsearch.set_operation'), type: 'set', testid: 'adv-add-set' },
      { label: t('relation.advsearch.join'), type: 'join', testid: 'adv-add-join' },
      { label: t('relation.advsearch.group_by'), type: 'groupby', testid: 'adv-add-groupby' }
    ];

    menuItems.forEach(mi => {
      const item = document.createElement('div');
      item.className = 'adv-add-op-menu-item';
      item.textContent = mi.label;
      item.setAttribute('data-testid', mi.testid);
      item.addEventListener('click', () => {
        addOpMenu.style.display = 'none';
        if (mi.type === 'filter') {
          pipeline.push({
            type: 'filter',
            logic: 'and',
            criteria: [{ col: 0, op: getOperatorsForType(st.columnTypes[0] || 'string')[0].value, value: '', value2: '', not: false }]
          });
        } else if (mi.type === 'set') {
          pipeline.push({ type: 'set', setOp: 'intersection', withRelation: '' });
        } else if (mi.type === 'join') {
          pipeline.push({ type: 'join', joinType: 'inner', withRelation: '', onColumns: [] });
        } else if (mi.type === 'groupby') {
          pipeline.push({ type: 'groupby', groupColumns: [], aggregations: [], having: { logic: 'and', criteria: [] } });
        }
        persistState();
        rebuildPipeline(body);
      });
      addOpMenu.appendChild(item);
    });

    addOpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      addOpMenu.style.display = addOpMenu.style.display === 'none' ? 'block' : 'none';
    });

    document.addEventListener('click', () => { addOpMenu.style.display = 'none'; }, { once: false });

    addOpWrapper.appendChild(addOpBtn);
    addOpWrapper.appendChild(addOpMenu);

    const executeBtn = document.createElement('button');
    executeBtn.className = 'adv-btn adv-btn-primary';
    executeBtn.textContent = t('relation.advsearch.execute');
    executeBtn.setAttribute('data-testid', 'adv-execute');
    executeBtn.addEventListener('click', () => {
      const validPipeline = pipeline.filter(g => (g.type && g.type !== 'filter') || (g.criteria && g.criteria.length > 0));
      const resultIndices = executeAdvancedSearch(st, validPipeline, mode);
      setFilteredIndices(st, resultIndices);
      applySorting(st);
      if (tableWrapper) tableWrapper.style.display = '';
      renderTable(st);
      updateJsonOutput(st);
      showToast(tf('relation.toast.search_results', {matched: resultIndices.length, total: st.relation.items.length}), 'info');
    });

    const clearBtn = document.createElement('button');
    clearBtn.className = 'adv-btn';
    clearBtn.textContent = t('relation.advsearch.clear');
    clearBtn.setAttribute('data-testid', 'adv-clear');
    clearBtn.addEventListener('click', () => {
      pipeline = [];
      persistState();
      rebuildPipeline(body);
    });

    const resetBtn = document.createElement('button');
    resetBtn.className = 'adv-btn';
    resetBtn.textContent = t('relation.advsearch.reset_filters');
    resetBtn.setAttribute('data-testid', 'adv-reset');
    resetBtn.addEventListener('click', () => {
      pipeline = [];
      getUiState(st).advancedSearch = null;
      applyFilters(st);
      applySorting(st);
      if (tableWrapper) tableWrapper.style.display = '';
      renderTable(st);
      updateJsonOutput(st);
      showToast(t('relation.toast.search_cleared'), 'info');
    });

    const saveBtn = document.createElement('button');
    saveBtn.className = 'adv-btn';
    saveBtn.textContent = t('relation.advsearch.save_search');
    saveBtn.setAttribute('data-testid', 'adv-save');
    saveBtn.addEventListener('click', () => {
      const existingNames = (st.rel_options.savedSearches || []).map(s => s.name);
      showSaveSearchDialog(existingNames, (chosenName) => {
        saveAdvancedSearch(st, chosenName, pipeline, mode);
        rebuildSavedSection(body);
        showToast(tf('relation.toast.search_saved', {name: chosenName}), 'info');
      });
    });

    const applyBtn = document.createElement('button');
    applyBtn.className = 'adv-btn adv-btn-primary';
    applyBtn.textContent = t('relation.advsearch.apply');
    applyBtn.setAttribute('data-testid', 'adv-apply');
    applyBtn.addEventListener('click', () => {
      persistState();
      const validPipeline = pipeline.filter(g => (g.type && g.type !== 'filter') || (g.criteria && g.criteria.length > 0));
      const resultIndices = executeAdvancedSearch(st, validPipeline, mode);
      setFilteredIndices(st, resultIndices);
      applySorting(st);
      if (tableWrapper) tableWrapper.style.display = '';
      renderTable(st);
      updateJsonOutput(st);
      clearDetailPanel(st);
      showToast(tf('relation.toast.search_applied', {matched: resultIndices.length, total: st.relation.items.length}), 'info');
    });

    actions.appendChild(applyBtn);
    actions.appendChild(addOpWrapper);
    actions.appendChild(executeBtn);
    actions.appendChild(clearBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(saveBtn);
    panel.appendChild(actions);

    const savedSection = document.createElement('div');
    savedSection.className = 'adv-search-saved';
    panel.appendChild(savedSection);

    body.appendChild(panel);
    rebuildPipeline(body);

  }, 'Advanced Search', '');

  function restoreTable() {
    if (tableWrapper) tableWrapper.style.display = '';
  }

  const detailPanel = getDetailPanel(st);
  if (detailPanel) {
    const closeBtns = detailPanel.querySelectorAll('.btn-close-detail-panel, .close-panel');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', restoreTable);
    });
  }

  const popupOverlay = document.querySelector('.nested-relation-overlay');
  if (popupOverlay) {
    popupOverlay.addEventListener('click', restoreTable);
  }
  const popupDialog = document.querySelector('.nested-relation-dialog');
  if (popupDialog) {
    const closeBtns = popupDialog.querySelectorAll('.btn-close-dialog, .close-popup');
    closeBtns.forEach(btn => {
      btn.addEventListener('click', restoreTable);
    });
  }
}

export function buildAlwaysVisibleOptionsHtml(options, st) {
  const alwaysVisibleOperationsMap = {
    'View': { value: 'view-row', icon: '👁', label: t('relation.rowops.view') },
    'Edit': { value: 'edit-row', icon: '✏️', label: t('relation.rowops.edit') },
    'Copy': { value: 'copy-row', icon: '📋', label: t('relation.rowops.copy') },
    'New': { value: 'new-row', icon: '➕', label: t('relation.rowops.new') },
    'New Fast': { value: 'new-fast-row', icon: '⚡', label: t('relation.rowops.new_fast') },
    'Delete': { value: 'delete-row', icon: '🗑️', label: t('relation.rowops.delete') },
    'Paper Form': { value: 'paper-form-row', icon: '📄', label: t('relation.rowops.paper_form') },
    'Print': { value: 'print-row', icon: '🖨️', label: t('relation.rowops.print') },
    'Select One': { value: 'select-one', icon: '☝', label: t('relation.rowops.select_one') },
    'Select Many': { value: 'select-many', icon: '☑', label: t('relation.rowops.select_many') },
    'Choose Many': { value: 'choose-many', icon: '🔘', label: t('relation.rowops.choose_many') },
    'Import from File': { value: 'import-file', icon: '📥', label: t('relation.rowops.import_file') },
    'Export to file': { value: 'export-file', icon: '📤', label: t('relation.rowops.export_file') },
    'Advanced Search': { value: 'advanced-search', icon: '🔎', label: t('relation.rowops.advanced_search') },
    'Remove Duplicates': { value: 'remove-duplicates', icon: '🔄', label: t('relation.rowops.remove_duplicates') },
    'Integrity Check': { value: 'integrity-check', icon: '🔍', label: t('relation.rowops.integrity_check') },
    'Output State': { value: 'output-state', icon: '📋', label: t('relation.rowops.output_state') },
    'Output State Full': { value: 'output-state-full', icon: '📋', label: t('relation.rowops.output_state_full') },
    'Relation JSON': { value: 'relation-json-toggle', icon: '{ }', label: t('relation.rowops.relation_json') },
    'Template Enter': { value: 'template-enter', icon: '📐', label: t('relation.template.enter_mode') },
    'Template Exit': { value: 'template-exit', icon: '🚪', label: t('relation.template.exit_mode') },
    'Template Apply': { value: 'template-apply', icon: '📋', label: t('relation.template.apply') },
    'Generate Demo Data': { value: 'generate-demo-data', icon: '🎲', label: t('relation.demo.generate') }
  };
  
  const maxReached = st ? isCardinalityMaxReached(st) : false;
  
  const itemsHtml = options
    .filter(opt => alwaysVisibleOperationsMap[opt])
    .map(opt => {
      const op = alwaysVisibleOperationsMap[opt];
      const disabled = maxReached && CARDINALITY_BLOCKED_ALWAYS_VISIBLE.has(op.value) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.value}" data-testid="button-av-${op.value}"${disabled}>${op.icon} ${op.label}</button>`;
    })
    .join('\n      ');
  
  return `<div class="always-visible-actions" data-testid="button-always-visible-actions">
    <button class="always-visible-trigger" data-testid="button-av-trigger">${t('relation.rowops.actions')} ▾</button>
    <div class="always-visible-menu">
      ${itemsHtml}
    </div>
  </div>`;
}

// Handle always-visible action (calls same row operations but without a specific row)
export function handleAlwaysVisibleAction(st, action) {
  // For actions that need a row, use the highlighted row or first row
  const highlightedRow = getHighlightedRow(st);
  const rowIdx = highlightedRow !== null ? highlightedRow : 0;
  
  if (CARDINALITY_BLOCKED_ALWAYS_VISIBLE.has(action) && isCardinalityMaxReached(st)) {
    showToast(tf('relation.cardinality.max_reached', {max: st.rel_options.cardinality_max}), 'warning');
    return;
  }
  
  if (action === 'new-row' || action === 'new-fast-row') {
    handleRowOperation(st, -1, action);
    return;
  }
  
  // Output State action
  if (action === 'output-state') {
    outputRelationState(st);
    return;
  }

  if (action === 'output-state-full') {
    outputRelationStateFull(st);
    return;
  }

  if (action === 'relation-json-toggle') {
    const jsonSec = document.querySelector('.relation-json-section');
    if (jsonSec) {
      const isHidden = jsonSec.style.display === 'none';
      jsonSec.style.display = isHidden ? 'block' : 'none';
      if (isHidden) {
        const body = jsonSec.querySelector('.json-section-body');
        const arrow = jsonSec.querySelector('.json-toggle-arrow');
        if (body) body.style.display = 'block';
        if (arrow) arrow.innerHTML = '&#9660;';
        setTimeout(() => jsonSec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      } else {
        const container = getRelationContainer(st);
        if (container) setTimeout(() => container.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
      }
    }
    return;
  }

  // Print action (always-visible level)
  if (action === 'print-row') {
    if (st.relation.items.length > 0) {
      handleRowOperation(st, rowIdx, action);
    } else {
      showToast(t('relation.toast.no_records_print'), 'warning');
    }
    return;
  }

  // Select One
  if (action === 'select-one') {
    openSelectOneDialog(st);
    return;
  }

  // Select Many
  if (action === 'select-many') {
    openSelectManyDialog(st);
    return;
  }

  // Choose Many
  if (action === 'choose-many') {
    openChooseManyDialog(st);
    return;
  }

  // Import from File
  if (action === 'import-file') {
    showImportDialog(st);
    return;
  }

  // Export to file
  if (action === 'export-file') {
    if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
      showToast(t('relation.toast.no_records_export'), 'warning');
      return;
    }
    showExportDialog(st);
    return;
  }

  // Advanced Search
  if (action === 'advanced-search') {
    showAdvancedSearchPanel(st);
    return;
  }

  // Remove Duplicates
  if (action === 'remove-duplicates') {
    const visibleColIndices = st.columnNames.map((_, idx) => idx).filter(idx => {
      const type = st.columnTypes[idx];
      if (type === 'id' && !st.rel_options.show_id) return false;
      if (type === 'relation') return false;
      return true;
    });
    const seen = new Set();
    const uniqueItems = [];
    st.relation.items.forEach(row => {
      const key = visibleColIndices.map(i => JSON.stringify(row[i])).join('|');
      if (!seen.has(key)) {
        seen.add(key);
        uniqueItems.push(row);
      }
    });
    const removedCount = st.relation.items.length - uniqueItems.length;
    const removedDupIds = st.relation.items.filter(row => !uniqueItems.includes(row)).map(row => getRowId(st, row));
    st.relation.items = uniqueItems;
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
    logOperation(st, { op: 'remove_duplicates', removed: removedCount, removed_ids: removedDupIds });
    renderTable(st);
    showToast(tf('relation.toast.duplicates_removed', {removed: removedCount, remaining: uniqueItems.length}), removedCount > 0 ? 'success' : 'info');
    return;
  }

  // Integrity Check
  if (action === 'integrity-check') {
    performIntegrityCheck(st);
    return;
  }

  // Template Enter
  if (action === 'template-enter') {
    showTemplateEnterDialog(st);
    return;
  }

  // Template Exit
  if (action === 'template-exit') {
    if (_deps.exitTemplateMode) {
      _deps.exitTemplateMode(st);
    } else if (typeof window !== 'undefined') {
      window.templateName = '';
    }
    renderTable(st);
    showToast(t('relation.template.exit_mode'), 'info');
    return;
  }

  // Template Apply
  if (action === 'template-apply') {
    showTemplateApplyDialog(st);
    return;
  }

  // Generate Demo Data
  if (action === 'generate-demo-data') {
    showDemoDataDialog(st);
    return;
  }

  // Actions that work on highlighted/first row
  if (st.relation.items.length > 0) {
    handleRowOperation(st, rowIdx, action);
  }
}

function showDemoDataDialog(st) {
  const info = getColumnGenerationInfo(st);

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:420px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.demo.title');
  dialog.appendChild(title);

  const countRow = document.createElement('div');
  countRow.style.cssText = 'margin-bottom:16px;';
  const countLabel = document.createElement('label');
  countLabel.style.cssText = 'display:block;margin-bottom:4px;font-weight:600;font-size:13px;';
  countLabel.textContent = t('relation.demo.count_label');
  countRow.appendChild(countLabel);
  const countInput = document.createElement('input');
  countInput.type = 'number';
  countInput.min = '1';
  countInput.max = '1000';
  countInput.value = '10';
  countInput.placeholder = t('relation.demo.count_placeholder');
  countInput.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
  countRow.appendChild(countInput);
  dialog.appendChild(countRow);

  if (info.generate.length > 0) {
    const genSection = document.createElement('div');
    genSection.style.cssText = 'margin-bottom:12px;';
    const genTitle = document.createElement('div');
    genTitle.style.cssText = 'font-weight:600;font-size:12px;margin-bottom:4px;color:var(--color-2,#27ae60);';
    genTitle.textContent = t('relation.demo.will_generate');
    genSection.appendChild(genTitle);
    for (const col of info.generate) {
      const item = document.createElement('div');
      item.style.cssText = 'font-size:12px;padding:2px 0;padding-left:12px;color:var(--text-muted,#666);';
      item.textContent = col.name + ' (' + col.kind + ')' + (col.customFn ? ' [' + col.customFn + ']' : '');
      genSection.appendChild(item);
    }
    dialog.appendChild(genSection);
  }

  if (info.skip.length > 0) {
    const skipSection = document.createElement('div');
    skipSection.style.cssText = 'margin-bottom:12px;';
    const skipTitle = document.createElement('div');
    skipTitle.style.cssText = 'font-weight:600;font-size:12px;margin-bottom:4px;color:var(--text-muted,#999);';
    skipTitle.textContent = t('relation.demo.will_skip');
    skipSection.appendChild(skipTitle);
    for (const col of info.skip) {
      const item = document.createElement('div');
      item.style.cssText = 'font-size:12px;padding:2px 0;padding-left:12px;color:var(--text-muted,#999);';
      const reason = col.reason === 'flag' ? t('relation.demo.skip_reason_flag') : t('relation.demo.skip_reason_type');
      item.textContent = col.name + ' (' + col.kind + ') — ' + reason;
      skipSection.appendChild(item);
    }
    dialog.appendChild(skipSection);
  }

  if (info.generate.length === 0) {
    const noCol = document.createElement('div');
    noCol.style.cssText = 'padding:12px;color:var(--text-muted,#999);text-align:center;';
    noCol.textContent = t('relation.demo.no_columns');
    dialog.appendChild(noCol);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const generateBtn = document.createElement('button');
  generateBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  generateBtn.textContent = t('relation.demo.generate');
  generateBtn.disabled = info.generate.length === 0;
  generateBtn.addEventListener('click', () => {
    const count = Math.max(1, Math.min(1000, parseInt(countInput.value) || 10));
    const rows = generateDemoDataForEntity(st, count);

    const items = getActiveItemsForSt(st);
    for (const row of rows) {
      items.push(row);
    }

    overlay.remove();
    renderTable(st);
    showToast(tf('relation.demo.success', { count: rows.length }), 'success');
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(generateBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
