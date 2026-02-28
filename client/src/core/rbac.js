let _allEntities = null;
let _getAttFn = null;

export function _setRbacDeps(deps) {
  if (deps.allEntities) _allEntities = deps.allEntities;
  if (deps.getAttFn) _getAttFn = deps.getAttFn;
}

function t(key) { return window.t ? window.t(key) : key; }
function tf(key, vars) { return window.tf ? window.tf(key, vars) : key; }

export function showRbacAdminDialog() {
  var rbac = getRbacData();
  var overlay = document.createElement('div');
  overlay.className = 'generic-dialog-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';
  var dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card-bg,#fff);border-radius:8px;padding:20px;max-width:900px;width:95%;max-height:85vh;overflow:auto;box-shadow:0 4px 20px rgba(0,0,0,0.3);';

  var header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;';
  var titleEl = document.createElement('h3');
  titleEl.style.margin = '0';
  titleEl.textContent = 'RBAC — ' + (t('relation.rbac.permission_matrix') || 'Administration');
  var closeBtn = document.createElement('button');
  closeBtn.style.cssText = 'background:none;border:none;font-size:20px;cursor:pointer;color:var(--text);';
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', function() { overlay.remove(); });
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
  header.appendChild(titleEl);
  header.appendChild(closeBtn);
  dialog.appendChild(header);

  var content = document.createElement('div');
  content.className = 'rbac-admin-panel';
  var tabBar = document.createElement('div');
  tabBar.className = 'rbac-admin-tabs';
  var tabs = [
    { id: 'matrix', label: t('relation.rbac.permission_matrix') || 'Permission Matrix' },
    { id: 'effective', label: t('relation.rbac.effective_permissions') || 'Effective Permissions' },
    { id: 'hierarchy', label: t('relation.rbac.role_hierarchy') || 'Role Hierarchy' },
    { id: 'sod', label: t('relation.rbac.separation_of_duty') || 'Separation of Duty' }
  ];
  var panels = {};

  tabs.forEach(function(tab) {
    var btn = document.createElement('button');
    btn.className = 'rbac-admin-tab';
    btn.textContent = tab.label;
    btn.setAttribute('data-tab', tab.id);
    btn.addEventListener('click', function() {
      tabBar.querySelectorAll('.rbac-admin-tab').forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      Object.values(panels).forEach(function(p) { p.style.display = 'none'; });
      panels[tab.id].style.display = '';
    });
    tabBar.appendChild(btn);
  });
  content.appendChild(tabBar);

  panels.matrix = buildPermissionMatrixPanel(rbac);
  panels.effective = buildEffectivePermissionsPanel(rbac);
  panels.hierarchy = buildRoleHierarchyPanel(rbac);
  panels.sod = buildSoDPanel(rbac);

  Object.values(panels).forEach(function(p) {
    p.style.display = 'none';
    content.appendChild(p);
  });

  tabBar.querySelector('.rbac-admin-tab').classList.add('active');
  panels.matrix.style.display = '';

  dialog.appendChild(content);
  overlay.appendChild(dialog);
  overlay.addEventListener('click', function(e) { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

export function buildPermissionMatrixPanel(rbac) {
  var panel = document.createElement('div');
  panel.className = 'rbac-panel rbac-matrix-panel';
  if (!rbac) {
    panel.innerHTML = '<p class="rbac-notice">' + (t('relation.rbac.not_configured') || 'RBAC not configured — all actions allowed') + '</p>';
    return panel;
  }
  var rolesRel = rbac.roles;
  var permsRel = rbac.permissions;
  var roleColKeys = Object.keys(rolesRel.columns || {});
  var roleNameIdx = roleColKeys.indexOf('role_name');
  var roleNames = (rolesRel.items || []).map(function(r) {
    var v = roleNameIdx >= 0 ? r[roleNameIdx] : '';
    return typeof v === 'object' ? (v[window.currentLang] || v.en || v.pt || '') : String(v || '');
  });

  var permColKeys = Object.keys(permsRel.columns || {});
  var pRoleIdx = permColKeys.indexOf('role');
  var pResTypeIdx = permColKeys.indexOf('resource_type');
  var pResIdIdx = permColKeys.indexOf('resource_id');
  var pActionIdx = permColKeys.indexOf('action');
  var pEffectIdx = permColKeys.indexOf('effect');
  var actions = ['create', 'read', 'update', 'delete_action', 'execute', 'admin'];

  var resourceSet = new Set();
  (permsRel.items || []).forEach(function(p) {
    var resType = String(p[pResTypeIdx] || '');
    var resId = String(p[pResIdIdx] || '');
    resourceSet.add(resType + ':' + resId);
  });
  var resources = Array.from(resourceSet).sort();

  var table = document.createElement('table');
  table.className = 'rbac-matrix';
  var thead = '<tr><th>' + (t('relation.rbac.role_name') || 'Role') + '</th>';
  resources.forEach(function(r) {
    actions.forEach(function(a) {
      thead += '<th class="rbac-matrix-header"><span class="rbac-res">' + r + '</span><br><span class="rbac-act">' + a + '</span></th>';
    });
  });
  thead += '</tr>';
  table.innerHTML = thead;

  function checkPermissionForRole(roleName, resType, resId, action) {
    var allRoles = new Set();
    getRoleHierarchy(roleName, rbac).forEach(function(r) { allRoles.add(r); });
    var perms = rbac.permissions.items || [];
    var allowed = null;
    for (var i = 0; i < perms.length; i++) {
      var perm = perms[i];
      var permRole = typeof perm[pRoleIdx] === 'object' ? (perm[pRoleIdx][window.currentLang] || perm[pRoleIdx].en || '') : String(perm[pRoleIdx] || '');
      if (!allRoles.has(permRole)) continue;
      var prt = String(perm[pResTypeIdx] || '');
      var pri = String(perm[pResIdIdx] || '');
      var pa = String(perm[pActionIdx] || '');
      var pe = String(perm[pEffectIdx] || '').toLowerCase();
      var mt = prt === '*' || prt === resType;
      var mi = pri === '*' || pri === resId;
      var ma = pa === '*' || pa === action;
      if (mt && mi && ma) {
        if (pe === 'deny') return false;
        if (pe === 'allow') allowed = true;
      }
    }
    return allowed !== null ? allowed : false;
  }

  var tbody = document.createElement('tbody');
  roleNames.forEach(function(roleName) {
    var tr = document.createElement('tr');
    tr.innerHTML = '<td class="rbac-role-cell">' + roleName + '</td>';
    resources.forEach(function(res) {
      actions.forEach(function(act) {
        var parts = res.split(':');
        var resType = parts[0];
        var resId = parts.slice(1).join(':');
        var result = checkPermissionForRole(roleName, resType, resId, act);
        var td = document.createElement('td');
        td.className = result ? 'allow' : 'deny';
        td.textContent = result ? '✓' : '✗';
        td.title = roleName + ' → ' + res + ' → ' + act + ': ' + (result ? 'Allow' : 'Deny');
        tr.appendChild(td);
      });
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  panel.appendChild(table);
  return panel;
}

export function buildEffectivePermissionsPanel(rbac) {
  var panel = document.createElement('div');
  panel.className = 'rbac-panel rbac-effective-panel';
  if (!rbac) {
    panel.innerHTML = '<p class="rbac-notice">' + (t('relation.rbac.not_configured') || 'RBAC not configured') + '</p>';
    return panel;
  }

  var inputRow = document.createElement('div');
  inputRow.className = 'rbac-input-row';
  var label = document.createElement('label');
  label.textContent = (t('relation.rbac.usernames') || 'Username') + ': ';
  var input = document.createElement('input');
  input.type = 'text';
  input.className = 'rbac-username-input';
  input.value = window.currentUser || 'DuarteGouveia';
  input.placeholder = 'Username';
  var checkBtn = document.createElement('button');
  checkBtn.className = 'btn btn-sm btn-primary';
  checkBtn.textContent = '🔍';
  inputRow.appendChild(label);
  inputRow.appendChild(input);
  inputRow.appendChild(checkBtn);
  panel.appendChild(inputRow);

  var resultDiv = document.createElement('div');
  resultDiv.className = 'rbac-effective-result';
  panel.appendChild(resultDiv);

  function renderEffective() {
    var username = input.value.trim();
    var roles = getUserRoles(username);
    var effective = getEffectivePermissions(username);
    var html = '<h4>' + username + '</h4>';
    html += '<p><strong>' + (t('relation.rbac.actor_role') || 'Roles') + ':</strong> ' + (roles.length > 0 ? roles.join(', ') : '<em>none</em>') + '</p>';
    var keys = Object.keys(effective);
    if (keys.length === 1 && keys[0] === 'all') {
      html += '<p>' + (t('relation.rbac.not_configured') || 'All actions allowed') + '</p>';
    } else {
      html += '<table class="rbac-effective-table"><tr><th>Resource</th><th>Action</th><th>Effect</th></tr>';
      keys.forEach(function(k) {
        var parts = k.split('::');
        var cls = effective[k] === 'deny' ? 'deny' : 'allow';
        html += '<tr class="' + cls + '"><td>' + parts[0] + ':' + parts[1] + '</td><td>' + parts[2] + '</td><td>' + effective[k] + '</td></tr>';
      });
      html += '</table>';
    }
    resultDiv.innerHTML = html;
  }
  checkBtn.addEventListener('click', renderEffective);
  renderEffective();
  return panel;
}

export function buildRoleHierarchyPanel(rbac) {
  var panel = document.createElement('div');
  panel.className = 'rbac-panel rbac-hierarchy-panel';
  if (!rbac) {
    panel.innerHTML = '<p class="rbac-notice">' + (t('relation.rbac.not_configured') || 'RBAC not configured') + '</p>';
    return panel;
  }
  var rolesRel = rbac.roles;
  var colKeys = Object.keys(rolesRel.columns || {});
  var nameIdx = colKeys.indexOf('role_name');
  var parentIdx = colKeys.indexOf('parent');
  var priorityIdx = colKeys.indexOf('priority');

  var roles = (rolesRel.items || []).map(function(r) {
    var nameVal = nameIdx >= 0 ? r[nameIdx] : '';
    return {
      name: typeof nameVal === 'object' ? (nameVal[window.currentLang] || nameVal.en || nameVal.pt || '') : String(nameVal || ''),
      parent: parentIdx >= 0 ? String(r[parentIdx] || '') : '',
      priority: priorityIdx >= 0 ? (parseInt(r[priorityIdx]) || 0) : 0
    };
  });

  function buildTreeHtml(parentId, depth) {
    var children = roles.filter(function(r) { return r.parent === parentId; });
    if (children.length === 0) return '';
    var html = '<ul class="rbac-tree-level">';
    children.sort(function(a, b) { return b.priority - a.priority; });
    children.forEach(function(child) {
      html += '<li class="rbac-tree-node">';
      html += '<span class="rbac-tree-role" style="margin-left:' + (depth * 16) + 'px">';
      html += '📋 <strong>' + child.name + '</strong>';
      html += ' <small>(P:' + child.priority + ')</small>';
      html += '</span>';
      html += buildTreeHtml(child.name, depth + 1);
      html += '</li>';
    });
    html += '</ul>';
    return html;
  }

  var rootRoles = roles.filter(function(r) { return !r.parent; });
  var html = '<h4>' + (t('relation.rbac.role_hierarchy') || 'Role Hierarchy') + '</h4>';
  rootRoles.sort(function(a, b) { return b.priority - a.priority; });
  html += '<ul class="rbac-tree-level">';
  rootRoles.forEach(function(root) {
    html += '<li class="rbac-tree-node">';
    html += '<span class="rbac-tree-role">🏛️ <strong>' + root.name + '</strong>';
    html += ' <small>(P:' + root.priority + ')</small></span>';
    html += buildTreeHtml(root.name, 1);
    html += '</li>';
  });
  html += '</ul>';
  panel.innerHTML = html;
  return panel;
}

export function buildSoDPanel(rbac) {
  var panel = document.createElement('div');
  panel.className = 'rbac-panel rbac-sod-panel';
  if (!rbac) {
    panel.innerHTML = '<p class="rbac-notice">' + (t('relation.rbac.not_configured') || 'RBAC not configured') + '</p>';
    return panel;
  }

  var html = '<h4>' + (t('relation.rbac.separation_of_duty') || 'Separation of Duty') + '</h4>';

  var rolesRel = rbac.roles;
  var colKeys = Object.keys(rolesRel.columns || {});
  var nameIdx = colKeys.indexOf('role_name');
  var mexIdx = colKeys.indexOf('mutually_exclusive_with');
  var maxIdx = colKeys.indexOf('max_members');
  var sodPairs = [];

  (rolesRel.items || []).forEach(function(r) {
    var nameVal = nameIdx >= 0 ? r[nameIdx] : '';
    var name = typeof nameVal === 'object' ? (nameVal[window.currentLang] || nameVal.en || nameVal.pt || '') : String(nameVal || '');
    var mex = mexIdx >= 0 ? String(r[mexIdx] || '') : '';
    var maxM = maxIdx >= 0 ? r[maxIdx] : null;
    if (mex) {
      sodPairs.push({ role: name, exclusive: mex });
    }
    if (maxM && maxM > 0) {
      sodPairs.push({ role: name, maxMembers: maxM });
    }
  });

  if (sodPairs.length === 0) {
    html += '<p>No SoD constraints defined.</p>';
  } else {
    html += '<table class="rbac-sod-table"><tr><th>Role</th><th>Constraint</th></tr>';
    sodPairs.forEach(function(s) {
      if (s.exclusive) {
        html += '<tr><td>' + s.role + '</td><td>Mutually exclusive with: <strong>' + s.exclusive + '</strong></td></tr>';
      }
      if (s.maxMembers) {
        html += '<tr><td>' + s.role + '</td><td>Max members: <strong>' + s.maxMembers + '</strong></td></tr>';
      }
    });
    html += '</table>';
  }

  var actorsRel = rbac.actors;
  var actColKeys = Object.keys(actorsRel.columns || {});
  var actNameIdx = actColKeys.indexOf('name');
  var actUsernameIdx = actColKeys.indexOf('usernames');
  var actRoleIdx = actColKeys.indexOf('actor_role');

  var violations = [];
  (actorsRel.items || []).forEach(function(actor) {
    var actorNameVal = actNameIdx >= 0 ? actor[actNameIdx] : '';
    var actorName = typeof actorNameVal === 'object' ? (actorNameVal[window.currentLang] || actorNameVal.en || actorNameVal.pt || '') : String(actorNameVal || '');
    var username = actUsernameIdx >= 0 ? String(actor[actUsernameIdx] || '') : '';
    var conflicts = checkSoDConflicts(username);
    conflicts.forEach(function(c) {
      violations.push({ actor: actorName, username: username, role1: c.role1, role2: c.role2 });
    });
  });

  if (violations.length > 0) {
    html += '<h4 class="rbac-sod-warning-title">⚠️ Active Violations</h4>';
    html += '<div class="rbac-sod-violations">';
    violations.forEach(function(v) {
      html += '<div class="rbac-sod-warning">';
      html += '<strong>' + v.actor + '</strong> (' + v.username + '): ';
      html += tf('relation.rbac.sod_violation', { roleA: v.role1, roleB: v.role2 });
      html += '</div>';
    });
    html += '</div>';
  } else {
    html += '<p style="color: var(--success, #40a02b);">✓ No active SoD violations found.</p>';
  }

  panel.innerHTML = html;
  return panel;
}

export function rbacEnforceMenuVisibility(menuContainer) {
  if (!menuContainer) return;
  var rbac = getRbacData();
  if (!rbac) return;
  var username = window.currentUser || '';
  if (!username) return;
  menuContainer.querySelectorAll('[data-required-roles]').forEach(function(item) {
    var roles = item.getAttribute('data-required-roles');
    if (!roles) return;
    var requiredList = roles.split(',').map(function(r) { return r.trim(); });
    var userRoles = getUserRoles(username);
    var hasRole = requiredList.some(function(r) { return userRoles.includes(r); });
    item.style.display = hasRole ? '' : 'none';
  });
}

export function rbacEnforceRelationActions(st) {
  if (!st || !st.container) return;
  const username = window.currentUser || '';
  if (!username) return;
  const entityName = st.relation && st.relation.name ? st.relation.name : '';
  if (!entityName) return;
  const actions = ['create', 'update', 'delete'];
  actions.forEach(function(action) {
    const allowed = checkPermission('relation', entityName, action, username);
    const selectors = {
      create: '.btn-new-record, .btn-new-quick, [data-testid="button-new"]',
      update: '.btn-edit-row, [data-action="edit"]',
      delete: '.btn-delete-row, [data-action="delete"]'
    };
    if (!allowed) {
      st.container.querySelectorAll(selectors[action] || '').forEach(function(btn) {
        btn.style.display = 'none';
        btn.disabled = true;
      });
    }
  });
}

export function rbacEnforceColumnVisibility(st, getAttFn) {
  if (!st) return;
  const getAttFunc = getAttFn || _getAttFn;
  const username = window.currentUser || '';
  if (!username) return;
  const entityName = st.relation && st.relation.name ? st.relation.name : '';
  if (!entityName) return;
  st.columnNames.forEach(function(colName, colIdx) {
    const canRead = checkPermission('column', entityName + '.' + colName, 'read', username);
    if (!canRead) {
      const att = getAttFunc ? getAttFunc(st, colIdx) : null;
      if (att) {
        att._rbac_hidden = true;
      }
    }
  });
}

export function rbacEnforceViewTabs(st) {
  if (!st || !st.container) return;
  const username = window.currentUser || '';
  if (!username) return;
  const entityName = st.relation && st.relation.name ? st.relation.name : '';
  st.container.querySelectorAll('.view-tab').forEach(function(tab) {
    const viewName = tab.dataset.view;
    if (!viewName) return;
    const allowed = checkPermission('view', entityName + '.' + viewName, 'read', username);
    if (!allowed) {
      tab.style.display = 'none';
    }
  });
}

export function applyRbacEnforcement(st, getAttFn) {
  try {
    const rbac = getRbacData();
    if (!rbac || (!rbac.roles && !rbac.actors && !rbac.permissions)) return;
    rbacEnforceRelationActions(st);
    rbacEnforceColumnVisibility(st, getAttFn);
    rbacEnforceViewTabs(st);
  } catch(e) {
  }
}

export function getRbacData() {
  if (window._rbacCache) return window._rbacCache;
  const allEntities = _allEntities || {};
  let rolesRel = null, actorsRel = null, permissionsRel = null;
  Object.keys(allEntities).forEach(function(key) {
    const e = allEntities[key];
    const name = (e.name || key || '').toLowerCase();
    if (name === 'roles' || name === 'role') rolesRel = e;
    if (name === 'actors' || name === 'actor') actorsRel = e;
    if (name === 'permissions' || name === 'permission') permissionsRel = e;
  });
  if (!rolesRel || !actorsRel || !permissionsRel) return null;
  window._rbacCache = { roles: rolesRel, actors: actorsRel, permissions: permissionsRel };
  return window._rbacCache;
}

export function invalidateRbacCache() {
  window._rbacCache = null;
}

export function rbacColIndex(rel, colName) {
  if (!rel || !rel.columns) return -1;
  var colKeys = Object.keys(rel.columns);
  return colKeys.indexOf(colName);
}

export function getUserRoles(username) {
  const rbac = getRbacData();
  if (!rbac) return [];
  username = username || window.currentUser || 'DuarteGouveia';
  const actorRows = rbac.actors.items || [];
  const usernamesIdx = rbacColIndex(rbac.actors, 'usernames');
  var rolesIdx = rbacColIndex(rbac.actors, 'roles');
  if (rolesIdx < 0) rolesIdx = rbacColIndex(rbac.actors, 'actor_role');
  if (rolesIdx < 0) rolesIdx = rbacColIndex(rbac.actors, 'role');
  const roleNames = [];
  for (const row of actorRows) {
    const usernames = row[usernamesIdx];
    const isMatch = Array.isArray(usernames) ? usernames.includes(username) : String(usernames) === username;
    if (isMatch && row[rolesIdx]) {
      const r = row[rolesIdx];
      if (Array.isArray(r)) roleNames.push(...r);
      else roleNames.push(String(r));
    }
  }
  return roleNames;
}

export function getRoleHierarchy(roleName, rbac) {
  rbac = rbac || getRbacData();
  if (!rbac) return [roleName];
  const roles = rbac.roles.items || [];
  var nameIdx = rbacColIndex(rbac.roles, 'name');
  if (nameIdx < 0) nameIdx = rbacColIndex(rbac.roles, 'role_name');
  var parentIdx = rbacColIndex(rbac.roles, 'parent_role');
  if (parentIdx < 0) parentIdx = rbacColIndex(rbac.roles, 'parent');
  const hierarchy = [roleName];
  let current = roleName;
  const visited = new Set();
  while (current && !visited.has(current)) {
    visited.add(current);
    const row = roles.find(r => {
      const n = r[nameIdx];
      return (typeof n === 'object' ? (n[window.currentLang] || n.en || n.pt) : n) === current;
    });
    if (row && row[parentIdx]) {
      const parent = typeof row[parentIdx] === 'object' ? (row[parentIdx][window.currentLang] || row[parentIdx].en || row[parentIdx].pt) : row[parentIdx];
      if (parent && parent !== current) {
        hierarchy.push(parent);
        current = parent;
      } else break;
    } else break;
  }
  return hierarchy;
}

export function checkPermission(resourceType, resourceId, action, username) {
  const rbac = getRbacData();
  if (!rbac) return true;
  const userRoles = getUserRoles(username);
  if (userRoles.length === 0) return true;
  const allRoles = new Set();
  for (const role of userRoles) {
    getRoleHierarchy(role, rbac).forEach(r => allRoles.add(r));
  }
  const perms = rbac.permissions.items || [];
  const roleColIdx = rbacColIndex(rbac.permissions, 'role');
  const resTypeIdx = rbacColIndex(rbac.permissions, 'resource_type');
  const resIdIdx = rbacColIndex(rbac.permissions, 'resource_id');
  const actionIdx = rbacColIndex(rbac.permissions, 'action');
  const effectIdx = rbacColIndex(rbac.permissions, 'effect');
  let allowed = null;
  for (const perm of perms) {
    const permRole = typeof perm[roleColIdx] === 'object' ? (perm[roleColIdx][window.currentLang] || perm[roleColIdx].en || '') : String(perm[roleColIdx] || '');
    if (!allRoles.has(permRole)) continue;
    const permResType = String(perm[resTypeIdx] || '');
    const permResId = String(perm[resIdIdx] || '');
    const permAction = String(perm[actionIdx] || '');
    const permEffect = String(perm[effectIdx] || '').toLowerCase();
    const matchesType = permResType === '*' || permResType === resourceType;
    const matchesId = permResId === '*' || permResId === resourceId;
    const matchesAction = permAction === '*' || permAction === action;
    if (matchesType && matchesId && matchesAction) {
      if (permEffect === 'deny') return false;
      if (permEffect === 'allow') allowed = true;
    }
  }
  return allowed !== null ? allowed : true;
}

export function getEffectivePermissions(username) {
  const rbac = getRbacData();
  if (!rbac) return { all: 'allow' };
  const userRoles = getUserRoles(username);
  const allRoles = new Set();
  for (const role of userRoles) {
    getRoleHierarchy(role, rbac).forEach(r => allRoles.add(r));
  }
  const perms = rbac.permissions.items || [];
  const roleColIdx = rbacColIndex(rbac.permissions, 'role');
  const resTypeIdx = rbacColIndex(rbac.permissions, 'resource_type');
  const resIdIdx = rbacColIndex(rbac.permissions, 'resource_id');
  const actionIdx = rbacColIndex(rbac.permissions, 'action');
  const effectIdx = rbacColIndex(rbac.permissions, 'effect');
  const effective = {};
  for (const perm of perms) {
    const permRole = typeof perm[roleColIdx] === 'object' ? (perm[roleColIdx][window.currentLang] || perm[roleColIdx].en || '') : String(perm[roleColIdx] || '');
    if (!allRoles.has(permRole)) continue;
    const key = String(perm[resTypeIdx] || '') + '::' + String(perm[resIdIdx] || '') + '::' + String(perm[actionIdx] || '');
    const effect = String(perm[effectIdx] || '').toLowerCase();
    if (effect === 'deny') effective[key] = 'deny';
    else if (!effective[key]) effective[key] = 'allow';
  }
  return effective;
}

export function checkSoDConflicts(username) {
  const rbac = getRbacData();
  if (!rbac) return [];
  const userRoles = getUserRoles(username);
  const roles = rbac.roles.items || [];
  const nameIdx = rbacColIndex(rbac.roles, 'name');
  const mexIdx = rbacColIndex(rbac.roles, 'mutually_exclusive_with');
  const conflicts = [];
  for (let i = 0; i < userRoles.length; i++) {
    const roleRow = roles.find(r => {
      const n = r[nameIdx];
      return (typeof n === 'object' ? (n[window.currentLang] || n.en || n.pt) : n) === userRoles[i];
    });
    if (!roleRow || !roleRow[mexIdx]) continue;
    const exclusive = Array.isArray(roleRow[mexIdx]) ? roleRow[mexIdx] : [roleRow[mexIdx]];
    for (let j = i + 1; j < userRoles.length; j++) {
      if (exclusive.includes(userRoles[j])) {
        conflicts.push({ role1: userRoles[i], role2: userRoles[j] });
      }
    }
  }
  return conflicts;
}
