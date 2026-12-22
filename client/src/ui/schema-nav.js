/**
 * @file schema-nav.js
 * Schema.org hierarchy navigation menu component.
 *
 * Renders a top-level navigation bar of Schema.org entity categories (Person, Organization, Place, etc.)
 * with expandable dropdown/accordion panels for browsing ~916 entities in the hierarchy.
 *
 * Architecture:
 * - Uses `SCHEMA_HIERARCHY` and `getSchemaEntity` from `schema-registry.js` for entity data
 * - Distinguishes "virtual" entities (no real columns beyond meta keys) from "real" ones (have data columns)
 * - Virtual leaf entities are hidden; virtual non-leaf entities render as folder-style accordion headers
 * - Real entities render as clickable buttons that call `deps.loadRelation(entity)`
 * - Supports nested accordion (levels 0–1) and floating sub-panels (level 2+)
 * - Global click-outside and Escape key handlers close all open panels
 *
 * Patterns:
 * - DOM is built imperatively via `document.createElement` (no framework)
 * - `deps` object provides external dependencies (`loadRelation`, `getLang`)
 * - Module-level variables `_docClickHandler` / `_docKeyHandler` track global listeners for cleanup
 *
 * Potential issues:
 * - No debounce on rapid clicks; toggling dropdowns during animation could cause visual flicker
 * - `getLabel` falls back to entity `name` string if no title found, but `name` is the raw Schema.org
 *   type name (e.g. "LocalBusiness") — acceptable but not localized
 * - `buildAccordionEntries` is recursive with no depth guard — safe in practice because Schema.org
 *   hierarchy is finite (~5 levels deep), but a circular reference in `SCHEMA_HIERARCHY` would
 *   cause infinite recursion
 */

let SCHEMA_HIERARCHY = null;
let getSchemaEntity = null;
let _schemaLoadPromise = null;

async function ensureSchemaLoaded() {
  if (SCHEMA_HIERARCHY) return;
  if (_schemaLoadPromise) return _schemaLoadPromise;
  _schemaLoadPromise = import('../schema/schema-registry.js').then(function(mod) {
    SCHEMA_HIERARCHY = mod.SCHEMA_HIERARCHY;
    getSchemaEntity = mod.getSchemaEntity;
  }).catch(function(err) {
    _schemaLoadPromise = null;
    throw err;
  });
  return _schemaLoadPromise;
}

/** @const {string[]} META_ONLY_KEYS - Column names considered meta/structural, not real data columns */
var META_ONLY_KEYS = ['id', 'is_a', 'can_be'];

/** @const {string[]} LEVEL1_ORDER - Top-level Schema.org categories shown in the navigation bar */
var LEVEL1_ORDER = [
  'Person', 'Organization', 'Place', 'Action', 'Event',
  'Product', 'CreativeWork', 'Intangible', 'MedicalEntity', 'BioChemEntity', 'Taxon'
];

/** @type {Function|null} Module-level reference to the document click handler for cleanup */
var _docClickHandler = null;
/** @type {Function|null} Module-level reference to the document keydown handler for cleanup */
var _docKeyHandler = null;

/**
 * Determines whether a Schema.org entity is "virtual" (has no real data columns).
 * Virtual entities serve only as hierarchy grouping nodes and cannot be loaded as relations.
 *
 * @param {string} name - The Schema.org entity type name (e.g. "Thing", "Person")
 * @returns {boolean} True if the entity has no columns beyond meta keys (id, is_a, can_be),
 *   or if the entity definition is not found
 */
function isVirtualEntity(name) {
  var entity = getSchemaEntity(name);
  if (!entity || !entity.columns) return true;
  var cols = Object.keys(entity.columns);
  var realCols = cols.filter(function(c) { return META_ONLY_KEYS.indexOf(c) < 0; });
  return realCols.length === 0;
}

/**
 * Gets the child entity names for a given parent in the Schema.org hierarchy.
 *
 * @param {string} name - Parent entity type name
 * @returns {string[]} Array of child entity type names, or empty array if none
 */
function getChildren(name) {
  var h = SCHEMA_HIERARCHY[name];
  return h ? h.children : [];
}

/**
 * Checks whether an entity is a leaf node (has no children in the hierarchy).
 *
 * @param {string} name - Entity type name
 * @returns {boolean} True if the entity has no children
 */
function isLeaf(name) {
  return getChildren(name).length === 0;
}

/**
 * Gets the display label for an entity, localized to the current language.
 * Falls back to English title, then to the raw entity name.
 *
 * @param {string} name - Entity type name
 * @param {Object} deps - Dependencies object
 * @param {Function} [deps.getLang] - Returns current language code (e.g. 'pt', 'en')
 * @returns {string} Localized entity label
 */
function getLabel(name, deps) {
  var entity = getSchemaEntity(name);
  if (entity && entity.title) {
    var lang = (deps && deps.getLang) ? deps.getLang() : 'en';
    return entity.title[lang] || entity.title['en'] || name;
  }
  return name;
}

/**
 * Closes all open dropdown panels, sub-panels, and accordion sections within the container.
 * Also removes 'active' class from nav items and 'open' class from accordion bodies/chevrons.
 *
 * @param {HTMLElement} container - The root navigation container element
 */
function closeAllPanels(container) {
  container.querySelectorAll('.schema-nav-dropdown').forEach(function(d) {
    d.style.display = 'none';
  });
  container.querySelectorAll('.schema-nav-sub-panel').forEach(function(d) {
    d.style.display = 'none';
  });
  container.querySelectorAll('.schema-nav-item.active').forEach(function(d) {
    d.classList.remove('active');
  });
  container.querySelectorAll('.schema-nav-accordion-body.open').forEach(function(d) {
    d.classList.remove('open');
  });
  container.querySelectorAll('.schema-nav-chevron.open').forEach(function(d) {
    d.classList.remove('open');
  });
}

/**
 * Loads a Schema.org entity into the relation builder.
 * Closes all open navigation panels before loading.
 *
 * @param {string} name - Entity type name to load
 * @param {Object} deps - Dependencies object with `loadRelation` callback
 * @param {HTMLElement} container - Navigation container (for closing panels)
 */
function loadEntity(name, deps, container) {
  var entity = getSchemaEntity(name);
  if (entity) {
    closeAllPanels(container);
    deps.loadRelation(entity);
  }
}

/**
 * Recursively builds accordion-style navigation entries for a list of child entities.
 *
 * Rendering rules per entity type:
 * - Virtual + leaf: skipped entirely (not visible)
 * - Virtual + has children: renders as a folder row (chevron + label) with expandable accordion body
 * - Real + has children: renders as a clickable entity button + chevron for expanding children;
 *   at levels 0–1 uses inline accordion, at level 2+ uses floating sub-panels
 * - Real + leaf: renders as a simple clickable button
 *
 * @param {string[]} children - Array of child entity type names to render
 * @param {Object} deps - Dependencies object (`loadRelation`, `getLang`)
 * @param {HTMLElement} container - Root navigation container (for `loadEntity` and panel management)
 * @param {number} level - Current nesting depth (0 = top-level dropdown, affects rendering strategy)
 * @returns {DocumentFragment} Fragment containing all rendered entry DOM elements
 */
function buildAccordionEntries(children, deps, container, level) {
  var frag = document.createDocumentFragment();
  children.forEach(function(childName) {
    var virtual = isVirtualEntity(childName);
    var leaf = isLeaf(childName);
    if (virtual && leaf) return;

    var entry = document.createElement('div');
    entry.className = 'schema-nav-entry' + (virtual ? ' is-virtual' : ' is-real');
    entry.setAttribute('data-entity', childName);

    var hasKids = !leaf;
    var visibleChildren = hasKids ? getChildren(childName).filter(function(gc) {
      return !(isVirtualEntity(gc) && isLeaf(gc));
    }) : [];
    hasKids = visibleChildren.length > 0;

    if (virtual && hasKids) {
      var folderRow = document.createElement('div');
      folderRow.className = 'schema-nav-folder-row';
      var chevron = document.createElement('span');
      chevron.className = 'schema-nav-chevron';
      chevron.textContent = '▸';
      var label = document.createElement('span');
      label.className = 'schema-nav-folder-label';
      label.textContent = getLabel(childName, deps);
      folderRow.appendChild(label);
      folderRow.appendChild(chevron);
      entry.appendChild(folderRow);

      var body = document.createElement('div');
      body.className = 'schema-nav-accordion-body';
      body.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
      entry.appendChild(body);

      folderRow.addEventListener('click', function(e) {
        e.stopPropagation();
        body.classList.toggle('open');
        chevron.classList.toggle('open');
      });
    } else if (!virtual && hasKids) {
      var row = document.createElement('div');
      row.className = 'schema-nav-real-row';
      var nameBtn = document.createElement('button');
      nameBtn.className = 'schema-nav-entity-btn';
      nameBtn.textContent = getLabel(childName, deps);
      nameBtn.title = childName;
      nameBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(childName, deps, container);
      });
      var chevron2 = document.createElement('span');
      chevron2.className = 'schema-nav-chevron';
      chevron2.textContent = '▸';
      row.appendChild(nameBtn);
      row.appendChild(chevron2);
      entry.appendChild(row);

      if (level < 2) {
        var body2 = document.createElement('div');
        body2.className = 'schema-nav-accordion-body';
        body2.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
        entry.appendChild(body2);

        chevron2.addEventListener('click', function(e) {
          e.stopPropagation();
          body2.classList.toggle('open');
          chevron2.classList.toggle('open');
        });
      } else {
        var subPanel = document.createElement('div');
        subPanel.className = 'schema-nav-sub-panel';
        subPanel.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
        entry.appendChild(subPanel);

        chevron2.addEventListener('click', function(e) {
          e.stopPropagation();
          var showing = subPanel.style.display === 'block';
          var parentPanel = entry.closest('.schema-nav-dropdown, .schema-nav-sub-panel');
          if (parentPanel) {
            parentPanel.querySelectorAll('.schema-nav-sub-panel').forEach(function(sp) {
              sp.style.display = 'none';
            });
          }
          if (!showing) {
            subPanel.style.display = 'block';
          }
        });
      }
    } else if (!virtual && leaf) {
      var leafBtn = document.createElement('button');
      leafBtn.className = 'schema-nav-leaf-btn';
      leafBtn.textContent = getLabel(childName, deps);
      leafBtn.title = childName;
      leafBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(childName, deps, container);
      });
      entry.appendChild(leafBtn);
    }

    frag.appendChild(entry);
  });
  return frag;
}

/**
 * Renders the Schema.org navigation bar into the given container element.
 *
 * Creates a horizontal bar of top-level categories (Person, Organization, Place, etc.)
 * each with expandable dropdown menus for browsing the full hierarchy. Sets up global
 * event listeners for closing panels on outside click or Escape key.
 *
 * Cleans up any previously registered global event listeners before re-rendering,
 * preventing listener accumulation on repeated calls.
 *
 * @param {HTMLElement} container - The DOM element to render the navigation into (will be cleared)
 * @param {Object} deps - Dependencies object
 * @param {Function} deps.loadRelation - Callback to load a selected entity as a relation
 * @param {Function} [deps.getLang] - Returns current language code for label localization
 */
export function destroySchemaNav() {
  if (_docClickHandler) {
    document.removeEventListener('click', _docClickHandler);
    _docClickHandler = null;
  }
  if (_docKeyHandler) {
    document.removeEventListener('keydown', _docKeyHandler);
    _docKeyHandler = null;
  }
}

export async function renderSchemaNav(container, deps) {
  if (!container) return;
  await ensureSchemaLoaded();

  if (_docClickHandler) {
    document.removeEventListener('click', _docClickHandler);
    _docClickHandler = null;
  }
  if (_docKeyHandler) {
    document.removeEventListener('keydown', _docKeyHandler);
    _docKeyHandler = null;
  }

  container.innerHTML = '';

  var barLabel = document.createElement('span');
  barLabel.className = 'nav-bar-label';
  barLabel.setAttribute('data-i18n', 'relation.nav.label_schema');
  barLabel.textContent = (typeof window !== 'undefined' && typeof window.t === 'function')
    ? window.t('relation.nav.label_schema')
    : 'Schema';
  container.appendChild(barLabel);

  var itemsWrap = document.createElement('div');
  itemsWrap.className = 'nav-bar-items';
  container.appendChild(itemsWrap);

  LEVEL1_ORDER.forEach(function(name) {
    var item = document.createElement('div');
    item.className = 'schema-nav-item';
    item.setAttribute('data-testid', 'schema-nav-' + name.toLowerCase());

    var virtual = isVirtualEntity(name);
    var leaf = isLeaf(name);
    var hasKids = !leaf;

    var btn = document.createElement('button');
    btn.className = 'schema-nav-btn';

    if (virtual && leaf) {
      btn.textContent = getLabel(name, deps);
      btn.disabled = true;
      item.appendChild(btn);
    } else if (virtual && hasKids) {
      btn.textContent = getLabel(name, deps);
      var arrow = document.createElement('span');
      arrow.className = 'schema-nav-arrow';
      btn.appendChild(arrow);
      item.appendChild(btn);

      var dropdown = buildDropdown(name, deps, container);
      item.appendChild(dropdown);

      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleDropdown(item, dropdown, container);
      });
    } else if (!virtual && hasKids) {
      var labelSpan = document.createElement('span');
      labelSpan.className = 'schema-nav-btn-label';
      labelSpan.textContent = getLabel(name, deps);
      labelSpan.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(name, deps, container);
      });
      btn.appendChild(labelSpan);

      var dropdown2 = buildDropdown(name, deps, container);

      var arrow2 = document.createElement('span');
      arrow2.className = 'schema-nav-arrow';
      arrow2.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleDropdown(item, dropdown2, container);
      });
      btn.appendChild(arrow2);
      item.appendChild(btn);
      item.appendChild(dropdown2);
    } else if (!virtual && leaf) {
      btn.textContent = getLabel(name, deps);
      item.appendChild(btn);
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(name, deps, container);
      });
    }

    itemsWrap.appendChild(item);
  });

  _docClickHandler = function(e) {
    if (!container.contains(e.target)) {
      closeAllPanels(container);
    }
  };
  _docKeyHandler = function(e) {
    if (e.key === 'Escape') {
      closeAllPanels(container);
    }
  };

  document.addEventListener('click', _docClickHandler);
  document.addEventListener('keydown', _docKeyHandler);
}

/**
 * Builds a dropdown panel for a top-level entity, containing accordion entries
 * for all its visible children (excluding virtual leaves).
 *
 * @param {string} parentName - The parent entity type name
 * @param {Object} deps - Dependencies object
 * @param {HTMLElement} rootContainer - Root navigation container (passed through to accordion entries)
 * @returns {HTMLElement} A hidden div.schema-nav-dropdown element containing the child entries
 */
function buildDropdown(parentName, deps, rootContainer) {
  var dropdown = document.createElement('div');
  dropdown.className = 'schema-nav-dropdown';
  dropdown.style.display = 'none';

  var children = getChildren(parentName);
  var visibleChildren = children.filter(function(c) {
    return !(isVirtualEntity(c) && isLeaf(c));
  });

  dropdown.appendChild(buildAccordionEntries(visibleChildren, deps, rootContainer, 0));
  return dropdown;
}

/**
 * Toggles a dropdown panel's visibility. Closes all other panels first,
 * then opens the target dropdown if it was previously closed.
 *
 * @param {HTMLElement} item - The `.schema-nav-item` element that owns the dropdown
 * @param {HTMLElement} dropdown - The `.schema-nav-dropdown` element to toggle
 * @param {HTMLElement} container - Root navigation container (for closing all panels)
 */
function toggleDropdown(item, dropdown, container) {
  var isOpen = dropdown.style.display === 'block';
  closeAllPanels(container);
  if (!isOpen) {
    dropdown.style.display = 'block';
    item.classList.add('active');
  }
}
