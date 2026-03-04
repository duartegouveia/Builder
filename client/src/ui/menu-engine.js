/**
 * Closes all open submenus within a given container element.
 * Removes the 'submenu-open' class from every element that has it,
 * effectively collapsing all expanded menu branches.
 *
 * @param {HTMLElement} container - The root menu container element to search within.
 *   If falsy, the function returns immediately (no-op).
 */
export function closeAllRelMenus(container) {
  if (!container) return;
  container.querySelectorAll('.submenu-open').forEach(function(el) {
    el.classList.remove('submenu-open');
  });
}

/**
 * Executes the action associated with a menu item.
 *
 * Resolution order:
 * 1. If a custom `onAction` callback is provided, it is invoked with the menu item and the function returns.
 * 2. If the menu item has a `codeRef` property, the function attempts to resolve it:
 *    a. First, looks up `codeRef` as an entity name in `deps.allEntities`. If found, extracts
 *       the `language` and `body`/`code` columns from the first row. If the language is
 *       JavaScript, evaluates the code body via `new Function` with arguments
 *       (menuItem, state, all_entities, t).
 *    b. If the entity lookup fails or is not JavaScript, falls back to evaluating `codeRef`
 *       itself as inline JavaScript code via `new Function`.
 * 3. If no `codeRef` exists and no `onAction` is provided, shows an info toast.
 *
 * Pattern: Uses `new Function()` for dynamic code execution — intentional for user-defined
 * menu actions, but carries inherent security considerations (code injection).
 *
 * @param {Object} menuItem - The menu item object containing at least `codeRef` (string).
 * @param {Function|null} onAction - Optional callback; if provided, called instead of code execution.
 * @param {Object} deps - Dependencies object with:
 *   @param {Function} [deps.showToast] - Toast notification function (message, level).
 *   @param {Function} [deps.t] - Translation function, falls back to `window.t` or identity.
 *   @param {Object} [deps.allEntities] - Map of all loaded entities keyed by name.
 */
export function executeMenuAction(menuItem, onAction, deps) {
  deps = deps || {};
  var showToast = deps.showToast || function() {};
  var t = deps.t || window.t || function(k) { return k; };
  var allEntities = deps.allEntities || {};

  if (onAction && typeof onAction === 'function') {
    onAction(menuItem);
    return;
  }
  if (!menuItem.codeRef) {
    showToast(t('relation.menu.no_action') || 'No action configured', 'info');
    return;
  }
  try {
    var codeEntity = allEntities[menuItem.codeRef];
    if (codeEntity && codeEntity.items && codeEntity.items.length > 0) {
      var codeColKeys = Object.keys(codeEntity.columns || {});
      var langIdx = codeColKeys.indexOf('language');
      var bodyIdx = codeColKeys.indexOf('body');
      if (bodyIdx < 0) bodyIdx = codeColKeys.indexOf('code');
      var firstRow = codeEntity.items[0];
      var codeLang = langIdx >= 0 ? String(firstRow[langIdx] || 'javascript') : 'javascript';
      var codeBody = bodyIdx >= 0 ? String(firstRow[bodyIdx] || '') : '';
      if (codeLang === 'javascript' && codeBody) {
        var fn = new Function('menuItem', 'state', 'all_entities', 't', codeBody);
        fn(menuItem, window._currentRelationState || null, allEntities, t);
        return;
      } else if (codeLang === 'python') {
        showToast('Python execution not available in browser', 'warning');
        return;
      }
    }
    var fn2 = new Function('menuItem', 'state', 'all_entities', 't', menuItem.codeRef);
    fn2(menuItem, window._currentRelationState || null, allEntities, t);
  } catch (err) {
    console.error('[Menu] Code execution error:', err);
    showToast((t('relation.menu.code_error') || 'Code execution failed') + ': ' + err.message, 'error');
  }
}

/**
 * Renders a complete menu bar (horizontal or vertical) from a relation entity definition.
 *
 * The relation's columns define the menu structure via well-known column names:
 * `ID`, `text`, `parent`, `icon`, `code_ref`, `order`, `visible`, `separator_before`,
 * `shortcut`, `tooltip`, `required_roles`, `css_class`.
 *
 * Processing steps:
 * 1. Maps each relation row to a normalized menu item object, resolving i18n text/tooltip
 *    values based on `window.currentLang`.
 * 2. Filters out invisible items (`visible === false`).
 * 3. Sorts items by `order` (ascending numeric).
 * 4. Builds a parent-child tree using the `parent` column (empty string = top-level).
 * 5. Renders top-level items as `.rel-menu-top-item` divs; children as nested `<ul>/<li>` submenus.
 * 6. Attaches click and keyboard event handlers for full keyboard navigation:
 *    - Enter/Space: activate item or toggle submenu
 *    - Escape: close all submenus
 *    - Arrow keys: navigate between siblings (Up/Down) and across top-level items (Left/Right in horizontal mode)
 *    - ArrowRight on parent: opens submenu and focuses first child
 *    - ArrowLeft in submenu: closes submenu and returns focus to parent
 * 7. Registers a document-level click handler to close submenus when clicking outside,
 *    with automatic cleanup when the container is removed from the DOM.
 * 8. Applies RBAC visibility enforcement via `deps.rbacEnforceMenuVisibility`.
 *
 * The returned container element exposes a `_destroyMenu()` method to manually remove
 * the document click listener for cleanup.
 *
 * @param {Object} menuRel - The relation entity defining the menu structure.
 *   Must have `.items` (array of rows) and `.columns` (object keyed by column name).
 * @param {Object} [options] - Rendering options:
 *   @param {string} [options.mode='horizontal'] - Layout mode: 'horizontal' or 'vertical'.
 *   @param {Function|null} [options.onAction=null] - Custom action handler; if provided,
 *     overrides `codeRef`-based execution for leaf menu items.
 * @param {Object} [deps] - Dependencies:
 *   @param {Function} [deps.rbacEnforceMenuVisibility] - RBAC function to hide/show items
 *     based on `data-required-roles` attributes.
 *   @param {Function} [deps.showToast] - Toast notification function.
 *   @param {Function} [deps.t] - Translation function.
 *   @param {Object} [deps.allEntities] - Map of all entities (for code execution lookups).
 * @returns {HTMLElement|null} The rendered menu bar container element, or null if menuRel
 *   is invalid or has no items.
 */
export function renderMenuFromRelation(menuRel, options, deps) {
  if (!menuRel || !menuRel.items) return null;
  deps = deps || {};
  var rbacEnforceMenuVisibility = deps.rbacEnforceMenuVisibility || function() {};
  var showToast = deps.showToast || function() {};
  var t = deps.t || window.t || function(k) { return k; };
  var allEntities = deps.allEntities || {};
  var actionDeps = { showToast: showToast, t: t, allEntities: allEntities };

  options = options || {};
  var mode = options.mode || 'horizontal';
  var onAction = options.onAction || null;
  var colKeys = Object.keys(menuRel.columns || {});
  var idIdx = colKeys.indexOf('ID');
  var textIdx = colKeys.indexOf('text');
  var parentIdx = colKeys.indexOf('parent');
  var iconIdx = colKeys.indexOf('icon');
  var codeRefIdx = colKeys.indexOf('code_ref');
  var orderIdx = colKeys.indexOf('order');
  var visibleIdx = colKeys.indexOf('visible');
  var sepIdx = colKeys.indexOf('separator_before');
  var shortcutIdx = colKeys.indexOf('shortcut');
  var tooltipIdx = colKeys.indexOf('tooltip');
  var rolesIdx = colKeys.indexOf('required_roles');
  var cssIdx = colKeys.indexOf('css_class');

  var items = menuRel.items.map(function(row) {
    var lang = window.currentLang || 'pt';
    var textVal = textIdx >= 0 ? row[textIdx] : '';
    var label = typeof textVal === 'object' ? (textVal[lang] || textVal.en || textVal.pt || '') : String(textVal || '');
    var tooltipVal = tooltipIdx >= 0 ? row[tooltipIdx] : '';
    var tip = typeof tooltipVal === 'object' ? (tooltipVal[lang] || tooltipVal.en || tooltipVal.pt || '') : String(tooltipVal || '');
    return {
      id: idIdx >= 0 ? String(row[idIdx]) : '',
      label: label,
      parent: parentIdx >= 0 ? String(row[parentIdx] || '') : '',
      icon: iconIdx >= 0 ? String(row[iconIdx] || '') : '',
      codeRef: codeRefIdx >= 0 ? String(row[codeRefIdx] || '') : '',
      order: orderIdx >= 0 ? (parseInt(row[orderIdx]) || 0) : 0,
      visible: visibleIdx >= 0 ? (row[visibleIdx] !== false && row[visibleIdx] !== 'false') : true,
      separatorBefore: sepIdx >= 0 ? (row[sepIdx] === true || row[sepIdx] === 'true') : false,
      shortcut: shortcutIdx >= 0 ? String(row[shortcutIdx] || '') : '',
      tooltip: tip,
      requiredRoles: rolesIdx >= 0 ? String(row[rolesIdx] || '') : '',
      cssClass: cssIdx >= 0 ? String(row[cssIdx] || '') : ''
    };
  }).filter(function(it) { return it.visible; });

  items.sort(function(a, b) { return a.order - b.order; });

  function buildTree(parentId) {
    return items.filter(function(it) { return it.parent === parentId; });
  }

  function buildSubmenu(children) {
    var ul = document.createElement('ul');
    ul.className = 'rel-menu-submenu';
    children.forEach(function(child) {
      if (child.separatorBefore) {
        var sep = document.createElement('li');
        sep.className = 'rel-menu-separator';
        ul.appendChild(sep);
      }
      var li = document.createElement('li');
      li.className = 'rel-menu-item' + (child.cssClass ? ' ' + child.cssClass : '');
      if (child.requiredRoles) li.setAttribute('data-required-roles', child.requiredRoles);
      li.setAttribute('data-menu-id', child.id);
      li.setAttribute('tabindex', '0');
      if (child.tooltip) li.title = child.tooltip;

      var content = document.createElement('span');
      content.className = 'rel-menu-item-content';
      if (child.icon) {
        var iconSpan = document.createElement('span');
        iconSpan.className = 'rel-menu-icon';
        iconSpan.textContent = child.icon;
        content.appendChild(iconSpan);
      }
      var labelSpan = document.createElement('span');
      labelSpan.className = 'rel-menu-label';
      labelSpan.textContent = child.label;
      content.appendChild(labelSpan);
      if (child.shortcut) {
        var sc = document.createElement('span');
        sc.className = 'rel-menu-shortcut';
        sc.textContent = child.shortcut;
        content.appendChild(sc);
      }
      li.appendChild(content);

      var grandchildren = buildTree(child.id);
      if (grandchildren.length > 0) {
        li.classList.add('has-submenu');
        var arrow = document.createElement('span');
        arrow.className = 'rel-menu-arrow';
        arrow.textContent = '▸';
        li.appendChild(arrow);
        li.appendChild(buildSubmenu(grandchildren));
      }

      li.addEventListener('click', function(e) {
        e.stopPropagation();
        if (grandchildren.length > 0) {
          li.classList.toggle('submenu-open');
          return;
        }
        executeMenuAction(child, onAction, actionDeps);
        closeAllRelMenus(container);
      });

      li.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          li.click();
        } else if (e.key === 'Escape') {
          closeAllRelMenus(container);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          var next = li.nextElementSibling;
          while (next && next.classList.contains('rel-menu-separator')) next = next.nextElementSibling;
          if (next) next.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          var prev = li.previousElementSibling;
          while (prev && prev.classList.contains('rel-menu-separator')) prev = prev.previousElementSibling;
          if (prev) prev.focus();
        } else if (e.key === 'ArrowRight' && grandchildren.length > 0) {
          e.preventDefault();
          li.classList.add('submenu-open');
          var firstChild = li.querySelector('.rel-menu-submenu > .rel-menu-item');
          if (firstChild) firstChild.focus();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          var parentLi = li.closest('.rel-menu-submenu')?.closest('.rel-menu-item');
          if (parentLi) {
            li.closest('.rel-menu-submenu')?.closest('.rel-menu-item')?.classList.remove('submenu-open');
            parentLi.focus();
          }
        }
      });

      ul.appendChild(li);
    });
    return ul;
  }

  var container = document.createElement('div');
  container.className = 'rel-menu-bar rel-menu-' + mode;
  container.setAttribute('role', 'menubar');

  var topItems = buildTree('');
  topItems.forEach(function(topItem) {
    if (topItem.separatorBefore && mode === 'vertical') {
      var sep = document.createElement('div');
      sep.className = 'rel-menu-separator';
      container.appendChild(sep);
    }
    var topBtn = document.createElement('div');
    topBtn.className = 'rel-menu-top-item' + (topItem.cssClass ? ' ' + topItem.cssClass : '');
    topBtn.setAttribute('tabindex', '0');
    topBtn.setAttribute('role', 'menuitem');
    topBtn.setAttribute('data-menu-id', topItem.id);
    if (topItem.requiredRoles) topBtn.setAttribute('data-required-roles', topItem.requiredRoles);
    if (topItem.tooltip) topBtn.title = topItem.tooltip;

    if (topItem.icon) {
      var iconSpan = document.createElement('span');
      iconSpan.className = 'rel-menu-icon';
      iconSpan.textContent = topItem.icon;
      topBtn.appendChild(iconSpan);
    }
    var labelSpan = document.createElement('span');
    labelSpan.className = 'rel-menu-label';
    labelSpan.textContent = topItem.label;
    topBtn.appendChild(labelSpan);

    var children = buildTree(topItem.id);
    if (children.length > 0) {
      topBtn.classList.add('has-submenu');
      topBtn.appendChild(buildSubmenu(children));
    }

    topBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      if (children.length > 0) {
        var wasOpen = topBtn.classList.contains('submenu-open');
        closeAllRelMenus(container);
        if (!wasOpen) topBtn.classList.add('submenu-open');
      } else {
        executeMenuAction(topItem, onAction, actionDeps);
        closeAllRelMenus(container);
      }
    });

    topBtn.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        topBtn.click();
      } else if (e.key === 'Escape') {
        closeAllRelMenus(container);
      } else if (mode === 'horizontal' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        var siblings = Array.from(container.querySelectorAll(':scope > .rel-menu-top-item'));
        var idx = siblings.indexOf(topBtn);
        var nextIdx = e.key === 'ArrowRight' ? (idx + 1) % siblings.length : (idx - 1 + siblings.length) % siblings.length;
        siblings[nextIdx].focus();
      } else if (e.key === 'ArrowDown' && children.length > 0) {
        e.preventDefault();
        topBtn.classList.add('submenu-open');
        var first = topBtn.querySelector('.rel-menu-submenu > .rel-menu-item');
        if (first) first.focus();
      }
    });

    container.appendChild(topBtn);
  });

  function _menuDocClickHandler(e) {
    if (!document.body.contains(container)) {
      document.removeEventListener('click', _menuDocClickHandler);
      return;
    }
    if (!container.contains(e.target)) {
      closeAllRelMenus(container);
    }
  }
  document.addEventListener('click', _menuDocClickHandler);

  container._destroyMenu = function() {
    document.removeEventListener('click', _menuDocClickHandler);
  };

  rbacEnforceMenuVisibility(container);
  return container;
}
