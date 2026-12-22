/**
   * @file views/relation-instance.js — Per-instance relation lifecycle
   *
   * Extracted from the Relation Builder God object. Holds the three tightly
   * coupled per-instance lifecycle functions:
   *  - initRelationInstance(): builds instanceState, rel_options defaults, the
   *    full view-tabs + per-view container HTML, wires the detail-panel observer,
   *    and renders the initial view.
   *  - initInstanceEventListeners(): wires view-tab clicks, keyboard help badge,
   *    always-visible options, quick search, new-row button, association toolbar.
   *  - switchViewForInstance(): toggles the active view container and lazily
   *    renders the chosen view.
   *
   * Pure/importable deps are imported directly. Host-owned helpers are injected
   * via setRelationInstanceDeps(): 13 functions (wrapped, rest-arg) and 3 value
   * objects (VIEW_DISPLAY_NAMES, VIEW_TAB_ICONS, all_entities) that relation-builder
   * owns as mutated-in-place const references. `t` is a runtime global.
   */

  import { validateAssociationCounterparts } from '../core/associations.js';
  import { DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, mergeRelOptions } from '../core/constants.js';
  import { applyFilters, applyQuickSearch } from '../core/filtering.js';
  import { validateLookupPaths } from '../core/lookups.js';
  import { recalcMostUsedForAllSelectColumns } from '../core/options.js';
  import { validatePointerTargets } from '../core/pointers.js';
  import { applySorting } from '../core/sorting.js';
  import {
    createRelationState, deserializeUiState, getCurrentView, getFilteredIndices,
    getSortCriteria, getUiState, initializeUiState, registerRelation, relationInstances,
    setCurrentHierarchyValue, setCurrentView, setFilteredIndices, setSortedIndices, state
  } from '../core/state.js';
  import { refreshTemplateCommands, renderTemplateTopBar, restoreTemplatesForRelation } from '../core/templates.js';
  import { resolveGroupDynamicItems, resolveSingleItemMode } from '../core/utils.js';
  import { resolveRelOptionsNamedReferences } from '../data/schema.js';
  import { initFidSequenceFromRelation } from '../kinds/fid.js';
  import { buildAlwaysVisibleOptionsHtml, buildSuperadminOptionsHtml, refreshSuperadminMenu, handleAlwaysVisibleAction } from '../ui/advanced-search.js';
  import { handleAssocAddFromToolbar } from '../ui/cell-renderers.js';
  import { closeAllMenus } from '../ui/column-menu.js';
  import { shouldShowLessonIcon, showLessonPanel } from '../ui/lesson-panel.js';
  import { clearDetailPanel, handleRowOperation } from '../ui/row-operations.js';
  import { renderAgendaView } from './agenda.js';
  import { renderCardsView } from './cards.js';
  import { stripBase64FromFileColumns } from './clustering.js';
  import { renderStructure } from './structure.js';
  import { renderTable } from './table.js';
  import { renderSpreadsheet, unmountSpreadsheet } from './spreadsheet.js';

  /** @type {Object} Dependency-injection container populated by setRelationInstanceDeps. */
  let _deps = {};
  let VIEW_DISPLAY_NAMES, VIEW_TAB_ICONS, all_entities;

  /**
   * Registers host-owned helpers and value objects used by this module.
   * @param {Object} d - Map of 13 host functions + 3 value objects.
   */
  export function setRelationInstanceDeps(d) {
    _deps = d || {};
    VIEW_DISPLAY_NAMES = d.VIEW_DISPLAY_NAMES;
  VIEW_TAB_ICONS = d.VIEW_TAB_ICONS;
  all_entities = d.all_entities;
  }

  function buildColumnDependencies(...a) { return _deps.buildColumnDependencies(...a); }
function getEffectiveAlwaysVisibleOptions(...a) { return _deps.getEffectiveAlwaysVisibleOptions(...a); }
function getNavigationBreadcrumbs(...a) { return _deps.getNavigationBreadcrumbs(...a); }
function hideKeyboardHelpTooltip(...a) { return _deps.hideKeyboardHelpTooltip(...a); }
function isInsideNestedRelation(...a) { return _deps.isInsideNestedRelation(...a); }
function renderAI(...a) { return _deps.renderAI(...a); }
function renderAnalysis(...a) { return _deps.renderAnalysis(...a); }
function renderPivot(...a) { return _deps.renderPivot(...a); }
function renderSaved(...a) { return _deps.renderSaved(...a); }
function resolveAttColumns(...a) { return _deps.resolveAttColumns(...a); }
function showKeyboardHelpTooltip(...a) { return _deps.showKeyboardHelpTooltip(...a); }
function switchView(...a) { return _deps.switchView(...a); }
function updateDetailPanelState(...a) { return _deps.updateDetailPanelState(...a); }

  /**
 * Initializes a new relation instance inside a DOM container. This is the main entry point
 * for creating embedded relation displays (nested relations, association drilldowns, etc.).
 * Creates an independent instanceState from createRelationState(), resolves columns/types/atts,
 * applies rel_options with defaults, builds the full DOM structure (tabs, table, pagination,
 * detail panel), and attaches event listeners. Registers the instance in the global registry.
 * @param {HTMLElement} container - DOM element to render the relation into
 * @param {object} relationData - The relation JSON object (pot='relation')
 * @param {object} [options] - Configuration options
 * @param {boolean} [options.showJsonEditor=false] - Show the JSON editor textarea
 * @param {boolean} [options.isNested=false] - Whether this is a nested/child instance
 * @param {object} [options.parentAssociation=null] - Parent association link info
 * @returns {object} The created instanceState
 * @pattern Dependency injection via _deps objects set earlier in the file
 */
export function initRelationInstance(container, relationData, options = {}) {
  try {
  const { showJsonEditor = false, isNested = false, parentAssociation = null } = options;
  
  stripBase64FromFileColumns(relationData);
  
  // Initialize uiState on relation data if not present
  initializeUiState(relationData);
  
  // Create a new state for this instance
  const instanceState = createRelationState();
  instanceState.container = container;
  instanceState.relation = relationData;
  instanceState._initOptions = { showJsonEditor, isNested, parentAssociation };
  if (parentAssociation) {
    instanceState._parentAssociation = parentAssociation;
  }
  for (const key in relationData.columns) {
    if (typeof relationData.columns[key] === 'string' && relationData.columns[key] === 'multilinestring') relationData.columns[key] = 'textarea';
  }
  const resolved = resolveAttColumns(relationData.columns || {});
  instanceState.columnNames = resolved.names;
  instanceState.columnTypes = resolved.types;
  instanceState.columnAtts = resolved.atts;
  instanceState.options = relationData.options || {};
  if (!relationData.log) relationData.log = [];
  
  const parsedRelOptions = relationData.rel_options || {};
  // mergeRelOptions is the shared merge so this path preserves exactly the same
  // set of saved options as parseRelation (no silently dropped fields). uiState
  // is not a DEFAULT_REL_OPTIONS key, so it is deserialized and applied on top.
  instanceState.rel_options = mergeRelOptions(parsedRelOptions);
  instanceState.rel_options.uiState = deserializeUiState(parsedRelOptions.uiState || { ...DEFAULT_UI_STATE });

  if (instanceState._parentAssociation && instanceState.rel_options.drill_down_rel_options) {
    const ddOpts = instanceState.rel_options.drill_down_rel_options;
    for (const key of Object.keys(ddOpts)) {
      if (key !== 'uiState') {
        instanceState.rel_options[key] = ddOpts[key];
      }
    }
  }

  // Append the explicit "save current view as default" action to the
  // always-visible toolbar for top-level relations that have a toolbar
  // configured. This is the user-facing replacement for the removed
  // auto-save-on-change behavior. Built as a NEW array so the code-modeled
  // relation configs (shared array references) are never mutated.
  if (!isNested) {
    const avo = instanceState.rel_options.general_always_visible_options;
    if (Array.isArray(avo) && avo.length > 0 && !avo.includes('Save View as Default')) {
      instanceState.rel_options.general_always_visible_options = [...avo, 'Save View as Default'];
    }
  }

  // Keep malformed input intact for the integrity report.
  if (!Object.hasOwn(relationData, 'template_items')) relationData.template_items = {};
  if (relationData.template_items && typeof relationData.template_items === 'object' && !Array.isArray(relationData.template_items)) {
    restoreTemplatesForRelation(relationData);
  }

  resolveRelOptionsNamedReferences(instanceState);

  const gvoI = instanceState.rel_options.general_view_options;
  const hasCorrI = gvoI.indexOf('Correlation');
  const hasDiagI = gvoI.indexOf('Diagram');
  const hasAnalysisI = gvoI.indexOf('Analysis');
  if ((hasCorrI >= 0 || hasDiagI >= 0) && hasAnalysisI < 0) {
    const insertAt = hasCorrI >= 0 ? hasCorrI : hasDiagI;
    gvoI.splice(insertAt, 0, 'Analysis');
  }
  if (hasCorrI >= 0) gvoI.splice(gvoI.indexOf('Correlation'), 1);
  if (hasDiagI >= 0) gvoI.splice(gvoI.indexOf('Diagram'), 1);
  
  if (instanceState.rel_options.hierarchy_initial_value !== null && instanceState.rel_options.hierarchy_initial_value !== undefined) {
    if (getUiState(instanceState).currentHierarchyValue === null) {
      setCurrentHierarchyValue(instanceState, String(instanceState.rel_options.hierarchy_initial_value));
    }
  }
  
  // Initialize filteredIndices and sortedIndices
  const itemCount = (relationData.items || []).length;
  setFilteredIndices(instanceState, [...Array(itemCount).keys()]);
  setSortedIndices(instanceState, [...getFilteredIndices(instanceState)]);
  
  if (getSortCriteria(instanceState).length > 0) {
    applySorting(instanceState);
  }
  
  if (relationData.name && Object.keys(all_entities).length > 0) {
    const schemaErrors = [
      ...validateAssociationCounterparts(relationData.name, instanceState.columnNames, relationData.columns),
      ...validatePointerTargets(relationData.name, instanceState.columnNames, relationData.columns),
      ...validateLookupPaths(relationData.name, instanceState.columnNames, relationData.columns),
    ];
    instanceState.schemaErrors = schemaErrors;
    instanceState.schemaErrorsByColumn = {};
    schemaErrors.forEach(e => {
      if (!instanceState.schemaErrorsByColumn[e.attribute]) instanceState.schemaErrorsByColumn[e.attribute] = [];
      instanceState.schemaErrorsByColumn[e.attribute].push(e);
    });
  } else {
    instanceState.schemaErrors = [];
    instanceState.schemaErrorsByColumn = {};
  }

  buildColumnDependencies(instanceState);

  resolveGroupDynamicItems(instanceState);

  for (let ci = 0; ci < instanceState.columnTypes.length; ci++) {
    if (instanceState.columnTypes[ci] === 'fid') {
      initFidSequenceFromRelation(instanceState, ci);
    }
  }

  // Store instance in both legacy map and new registry
  relationInstances.set(instanceState.uid, instanceState);
  registerRelation(instanceState);
  container._relationInstance = instanceState;
  container.dataset.relationUid = instanceState.uid;
  
  // Add class to container
  container.classList.add('relation_' + instanceState.uid);
  container.classList.add('relation-instance');
  
  // Generate HTML structure
  const viewOptions = instanceState.rel_options.general_view_options;
  
  // Determine flex wrapper class based on single_item_mode
  const singleItemMode = resolveSingleItemMode(instanceState.rel_options.single_item_mode);
  const flexWrapperClass = singleItemMode === 'right' ? 'flex-wrapper-horizontal' : 'flex-wrapper-vertical';
  
  let mainPanelHtml = '';
  
  if (showJsonEditor) {
    mainPanelHtml += `
      <div class="json-section">
        <textarea class="relation-json output_textarea_json" rows="6" readonly>${JSON.stringify(relationData, null, 2)}</textarea>
      </div>
    `;
  }
  
  const hasTableView = viewOptions.some(v => v.toLowerCase() === 'table');
  const initialView = viewOptions[0]?.toLowerCase() || 'table';
  const badgeDisplay = initialView === 'table' ? '' : 'display: none;';
  
  // Build always-visible options select and search input
  const alwaysVisibleOptions = getEffectiveAlwaysVisibleOptions(instanceState.rel_options, instanceState);
  const hasCardsView = viewOptions.some(v => v.toLowerCase() === 'cards');
  const hasSpreadsheetView = viewOptions.some(v => v.toLowerCase() === 'spreadsheet');
  const showSearchAndActions = hasTableView || hasCardsView || hasSpreadsheetView;
  const searchActionsDisplay = (initialView === 'table' || initialView === 'cards' || initialView === 'spreadsheet') ? '' : 'display: none;';
  
  // Build search input HTML - always show for association nested relations even if no table/cards view
  const forceSearch = !!parentAssociation;
  const searchHtml = (showSearchAndActions || forceSearch) ? `<div class="quick-search-wrapper" style="${searchActionsDisplay}">
    <input type="text" class="quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-quick-search">
    <button class="quick-search-clear" title="${t('relation.common.clear_search')}" data-testid="button-clear-search">✕</button>
  </div>` : '';
  
  // Build association add buttons HTML
  let assocButtonsHtml = '';
  if (parentAssociation) {
    assocButtonsHtml = `<div class="assoc-toolbar-buttons" style="${searchActionsDisplay}">
      <button class="btn btn-sm assoc-add-one-btn" title="${t('relation.assoc.add_one_title')}" data-testid="button-assoc-add-one">${t('relation.assoc.add_one')}</button>
      <button class="btn btn-sm assoc-add-many-btn" title="${t('relation.assoc.add_many_title')}" data-testid="button-assoc-add-many">${t('relation.assoc.add_many')}</button>
    </div>`;
  }
  
  // Build New button HTML (blue + button)
  const hasNewOption = alwaysVisibleOptions.includes('New');
  const newButtonHtml = (showSearchAndActions && hasNewOption)
    ? `<button class="btn btn-primary btn-sm btn-new-quick" title="${t('relation.rowops.new')}" aria-label="${t('relation.rowops.new')}" data-testid="button-new-quick" style="${searchActionsDisplay}">＋ <span class="toolbar-action-label">${t('relation.rowops.new')}</span></button>`
    : '';

  // Build New Fast button HTML (orange +⚡ button)
  const hasNewFastOption = alwaysVisibleOptions.includes('New Fast');
  const newFastButtonHtml = (showSearchAndActions && hasNewFastOption)
    ? `<button class="btn btn-sm btn-new-fast-quick" title="${t('relation.rowops.new_fast')}" aria-label="${t('relation.rowops.new_fast')}" data-testid="button-new-fast-quick" style="${searchActionsDisplay}">＋⚡ <span class="toolbar-action-label">${t('relation.rowops.new_fast')}</span></button>`
    : '';

  // Build actions select HTML
  const alwaysVisibleSelectHtml = (showSearchAndActions && alwaysVisibleOptions.length > 0) 
    ? `<div class="always-visible-wrapper" style="${searchActionsDisplay}">${buildAlwaysVisibleOptionsHtml(alwaysVisibleOptions, instanceState)}</div>` 
    : '';

  const saOptions = instanceState.rel_options.general_superadmin_options || DEFAULT_REL_OPTIONS.general_superadmin_options;
  const superadminSelectHtml = (showSearchAndActions && saOptions.length > 0)
    ? `<div class="superadmin-options-wrapper" style="${searchActionsDisplay}">${buildSuperadminOptionsHtml(saOptions, instanceState)}</div>`
    : '';
  
  const badgeHtml = hasTableView ? `<span class="keyboard-help-badge" title="${t('relation.shortcuts.help_badge')}" data-i18n-title="relation.shortcuts.help_badge" data-testid="button-help-keyboard" style="${badgeDisplay}">ℹ</span>` : '';
  const lessonHintHtml = shouldShowLessonIcon() ? `<button class="lesson-hint-icon" data-testid="button-lesson-hint" title="${t('relation.lessons.lessons')}" aria-label="${t('relation.lessons.lessons')}">🎓 <span class="toolbar-action-label">${t('relation.lessons.lessons')}</span></button>` : '';
  const hasRightContent = lessonHintHtml || searchHtml || assocButtonsHtml || newButtonHtml || newFastButtonHtml || alwaysVisibleSelectHtml || superadminSelectHtml || badgeHtml;
  
  const hasViewTabs = viewOptions.length > 0;
  const viewTabsStyle = hasViewTabs || hasRightContent ? 'margin-bottom: 1rem;' : 'display: none;';
  mainPanelHtml += `
    <div class="group-by-panel-container"></div>
    <div class="view-tabs" style="${viewTabsStyle}">
      ${hasViewTabs ? `<div class="view-tabs-left">
        ${viewOptions.map((view, idx) => {
          const viewKey = view.toLowerCase();
          const icon = VIEW_TAB_ICONS[viewKey] || '';
          const i18nKey = 'relation.view.' + viewKey;
          const label = t(i18nKey) || VIEW_DISPLAY_NAMES[viewKey] || view;
          return `<button class="view-tab${idx === 0 ? ' active' : ''}" data-view="${viewKey}" data-testid="tab-${viewKey}">${icon} <span data-i18n="${i18nKey}">${label}</span></button>`;
        }).join('')}
      </div>` : ''}
      ${hasRightContent ? `<div class="view-tabs-right">${lessonHintHtml}${searchHtml}${assocButtonsHtml}${newButtonHtml}${newFastButtonHtml}${alwaysVisibleSelectHtml}${superadminSelectHtml}${badgeHtml}</div>` : ''}
    </div>
    
    <div class="view-table view-content">
      <div class="relation-table-container resizable">
        <p class="text-muted-foreground text-center py-8">Loading...</p>
        <div class="resize-handle" data-testid="resize-handle"></div>
      </div>
    </div>

    <div class="view-spreadsheet view-content" style="display: none;">
      <div class="spreadsheet-toolbar" data-testid="spreadsheet-toolbar"></div>
      <div class="spreadsheet-table-container resizable">
        <p class="text-muted-foreground text-center py-8">Loading...</p>
        <div class="resize-handle" data-testid="resize-handle-spreadsheet"></div>
      </div>
    </div>
    
    <div class="view-cards view-content" style="display: none;">
      <div class="cards-view-wrapper">
        <div class="cards-content"></div>
        <div class="cards-navigation"></div>
      </div>
    </div>
    
    <div class="view-agenda view-content" style="display: none;">
      <div class="agenda-view-wrapper" data-testid="agenda-view-wrapper"></div>
      <div class="rel-agenda-drill-container" data-testid="agenda-drill-container"></div>
    </div>

    <div class="view-pivot view-content" style="display: none;">
      <span class="analysis-help-badge analysis-panel-help-badge pivot-help-badge" title="${t('relation.pivot.help_text')}" data-testid="button-pivot-help">ℹ</span>
      <div class="pivot-help-panel" style="display: none;">
        <p data-i18n="relation.pivot.help_text">${t('relation.pivot.help_text')}</p>
      </div>
      <div class="pivot-no-data-msg" style="display:none;"></div>
      <div class="pivot-config">
        <div class="pivot-config-row">
          <label data-i18n="relation.pivot.rows">${t('relation.pivot.rows')}</label>
          <select class="pivot-rows pivot-select"></select>
        </div>
        <div class="pivot-config-row">
          <label data-i18n="relation.pivot.columns">${t('relation.pivot.columns')}</label>
          <select class="pivot-cols pivot-select"></select>
        </div>
        <div class="pivot-config-row">
          <label data-i18n="relation.pivot.values">${t('relation.pivot.values')}</label>
          <div class="pivot-values-config"></div>
          <button class="btn-add-pivot-value btn btn-outline btn-sm" data-i18n="relation.pivot.add_value">${t('relation.pivot.add_value')}</button>
        </div>
        <button class="btn-generate-pivot btn btn-primary btn-sm" data-i18n="relation.pivot.generate">${t('relation.pivot.generate')}</button>
      </div>
      <div class="pivot-panels-toolbar" style="display:none;">
        <button class="btn btn-sm btn-outline pivot-toggle-table active" data-testid="button-pivot-toggle-table" data-i18n="relation.pivot.table_btn">${t('relation.pivot.table_btn')}</button>
        <button class="btn btn-sm btn-outline pivot-toggle-chart active" data-testid="button-pivot-toggle-chart" data-i18n="relation.pivot.chart_btn">${t('relation.pivot.chart_btn')}</button>
        <span class="pivot-toolbar-separator">|</span>
        <button class="btn btn-sm btn-outline pivot-download-png" data-testid="button-pivot-download-png" title="${t('relation.pivot.download_png_title')}" data-i18n="relation.pivot.download_png" data-i18n-title="relation.pivot.download_png_title">${t('relation.pivot.download_png')}</button>
      </div>
      <div class="pivot-table-container"></div>
      <div class="pivot-chart-panel" style="display:none;">
        <div class="pivot-chart-config">
          <div class="pivot-chart-config-row">
            <label data-i18n="relation.pivot.chart_type">${t('relation.pivot.chart_type')}</label>
            <select class="pivot-chart-type" data-testid="select-pivot-chart-type">
              <option value="bar" data-i18n="relation.pivot.chart_bar_v">${t('relation.pivot.chart_bar_v')}</option>
              <option value="horizontalBar" data-i18n="relation.pivot.chart_bar_h">${t('relation.pivot.chart_bar_h')}</option>
              <option value="line" data-i18n="relation.pivot.chart_line">${t('relation.pivot.chart_line')}</option>
              <option value="area" data-i18n="relation.pivot.chart_area">${t('relation.pivot.chart_area')}</option>
              <option value="pie" data-i18n="relation.pivot.chart_pie">${t('relation.pivot.chart_pie')}</option>
            </select>
          </div>
          <div class="pivot-chart-config-row pivot-chart-bar-mode-row">
            <label data-i18n="relation.pivot.mode_label">${t('relation.pivot.mode_label')}</label>
            <select class="pivot-chart-bar-mode" data-testid="select-pivot-chart-bar-mode">
              <option value="grouped" data-i18n="relation.pivot.grouped">${t('relation.pivot.grouped')}</option>
              <option value="stacked" data-i18n="relation.pivot.stacked">${t('relation.pivot.stacked')}</option>
            </select>
          </div>
          <button class="btn btn-sm btn-outline pivot-chart-options-btn" data-testid="button-pivot-chart-options" data-i18n="relation.pivot.options_btn">${t('relation.pivot.options_btn')}</button>
        </div>
        <canvas class="pivot-chart-canvas" width="800" height="500" data-testid="canvas-pivot-chart"></canvas>
      </div>
    </div>
    
    <div class="view-analysis view-content" style="display: none;">
      <div class="analysis-sub-tabs">
        <button class="analysis-sub-tab active" data-subtab="pairwise" data-i18n="relation.analysis.pairwise">${t('relation.analysis.pairwise')}</button>
        <button class="analysis-sub-tab" data-subtab="matrix" data-i18n="relation.analysis.matrix">${t('relation.analysis.matrix')}</button>
        <button class="analysis-sub-tab" data-subtab="clustering" data-i18n="relation.analysis.clustering">${t('relation.analysis.clustering')}</button>
        <button class="analysis-sub-tab" data-subtab="multivariate" data-i18n="relation.analysis.multivariate">${t('relation.analysis.multivariate')}</button>
      </div>

      <div class="analysis-subtab-content analysis-pairwise active">
        <span class="analysis-help-badge analysis-panel-help-badge pairwise-help-badge" title="${t('relation.analysis.help_title') || 'Help'}" data-testid="button-analysis-help">ℹ</span>
        <div class="analysis-help-panel correlation-help pairwise-help-panel" style="display: none;">
          <p><strong data-i18n="relation.analysis.help_classic">${t('relation.analysis.help_classic')}</strong></p>
          <ul>
            <li data-i18n="relation.analysis.help_pearson">${t('relation.analysis.help_pearson')}</li>
            <li data-i18n="relation.analysis.help_spearman">${t('relation.analysis.help_spearman')}</li>
            <li data-i18n="relation.analysis.help_kendall">${t('relation.analysis.help_kendall')}</li>
            <li data-i18n="relation.analysis.help_pointbiserial">${t('relation.analysis.help_pointbiserial')}</li>
            <li data-i18n="relation.analysis.help_phi">${t('relation.analysis.help_phi')}</li>
            <li data-i18n="relation.analysis.help_cramers">${t('relation.analysis.help_cramers')}</li>
          </ul>
          <p><strong data-i18n="relation.analysis.help_extended">${t('relation.analysis.help_extended')}</strong></p>
          <ul>
            <li data-i18n="relation.analysis.help_eta">${t('relation.analysis.help_eta')}</li>
            <li data-i18n="relation.analysis.help_mutual_info">${t('relation.analysis.help_mutual_info')}</li>
            <li data-i18n="relation.analysis.help_distance_corr">${t('relation.analysis.help_distance_corr')}</li>
            <li data-i18n="relation.analysis.help_polyserial">${t('relation.analysis.help_polyserial')}</li>
            <li data-i18n="relation.analysis.help_tetrachoric">${t('relation.analysis.help_tetrachoric')}</li>
            <li data-i18n="relation.analysis.help_somers">${t('relation.analysis.help_somers')}</li>
            <li data-i18n="relation.analysis.help_lambda">${t('relation.analysis.help_lambda')}</li>
            <li data-i18n="relation.analysis.help_hoeffding">${t('relation.analysis.help_hoeffding')}</li>
            <li data-i18n="relation.analysis.help_blomqvist">${t('relation.analysis.help_blomqvist')}</li>
            <li data-i18n="relation.analysis.help_chatterjee">${t('relation.analysis.help_chatterjee')}</li>
            <li data-i18n="relation.analysis.help_cosine">${t('relation.analysis.help_cosine')}</li>
            <li data-i18n="relation.analysis.help_jaccard">${t('relation.analysis.help_jaccard')}</li>
          </ul>
          <p><strong data-i18n="relation.analysis.help_auto_detect">${t('relation.analysis.help_auto_detect')}</strong></p>
          <ul>
            <li data-i18n="relation.analysis.help_auto_both_binary">${t('relation.analysis.help_auto_both_binary')}</li>
            <li data-i18n="relation.analysis.help_auto_binary_numeric">${t('relation.analysis.help_auto_binary_numeric')}</li>
            <li data-i18n="relation.analysis.help_auto_numeric_small">${t('relation.analysis.help_auto_numeric_small')}</li>
            <li data-i18n="relation.analysis.help_auto_numeric_large">${t('relation.analysis.help_auto_numeric_large')}</li>
            <li data-i18n="relation.analysis.help_auto_categorical">${t('relation.analysis.help_auto_categorical')}</li>
          </ul>
        </div>
        <div class="correlation-config">
          <div class="correlation-section">
            <div class="correlation-section-header" data-i18n="relation.analysis.single_pair">${t('relation.analysis.single_pair')}</div>
            <div class="correlation-section-fields">
              <div class="correlation-config-row">
                <label data-i18n="relation.analysis.column_x">${t('relation.analysis.column_x')}</label>
                <select class="corr-col-x pivot-select"></select>
              </div>
              <div class="correlation-config-row">
                <label data-i18n="relation.analysis.column_y">${t('relation.analysis.column_y')}</label>
                <select class="corr-col-y pivot-select"></select>
              </div>
              <div class="correlation-config-row">
                <label data-i18n="relation.analysis.method">${t('relation.analysis.method')}</label>
                <select class="corr-method pivot-select">
                  <option value="auto" data-i18n="relation.analysis.method_auto">${t('relation.analysis.method_auto')}</option>
                  <option value="pearson" data-i18n="relation.analysis.method_pearson">${t('relation.analysis.method_pearson')}</option>
                  <option value="spearman" data-i18n="relation.analysis.method_spearman">${t('relation.analysis.method_spearman')}</option>
                  <option value="kendall" data-i18n="relation.analysis.method_kendall">${t('relation.analysis.method_kendall')}</option>
                  <option value="pointbiserial" data-i18n="relation.analysis.method_pointbiserial">${t('relation.analysis.method_pointbiserial')}</option>
                  <option value="phi" data-i18n="relation.analysis.method_phi">${t('relation.analysis.method_phi')}</option>
                  <option value="cramers" data-i18n="relation.analysis.method_cramers">${t('relation.analysis.method_cramers')}</option>
                  <option value="eta" data-i18n="relation.analysis.method_eta">${t('relation.analysis.method_eta')}</option>
                  <option value="mutual_info" data-i18n="relation.analysis.method_mutual_info">${t('relation.analysis.method_mutual_info')}</option>
                  <option value="distance_corr" data-i18n="relation.analysis.method_distance_corr">${t('relation.analysis.method_distance_corr')}</option>
                  <option value="polyserial" data-i18n="relation.analysis.method_polyserial">${t('relation.analysis.method_polyserial')}</option>
                  <option value="polychoric" data-i18n="relation.analysis.method_polychoric">${t('relation.analysis.method_polychoric')}</option>
                  <option value="tetrachoric" data-i18n="relation.analysis.method_tetrachoric">${t('relation.analysis.method_tetrachoric')}</option>
                  <option value="biserial" data-i18n="relation.analysis.method_biserial">${t('relation.analysis.method_biserial')}</option>
                  <option value="rank_biserial" data-i18n="relation.analysis.method_rank_biserial">${t('relation.analysis.method_rank_biserial')}</option>
                  <option value="somers_d" data-i18n="relation.analysis.method_somers_d">${t('relation.analysis.method_somers_d')}</option>
                  <option value="gamma" data-i18n="relation.analysis.method_gamma">${t('relation.analysis.method_gamma')}</option>
                  <option value="lambda" data-i18n="relation.analysis.method_lambda">${t('relation.analysis.method_lambda')}</option>
                  <option value="tau_c" data-i18n="relation.analysis.method_tau_c">${t('relation.analysis.method_tau_c')}</option>
                  <option value="uncertainty" data-i18n="relation.analysis.method_uncertainty">${t('relation.analysis.method_uncertainty')}</option>
                  <option value="hoeffding" data-i18n="relation.analysis.method_hoeffding">${t('relation.analysis.method_hoeffding')}</option>
                  <option value="blomqvist" data-i18n="relation.analysis.method_blomqvist">${t('relation.analysis.method_blomqvist')}</option>
                  <option value="chatterjee" data-i18n="relation.analysis.method_chatterjee">${t('relation.analysis.method_chatterjee')}</option>
                  <option value="cosine_sim" data-i18n="relation.analysis.method_cosine">${t('relation.analysis.method_cosine')}</option>
                  <option value="jaccard" data-i18n="relation.analysis.method_jaccard">${t('relation.analysis.method_jaccard')}</option>
                </select>
              </div>
              <div class="correlation-config-row">
                <label>&nbsp;</label>
                <button class="btn-calculate-corr btn btn-primary btn-sm" data-i18n="relation.analysis.calculate">${t('relation.analysis.calculate')}</button>
              </div>
            </div>
          </div>
          <div class="correlation-section">
            <div class="correlation-section-header" data-i18n="relation.analysis.analyze_all_header">${t('relation.analysis.analyze_all_header')}</div>
            <div class="correlation-section-fields">
              <div class="correlation-config-row">
                <span class="correlation-section-desc" data-i18n="relation.analysis.analyze_all_desc">${t('relation.analysis.analyze_all_desc')}</span>
              </div>
              <div class="correlation-config-row">
                <label>&nbsp;</label>
                <button class="btn-corr-all btn btn-primary btn-sm" data-i18n="relation.analysis.analyze_all">${t('relation.analysis.analyze_all')}</button>
              </div>
            </div>
          </div>
        </div>
        <div class="correlation-result"></div>
      </div>

      <div class="analysis-subtab-content analysis-matrix" style="display: none;">
        <span class="analysis-help-badge analysis-panel-help-badge matrix-help-badge" title="${t('relation.analysis.matrix_help_text')}" data-testid="button-matrix-help">ℹ</span>
        <div class="analysis-help-panel matrix-help-panel" style="display: none;">
          <p data-i18n="relation.analysis.matrix_help_text">${t('relation.analysis.matrix_help_text')}</p>
        </div>
        <div class="matrix-config">
          <div class="matrix-config-row">
            <label data-i18n="relation.analysis.type">${t('relation.analysis.type')}</label>
            <select class="matrix-type-select pivot-select">
              <option value="correlation" data-i18n="relation.analysis.corr_matrix">${t('relation.analysis.corr_matrix')}</option>
              <option value="mi" data-i18n="relation.analysis.mi_matrix">${t('relation.analysis.mi_matrix')}</option>
            </select>
          </div>
          <div class="matrix-config-row">
            <label data-i18n="relation.analysis.method">${t('relation.analysis.method')}</label>
            <select class="matrix-method-select pivot-select">
              <option value="pearson" data-i18n="relation.analysis.pearson">${t('relation.analysis.pearson')}</option>
              <option value="spearman" data-i18n="relation.analysis.spearman">${t('relation.analysis.spearman')}</option>
              <option value="kendall" data-i18n="relation.analysis.kendall">${t('relation.analysis.kendall')}</option>
            </select>
          </div>
          <button class="btn-calculate-matrix btn btn-primary btn-sm" data-i18n="relation.analysis.calculate">${t('relation.analysis.calculate')}</button>
        </div>
        <div class="matrix-result"></div>
      </div>

      <div class="analysis-subtab-content analysis-clustering" style="display: none;">
        <span class="analysis-help-badge analysis-panel-help-badge clustering-help-badge" title="${t('relation.analysis.clustering_help_text')}" data-testid="button-clustering-help">ℹ</span>
        <div class="analysis-help-panel clustering-help-panel" style="display: none;">
          <p data-i18n="relation.analysis.clustering_help_text">${t('relation.analysis.clustering_help_text')}</p>
        </div>
        <div class="diagram-config">
          <div class="diagram-config-row">
            <label data-i18n="relation.analysis.clusters">${t('relation.analysis.clusters')}</label>
            <input type="number" class="tsne-clusters pivot-select" value="5" min="2" max="20" style="width: 80px;">
            <span class="diagram-field-help" data-i18n="relation.analysis.clusters_help">${t('relation.analysis.clusters_help')}</span>
          </div>
          <div class="diagram-config-row">
            <label data-i18n="relation.analysis.perplexity">${t('relation.analysis.perplexity')}</label>
            <input type="number" class="tsne-perplexity pivot-select" value="30" min="5" max="100" style="width: 80px;">
            <span class="diagram-field-help" data-i18n="relation.analysis.perplexity_help">${t('relation.analysis.perplexity_help')}</span>
          </div>
          <div class="diagram-config-row">
            <label data-i18n="relation.analysis.iterations">${t('relation.analysis.iterations')}</label>
            <input type="number" class="tsne-iterations pivot-select" value="500" min="100" max="2000" step="100" style="width: 100px;">
            <span class="diagram-field-help" data-i18n="relation.analysis.iterations_help">${t('relation.analysis.iterations_help')}</span>
          </div>
          <button class="btn-run-clustering btn btn-primary btn-sm" data-i18n="relation.analysis.run_tsne">${t('relation.analysis.run_tsne')}</button>
          <button class="btn-clusters-as-column btn btn-outline btn-sm" disabled data-i18n="relation.analysis.clusters_column">${t('relation.analysis.clusters_column')}</button>
          <span class="tsne-progress" style="display: none;" data-i18n="relation.analysis.calculating">${t('relation.analysis.calculating')}</span>
        </div>
        <div class="diagram-container">
          <canvas class="diagram-canvas" width="800" height="600"></canvas>
        </div>
      </div>

      <div class="analysis-subtab-content analysis-multivariate" style="display: none;">
        <span class="analysis-help-badge analysis-panel-help-badge multivariate-help-badge" title="${t('relation.analysis.multivariate_help_text')}" data-testid="button-multivariate-help">ℹ</span>
        <div class="analysis-help-panel multivariate-help-panel" style="display: none;">
          <p data-i18n="relation.analysis.multivariate_help_text">${t('relation.analysis.multivariate_help_text')}</p>
        </div>
        <div class="multivariate-config">
          <div class="multivariate-config-row">
            <label data-i18n="relation.analysis.method">${t('relation.analysis.method')}</label>
            <select class="multivariate-method-select pivot-select">
              <option value="pca" data-i18n="relation.analysis.pca">${t('relation.analysis.pca')}</option>
              <option value="factor" data-i18n="relation.analysis.factor">${t('relation.analysis.factor')}</option>
              <option value="canonical" data-i18n="relation.analysis.canonical">${t('relation.analysis.canonical')}</option>
              <option value="manova" data-i18n="relation.analysis.manova">${t('relation.analysis.manova')}</option>
            </select>
          </div>
          <div class="multivariate-config-row pca-components-row">
            <label data-i18n="relation.analysis.components">${t('relation.analysis.components')}</label>
            <input type="number" class="multivariate-components pivot-select" value="2" min="1" max="10" style="width: 80px;">
          </div>
          <div class="multivariate-column-selector">
            <label data-i18n="relation.analysis.columns_label">${t('relation.analysis.columns_label')}</label>
            <div class="mv-col-actions">
              <button class="btn btn-xs btn-outline mv-select-all" data-testid="btn-mv-select-all" data-i18n="relation.analysis.select_all">${t('relation.analysis.select_all')}</button>
              <button class="btn btn-xs btn-outline mv-unselect-all" data-testid="btn-mv-unselect-all" data-i18n="relation.analysis.unselect_all">${t('relation.analysis.unselect_all')}</button>
            </div>
            <div class="mv-col-checkboxes"></div>
          </div>
          <button class="btn-run-multivariate btn btn-primary btn-sm" data-i18n="relation.analysis.run_analysis">${t('relation.analysis.run_analysis')}</button>
        </div>
        <div class="multivariate-result"></div>
      </div>
    </div>
    
    <div class="view-ai view-content" style="display: none;">
      <div class="ai-panel-inline">
        <span class="analysis-help-badge analysis-panel-help-badge ai-help-badge" title="${t('relation.ai.help_text')}" data-testid="button-ai-help">ℹ</span>
        <div class="ai-help-panel" style="display: none;">
          <p data-i18n="relation.ai.help_text">${t('relation.ai.help_text')}</p>
          <hr class="ai-help-separator">
          <div class="ai-dynamic-section">
            <p class="ai-dynamic-notice"><span class="ai-dynamic-icon">⚡</span> <em data-i18n="relation.ai.dynamic_content_notice">${t('relation.ai.dynamic_content_notice')}</em></p>
            <button class="btn btn-outline btn-sm btn-load-model-comparison" data-testid="button-load-model-comparison" data-i18n="relation.ai.load_model_comparison">${t('relation.ai.load_model_comparison')}</button>
            <div class="ai-model-comparison-result"></div>
          </div>
        </div>
        <div class="ai-saved-prompts-section">
          <div class="ai-section-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <label class="ai-section-label" data-i18n="relation.ai.saved_prompts" style="margin-bottom:0;">${t('relation.ai.saved_prompts')}</label>
            <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
              <input type="radio" name="ai-prompts-scope-filter-${instanceState.uid}" value="you" class="ai-prompts-scope-radio" checked data-testid="radio-ai-prompts-you">
              <span data-i18n="relation.ai.scope_you">${t('relation.ai.scope_you')}</span>
            </label>
            <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
              <input type="radio" name="ai-prompts-scope-filter-${instanceState.uid}" value="everyone" class="ai-prompts-scope-radio" data-testid="radio-ai-prompts-everyone">
              <span data-i18n="relation.ai.scope_everyone">${t('relation.ai.scope_everyone')}</span>
            </label>
          </div>
          <div class="ai-prompts-list"></div>
        </div>
        <div class="ai-input-section">
          <label class="ai-section-label">${t('relation.ai.new_question')}</label>
          <div class="ai-voice-row" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <select class="voice-language ai-inline-select" title="${t('relation.ai.voice_lang_title')}" style="font-size:11px;padding:2px 6px;border-radius:4px;border:1px solid var(--border);background:transparent;color:var(--text-primary);">
              <option value="pt-PT" selected>Português (PT)</option>
              <option value="pt-BR">Português (BR)</option>
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="es-ES">Español (ES)</option>
              <option value="es-MX">Español (MX)</option>
              <option value="fr-FR">Français</option>
              <option value="de-DE">Deutsch</option>
              <option value="it-IT">Italiano</option>
              <option value="ja-JP">日本語</option>
              <option value="zh-CN">中文 (简体)</option>
              <option value="zh-TW">中文 (繁體)</option>
              <option value="ru-RU">Русский</option>
              <option value="ko-KR">한국어</option>
              <option value="ar-SA">العربية</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
            <button class="btn-ai-voice btn btn-outline btn-sm" title="${t('relation.ai.voice_title')}">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            </button>
            <div style="flex:1;"></div>
            <label style="font-size:11px;font-weight:600;color:var(--text-muted);">${t('relation.ai.model_label')}</label>
            <select disabled class="ai-model-select" data-testid="select-ai-model" style="font-size:11px;padding:2px 6px;border-radius:4px;border:1px solid var(--border);background:transparent;color:var(--text-primary);">
            </select>
          </div>
          <div class="ai-review">
            <div class="ai-scope-row">
              <select class="ai-data-scope">
                <option value="filtered" data-i18n="relation.ai.filtered">${t('relation.ai.filtered')}</option>
                <option value="checked" data-i18n="relation.export.scope_checked">${t('relation.export.scope_checked')}</option>
              </select>
              <strong class="ai-summary" aria-live="polite"></strong>
            </div>
            <div class="ai-destination"></div>
            <details><summary data-i18n="relation.ai.preview">${t('relation.ai.preview')}</summary>
              <div class="ai-fields"></div>
              <div class="ai-preview" tabindex="0"><table></table></div>
            </details>
          </div>
          <div class="ai-input-row">
            <input type="text" class="ai-question ai-question-input" placeholder="${t('relation.ai.placeholder')}" data-i18n-placeholder="relation.ai.placeholder" data-testid="input-ai-question">
            <button type="button" disabled title="${t('relation.ai.send')}" aria-label="${t('relation.ai.send')}" class="btn-ai-ask btn btn-primary btn-sm" data-testid="button-ai-ask">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            </button>
          </div>
          <div class="ai-status-row">
            <span class="ai-status" role="status" aria-live="polite"></span>
            <button type="button" class="btn-ai-cancel btn btn-outline btn-sm" hidden>${t('relation.common.cancel')}</button>
            <button type="button" class="btn-ai-retry btn btn-outline btn-sm" hidden>${t('relation.ai.retry')}</button>
          </div>
          <div class="ai-save-prompt-row" style="display:flex;align-items:center;gap:6px;margin-top:4px;">
            <select class="ai-prompt-scope-select" data-testid="select-ai-prompt-scope" style="font-size:11px;padding:2px 6px;border-radius:4px;border:1px solid var(--border);background:transparent;color:var(--text-primary);">
              <option value="you">${t('relation.ai.scope_you')}</option>
              <option value="everyone">${t('relation.ai.scope_everyone')}</option>
            </select>
            <button class="btn-ai-save-prompt btn btn-outline btn-sm" data-testid="button-ai-save-prompt">${t('relation.ai.save_prompt')}</button>
          </div>
        </div>
        <div class="ai-response-section">
          <label class="ai-section-label">${t('relation.ai.response_label')}</label>
          <div class="ai-response"></div>
        </div>
        <div class="ai-history-section">
          <label class="ai-section-label">${t('relation.ai.history')}</label>
          <div class="ai-history-container"></div>
        </div>
      </div>
    </div>
    
    <div class="view-saved view-content" style="display: none;">
      <div class="saved-panel">
        <div class="saved-header" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
          <label class="ai-section-label" data-i18n="relation.saved.saved_header" style="margin-bottom:0;">${t('relation.saved.saved_header')}</label>
          <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="radio" name="saved-scope-filter-${instanceState.uid}" value="you" class="saved-scope-radio" checked data-testid="radio-saved-you">
            <span data-i18n="relation.saved.scope_you_label">${t('relation.saved.scope_you_label')}</span>
          </label>
          <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="radio" name="saved-scope-filter-${instanceState.uid}" value="everyone" class="saved-scope-radio" data-testid="radio-saved-everyone">
            <span data-i18n="relation.saved.scope_everyone_label">${t('relation.saved.scope_everyone_label')}</span>
          </label>
          <span style="width:1px;height:14px;background:var(--border);margin:0 4px;"></span>
          <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="radio" name="saved-kind-filter-${instanceState.uid}" value="all" class="saved-kind-radio" checked data-testid="radio-saved-kind-all">
            <span data-i18n="relation.saved.kind_filter_all">${t('relation.saved.kind_filter_all')}</span>
          </label>
          <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="radio" name="saved-kind-filter-${instanceState.uid}" value="views" class="saved-kind-radio" data-testid="radio-saved-kind-views">
            <span data-i18n="relation.saved.kind_filter_views">${t('relation.saved.kind_filter_views')}</span>
          </label>
          <label class="radio-scope-label" style="font-size:11px;display:flex;align-items:center;gap:3px;cursor:pointer;">
            <input type="radio" name="saved-kind-filter-${instanceState.uid}" value="searches" class="saved-kind-radio" data-testid="radio-saved-kind-searches">
            <span data-i18n="relation.saved.kind_filter_searches">${t('relation.saved.kind_filter_searches')}</span>
          </label>
        </div>
        <div class="saved-views-list"></div>
        <div class="saved-form">
          <div class="saved-section-label" data-i18n="relation.saved.save_new_label">${t('relation.saved.save_new_label')}</div>
          <div class="saved-components">
            ${['format', 'records', 'log'].map((key, i) => `
              <label><input type="checkbox" class="saved-chk-${key}" ${i === 0 ? 'checked' : ''}>
                <span><strong>${t(['relation.saved.type_format','relation.saved.type_records','relation.saved.type_log'][i])}</strong>
                <small>${t(['relation.saved.format_hint','relation.saved.records_hint','relation.saved.log_hint'][i])}</small></span>
              </label>`).join('')}
          </div>
          <div class="saved-form-row">
            <input type="text" class="saved-name-input saved-name-input-sm" placeholder="${t('relation.saved.name_placeholder')}" maxlength="80" />
            <select class="saved-scope-select" aria-label="${t('relation.export.scope')}">
              <option value="you">${t('relation.saved.scope_you')}</option>
              <option value="everyone">${t('relation.saved.scope_everyone')}</option>
            </select>
            <button class="btn-save-view" title="${t('relation.saved.save_btn')}">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
              ${t('relation.saved.save_btn')}
            </button>
          </div>
          <p class="saved-limits" data-i18n="relation.saved.limits">${t('relation.saved.limits')}</p>
        </div>
      </div>
    </div>
    
    <div class="view-structure view-content" style="display: none;">
      <div class="structure-panel">
      </div>
    </div>
  `;
  
  // Wrap in flex structure with main panel and detail panel
  const html = `
    <div class="relation-flex-wrapper ${flexWrapperClass}">
      <div class="relation-main-panel">
        ${mainPanelHtml}
      </div>
      <div class="relation-detail-panel"></div>
    </div>
  `;
  
  container.innerHTML = html;

  if (instanceState._parentAssociation) {
    const navBar = document.createElement('div');
    navBar.className = 'nav-breadcrumb-bar';
    const crumbs = getNavigationBreadcrumbs(instanceState);
    crumbs.forEach((crumb, i) => {
      const span = document.createElement('span');
      span.className = 'nav-breadcrumb-item';
      span.textContent = crumb.label;
      span.title = t('relation.nav.back_to_parent') || 'Back to parent relation';
      span.addEventListener('click', () => {
        if (crumb.st && crumb.st.container) {
          crumb.st.container.scrollIntoView({ behavior: 'smooth' });
        }
      });
      navBar.appendChild(span);
      if (i < crumbs.length - 1) {
        const sep = document.createElement('span');
        sep.className = 'nav-breadcrumb-sep';
        sep.textContent = ' > ';
        navBar.appendChild(sep);
      }
    });
    const currentSpan = document.createElement('span');
    currentSpan.className = 'nav-breadcrumb-current';
    currentSpan.textContent = instanceState.relation?.name || 'Nested';
    navBar.appendChild(document.createTextNode(' > '));
    navBar.appendChild(currentSpan);
    container.insertBefore(navBar, container.firstChild);
  }

  // Set up MutationObserver on detail panel to auto-toggle .has-detail class
  const detailPanel = container.querySelector('.relation-detail-panel');
  if (detailPanel) {
    const observer = new MutationObserver(() => {
      updateDetailPanelState(instanceState);
    });
    observer.observe(detailPanel, { childList: true, subtree: true, characterData: true });
  }
  
  // Initialize event listeners
  initInstanceEventListeners(instanceState);
  
  // Render initial view
  setCurrentView(instanceState, viewOptions[0]?.toLowerCase() || 'table');
  // AI as the initial tab has no preceding table render to compute its indices.
  if (getCurrentView(instanceState) === 'ai') applyFilters(instanceState);
  switchViewForInstance(instanceState, getCurrentView(instanceState));
  
  return instanceState;
  } catch (e) {
    console.error('[RelationBuilder] initRelationInstance() error:', e);
  }
}

/**
 * Initializes event listeners for a relation instance: view tab clicks, keyboard help badge,
 * always-visible options menu, quick search input/clear, new row button, and association toolbar.
 * @param {object} st - The instance state
 */
function initInstanceEventListeners(st) {
  const container = st.container;
  
  // View tab clicks
  container.querySelectorAll('.view-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      container.querySelectorAll('.view-tab').forEach(t => {
        if (!isInsideNestedRelation(t, container)) t.classList.remove('active');
      });
      tab.classList.add('active');
      switchViewForInstance(st, tab.dataset.view);
      
      // Show/hide keyboard help badge based on view
      const helpBadge = container.querySelector('.keyboard-help-badge');
      if (helpBadge) {
        helpBadge.style.display = tab.dataset.view === 'table' ? '' : 'none';
      }
    });
  });
  
  // Keyboard help badge hover events
  const badge = container.querySelector('.keyboard-help-badge');
  if (badge) {
    badge.addEventListener('mouseenter', showKeyboardHelpTooltip);
    badge.addEventListener('mouseleave', hideKeyboardHelpTooltip);
  }

  const lessonHintBtn = container.querySelector('.lesson-hint-icon');
  if (lessonHintBtn) {
    lessonHintBtn.addEventListener('click', () => {
      lessonHintBtn.focus({ preventScroll: true });
      showLessonPanel(st);
    });
  }
  
  // Always-visible options menu event listener
  const avContainer = container.querySelector('.always-visible-actions');
  if (avContainer) {
    const avTrigger = avContainer.querySelector('.always-visible-trigger');
    const avMenu = avContainer.querySelector('.always-visible-menu');
    if (avTrigger && avMenu) {
      avTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        refreshTemplateCommands(st);
        const isOpen = avMenu.classList.contains('open');
        closeAllMenus();
        if (!isOpen) {
          const rect = avTrigger.getBoundingClientRect();
          const vpW = window.innerWidth;
          const vpH = window.innerHeight;
          avMenu.style.position = 'fixed';
          avMenu.style.maxWidth = (vpW - 8) + 'px';
          avMenu.classList.add('open');
          const menuW = avMenu.offsetWidth;
          const menuH = avMenu.offsetHeight;
          avMenu.style.left = Math.max(4, Math.min(rect.right - menuW, vpW - menuW - 4)) + 'px';
          if (rect.bottom + menuH > vpH - 4) {
            avMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
          } else {
            avMenu.style.top = rect.bottom + 'px';
          }
        }
      });
      avMenu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (btn && !btn.disabled) {
          const action = btn.dataset.action;
          avMenu.classList.remove('open');
          handleAlwaysVisibleAction(st, action);
        }
      });
    }
  }

  const saContainer = container.querySelector('.superadmin-options-actions');
  if (saContainer) {
    const saTrigger = saContainer.querySelector('.superadmin-options-trigger');
    const saMenu = saContainer.querySelector('.superadmin-options-menu');
    if (saTrigger && saMenu) {
      saTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        refreshTemplateCommands(st);
        const isOpen = saMenu.classList.contains('open');
        closeAllMenus();
        if (!isOpen) {
          const options = st.rel_options.general_superadmin_options || DEFAULT_REL_OPTIONS.general_superadmin_options;
          refreshSuperadminMenu(saMenu, options, st);
          const rect = saTrigger.getBoundingClientRect();
          const vpW = window.innerWidth;
          const vpH = window.innerHeight;
          saMenu.style.position = 'fixed';
          saMenu.style.maxWidth = (vpW - 8) + 'px';
          saMenu.classList.add('open');
          const menuW = saMenu.offsetWidth;
          const menuH = saMenu.offsetHeight;
          saMenu.style.left = Math.max(4, Math.min(rect.right - menuW, vpW - menuW - 4)) + 'px';
          if (rect.bottom + menuH > vpH - 4) {
            saMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
          } else {
            saMenu.style.top = rect.bottom + 'px';
          }
        }
      });
      saMenu.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (btn && !btn.disabled) {
          const action = btn.dataset.action;
          saMenu.classList.remove('open');
          handleAlwaysVisibleAction(st, action);
        }
      });
    }
  }

  const newQuickBtn = container.querySelector('.btn-new-quick');
  if (newQuickBtn) {
    newQuickBtn.addEventListener('click', () => {
      handleRowOperation(st, -1, 'new-row');
    });
  }

  const newFastQuickBtn = container.querySelector('.btn-new-fast-quick');
  if (newFastQuickBtn) {
    newFastQuickBtn.addEventListener('click', () => {
      handleRowOperation(st, -1, 'new-fast-row');
    });
  }
  
  // Association add buttons event listeners
  const assocAddOneBtn = container.querySelector('.assoc-add-one-btn');
  const assocAddManyBtn = container.querySelector('.assoc-add-many-btn');
  if (assocAddOneBtn && st._parentAssociation) {
    assocAddOneBtn.addEventListener('click', () => {
      handleAssocAddFromToolbar(st, 'one');
    });
  }
  if (assocAddManyBtn && st._parentAssociation) {
    assocAddManyBtn.addEventListener('click', () => {
      handleAssocAddFromToolbar(st, 'many');
    });
  }
  
  // Quick search input event listeners
  // Re-renders whichever grid view is active so a quick-search filter takes
  // effect immediately (table, cards or spreadsheet).
  function rerenderInstanceView(state) {
    const currentView = getCurrentView(state);
    if (currentView === 'cards') {
      renderCardsView(state);
    } else if (currentView === 'spreadsheet') {
      renderSpreadsheet(state);
    } else if (currentView === 'table') {
      renderTable(state);
    }
  }
  const searchInput = container.querySelector('.quick-search-input');
  const clearBtn = container.querySelector('.quick-search-clear');
  if (searchInput && clearBtn) {
    searchInput.addEventListener('input', (e) => {
      applyQuickSearch(st, e.target.value);
      rerenderInstanceView(st);
      clearBtn.style.display = e.target.value ? 'block' : 'none';
    });
    
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      applyQuickSearch(st, '');
      rerenderInstanceView(st);
    });
  }
}

/**
 * Switches the active view for a specific relation instance (parametrized version of switchView).
 * Hides all view wrappers within the instance scope (excluding nested relations), shows the
 * selected view, and triggers view-specific rendering.
 * @param {object} st - Instance state
 * @param {string} view - View key ('table', 'cards', 'pivot', etc.)
 */
export function switchViewForInstance(st, view) {
  if (view !== 'spreadsheet') {
    unmountSpreadsheet(st);
  }
  setCurrentView(st, view);
  renderTemplateTopBar(st);
  const container = st.container;
  const mainPanel = container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
  const scope = mainPanel || container;

  const owned = selector => Array.from(scope.querySelectorAll(selector)).find(node => !isInsideNestedRelation(node, scope));
  const tableWrapper = owned('.relation-table-wrapper');
  if (tableWrapper) tableWrapper.style.display = '';
  clearDetailPanel(st);
  
  // Hide all view wrappers belonging to THIS instance only (not nested relations)
  scope.querySelectorAll('.view-content').forEach(w => {
    if (!isInsideNestedRelation(w, scope)) w.style.display = 'none';
  });
  
  // Show the selected view (only the one belonging to THIS instance)
  const viewWrapper = owned(`.view-${view}`);
  if (viewWrapper) {
    viewWrapper.style.display = 'block';
  }
  
  // Show/hide search and actions based on view (only visible for table/cards)
  const isTableOrCards = view === 'table' || view === 'cards' || view === 'spreadsheet';
  const searchWrapper = owned('.quick-search-wrapper');
  const actionsWrapper = owned('.always-visible-wrapper');
  const saWrapper = owned('.superadmin-options-wrapper');
  if (searchWrapper) searchWrapper.style.display = isTableOrCards ? '' : 'none';
  if (actionsWrapper) actionsWrapper.style.display = isTableOrCards ? '' : 'none';
  if (saWrapper) saWrapper.style.display = isTableOrCards ? '' : 'none';
  const newQuickBtn = owned(".btn-new-quick");
  if (newQuickBtn) newQuickBtn.style.display = (isTableOrCards && !newQuickBtn.disabled) ? "" : "none";
  const newFastQuickBtn = owned(".btn-new-fast-quick");
  if (newFastQuickBtn) newFastQuickBtn.style.display = (isTableOrCards && !newFastQuickBtn.disabled) ? "" : "none";
  const assocBtns = owned(".assoc-toolbar-buttons");
  if (assocBtns) assocBtns.style.display = isTableOrCards ? "" : "none";
  
  if (view !== 'structure') recalcMostUsedForAllSelectColumns(st);

  // Render the view - use parametrized functions
  if (view === 'table') {
    renderTable(st);
  } else if (view === 'spreadsheet') {
    renderSpreadsheet(st);
  } else if (view === 'cards') {
    renderCardsView(st);
  } else if (view === 'pivot') {
    renderPivot(st);
  } else if (view === 'analysis') {
    renderAnalysis(st);
  } else if (view === 'ai') {
    renderAI(st);
  } else if (view === 'saved') {
    renderSaved(st);
  } else if (view === 'structure') {
    renderStructure(st, viewWrapper);
  } else if (view === 'agenda') {
    renderAgendaView(st);
  } else {
    if (viewWrapper) {
      const inner = viewWrapper.querySelector('p');
      if (inner) inner.textContent = `Vista "${view}" - funcionalidade completa em desenvolvimento.`;
    }
  }
}
