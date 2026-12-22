import { isTemplateMode } from '../core/templates.js';
import { CALENDAR_DEFINITIONS, gregorianToJDN, jdnToGregorian, weekdayFromJDN, calendarToJDN, jdnToCalendar, getCalendarUnitRange } from '../calendar-engine.js';
import { isAssociationAtt, getAssociationConfig, createEmptyAssociationRelation, getNextAssociationId, getAssociationForeignKey, getAssociationEntity } from '../core/associations.js';
import { getPointerConfig } from '../core/pointers.js';
import { relationInstances, unregisterRelation, getSelectedRows } from '../core/state.js';
import { escapeHtml } from '../core/utils.js';

let _deps = {};

/**
 * @description Injects external dependencies into this module via a dependency map.
 * Uses the service-locator / dependency-injection pattern to decouple this module
 * from relation-builder.js and other orchestrators. All delegated helper functions
 * (getAtt, showToast, renderTable, etc.) are resolved through this map.
 * @param {Object} deps - Map of dependency name → function/value.
 */
export function setCellRendererDeps(deps) {
  _deps = deps;
}

/**
 * @description Translates a key using the global `window.t` function, falling back to identity.
 * @param {string} k - Translation key.
 * @returns {string} Translated string or the key itself.
 */
function t(k) { return (window.t || function(x) { return x; })(k); }

/**
 * @description Translates a key with interpolation parameters using `window.tf`, falling back to identity.
 * @param {string} k - Translation key.
 * @param {Object} p - Interpolation parameters (e.g. {name, count}).
 * @returns {string} Translated and interpolated string.
 */
function tf(k, p) { return (window.tf || function(x) { return x; })(k, p); }

/**
 * @description Retrieves the attribute (column definition) object for a given column index.
 * Delegates to `_deps.getAtt`.
 * @param {Object} st - Relation instance state.
 * @param {number} colIdx - Column index.
 * @returns {Object|null} Attribute definition object, or null if unavailable.
 */
function getAtt(st, colIdx) {
  return _deps.getAtt ? _deps.getAtt(st, colIdx) : null;
}

/**
 * @description Displays a toast notification. Delegates to `_deps.showToast`.
 * @param {string} msg - Message to display.
 * @param {string} type - Toast type ('success', 'error', 'warning', 'info').
 */
function showToast(msg, type) {
  if (_deps.showToast) _deps.showToast(msg, type);
}

/**
 * @description Logs an audit operation. Delegates to `_deps.logOperation`.
 * @param {Object} st - Relation instance state.
 * @param {Object} data - Operation data (op, id, column, etc.).
 */
function logOperation(st, data) {
  if (_deps.logOperation) _deps.logOperation(st, data);
}

/**
 * @description Triggers a full table re-render. Delegates to `_deps.renderTable`.
 * @param {Object} st - Relation instance state.
 */
function renderTable(st) {
  if (_deps.renderTable) _deps.renderTable(st);
}

/**
 * @description Updates the JSON output panel after data changes. Delegates to `_deps.updateJsonOutput`.
 * @param {Object} st - Relation instance state.
 */
function updateJsonOutput(st) {
  if (_deps.updateJsonOutput) _deps.updateJsonOutput(st);
}

/**
 * @description Opens a select-one dialog for choosing a single record from a relation.
 * Delegates to `_deps.openSelectOneDialog`.
 * @param {Object} st - Relation instance state.
 * @param {Object} opts - Dialog options (relationData, title, onSelect callback, filters, allow_new, etc.).
 */
function openSelectOneDialog(st, opts) {
  if (_deps.openSelectOneDialog) _deps.openSelectOneDialog(st, opts);
}

/**
 * @description Checks whether setting `candidateParentValue` as the parent of the row
 * identified by `itemId` would create a hierarchy cycle (self or descendant). Delegates
 * to `_deps.wouldCreateHierarchyCycle`. Returns false when the helper is unavailable.
 * @param {Object} st - Relation instance state.
 * @param {*} itemId - The ID of the row whose parent is being set.
 * @param {*} candidateParentValue - The candidate parent ID.
 * @returns {boolean} True if the choice would create a cycle.
 */
function wouldCreateHierarchyCycle(st, itemId, candidateParentValue) {
  return _deps.wouldCreateHierarchyCycle
    ? _deps.wouldCreateHierarchyCycle(st, itemId, candidateParentValue)
    : false;
}

/**
 * @description Checks whether making `childName` inherit from `parentName` would close
 * an is_a (inheritance) cycle. Delegates to `_deps.wouldCreateIsACycle`. Returns false
 * when the helper is unavailable.
 * @param {string} childName - The entity that would gain `parentName` as an is_a parent.
 * @param {string} parentName - The proposed parent entity.
 * @returns {boolean} True if the choice would create an inheritance cycle.
 */
function wouldCreateIsACycle(childName, parentName) {
  return _deps.wouldCreateIsACycle
    ? _deps.wouldCreateIsACycle(childName, parentName)
    : false;
}

/**
 * @description Thin wrapper that delegates to the injected `getAllDescendantValues`.
 * Returns an empty Set when the helper is unavailable.
 * @param {Object} st - Relation instance state.
 * @param {*} parentValue - The root id whose descendants (inclusive) are wanted.
 * @returns {Set<string>} Set of descendant ids (including the root id).
 */
function getAllDescendantValues(st, parentValue) {
  return _deps.getAllDescendantValues
    ? _deps.getAllDescendantValues(st, parentValue)
    : new Set();
}

/**
 * @description Computes the set of record ids that must NOT be offered as a hierarchy
 * parent for the given row, namely the row itself and all of its descendants (choosing
 * any of them would create a circular reference). Returns null when the target column is
 * not the configured hierarchy column, so callers can skip filtering entirely.
 * @param {Object} st - Relation instance state.
 * @param {number} colIdx - Column index of the association attribute being set.
 * @param {Array} row - The row data array whose parent is being set.
 * @returns {Set<string>|null} Ids to exclude from the picker, or null if not applicable.
 */
export function getHierarchyParentExcludeIds(st, colIdx, row) {
  const hierarchyColumn = st && st.rel_options && st.rel_options.hierarchy_column;
  if (!hierarchyColumn) return null;
  if (!st.columnNames || st.columnNames[colIdx] !== hierarchyColumn) return null;
  if (!row) return null;
  const selfId = row[0] === null || row[0] === undefined ? '' : String(row[0]);
  if (selfId === '') return null;
  return getAllDescendantValues(st, selfId);
}

/**
 * @description Guards an association-based parent selection against creating a hierarchy
 * cycle. Only applies when the target column is the configured hierarchy column. When the
 * candidate parent is the row itself or one of its descendants, shows the standard cycle
 * error toast and returns false (rejecting the selection).
 * @param {Object} st - Relation instance state.
 * @param {number} colIdx - Column index of the association attribute being set.
 * @param {Array} row - The row data array whose parent is being set.
 * @param {*} candidateParentValue - The candidate parent ID selected in the picker.
 * @returns {boolean} True if the selection is allowed; false if it would create a cycle.
 */
export function guardAssocHierarchyCycle(st, colIdx, row, candidateParentValue) {
  const hierarchyColumn = st && st.rel_options && st.rel_options.hierarchy_column;
  if (!hierarchyColumn) return true;
  if (st.columnNames[colIdx] !== hierarchyColumn) return true;
  if (!row) return true;
  if (!wouldCreateHierarchyCycle(st, row[0], candidateParentValue)) return true;
  showToast(t('relation.hierarchy.cycle_error'), 'error');
  return false;
}

/**
 * @description Guards an association-based parent selection against creating an is_a
 * (inheritance) cycle. Only applies when the target column is the configured is_a column
 * and is_a is enabled for the relation. The parent entity is the association counterpart
 * being linked to; when pointing the current entity at it would close a circular
 * inheritance chain, shows the standard is_a cycle error toast and returns false
 * (rejecting the selection). For every other column this is a no-op, so ordinary
 * associations are untouched.
 * @param {Object} st - Relation instance state.
 * @param {number} colIdx - Column index of the association attribute being set.
 * @param {string} counterpartName - The counterpart (parent) entity being associated.
 * @returns {boolean} True if the selection is allowed; false if it would create a cycle.
 */
export function guardAssocIsACycle(st, colIdx, counterpartName) {
  const ro = st && st.rel_options;
  if (!ro || !ro.show_is_a) return true;
  const isACol = ro.is_a_column || 'is_a';
  if (!st.columnNames || st.columnNames[colIdx] !== isACol) return true;
  const childName = st.relation && st.relation.name;
  if (!childName || !counterpartName) return true;
  if (!wouldCreateIsACycle(childName, counterpartName)) return true;
  showToast(tf('relation.structure.is_a_cycle_parent', { parent: counterpartName, child: childName }), 'error');
  return false;
}

/**
 * @description Initializes a new relation instance inside a container element.
 * Delegates to `_deps.initRelationInstance`.
 * @param {HTMLElement} container - DOM container for the relation.
 * @param {Object} rel - Relation JSON data.
 * @param {Object} opts - Initialization options (showJsonEditor, isNested, etc.).
 * @returns {Object|null} The created relation instance state, or null.
 */
function initRelationInstance(container, rel, opts) {
  if (_deps.initRelationInstance) return _deps.initRelationInstance(container, rel, opts);
  return null;
}

/**
 * @description Clones a relation state for use inside selection dialogs, optionally clearing
 * items and overriding rel_options. Delegates to `_deps.cloneRelationForSelection`.
 * @param {Object} st - Source relation instance state.
 * @param {boolean} clearItems - Whether to clear items in the clone.
 * @param {Object} overrideOptions - rel_options overrides for the cloned relation.
 * @returns {Object|null} Cloned relation JSON data, or null.
 */
function cloneRelationForSelection(st, clearItems, overrideOptions) {
  if (_deps.cloneRelationForSelection) return _deps.cloneRelationForSelection(st, clearItems, overrideOptions);
  return null;
}

/**
 * @description Wires up search/filter functionality inside a selection dialog.
 * Delegates to `_deps.setupSelectionSearch`.
 * @param {HTMLElement} dialog - The dialog DOM element.
 * @param {Object} instanceSt - The relation instance state inside the dialog.
 */
function setupSelectionSearch(dialog, instanceSt) {
  if (_deps.setupSelectionSearch) _deps.setupSelectionSearch(dialog, instanceSt);
}

/**
 * @description Returns the HTML string for the selection search bar UI.
 * Delegates to `_deps.selectionSearchHtml`.
 * @returns {string} HTML markup for the search bar.
 */
function selectionSearchHtml() {
  if (_deps.selectionSearchHtml) return _deps.selectionSearchHtml();
  return '';
}

/**
 * @description Retrieves the row ID (typically the first column value) for a row in a selection context.
 * Delegates to `_deps.getSelectionRowId`.
 * @param {Object} st - Relation instance state.
 * @param {number} rowIdx - Row index.
 * @returns {*} Row ID value, or null.
 */
function getSelectionRowId(st, rowIdx) {
  if (_deps.getSelectionRowId) return _deps.getSelectionRowId(st, rowIdx);
  return null;
}

/**
 * @description Retrieves supplementary selection options (fixed, recently-used, most-used lists)
 * for an association column's companion dropdown. Delegates to `_deps.getAssociationSupplementaryOptions`.
 * @param {Object} st - Relation instance state.
 * @param {string} colName - Column name.
 * @returns {Object} Object with `fixed`, `recentlyUsed`, `mostUsed` arrays and `hasAccordion` boolean.
 */
function getAssociationSupplementaryOptions(st, colName) {
  if (_deps.getAssociationSupplementaryOptions) return _deps.getAssociationSupplementaryOptions(st, colName);
  return { fixed: [], recentlyUsed: [], mostUsed: [], hasAccordion: false };
}

/**
 * @description Records a foreign key as recently used for an association column.
 * Delegates to `_deps.updateRecentlyUsed`.
 * @param {Object} st - Relation instance state.
 * @param {string} colName - Column name.
 * @param {string} key - The foreign key value that was used.
 */
function updateRecentlyUsed(st, colName, key) {
  if (_deps.updateRecentlyUsed) _deps.updateRecentlyUsed(st, colName, key);
}

/**
 * @description Recalculates the most-used foreign keys for an association column.
 * Delegates to `_deps.recalcMostUsed`.
 * @param {Object} st - Relation instance state.
 * @param {string} colName - Column name.
 */
function recalcMostUsed(st, colName) {
  if (_deps.recalcMostUsed) _deps.recalcMostUsed(st, colName);
}

/**
 * @description Synchronizes the display of a nested association relation after changes
 * (e.g., re-syncs source data). Delegates to `_deps.syncAssociationDisplay`.
 * @param {Object} nestedSt - Nested relation instance state.
 */
function syncAssociationDisplay(nestedSt) {
  if (_deps.syncAssociationDisplay) _deps.syncAssociationDisplay(nestedSt);
}

/**
 * @description Returns the global map of all loaded entity JSON objects, keyed by entity name.
 * @returns {Object} Map of entity name → entity JSON.
 */
function getAllEntities() {
  return _deps.all_entities || {};
}

/**
 * @description Resolves a human-readable label for an association foreign key reference.
 * If the association config specifies `counterpart_display_atts`, looks up the counterpart
 * entity's data to build a composite label from those attributes. Falls back to
 * "entityName #fkId" format. Uses deep-lookup into `getAllEntities()`.
 * @param {string} counterpartName - Name of the counterpart entity.
 * @param {string|number} fkId - Foreign key ID in the counterpart entity.
 * @param {Object} config - Association configuration with `counterparts` array.
 * @returns {string} Display label for the referenced record.
 */
export function resolveAssociationFkLabel(counterpartName, fkId, config) {
  const counterparts = config && config.counterparts ? config.counterparts : [];
  const singleCounterpart = counterparts.length === 1;
  let displayAtts = [];
  if (singleCounterpart && typeof counterparts[0] === 'object' && Array.isArray(counterparts[0].counterpart_display_atts)) {
    displayAtts = counterparts[0].counterpart_display_atts;
  } else if (!singleCounterpart && counterpartName) {
    const matched = counterparts.find(cp => typeof cp === 'object' && cp.counterpart_entity === counterpartName);
    if (matched && Array.isArray(matched.counterpart_display_atts)) {
      displayAtts = matched.counterpart_display_atts;
    }
  }
  if (displayAtts.length > 0 && counterpartName && fkId) {
    const cpJson = getAllEntities()[counterpartName];
    if (cpJson && cpJson.columns && cpJson.items) {
      const cpColNames = Object.keys(cpJson.columns);
      const cpIdColIdx = cpColNames.findIndex(n => {
        const colType = cpJson.columns[n];
        return colType === 'id' || (typeof colType === 'object' && colType !== null && (
          colType.kind === 'id' || (Array.isArray(colType.attribute_kind) && colType.attribute_kind.includes('id'))
        ));
      });
      const targetRow = cpJson.items.find(r => cpIdColIdx >= 0 && String(r[cpIdColIdx]) === String(fkId));
      if (targetRow) {
        const vals = displayAtts.map(attName => {
          const idx = cpColNames.indexOf(attName);
          return idx >= 0 && targetRow[idx] != null ? String(targetRow[idx]) : '';
        }).filter(v => v !== '');
        if (vals.length > 0) return vals.join('; ');
      }
    }
  }
  return singleCounterpart ? '#' + fkId : counterpartName + ' #' + fkId;
}

/**
 * @description Builds a companion dropdown button (▼) for an association cell that provides
 * quick-access to fixed, recently-used, and most-used foreign key options organized in
 * accordion-style sections. Clicking an option adds the association bidirectionally.
 * Returns null if no supplementary options are available.
 * Pattern: Creates a self-contained dropdown with click-outside-to-close behavior.
 * @param {number} rowIdx - Row index in the relation.
 * @param {number} colIdx - Column index of the association attribute.
 * @param {boolean} editable - Whether the cell is in edit mode.
 * @param {Object} st - Relation instance state.
 * @param {Array} actualRow - The actual row data array.
 * @param {Object} config - Association configuration.
 * @param {Function} rebuildCell - Callback to rebuild the cell after changes.
 * @returns {HTMLElement|null} The dropdown container element, or null if no options.
 */
export function buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell) {
  const colName = st.columnNames[colIdx];
  const supp = getAssociationSupplementaryOptions(st, colName);
  if (!supp.hasAccordion) return null;

  const counterpartDef = config.counterparts && config.counterparts[0];
  if (!counterpartDef) return null;
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;

  const container = document.createElement('div');
  container.className = 'assoc-companion-container';
  container.style.position = 'relative';
  container.style.display = 'inline-block';

  const triggerBtn = document.createElement('button');
  triggerBtn.className = 'assoc-companion-btn';
  triggerBtn.textContent = '\u25BC';
  triggerBtn.title = t('relation.common.select');
  triggerBtn.dataset.testid = 'button-assoc-companion-' + colIdx;
  container.appendChild(triggerBtn);

  let dropdownEl = null;
  let isOpen = false;

  /**
   * @description Closes the companion dropdown by removing its DOM element and resetting state.
   */
  function closeDropdown() {
    if (dropdownEl) {
      dropdownEl.remove();
      dropdownEl = null;
    }
    isOpen = false;
  }

  /**
   * @description Toggles the companion dropdown open/closed. When opening, builds the dropdown
   * DOM with accordion-style sections (fixed, recently-used, most-used) and registers a
   * click-outside listener for auto-close behavior.
   */
  function openDropdown() {
    if (isOpen) { closeDropdown(); return; }
    isOpen = true;
    dropdownEl = document.createElement('div');
    dropdownEl.className = 'assoc-companion-dropdown';

    const sections = [
      { key: 'fixed', label: t('relation.select.section_fixed'), items: supp.fixed },
      { key: 'recentlyUsed', label: t('relation.select.section_recently_used'), items: supp.recentlyUsed },
      { key: 'mostUsed', label: t('relation.select.section_most_used'), items: supp.mostUsed }
    ];

    let hasAnyItems = false;
    for (const sec of sections) {
      if (!sec.items || sec.items.length === 0) continue;
      hasAnyItems = true;

      const sectionDiv = document.createElement('div');
      sectionDiv.className = 'assoc-companion-section';

      const headerDiv = document.createElement('div');
      headerDiv.className = 'assoc-companion-section-header';
      headerDiv.textContent = sec.label;
      sectionDiv.appendChild(headerDiv);

      const bodyDiv = document.createElement('div');
      bodyDiv.className = 'assoc-companion-section-body';

      for (const fkId of sec.items) {
        const optDiv = document.createElement('div');
        optDiv.className = 'assoc-companion-option';
        optDiv.dataset.testid = 'assoc-companion-option-' + fkId;
        optDiv.textContent = resolveAssociationFkLabel(counterpartName, fkId, config);
        optDiv.title = counterpartName + ' #' + fkId;
        optDiv.addEventListener('click', (e) => {
          e.stopPropagation();
          closeDropdown();
          addAssociationBidirectional(rowIdx, colIdx, counterpartName, String(fkId), counterpartAttName, st, actualRow);
          updateRecentlyUsed(st, colName, String(fkId));
          recalcMostUsed(st, colName);
          rebuildCell();
        });
        bodyDiv.appendChild(optDiv);
      }
      sectionDiv.appendChild(bodyDiv);
      dropdownEl.appendChild(sectionDiv);
    }

    if (!hasAnyItems) { closeDropdown(); return; }

    container.appendChild(dropdownEl);

    const onClickOutside = (e) => {
      if (!container.contains(e.target)) {
        closeDropdown();
        document.removeEventListener('click', onClickOutside, true);
      }
    };
    setTimeout(() => document.addEventListener('click', onClickOutside, true), 0);
  }

  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openDropdown();
  });

  return container;
}

/**
 * @description Opens a relation's data in a new browser tab by serializing it to sessionStorage
 * (with localStorage fallback) and navigating to relation.html with a token parameter.
 * Uses a unique token key to pass potentially large JSON data across tabs without URL limits.
 * @param {Object} relationData - The full relation JSON data to open.
 * @param {Object} st - Relation instance state (used for column name).
 * @param {number} colIdx - Column index (used for fallback naming).
 */
export function openRelationInNewTab(relationData, st, colIdx) {
  const colName = st.columnNames[colIdx] || '';
  const relName = relationData?.name || colName;
  const serialized = JSON.stringify(relationData);
  const token = 'rel_tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  try {
    sessionStorage.setItem(token, serialized);
  } catch (e) {
    console.warn('[openRelationInNewTab] sessionStorage failed, using localStorage fallback', e);
    try { localStorage.setItem(token, serialized); } catch (e2) { /* ignore */ }
  }
  window.open('/relation.html?open_tab_token=' + encodeURIComponent(token) + '&open_tab_rel=' + encodeURIComponent(relName), '_blank');
}

/**
 * @description Builds the DOM element for an association cell in the table view.
 * Handles two modes based on `cardinality_max`:
 * - max=1: Shows inline label with select/clear buttons and companion dropdown
 * - max!=1: Shows a button with item count and an "open in new tab" button
 * Creates a self-rebuilding cell via closure over `rebuildCell`.
 * @param {Object} value - The association relation object (with .items array).
 * @param {number} rowIdx - Row index in the parent relation.
 * @param {number} colIdx - Column index of the association attribute.
 * @param {boolean} editable - Whether editing is allowed.
 * @param {Object} st - Relation instance state.
 * @param {Array} [rowRef] - Optional direct row reference (avoids re-lookup).
 * @returns {HTMLElement} The association cell wrapper div.
 */
export function buildAssociationCell(value, rowIdx, colIdx, editable, st, rowRef) {
  const wrapper = document.createElement('div');
  wrapper.className = 'assoc-cell';
  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  const maxOne = config && config.cardinality_max === 1;
  const assocRel = value?._sourceAssocRelation || value;
  const sourceItems = value?._sourceAssocRelation?.items;
  const items = (Array.isArray(sourceItems) ? sourceItems : value?.items) || [];
  const actualRow = rowRef || st.relation.items[rowIdx];

  const rebuildCell = () => {
    const newCell = buildAssociationCell(actualRow[colIdx], rowIdx, colIdx, editable, st, actualRow);
    wrapper.replaceWith(newCell);
    // Association picks/clears commit straight to the row without firing an
    // input/change event, so notify listeners (live field validation and
    // dependent-lookup refresh) that this association column changed.
    try {
      newCell.dispatchEvent(new CustomEvent('assoc-changed', { bubbles: true, detail: { colIdx } }));
    } catch (_) { /* CustomEvent unavailable (non-DOM env): ignore */ }
  };

  if (maxOne) {
    if (items.length === 0) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'assoc-empty';
      emptySpan.textContent = '—';
      wrapper.appendChild(emptySpan);
      if (editable) {
        const selectBtn = document.createElement('button');
        selectBtn.className = 'assoc-select-btn';
        selectBtn.textContent = t('relation.common.select');
        selectBtn.title = t('relation.assoc.select_entity');
        selectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openAssociationSelect(rowIdx, colIdx, st, actualRow, rebuildCell);
        });
        wrapper.appendChild(selectBtn);
        const companionEl = buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell);
        if (companionEl) wrapper.appendChild(companionEl);
      }
    } else {
      const assocItem = items[0];
      const entity = getAssociationEntity(assocItem, assocRel) || '';
      const fk = getAssociationForeignKey(assocItem, assocRel) || '';
      const labelText = resolveAssociationFkLabel(entity, fk, config);
      const titleText = t('relation.assoc.entity_prefix') + entity + ', ID: ' + fk;
      const label = document.createElement('span');
      label.className = 'assoc-link-label';
      label.textContent = labelText;
      label.title = titleText;
      wrapper.appendChild(label);
      if (editable) {
        const clearBtn = document.createElement('button');
        clearBtn.className = 'assoc-clear-btn';
        clearBtn.textContent = '\u00D7';
        clearBtn.title = t('relation.assoc.remove_association');
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeAssociationRecord(rowIdx, colIdx, 0, st, actualRow);
          rebuildCell();
        });
        wrapper.appendChild(clearBtn);
        const companionEl = buildAssociationCompanionDropdown(rowIdx, colIdx, editable, st, actualRow, config, rebuildCell);
        if (companionEl) wrapper.appendChild(companionEl);
      }
    }
  } else {
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = items.length;
    const labels = items.map(it => resolveAssociationFkLabel(getAssociationEntity(it, assocRel) || '', getAssociationForeignKey(it, assocRel) || '', config)).filter(s => s);
    const previewMax = 3;
    const previewLabels = labels.slice(0, previewMax);
    const previewText = previewLabels.join(', ') + (labels.length > previewMax ? ', …' : '');
    const countSpan = document.createElement('span');
    countSpan.className = 'assoc-count-badge';
    countSpan.textContent = `📋 ${count}`;
    btn.appendChild(countSpan);
    if (previewText) {
      const previewSpan = document.createElement('span');
      previewSpan.className = 'assoc-preview-labels';
      previewSpan.textContent = ' ' + previewText;
      btn.appendChild(previewSpan);
    }
    btn.title = labels.length > 0
      ? labels.join(', ') + ' — ' + tf('relation.assoc.view_nested', {count: count})
      : tf('relation.assoc.view_nested', {count: count});
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
    const openTabBtn = document.createElement('button');
    openTabBtn.className = 'assoc-open-tab-btn';
    openTabBtn.innerHTML = '↗';
    openTabBtn.title = t('relation.nav.open_in_new_tab') || 'Open in new tab';
    openTabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openRelationInNewTab(value, st, colIdx);
    });
    wrapper.appendChild(openTabBtn);
  }

  return wrapper;
}

/**
 * @description Creates a blank pointer relation structure with standard columns (id, entity, foreign_key)
 * and default rel_options. Used when a pointer cell has no existing data and needs initialization.
 * @returns {Object} Empty pointer relation JSON with `pot: 'relation'`, standard columns, and empty items.
 */
export function createEmptyPointerRelation() {
  return {
    pot: 'relation',
    guid: '',
    name: '',
    columns: { id: 'id', entity: 'string', foreign_key: 'string' },
    rel_options: {
      editable: false,
      show_multicheck: false,
      show_natural_order: false,
      show_id: true,
      show_column_kind: false,
      show_stats: false,
      cardinality_min: 0,
      cardinality_max: null,
      general_view_options: [],
      general_always_visible_options: [],
      general_line_options: [],
      general_multi_options: []
    },
    options: {},
    items: []
  };
}

/**
 * @description Calculates the next auto-increment ID for a pointer relation by finding
 * the maximum existing ID and adding 1. Returns "1" for empty relations.
 * @param {Object} pointerRelation - Pointer relation object with .items array.
 * @returns {string} Next ID as a string.
 */
export function getNextPointerId(pointerRelation) {
  let maxId = 0;
  if (pointerRelation && pointerRelation.items) {
    pointerRelation.items.forEach(item => {
      const id = parseInt(item[0], 10);
      if (!isNaN(id) && id > maxId) maxId = id;
    });
  }
  return String(maxId + 1);
}

/**
 * @description Retrieves the `.date` sub-configuration for a column if it is a date-kind attribute.
 * Checks that the column definition has `attribute_kind` including 'date'.
 * @param {number} colIdx - Column index.
 * @param {Object} st - Relation instance state.
 * @returns {Object|null} The date configuration object, or null if not a date column.
 */
export function getColumnDateConfig(colIdx, st) {
  if (!st || !st.relation || !st.relation.columns) return null;
  const colName = st.columnNames[colIdx];
  const colDef = st.relation.columns[colName];
  if (typeof colDef === 'object' && colDef !== null && Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.includes('date')) {
    return colDef.date || null;
  }
  return null;
}

/**
 * @description Checks whether a column is a fully-configured date attribute with calendar_s defined.
 * More strict than `getColumnDateConfig` — also verifies `date.calendar_s` is an array.
 * @param {number} colIdx - Column index.
 * @param {Object} st - Relation instance state.
 * @returns {boolean} True if the column is a date attribute with calendar configuration.
 */
export function isAttDateColumn(colIdx, st) {
  if (!st || !st.relation || !st.relation.columns) return false;
  const colName = st.columnNames[colIdx];
  const colDef = st.relation.columns[colName];
  return typeof colDef === 'object' && colDef !== null && Array.isArray(colDef.attribute_kind) && colDef.attribute_kind.includes('date') && colDef.date && Array.isArray(colDef.date.calendar_s);
}

/**
 * @description Extracts a numeric date value (JDN + fractional time) from various input formats:
 * - Number: returned as-is
 * - Object with `.numeric`: extracts that property
 * - Date string: parsed via `new Date()` and converted to JDN + time fraction
 * @param {*} val - Date value in any supported format.
 * @returns {number|null} Numeric JDN-based date value, or null if unparseable.
 */
export function getAttDateNumeric(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val.numeric !== undefined) return val.numeric;
  if (typeof val === 'string') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const jdn = gregorianToJDN(d.getFullYear(), d.getMonth() + 1, d.getDate());
      const timeFrac = (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600) / 24;
      return jdn + timeFrac;
    }
  }
  return null;
}

/**
 * @description Converts a numeric JDN-based date value to a Gregorian display string
 * in "YYYY-MM-DD HH:MM:SS" format. Extracts integer JDN for the date and fractional
 * part for time (seconds = frac × 86400).
 * @param {number} numeric - Numeric date value (JDN + time fraction).
 * @returns {string} Formatted Gregorian date-time string, or empty string if invalid.
 */
export function numericToGregorianDisplay(numeric) {
  if (numeric === null || numeric === undefined || isNaN(numeric)) return '';
  const jdn = Math.floor(numeric);
  const frac = numeric - jdn;
  const greg = jdnToGregorian(jdn);
  const totalSeconds = Math.round(frac * 86400);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * @description Converts calendar-specific date components (year, month, day, hour, etc.) to a
 * single numeric value (JDN + time fraction). Handles special time systems:
 * - French Republican decimal time (10-hour day)
 * - Swatch Internet Time (.beats)
 * - Standard 24-hour time for all other calendars
 * @param {string} calendarId - Calendar system identifier (e.g. 'gregorian', 'french_republican').
 * @param {Object} components - Date/time components {year, month, day, hour, minute, second, ...}.
 * @returns {number|null} Numeric JDN-based value, or null if JDN conversion fails.
 */
export function componentsToNumeric(calendarId, components) {
  if (!components) return null;
  const jdn = calendarToJDN(calendarId, components);
  if (jdn === null) return null;
  const h = components.hour || components.decimal_hour || 0;
  const m = components.minute || components.decimal_minute || 0;
  const sec = components.second || components.decimal_second || 0;
  const ms = components.millisecond || 0;
  let timeFrac;
  if (calendarId === 'french_republican') {
    timeFrac = (h + m / 100 + sec / 10000) / 10;
  } else if (calendarId === 'gregorian_swatchbeats') {
    const beat = components.beat || 0;
    const centibeat = components.centibeat || 0;
    timeFrac = (beat + centibeat / 100) / 1000;
  } else {
    timeFrac = (h + m / 60 + (sec + ms / 1000) / 3600) / 24;
  }
  return jdn + timeFrac;
}

/**
 * @description Builds a DOM panel for editing/viewing date components in a specific calendar system.
 * Renders one numeric input per calendar unit (year, month, day, hour, etc.) filtered by
 * min/max unit range. Includes auto-weekday display and Gregorian-equivalent conversion
 * for non-Gregorian calendars. Each input triggers `onComponentChange` on modification.
 * Pattern: Self-contained panel with internal state tracking via closure.
 * @param {string} calendarId - Calendar system identifier.
 * @param {string} minUnit - Least significant unit to show (e.g. 'year' = coarsest).
 * @param {string} maxUnit - Most significant unit to show (e.g. 'second' = finest).
 * @param {Object} components - Initial date/time component values.
 * @param {boolean} editable - Whether inputs are enabled.
 * @param {Function} onComponentChange - Callback invoked with updated components on change.
 * @returns {HTMLElement} The calendar panel DOM element.
 */
export function buildCalendarPanel(calendarId, minUnit, maxUnit, components, editable, onComponentChange) {
  const calDef = CALENDAR_DEFINITIONS[calendarId];
  if (!calDef) {
    const errSpan = document.createElement('span');
    errSpan.textContent = t('relation.calendar.unknown_calendar') + ': ' + calendarId;
    errSpan.style.color = 'var(--destructive, red)';
    return errSpan;
  }

  const allUnits = calDef.units || [];
  const excludeSet = new Set(calDef.exclude_units || []);

  const filteredUnits = allUnits.filter(uid => {
    if (excludeSet.has(uid)) return false;
    const minIdx = allUnits.indexOf(minUnit);
    const maxIdx = allUnits.indexOf(maxUnit);
    const curIdx = allUnits.indexOf(uid);
    if (minIdx === -1 || maxIdx === -1 || curIdx === -1) return false;
    return curIdx >= maxIdx && curIdx <= minIdx;
  });

  if (filteredUnits.length === 0) {
    const errSpan = document.createElement('span');
    errSpan.textContent = t('relation.calendar.invalid_date');
    errSpan.style.color = 'var(--destructive, red)';
    return errSpan;
  }

  const wrapper = document.createElement('div');
  wrapper.className = 'calendar-panel';
  wrapper.style.cssText = 'display: flex; flex-wrap: wrap; gap: 4px; align-items: flex-end;';
  const lang = window.currentLang || 'pt';
  const inputs = {};
  const currentComponents = { ...components };

  const timeUnitIds = new Set(['hour', 'minute', 'second', 'millisecond', 'beat', 'centibeat', 'decimal_hour', 'decimal_minute', 'decimal_second', 'timezone']);
  const autoWeekday = filteredUnits.includes('weekday');

  filteredUnits.forEach(uid => {
    if (uid === 'weekday') return;
    if (uid === 'timezone') return;

    const unitTransKey = 'relation.calendar.' + uid;
    const unitLabel = t(unitTransKey) !== unitTransKey ? t(unitTransKey) : uid;

    const label = document.createElement('label');
    label.style.cssText = 'display: flex; flex-direction: column; font-size: 11px; color: var(--muted-foreground);';
    label.textContent = unitLabel;

    const inp = document.createElement('input');
    inp.type = 'number';
    inp.className = 'calendar-unit-input';
    const w = (uid === 'year' || uid === 'cycle' || uid === 'era') ? '70px' : (uid === 'millisecond' || uid === 'centibeat') ? '55px' : '50px';
    inp.style.cssText = 'width: ' + w + '; padding: 2px 4px; font-size: 13px; border: 1px solid var(--border); border-radius: 4px;';

    const range = getCalendarUnitRange(calendarId, uid, currentComponents);
    if (range) { inp.min = range.min; inp.max = range.max; }

    if (currentComponents[uid] !== undefined && currentComponents[uid] !== null) {
      inp.value = uid === 'millisecond' ? String(currentComponents[uid]).padStart(3, '0') : currentComponents[uid];
    }
    inp.disabled = !editable;

    inp.addEventListener('input', () => {
      currentComponents[uid] = inp.value === '' ? null : parseInt(inp.value, 10);
      updateWeekday();
      if (onComponentChange) onComponentChange({ ...currentComponents });
    });

    inputs[uid] = inp;
    label.appendChild(inp);
    wrapper.appendChild(label);
  });

  const wdSpan = document.createElement('span');
  wdSpan.className = 'weekday-display';
  wdSpan.style.cssText = 'font-size: 12px; color: var(--muted-foreground); padding-bottom: 2px;';
  /**
   * @description Updates the weekday display span by computing the day-of-week from
   * the current date components via JDN conversion and looking up localized weekday names.
   */
  function updateWeekday() {
    if (!autoWeekday) return;
    if (currentComponents.year && currentComponents.month && currentComponents.day) {
      const jdn = calendarToJDN(calendarId, currentComponents);
      if (jdn !== null) {
        const wd = weekdayFromJDN(jdn);
        var wdNamesRaw = calDef.weekday_names && calDef.weekday_names[lang] ? calDef.weekday_names[lang] : (calDef.weekday_names && calDef.weekday_names['en'] ? calDef.weekday_names['en'] : null);
        var wdArr = wdNamesRaw ? (typeof wdNamesRaw === 'object' && !Array.isArray(wdNamesRaw) ? (wdNamesRaw.short || wdNamesRaw.full) : wdNamesRaw) : null;
        wdSpan.textContent = wdArr ? (wdArr[wd] || String(wd)) : '';
      } else {
        wdSpan.textContent = '';
      }
    }
  }
  if (autoWeekday) {
    updateWeekday();
    wrapper.appendChild(wdSpan);
  }

  if (calendarId !== 'gregorian' && calendarId !== 'gregorian_swatchbeats') {
    const convSpan = document.createElement('span');
    convSpan.className = 'calendar-gregorian-equiv';
    convSpan.style.cssText = 'font-size: 11px; color: var(--muted-foreground); margin-left: 8px; padding-bottom: 2px;';
    /**
     * @description Updates the Gregorian-equivalent display span by converting the current
     * calendar components to a JDN and then to Gregorian date format.
     */
    function updateConv() {
      const jdn = calendarToJDN(calendarId, currentComponents);
      if (jdn !== null) {
        const greg = jdnToGregorian(jdn);
        convSpan.textContent = `= ${greg.year}-${String(greg.month).padStart(2, '0')}-${String(greg.day).padStart(2, '0')} (Greg.)`;
      } else {
        convSpan.textContent = '';
      }
    }
    updateConv();
    Object.values(inputs).forEach(inp => inp.addEventListener('input', updateConv));
    wrapper.appendChild(convSpan);
  }

  return wrapper;
}

/**
 * @description Builds a complete date input widget supporting multiple calendar systems.
 * For single-calendar configs, renders one panel directly. For multi-calendar configs,
 * renders a tab bar for switching between calendars with automatic component conversion
 * between calendar systems. Handles value parsing from numeric, object, or null formats.
 * Pattern: Tab-based UI with internal state for active calendar and components.
 * @param {*} value - Current date value (numeric, {numeric, calendar, components} object, or null).
 * @param {Object} dateCfg - Date attribute configuration with `calendar_s` array.
 * @param {boolean} editable - Whether editing is allowed.
 * @param {Function} onChange - Callback invoked with {numeric, calendar, components} on change.
 * @returns {HTMLElement} The date input widget DOM element.
 */
export function buildCalendarDateInput(value, dateCfg, editable, onChange) {
  const calendarList = Array.isArray(dateCfg.calendar_s) ? dateCfg.calendar_s : [];
  const activeCalendars = calendarList.filter(c => c.active !== false);

  if (activeCalendars.length === 0) {
    const span = document.createElement('span');
    span.textContent = t('relation.calendar.unknown_calendar');
    span.style.color = 'var(--destructive, red)';
    return span;
  }

  let dateObj = null;
  if (value && typeof value === 'object' && value.numeric !== undefined) {
    dateObj = value;
  } else if (typeof value === 'number') {
    const jdn = Math.floor(value);
    const frac = value - jdn;
    const greg = jdnToGregorian(jdn);
    const totalSec = Math.round(frac * 86400);
    dateObj = {
      numeric: value,
      calendar: 'gregorian',
      components: { year: greg.year, month: greg.month, day: greg.day, hour: Math.floor(totalSec / 3600), minute: Math.floor((totalSec % 3600) / 60), second: totalSec % 60 }
    };
  }

  const currentCalendarId = dateObj ? dateObj.calendar : activeCalendars[0].calendar;
  const currentComponents = dateObj ? { ...(dateObj.components || {}) } : {};
  let selectedCalendar = currentCalendarId;

  if (activeCalendars.length === 1) {
    const calEntry = activeCalendars[0];
    const panel = buildCalendarPanel(calEntry.calendar, calEntry.min_unit || 'year', calEntry.max_unit || 'second', currentComponents, editable, (comps) => {
      const numeric = componentsToNumeric(calEntry.calendar, comps);
      if (onChange) onChange({ numeric, calendar: calEntry.calendar, components: comps });
    });
    return panel;
  }

  const outerWrapper = document.createElement('div');
  outerWrapper.className = 'calendar-date-input-multi';
  outerWrapper.style.cssText = 'display: flex; flex-direction: column; gap: 6px;';

  const tabBar = document.createElement('div');
  tabBar.className = 'calendar-tab-bar';
  tabBar.style.cssText = 'display: flex; gap: 2px; flex-wrap: wrap;';

  const panelContainer = document.createElement('div');
  panelContainer.className = 'calendar-panel-container';

  const lang = window.currentLang || 'pt';
  let activeComps = { ...currentComponents };
  let activeCalId = selectedCalendar;

  /**
   * @description Converts date/time components from one calendar system to another by
   * round-tripping through JDN. Preserves time components (hour, minute, etc.) across
   * conversion since they are calendar-independent.
   * @param {string} targetCalId - Target calendar system identifier.
   * @param {string} srcCalId - Source calendar system identifier.
   * @param {Object} srcComps - Source date/time components.
   * @returns {Object} Converted date/time components in the target calendar system.
   */
  function convertComponentsTo(targetCalId, srcCalId, srcComps) {
    if (targetCalId === srcCalId) return { ...srcComps };
    const jdn = calendarToJDN(srcCalId, srcComps);
    if (jdn === null) return {};
    const converted = jdnToCalendar(targetCalId, jdn);
    const timeKeys = ['hour', 'minute', 'second', 'millisecond', 'beat', 'centibeat', 'decimal_hour', 'decimal_minute', 'decimal_second'];
    timeKeys.forEach(k => { if (srcComps[k] !== undefined) converted[k] = srcComps[k]; });
    return converted;
  }

  /**
   * @description Renders the calendar panel for the currently active calendar tab.
   * Clears the panel container and rebuilds it with the active calendar's configuration
   * and current component values. Wires up the onChange callback for component updates.
   */
  function renderActivePanel() {
    panelContainer.innerHTML = '';
    const calEntry = activeCalendars.find(c => c.calendar === activeCalId);
    if (!calEntry) return;
    const panel = buildCalendarPanel(calEntry.calendar, calEntry.min_unit || 'year', calEntry.max_unit || 'second', activeComps, editable, (comps) => {
      activeComps = comps;
      const numeric = componentsToNumeric(calEntry.calendar, comps);
      if (onChange) onChange({ numeric, calendar: calEntry.calendar, components: comps });
    });
    panelContainer.appendChild(panel);
  }

  activeCalendars.forEach(calEntry => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'calendar-tab-btn' + (calEntry.calendar === activeCalId ? ' active' : '');
    const title = calEntry.title && typeof calEntry.title === 'object' ? (calEntry.title[lang] || calEntry.title['en'] || calEntry.title['pt'] || calEntry.calendar) : calEntry.calendar;
    btn.textContent = title;
    btn.style.cssText = 'padding: 3px 8px; font-size: 11px; border: 1px solid var(--border); border-radius: 4px; cursor: pointer; background: ' + (calEntry.calendar === activeCalId ? 'var(--primary); color: var(--primary-foreground);' : 'var(--card); color: var(--foreground);');
    btn.addEventListener('click', () => {
      const newComps = convertComponentsTo(calEntry.calendar, activeCalId, activeComps);
      activeCalId = calEntry.calendar;
      activeComps = newComps;
      tabBar.querySelectorAll('.calendar-tab-btn').forEach(b => {
        b.classList.remove('active');
        b.style.background = 'var(--card)';
        b.style.color = 'var(--foreground)';
      });
      btn.classList.add('active');
      btn.style.background = 'var(--primary)';
      btn.style.color = 'var(--primary-foreground)';
      renderActivePanel();
    });
    tabBar.appendChild(btn);
  });

  outerWrapper.appendChild(tabBar);
  outerWrapper.appendChild(panelContainer);
  renderActivePanel();

  return outerWrapper;
}

/**
 * @description Builds a dynamic multi-value input widget for array-typed attributes.
 * Supports various base types: text, number, int, float, boolean, date, datetime, time,
 * email, tel, url, color, search, textarea, and keyvalue (key-label pairs).
 * Each entry has a remove button; an add button appends new entries with type-appropriate
 * defaults. Auto-focuses the last added input. Changes propagate via `onChange` callback.
 * Pattern: Internal `renderEntries()` closure rebuilds the entire list on add/remove.
 * @param {Array} values - Initial array of values.
 * @param {string} baseType - The base input type for each entry.
 * @param {boolean} editable - Whether editing is allowed.
 * @param {Function} onChange - Callback invoked with the updated array on any change.
 * @returns {HTMLElement} The multi-input wrapper DOM element.
 */
export function buildMultiInput(values, baseType, editable, onChange) {
  const wrapper = document.createElement('div');
  wrapper.className = 'multi-input-wrapper';
  const arr = Array.isArray(values) ? [...values] : [];

  /**
   * @description Rebuilds the entire multi-input entry list from the current array state.
   * Creates one row per entry with type-appropriate inputs (text, number, checkbox, color,
   * date, textarea, keyvalue pairs) and remove buttons. Called on initial render, add, and remove.
   */
  function renderEntries() {
    wrapper.innerHTML = '';
    const list = document.createElement('div');
    list.className = 'multi-input-list';

    arr.forEach((val, idx) => {
      const row = document.createElement('div');
      row.className = 'multi-input-entry';

      if (baseType === 'keyvalue') {
        const keyInput = document.createElement('input');
        keyInput.type = 'text';
        keyInput.className = 'multi-input-field multi-input-key';
        keyInput.placeholder = t('relation.assoc.key_placeholder');
        keyInput.value = val?.key || '';
        keyInput.disabled = !editable;
        keyInput.addEventListener('input', () => {
          arr[idx] = { key: keyInput.value, label: labelInput.value };
          if (onChange) onChange(arr);
        });
        const labelInput = document.createElement('input');
        labelInput.type = 'text';
        labelInput.className = 'multi-input-field multi-input-label';
        labelInput.placeholder = t('relation.assoc.label_placeholder');
        labelInput.value = val?.label || '';
        labelInput.disabled = !editable;
        labelInput.addEventListener('input', () => {
          arr[idx] = { key: keyInput.value, label: labelInput.value };
          if (onChange) onChange(arr);
        });
        row.appendChild(keyInput);
        row.appendChild(labelInput);
      } else if (baseType === 'textarea') {
        const ta = document.createElement('textarea');
        ta.className = 'multi-input-field multi-input-textarea';
        ta.rows = 2;
        ta.value = val !== null && val !== undefined ? val : '';
        ta.disabled = !editable;
        ta.addEventListener('input', () => {
          arr[idx] = ta.value;
          if (onChange) onChange(arr);
        });
        row.appendChild(ta);
      } else {
        const input = document.createElement('input');
        input.className = 'multi-input-field';
        if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
          input.type = 'number';
          if (baseType === 'float') input.step = 'any';
        } else if (baseType === 'boolean') {
          input.type = 'checkbox';
          input.checked = !!val;
          input.className = 'multi-input-checkbox';
        } else if (baseType === 'date') {
          input.type = 'date';
        } else if (baseType === 'datetime') {
          input.type = 'datetime-local';
        } else if (baseType === 'time') {
          input.type = 'time';
        } else if (baseType === 'email') {
          input.type = 'email';
        } else if (baseType === 'tel') {
          input.type = 'tel';
        } else if (baseType === 'url') {
          input.type = 'url';
        } else if (baseType === 'color') {
          input.type = 'color';
          input.className = 'multi-input-field multi-input-color';
        } else if (baseType === 'search') {
          input.type = 'search';
        } else {
          input.type = 'text';
        }
        if (baseType !== 'boolean') input.value = val !== null && val !== undefined ? val : (baseType === 'color' ? '#000000' : '');
        input.disabled = !editable;
        input.addEventListener(baseType === 'boolean' ? 'change' : 'input', () => {
          if (baseType === 'boolean') {
            arr[idx] = input.checked;
          } else if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
            arr[idx] = input.value === '' ? null : Number(input.value);
          } else {
            arr[idx] = input.value;
          }
          if (onChange) onChange(arr);
        });
        row.appendChild(input);
      }

      if (editable) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'multi-input-remove';
        removeBtn.innerHTML = '✕';
        removeBtn.title = t('relation.multi.remove');
        removeBtn.addEventListener('click', () => {
          arr.splice(idx, 1);
          renderEntries();
          if (onChange) onChange(arr);
        });
        row.appendChild(removeBtn);
      }

      list.appendChild(row);
    });

    wrapper.appendChild(list);

    if (editable) {
      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'multi-input-add multi-input-add-round';
      addBtn.innerHTML = '+';
      addBtn.addEventListener('click', () => {
        if (baseType === 'keyvalue') {
          arr.push({ key: '', label: '' });
        } else if (baseType === 'boolean') {
          arr.push(false);
        } else if (baseType === 'number' || baseType === 'int' || baseType === 'float') {
          arr.push(null);
        } else if (baseType === 'color') {
          arr.push('#000000');
        } else {
          arr.push('');
        }
        renderEntries();
        if (onChange) onChange(arr);
        const entries = wrapper.querySelectorAll('.multi-input-entry');
        const last = entries[entries.length - 1];
        if (last) {
          const firstInput = last.querySelector('input');
          if (firstInput) firstInput.focus();
        }
      });
      wrapper.appendChild(addBtn);
    }
  }

  renderEntries();
  return wrapper;
}

/**
 * @description Builds the DOM element for a pointer cell in the table view.
 * Similar structure to `buildAssociationCell` but for pointer-type attributes (unidirectional
 * references). Handles cardinality_max=1 (inline display with select/clear) and
 * multi-pointer mode (count button). Unlike associations, pointers do not sync bidirectionally.
 * @param {Object} value - The pointer relation object (with .items array).
 * @param {number} rowIdx - Row index in the parent relation.
 * @param {number} colIdx - Column index of the pointer attribute.
 * @param {boolean} editable - Whether editing is allowed.
 * @param {Object} st - Relation instance state.
 * @param {Array} [rowRef] - Optional direct row reference.
 * @returns {HTMLElement} The pointer cell wrapper div.
 */
export function buildPointerCell(value, rowIdx, colIdx, editable, st, rowRef) {
  const wrapper = document.createElement('div');
  wrapper.className = 'assoc-cell';
  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  const maxOne = config && config.cardinality_max === 1;
  const items = value?.items || [];
  const actualRow = rowRef || st.relation.items[rowIdx];

  const rebuildCell = () => {
    const newCell = buildPointerCell(actualRow[colIdx], rowIdx, colIdx, editable, st, actualRow);
    wrapper.replaceWith(newCell);
  };

  if (maxOne) {
    if (items.length === 0) {
      const emptySpan = document.createElement('span');
      emptySpan.className = 'assoc-empty';
      emptySpan.textContent = '—';
      wrapper.appendChild(emptySpan);
      if (editable) {
        const selectBtn = document.createElement('button');
        selectBtn.className = 'assoc-select-btn';
        selectBtn.textContent = t('relation.common.select');
        selectBtn.title = t('relation.assoc.select_pointer');
        selectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openPointerSelect(rowIdx, colIdx, st, actualRow, rebuildCell);
        });
        wrapper.appendChild(selectBtn);
      }
    } else {
      const ptrItem = items[0];
      const entity = ptrItem[1] || '';
      const fk = ptrItem[2] || '';
      const label = document.createElement('span');
      label.className = 'assoc-link-label';
      label.textContent = entity + ' #' + fk;
      label.title = t('relation.assoc.entity_prefix') + entity + ', ID: ' + fk;
      wrapper.appendChild(label);
      if (editable) {
        const clearBtn = document.createElement('button');
        clearBtn.className = 'assoc-clear-btn';
        clearBtn.textContent = '\u00D7';
        clearBtn.title = t('relation.assoc.remove_pointer');
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removePointerRecord(rowIdx, colIdx, 0, st);
          rebuildCell();
        });
        wrapper.appendChild(clearBtn);
      }
    }
  } else {
    const btn = document.createElement('button');
    btn.className = 'relation-cell-btn';
    const count = items.length;
    btn.innerHTML = `📋 ${count}`;
    btn.title = tf('relation.assoc.view_pointers', {count: count});
    btn.dataset.row = rowIdx;
    btn.dataset.col = colIdx;
    wrapper.appendChild(btn);
  }

  return wrapper;
}

/**
 * @description Opens a select-one dialog for choosing a pointer target record.
 * Reads the pointer config to determine the target entity, loads its data from
 * `getAllEntities()`, and passes filters/allow_new/allow_new_fast config to the dialog.
 * On selection, calls `addPointerRecord` and triggers cell rebuild.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the pointer attribute.
 * @param {Object} st - Relation instance state.
 * @param {Array} rowRef - Direct row data reference.
 * @param {Function} onCellRebuild - Callback to rebuild the cell after selection.
 */
export function openPointerSelect(rowIdx, colIdx, st, rowRef, onCellRebuild) {
  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  if (!config || !config.targets || config.targets.length === 0) {
    showToast(t('relation.toast.no_target_entities'), 'error');
    return;
  }
  const targetDef = config.targets[0];
  const targetName = targetDef.target_entity;
  const targetJson = getAllEntities()[targetName];
  if (!targetJson) {
    showToast(tf('relation.toast.target_not_found', {name: targetName}), 'error');
    return;
  }

  openSelectOneDialog(st, {
    relationData: targetJson,
    title: tf('relation.assoc.select_from', {name: targetName, count: (targetJson.items || []).length}),
    filters: config.filters,
    allow_new: config.allow_new,
    allow_new_fast: config.allow_new_fast,
    onSelect: (selectedId) => {
      if (selectedId !== null && selectedId !== undefined) {
        addPointerRecord(rowIdx, colIdx, targetName, String(selectedId), st, rowRef);
        if (onCellRebuild) onCellRebuild();
      }
    }
  });
}

/**
 * @description Adds a pointer record linking a row to a target entity/ID. Creates the pointer
 * relation structure if it doesn't exist. Enforces cardinality_max=1 by clearing existing items.
 * Prevents duplicate pointers. Logs the operation and re-renders if the row is already saved.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the pointer attribute.
 * @param {string} targetName - Target entity name.
 * @param {string} targetId - Target record ID.
 * @param {Object} st - Relation instance state.
 * @param {Array} rowRef - Direct row data reference.
 */
export function addPointerRecord(rowIdx, colIdx, targetName, targetId, st, rowRef) {
  const row = rowRef || st.relation.items[rowIdx];
  let ptrRelation = row[colIdx];
  if (!ptrRelation || !ptrRelation.pot) {
    ptrRelation = createEmptyPointerRelation();
    row[colIdx] = ptrRelation;
  }

  const att = getAtt(st, colIdx);
  const config = getPointerConfig(att);
  if (config && config.cardinality_max === 1) {
    ptrRelation.items = [];
  }

  const isDuplicate = ptrRelation.items.some(item => item[1] === targetName && item[2] === targetId);
  if (isDuplicate) {
    showToast(tf('relation.toast.ref_exists', {name: targetName, id: targetId}), 'warning');
    return;
  }

  const newId = getNextPointerId(ptrRelation);
  ptrRelation.items.push([newId, targetName, targetId]);

  const isUnsavedRow = !st.relation.items.includes(row);
  if (!isUnsavedRow) {
    logOperation(st, {
      op: 'pointer_add',
      id: String(row[0]),
      column: st.columnNames[colIdx],
      target: targetName,
      targetId
    });
    renderTable(st);
    updateJsonOutput(st);
  }
  showToast(tf('relation.toast.pointer_created', {name: targetName, id: targetId}), 'success');
}

/**
 * @description Removes a pointer record at the given index from a pointer cell.
 * Splices the item from the pointer relation's items array, logs the operation,
 * re-renders the table, and shows a success toast.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the pointer attribute.
 * @param {number} ptrItemIdx - Index of the pointer item to remove within the pointer relation's items.
 * @param {Object} st - Relation instance state.
 */
export function removePointerRecord(rowIdx, colIdx, ptrItemIdx, st) {
  const row = st.relation.items[rowIdx];
  const ptrRelation = row[colIdx];
  if (!ptrRelation || !ptrRelation.items || !ptrRelation.items[ptrItemIdx]) return;

  const removedItem = ptrRelation.items[ptrItemIdx];
  const targetName = removedItem[1];
  const targetId = removedItem[2];

  ptrRelation.items.splice(ptrItemIdx, 1);

  logOperation(st, {
    op: 'pointer_remove',
    id: String(row[0]),
    column: st.columnNames[colIdx],
    target: targetName,
    targetId
  });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.pointer_removed', {name: targetName, id: targetId}), 'success');
}

/**
 * @description Opens a select-one dialog for choosing an association counterpart record.
 * Reads the association config to determine the first counterpart entity, resolves its
 * display name (with i18n support), and passes filters/allow_new/allow_new_fast to the dialog.
 * On selection, creates a bidirectional association and rebuilds the cell.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the association attribute.
 * @param {Object} st - Relation instance state.
 * @param {Array} rowRef - Direct row data reference.
 * @param {Function} onCellRebuild - Callback to rebuild the cell after selection.
 */
export function openAssociationSelect(rowIdx, colIdx, st, rowRef, onCellRebuild) {
  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  if (!config || !config.counterparts || config.counterparts.length === 0) {
    showToast(t('relation.toast.no_counterpart'), 'error');
    return;
  }
  const counterpartDef = config.counterparts[0];
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) {
    showToast(tf('relation.toast.counterpart_not_found', {name: counterpartName}), 'error');
    return;
  }

  const counterpartDisplayName = (counterpartJson.title && typeof counterpartJson.title === 'object')
    ? (counterpartJson.title[window.currentLang] || counterpartJson.title['en'] || counterpartJson.title['pt'] || counterpartName)
    : counterpartName;

  const hierarchyRow = rowRef || st.relation.items[rowIdx];
  openSelectOneDialog(st, {
    relationData: counterpartJson,
    title: tf('relation.dialog.select_from', {name: counterpartDisplayName, count: (counterpartJson.items || []).length}),
    filters: config.filters,
    allow_new: config.allow_new,
    allow_new_fast: config.allow_new_fast,
    excludeIds: getHierarchyParentExcludeIds(st, colIdx, hierarchyRow),
    onSelect: (selectedId) => {
      if (selectedId !== null && selectedId !== undefined) {
        const row = rowRef || st.relation.items[rowIdx];
        if (!guardAssocHierarchyCycle(st, colIdx, row, String(selectedId))) return;
        if (!guardAssocIsACycle(st, colIdx, counterpartName)) return;
        addAssociationBidirectional(rowIdx, colIdx, counterpartName, String(selectedId), counterpartAttName, st, rowRef);
        if (onCellRebuild) onCellRebuild();
      }
    }
  });
}

/**
 * @description Creates a bidirectional association between the current row and a counterpart record.
 * Initializes the association relation if needed, enforces cardinality_max=1 by clearing
 * existing items, adds the new association item, and syncs the counterpart side.
 * Only performs sync/logging/rendering for already-saved rows (not unsaved new rows).
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the association attribute.
 * @param {string} counterpartName - Counterpart entity name.
 * @param {string} counterpartId - Counterpart record ID.
 * @param {string|null} counterpartAttName - Name of the counterpart's association attribute (for targeted sync).
 * @param {Object} st - Relation instance state.
 * @param {Array} rowRef - Direct row data reference.
 */
export function addAssociationBidirectional(rowIdx, colIdx, counterpartName, counterpartId, counterpartAttName, st, rowRef) {
  const row = rowRef || st.relation.items[rowIdx];
  let assocRelation = row[colIdx];
  if (!assocRelation || !assocRelation.pot) {
    assocRelation = createEmptyAssociationRelation();
    row[colIdx] = assocRelation;
  }

  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  if (config && config.cardinality_max === 1) {
    assocRelation.items = [];
  }

  const myEntityName = st.relation.name || '';
  const myRowId = String(row[0]);
  const newId = getNextAssociationId(assocRelation);
  assocRelation.items.push([newId, counterpartName, counterpartId]);

  const isUnsavedRow = !st.relation.items.includes(row);
  if (!isUnsavedRow) {
    if (!isTemplateMode(st)) syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'add', counterpartAttName);
    logOperation(st, {
      op: 'association_add',
      id: myRowId,
      column: st.columnNames[colIdx],
      counterpart: counterpartName,
      counterpartId
    });
    renderTable(st);
    updateJsonOutput(st);
  }
  showToast(tf('relation.toast.assoc_created', {name: counterpartName, id: counterpartId}), 'success');
}

/**
 * @description Removes an association record at the given index, syncing the removal bidirectionally.
 * Splices the item from the association relation, calls `syncCounterpartAssociation` with 'remove',
 * logs the operation, re-renders the table, and shows a success toast.
 * @param {number} rowIdx - Row index.
 * @param {number} colIdx - Column index of the association attribute.
 * @param {number} assocItemIdx - Index of the association item to remove.
 * @param {Object} st - Relation instance state.
 */
export function removeAssociationRecord(rowIdx, colIdx, assocItemIdx, st, rowRef = null) {
  const row = rowRef || st.relation.items[rowIdx];
  const isDraftRow = !!rowRef && rowRef !== st.relation.items[rowIdx];
  const assocRelation = row[colIdx];
  if (!assocRelation || !assocRelation.items || !assocRelation.items[assocItemIdx]) return;

  if (isDraftRow) {
    assocRelation.items.splice(assocItemIdx, 1);
    return;
  }

  const removedItem = assocRelation.items[assocItemIdx];
  const counterpartName = removedItem[1];
  const counterpartId = removedItem[2];
  const myEntityName = st.relation.name || '';
  const myRowId = String(row[0]);

  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  let counterpartAttName = null;
  if (config && config.counterparts) {
    const cpDef = config.counterparts.find(c =>
      (typeof c === 'string' ? c : c.counterpart_entity) === counterpartName
    );
    if (cpDef && typeof cpDef === 'object') counterpartAttName = cpDef.counterpart_association_att;
  }

  assocRelation.items.splice(assocItemIdx, 1);

  if (!isTemplateMode(st)) syncCounterpartAssociation(counterpartName, counterpartId, myEntityName, myRowId, 'remove', counterpartAttName);

  logOperation(st, {
    op: 'association_remove',
    id: myRowId,
    column: st.columnNames[colIdx],
    counterpart: counterpartName,
    counterpartId
  });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.assoc_removed', {name: counterpartName, id: counterpartId}), 'success');
}

/**
 * Applies only the reciprocal side effects for an association value that was
 * edited in an isolated spreadsheet draft. The parent row is committed by the
 * spreadsheet transaction and owns the single operation-log entry.
 */
export function syncAssociationDraftChanges(st, rowIdx, colIdx, oldValue, newValue) {
  if (isTemplateMode(st)) return;
  const att = getAtt(st, colIdx);
  const config = getAssociationConfig(att);
  const counterpartFor = (entity) => {
    const def = (config?.counterparts || []).find((item) =>
      (typeof item === 'string' ? item : item.counterpart_entity) === entity
    );
    return typeof def === 'object' && def ? def.counterpart_association_att : null;
  };
  const entries = (value) => (value?._sourceAssocRelation?.items || value?.items || [])
    .map((item) => ({
      entity: getAssociationEntity(item, value?._sourceAssocRelation || value) || item?.[1],
      foreignKey: getAssociationForeignKey(item, value?._sourceAssocRelation || value) || item?.[2]
    }))
    .filter((item) => item.entity != null && item.foreignKey != null);
  const key = (item) => String(item.entity) + '\u0000' + String(item.foreignKey);
  const oldEntries = entries(oldValue);
  const newEntries = entries(newValue);
  const oldKeys = new Set(oldEntries.map(key));
  const newKeys = new Set(newEntries.map(key));
  const row = st.relation.items[rowIdx];
  if (!row) return;
  const rowId = String(row[0]);
  const relationName = st.relation.name || '';
  oldEntries.filter((item) => !newKeys.has(key(item))).forEach((item) => {
    syncCounterpartAssociation(item.entity, item.foreignKey, relationName, rowId, 'remove', counterpartFor(item.entity));
  });
  newEntries.filter((item) => !oldKeys.has(key(item))).forEach((item) => {
    syncCounterpartAssociation(item.entity, item.foreignKey, relationName, rowId, 'add', counterpartFor(item.entity));
  });
}

/**
 * @description Synchronizes the counterpart side of a bidirectional association.
 * Finds the counterpart entity in `getAllEntities()`, locates the association column
 * (by explicit name or by scanning for matching counterpart config), finds the target row,
 * and either adds or removes the reciprocal association item.
 * Pattern: Scans counterpart columns to find the matching association attribute if
 * `counterpartAttName` is not specified.
 * @param {string} counterpartName - Counterpart entity name.
 * @param {string} counterpartRowId - ID of the counterpart row to update.
 * @param {string} myEntityName - This entity's name (for the reciprocal reference).
 * @param {string} myRowId - This row's ID (for the reciprocal reference).
 * @param {string} action - 'add' or 'remove'.
 * @param {string|null} counterpartAttName - Explicit counterpart association attribute name.
 */
export function syncCounterpartAssociation(counterpartName, counterpartRowId, myEntityName, myRowId, action, counterpartAttName) {
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) return;

  const counterpartCols = Object.keys(counterpartJson.columns);

  let assocColIdx = -1;
  if (counterpartAttName) {
    assocColIdx = counterpartCols.indexOf(counterpartAttName);
  }
  if (assocColIdx < 0) {
    for (let i = 0; i < counterpartCols.length; i++) {
      const colVal = counterpartJson.columns[counterpartCols[i]];
      if (typeof colVal === 'object' && colVal !== null && isAssociationAtt(colVal)) {
        const cfg = getAssociationConfig(colVal);
        if (cfg && cfg.counterparts) {
          const match = cfg.counterparts.some(c =>
            (typeof c === 'string' ? c : c.counterpart_entity) === myEntityName
          );
          if (match) { assocColIdx = i; break; }
        }
      }
    }
  }
  if (assocColIdx < 0) return;

  const counterpartItems = counterpartJson.items || [];
  const targetRow = counterpartItems.find(r => String(r[0]) === String(counterpartRowId));
  if (!targetRow) return;

  let targetAssoc = targetRow[assocColIdx];
  if (!targetAssoc || !targetAssoc.pot) {
    targetAssoc = createEmptyAssociationRelation();
    targetRow[assocColIdx] = targetAssoc;
  }

  if (action === 'add') {
    const newId = getNextAssociationId(targetAssoc);
    targetAssoc.items.push([newId, myEntityName, myRowId]);
  } else if (action === 'remove') {
    targetAssoc.items = targetAssoc.items.filter(r =>
      !(String(r[1]) === myEntityName && String(r[2]) === String(myRowId))
    );
  }

  if (relationInstances && typeof relationInstances.forEach === 'function') {
    relationInstances.forEach(inst => {
      if (inst && inst.relation && inst.relation.name === counterpartName && inst.relation.items === counterpartItems) {
        renderTable(inst);
      }
    });
  }
}

/**
 * @description Notifies live field validation and dependent-lookup refresh that a
 * multi-value (many-cardinality) association changed. Single-cardinality cells
 * dispatch a bubbling `assoc-changed` from `rebuildCell()`, but multi-value editing
 * happens inside a nested relation instance whose add/remove paths never rebuild the
 * parent cell. This mirrors that signal: it dispatches the same bubbling
 * `assoc-changed` event (carrying the PARENT association column index) from the nested
 * relation's container, which sits inside the parent record dialog, so the dialog's
 * listeners re-validate and refresh dependent fields. Safe no-op outside a DOM env.
 * @param {Object} nestedSt - Nested relation instance state (its `.container` is the dispatch target).
 * @param {Object} pa - Parent association metadata (`_parentAssociation`) with `parentColIdx`.
 */
function notifyParentAssociationChanged(nestedSt, pa) {
  try {
    const targetEl = nestedSt && nestedSt.container;
    if (!targetEl || typeof targetEl.dispatchEvent !== 'function') return;
    const colIdx = pa && typeof pa.parentColIdx === 'number' ? pa.parentColIdx : -1;
    if (colIdx < 0) return;
    targetEl.dispatchEvent(new CustomEvent('assoc-changed', { bubbles: true, detail: { colIdx } }));
  } catch (_) { /* CustomEvent unavailable (non-DOM env): ignore */ }
}

/**
 * @description Handles the "Add" action from the nested association relation toolbar.
 * Reads the parent association's config to determine available counterparts.
 * If there is exactly one counterpart, proceeds directly; if multiple, shows a
 * counterpart picker dialog for the user to choose.
 * @param {Object} nestedSt - Nested relation instance state (with `_parentAssociation` metadata).
 * @param {string} mode - Selection mode: 'one' for select-one, 'many' for select-many.
 */
export function handleAssocAddFromToolbar(nestedSt, mode) {
  const pa = nestedSt._parentAssociation;
  if (!pa) return;
  const config = pa.config;
  if (!config || !config.counterparts || config.counterparts.length === 0) {
    showToast(t('relation.toast.no_counterpart'), 'error');
    return;
  }

  if (config.counterparts.length === 1) {
    performAssocAdd(nestedSt, pa, config.counterparts[0], mode);
  } else {
    showCounterpartPicker(config.counterparts, (selectedCounterpart) => {
      performAssocAdd(nestedSt, pa, selectedCounterpart, mode);
    });
  }
}

/**
 * @description Shows a modal dialog allowing the user to pick from multiple counterpart entities.
 * Renders one button per counterpart with click-to-select behavior and overlay-click-to-close.
 * Used when an association has multiple possible counterpart entities.
 * @param {Array} counterparts - Array of counterpart definitions (string or {counterpart_entity}).
 * @param {Function} onSelect - Callback invoked with the selected counterpart definition.
 */
export function showCounterpartPicker(counterparts, onSelect) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog counterpart-picker-dialog';
  dialog.style.maxWidth = '340px';
  dialog.style.minWidth = '260px';

  const listHtml = counterparts.map((cp, idx) => {
    const name = typeof cp === 'string' ? cp : cp.counterpart_entity;
    return `<button class="btn btn-outline counterpart-pick-btn" data-idx="${idx}" data-testid="button-counterpart-${name}" style="width:100%;margin-bottom:6px;text-align:left;">${name}</button>`;
  }).join('');

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${t('relation.dialog.choose_entity')}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="popup-content-body" style="padding:12px;">
      ${listHtml}
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const cleanup = () => { overlay.remove(); dialog.remove(); };

  dialog.querySelectorAll('.counterpart-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx);
      cleanup();
      onSelect(counterparts[idx]);
    });
  });

  overlay.addEventListener('click', (e) => { if (e.target === overlay) cleanup(); });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', cleanup);
}

/**
 * @description Collects all foreign keys currently associated in a nested association relation,
 * optionally filtered by counterpart entity name. Uses the source association relation
 * (via `_sourceAssocRelation`) to get the canonical data.
 * @param {Object} nestedSt - Nested relation instance state.
 * @param {string} [counterpartName] - Optional filter by counterpart entity name.
 * @returns {Set<string>} Set of foreign key strings currently associated.
 */
export function getAssociatedForeignKeys(nestedSt, counterpartName) {
  const keys = new Set();
  if (!nestedSt || !nestedSt.relation) return keys;
  const srcRelation = nestedSt.relation._sourceAssocRelation || nestedSt.relation;
  if (!srcRelation || !srcRelation.items) return keys;
  const colNames = Object.keys(srcRelation.columns);
  const entityIdx = colNames.indexOf('entity');
  const fkIdx = colNames.indexOf('foreign_key');
  if (entityIdx < 0 || fkIdx < 0) return keys;
  srcRelation.items.forEach(row => {
    const entity = row[entityIdx];
    const fk = row[fkIdx];
    if ((!counterpartName || entity === counterpartName) && fk !== null && fk !== undefined) {
      keys.add(String(fk));
    }
  });
  return keys;
}

/**
 * @description Finds the index of the ID column in a columns definition object.
 * Checks for both shorthand ('id' string) and object-form ({attribute_kind: ['id']}).
 * @param {Object} columns - Columns definition map (name → type/definition).
 * @returns {number} Index of the ID column, or -1 if not found.
 */
export function findIdColIdx(columns) {
  const colEntries = Object.entries(columns);
  return colEntries.findIndex(([name, type]) => {
    if (typeof type === 'string' && type === 'id') return true;
    if (typeof type === 'object' && type !== null) {
      const kind = type.attribute_kind;
      if (Array.isArray(kind) && kind.includes('id')) return true;
    }
    return false;
  });
}

/**
 * @description Finds counterpart record IDs that are "occupied" — i.e., already linked to a
 * different record via a cardinality_max=1 association. Used to exclude already-taken
 * counterpart records from selection dialogs (prevents violating cardinality constraints).
 * A record is considered occupied if it has an association item pointing to a different
 * entity/row than the current one.
 * @param {Object} counterpartJson - Counterpart entity JSON data.
 * @param {string} counterpartAttName - Name of the association attribute on the counterpart side.
 * @param {string} myEntityName - Current entity name.
 * @param {string} myRowId - Current row ID.
 * @returns {Set<string>} Set of counterpart record IDs that are occupied by other associations.
 */
export function getCounterpartOccupiedIds(counterpartJson, counterpartAttName, myEntityName, myRowId) {
  if (!counterpartAttName || !counterpartJson) return new Set();
  const counterpartCols = Object.keys(counterpartJson.columns);
  const assocColIdx = counterpartCols.indexOf(counterpartAttName);
  if (assocColIdx < 0) return new Set();
  const colDef = counterpartJson.columns[counterpartAttName];
  if (!colDef || typeof colDef !== 'object') return new Set();
  if (!isAssociationAtt(colDef)) return new Set();
  const cfg = getAssociationConfig(colDef);
  if (!cfg || cfg.cardinality_max !== 1) return new Set();

  const occupied = new Set();
  const idColIdx = findIdColIdx(counterpartJson.columns);
  if (idColIdx < 0) return occupied;

  (counterpartJson.items || []).forEach(row => {
    const assocVal = row[assocColIdx];
    if (!assocVal || !assocVal.items || assocVal.items.length === 0) return;
    const linkedToMe = assocVal.items.some(item =>
      String(item[1]) === String(myEntityName) && String(item[2]) === String(myRowId)
    );
    if (!linkedToMe) {
      occupied.add(String(row[idColIdx]));
    }
  });
  return occupied;
}

/**
 * @description Performs the actual association add operation for a chosen counterpart.
 * Filters out already-associated and occupied-by-others records, then opens either:
 * - 'one' mode: select-one dialog with filtered counterpart data
 * - 'many' mode: select-many dialog with multicheck
 * After selection, creates bidirectional associations and syncs the nested relation display.
 * @param {Object} nestedSt - Nested relation instance state.
 * @param {Object} pa - Parent association metadata (_parentAssociation) with parentSt, parentRowIdx, parentColIdx, config.
 * @param {Object|string} counterpartDef - Counterpart definition (string name or {counterpart_entity, counterpart_association_att}).
 * @param {string} mode - 'one' for single selection, 'many' for multi-selection.
 */
export function performAssocAdd(nestedSt, pa, counterpartDef, mode) {
  const counterpartName = typeof counterpartDef === 'string' ? counterpartDef : counterpartDef.counterpart_entity;
  const counterpartAttName = typeof counterpartDef === 'object' ? counterpartDef.counterpart_association_att : null;
  const counterpartJson = getAllEntities()[counterpartName];
  if (!counterpartJson) {
    showToast(tf('relation.toast.counterpart_not_found', {name: counterpartName}), 'error');
    return;
  }

  const parentSt = pa.parentSt;
  const parentRowIdx = pa.parentRowIdx;
  const parentColIdx = pa.parentColIdx;
  // For brand-new records still being created the row is not yet in
  // parentSt.relation.items (parentRowIdx === -1), so fall back to the live
  // `parentRow` reference threaded through the parent-association metadata.
  const parentRow = (parentRowIdx >= 0 ? parentSt.relation.items[parentRowIdx] : null) || pa.parentRow;
  const myEntityName = parentSt.relation.name || '';
  const myRowId = String(parentRow[0]);

  const alreadyAssociated = getAssociatedForeignKeys(nestedSt, counterpartName);
  const occupiedByOthers = getCounterpartOccupiedIds(counterpartJson, counterpartAttName, myEntityName, myRowId);

  if (mode === 'one') {
    const filteredJson = JSON.parse(JSON.stringify(counterpartJson));
    const idColIdx = findIdColIdx(filteredJson.columns);
    if (idColIdx >= 0) {
      filteredJson.items = filteredJson.items.filter(row => {
        const rowId = String(row[idColIdx]);
        if (alreadyAssociated.has(rowId)) return false;
        if (occupiedByOthers.has(rowId)) return false;
        return true;
      });
    }
    openSelectOneDialog(nestedSt, {
      relationData: filteredJson,
      title: tf('relation.dialog.associate_from', {name: counterpartName, count: filteredJson.items.length}),
      excludeIds: getHierarchyParentExcludeIds(parentSt, parentColIdx, parentRow),
      onSelect: (selectedId) => {
        if (selectedId !== null && selectedId !== undefined) {
          if (!guardAssocHierarchyCycle(parentSt, parentColIdx, parentRow, String(selectedId))) return;
          if (!guardAssocIsACycle(parentSt, parentColIdx, counterpartName)) return;
          addAssociationBidirectional(parentRowIdx, parentColIdx, counterpartName, String(selectedId), counterpartAttName, parentSt, parentRow);
          syncAssociationDisplay(nestedSt);
          renderTable(nestedSt);
          notifyParentAssociationChanged(nestedSt, pa);
        }
      }
    });
  } else {
    const filteredJson = JSON.parse(JSON.stringify(counterpartJson));
    const idColIdx = findIdColIdx(filteredJson.columns);
    if (idColIdx >= 0 && occupiedByOthers.size > 0) {
      filteredJson.items = filteredJson.items.filter(row => {
        const rowId = String(row[idColIdx]);
        if (occupiedByOthers.has(rowId)) return false;
        return true;
      });
    }
    openAssocSelectManyDialog(filteredJson, counterpartName, alreadyAssociated, (newSelectedIds) => {
      rebuildAssociations(nestedSt, pa, counterpartName, counterpartAttName, newSelectedIds);
    });
  }
}

/**
 * @description Reconciles the current association state with a new set of selected IDs from
 * a select-many dialog. Computes diffs (items to add vs remove), processes removals first
 * then additions, syncs counterparts bidirectionally for each change, and shows a summary toast.
 * Re-renders both parent and nested tables after all changes.
 * @param {Object} nestedSt - Nested relation instance state.
 * @param {Object} pa - Parent association metadata.
 * @param {string} counterpartName - Counterpart entity name.
 * @param {string|null} counterpartAttName - Counterpart association attribute name.
 * @param {Array<string>} newSelectedIds - Complete set of IDs that should be associated after the operation.
 */
export function rebuildAssociations(nestedSt, pa, counterpartName, counterpartAttName, newSelectedIds) {
  const parentSt = pa.parentSt;
  const parentRowIdx = pa.parentRowIdx;
  const parentColIdx = pa.parentColIdx;
  // For brand-new records still being created the row is not yet in
  // parentSt.relation.items (parentRowIdx === -1), so fall back to the live
  // `parentRow` reference threaded through the parent-association metadata.
  const parentRow = (parentRowIdx >= 0 ? parentSt.relation.items[parentRowIdx] : null) || pa.parentRow;

  // Mirror the single-select cyclic-parent guard for bulk (mode='many')
  // selections: drop any chosen id that would make the parent row its own
  // ancestor/descendant. Each rejected id raises the same error toast, while
  // the remaining valid ids still commit. For non-hierarchy columns the guard
  // is a no-op, so this leaves ordinary multi-select associations untouched.
  newSelectedIds = newSelectedIds.filter(
    id => guardAssocHierarchyCycle(parentSt, parentColIdx, parentRow, String(id))
  );

  // Mirror the single-select is_a cyclic-parent guard for bulk selections. The
  // is_a parent is the counterpart entity, so the check is per-counterpart (not
  // per-id): if linking to it would close an inheritance loop, drop every chosen
  // id and surface the cycle error once. For non-is_a columns this is a no-op.
  if (newSelectedIds.length && !guardAssocIsACycle(parentSt, parentColIdx, counterpartName)) {
    newSelectedIds = [];
  }

  let assocRelation = parentRow[parentColIdx];
  if (!assocRelation || !assocRelation.pot) {
    assocRelation = createEmptyAssociationRelation();
    parentRow[parentColIdx] = assocRelation;
  }

  // Unsaved rows (new-record creation) have no real id yet, so their
  // counterparts can't be synced and ops can't be logged against a server id.
  // Mirror addAssociationBidirectional: skip those side effects until save.
  const isUnsavedRow = isTemplateMode(parentSt) || !parentSt.relation.items.includes(parentRow);

  const newSet = new Set(newSelectedIds.map(String));
  const oldItems = assocRelation.items.filter(row => getAssociationEntity(row, assocRelation) === counterpartName);
  const oldFks = new Set(oldItems.map(row => String(getAssociationForeignKey(row, assocRelation))));
  const myEntityName = parentSt.relation.name || '';
  const myRowId = String(parentRow[0]);

  const toRemove = [];
  oldItems.forEach(row => {
    if (!newSet.has(String(getAssociationForeignKey(row, assocRelation)))) {
      toRemove.push(row);
    }
  });
  toRemove.forEach(row => {
    const idx = assocRelation.items.indexOf(row);
    if (idx >= 0) {
      const removedFk = getAssociationForeignKey(row, assocRelation);
      assocRelation.items.splice(idx, 1);
      if (!isUnsavedRow) {
        syncCounterpartAssociation(counterpartName, removedFk, myEntityName, myRowId, 'remove', counterpartAttName);
        logOperation(parentSt, {
          op: 'association_remove',
          id: myRowId,
          column: parentSt.columnNames[parentColIdx],
          counterpart: counterpartName,
          counterpartId: removedFk
        });
      }
    }
  });

  const toAdd = [];
  newSelectedIds.forEach(id => {
    if (!oldFks.has(String(id))) {
      toAdd.push(String(id));
    }
  });
  toAdd.forEach(fk => {
    const newId = getNextAssociationId(assocRelation);
    assocRelation.items.push([newId, counterpartName, fk]);
    if (!isUnsavedRow) {
      syncCounterpartAssociation(counterpartName, fk, myEntityName, myRowId, 'add', counterpartAttName);
      logOperation(parentSt, {
        op: 'association_add',
        id: myRowId,
        column: parentSt.columnNames[parentColIdx],
        counterpart: counterpartName,
        counterpartId: fk
      });
    }
  });

  if (toRemove.length > 0 || toAdd.length > 0) {
    renderTable(parentSt);
    updateJsonOutput(parentSt);
    syncAssociationDisplay(nestedSt);
    renderTable(nestedSt);
    notifyParentAssociationChanged(nestedSt, pa);
    if (toRemove.length > 0 && toAdd.length > 0) {
      showToast(tf('relation.toast.assoc_updated', {added: toAdd.length, removed: toRemove.length}), 'success');
    } else if (toAdd.length > 0) {
      showToast(tf('relation.toast.assoc_updated', {added: toAdd.length, removed: 0}), 'success');
    } else {
      showToast(tf('relation.toast.assoc_updated', {added: 0, removed: toRemove.length}), 'success');
    }
  }
}

/**
 * @description Opens a select-many dialog for bulk association management. Clones the counterpart
 * relation with multicheck enabled, pre-selects already-associated rows, and presents a
 * dialog with search, confirm, and close buttons. On confirm, collects all selected row IDs
 * and passes them to `onDone`. Properly cleans up the relation instance on close.
 * Note: Dialog strings are currently hardcoded in Portuguese — potential i18n issue.
 * @param {Object} counterpartJson - Counterpart entity JSON data.
 * @param {string} counterpartName - Counterpart entity name (used in dialog title).
 * @param {Set<string>} alreadyAssociated - Set of IDs already associated (pre-selected).
 * @param {Function} onDone - Callback invoked with array of selected IDs on confirm.
 */
export function openAssocSelectManyDialog(counterpartJson, counterpartName, alreadyAssociated, onDone) {
  const relCopy = cloneRelationForSelection({ relation: counterpartJson }, false, { show_multicheck: true });
  const dialogId = `assoc-select-many-${Date.now()}`;

  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.id = `${dialogId}-overlay`;

  const dialog = document.createElement('div');
  dialog.className = 'nested-relation-dialog selection-dialog';
  dialog.id = dialogId;

  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>Associar Vários de ${escapeHtml(counterpartName)} (${relCopy.items.length} registos)</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    ${selectionSearchHtml()}
    <div class="popup-content-body">
      <div class="selection-relation-container" id="${dialogId}-builder"></div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-primary confirm-assoc-selection">Confirmar</button>
      <button class="btn btn-outline close-selection">Fechar</button>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(dialog);

  const builderContainer = document.getElementById(`${dialogId}-builder`);
  const instanceSt = initRelationInstance(builderContainer, relCopy, { showJsonEditor: false, isNested: true });
  setupSelectionSearch(dialog, instanceSt);

  if (alreadyAssociated && alreadyAssociated.size > 0) {
    const idColIdx = _deps.getIdColumnIndex ? _deps.getIdColumnIndex(instanceSt) : -1;
    if (idColIdx >= 0) {
      instanceSt.relation.items.forEach((row, rowIdx) => {
        if (alreadyAssociated.has(String(row[idColIdx]))) {
          getSelectedRows(instanceSt).add(rowIdx);
        }
      });
      renderTable(instanceSt);
    }
  }

  const cleanup = () => {
    if (instanceSt) {
      relationInstances.delete(instanceSt.uid);
      unregisterRelation(instanceSt.uid);
    }
    overlay.remove();
    dialog.remove();
  };

  const confirmAndClose = () => {
    const selected = getSelectedRows(instanceSt);
    const ids = [];
    if (selected && selected.size > 0) {
      selected.forEach(rowIdx => {
        const id = getSelectionRowId(instanceSt, rowIdx);
        if (id !== null && id !== undefined) ids.push(id);
      });
    }
    cleanup();
    onDone(ids);
  };

  dialog.querySelector('.confirm-assoc-selection').addEventListener('click', confirmAndClose);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) { cleanup(); } });
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => { cleanup(); });
  dialog.querySelector('.close-selection').addEventListener('click', () => { cleanup(); });
}
