let _deps = {};

export function setInheritanceDeps(deps) {
  _deps = deps;
}

function getAllEntities() { return _deps.all_entities || {}; }
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
function resolveColumnKind(colValue) { return _deps.resolveColumnKind ? _deps.resolveColumnKind(colValue) : 'string'; }
function generateGuid() { return _deps.generateGuid ? _deps.generateGuid() : crypto.randomUUID(); }
function getNextNegativeId() { return _deps.getNextNegativeId ? _deps.getNextNegativeId() : String(-Date.now()); }
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }

function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, v) { return (window.tf || function(x) { return x; })(k, v); }

function getEntityState(entityName) {
  const all = getAllEntities();
  return all[entityName] || null;
}

function getRelOptions(entityName) {
  const st = getEntityState(entityName);
  if (!st) return null;
  return st.rel_options || st.relation?.rel_options || null;
}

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
