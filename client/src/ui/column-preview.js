import { previewFilterCount } from '../core/filtering.js';
import { positionPlan, outlierPlan, binPlan, columnSample } from '../core/column-commands.js';
import { getFilters } from '../core/state.js';

export function filterLabel(filter,t) {
  const p = filter.params;
  if (p?.position) {
    const key = {top:'relation.colmenu.top',middle:'relation.colmenu.middle',bottom:'relation.colmenu.bottom'}[p.position];
    return `${t(key)} ${p.n}${p.isPercent ? '%' : ''}`;
  }
  if (p?.method) return `${t(p.mode === 'keep' ? 'relation.colmenu.choose_outliers' : 'relation.colmenu.choose_not_outliers')} · ${p.method === 'iqr' ? 'IQR' : 'σ'} × ${p.multiplier}`;
  if (filter.values) return `${t('relation.colmenu.filter_values')}: ${filter.values.map(v=>v ?? '∅').join(', ')}`;
  const c = filter.criteria || {};
  if (c.nullOnly || c.notNull) return t(c.nullOnly ? 'relation.colmenu.only_null' : 'relation.colmenu.not_null');
  if (c.comparison) return `${({eq:'=',neq:'≠',gte:'≥',gt:'>',lte:'≤',lt:'<',between:'∈'})[c.comparison]} ${c.comparison === 'between' ? `[${c.value}, ${c.value2}]` : c.value}`;
  if (c.textOp) {
    const key = {includes:'relation.filter.text_includes', equals:'relation.filter.text_equal_to', startsWith:'relation.filter.text_starts_with', endsWith:'relation.filter.text_ends_with', regex:'relation.filter.text_regex'}[c.textOp];
    return `${t(key)}: ${c.textValue}${c.caseSensitive ? ' · '+t('relation.filter.case_sensitive') : ''}`;
  }
  return `${t('relation.filter.active')} (${filter.indices?.size ?? ''})`;
}

export function filterTags(st,t) {
  const tags = document.createElement('div');
  tags.className = 'column-filter-tags';
  for (const [col,filter] of Object.entries(getFilters(st))) {
    const tag = document.createElement('span');
    tag.textContent = `${st.columnNames[col]} · ${filterLabel(filter,t)}`;
    tags.append(tag);
  }
  return tags;
}

function previewAfter(row) {
  const output = document.createElement('output');
  output.className = 'column-preview';
  row.after(output);
  return output;
}

export function wirePreviews(root,st,col,t) {
  const params = getFilters(st)[col]?.params;
  const commands = new Map();
  for (const row of root.querySelectorAll('[data-testid^="filter-topn"], .outliers-row, .binning-row')) {
    const bin = row.matches('.binning-row');
    const outlier = row.matches('.outliers-row');
    const pct = !!row.querySelector('.filter-pct-input');
    const input = row.querySelector('input');
    const select = row.querySelector('select');
    const mode = row.querySelector('.filter-outlier-mode');
    if (outlier && params?.method) {
      select.value = params.method;
      input.value = params.multiplier;
      mode.value = params.mode;
    } else if (!bin && !outlier && params?.position && pct === params.isPercent) {
      select.value = params.position;
      input.value = params.n;
    }
    const output = previewAfter(row);
    input.setAttribute('aria-label',bin ? t('relation.colmenu.bins_label') : outlier ? 'k' : pct ? '%' : 'N');
    const action = bin ? 'apply-binning' : row.querySelector('button').dataset.action;
    const update = (rows = columnSample(st,col)) => {
      const method = select.value, n = input.valueAsNumber;
      if (bin) input.disabled = ['sturges','scott'].includes(method);
      const plan = bin ? binPlan(rows,n,method) : outlier ? outlierPlan(rows,method,n,mode.value) : positionPlan(rows,method,n,pct);
      input.setAttribute('aria-invalid',String(!!plan.error));
      output.classList.toggle('invalid',!!plan.error);
      const hint = outlier ? (method === 'iqr' ? 'n ≥ 4 · IQR = Q3 − Q1 · [Q1 − k×IQR, Q3 + k×IQR]' : `n ≥ 2 · ${t('relation.preview.population')}`) : '';
      if (plan.error) output.textContent = `${hint} ${t('relation.preview.check')}: ${plan.error}`;
      else if (bin) output.textContent = `${t('relation.preview.edges')} ${plan.labels.join(' · ')}\n${rows.filter(r=>plan.assignments.has(r.idx)).slice(0,5).map(r=>`${r.value} → ${plan.assignments.get(r.idx)}`).join(' · ')}`;
      else {
        const limit = outlier ? `${hint}\nx ${mode.value === 'keep' ? '∉' : '∈'} [${plan.low}, ${plan.high}] · ` : '';
        const shown = previewFilterCount(st,col,new Set(plan.selected.map(r=>r.idx)));
        const examples = plan.selected.slice(0,5).map(r=>`${r.value} (#${r.idx+1})`);
        output.textContent = `${limit}${plan.selected.length}/${rows.length} → ${examples.join(', ') || '∅'}${plan.selected.length>5?' …':''}`;
        if (shown !== plan.selected.length) output.textContent += ` · ${shown} ${t('relation.pagination.filtered')}`;
      }
      return plan;
    };
    row.oninput = row.onchange = () => update();
    commands.set(action,update);
  }
  return {
    refresh(section) {
      const rows = columnSample(st,col);
      for (const [action,update] of commands) if ((action === 'apply-binning') === (section === 'binning')) update(rows);
    },
    read: action => commands.get(action)?.()
  };
}

export function confirmCommand(title,detail,button,onConfirm,t,control) {
  const dialog = document.createElement('div');
  dialog.className = 'filter-dialog command-confirm';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML = `<div class="filter-dialog-header"><strong></strong><button class="btn-close-dialog" aria-label="${t('relation.common.close')}">×</button></div>
    <div class="column-preview"></div><div class="filter-dialog-footer"><button class="btn btn-outline cancel">${t('relation.common.cancel')}</button><button class="btn btn-primary confirm"></button></div>`;
  dialog.querySelector('strong').textContent = title;
  const preview = dialog.querySelector('.column-preview');
  preview.textContent = detail;
  if (control) preview.before(control);
  const confirm = dialog.querySelector('.confirm');
  confirm.textContent = button;
  confirm.hidden = confirm.disabled = !onConfirm;
  confirm.onclick = () => { dialog.remove(); onConfirm?.(); };
  const cancel = dialog.querySelector('.cancel');
  cancel.onclick = dialog.querySelector('.btn-close-dialog').onclick = () => dialog.remove();
  dialog.onkeydown = e => { if (e.key === 'Escape') dialog.remove(); };
  document.body.append(dialog);
  cancel.focus();
  return dialog;
}
