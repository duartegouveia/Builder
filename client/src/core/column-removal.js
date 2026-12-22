import { buildAddressModel, inspectFormulaReferences, replaceOutsideStrings, columnLetterToNumber, columnNumberToLetter, clearSpreadsheetParserCache } from './spreadsheet-engine.js';
import { getUiState } from './state.js';

// Keep anchors, relative offsets and string literals intact. A sheet qualifier
// applies to both ends of a range; foreign addresses are not local slots.
function shiftFormula(formula,names,model,anchor,slots,block) {
  const shift = n => n-slots.filter(slot=>slot<n).length;
  const sheet = /(?:'([^']+)'|([\wÀ-ÿ]+))!((?:\$?[a-z]{1,3}\$?\d+|L(?:\[-?\d+\]|\d+)C(?:\[-?\d+\]|\d+))(?:\s*:\s*\$?[a-z]{1,3}\$?\d+)?)/gi;
  const foreign = [];
  const local = replaceOutsideStrings(formula,sheet,(full,q,b,ref) => {
    if ((q||b) !== model.sheetName) return `\u0001${foreign.push(full)}\u0002`;
    return `\u0001${foreign.push(full.slice(0,-ref.length))}\u0002${ref}`;
  });
  const {deps} = inspectFormulaReferences(local.replace(/\s*:\s*/g,':'),names,model,1,anchor,{});
  for (const idx of deps) if (slots.includes(model.letterCols.indexOf(idx)+1)) block(names[idx]);
  const refs = /(?<![\w$!À-ÿ])(?:L(\[-?\d+\]|\d+)C(\[-?\d+\]|\d+)|(\$?)([a-z]{1,3})(\$?\d+))(?![\wÀ-ÿ]|\s*\()/gi;
  const result = replaceOutsideStrings(local,refs,(full,row,col,dollar,letters,digits) => {
    if (names.includes(full)) return full;
    if (letters) {
      const old = columnLetterToNumber(letters);
      return shift(old) === old ? full : dollar+columnNumberToLetter(shift(old))+digits;
    }
    const next = col.startsWith('[') ? `[${shift(anchor+Number(col.slice(1,-1)))-shift(anchor)}]` : shift(Number(col));
    return `L${row}C${next}`;
  });
  return result.replace(/\u0001(\d+)\u0002/g,(_,i)=>foreign[i-1]);
}

function mentions(value,name) {
  if (Array.isArray(value)) return value.some(v=>mentions(v,name));
  if (value && typeof value === 'object') return Object.entries(value).some(([key,v])=> !['value','message','label'].includes(key) && mentions(v,name));
  return typeof value === 'string' && (value === name || value.startsWith(name+'.'));
}

// Prepare every change before writing. A dependency inside the removal set is
// harmless; a surviving dependent must be corrected before retrying.
export function removalPlan(st,indices,entities={}) {
  const names = st.columnNames;
  const removed = new Set(indices);
  const targets = indices.map(i=>names[i]);
  const conflicts = new Set(), effects = new Set(), patches = new Map();
  const ui = getUiState(st);
  // Do not mutate even the address cache when the dialog is cancelled.
  const model = buildAddressModel({ ...st, rel_options:{ ...st.rel_options, uiState:{ ...ui } } });
  const slots = indices.map(i=>model.letterCols.indexOf(i)+1);
  if (removed.size >= names.length || !removed.size || targets.includes(undefined) || st.relation._virtual) conflicts.add(targets.join(', ') || '∅');
  const views = new Set([ui,st.rel_options,st.relation.rel_options,st.relation.rel_options?.uiState].filter(Boolean));
  for (const [i,name] of names.entries()) {
    for (const att of new Set([st.columnAtts?.[i],st.relation.columns[name]])) {
      if (!att || typeof att !== 'object') continue;
      const d = att.derived;
      const formulas = [d,...Object.values(d?.options?.record_overrides?.entries || {})];
      for (const cfg of formulas) {
        if (!cfg?.formula) continue;
        if (removed.has(i)) { effects.add(`${name}: ${cfg.formula}`); continue; }
        const next = shiftFormula(cfg.formula,names,model,model.letterCols.indexOf(i)+1,slots,
          target=>conflicts.add(`${target} → ${name}: ${cfg.formula}`));
        if (next !== cfg.formula) {
          patches.set(cfg,next);
          effects.add(`${name}: ${cfg.formula} → ${next}`);
        }
      }
      for (const key of ['showhide','setvalue','lookup','validations','in_group','rules','conditionalFormatting']) {
        if (!att[key] || !Object.keys(att[key]).length) continue;
        if (removed.has(i)) effects.add(`${name} · ${key}`);
        else for (const target of targets) if (mentions(att[key],target)) conflicts.add(`${target} → ${name} · ${key}`);
      }
      if (!removed.has(i) && d) for (const target of targets) {
        const token = new RegExp(`(?<![\\wÀ-ÿ])${target.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(?![\\wÀ-ÿ])`);
        if (mentions(d.dependencies?.atts,target) || [d.expression,d.fn,d.body,d.function].some(v=>v && token.test(v))) conflicts.add(`${target} → ${name} · derived: ${d.expression || d.fn || d.mode}`);
      }
    }
  }
  for (const view of views) {
    for (const [i,name] of indices.map(i=>[i,names[i]])) {
      for (const key of ['filters','formatting','binning','groupBySelectedValues']) if (view[key]?.[i] != null) effects.add(`${name} · ${key}`);
      if (view.sortCriteria?.some(c=>c.column===i)) effects.add(`${name} · sort`);
      if (view.groupByColumns?.includes(i)) effects.add(`${name} · group`);
      if (view.columns_visible?.[name] != null) effects.add(`${name} · columns_visible`);
      if (Object.keys(view.ssFormats||{}).some(k=>k.endsWith(':'+i))) effects.add(`${name} · ssFormats`);
      if (st.relation.colored_items?.[name]?.length) effects.add(`${name} · colored_items`);
      if (st.columnTypes[i] === 'id' && (Object.values(st.relation.colored_items||{}).some(a=>a.length) || Object.values(st.relation.columns).some(a=>a?.derived?.options?.record_overrides))) conflicts.add(`${name} · ID`);
      if (view.order?.Coluna_Order === name || (view.show_hierarchy && [view.hierarchy_column,view.hierarchy_childs_column,view.hierarchy_show_column].includes(name))) conflicts.add(`${name} · order / hierarchy`);
      if (mentions(view.advancedSearchApplied,name)) conflicts.add(`${name} · advancedSearch`);
      for (const [col,config] of Object.entries(view.binning||{})) if (!removed.has(+col) && config.sourceColumn === name) conflicts.add(`${name} → ${names[col]} · binning`);
      for (const [col,rules] of Object.entries(view.formatting||{})) if (!removed.has(+col) && mentions(rules,name)) conflicts.add(`${name} → ${names[col]} · formatting`);
      const pivot = view.pivotConfig;
      if (pivot && [pivot.rowColumn,pivot.colColumn,pivot.rowDim,pivot.colDim,...(pivot.values||[]).map(v=>v.column)].includes(i)) effects.add(`${name} · pivot`);
    }
  }
  // Other relations are not part of this transaction. Don't silently retarget
  // their sheet references if a letter moves.
  for (const [sheet,entity] of Object.entries(entities)) {
    if (!st.relation.name || sheet === st.relation.name || entity === st.relation) continue;
    for (const [key,att] of Object.entries(entity?.columns || {})) {
      const d = att?.derived;
      for (const cfg of [d,...Object.values(d?.options?.record_overrides?.entries||{})]) {
        if (!cfg?.formula) continue;
        replaceOutsideStrings(cfg.formula,/(?:'([^']+)'|([\wÀ-ÿ]+))!([^,;)]+)/g,(full,q,b,ref)=>{
          if ((q||b) === st.relation.name && [...ref.matchAll(/\$?([a-z]{1,3})\$?\d+/gi)].some(m=>columnLetterToNumber(m[1])>=Math.min(...indices)+1)) conflicts.add(`${sheet}.${key}: ${cfg.formula}`);
          return full;
        });
      }
    }
  }
  return { targets, conflicts:[...conflicts], effects:[...effects], commit() {
    if (conflicts.size) return false;
    const keep = names.map((_,i)=>i).filter(i=>!removed.has(i));
    const remap = i=>i == null ? null : keep.indexOf(i);
    for (const view of views) {
      for (const key of ['filters','formatting','groupBySelectedValues','binning']) if (view[key]) {
        view[key] = Object.fromEntries(Object.entries(view[key]).filter(([i])=>!removed.has(+i)).map(([i,v])=>[remap(+i),v]));
      }
      if (view.ssFormats) view.ssFormats = Object.fromEntries(Object.entries(view.ssFormats).flatMap(([k,v])=>{
        const [r,c] = k.split(':');
        return removed.has(+c) ? [] : [[`${r}:${remap(+c)}`,v]];
      }));
      if (view.columns_visible) view.columns_visible = Object.fromEntries(Object.entries(view.columns_visible).filter(([k])=>!targets.includes(k)));
      if (view === ui) view.ssColumnOrder = model.letterCols.filter(i=>!removed.has(i)).map(i=>names[i]);
      else if (view.ssColumnOrder) view.ssColumnOrder = view.ssColumnOrder.filter(k=>!targets.includes(k));
      if (view.sortCriteria) view.sortCriteria = view.sortCriteria.filter(c=>!removed.has(c.column)).map(c=>({...c,column:remap(c.column)}));
      if (view.groupByColumns) view.groupByColumns = view.groupByColumns.filter(i=>!removed.has(i)).map(remap);
      if (view.pivotConfig) {
        const p = {...view.pivotConfig};
        for (const k of ['rowColumn','colColumn','rowDim','colDim']) if (Number.isInteger(p[k])) p[k] = removed.has(p[k]) ? null : remap(p[k]);
        if (p.values) p.values = p.values.filter(v=>!removed.has(v.column)).map(v=>({...v,column:remap(v.column)}));
        view.pivotConfig = p;
      }
    }
    patches.forEach((formula,cfg)=>{cfg.formula=formula;});
    for (const name of targets) {
      delete st.options?.[name];
      delete st.relation.options?.[name];
      delete st.relation.colored_items?.[name];
      delete st.relation.columns[name];
    }
    st.columnNames = keep.map(i=>names[i]);
    st.columnTypes = keep.map(i=>st.columnTypes[i]);
    if (st.columnAtts) st.columnAtts = keep.map(i=>st.columnAtts[i]);
    const descending = [...removed].sort((a,b)=>b-a);
    for (const row of st.relation.items) {
      if (Array.isArray(row)) for (const i of descending) row.splice(i,1);
      else for (const name of targets) delete row[name];
    }
    st._ssVisibleNames = null;
    st._ssColumnOrder = ui.ssColumnOrder;
    ui.selectedColumns = new Set();
    ui.expandedGroups = new Set();
    ui.groupedData = null;
    st._ssActive = st._ssSel = null;
    st._derivedCache?.clear();
    clearSpreadsheetParserCache(st);
    return true;
  }};
}
