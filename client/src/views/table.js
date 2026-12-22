import { columnSample } from '../core/column-commands.js';
import { scaleRules } from '../core/conditional-format.js';
import { filterTags } from '../ui/column-preview.js';
/**
   * @file views/table.js — Main table view renderer for the Relation Builder.
   *
   * Extracted from the Relation Builder entry module. Pure/importable helpers are
   * imported directly; host-owned helpers that live in relation-builder.js
   * (DOM lookup, pagination, event wiring, etc.) are supplied via setTableDeps.
   */

  import { ownedElement } from './view-scope.js';
  import { getAttDisplayName, getI18nText, translateKind } from '../core/attribute-display.js';
  import { formatAuditDisplay, getAuditColumnIndices, hasAnyAuditColumns, isAuditAtt } from '../core/audit.js';
  import { getActiveKind, getAtt, hasNewFastEligibleAttributes } from '../core/column-introspection.js';
  import { CONTAINER_KINDS, DEFAULT_REL_OPTIONS } from '../core/constants.js';
  import { getDerivedConfig, isDerivedAtt } from '../core/derived.js';
  import { applyFilters, applyQuickSearch } from '../core/filtering.js';
  import { buildChildrenCountMap, buildHierarchyPath, computeHierarchyChildsColumn, countAllDescendants, countDirectChildren, HIERARCHY_PYRAMID_ICON_SVG, isHierarchyLeaf } from '../core/hierarchy.js';
  import { getLookupConfig, isLookupAtt, resolveLookupColumnDef, resolveLookupPath } from '../core/lookups.js';
  import { applyRbacEnforcement } from '../core/rbac.js';
  import { applySorting } from '../core/sorting.js';
  import { activateOnKeyboard } from '../core/utils.js';
  import { getBinningConfig, getCurrentHierarchyValue, getFilters, getFormatting, getGroupByColumns, getHighlightedRow, getManualResizeHeight, getPageSize, getQuickSearchText, getSelectedColumns, getSelectedRows, getShowAllDescendants, getSortCriteria, getSortedIndices, setCurrentHierarchyValue, setCurrentPage, state } from '../core/state.js';
  import { isTemplateMode, persistTemplates, renderTemplateTopBar, syncItemsForMode } from '../core/templates.js';
  import { createInputForType } from '../ui/cell-editors.js';
  import { initColorEditorsInContainer } from '../ui/row-operations.js';

  let _deps = {};
  export function setTableDeps(deps) { _deps = deps || {}; }
  function appendDerivedCellInput(...a) { return _deps.appendDerivedCellInput(...a); }
function applyConditionalFormatting(...a) { return _deps.applyConditionalFormatting(...a); }
function attachTableEventListeners(...a) { return _deps.attachTableEventListeners(...a); }
function el(...a) { return _deps.el(...a); }
function getColumnWidth(...a) { return _deps.getColumnWidth(...a); }
function getCurrentPageIndices(...a) { return _deps.getCurrentPageIndices(...a); }
function getSortIndicator(...a) { return _deps.getSortIndicator(...a); }
function getVisibleColumnIndices(...a) { return _deps.getVisibleColumnIndices(...a); }
function renderGroupByPanel(...a) { return _deps.renderGroupByPanel(...a); }
function renderPagination(...a) { return _deps.renderPagination(...a); }
function reorderRowByDragDrop(...a) { return _deps.reorderRowByDragDrop(...a); }
function setupResizeHandle(...a) { return _deps.setupResizeHandle(...a); }
function shouldShowHierarchy(...a) { return _deps.shouldShowHierarchy(...a); }
function syncFooterColumnWidths(...a) { return _deps.syncFooterColumnWidths(...a); }
function updateHeaderCheckbox(...a) { return _deps.updateHeaderCheckbox(...a); }

  /**
   * Summarizes row-level lookup resolution failures across an entire column.
   *
   * Walks every row in the relation, calls resolveLookupPath, and counts the
   * failures that the cell renderer would surface as broken (severity 'error' or
   * 'warning'); info-level outcomes such as "no related record selected" are not
   * counted. Failures are bucketed by cause so the header tooltip can summarize
   * them: 'target_deleted' (referenced record not found) vs 'misconfigured'
   * (path/config-level problem).
   *
   * @param {Object} st - Relation state object.
   * @param {string} path - Dot-separated lookup path.
   * @returns {{ total:number, deleted:number, misconfigured:number }}
   */
  function summarizeLookupErrors(st, path) {
    const result = { total: 0, deleted: 0, misconfigured: 0 };
    if (!path || !st.relation || !Array.isArray(st.relation.items)) return result;
    const items = st.relation.items;
    for (let r = 0; r < items.length; r++) {
      const resolved = resolveLookupPath(st, r, path);
      const err = resolved && resolved.error;
      if (!err) continue;
      if (err.severity !== 'error' && err.severity !== 'warning') continue;
      result.total++;
      if (err.code === 'lookup_resolve_target_deleted') result.deleted++;
      else result.misconfigured++;
    }
    return result;
  }

  /**
   * Returns the row indices whose lookup reference fails to resolve at the
   * 'error' or 'warning' severity for a given column path — the same rows the
   * header badge counts via {@link summarizeLookupErrors}. Used to drive the
   * "click the badge to filter to broken rows" interaction.
   *
   * @param {Object} st - Relation state object.
   * @param {string} path - Dot-separated lookup path.
   * @returns {number[]} Array of broken row indices (in st.relation.items order).
   */
  export function getLookupErrorRowIndices(st, path) {
    const indices = [];
    if (!path || !st.relation || !Array.isArray(st.relation.items)) return indices;
    const items = st.relation.items;
    for (let r = 0; r < items.length; r++) {
      const resolved = resolveLookupPath(st, r, path);
      const err = resolved && resolved.error;
      if (!err) continue;
      if (err.severity !== 'error' && err.severity !== 'warning') continue;
      indices.push(r);
    }
    return indices;
  }

  export function renderTable(st = state) {
  try {
  syncItemsForMode(st);

  // Persist template row edits: in template mode `st.relation.items` is reference-
  // swapped to point at the active template's row array, so any add/edit/delete that
  // triggers a re-render is captured here and survives a reload.
  if (isTemplateMode(st)) persistTemplates();

  // Update group-by panel
  renderGroupByPanel(st);
  
  // Get container - from instance container or global DOM. The Spreadsheet view
  // reuses this exact grid machinery (sort/filter/group/resize/footer), so it
  // points renderTable at its own container + flags the table as a spreadsheet
  // via st._gridRenderOpts; everything spreadsheet-specific (column letters, A1/
  // L#C# addresses, row numbers in sort order, formula bar, range selection) is
  // layered on as DOM decoration afterwards by views/spreadsheet.js.
  const gridOpts = st._gridRenderOpts || null;
  const containerSelector = (gridOpts && gridOpts.containerSelector) || '.relation-table-container';
  const container = st.container
    ? ownedElement(st.container, containerSelector)
    : el(containerSelector);
  
  if (!container) return;
  container.innerHTML = '';

  if (isTemplateMode(st)) {
    renderTemplateTopBar(st);
  }
  
  if (!st.relation || !st.relation.columns || !st.relation.items) {
    container.innerHTML += '<p class="text-muted-foreground">No data to display</p>';
    return;
  }
  
  if (st.rel_options.show_hierarchy && st.rel_options.hierarchy_childs_column) {
    computeHierarchyChildsColumn(st);
  }
  
  // Apply filters and sorting
  applyFilters(st);
  applySorting(st);
  
  applyRbacEnforcement(st);
  if (Object.keys(getFilters(st)).length) container.appendChild(filterTags(st,t));
  for (const [col,rules] of Object.entries(getFormatting(st))) {
    if (!rules?.[0]?.dynamicScale && !rules?._colorScale && !rules?._iconSet) continue;
    const refreshed = scaleRules(columnSample(st,Number(col)),rules.map(r=>r.style));
    if (rules._iconSet) refreshed._iconSet = rules._iconSet;
    getFormatting(st)[col] = refreshed;
  }
  const pageIndices = getCurrentPageIndices(st);
  const matchingIndices = getSortedIndices(st);
  const hasQuickSearch = Boolean(getQuickSearchText(st));
  
  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'relation-table-wrapper';
  
  const table = document.createElement('table');
  table.className = 'relation-table';
  if (gridOpts && gridOpts.spreadsheet) {
    table.classList.add('spreadsheet-table');
  }
  if (!st.rel_options.editable) {
    table.classList.add('relation-table-readonly');
  }
  
  // Header
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  
  // Selection checkbox column
  const selectTh = document.createElement('th');
  selectTh.className = 'relation-th-select' + (st.rel_options.show_multicheck ? '' : ' hidden');
  selectTh.innerHTML = `<input type="checkbox" class="select-all-checkbox" />`;
  headerRow.appendChild(selectTh);
  
  // Operations column header (position 2)
  const opsTh = document.createElement('th');
  opsTh.className = 'relation-th-ops';
  opsTh.textContent = '';
  headerRow.appendChild(opsTh);
  
  // Index column
  const indexTh = document.createElement('th');
  indexTh.textContent = '#';
  indexTh.className = 'relation-th-index' + (st.rel_options.show_natural_order ? '' : ' hidden');
  headerRow.appendChild(indexTh);
  
  // Data columns (use columns_visible order, skip grouped columns, audit columns, and container-kind columns)
  const visibleColIndices = getVisibleColumnIndices(st).filter(idx => {
    const colAtt = getAtt(st, idx);
    if (isAuditAtt(colAtt)) return false;
    if (colAtt && Array.isArray(colAtt.attribute_kind)) {
      const activeKind = getActiveKind(colAtt);
      if (CONTAINER_KINDS.includes(activeKind)) return false;
    }
    return true;
  });
  const auditIndices = getAuditColumnIndices(st);
  const showAuditCol = hasAnyAuditColumns(st);
  visibleColIndices.forEach((idx) => {
    if (getGroupByColumns(st).includes(idx)) return;
    const att = getAtt(st, idx);
    const name = att ? getAttDisplayName(st, idx) : st.columnNames[idx];
    const th = document.createElement('th');
    const type = st.columnTypes[idx];
    const isHiddenId = type === 'id' && !st.rel_options.show_id;
    const isHiddenAtt = att && att.visible === false;
    th.className = 'relation-th-sortable' + (isHiddenId || isHiddenAtt ? ' hidden' : '');
    if (att) {
      if (att.class && att.class.length) att.class.forEach(c => th.classList.add(c));
    }
    const colWidth = getColumnWidth(st, idx);
    if (colWidth > 0) {
      th.style.width = colWidth + 'px';
      th.style.minWidth = colWidth + 'px';
      th.style.maxWidth = colWidth + 'px';
    }
    th.dataset.col = idx;
    const sortIndicator = getSortIndicator(idx, st);
    const filterActive = getFilters(st)[idx] ? ' filter-active' : '';
    const colSelected = getSelectedColumns(st).has(idx) ? ' col-selected' : '';
    const filterIcon = getFilters(st)[idx] ? `<span class="filter-icon" data-col="${idx}" role="button" tabindex="0" title="${t('relation.filter.active')}">⧩</span>` : '';
    const showColumnKind = st.rel_options.show_column_kind !== false;
    
    // Check for color scale legend
    const formatting = getFormatting(st)[idx];
    let colorScaleLegend = '';
    if (formatting && formatting._colorScale) {
      const cs = formatting._colorScale;
      const gradientColors = cs.colors.join(', ');
      const minFormatted = typeof cs.min === 'number' ? cs.min.toFixed(1) : cs.min;
      const maxFormatted = typeof cs.max === 'number' ? cs.max.toFixed(1) : cs.max;
      colorScaleLegend = `
        <div class="color-scale-legend">
          <span class="color-scale-min">${minFormatted}</span>
          <div class="color-scale-gradient" style="background: linear-gradient(to right, ${gradientColors});"></div>
          <span class="color-scale-max">${maxFormatted}</span>
        </div>
      `;
    }
    
    // Check for bin info badge
    const binConfig = getBinningConfig(st, idx);
    const binInfoBadge = binConfig ? `<span class="bin-info-badge" data-col="${idx}" role="button" tabindex="0" title="${t('relation.hierarchy.bin_intervals')}">ⓘ</span>` : '';

    // Schema validation badge: surface init-time configuration errors on the column header
    const colSchemaErrors = (st.schemaErrorsByColumn && st.schemaErrorsByColumn[st.columnNames[idx]]) || [];
    let schemaErrorBadge = '';
    if (colSchemaErrors.length > 0) {
      const msgs = colSchemaErrors.map(e => (e.messageKey ? tf(e.messageKey, e.params) : e.message) || e.message).join('\n');
      schemaErrorBadge = `<span class="schema-error-badge" data-col="${idx}" title="${msgs.replace(/"/g, '&quot;')}">⚠</span>`;
    }
    
    let displayType = att ? getActiveKind(att) : type;
    let lookupErrorBadge = '';
    if (type === 'lookup' && isLookupAtt(att)) {
      const lookupCfg = getLookupConfig(att);
      const resolvedCol = resolveLookupColumnDef(st, lookupCfg.path);
      if (resolvedCol.targetType) {
        displayType = 'lookup:' + resolvedCol.targetType;
      }
      // Header summary of row-level resolution failures (e.g. referenced record deleted),
      // complementing the per-cell indicators so widespread breakage is noticeable.
      const lookupErrors = summarizeLookupErrors(st, lookupCfg.path);
      if (lookupErrors.total > 0) {
        const lines = [tf('relation.lookup.header_broken_count', { count: lookupErrors.total })];
        if (lookupErrors.deleted > 0) lines.push(tf('relation.lookup.header_cause_target_deleted', { count: lookupErrors.deleted }));
        if (lookupErrors.misconfigured > 0) lines.push(tf('relation.lookup.header_cause_misconfigured', { count: lookupErrors.misconfigured }));
        // The badge is clickable: it filters the table down to just the broken
        // rows (and clears the filter when clicked again).
        const activeFilter = getFilters(st)[idx];
        const isActive = !!(activeFilter && activeFilter._lookupError);
        lines.push(t(isActive ? 'relation.lookup.header_click_to_clear' : 'relation.lookup.header_click_to_filter'));
        const title = lines.join('\n');
        const activeClass = isActive ? ' lookup-error-badge-active' : '';
        lookupErrorBadge = `<span class="lookup-error-badge${activeClass}" data-col="${idx}" data-testid="badge-lookup-errors-${idx}" role="button" tabindex="0" title="${title.replace(/"/g, '&quot;')}">⚠ ${lookupErrors.total}</span>`;
      }
    }
    if (type === 'derived' && isDerivedAtt(att)) {
      const dcfg = getDerivedConfig(att);
      displayType = 'derived:' + (dcfg.type || 'string');
    }
    const labelPrefix = att ? getI18nText(att.label_prefix) : '';
    const labelSuffix = att ? getI18nText(att.label_suffix) : '';
    const showLabel = att ? att.show_label !== false : true;
    const headerName = showLabel ? `${labelPrefix}${name}${labelSuffix}` : '';
    const attDescription = att && att.show_description !== false && att.description ? getI18nText(att.description) : '';
    const colNameTitleAttr = attDescription ? ` title="${attDescription.replace(/"/g, '&quot;')}"` : '';
    th.innerHTML = `
      <div class="relation-th-content${filterActive}${colSelected}">
        <span class="relation-col-name"${colNameTitleAttr}>${headerName}${binInfoBadge}${schemaErrorBadge}${lookupErrorBadge}${sortIndicator}${filterIcon}</span>
        ${showColumnKind ? `<span class="relation-col-type">${translateKind(displayType).toUpperCase()}</span>` : ''}
        ${colorScaleLegend}
      </div>
    `;
    const columnOptionsButton = document.createElement('button');
    columnOptionsButton.type = 'button';
    columnOptionsButton.className = 'column-menu-trigger';
    columnOptionsButton.dataset.col = idx;
    columnOptionsButton.dataset.testid = `button-column-options-${idx}`;
    columnOptionsButton.setAttribute('aria-label', tf('relation.colmenu.options_for', { column: name }));
    columnOptionsButton.setAttribute('aria-haspopup', 'dialog');
    columnOptionsButton.setAttribute('aria-expanded', 'false');
    columnOptionsButton.title = tf('relation.colmenu.options_for', { column: name });
    columnOptionsButton.textContent = '⋮';
    th.querySelector('.relation-th-content')?.appendChild(columnOptionsButton);
    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'col-resize-handle';
    resizeHandle.dataset.col = idx;
    th.appendChild(resizeHandle);
    th.style.position = 'relative';
    headerRow.appendChild(th);
  });
  
  if (showAuditCol) {
    const auditTh = document.createElement('th');
    auditTh.className = 'relation-th-audit';
    headerRow.appendChild(auditTh);
  }
  
  // --- Hierarchy: Breadcrumb row + Parent data row ---
  const showHierarchy = shouldShowHierarchy(st);
  const currentHierarchyVal = getCurrentHierarchyValue(st);
  const hierarchyRootVal = st.rel_options.hierarchy_root_value ?? '';
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  let parentItem = null;
  let parentItemIdx = -1;
  if (currentHierarchyVal !== '' && idColIdx >= 0) {
    for (let i = 0; i < st.relation.items.length; i++) {
      const itemId = st.relation.items[i][idColIdx];
      if (itemId !== null && itemId !== undefined && String(itemId) === String(currentHierarchyVal)) {
        parentItem = st.relation.items[i];
        parentItemIdx = i;
        break;
      }
    }
  }
  const upButtonDisabled = currentHierarchyVal === '' || currentHierarchyVal === hierarchyRootVal;
  const visibleDataCols = visibleColIndices.filter(idx => !getGroupByColumns(st).includes(idx));
  const hiddenIdCount = visibleDataCols.filter(idx => st.columnTypes[idx] === 'id' && !st.rel_options.show_id).length;

  // Row 1: Breadcrumb navigation bar (full-width, above everything)
  const breadcrumbRow = document.createElement('tr');
  breadcrumbRow.className = 'hierarchy-breadcrumb-row' + (showHierarchy ? '' : ' hidden');
  const totalColspan = (st.rel_options.show_multicheck ? 1 : 0) + 1 + (st.rel_options.show_natural_order ? 1 : 0) + visibleDataCols.length - hiddenIdCount + (showAuditCol ? 1 : 0);
  const breadcrumbTh = document.createElement('th');
  breadcrumbTh.className = 'hierarchy-breadcrumb-cell';
  breadcrumbTh.colSpan = totalColspan;
  const breadcrumbContainer = document.createElement('div');
  breadcrumbContainer.className = 'hierarchy-breadcrumb-bar';
  breadcrumbContainer.dataset.testid = 'hierarchy-breadcrumb';
  const hierIndicator = document.createElement('span');
  hierIndicator.className = 'hierarchy-indicator';
  hierIndicator.innerHTML = HIERARCHY_PYRAMID_ICON_SVG;
  const hierIndicatorLabel = document.createElement('span');
  hierIndicatorLabel.textContent = t('relation.hierarchy.indicator_label');
  hierIndicator.appendChild(hierIndicatorLabel);
  breadcrumbContainer.appendChild(hierIndicator);
  const hierPath = buildHierarchyPath(st);
  hierPath.forEach((segment, segIdx) => {
    if (segIdx > 0) {
      const sep = document.createElement('span');
      sep.className = 'hierarchy-breadcrumb-sep';
      sep.textContent = ' > ';
      breadcrumbContainer.appendChild(sep);
    }
    const segSpan = document.createElement('span');
    segSpan.className = 'hierarchy-breadcrumb-segment' + (segIdx === hierPath.length - 1 ? ' active' : '');
    segSpan.dataset.testid = 'breadcrumb-segment-' + segIdx;
    const direct = countDirectChildren(st, segment.value);
    const total = countAllDescendants(st, segment.value);
    segSpan.textContent = segment.label + ' ' + direct + '>' + total;
    segSpan.title = tf('relation.hierarchy.direct_children_total', {label: segment.label, direct: direct, total: total});
    segSpan.style.cursor = 'pointer';
    segSpan.addEventListener('click', () => {
      setCurrentHierarchyValue(st, segment.value);
      setCurrentPage(st, 1);
      renderTable(st);
    });
    breadcrumbContainer.appendChild(segSpan);
  });
  const infoBadge = document.createElement('span');
  infoBadge.className = 'info-badge hierarchy-info-badge';
  infoBadge.textContent = 'ⓘ';
  infoBadge.style.cursor = 'pointer';
  infoBadge.setAttribute('role', 'button');
  infoBadge.setAttribute('tabindex', '0');
  infoBadge.dataset.testid = 'hierarchy-info-badge';
  const openHierarchyHelp = (e) => {
    e.stopPropagation();
    const existing = document.querySelector('.hierarchy-help-overlay');
    if (existing) existing.remove();
    const overlay = document.createElement('div');
    overlay.className = 'hierarchy-help-overlay';
    const dialog = document.createElement('div');
    dialog.className = 'hierarchy-help-dialog';
    dialog.innerHTML = `
      <h3>${t('relation.hierarchy.title')}</h3>
      <div class="hierarchy-help-section">
        <div class="hierarchy-help-item">
          <span class="hierarchy-help-icon">🗂️</span>
          <div>
            <strong>${t('relation.hierarchy.what_is')}</strong>
            <p>${t('relation.hierarchy.what_is_desc')}</p>
          </div>
        </div>
        <div class="hierarchy-help-item">
          <span class="hierarchy-help-icon">📍</span>
          <div>
            <strong>${t('relation.hierarchy.breadcrumbs')}</strong>
            <p>${t('relation.hierarchy.breadcrumbs_desc')}</p>
          </div>
        </div>
        <div class="hierarchy-help-item">
          <span class="hierarchy-help-icon">⬇️</span>
          <div>
            <strong>${t('relation.hierarchy.drilling_down')}</strong>
            <p>${t('relation.hierarchy.drilling_down_desc')}</p>
          </div>
        </div>
        <div class="hierarchy-help-item">
          <span class="hierarchy-help-icon">⬆️</span>
          <div>
            <strong>${t('relation.hierarchy.going_up')}</strong>
            <p>${t('relation.hierarchy.going_up_desc')}</p>
          </div>
        </div>
        <div class="hierarchy-help-item">
          <span class="hierarchy-help-icon">👁️</span>
          <div>
            <strong>${t('relation.hierarchy.show_all')}</strong>
            <p>${t('relation.hierarchy.show_all_desc')}</p>
          </div>
        </div>
      </div>
      <button class="btn-close-dialog" data-testid="hierarchy-help-close">${t('relation.hierarchy.got_it')}</button>
    `;
    overlay.appendChild(dialog);
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) overlay.remove();
    });
    dialog.querySelector('.btn-close-dialog').addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);
  };
  infoBadge.addEventListener('click', openHierarchyHelp);
  activateOnKeyboard(infoBadge, openHierarchyHelp);
  breadcrumbContainer.appendChild(infoBadge);
  const showAllLabel = document.createElement('label');
  showAllLabel.className = 'hierarchy-show-all-label';
  const showAllCb = document.createElement('input');
  showAllCb.type = 'checkbox';
  showAllCb.checked = getShowAllDescendants(st);
  showAllCb.className = 'hierarchy-show-all-checkbox';
  showAllCb.dataset.testid = 'checkbox-show-all-descendants';
  showAllLabel.appendChild(showAllCb);
  const showAllText = document.createElement('span');
  showAllText.textContent = ' ' + t('relation.hierarchy.show_all_descendants');
  showAllLabel.appendChild(showAllText);
  breadcrumbContainer.appendChild(showAllLabel);
  breadcrumbTh.appendChild(breadcrumbContainer);
  breadcrumbRow.appendChild(breadcrumbTh);
  thead.appendChild(breadcrumbRow);

  // Row 2: Parent data row (up button + parent record values aligned with table columns)
  const isAtRoot = currentHierarchyVal === '' || currentHierarchyVal === hierarchyRootVal;
  const showParentRow = showHierarchy && !isAtRoot;
  const parentRow = document.createElement('tr');
  parentRow.className = 'relation-parent-row' + (showParentRow ? '' : ' hidden');

  const parentSelectTh = document.createElement('th');
  parentSelectTh.className = 'relation-th-parent' + (st.rel_options.show_multicheck ? '' : ' hidden');
  parentRow.appendChild(parentSelectTh);

  const parentOpsTh = document.createElement('th');
  parentOpsTh.className = 'relation-th-parent';
  const btnParentUp = document.createElement('button');
  btnParentUp.className = 'btn-parent-up' + (upButtonDisabled ? ' disabled' : '');
  btnParentUp.title = upButtonDisabled ? t('relation.hierarchy.at_root') : t('relation.hierarchy.move_up');
  btnParentUp.textContent = '↑';
  btnParentUp.dataset.testid = 'button-parent-up';
  btnParentUp.disabled = upButtonDisabled;
  parentOpsTh.appendChild(btnParentUp);
  parentRow.appendChild(parentOpsTh);

  const parentIndexTh = document.createElement('th');
  parentIndexTh.className = 'relation-th-parent' + (st.rel_options.show_natural_order ? '' : ' hidden');
  if (parentItem && parentItemIdx >= 0) {
    parentIndexTh.textContent = parentItemIdx + 1;
  }
  parentRow.appendChild(parentIndexTh);

  visibleDataCols.forEach((colIdx) => {
    if (getGroupByColumns(st).includes(colIdx)) return;
    const th = document.createElement('th');
    th.className = 'relation-th-parent relation-th-parent-data';
    const type = st.columnTypes[colIdx];
    const colAtt = getAtt(st, colIdx);
    const isHiddenId = type === 'id' && !st.rel_options.show_id;
    const isHiddenAtt = colAtt && colAtt.visible === false;
    if (isHiddenId || isHiddenAtt) th.classList.add('hidden');
    const colWidth = getColumnWidth(st, colIdx);
    if (colWidth > 0) {
      th.style.width = colWidth + 'px';
      th.style.minWidth = colWidth + 'px';
      th.style.maxWidth = colWidth + 'px';
      th.style.overflow = 'hidden';
      th.style.textOverflow = 'ellipsis';
    }
    if (parentItem) {
      if (!appendDerivedCellInput(th, st, parentItemIdx, colIdx, false)) {
        const value = parentItem[colIdx];
        th.appendChild(createInputForType(type, value, parentItemIdx, colIdx, false, st));
      }
    }
    parentRow.appendChild(th);
  });

  if (showAuditCol) {
    const auditParentTh = document.createElement('th');
    auditParentTh.className = 'relation-th-audit';
    if (parentItem) {
      const lines = formatAuditDisplay(parentItem, auditIndices);
      auditParentTh.innerHTML = lines.map(l => `<div class="audit-line">${l}</div>`).join('');
    }
    parentRow.appendChild(auditParentTh);
  }

  thead.appendChild(parentRow);
  thead.appendChild(headerRow);
  table.appendChild(thead);
  
  // Body
  const tbody = document.createElement('tbody');

  // Pre-compute children-count map once when hierarchy is active so we can mark
  // leaf rows (no drill-down) vs parent rows (drill-down) in a single O(n) pass.
  const hierarchyActive = shouldShowHierarchy(st);
  const childrenCountMap = hierarchyActive ? buildChildrenCountMap(st) : null;
  st._hierarchyChildrenCountMap = childrenCountMap;

  let renderedRowCount = 0;
  pageIndices.forEach((rowIdx) => {
    const virtualRow = st._advancedSearchVirtualRows && st._advancedSearchVirtualRows.get(rowIdx);
    const row = virtualRow ? virtualRow.row : st.relation.items[rowIdx];
    if (!row) return;
    const tr = document.createElement('tr');
    tr.dataset.rowIdx = rowIdx;
    if (virtualRow) {
      tr.classList.add('advanced-search-virtual-row');
      tr.dataset.virtualSource = virtualRow.relation || '';
      tr.title = tf('relation.advsearch.virtual_source', { relation: virtualRow.relation || '' });
    }

    if (hierarchyActive) {
      if (isHierarchyLeaf(st, row, childrenCountMap)) {
        tr.classList.add('hierarchy-leaf-row');
      } else {
        tr.classList.add('hierarchy-parent-row');
      }
    }

    if (getSelectedRows(st).has(rowIdx)) {
      tr.classList.add('row-selected');
    }
    if (getHighlightedRow(st) === rowIdx) {
      tr.classList.add('row-highlighted');
    }
    
    // Selection checkbox
    const selectTd = document.createElement('td');
    selectTd.className = 'relation-td-select' + (st.rel_options.show_multicheck ? '' : ' hidden');
    const selectCheckbox = document.createElement('input');
    selectCheckbox.type = 'checkbox';
    selectCheckbox.checked = getSelectedRows(st).has(rowIdx);
    selectCheckbox.dataset.rowIdx = rowIdx;
    selectCheckbox.className = 'row-select-checkbox';
    if (virtualRow) selectCheckbox.disabled = true;
    selectTd.appendChild(selectCheckbox);
    tr.appendChild(selectTd);
    
    // Drag handle for DragDrop_Order
    const orderCfg = st.rel_options.order || {};
    const dragDropEnabled = orderCfg.DragDrop_Order !== false;
    const orderColName = orderCfg.Coluna_Order || 'order';
    const orderColIdx = st.columnNames.indexOf(orderColName);
    const hasSortOrFilter = getSortCriteria(st).length > 0 || Object.keys(getFilters(st)).length > 0;
    const canDragDrop = !virtualRow && dragDropEnabled && orderColIdx >= 0 && !hasSortOrFilter;
    if (canDragDrop) {
      tr.classList.add('drag-drop-enabled');
      tr.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const rect = tr.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        tr.classList.remove('drag-over-top', 'drag-over-bottom');
        if (e.clientY < midY) {
          tr.classList.add('drag-over-top');
        } else {
          tr.classList.add('drag-over-bottom');
        }
      });
      tr.addEventListener('dragleave', () => {
        tr.classList.remove('drag-over-top', 'drag-over-bottom');
      });
      tr.addEventListener('drop', (e) => {
        e.preventDefault();
        tr.classList.remove('drag-over-top', 'drag-over-bottom');
        const fromIdx = parseInt(e.dataTransfer.getData('text/plain'), 10);
        const toIdx = rowIdx;
        if (fromIdx === toIdx) return;
        const rect = tr.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const insertBefore = e.clientY < midY;
        reorderRowByDragDrop(st, fromIdx, toIdx, insertBefore);
      });
    }

    // Operations button (position 2)
    const opsTd = document.createElement('td');
    opsTd.className = 'relation-td-ops';
    const lineOpts = st.rel_options.general_line_options || [];
    if (lineOpts.length > 0 && !virtualRow) {
      const opsContent = [];
      if (canDragDrop) {
        const handle = document.createElement('span');
        handle.className = 'drag-handle';
        handle.title = t('relation.structure.drag_to_reorder');
        handle.textContent = '☰';
        handle.draggable = true;
        handle.addEventListener('dragstart', (e) => {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(rowIdx));
          tr.classList.add('dragging');
        });
        handle.addEventListener('dragend', () => {
          tr.classList.remove('dragging');
          tbody.querySelectorAll('tr.drag-over-top, tr.drag-over-bottom').forEach(r => {
            r.classList.remove('drag-over-top', 'drag-over-bottom');
          });
        });
        opsTd.appendChild(handle);
      }
      const opsBtn = document.createElement('button');
      opsBtn.className = 'btn-row-ops';
      opsBtn.dataset.row = rowIdx;
      opsBtn.title = t('relation.rowops.row_operations');
      opsBtn.setAttribute('aria-label', t('relation.rowops.row_operations'));
      opsBtn.innerHTML = `⋮ <span class="row-ops-button-label">${t('relation.rowops.actions')}</span>`;
      opsTd.appendChild(opsBtn);
    } else if (canDragDrop) {
      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.title = t('relation.structure.drag_to_reorder');
      handle.textContent = '☰';
      handle.draggable = true;
      handle.addEventListener('dragstart', (e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(rowIdx));
        tr.classList.add('dragging');
      });
      handle.addEventListener('dragend', () => {
        tr.classList.remove('dragging');
        tbody.querySelectorAll('tr.drag-over-top, tr.drag-over-bottom').forEach(r => {
          r.classList.remove('drag-over-top', 'drag-over-bottom');
        });
      });
      opsTd.appendChild(handle);
    }
    if (virtualRow) {
      const source = document.createElement('span');
      source.className = 'advanced-search-virtual-source';
      source.textContent = tf('relation.advsearch.virtual_source_label', { relation: virtualRow.relation || '' });
      source.title = tr.title;
      opsTd.appendChild(source);
    }
    tr.appendChild(opsTd);
    
    // Index
    const indexTd = document.createElement('td');
    indexTd.textContent = rowIdx + 1;
    indexTd.className = 'relation-td-index' + (st.rel_options.show_natural_order ? '' : ' hidden');
    tr.appendChild(indexTd);
    
    // Data cells (use columns_visible order, skip grouped columns)
    visibleColIndices.forEach((colIdx) => {
      if (getGroupByColumns(st).includes(colIdx)) return;
      const td = document.createElement('td');
      td.dataset.col = colIdx;
      const type = st.columnTypes[colIdx];
      const colAtt = getAtt(st, colIdx);
      const isHiddenId = type === 'id' && !st.rel_options.show_id;
      const isHiddenAtt = colAtt && colAtt.visible === false;
      if (isHiddenId || isHiddenAtt) td.classList.add('hidden');
      if (colAtt) {
        if (colAtt.class && colAtt.class.length) colAtt.class.forEach(c => td.classList.add(c));
      }
      const colWidth = getColumnWidth(st, colIdx);
      if (colWidth > 0) {
        td.style.width = colWidth + 'px';
        td.style.minWidth = colWidth + 'px';
        td.style.maxWidth = colWidth + 'px';
        td.style.overflow = 'hidden';
        td.style.textOverflow = 'ellipsis';
      }

      if (!virtualRow && appendDerivedCellInput(td, st, rowIdx, colIdx, true)) {
        // unified derived cell (lookup or generic derived): read-only, errors shown inline
      } else {
        const value = row[colIdx];
        let cellEditable = !(gridOpts && gridOpts.spreadsheet) && !virtualRow && (colAtt && colAtt.readonly ? false : st.rel_options.editable);
        if (st.relation._virtual) {
          const vcp = st.relation._virtual.colProv && st.relation._virtual.colProv[colIdx];
          const vprov = vcp && st.relation._virtual.rowProv[rowIdx] && st.relation._virtual.rowProv[rowIdx][vcp.segmentId];
          const cellHasRecord = !!(vprov && vprov.recordId != null);
          const colEditable = !!(vcp && vcp.editable);
          if (!colEditable || !cellHasRecord) {
            cellEditable = false;
            td.classList.add('virtual-cell-readonly');
            if (vcp) td.title = t('relation.virtual.readonly_reason_' + (vcp.reason || (cellHasRecord ? 'readonly' : 'no_record'))) || t('relation.virtual.readonly');
          } else {
            td.classList.add('virtual-cell-editable');
          }
        }
        td.appendChild(createInputForType(type, value, rowIdx, colIdx, cellEditable, st));
        applyConditionalFormatting(value, colIdx, td, rowIdx, st);
      }
      tr.appendChild(td);
    });
    
    if (showAuditCol) {
      const auditTd = document.createElement('td');
      auditTd.className = 'relation-td-audit';
      const lines = formatAuditDisplay(row, auditIndices);
      auditTd.innerHTML = lines.map(l => `<div class="audit-line">${l}</div>`).join('');
      tr.appendChild(auditTd);
    }
    
    tbody.appendChild(tr);
    renderedRowCount++;
  });

  if (renderedRowCount === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.className = 'relation-empty-state';
    const emptyCell = document.createElement('td');
    emptyCell.colSpan = Math.max(1, headerRow.children.length);

    if (matchingIndices.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'no-results-state';
      emptyState.dataset.testid = 'table-no-results';
      const message = document.createElement('p');
      message.textContent = t('relation.pagination.no_results');
      emptyState.appendChild(message);
      if (hasQuickSearch) {
        const clearButton = document.createElement('button');
        clearButton.type = 'button';
        clearButton.className = 'no-results-clear-search';
        clearButton.dataset.testid = 'table-clear-search';
        clearButton.textContent = t('relation.common.clear_search');
        clearButton.addEventListener('click', () => {
          applyQuickSearch(st, '');
          const searchInput = st.container
            ? st.container.querySelector('.quick-search-input')
            : document.querySelector('.quick-search-input');
          if (searchInput) searchInput.value = '';
          const clearButtonInBar = st.container
            ? st.container.querySelector('.quick-search-clear')
            : document.querySelector('.quick-search-clear');
          if (clearButtonInBar) clearButtonInBar.style.display = 'none';
          if (_deps.renderGridAfterSearchClear) _deps.renderGridAfterSearchClear(st);
          else renderTable(st);
        });
        emptyState.appendChild(clearButton);
      }
      emptyCell.appendChild(emptyState);
    }

    const emptyActions = document.createElement('div');
    emptyActions.className = 'relation-empty-actions';
    const alwaysVisibleOptions = st.rel_options.general_always_visible_options || DEFAULT_REL_OPTIONS.general_always_visible_options;
    const hasNewAction = alwaysVisibleOptions.includes('New');
    const hasNewFastAction = alwaysVisibleOptions.includes('New Fast') && hasNewFastEligibleAttributes(st);
    const hasImportAction = alwaysVisibleOptions.includes('Import from File');

    if (hasNewAction) {
      const createButton = document.createElement('button');
      createButton.type = 'button';
      createButton.className = 'empty-state-action empty-state-action-primary';
      createButton.dataset.emptyAction = 'new-row';
      createButton.textContent = `＋ ${t('relation.rowops.new')}`;
      emptyActions.appendChild(createButton);
    }
    if (hasNewFastAction) {
      const createFastButton = document.createElement('button');
      createFastButton.type = 'button';
      createFastButton.className = 'empty-state-action empty-state-action-fast';
      createFastButton.dataset.emptyAction = 'new-fast-row';
      createFastButton.textContent = `＋⚡ ${t('relation.rowops.new_fast')}`;
      emptyActions.appendChild(createFastButton);
    }
    if (hasImportAction) {
      const importButton = document.createElement('button');
      importButton.type = 'button';
      importButton.className = 'empty-state-action';
      importButton.dataset.emptyAction = 'import';
      importButton.textContent = `📥 ${t('relation.rowops.import_file')}`;
      emptyActions.appendChild(importButton);
    }
    if (Object.keys(getFilters(st)).length > 0) {
      const clearFiltersButton = document.createElement('button');
      clearFiltersButton.type = 'button';
      clearFiltersButton.className = 'empty-state-action';
      clearFiltersButton.dataset.emptyAction = 'clear-filters';
      clearFiltersButton.textContent = t('relation.filter.clear_all');
      emptyActions.appendChild(clearFiltersButton);
    }
    if (emptyActions.childElementCount > 0) {
      emptyCell.appendChild(emptyActions);
    }
    if (emptyCell.childElementCount > 0) {
      emptyRow.appendChild(emptyCell);
      tbody.appendChild(emptyRow);
    }
  }
  
  table.appendChild(tbody);
  
  tableWrapper.appendChild(table);
  container.appendChild(tableWrapper);
  initColorEditorsInContainer(tableWrapper);
  
  // Calculate height based on actual rendered content after DOM insertion
  requestAnimationFrame(() => {
    if (getManualResizeHeight(st)) {
      // Use manually set height
      tableWrapper.style.maxHeight = getManualResizeHeight(st) + 'px';
    } else {
      // Calculate based on actual row heights
      const theadEl = table.querySelector('thead');
      const theadHeight = theadEl ? theadEl.offsetHeight : 40;
      const rows = tbody.querySelectorAll('tr');
      let totalRowHeight = 0;
      const maxRows = getPageSize(st) === 'all' ? Math.min(rows.length, 20) : getPageSize(st);
      for (let i = 0; i < Math.min(rows.length, maxRows); i++) {
        totalRowHeight += rows[i].offsetHeight;
      }
      // If fewer rows than pageSize, estimate remaining
      if (rows.length < maxRows && rows.length > 0) {
        const avgRowHeight = totalRowHeight / rows.length;
        totalRowHeight = avgRowHeight * maxRows;
      }
      // +20 for borders, padding, and scrollbar prevention
      const calculatedHeight = theadHeight + totalRowHeight + 20;
      tableWrapper.style.maxHeight = calculatedHeight + 'px';
    }
  });
  
  // Footer table (separate, outside scroll area)
  let footerTable = null;
  if (st.rel_options.show_stats && st.relation.items && st.relation.items.length > 0) {
  const footerWrapper = document.createElement('div');
  footerWrapper.className = 'relation-footer-wrapper';
  
  footerTable = document.createElement('table');
  footerTable.className = 'relation-table relation-footer-table';
  
  const tfoot = document.createElement('tfoot');
  const footerRow = document.createElement('tr');
  
  const footerSelectTd = document.createElement('td');
  if (!st.rel_options.show_multicheck) footerSelectTd.classList.add('hidden');
  footerRow.appendChild(footerSelectTd); // Select column
  footerRow.appendChild(document.createElement('td')); // Operations column
  const footerIndexTd = document.createElement('td');
  if (!st.rel_options.show_natural_order) footerIndexTd.classList.add('hidden');
  footerRow.appendChild(footerIndexTd); // Index column
  
  visibleColIndices.forEach((colIdx) => {
    if (getGroupByColumns(st).includes(colIdx)) return;
    
    const td = document.createElement('td');
    const type = st.columnTypes[colIdx];
    const colAtt = getAtt(st, colIdx);
    const isHiddenId = type === 'id' && !st.rel_options.show_id;
    const isHiddenAtt = colAtt && colAtt.visible === false;
    td.className = 'relation-td-stats' + (isHiddenId || isHiddenAtt ? ' hidden' : '');
    td.innerHTML = `<button class="btn-stats" data-col="${colIdx}" title="${t('relation.stats.title')}">Σ</button>`;
    footerRow.appendChild(td);
  });
  
  if (showAuditCol) {
    footerRow.appendChild(document.createElement('td'));
  }
  
  tfoot.appendChild(footerRow);
  footerTable.appendChild(tfoot);
  footerWrapper.appendChild(footerTable);
  container.appendChild(footerWrapper);
  }
  
  // Sync column widths between main table and footer
  if (footerTable) syncFooterColumnWidths(table, footerTable);
  
  // Pagination
  const paginationDiv = document.createElement('div');
  paginationDiv.id = 'relation-pagination';
  paginationDiv.className = 'relation-pagination';
  container.appendChild(paginationDiv);
  renderPagination(st);
  
  // Update header checkbox state
  updateHeaderCheckbox(st, container);
  
  // Attach event listeners
  attachTableEventListeners(st, container);
  
  // Re-add resize handle if it was removed
  const existingHandle = container.querySelector('.resize-handle');
  if (!existingHandle) {
    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';
    resizeHandle.dataset.testid = 'resize-handle';
    container.appendChild(resizeHandle);
    if (st === state) setupResizeHandle();
  }
  } catch (e) {
    console.error('[RelationBuilder] renderTable() error:', e);
  }
}
