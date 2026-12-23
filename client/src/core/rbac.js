/**
 * @module core/rbac
 * @description Role-Based Access Control (RBAC) module providing:
 * - Admin UI dialogs (permission matrix, effective permissions, role hierarchy, SoD panels)
 * - Permission resolution with role inheritance (deny-takes-precedence model)
 * - Enforcement functions that hide/disable UI elements based on permissions
 * - Separation of Duty (SoD) conflict detection
 *
 * Architecture: RBAC data is stored as three relation entities (roles, actors, permissions)
 * discovered by convention name. Column indices are resolved dynamically via Object.keys.
 * Permission checks traverse role hierarchy (child→parent) and apply deny-overrides logic.
 *
 * Security concerns:
 * - Client-side only enforcement — UI hiding is not a security boundary; server-side checks required
 * - `checkPermission` returns `true` when no RBAC data configured or user has no roles — open by default
 * - `getUserRoles` falls back to hardcoded 'DuarteGouveia' if no currentUser — test artifact, should be removed
 * - Role hierarchy traversal uses visited set for cycle protection but no depth limit
 * - Permission cache (`window._rbacCache`) is never auto-invalidated on data changes
 * - Column index resolution via `Object.keys` depends on insertion order stability
 * - `innerHTML` used in panel rendering — XSS risk if role/permission data contains HTML
 * - SoD check is one-directional: only checks `mutually_exclusive_with` from role A→B, not B→A
 * - `rbacEnforceColumnVisibility` sets `_rbac_hidden` flag but doesn't verify it's respected downstream
 */

let _allEntities = null;
let _getAttFn = null;

/**
 * @function _setRbacDeps
 * @description Injects external dependencies into the RBAC module using the dependency injection pattern.
 * Called once during initialization to provide access to allEntities (for RBAC data discovery)
 * and getAttFn (for column attribute access during enforcement).
 * @param {Object} deps - Dependencies object
 * @param {Object} [deps.allEntities] - Map of all loaded entity relations (used by getRbacData)
 * @param {Function} [deps.getAttFn] - Function to get attribute config by (state, colIdx)
 */
export function _setRbacDeps(deps) {
  if (deps.allEntities) _allEntities = deps.allEntities;
  if (deps.getAttFn) _getAttFn = deps.getAttFn;
}

/**
 * @function t
 * @description Local translation helper. Delegates to window.t if available, otherwise returns the key as-is.
 * @param {string} key - Translation key
 * @returns {string} Translated string or the key itself
 */
function t(key) { return window.t ? window.t(key) : key; }

/**
 * @function tf
 * @description Local formatted translation helper. Delegates to window.tf if available, otherwise returns the key.
 * Used for translations with variable interpolation (e.g., SoD violation messages).
 * @param {string} key - Translation key
 * @param {Object} vars - Variables to interpolate into the translation
 * @returns {string} Translated and formatted string or the key itself
 */
function tf(key, vars) { return window.tf ? window.tf(key, vars) : key; }

/**
 * @function escapeHtml
 * @description Escapes HTML special characters to prevent XSS when interpolating
 * user-controlled strings (role names, resource ids, usernames, actor names) into
 * `innerHTML` strings. Returns an empty string for null/undefined.
 * @param {*} value - Value to escape (coerced to string)
 * @returns {string} HTML-escaped string safe for innerHTML interpolation
 */
function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * @function showRbacAdminDialog
 * @description Opens a modal dialog with four tabbed panels for RBAC administration:
 * Permission Matrix, Effective Permissions, Role Hierarchy, and Separation of Duty.
 * Creates a full-screen overlay with a dialog container, tab bar, and panel content.
 * Pattern: imperative DOM construction with inline styles for overlay/dialog positioning.
 * Note: Overlay click-to-close is registered twice (lines 29 and 76) — harmless but redundant.
 * Security: innerHTML not used for user data in this function, but delegated panels do use it.
 */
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

/**
 * @function buildPermissionMatrixPanel
 * @description Builds the Permission Matrix panel showing a cross-tab table of roles × (resource:action).
 * For each cell, calls `checkPermissionForRole` which resolves permissions through the role hierarchy.
 * Uses deny-takes-precedence logic: if any matching rule is 'deny', result is false immediately;
 * if any is 'allow', result is true; otherwise defaults to false (closed by default in this panel,
 * unlike `checkPermission` which defaults to open).
 *
 * Pattern: Builds HTML table with innerHTML for headers, DOM elements for body cells.
 * Security concern: Role names and resource identifiers are injected via innerHTML without escaping — XSS risk.
 * Bug: The inner `checkPermissionForRole` function defaults to `false` when no matching permission found,
 * but the exported `checkPermission` defaults to `true` — inconsistent default behavior.
 *
 * @param {Object|null} rbac - RBAC data object with roles, actors, permissions relations
 * @returns {HTMLDivElement} Panel element containing the permission matrix table
 */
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
      thead += '<th class="rbac-matrix-header"><span class="rbac-res">' + escapeHtml(r) + '</span><br><span class="rbac-act">' + escapeHtml(a) + '</span></th>';
    });
  });
  thead += '</tr>';
  table.innerHTML = thead;

  /**
   * @function checkPermissionForRole
   * @description Checks if a specific role (including inherited roles) has permission for a resource+action.
   * Uses deny-overrides: any deny → false, any allow → true, no match → false.
   * Note: This differs from the exported `checkPermission` which defaults to `true` on no match.
   * @param {string} roleName - Role name to check
   * @param {string} resType - Resource type
   * @param {string} resId - Resource identifier
   * @param {string} action - Action to check
   * @returns {boolean} Whether the role is allowed the action
   */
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
    tr.innerHTML = '<td class="rbac-role-cell">' + escapeHtml(roleName) + '</td>';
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

/**
 * @function buildEffectivePermissionsPanel
 * @description Builds the Effective Permissions panel showing resolved permissions for a specific user.
 * Provides a username input field and a check button that triggers `renderEffective()`.
 * Resolves all roles (including inherited) and aggregates permissions with deny-overrides.
 *
 * Pattern: Interactive panel with event-driven re-rendering on button click.
 * Bug: Default username fallback is hardcoded to 'DuarteGouveia' — should use empty string or prompt.
 * Security concern: Username input is not sanitized before display, though textContent is used safely here.
 * The result table uses innerHTML — role/resource names could contain HTML if data is malicious.
 *
 * @param {Object|null} rbac - RBAC data object
 * @returns {HTMLDivElement} Panel element with username input and permissions table
 */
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

  /**
   * @function renderEffective
   * @description Renders the effective permissions table for the currently entered username.
   * Resolves user roles, expands hierarchy, and aggregates all matching permissions.
   * Uses innerHTML to build the result table — XSS risk with unsanitized role/resource data.
   */
  function renderEffective() {
    var username = input.value.trim();
    var roles = getUserRoles(username);
    var effective = getEffectivePermissions(username);
    var html = '<h4>' + escapeHtml(username) + '</h4>';
    html += '<p><strong>' + (t('relation.rbac.actor_role') || 'Roles') + ':</strong> ' + (roles.length > 0 ? roles.map(escapeHtml).join(', ') : '<em>none</em>') + '</p>';
    var keys = Object.keys(effective);
    if (keys.length === 1 && keys[0] === 'all') {
      html += '<p>' + (t('relation.rbac.not_configured') || 'All actions allowed') + '</p>';
    } else {
      html += '<table class="rbac-effective-table"><tr><th>Resource</th><th>Action</th><th>Effect</th></tr>';
      keys.forEach(function(k) {
        var parts = k.split('::');
        var cls = effective[k] === 'deny' ? 'deny' : 'allow';
        html += '<tr class="' + cls + '"><td>' + escapeHtml(parts[0]) + ':' + escapeHtml(parts[1]) + '</td><td>' + escapeHtml(parts[2]) + '</td><td>' + escapeHtml(effective[k]) + '</td></tr>';
      });
      html += '</table>';
    }
    resultDiv.innerHTML = html;
  }
  checkBtn.addEventListener('click', renderEffective);
  renderEffective();
  return panel;
}

/**
 * @function buildRoleHierarchyPanel
 * @description Builds the Role Hierarchy panel showing a tree visualization of role inheritance.
 * Roles with no parent are rendered as root nodes; children are nested recursively.
 * Roles are sorted by priority (descending) at each level.
 *
 * Pattern: Recursive tree builder using HTML string concatenation.
 * Security concern: Role names injected via innerHTML without escaping — XSS risk.
 * Possible bug: `buildTreeHtml` uses `depth` for margin-left indentation but also nests <ul> elements,
 * resulting in double indentation (CSS list indent + explicit margin).
 *
 * @param {Object|null} rbac - RBAC data object
 * @returns {HTMLDivElement} Panel element with role hierarchy tree
 */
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

  /**
   * @function buildTreeHtml
   * @description Recursively builds nested HTML list for role hierarchy tree.
   * @param {string} parentId - Parent role name to find children for
   * @param {number} depth - Current nesting depth (used for margin indentation)
   * @returns {string} HTML string with nested <ul>/<li> elements
   */
  function buildTreeHtml(parentId, depth) {
    var children = roles.filter(function(r) { return r.parent === parentId; });
    if (children.length === 0) return '';
    var html = '<ul class="rbac-tree-level">';
    children.sort(function(a, b) { return b.priority - a.priority; });
    children.forEach(function(child) {
      html += '<li class="rbac-tree-node">';
      html += '<span class="rbac-tree-role" style="margin-left:' + (depth * 16) + 'px">';
      html += '📋 <strong>' + escapeHtml(child.name) + '</strong>';
      html += ' <small>(P:' + escapeHtml(child.priority) + ')</small>';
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
    html += '<span class="rbac-tree-role">🏛️ <strong>' + escapeHtml(root.name) + '</strong>';
    html += ' <small>(P:' + escapeHtml(root.priority) + ')</small></span>';
    html += buildTreeHtml(root.name, 1);
    html += '</li>';
  });
  html += '</ul>';
  panel.innerHTML = html;
  return panel;
}

/**
 * @function buildSoDPanel
 * @description Builds the Separation of Duty panel showing SoD constraints and active violations.
 * Displays a table of mutually exclusive roles and max member limits, then checks all actors
 * for SoD violations using `checkSoDConflicts`.
 *
 * Pattern: HTML string concatenation for table rendering, then innerHTML assignment.
 * Security concern: Actor names, usernames, and role names injected via innerHTML — XSS risk.
 * Bug: SoD check is one-directional — only checks `mutually_exclusive_with` from the row's role,
 * not the reverse direction. If Role A excludes Role B but Role B doesn't exclude Role A,
 * the conflict may only be detected when checking users with Role A first in their role list.
 *
 * @param {Object|null} rbac - RBAC data object
 * @returns {HTMLDivElement} Panel element with SoD constraints and violations
 */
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
        html += '<tr><td>' + escapeHtml(s.role) + '</td><td>Mutually exclusive with: <strong>' + escapeHtml(s.exclusive) + '</strong></td></tr>';
      }
      if (s.maxMembers) {
        html += '<tr><td>' + escapeHtml(s.role) + '</td><td>Max members: <strong>' + escapeHtml(s.maxMembers) + '</strong></td></tr>';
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
      html += '<strong>' + escapeHtml(v.actor) + '</strong> (' + escapeHtml(v.username) + '): ';
      html += escapeHtml(tf('relation.rbac.sod_violation', { roleA: v.role1, roleB: v.role2 }));
      html += '</div>';
    });
    html += '</div>';
  } else {
    html += '<p style="color: var(--success, #40a02b);">✓ No active SoD violations found.</p>';
  }

  panel.innerHTML = html;
  return panel;
}

/**
 * @function rbacEnforceMenuVisibility
 * @description Hides menu items that require roles the current user does not have.
 * Scans for elements with `data-required-roles` attribute (comma-separated role names)
 * and hides those where the user has none of the required roles.
 *
 * Pattern: DOM query + attribute-driven visibility enforcement.
 * Security: Client-side only — hidden elements can be revealed via DevTools.
 * Note: Returns silently if no container, no RBAC data, or no current user.
 *
 * @param {HTMLElement|null} menuContainer - Container element to scan for role-restricted items
 */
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

/**
 * @function canCreateInRelation
 * @description Checks whether the current user is permitted to create records in the given relation
 * according to RBAC permissions. Returns true when no current user is set, no entity name is
 * available, or no RBAC deny rule matches.
 * @param {Object|null|undefined} stateOrRelation - Relation state (`st`) or relation definition (`{ name }`)
 * @returns {boolean} True when record creation is allowed
 */
export function canCreateInRelation(stateOrRelation) {
  if (!stateOrRelation || typeof stateOrRelation !== 'object') return true;
  const username = (typeof window !== 'undefined' && window.currentUser) ? window.currentUser : '';
  if (!username) return true;
  const entityName = (stateOrRelation.relation && stateOrRelation.relation.name) || stateOrRelation.name || '';
  if (!entityName) return true;
  return checkPermission('relation', entityName, 'create', username);
}

/**
 * @function rbacEnforceRelationActions
 * @description Hides/disables create, update, and delete action buttons based on RBAC permissions.
 * Checks permissions for the current user against the relation's entity name.
 *
 * Pattern: Selector-based DOM enforcement with `checkPermission` calls.
 * Security: Client-side only — buttons are hidden but not removed. Server must enforce independently.
 * Note: Only checks 'create', 'update', 'delete' — does not check 'read', 'execute', or 'admin'.
 * Bug: Uses CSS selectors that may not match all action buttons if custom button classes are used.
 *
 * @param {Object} st - Relation state object with container and relation.name
 */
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
      create: '.btn-new-record, .btn-new-quick, .btn-new-fast-quick, [data-testid="button-new"], [data-testid="button-new-fast-quick"], [data-empty-action="new-row"], [data-empty-action="new-fast-row"], [data-action="new-fast-row"]',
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

/**
 * @function rbacEnforceColumnVisibility
 * @description Marks columns as RBAC-hidden by setting `_rbac_hidden = true` on their attribute config.
 * Iterates all columns and checks read permission for each column scoped to the entity.
 *
 * Pattern: Flag-based enforcement — sets a flag that downstream renderers should check.
 * Security: Only sets a flag; relies on renderers to respect `_rbac_hidden`. If renderers don't check
 * this flag, columns will still be visible.
 * Note: Does not clear previously set `_rbac_hidden` flags — could leave stale hidden flags after
 * permission changes.
 *
 * @param {Object} st - Relation state object with columnNames and relation.name
 * @param {Function} [getAttFn] - Optional function to get attribute config, falls back to injected _getAttFn
 */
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

/**
 * @function rbacEnforceViewTabs
 * @description Hides view tabs that the current user doesn't have read permission for.
 * Queries `.view-tab` elements within the state's container and checks view-level permissions.
 *
 * Pattern: DOM query + permission-based visibility.
 * Note: Uses `tab.dataset.view` to identify the view name. If the attribute is missing, the tab is skipped.
 *
 * @param {Object} st - Relation state object with container and relation.name
 */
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

/**
 * @function applyRbacEnforcement
 * @description Orchestrates all RBAC enforcement: relation actions, column visibility, and view tabs.
 * Silently returns if no RBAC data is configured (no roles/actors/permissions entities found).
 * Wraps all enforcement in try-catch with silent error swallowing.
 *
 * Pattern: Facade function aggregating multiple enforcement checks.
 * Issue: Empty catch block silently swallows errors — makes debugging RBAC issues difficult.
 * Consider logging errors or at least logging to console in development mode.
 *
 * @param {Object} st - Relation state object
 * @param {Function} [getAttFn] - Optional attribute getter function
 */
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

/**
 * @function getRbacData
 * @description Discovers and returns RBAC data by scanning all loaded entities for relations
 * named 'roles'/'role', 'actors'/'actor', 'permissions'/'permission' (case-insensitive).
 * Caches the result in `window._rbacCache` for subsequent calls.
 *
 * Pattern: Convention-over-configuration discovery with global caching.
 * Issue: Cache is never auto-invalidated when entities are added/removed/renamed.
 * Must call `invalidateRbacCache()` manually after entity changes.
 * Issue: Name matching is loose — 'role' matches both singular and plural conventions,
 * but could false-match entities named 'roleplay' or 'actor_schedule'.
 * Note: Returns null if any of the three required entities is missing.
 *
 * @returns {Object|null} Object with { roles, actors, permissions } relation references, or null
 */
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

/**
 * @function invalidateRbacCache
 * @description Clears the cached RBAC data, forcing re-discovery on next `getRbacData()` call.
 * Should be called after entity data changes that affect roles, actors, or permissions.
 */
export function invalidateRbacCache() {
  window._rbacCache = null;
}

/**
 * @function rbacColIndex
 * @description Finds the column index for a given column name in a relation's columns object.
 * Uses `Object.keys` to get ordered column names and returns the indexOf match.
 *
 * Note: Relies on `Object.keys` insertion order, which is guaranteed in modern JS engines
 * but the relation's columns object must have been constructed with consistent ordering.
 *
 * @param {Object} rel - Relation object with a `.columns` property
 * @param {string} colName - Column name to find
 * @returns {number} Column index (0-based), or -1 if not found
 */
export function rbacColIndex(rel, colName) {
  if (!rel || !rel.columns) return -1;
  var colKeys = Object.keys(rel.columns);
  return colKeys.indexOf(colName);
}

/**
 * @function getUserRoles
 * @description Resolves all roles assigned to a user by scanning the actors relation.
 * Matches actors by username (supports both array and string comparison).
 * Collects roles from matching actor rows (supports both array and single string role values).
 *
 * Bug: Falls back to hardcoded 'DuarteGouveia' when no username provided and no currentUser set.
 * This is likely a development artifact and should be removed or replaced with empty string.
 * Issue: Tries multiple column names for roles ('roles', 'actor_role', 'role') — fragile convention.
 * Note: Does not deduplicate roles if a user appears in multiple actor rows.
 *
 * @param {string} [username] - Username to look up, defaults to window.currentUser or 'DuarteGouveia'
 * @returns {string[]} Array of role names assigned to the user
 */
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

/**
 * @function getRoleHierarchy
 * @description Traverses the role inheritance chain from a given role up to the root.
 * Returns an array starting with the given role and including all ancestor roles.
 * Uses a visited set to prevent infinite loops from circular parent references.
 *
 * Pattern: Iterative parent traversal with cycle detection.
 * Note: Tries column names 'name'/'role_name' and 'parent_role'/'parent' for flexibility.
 * Issue: No depth limit — deeply nested hierarchies could cause performance issues (though
 * cycle detection prevents infinite loops).
 * Issue: i18n-aware name comparison (object values) means the same role could resolve differently
 * depending on `window.currentLang`, potentially causing hierarchy breaks across languages.
 *
 * @param {string} roleName - Starting role name
 * @param {Object} [rbac] - RBAC data object, fetched via getRbacData() if not provided
 * @returns {string[]} Array of role names from the given role up through its ancestors
 */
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

/**
 * @function checkPermission
 * @description Checks whether a user has permission for a specific resource type, resource ID, and action.
 * Resolves all user roles (including inherited), then scans permission rules with deny-overrides logic:
 * - Wildcards ('*') match any resource type, resource ID, or action
 * - Any 'deny' match → immediately returns false
 * - Any 'allow' match → sets allowed flag
 * - No matching rules → returns true (open by default)
 *
 * Security concerns:
 * - Returns `true` when no RBAC data is configured — open by default (fail-open, not fail-closed)
 * - Returns `true` when user has no roles — users without role assignments get full access
 * - Inconsistent with `checkPermissionForRole` in buildPermissionMatrixPanel which defaults to false
 * - Permission order matters for deny detection but permissions are processed sequentially, not priority-sorted
 * - i18n-aware role comparison could cause permission bypass if language settings differ
 *
 * @param {string} resourceType - Type of resource (e.g., 'relation', 'column', 'view')
 * @param {string} resourceId - Resource identifier (e.g., entity name, 'entity.column')
 * @param {string} action - Action to check (e.g., 'create', 'read', 'update', 'delete')
 * @param {string} username - Username to check permissions for
 * @returns {boolean} Whether the action is permitted
 */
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

/**
 * @function getEffectivePermissions
 * @description Computes the complete effective permissions map for a user across all defined permission rules.
 * Returns an object keyed by "resourceType::resourceId::action" with values 'allow' or 'deny'.
 * Uses deny-overrides: once a key is set to 'deny', it cannot be overridden back to 'allow'.
 *
 * Pattern: Aggregation scan with deny-takes-precedence merging.
 * Note: Returns `{ all: 'allow' }` sentinel when no RBAC data — special case callers must handle.
 * Issue: Does not expand wildcards — a permission with resource_type='*' creates a key like '*::entity::read'
 * rather than expanding to all concrete resource types.
 *
 * @param {string} username - Username to compute effective permissions for
 * @returns {Object} Map of "resourceType::resourceId::action" → 'allow'|'deny', or { all: 'allow' }
 */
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

/**
 * @function checkSoDConflicts
 * @description Detects Separation of Duty conflicts for a user by checking if any of their assigned
 * roles are marked as mutually exclusive with each other. Returns pairs of conflicting roles.
 *
 * Pattern: Pairwise comparison of user roles against exclusion constraints.
 * Bug: One-directional check — only looks at `mutually_exclusive_with` from role at index i,
 * checking against roles at indices j > i. If Role B excludes Role A but Role A doesn't exclude
 * Role B, the conflict is only detected if Role B appears first in the userRoles array.
 * Bug: Uses column name 'name' for lookup but roles relation may use 'role_name' — inconsistent
 * with `getRoleHierarchy` which tries both. Could fail to find the role row.
 * Issue: `mutually_exclusive_with` can be array or string, but the `includes` check on the array
 * doesn't handle i18n objects — if the exclusive value is an i18n object, comparison will fail.
 *
 * @param {string} username - Username to check for SoD conflicts
 * @returns {Array<{role1: string, role2: string}>} Array of conflicting role pairs
 */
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
