let _deps = {};

export function setTemplateDeps(deps) {
  _deps = deps;
}

function getAllEntities() { return _deps.all_entities || {}; }
function getNextNegativeId() { return _deps.getNextNegativeId ? _deps.getNextNegativeId() : String(-Date.now()); }
function generateGuid() { return _deps.generateGuid ? _deps.generateGuid() : crypto.randomUUID(); }
function generateUlid() { return _deps.generateUlid ? _deps.generateUlid() : ''; }
function generateFid(cfg, rel) { return _deps.generateFid ? _deps.generateFid(cfg, rel) : ''; }
function resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }

function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }

if (typeof window !== 'undefined' && window.templateName === undefined) {
  window.templateName = '';
}

export function isTemplateMode() {
  return typeof window !== 'undefined' && window.templateName !== '' && window.templateName != null;
}

export function getActiveItems(st) {
  if (!st || !st.relation) return [];
  if (isTemplateMode()) {
    if (!st.relation.template_items) st.relation.template_items = {};
    if (!st.relation.template_items[window.templateName]) {
      st.relation.template_items[window.templateName] = [];
    }
    return st.relation.template_items[window.templateName];
  }
  return st.relation.items;
}

export function setActiveItems(st, items) {
  if (!st || !st.relation) return;
  if (isTemplateMode()) {
    if (!st.relation.template_items) st.relation.template_items = {};
    st.relation.template_items[window.templateName] = items;
  } else {
    st.relation.items = items;
  }
}

export function getTemplateNames(st) {
  if (!st || !st.relation || !st.relation.template_items) return [];
  return Object.keys(st.relation.template_items);
}

export function getTemplateNamesAcrossAllEntities() {
  const all = getAllEntities();
  const names = new Set();
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (rel && rel.template_items) {
      for (const name of Object.keys(rel.template_items)) {
        names.add(name);
      }
    }
  }
  return [...names];
}

export function getTemplateInfo(templateName) {
  const all = getAllEntities();
  const info = [];
  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (rel && rel.template_items && rel.template_items[templateName]) {
      const items = rel.template_items[templateName];
      if (items.length > 0) {
        info.push({ entity: entityName, count: items.length });
      }
    }
  }
  return info;
}

export function ensureTemplateItems(rel) {
  if (!rel.template_items) rel.template_items = {};
}

export function applyTemplate(templateName) {
  const all = getAllEntities();
  let totalCreated = 0;
  let entityCount = 0;

  for (const [entityName, entitySt] of Object.entries(all)) {
    const rel = entitySt.relation || entitySt;
    if (!rel || !rel.template_items || !rel.template_items[templateName]) continue;
    const templateRows = rel.template_items[templateName];
    if (!templateRows || templateRows.length === 0) continue;

    if (!rel.items) rel.items = [];
    const cols = rel.columns || {};
    const colNames = Object.keys(cols);

    for (const templateRow of templateRows) {
      const newRow = [...templateRow];

      for (let i = 0; i < colNames.length; i++) {
        const colDef = cols[colNames[i]];
        const kind = resolveColumnKind(colDef);
        if (kind === 'id') {
          newRow[i] = getNextNegativeId();
        } else if (kind === 'guid') {
          newRow[i] = generateGuid();
        } else if (kind === 'ulid') {
          newRow[i] = generateUlid();
        } else if (kind === 'fid') {
          const fidCfg = (typeof colDef === 'object' && colDef.fid) ? colDef.fid : null;
          if (fidCfg) {
            newRow[i] = generateFid(fidCfg, rel);
          }
        }
      }

      const tsIdx = colNames.indexOf('_template_source');
      if (tsIdx !== -1) {
        newRow[tsIdx] = templateName;
      }

      rel.items.push(newRow);
      totalCreated++;
    }
    entityCount++;
  }

  return { totalCreated, entityCount };
}

export function enterTemplateMode(st, templateName) {
  if (!templateName) return;
  ensureTemplateItems(st.relation);
  if (!st.relation.template_items[templateName]) {
    st.relation.template_items[templateName] = [];
  }
  if (!st.relation._baseItems) {
    st.relation._baseItems = st.relation.items;
  }
  window.templateName = templateName;
  st.relation.items = st.relation.template_items[templateName];
}

export function exitTemplateMode(st) {
  if (st.relation._baseItems) {
    st.relation.items = st.relation._baseItems;
  }
  window.templateName = '';
}

export function syncItemsForMode(st) {
  if (!st || !st.relation) return;
  if (isTemplateMode()) {
    ensureTemplateItems(st.relation);
    if (!st.relation._baseItems) {
      st.relation._baseItems = st.relation.items;
    }
    if (!st.relation.template_items[window.templateName]) {
      st.relation.template_items[window.templateName] = [];
    }
    st.relation.items = st.relation.template_items[window.templateName];
  } else if (st.relation._baseItems) {
    st.relation.items = st.relation._baseItems;
  }
}

export function showTemplateEnterDialog(st) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:380px;max-width:500px;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.enter_mode');
  dialog.appendChild(title);

  const existingNames = getTemplateNamesAcrossAllEntities();

  let selectedName = '';

  if (existingNames.length > 0) {
    const selectLabel = document.createElement('div');
    selectLabel.style.cssText = 'margin-bottom:6px;font-size:13px;color:var(--text-muted,#666);';
    selectLabel.textContent = t('relation.template.select_existing');
    dialog.appendChild(selectLabel);

    const select = document.createElement('select');
    select.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;margin-bottom:12px;';
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '—';
    select.appendChild(emptyOpt);
    for (const name of existingNames) {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => { selectedName = select.value; });
    dialog.appendChild(select);
  }

  const newLabel = document.createElement('div');
  newLabel.style.cssText = 'margin-bottom:6px;font-size:13px;color:var(--text-muted,#666);';
  newLabel.textContent = t('relation.template.or_create_new');
  dialog.appendChild(newLabel);

  const newInput = document.createElement('input');
  newInput.type = 'text';
  newInput.placeholder = t('relation.template.template_name');
  newInput.style.cssText = 'width:100%;padding:6px 8px;border:1px solid var(--border-subtle,#ccc);border-radius:4px;box-sizing:border-box;';
  newInput.addEventListener('input', () => {
    if (newInput.value.trim()) selectedName = newInput.value.trim();
  });
  dialog.appendChild(newInput);

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.enter_mode');
  confirmBtn.addEventListener('click', () => {
    if (!selectedName) return;
    enterTemplateMode(st, selectedName);
    overlay.remove();
    renderTable(st);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

export function showTemplateApplyDialog(st) {
  const allNames = getTemplateNamesAcrossAllEntities();
  if (allNames.length === 0) {
    showToast(t('relation.template.no_templates'), 'info');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:20px;min-width:400px;max-width:600px;max-height:80vh;overflow-y:auto;box-shadow:0 4px 24px rgba(0,0,0,0.2);';

  const title = document.createElement('h3');
  title.style.cssText = 'margin:0 0 16px 0;';
  title.textContent = t('relation.template.apply');
  dialog.appendChild(title);

  let selectedTemplate = '';

  for (const name of allNames) {
    if (isTemplateMode() && name === window.templateName) continue;
    const info = getTemplateInfo(name);
    const totalRecords = info.reduce((sum, i) => sum + i.count, 0);

    const item = document.createElement('div');
    item.style.cssText = 'padding:10px 12px;margin:4px 0;border-radius:6px;cursor:pointer;border:1px solid var(--border-subtle,#ddd);';

    const nameEl = document.createElement('div');
    nameEl.style.cssText = 'font-weight:600;margin-bottom:4px;';
    nameEl.textContent = name;
    item.appendChild(nameEl);

    for (const entry of info) {
      const detail = document.createElement('div');
      detail.style.cssText = 'font-size:12px;color:var(--text-muted,#666);padding-left:8px;';
      detail.textContent = tf('relation.template.records_in', { count: entry.count, entity: entry.entity });
      item.appendChild(detail);
    }

    item.addEventListener('click', () => {
      dialog.querySelectorAll('.template-selected').forEach(el => {
        el.classList.remove('template-selected');
        el.style.background = '';
        el.style.borderColor = 'var(--border-subtle,#ddd)';
      });
      item.classList.add('template-selected');
      item.style.background = 'var(--surface-subtle,#f0f0f0)';
      item.style.borderColor = 'var(--border-strong,#999)';
      selectedTemplate = name;
    });

    dialog.appendChild(item);
  }

  const btnRow = document.createElement('div');
  btnRow.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';

  const cancelBtn = document.createElement('button');
  cancelBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:1px solid var(--border-subtle,#ccc);background:var(--surface-base,#fff);cursor:pointer;';
  cancelBtn.textContent = t('relation.structure.ro_cancel');
  cancelBtn.addEventListener('click', () => overlay.remove());

  const confirmBtn = document.createElement('button');
  confirmBtn.style.cssText = 'padding:6px 16px;border-radius:4px;border:none;background:var(--color-1,#4a90d9);color:#fff;cursor:pointer;';
  confirmBtn.textContent = t('relation.template.apply');
  confirmBtn.addEventListener('click', () => {
    if (!selectedTemplate) return;
    const result = applyTemplate(selectedTemplate);
    overlay.remove();
    showToast(tf('relation.template.applied_success', { count: result.totalCreated, entities: result.entityCount }), 'success');
    renderTable(st);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);

  overlay.appendChild(dialog);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
