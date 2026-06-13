import './styles.css';
import { QA_TEXT_RELATION } from './qa/qa-text-relation.js';
import { CALENDAR_DEFINITIONS, UTC_OFFSETS, CALENDAR_VALIDATION_MESSAGES, CALENDAR_DESCRIPTIONS, isGregorianLeapYear, gregorianDaysInMonth, gregorianDaysInYear, gregorianToJDN, jdnToGregorian, gregorianWeekday, weekdayFromJDN, isHijriLeapYear, hijriDaysInMonth, hijriToJDN, jdnToHijri, isJulianLeapYear, julianToJDN, jdnToJulian, rumiToJDN, jdnToRumi, isFrenchRepublicanLeapYear, frenchRepublicanToJDN, jdnToFrenchRepublican, chineseApproxToJDN, jdnToChineseApprox, getJapaneseEra, japaneseToJDN, jdnToJapanese, convertBetweenCalendars, calendarToJDN, jdnToCalendar, timeToFraction, fractionToTime, timeToSwatchBeats, swatchBeatsToTime, timeToDecimal, decimalToTime, applyTimezoneOffset, dateToNumericValue, numericValueToDate, validateDateComponents, getCalendarUnitRange, canUseNativeDateInput, checkCalendarConsistency, formatCalendarDate, getCalendarDescription } from './calendar-engine.js';
import { COLUMN_TYPES, ALL_LANGUAGES, ATT_KIND_MAP, CONTAINER_KINDS, DEFAULT_ATT, DEFAULT_NUMBER_CONFIG, NUMBER_GROUPS, OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS, NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, SET_KINDS, EXPRESSION_OPERATOR_REGISTRY, COLOR_PALETTES, NAMED_COLORS_RELATION, DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, TEMPLATE_ALWAYS_VISIBLE_OPS, resolveShowTemplatesFlag, CARDINALITY_BLOCKED_ALWAYS_VISIBLE, CARDINALITY_BLOCKED_LINE, CARDINALITY_BLOCKED_MULTI, AUDIT_ATTRIBUTE_KINDS } from './core/constants.js';
import { initThemeManager } from './ui/theme-manager.js';
import { generateCategoricalHistogramSVG, generateFrequencyTableHTML, generateBooleanHistogramSVG, generateBooleanFrequencyTableHTML, generateStatsExplanationsHTML, downloadBoxPlotImage, generateBoxPlotSVG, generateSkewnessSVG, generateKurtosisSVG, generateDateTimeBoxPlotSVG } from './ui/charts.js';

const all_entities = {};

window.currentUserUTC = parseFloat(localStorage.getItem('relation_utc') || String(-(new Date().getTimezoneOffset()) / 60));
window.currentUser = localStorage.getItem('relation_user') || 'DuarteGouveia';
window.decimalSeparator = localStorage.getItem('relation_decimal_sep') || '.';
window.thousandsSeparator = localStorage.getItem('relation_thousands_sep') || ',';
window.templateName = '';

import { generateGuid, validateGuid, formatGuidValue } from './kinds/guid.js';
import { ULID_CHARS, generateUlid, validateUlid, formatUlidValue, ulidTimestamp } from './kinds/ulid.js';
import { detectCardNetwork, validateLuhn, formatCardNumber, maskCardNumber, parseCreditCardValue, CARD_NETWORK_SYMBOLS } from './kinds/credit-card.js';
import { IBAN_LENGTHS, validateIBAN, formatIBAN, getIBANCountry, validateBIC, parseBIC, MAJOR_BANKS_BIC, deriveBankName, parseBankAccountValue, COUNTRY_FLAGS } from './kinds/bank-account.js';
import { validateISBN10, validateISBN13, validateISBN, isbn10to13, isbn13to10, formatISBN, DEFAULT_ISBN_SITES, getISBNBookstoreLinks } from './kinds/isbn.js';
import { validateRegExpPattern, testRegExpPattern } from './kinds/regexp.js';
import { NATO_PHONETIC, fidToNatoPhonetic, _fidSequenceCounters, getNextFidSequence, resetFidSequence, initFidSequenceFromRelation, parseFidValue, generateFid, validateFid, getDefaultFidConfig, resetFidSequences } from './kinds/fid.js';
import { setMathAnalysisDeps, mvGetNumericData, mvStandardize, mvCovarianceMatrix, mvPowerIteration, mvMatDet, mvMatAdd, mvMatTrace, mvMatInverse, mvMatMul, runMultivariate, runPCA, runFactorAnalysis, runCanonicalCorrelation, runMANOVA } from './core/math-analysis.js';
import { renderExpressionValue, superscript, subscript, isExpressionKind } from './kinds/expression.js';
import { isMultiKind, getMultiKindOptions, setActiveKind, getMultiKindActiveValue, setMultiKindValue, cleanMultiKindForSave, initMultiKindConfig, switchMultiKind, buildMultiKindSelectorHtml, initMultiKindSelectors, formatCollectionForDisplay, buildCollectionEditor, initCollectionEditors, gatherCollectionValue } from './kinds/multi-kind.js';
import { _setRbacDeps, showRbacAdminDialog, buildPermissionMatrixPanel, buildEffectivePermissionsPanel, buildRoleHierarchyPanel, buildSoDPanel, rbacEnforceMenuVisibility, rbacEnforceRelationActions, rbacEnforceColumnVisibility, rbacEnforceViewTabs, applyRbacEnforcement, getRbacData, invalidateRbacCache, rbacColIndex, getUserRoles, getRoleHierarchy, checkPermission, getEffectivePermissions, checkSoDConflicts } from './core/rbac.js';
import { renderMenuFromRelation as _renderMenuFromRelation, closeAllRelMenus, executeMenuAction as _executeMenuAction } from './ui/menu-engine.js';

import { validateUniqueInRelation, validateUniqueInMultiple, validateCandidateKeys, validateRegex, runRowValidations, getNumberConfig, isNumberContinuousDefault, isNumberContinuous, normalizeNumberStr, parseBaseNumber, parseComplexNumber, parseNumberInput, formatNumberValue, validateNumberValue, formatValidationError, getNumberAutoincrement, isNumberAttColumn, getObjectConfig, validateObjectValue } from './core/validation.js';
import { setPointerDeps, isPointerAtt, getPointerConfig, validatePointerTargets } from './core/pointers.js';
import { setCorrelationDeps, initCorrelationConfig, calculateCorrelation, analyzeAllPairs } from './views/correlation.js';
import { setMatrixDeps, initMatrixView, matrixToNumeric, matrixHeatmapColor, calculateMatrix, initMultivariateView, updateMultivariateUI } from './views/matrix.js';
import { setLookupDeps, isLookupAtt, getLookupConfig, validateLookupPaths, resolveLookupPath, resolveLookupColumnDef } from './core/lookups.js';
import { setDerivedDeps, isDerivedAtt, getDerivedConfig, resolveDerivedCell, isDerivedColumn, clearDerivedCache, canAuthorDerived } from './core/derived.js';
import { setConditionalDeps } from './core/conditional.js';
import { setAuditDeps, isAuditAtt, getAuditKind, isCreatedAudit, isModifiedAudit, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay, stampAuditFields } from './core/audit.js';
import { setAssociationDeps, isAssociationAtt, getAssociationConfig, validateAssociationCounterparts, createEmptyAssociationRelation, configureAssociationRelation, buildAssociationDisplayRelation, syncAssociationDisplay, getNextAssociationId, getAssociationColumnIndices } from './core/associations.js';
import { setHierarchyDeps, getHierarchyParentId, navigateHierarchyUp, navigateHierarchyDown, countDirectChildren, countAllDescendants, getAllDescendantValues, wouldCreateHierarchyCycle, buildHierarchyPath, getHierarchyAscendants, getHierarchyDescendantIds, getHierarchyPathString, deriveHierarchyAscendants, deriveHierarchyDescendants, deriveHierarchyPath, computeHierarchyChildsColumn, buildChildrenCountMap, isHierarchyLeaf } from './core/hierarchy.js';
import { setClusteringDeps, runClustering, addClustersAsColumn, kMeansClustering, applyCollisionDetection, tSNE, computeJointProbabilities, renderDiagram, setupDiagramClickHandler, handleDiagramClick, showDiagramPopup, hideDiagramPopup, closeDiagramPopupOnOutsideClick, reinitRelationFromStructure, stripBase64FromFileColumns } from './views/clustering.js';
import { setSavedDeps, initSavedView, createSavedSnapshot, createSavedSnapshotMulti, restoreSavedSnapshot, deleteSavedView, renderSavedViewsList } from './views/saved.js';
import { setSortingDeps, applySorting, compareValues, buildCollator, showSortPanelDialog } from './core/sorting.js';
import { setAIDeps, renderAiPromptsList, ensureAiHistoryRelation, renderAiHistoryRelation, addAiHistoryEntry, fetchAIModels, populateModelSelect, initAIView } from './views/ai.js';
import { setVirtualRelationsDeps, buildVirtualRelationFromPipeline, isVirtualRelation, createVirtualRecord } from './core/virtual-relations.js';
import { recomputeRelation } from './data/sync-pending.js';
import { setAdvancedSearchDeps, getOperatorsForType, buildCriterionRow, evaluateCriterion, evaluateGroup, executePipelineOp, executeSetOp, executeJoinOp, executeGroupByOp, executeAdvancedSearch, pipelineToPortable, pipelineFromPortable, saveAdvancedSearch, loadAdvancedSearch, deleteAdvancedSearch, showSaveSearchDialog, showAdvancedSearchPanel, buildAlwaysVisibleOptionsHtml, buildSuperadminOptionsHtml, handleAlwaysVisibleAction, getInputTypeForColumn, criteriaToPortable, criteriaFromPortable, findSharedColumns, rowMatchesOnColumns } from './ui/advanced-search.js';
import { setPivotDeps, getCategoricalOrNumericColumns, initPivotConfig, renderPivotValuesConfig, computePivotData, generatePivotTable, renderPivotChart, downloadPivotChart, getAggLabels, getAggShortLabels, CHART_COLORS } from './views/pivot.js';
import { setMultiOpsDeps, getMultiOperationsList, buildMultiOptionsHtml, buildMultiOptionsMenuHtml, handleMultiAction, buildMultiPanelNavigationHtml, alignMultiPanelFieldHeights, renderMultiPanelContent, setupMultiPanelSyncScroll, setupMergeRadioEvents, setupMultiPanelNavEvents, findNextAvailablePos, showMultiEditDialog, showGroupEditDialog, showMergeDialog, showMultiCopyDialog, showMultiDeleteDialog } from './ui/multi-operations.js';
import { setColumnMenuDeps, showColumnMenu, handleColumnMenuAction, showColumnsVisibilityDialog, applyPositionFilter, applyOutliersFilter, applyBinning, applyColorBinning, showBinIntervalsPopup, applyColorScale, showIconSetDialog, openFilterDialogForColumn, showFilterValuesDialog, showFilterComparisonDialog, showFilterTextCriteriaDialog, showStatisticsPanel, closeAllMenus, closeChildDialogs, hasActiveFilter, removeColumn, removeSelectedColumns, showDataBarColorDialog, showActiveFilterColorDialog, applyActiveFilterColor, toggleGroupBy, groupByAllColumns, expandRelationColumn, expandRelationColumnThis, showGroupColumnsDialog, groupColumnsIntoRelation, adjustMenuPosition, countSyllables, getColumnUniqueColors, showBinningHelpDialog, ICON_SETS } from './ui/column-menu.js';
import { setSelectionDeps, cloneRelationForSelection, sortItemsForSelection, getIdColumnIndex, getSelectionRowId, setupSelectionSearch, selectionSearchHtml, openSelectOneDialog, openSelectManyDialog, openChooseManyDialog } from './ui/selection-dialogs.js';
import { setCellRendererDeps, buildAssociationCell, createEmptyPointerRelation, getNextPointerId, getColumnDateConfig, isAttDateColumn, getAttDateNumeric, numericToGregorianDisplay, componentsToNumeric, buildCalendarPanel, buildCalendarDateInput, buildMultiInput, buildPointerCell, openPointerSelect, addPointerRecord, removePointerRecord, openAssociationSelect, addAssociationBidirectional, removeAssociationRecord, syncCounterpartAssociation, handleAssocAddFromToolbar, showCounterpartPicker, getAssociatedForeignKeys, findIdColIdx, getCounterpartOccupiedIds, performAssocAdd, rebuildAssociations, openAssocSelectManyDialog, resolveAssociationFkLabel, buildAssociationCompanionDropdown, openRelationInNewTab } from './ui/cell-renderers.js';
import { setStructureDeps, getAllKindTypes, getAttKindFromType, buildStructureColumnRows, convertValueForKindChange, canConvertKind, buildKindSelect, buildRelOptionsPanel, buildRelationInfoPanel, renderStructure, renderColumnEditor, applySingleStructureChange, applyAllStructureChanges, initDiagramView } from './views/structure.js';
import { setSchemaDeps, filterRelOptionsDefaults, expandRelOptionsWithDefaults, cleanRelationOutputFull, cleanRelationOutput, filterAttDefaults, expandAttToFull, cleanColumnsCompact, cleanColumnsFull, resolveRelOptionsNamedReferences, unresolveRelOptionsNamedReferences, prepareRelationForOutput, outputRelationState, outputRelationStateFull, outputToConsoleAndElements } from './data/schema.js';
import { setBundleStorageMode, getBundleStorageMode, initBundleStorageModeFromStorage, applyBundleStorageFromInput, resolveBundleStorageMode, BUNDLE_STORAGE_PREF_KEY } from './data/bundle-storage.js';
import { setOptionsDeps, loadOptionsFromSource, invalidateOptionsSourceCache, getResolvedOptions, getColumnOptions, resolveOptionsForDisplay, getRawOptions, getFixedOptions, getRecentlyUsedOptions, getMostUsedOptions, getSelectSupplementaryOptions, getAssociationSupplementaryOptions, updateRecentlyUsed, recalcMostUsed, updateSelectSupplementaryOnSave, recalcMostUsedForAllSelectColumns } from './core/options.js';
import { setStatisticsDeps, calculateStatistics } from './core/statistics.js';
import { setFilteringDeps, applyFilters, matchesCriteria, getUniqueValuesForColumn, parseTimeToMs, applyQuickSearch, filterByQuickSearch, buildSearchInputHtml } from './core/filtering.js';
import { setCellEditorDeps, createInputForType, getInputType, getInputSizeClass, formatValueForInput } from './ui/cell-editors.js';
import { parseCSV, detectCSVSeparator, parseCSVLine, parseJSONFile, parseXMLFile, parseHTMLFile, parseExcelXML } from './data/parsers.js';
import { setRowOpsDeps, showRowOperationsMenu, handleRowOperation, getNextNegativeId, isAttVisibleInOperation, isAttIncludedInNewFast, generateRowFormattedContent, formatValueForViewDisplay, injectDatapotViewUi, initRelationFieldsInContainer, initMultiInputsInContainer, buildI18nEditor, buildArrayOfObjectsEditor, buildObjectEditor, initI18nEditorsInContainer, initObjectEditorsInContainer, initCalendarDateEditorsInContainer, initNumberEditorsInContainer, initColorEditorsInContainer, initSpecialKindEditorsInContainer, showColorPaletteForInput, showNamedColorsDialog, createEmptyFileRelation, processFilesForRelation, initFileFieldsInContainer, renderFileGallery, closeRowOperationPanel, showRowViewDialog, showRowCopyDialog, showRowDeleteDialog, showRowNewDialog, showRowPaperFormDialog, showRowPrintDialog, showRowEditDialog, showNestedRelationDialog, openNestedRelationDialog, focusFirstElement, showContentBasedOnMode, showContentInDetailPanel, showContentInPopup, clearDetailPanel, showNestedRelationDialogFromData, updateRelationFromInput } from './ui/row-operations.js';
import { setDemoDeps, generateDemoRelation, generateDemoDataForEntity, generateNumberFromDistributions, getColumnGenerationInfo, getDemoGeneratorNames, getDistributionNames, getDistributionParams, getDistributionRangeWarning } from './core/demo.js';
import { setCardsDeps, renderCardsView } from './views/cards.js';
import { setFeedbackDeps, showFeedbackDialog } from './ui/feedback-dialog.js';
import { setFeedbackManagerDeps, showFeedbackManager } from './ui/feedback-manager.js';
import { setLessonPanelDeps, showLessonPanel, closeLessonPanel, openLessonPanelOnLesson, shouldShowLessonIcon } from './ui/lesson-panel.js';
import { setDemoModeDeps, enterDemoMode, exitDemoMode, isDemoActive } from './ui/demo-mode.js';
import { setAccordionDeps, buildAccordionSelectWidget, initAccordionSelectsInContainer } from './ui/accordion.js';
import { renderSchemaNav, destroySchemaNav } from './ui/schema-nav.js';
import { initSyncPanel } from './ui/sync-panel.js';
import { initDatapotInbox } from './ui/datapot-inbox.js';
import { initCdmMenu, toggleCdmMenu } from './ui/cdm-menu.js';
import { ALL_CDM_ENTITIES } from './cdm/cdm-entities.js';
let ALL_SCHEMA_ENTITIES = null;
import { setInheritanceDeps, getIsAChain, getCanBeChildren, getCanBeTree, getInheritedColumns, cascadeUpCreate, cascadeDelete, countLinkedAncestorRows, countLinkedTypeRows, cascadeDownCreate, resolveInstanceData, getActiveTypes, addMixinType, removeMixinType, getEntityFieldsBySection, showSpecializeDialog, buildActiveTypeBadges, buildSectionedForm, ensureInstanceColumns, buildIsAEditPanel, saveIsAEditPanel } from './core/inheritance.js';
import { setTemplateDeps, isTemplateMode, getActiveItems, setActiveItems, getTemplateNames, getTemplateNamesAcrossAllEntities, getTemplateInfo, ensureTemplateItems, applyTemplate, deleteTemplate, renameTemplate, canManageTemplates, showTemplateEnterDialog, showTemplateApplyDialog, showTemplateManageDialog, enterTemplateMode, exitTemplateMode, syncItemsForMode, renderTemplateTopBar, hideTemplateTopBar, persistTemplates, restoreTemplatesForRelation } from './core/templates.js';
import { resolveColumnKind, getActiveKind, isMultiType, getMultiBaseType, isMultiBehavior, isAttObject, getAtt, getAttProp } from './core/column-introspection.js';
import { getAttI18nTitle, getAttDisplayName, getAttFullName, getI18nText, translateKind, getNamedColorName } from './core/attribute-display.js';
import { showConfirmDialog, showToast, showGenericDialog, renderQrToCanvas, generateQrMatrix } from './ui/dialogs.js';
import { setAgendaDeps, extractAgendaDates, renderAgendaView } from './views/agenda.js';

/**
 * Wraps the imported menu-engine renderer, injecting local dependencies (RBAC, toast, translations, entities).
 * @param {object} menuRel - A relation object describing menu items
 * @param {object} options - Rendering options passed through to the menu engine
 * @returns {HTMLElement|null} The rendered menu DOM element
 */
function renderMenuFromRelation(menuRel, options) {
  return _renderMenuFromRelation(menuRel, options, {
    rbacEnforceMenuVisibility: rbacEnforceMenuVisibility,
    showToast: showToast,
    t: t,
    allEntities: all_entities
  });
}

/**
 * Wraps the imported menu action executor, injecting local dependencies.
 * @param {object} menuItem - The menu item that was clicked
 * @param {Function} onAction - Callback to execute on the action
 * @returns {*} Result of the action execution
 */
function executeMenuAction(menuItem, onAction) {
  return _executeMenuAction(menuItem, onAction, {
    showToast: showToast,
    t: t,
    allEntities: all_entities
  });
}


/**
 * Renders a unified derived cell (lookup OR generic derived) into a td/th element.
 * Derived columns share a single calc/recalc path via resolveDerivedCell(): they are
 * always read-only, and evaluation errors are surfaced explicitly in the cell instead
 * of silently failing or breaking the view.
 *
 * @param {HTMLElement} cellEl - The td/th to render into.
 * @param {object} st - Relation state.
 * @param {number} rowIdx - Row index in st.relation.items.
 * @param {number} colIdx - Column index.
 * @param {boolean} applyCond - Whether to apply conditional formatting on the value.
 * @returns {boolean} True if the column is derived and was handled; false otherwise.
 */
function appendDerivedCellInput(cellEl, st, rowIdx, colIdx, applyCond) {
  const result = resolveDerivedCell(st, rowIdx, colIdx);
  if (!result) return false;
  if (result.error) {
    const span = document.createElement('span');
    span.className = 'relation-cell-derived-error';
    span.textContent = '⚠ ' + result.error;
    span.title = result.error;
    cellEl.classList.add('relation-cell-has-derived-error');
    cellEl.appendChild(span);
    return true;
  }
  if (result.errorInfo) {
    const info = result.errorInfo;
    const msg = (info.messageKey ? tf(info.messageKey, info.params) : info.message) || info.message;
    const isWarning = info.severity === 'warning';
    const span = document.createElement('span');
    span.className = 'relation-cell-lookup-error' + (isWarning ? ' relation-cell-lookup-warning' : '');
    span.textContent = '⚠ ' + msg;
    span.title = msg;
    cellEl.classList.add(isWarning ? 'relation-cell-has-lookup-warning' : 'relation-cell-has-lookup-error');
    cellEl.appendChild(span);
    return true;
  }
  cellEl.appendChild(createInputForType(result.type || 'string', result.value, rowIdx, colIdx, false, st));
  if (applyCond) applyConditionalFormatting(result.value, colIdx, cellEl, rowIdx, st);
  return true;
}


/**
 * Decomposes a columns definition object into parallel arrays of names, types, and attribute configs.
 * Merges attribute objects with DEFAULT_ATT and applies width heuristics (range → 'long', numeric → 'short').
 * @param {object} columns - Map of column name → kind string or attribute object
 * @returns {{names: string[], types: string[], atts: Array<object|string>}} Parallel arrays
 */
function resolveAttColumns(columns) {
  const names = [];
  const types = [];
  const atts = [];
  for (const key of Object.keys(columns)) {
    const val = columns[key];
    names.push(key);
    if (isAttObject(val)) {
      const kind = resolveColumnKind(val);
      types.push(kind);
      const merged = { ...DEFAULT_ATT, ...val };
      if (kind === 'range' && !val.interface_width) {
        merged.interface_width = 'long';
      }
      if (!val.interface_width && (kind === 'number' || kind === 'int' || kind === 'float' || kind === 'multi_int' || kind === 'multi_float')) {
        merged.interface_width = 'short';
      }
      atts.push(merged);
    } else {
      types.push(val);
      atts.push(val);
    }
  }
  return { names, types, atts };
}


/**
 * Reorders a row via drag-and-drop by moving it to a new position and recalculating order column values.
 * Uses odd numbering (1, 3, 5, ...) for order values to allow future insertions between rows.
 * @param {object} st - Relation state
 * @param {number} fromItemIdx - Source row index in items array
 * @param {number} toItemIdx - Target row index
 * @param {boolean} insertBefore - If true, insert before target; otherwise insert after
 * @note Triggers renderTable after reordering; logs the operation
 */
function reorderRowByDragDrop(st, fromItemIdx, toItemIdx, insertBefore) {
  const orderCfg = st.rel_options.order || {};
  const orderColName = orderCfg.Coluna_Order || 'order';
  const orderColIdx = st.columnNames.indexOf(orderColName);
  if (orderColIdx < 0) return;

  const items = st.relation.items;
  if (fromItemIdx < 0 || fromItemIdx >= items.length || toItemIdx < 0 || toItemIdx >= items.length) return;

  const movedRow = items.splice(fromItemIdx, 1)[0];

  let newToIdx = toItemIdx;
  if (fromItemIdx < toItemIdx) newToIdx--;
  if (!insertBefore) newToIdx++;
  if (newToIdx < 0) newToIdx = 0;
  if (newToIdx > items.length) newToIdx = items.length;
  items.splice(newToIdx, 0, movedRow);

  for (let i = 0; i < items.length; i++) {
    items[i][orderColIdx] = (i + 1) * 2 - 1;
  }

  logOperation(st, { type: 'reorder_drag_drop', from: fromItemIdx, to: newToIdx });
  renderTable(st);
}


import { PRODUCTS_JSON, CATEGORIES_JSON, STOCKS_JSON, PRICELISTS_JSON, USERS_JSON, AUDITLOG_JSON, COMPANY_TYPES_JSON, ALL_STOCKS_JSON, DISTRIBUTOR_JSON, ADMIN_DATA_MANAGEMENT_JSON, USER_PREFERENCES_JSON, TEXT_OPTIONS_JSON, COLOR_OPTIONS_JSON, MENUS_JSON, ROLES_JSON, ACTORS_JSON, PERMISSIONS_JSON, STOCK_IMPORTS_STATES_DETAILS_JSON, STOCK_IMPORTS_STATES_JSON, STOCK_IMPORTS_TYPES_JSON, STOCK_IMPORTS_DETAILS_JSON, STOCK_IMPORT_JSON, STOCK_WAREHOUSE_JSON, STOCK_HISTORIC_INVENTORY_DETAIL_JSON, STOCK_HISTORIC_INVENTORY_JSON, STOCK_INVENTORY_DETAIL_JSON, STOCK_INVENTORY_JSON, CATALOG_PRODUCT_CONVERSIONS_JSON, PRODUCT_CATALOG_JSON, PRICELIST_PARTNER_JSON, PRICELIST_PRODUCTS_JSON, ALL_PRICELISTS_JSON, PRODUCT_BRANDS_JSON, PRODUCT_SPECIES_JSON, PRODUCT_FAMILIES_JSON, PRODUCT_CATEGORY_JSON, ALL_PRODUCTS_JSON, ALL_COMPANIES_JSON, INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON, INTERFACE_CLASS_ACTION_USER_JSON, INTERFACE_CLASS_USER_JSON, FEEDBACK_JSON, ENTITIES_AS_JSON } from './entities_as_json.js';

/**
 * Builds a dependency map from source column names to arrays of dependent lookup column indices.
 * Used to know which lookup columns to refresh when a source column value changes.
 * @param {object} st - Relation state; result stored in st.columnDependencies
 * @pattern Modifies state in-place (st.columnDependencies)
 */
function buildColumnDependencies(st) {
  const deps = {};
  for (let colIdx = 0; colIdx < st.columnNames.length; colIdx++) {
    const att = getAtt(st, colIdx);
    if (!isLookupAtt(att)) continue;
    const lookupCfg = getLookupConfig(att);
    if (!lookupCfg || !lookupCfg.path) continue;
    const segments = lookupCfg.path.split('.');
    const firstSeg = segments[0];
    let sourceColName = null;
    if (st.columnNames.includes(firstSeg)) {
      sourceColName = firstSeg;
    }
    if (sourceColName) {
      if (!deps[sourceColName]) deps[sourceColName] = [];
      if (!deps[sourceColName].includes(colIdx)) {
        deps[sourceColName].push(colIdx);
      }
    }
  }
  st.columnDependencies = deps;
}

/**
 * Attaches input/change event listeners to source columns so that dependent lookup columns
 * are automatically re-resolved when source values change. Temporarily mutates the row for
 * resolution, then restores the original value.
 * @param {HTMLElement} container - The DOM container with column inputs
 * @param {object} st - Relation state
 * @param {Array} row - The row data array being edited
 * @issue Temporarily adds row to st.relation.items for new rows — potential race condition
 */
function initLookupDependencyListeners(container, st, row) {
  const deps = st.columnDependencies;
  if (!deps || Object.keys(deps).length === 0) return;

  for (const [sourceColName, dependentColIndices] of Object.entries(deps)) {
    const sourceColIdx = st.columnNames.indexOf(sourceColName);
    if (sourceColIdx < 0) continue;
    const sourceInput = container.querySelector(`[data-col="${sourceColIdx}"]`);
    if (!sourceInput) continue;

    const handler = () => {
      const type = st.columnTypes[sourceColIdx];
      let newVal;
      if (type === 'boolean') {
        newVal = sourceInput.checked;
      } else if (type === 'int') {
        newVal = sourceInput.value === '' ? null : parseInt(sourceInput.value);
      } else if (type === 'float') {
        newVal = sourceInput.value === '' ? null : parseFloat(sourceInput.value);
      } else if (type === 'number') {
        const att = getAtt(st, sourceColIdx);
        const cfg = getNumberConfig(att);
        newVal = sourceInput.value === '' ? null : parseNumberInput(sourceInput.value, cfg);
      } else {
        newVal = sourceInput.value;
      }

      let rowIdx = st.relation.items.indexOf(row);
      const isNewRow = rowIdx < 0;
      const origVal = row[sourceColIdx];
      row[sourceColIdx] = newVal;

      if (isNewRow) {
        st.relation.items.push(row);
        rowIdx = st.relation.items.length - 1;
      }

      for (const depColIdx of dependentColIndices) {
        const depAtt = getAtt(st, depColIdx);
        if (!isLookupAtt(depAtt)) continue;
        const lookupCfg = getLookupConfig(depAtt);
        const resolved = resolveLookupPath(st, rowIdx, lookupCfg.path);
        const resolvedValue = resolved.value;
        const resolvedType = resolved.targetType || 'string';

        const lookupField = container.querySelector(`[data-lookup-col="${depColIdx}"]`);
        if (lookupField) {
          const valueEl = lookupField.querySelector('.row-field-value');
          if (valueEl) {
            valueEl.innerHTML = formatValueForViewDisplay(resolvedValue, resolvedType, st, depColIdx);
          }
          const inputEl = lookupField.querySelector(`[data-col="${depColIdx}"]`);
          if (inputEl) {
            inputEl.value = resolvedValue != null ? resolvedValue : '';
          }
        }
      }

      if (isNewRow) {
        st.relation.items.pop();
      }
      row[sourceColIdx] = origVal;
    };

    sourceInput.addEventListener('input', handler);
    sourceInput.addEventListener('change', handler);
  }
}

/**
 * Inserts a new column into the columns_visible ordering right after a source column.
 * Creates columns_visible if it doesn't exist. Logs the reorder operation.
 * @param {object} st - Relation state
 * @param {string} sourceColName - The column after which to insert
 * @param {string} newColName - The new column name to insert
 */
function insertColumnAfterInVisible(st, sourceColName, newColName) {
  let cv = getColumnsVisible(st);
  if (!cv) {
    cv = {};
    st.columnNames.forEach(name => { cv[name] = 0; });
  }
  if (!(newColName in cv)) {
    cv[newColName] = 0;
  }
  const entries = Object.entries(cv);
  const newEntries = entries.filter(([k]) => k !== newColName);
  const sourceIdx = newEntries.findIndex(([k]) => k === sourceColName);
  if (sourceIdx !== -1) {
    newEntries.splice(sourceIdx + 1, 0, [newColName, 0]);
  } else {
    newEntries.push([newColName, 0]);
  }
  const reordered = {};
  newEntries.forEach(([k, v]) => { reordered[k] = v; });
  setColumnsVisible(st, reordered);
  logOperation(st, { op: 'columns_visible_reorder', source_column: sourceColName, new_column: newColName });
}

/**
 * Returns an array of column indices in their visible order, respecting columns_visible config.
 * If no columns_visible config exists, returns all column indices in natural order.
 * @param {object} st - Relation state
 * @returns {number[]} Ordered array of visible column indices
 */
function getVisibleColumnIndices(st) {
  const cv = getColumnsVisible(st);
  if (!cv || Object.keys(cv).length === 0) {
    return st.columnNames.map((_, idx) => idx).filter(idx => isColumnVisible(st, idx));
  }
  const indices = [];
  for (const colName of Object.keys(cv)) {
    const idx = st.columnNames.indexOf(colName);
    if (idx !== -1 && isColumnVisible(st, idx)) indices.push(idx);
  }
  return indices;
}

/**
 * Gets the configured width for a column from columns_visible config.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {number} Width value (0 if not configured or no columns_visible)
 */
function getColumnWidth(st, colIdx) {
  const cv = getColumnsVisible(st);
  if (!cv) return 0;
  const name = st.columnNames[colIdx];
  return cv[name] || 0;
}

/**
 * Checks if a column is visible. All columns are visible when no columns_visible config exists.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {boolean} True if the column should be displayed
 */
function isColumnVisible(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att && att.visible_in_list === false) return false;
  const cv = getColumnsVisible(st);
  if (!cv || Object.keys(cv).length === 0) return true;
  return st.columnNames[colIdx] in cv;
}

/**
 * Gets the DOM container element for a relation state instance.
 * Prefers st.container (direct reference) over DOM lookup by UID class.
 * @param {object} st - Relation state
 * @returns {HTMLElement|null} The container element
 */
function getRelationContainer(st) {
  if (st.container) return st.container;
  return document.querySelector('.relation_' + st.uid);
}

/**
 * Queries a single element within the relation container scope.
 * @param {string} selector - CSS selector
 * @param {object} [st=state] - Relation state (defaults to global state)
 * @returns {HTMLElement|null} The matched element
 */
function el(selector, st = state) {
  const container = getRelationContainer(st);
  if (!container) return null;
  return container.querySelector(selector);
}

/**
 * Queries all elements within the relation container scope.
 * @param {string} selector - CSS selector
 * @param {object} [st=state] - Relation state
 * @returns {NodeList|Array} The matched elements
 */
function elAll(selector, st = state) {
  const container = getRelationContainer(st);
  if (!container) return [];
  return container.querySelectorAll(selector);
}

/**
 * Queries a single element within the main panel only, excluding nested relation instances.
 * Filters out elements inside `.relation_*` or `.ai-history-container` subtrees.
 * @param {string} selector - CSS selector
 * @param {object} [st=state] - Relation state
 * @returns {HTMLElement|null} First matching element not inside a nested relation
 */
function elMain(selector, st = state) {
  const container = getRelationContainer(st);
  if (!container) return null;
  const mainPanel = container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
  const scope = mainPanel || container;
  const all = scope.querySelectorAll(selector);
  for (const node of all) {
    if (!isInsideNestedRelation(node, scope)) return node;
  }
  return null;
}

/**
 * Queries all elements within the main panel, excluding nested relation instances.
 * @param {string} selector - CSS selector
 * @param {object} [st=state] - Relation state
 * @returns {Array<HTMLElement>} Matching elements not inside nested relations
 */
function elAllMain(selector, st = state) {
  const container = getRelationContainer(st);
  if (!container) return [];
  const mainPanel = container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
  const scope = mainPanel || container;
  const all = scope.querySelectorAll(selector);
  const result = [];
  for (const node of all) {
    if (!isInsideNestedRelation(node, scope)) result.push(node);
  }
  return result;
}

/**
 * Checks if a DOM node is inside a nested relation container or AI history container,
 * walking up the DOM tree until reaching the stopAt boundary.
 * @param {HTMLElement} node - The node to check
 * @param {HTMLElement} stopAt - The boundary element to stop traversal
 * @returns {boolean} True if the node is inside a nested relation
 */
function isInsideNestedRelation(node, stopAt) {
  let parent = node.parentElement;
  while (parent && parent !== stopAt) {
    if (parent.classList.contains('ai-history-container')) return true;
    for (const cls of parent.classList) {
      if (cls.startsWith('relation_')) return true;
    }
    parent = parent.parentElement;
  }
  return false;
}

/**
 * Gets the detail panel element for a relation instance.
 * @param {object} [st=state] - Relation state
 * @returns {HTMLElement|null} The detail panel DOM element
 */
function getDetailPanel(st = state) {
  return el('.relation-detail-panel', st);
}

/**
 * Updates the flex wrapper's CSS class based on whether the detail panel has content.
 * Adds 'has-detail' class when detail panel is populated, removes it when empty.
 * Should be called after adding/removing content to the detail panel.
 * @param {object} [st=state] - Relation state
 */
function updateDetailPanelState(st = state) {
  const wrapper = el('.relation-flex-wrapper', st);
  const detailPanel = getDetailPanel(st);
  if (!wrapper || !detailPanel) return;
  
  if (detailPanel.children.length > 0 || detailPanel.textContent.trim()) {
    wrapper.classList.add('has-detail');
  } else {
    wrapper.classList.remove('has-detail');
  }
}

/**
 * Checks if hierarchy view should be active for this relation.
 * Requires show_hierarchy option AND a valid hierarchy_column that exists in the relation.
 * @param {object} st - Relation state
 * @returns {boolean} True if hierarchy should be displayed
 */
function shouldShowHierarchy(st) {
  if (!st.rel_options.show_hierarchy) return false;
  const hierarchyColumn = st.rel_options.hierarchy_column;
  if (!hierarchyColumn) return false;
  return st.columnNames.includes(hierarchyColumn);
}

/**
 * Checks if the maximum cardinality constraint has been reached (no more rows can be added).
 * @param {object} st - Relation state
 * @returns {boolean} True if max cardinality is set and item count has reached it
 */
function isCardinalityMaxReached(st) {
  const max = st.rel_options.cardinality_max;
  if (max === null || max === undefined) return false;
  return st.relation.items.length >= max;
}

/**
 * Checks if the minimum cardinality constraint is not yet met (too few rows).
 * @param {object} st - Relation state
 * @returns {boolean} True if min cardinality is set and item count is below it
 */
function isCardinalityMinUnmet(st) {
  const min = st.rel_options.cardinality_min;
  if (!min || min <= 0) return false;
  return st.relation.items.length < min;
}




/**
 * Checks if an attribute definition is a range type (has 'range' in attribute_kind).
 * @param {object} att - Attribute definition object
 * @returns {boolean} True if this is a range attribute
 */
function isRangeAtt(att) {
  if (!att || typeof att !== 'object') return false;
  return Array.isArray(att.attribute_kind) && att.attribute_kind.includes('range');
}

/**
 * Extracts range configuration (min/max bounds) from a range attribute.
 * @param {object} att - Attribute definition object
 * @returns {{min: number, max: number|null}} Range bounds with defaults
 */
function getRangeConfig(att) {
  if (!isRangeAtt(att)) return { min: 0, max: null };
  const cfg = att.range || {};
  return { min: cfg.min ?? 0, max: cfg.max ?? null };
}




/**
 * Parses a JSON string into a validated relation object. Validates pot='relation', columns object,
 * and items array. Applies DEFAULT_REL_OPTIONS for missing options, normalizes column kinds
 * (e.g., 'multilinestring' → 'textarea'), migrates deprecated view options
 * (Correlation/Diagram → Analysis), and ensures options/log exist.
 * @param {string} jsonStr - JSON string to parse
 * @returns {{success: boolean, data?: object, error?: string}} Parse result with data or error
 */
function parseRelation(jsonStr) {
  try {
    const data = JSON.parse(jsonStr);
    if (data.pot !== 'relation') {
      throw new Error('Invalid relation: pot must be "relation"');
    }
    if (typeof data.columns !== 'object' || data.columns === null) {
      throw new Error('Invalid relation: columns must be an object');
    }
    if (!Array.isArray(data.items)) {
      throw new Error('Invalid relation: items must be an array');
    }
    
    for (const key in data.columns) {
      if (typeof data.columns[key] === 'string' && data.columns[key] === 'multilinestring') data.columns[key] = 'textarea';
    }
    
    // Apply default rel_options if not present or incomplete
    const parsedRelOptions = data.rel_options || {};
    data.rel_options = {
      editable: parsedRelOptions.editable ?? DEFAULT_REL_OPTIONS.editable,
      show_multicheck: parsedRelOptions.show_multicheck ?? DEFAULT_REL_OPTIONS.show_multicheck,
      show_natural_order: parsedRelOptions.show_natural_order ?? DEFAULT_REL_OPTIONS.show_natural_order,
      show_id: parsedRelOptions.show_id ?? DEFAULT_REL_OPTIONS.show_id,
      show_column_kind: parsedRelOptions.show_column_kind ?? DEFAULT_REL_OPTIONS.show_column_kind,
      show_stats: parsedRelOptions.show_stats ?? DEFAULT_REL_OPTIONS.show_stats,
      show_hierarchy: parsedRelOptions.show_hierarchy ?? DEFAULT_REL_OPTIONS.show_hierarchy,
      hierarchy_column: parsedRelOptions.hierarchy_column ?? DEFAULT_REL_OPTIONS.hierarchy_column,
      hierarchy_show_column: parsedRelOptions.hierarchy_show_column ?? DEFAULT_REL_OPTIONS.hierarchy_show_column,
      hierarchy_root_value: parsedRelOptions.hierarchy_root_value ?? DEFAULT_REL_OPTIONS.hierarchy_root_value,
      hierarchy_initial_value: parsedRelOptions.hierarchy_initial_value ?? DEFAULT_REL_OPTIONS.hierarchy_initial_value,
      single_item_mode: parsedRelOptions.single_item_mode ?? DEFAULT_REL_OPTIONS.single_item_mode,
      label_field_top_down: parsedRelOptions.label_field_top_down ?? DEFAULT_REL_OPTIONS.label_field_top_down,
      OnDoubleClickAction: parsedRelOptions.OnDoubleClickAction ?? DEFAULT_REL_OPTIONS.OnDoubleClickAction,
      composite_storage_mode: parsedRelOptions.composite_storage_mode ?? DEFAULT_REL_OPTIONS.composite_storage_mode,
      show_templates: resolveShowTemplatesFlag(parsedRelOptions),
      general_view_options: parsedRelOptions.general_view_options ?? [...DEFAULT_REL_OPTIONS.general_view_options],
      general_always_visible_options: parsedRelOptions.general_always_visible_options ?? [...DEFAULT_REL_OPTIONS.general_always_visible_options],
      general_superadmin_options: parsedRelOptions.general_superadmin_options ?? [...DEFAULT_REL_OPTIONS.general_superadmin_options],
      general_line_options: parsedRelOptions.general_line_options ?? [...DEFAULT_REL_OPTIONS.general_line_options],
      general_multi_options: parsedRelOptions.general_multi_options ?? [...DEFAULT_REL_OPTIONS.general_multi_options],
      show_filter_comparison: parsedRelOptions.show_filter_comparison ?? DEFAULT_REL_OPTIONS.show_filter_comparison,
      show_filter_criteria: parsedRelOptions.show_filter_criteria ?? DEFAULT_REL_OPTIONS.show_filter_criteria,
      show_filter_topn: parsedRelOptions.show_filter_topn ?? DEFAULT_REL_OPTIONS.show_filter_topn,
      show_filter_outliers: parsedRelOptions.show_filter_outliers ?? DEFAULT_REL_OPTIONS.show_filter_outliers,
      show_binning: parsedRelOptions.show_binning ?? DEFAULT_REL_OPTIONS.show_binning,
      show_derived_columns: parsedRelOptions.show_derived_columns ?? DEFAULT_REL_OPTIONS.show_derived_columns,
      show_cartesian_product: parsedRelOptions.show_cartesian_product ?? DEFAULT_REL_OPTIONS.show_cartesian_product,
      show_formatting: parsedRelOptions.show_formatting ?? DEFAULT_REL_OPTIONS.show_formatting,
      show_groupby: parsedRelOptions.show_groupby ?? DEFAULT_REL_OPTIONS.show_groupby,
      kind_specific: parsedRelOptions.kind_specific ?? DEFAULT_REL_OPTIONS.kind_specific,
      cardinality_min: parsedRelOptions.cardinality_min ?? DEFAULT_REL_OPTIONS.cardinality_min,
      cardinality_max: parsedRelOptions.cardinality_max ?? DEFAULT_REL_OPTIONS.cardinality_max,
      unique_candidate_keys: parsedRelOptions.unique_candidate_keys ?? DEFAULT_REL_OPTIONS.unique_candidate_keys
    };

    const gvo = data.rel_options.general_view_options;
    const hasCorr = gvo.indexOf('Correlation');
    const hasDiag = gvo.indexOf('Diagram');
    const hasAnalysis = gvo.indexOf('Analysis');
    if ((hasCorr >= 0 || hasDiag >= 0) && hasAnalysis < 0) {
      const insertAt = hasCorr >= 0 ? hasCorr : hasDiag;
      gvo.splice(insertAt, 0, 'Analysis');
    }
    if (hasCorr >= 0) gvo.splice(gvo.indexOf('Correlation'), 1);
    if (hasDiag >= 0) gvo.splice(gvo.indexOf('Diagram'), 1);
    
    // Ensure options exists
    if (!data.options) {
      data.options = {};
    }
    if (!data.log) data.log = [];

    applyBundleStorageFromInput(data, resolveBundleStorageMode(data.rel_options));

    return { success: true, data };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Applies group-by logic to filtered indices, producing a Map of group keys to {keyValues, indices}.
 * Clears grouped data if no group-by columns are configured.
 * @param {object} [st=state] - Relation state
 * @pattern Uses JSON.stringify for composite key generation from multi-column grouping
 */
function resolveGroupValue(st, rowIdx, colIdx) {
  const r = resolveDerivedCell(st, rowIdx, colIdx);
  if (r) return r.error ? null : r.value;
  return st.relation.items[rowIdx][colIdx];
}

function applyGroupBy(st = state) {
  const groupCols = getGroupByColumns(st);
  if (groupCols.length === 0) {
    setGroupedData(st, null);
    return;
  }
  
  const groups = new Map();
  
  getFilteredIndices(st).forEach(idx => {
    const keyValues = groupCols.map(colIdx => resolveGroupValue(st, idx, colIdx));
    const key = keyValues.map(v => JSON.stringify(v)).join('|');
    
    if (!groups.has(key)) {
      groups.set(key, {
        keyValues: keyValues,
        indices: []
      });
    }
    groups.get(key).indices.push(idx);
  });
  
  setGroupedData(st, groups);
}

/**
 * Returns column metadata for visible (non-grouped-by) columns, unless groupAllKeepVisible is set.
 * @param {object} [st=state] - Relation state
 * @returns {Array<{name: string, type: string, idx: number}>} Visible column descriptors
 */
function getVisibleColumns(st = state) {
  const keepVisible = getUiState(st).groupAllKeepVisible;
  return st.columnNames
    .map((name, idx) => ({ name, type: st.columnTypes[idx], idx }))
    .filter(({ idx }) => isColumnVisible(st, idx) && (keepVisible || !getGroupByColumns(st).includes(idx)));
}

import { formatCellValue } from './core/cell-format.js';

import { KNOWN_COLUMN_KINDS, KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE, KNOWN_ATT_KEYS, getKnownRelOptionsKeys, KNOWN_RELATION_KEYS, checkRelationIntegrity, performIntegrityCheck } from './data/integrity.js';
import { getExportItems, exportToCSV, exportToExcelXML, exportToXML, escapeXML, exportToHTML, exportToTSV, exportToSQL, exportToCassandraCQL, exportToFirebaseJSON, exportToInfluxDBLineProtocol, exportToDBUnitXML, downloadFile, openInNewTab, showExportDialog, getMimeType, interpolateTemplate } from './data/export.js';
import { showImportDialog } from './data/import.js';
import { KIND_REGISTRY, registerKind, getKind, getKindMethod } from './core/kind-registry.js';
import { LOG_LEVELS, rbLog, rbLogAction, rbLogWithContext, clearLog, getLogEntries, getLogRelation } from './core/logger.js';
import { isI18nObject, escapeHtml, escapeAttr, getRelativeLuminance, getWcagContrastRatio, getContrastTextColor, computeQuartile, generateUID, resolveSingleItemMode, logOperation, buildRowRecord, getRowId, getRowIdByIdx, resolveGroupDynamicItems } from './core/utils.js';
import { relationsRegistry, state, relationInstances, initializeUiState, serializeFilters, deserializeFilters, serializeUiState, deserializeUiState, registerRelation, unregisterRelation, findRelation, createRelationState, getUiState, getSelectedRows, setSelectedRows, getSortCriteria, setSortCriteria, getFilters, setFilters, getFormatting, setFormatting, getGroupByColumns, setGroupByColumns, getGroupedData, setGroupedData, getExpandedGroups, setExpandedGroups, getGroupBySelectedValues, setGroupBySelectedValues, getSelectedColumns, setSelectedColumns, getPivotConfig, setPivotConfig, getDiagramNodes, setDiagramNodes, getFilteredIndices, setFilteredIndices, getSortedIndices, setSortedIndices, getQuickSearchText, setQuickSearchText, getColumnsVisible, setColumnsVisible, saveCurrentViewAsDefault, getBinning, setBinning, getBinningConfig, setBinningConfig, getCurrentView, setCurrentView, getPageSize, setPageSize, getCurrentPage, setCurrentPage, getManualResizeHeight, setManualResizeHeight, getCardsPageSize, setCardsPageSize, getCardsCurrentPage, setCardsCurrentPage, getHighlightedRow, setHighlightedRow, getCurrentHierarchyValue, setCurrentHierarchyValue, getShowAllDescendants, setShowAllDescendants } from './core/state.js';

setMathAnalysisDeps({
  getSortedIndices,
  matrixToNumeric,
  escapeHtml,
  getUiState,
  state,
  t: function(k) { return (window.t || function(x) { return x; })(k); }
});

_setRbacDeps({
  allEntities: all_entities,
  getAttFn: getAtt
});

setPointerDeps({
  all_entities: all_entities
});

setCorrelationDeps({
  state,
  el,
  getAtt,
  getCategoricalOrNumericColumns
});

setMatrixDeps({
  state,
  getAtt,
  escapeHtml,
  getSortedIndices,
  getUiState,
  runMultivariate
});

setAssociationDeps({
  all_entities: all_entities
});

setLookupDeps({
  all_entities: all_entities,
  isAssociationAtt: isAssociationAtt,
  getAssociationConfig: getAssociationConfig,
  resolveColumnKind: resolveColumnKind,
  isAttObject: isAttObject
});

setDerivedDeps({
  all_entities: all_entities,
  getAtt: getAtt,
  resolveLookupPath: resolveLookupPath,
  isLookupAtt: isLookupAtt,
  getLookupConfig: getLookupConfig,
  resolveColumnKind: resolveColumnKind,
  checkPermission: checkPermission,
  getUiState: getUiState
});

setConditionalDeps({
  all_entities: all_entities,
  resolveLookupPath: resolveLookupPath,
  isLookupAtt: isLookupAtt,
  getLookupConfig: getLookupConfig,
  formatValueForViewDisplay: formatValueForViewDisplay,
  showToast: showToast
});

setAuditDeps({
  getAtt: getAtt,
  t: function(k) { return (window.t || function(x) { return x; })(k); }
});

setDemoDeps({
  generateGuid: generateGuid,
  generateUlid: generateUlid,
  gregorianToJDN: gregorianToJDN,
  resolveColumnKind: resolveColumnKind,
  isAttObject: isAttObject,
  isMultiType: isMultiType,
  getMultiBaseType: getMultiBaseType,
  isAuditAtt: isAuditAtt,
  getAuditKind: getAuditKind,
  createEmptyFileRelation: createEmptyFileRelation,
  getAtt: getAtt,
  getColumnOptions: getColumnOptions,
  all_entities: all_entities,
  getPointerConfig: getPointerConfig,
  getAssociationConfig: getAssociationConfig,
  createEmptyPointerRelation: createEmptyPointerRelation,
  createEmptyAssociationRelation: createEmptyAssociationRelation,
  configureAssociationRelation: configureAssociationRelation,
  getAssociationColumnIndices: getAssociationColumnIndices,
  isAssociationAtt: isAssociationAtt,
  getNextAssociationId: getNextAssociationId
});

setInheritanceDeps({
  all_entities: all_entities,
  getAtt: getAtt,
  resolveColumnKind: resolveColumnKind,
  resolveAttColumns: resolveAttColumns,
  generateGuid: generateGuid,
  getNextNegativeId: getNextNegativeId,
  showToast: showToast,
  renderTable: renderTable
});

setTemplateDeps({
  all_entities: all_entities,
  getNextNegativeId: getNextNegativeId,
  generateGuid: generateGuid,
  generateUlid: generateUlid,
  generateFid: generateFid,
  resolveColumnKind: resolveColumnKind,
  showToast: showToast,
  renderTable: renderTable
});

// Safety net: flush template row edits to localStorage on unload, in case the user
// reloads/closes while in template mode without an intervening re-render.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', function() {
    if (isTemplateMode()) persistTemplates();
  });
}

setAgendaDeps({
  elMain: elMain,
  numericToGregorianDisplay: numericToGregorianDisplay
});

setCardsDeps({
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  el: el,
  escapeHtml: escapeHtml,
  getAtt: getAtt,
  getAttDisplayName: getAttDisplayName,
  formatCellValue: formatCellValue,
  getColumnOptions: getColumnOptions,
  buildMultiOptionsMenuHtml: buildMultiOptionsMenuHtml,
  handleMultiAction: handleMultiAction,
  shouldShowHierarchy: shouldShowHierarchy,
  showNestedRelationDialog: showNestedRelationDialog,
  closeAllMenus: closeAllMenus,
  showGenericDialog: showGenericDialog,
  renderQrToCanvas: renderQrToCanvas,
  applyFilters: applyFilters,
  applySorting: applySorting,
  handleRowOperation: handleRowOperation
});

setSavedDeps({
  showToast: showToast,
  applyFilters: applyFilters,
  applySorting: applySorting,
  switchView: switchView,
  switchViewForInstance: switchViewForInstance,
  loadAdvancedSearch: loadAdvancedSearch,
  deleteAdvancedSearch: deleteAdvancedSearch,
  showAdvancedSearchPanel: showAdvancedSearchPanel
});

setOptionsDeps({
  isAttObject: isAttObject,
  all_entities: all_entities
});

setStatisticsDeps({
  getState: function() { return state; },
  getAtt: getAtt,
  isMultiBehavior: isMultiBehavior,
  getMultiBaseType: getMultiBaseType,
  isAttDateColumn: isAttDateColumn,
  getAttDateNumeric: getAttDateNumeric,
  numericToGregorianDisplay: numericToGregorianDisplay,
  isDerivedColumn: isDerivedColumn,
  resolveDerivedCell: resolveDerivedCell
});

setFilteringDeps({
  state: state,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  shouldShowHierarchy: shouldShowHierarchy,
  getVisibleColumnIndices: getVisibleColumnIndices,
  resolveDerivedCell: resolveDerivedCell
});

setCellEditorDeps({
  getAtt: getAtt,
  getColumnOptions: getColumnOptions,
  resolveOptionsForDisplay: resolveOptionsForDisplay,
  buildAccordionSelectWidget: buildAccordionSelectWidget,
  buildCalendarDateInput: buildCalendarDateInput,
  buildMultiInput: buildMultiInput,
  buildAssociationCell: buildAssociationCell,
  buildPointerCell: buildPointerCell,
  getNamedColorName: getNamedColorName,
  isAttDateColumn: isAttDateColumn,
  getAttDateNumeric: getAttDateNumeric,
  numericToGregorianDisplay: numericToGregorianDisplay,
  getColumnDateConfig: getColumnDateConfig,
  showToast: showToast,
  logOperation: logOperation,
  getRowId: getRowId,
  applyAttInputProps: applyAttInputProps,
  wrapWithAttProps: wrapWithAttProps,
  getI18nText: getI18nText
});

setSortingDeps({
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  getAttDateNumeric: getAttDateNumeric,
  filterByQuickSearch: filterByQuickSearch,
  getAttDisplayName: getAttDisplayName,
  translateKind: translateKind,
  closeAllMenus: closeAllMenus,
  renderTable: renderTable,
  showToast: showToast,
  resolveDerivedCell: resolveDerivedCell
});

setAIDeps({
  el: el,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  showToast: showToast,
  askAI: askAI,
  initRelationInstance: initRelationInstance
});

setPivotDeps({
  state: state,
  getAtt: getAtt,
  isAssociationAtt: isAssociationAtt,
  escapeHtml: escapeHtml,
  el: el,
  showToast: showToast,
  getColumnOptions: getColumnOptions,
  getSortedIndices: getSortedIndices,
  getPivotConfig: getPivotConfig,
  isDerivedColumn: isDerivedColumn,
  resolveDerivedCell: resolveDerivedCell,
  t: function(k) { return (window.t || function(x) { return x; })(k); }
});

setMultiOpsDeps({
  state: state,
  el: el,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  tf: function(k, p) { return (window.tf || function(x) { return x; })(k, p); },
  escapeHtml: escapeHtml,
  getAtt: getAtt,
  renderTable: renderTable,
  showToast: showToast,
  showConfirmDialog: showConfirmDialog,
  getSelectedRows: getSelectedRows,
  setSelectedRows: setSelectedRows,
  getSortedIndices: getSortedIndices,
  setSortedIndices: setSortedIndices,
  getFilteredIndices: getFilteredIndices,
  setFilteredIndices: setFilteredIndices,
  getCurrentPage: getCurrentPage,
  setCurrentPage: setCurrentPage,
  getPageSize: getPageSize,
  setPageSize: setPageSize,
  getTotalPages: getTotalPages,
  removeSelectedRows: removeSelectedRows,
  removeUnselectedRows: removeUnselectedRows,
  isCardinalityMaxReached: isCardinalityMaxReached,
  generateRowFormattedContent: generateRowFormattedContent,
  formatValueForViewDisplay: formatValueForViewDisplay,
  injectDatapotViewUi: injectDatapotViewUi,
  initRelationFieldsInContainer: initRelationFieldsInContainer,
  initFileFieldsInContainer: initFileFieldsInContainer,
  showContentBasedOnMode: showContentBasedOnMode,
  createEditInputHtml: createEditInputHtml,
  initAccordionSelectsInContainer: initAccordionSelectsInContainer,
  initColorEditorsInContainer: initColorEditorsInContainer,
  isMultiBehavior: isMultiBehavior,
  outputRelationState: outputRelationState,
  logOperation: logOperation,
  getRowId: getRowId,
  buildRowRecord: buildRowRecord,
  getNextNegativeId: getNextNegativeId,
  applyFilters: applyFilters,
  applySorting: applySorting,
  closeAllMenus: closeAllMenus
});

setSelectionDeps({
  applyQuickSearch: applyQuickSearch,
  applySorting: applySorting,
  applyFilters: applyFilters,
  renderTable: renderTable,
  initRelationInstance: initRelationInstance,
  showRowNewDialog: showRowNewDialog
});

setStructureDeps({
  el: el,
  elMain: elMain,
  getAtt: getAtt,
  isAttObject: isAttObject,
  getAttDisplayName: getAttDisplayName,
  translateKind: translateKind,
  resolveAttColumns: resolveAttColumns,
  buildColumnDependencies: buildColumnDependencies,
  updateJsonOutput: updateJsonOutput,
  renderTable: renderTable,
  showToast: showToast,
  buildObjectEditor: buildObjectEditor,
  all_entities: all_entities,
  isAssociationAtt: isAssociationAtt,
  getAssociationConfig: getAssociationConfig,
  getColumnOptions: getColumnOptions,
  isLookupAtt: isLookupAtt
});

setSchemaDeps({
  getUiState: getUiState,
  serializeFilters: serializeFilters
});

setCellRendererDeps({
  all_entities: all_entities,
  getAtt: getAtt,
  showToast: showToast,
  logOperation: logOperation,
  renderTable: renderTable,
  updateJsonOutput: updateJsonOutput,
  openSelectOneDialog: openSelectOneDialog,
  initRelationInstance: initRelationInstance,
  cloneRelationForSelection: cloneRelationForSelection,
  setupSelectionSearch: setupSelectionSearch,
  selectionSearchHtml: selectionSearchHtml,
  getSelectionRowId: getSelectionRowId,
  getIdColumnIndex: getIdColumnIndex,
  getAssociationSupplementaryOptions: getAssociationSupplementaryOptions,
  updateRecentlyUsed: updateRecentlyUsed,
  recalcMostUsed: recalcMostUsed,
  syncAssociationDisplay: syncAssociationDisplay,
  wouldCreateHierarchyCycle: wouldCreateHierarchyCycle,
  getAllDescendantValues: getAllDescendantValues
});

setRowOpsDeps({
  el: el,
  getAtt: getAtt,
  getAttFullName: getAttFullName,
  getAttDisplayName: getAttDisplayName,
  getI18nText: getI18nText,
  renderTable: renderTable,
  showToast: showToast,
  showConfirmDialog: showConfirmDialog,
  closeAllMenus: closeAllMenus,
  closeChildDialogs: closeChildDialogs,
  createEditInputHtml: createEditInputHtml,
  createInputForType: createInputForType,
  getColumnOptions: getColumnOptions,
  getMultiBaseType: getMultiBaseType,
  getContrastTextColor: getContrastTextColor,
  getWcagContrastRatio: getWcagContrastRatio,
  getNamedColorName: getNamedColorName,
  isCardinalityMaxReached: isCardinalityMaxReached,
  isMultiBehavior: isMultiBehavior,
  isAttDateColumn: isAttDateColumn,
  getAttDateNumeric: getAttDateNumeric,
  getColumnDateConfig: getColumnDateConfig,
  numericToGregorianDisplay: numericToGregorianDisplay,
  buildCalendarDateInput: buildCalendarDateInput,
  buildMultiInput: buildMultiInput,
  buildAssociationCell: buildAssociationCell,
  buildPointerCell: buildPointerCell,
  createEmptyPointerRelation: createEmptyPointerRelation,
  initRelationInstance: initRelationInstance,
  initAccordionSelectsInContainer: initAccordionSelectsInContainer,
  initCollectionEditors: initCollectionEditors,
  initLookupDependencyListeners: initLookupDependencyListeners,
  outputRelationState: outputRelationState,
  updateJsonOutput: updateJsonOutput,
  updateDetailPanelState: updateDetailPanelState,
  updateSelectSupplementaryOnSave: updateSelectSupplementaryOnSave,
  getDetailPanel: getDetailPanel,
  resolveOptionsForDisplay: resolveOptionsForDisplay,
  syncCounterpartAssociation: syncCounterpartAssociation,
  showSpecializeDialog: showSpecializeDialog,
  getIsAChain: getIsAChain,
  cascadeUpCreate: cascadeUpCreate,
  cascadeDelete: cascadeDelete,
  countLinkedAncestorRows: countLinkedAncestorRows,
  countLinkedTypeRows: countLinkedTypeRows,
  ensureInstanceColumns: ensureInstanceColumns,
  buildIsAEditPanel: buildIsAEditPanel,
  saveIsAEditPanel: saveIsAEditPanel
});

/**
 * Converts a raw string value to the appropriate JavaScript type for a given column kind.
 * Handles int, float, range, number (via parseNumberInput), and boolean conversions.
 * Boolean parsing accepts multilingual affirmatives (true/1/sim/yes) and negatives.
 * @param {*} val - The raw value to convert
 * @param {string} targetKind - Target column kind ('int', 'float', 'boolean', etc.)
 * @returns {number|boolean|string|object} The converted value
 */
function convertValue(val, targetKind) {
  if (val == null || val === '') return '';
  const str = String(val).trim();
  if (targetKind === 'int') {
    const n = parseInt(str.replace(/[^\d\-]/g, ''));
    return isNaN(n) ? str : n;
  }
  if (targetKind === 'float' || targetKind === 'range') {
    const cleaned = str.replace(/,/g, '.');
    const n = parseFloat(cleaned);
    return isNaN(n) ? str : n;
  }
  if (targetKind === 'number') {
    return parseNumberInput(str, DEFAULT_NUMBER_CONFIG);
  }
  if (targetKind === 'boolean') {
    const lower = str.toLowerCase();
    if (['true', '1', 'sim', 'yes', 'v'].includes(lower)) return true;
    if (['false', '0', 'não', 'nao', 'no', 'f'].includes(lower)) return false;
    return str;
  }
  return str;
}


window.showToast = showToast;

/**
 * Updates the JSON textarea element with the current relation state serialized as pretty JSON.
 * @param {object} [st=state] - Relation state
 */
function updateTextarea(st = state) {
  const textarea = st.container 
    ? st.container.querySelector('.relation-json')
    : el('.relation-json');
  if (textarea) textarea.value = JSON.stringify(st.relation, null, 2);
}

/**
 * Builds a breadcrumb trail for nested relation navigation by walking up the _parentAssociation chain.
 * Each breadcrumb contains label, parent state, and row/col references for navigation.
 * @param {object} st - Relation state (may have _parentAssociation linking to parent)
 * @returns {Array<{label: string, st: object, rowIdx: number, colIdx: number}>} Breadcrumb array, root first
 */
function getNavigationBreadcrumbs(st) {
  const crumbs = [];
  let current = st;
  while (current && current._parentAssociation) {
    const pa = current._parentAssociation;
    const parentName = pa.parentSt?.relation?.name || '';
    const colName = pa.parentSt?.columnNames?.[pa.parentColIdx] || '';
    crumbs.unshift({ label: parentName + ' > ' + colName, st: pa.parentSt, rowIdx: pa.parentRowIdx, colIdx: pa.parentColIdx });
    current = pa.parentSt;
  }
  return crumbs;
}

/**
 * Updates JSON output and synchronizes changes back to the global entity registry.
 * Also invalidates options source cache when text_options or color_options entities change.
 * @param {object} [st=state] - Relation state
 */
function updateJsonOutput(st = state) {
  updateTextarea(st);
  const name = st.relation && st.relation.name;
  if (name && all_entities[name]) {
    all_entities[name] = st.relation;
    if (name === 'text_options' || name === 'color_options') {
      invalidateOptionsSourceCache();
    }
  }
}

/**
 * Calculates the total number of pages based on sorted indices and page size.
 * Returns 1 when page size is 'all'.
 * @param {object} [st=state] - Relation state
 * @returns {number} Total page count
 */
function getTotalPages(st = state) {
  if (getPageSize(st) === 'all') return 1;
  return Math.ceil(getSortedIndices(st).length / getPageSize(st));
}

/**
 * Returns the subset of sorted indices that belong to the current page.
 * Returns all sorted indices when page size is 'all'.
 * @param {object} [st=state] - Relation state
 * @returns {number[]} Array of item indices for the current page
 */
function getCurrentPageIndices(st = state) {
  if (getPageSize(st) === 'all') {
    return getSortedIndices(st);
  }
  const start = (getCurrentPage(st) - 1) * getPageSize(st);
  const end = start + getPageSize(st);
  return getSortedIndices(st).slice(start, end);
}

/**
 * Syncs the header "select all" checkbox state (checked/unchecked/indeterminate)
 * based on how many rows are currently selected.
 * @param {object} [st=state] - Relation state
 * @param {HTMLElement|null} [container=null] - Override container for element lookup
 */
function updateHeaderCheckbox(st = state, container = null) {
  const headerCheckbox = container 
    ? container.querySelector('.select-all-checkbox')
    : el('.select-all-checkbox');
  if (!headerCheckbox) return;
  
  const allIndices = getSortedIndices(st);
  const selectedCount = allIndices.filter(i => getSelectedRows(st).has(i)).length;
  
  if (selectedCount === 0) {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = false;
  } else if (selectedCount === allIndices.length) {
    headerCheckbox.checked = true;
    headerCheckbox.indeterminate = false;
  } else {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = true;
  }
}

/**
 * Toggles selection of all sorted rows. If all are selected, deselects all; otherwise selects all.
 * Triggers a full table re-render after toggling.
 * @param {object} [st=state] - Relation state
 */
function toggleSelectAll(st = state) {
  const allIndices = getSortedIndices(st);
  const allSelected = allIndices.every(i => getSelectedRows(st).has(i));
  
  if (allSelected) {
    allIndices.forEach(i => getSelectedRows(st).delete(i));
  } else {
    allIndices.forEach(i => getSelectedRows(st).add(i));
  }
  
  renderTable(st);
}

/**
 * Inverts the current row selection (selected↔unselected).
 * Can operate on current page only or all sorted indices.
 * @param {boolean} [pageOnly=false] - If true, only inverts selection on the current page
 * @param {object} [st=state] - Relation state
 */
function invertSelection(pageOnly = false, st = state) {
  const indices = pageOnly ? getCurrentPageIndices(st) : getSortedIndices(st);
  
  indices.forEach(i => {
    if (getSelectedRows(st).has(i)) {
      getSelectedRows(st).delete(i);
    } else {
      getSelectedRows(st).add(i);
    }
  });
  
  renderTable(st);
}

/**
 * Removes all selected rows from the relation data. Logs the operation with removed IDs and records.
 * Removes in descending index order to preserve indices during splice operations.
 * @param {object} [st=state] - Relation state
 * @param {boolean} [skipConfirm=false] - If true, skips the confirmation dialog
 */
function removeSelectedRows(st = state, skipConfirm = false) {
  if (getSelectedRows(st).size === 0) return;
  
  if (!skipConfirm && !confirm(tf('relation.confirm.remove_selected', {count: getSelectedRows(st).size}))) return;
  
  // Get sorted indices to remove (descending to preserve indices)
  const indicesToRemove = [...getSelectedRows(st)].sort((a, b) => b - a);
  
  const removedCount = indicesToRemove.length;
  const removedIds = indicesToRemove.map(idx => getRowId(st, st.relation.items[idx]));
  const removedRecords = indicesToRemove.map(idx => buildRowRecord(st, st.relation.items[idx]));
  // Capture removed rows with their original index (ascending) so an "Undo"
  // can splice each one back into its original position.
  const removedRows = [...indicesToRemove]
    .sort((a, b) => a - b)
    .map(idx => ({ idx, row: st.relation.items[idx] }));
  indicesToRemove.forEach(idx => {
    st.relation.items.splice(idx, 1);
  });
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_selected', count: removedCount, ids: removedIds, records: removedRecords });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: removedCount}), 'success', 8000, {
    actionLabel: t('relation.toast.undo'),
    onAction: () => restoreRemovedRows(st, removedRows)
  });
}

/**
 * Restores rows captured before a bulk deletion, re-inserting each at its
 * original index, then re-renders. Used by the "Undo" action on deletion toasts.
 * @param {object} st - Relation state
 * @param {Array<{idx:number, row:*}>} removedRows - Rows in ascending original-index order
 */
function restoreRemovedRows(st, removedRows) {
  if (!removedRows || removedRows.length === 0) return;
  removedRows.forEach(({ idx, row }) => {
    const pos = Math.min(idx, st.relation.items.length);
    st.relation.items.splice(pos, 0, row);
  });
  logOperation(st, { op: 'restore_removed', count: removedRows.length });
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_restored', {count: removedRows.length}), 'success');
}

/**
 * Removes all unselected rows, keeping only selected ones. Inverse of removeSelectedRows.
 * Logs the operation and resets pagination.
 * @param {object} [st=state] - Relation state
 */
function removeUnselectedRows(st = state) {
  if (getSelectedRows(st).size === 0) return;
  
  const unselectedCount = getSortedIndices(st).length - getSelectedRows(st).size;
  if (!confirm(tf('relation.confirm.remove_unselected', {unselected: unselectedCount, selected: getSelectedRows(st).size}))) return;
  
  const selectedIndices = [...getSelectedRows(st)].sort((a, b) => a - b);
  const allIndices = new Set(selectedIndices);
  const removedIds = st.relation.items
    .map((row, i) => allIndices.has(i) ? null : getRowId(st, row))
    .filter(id => id !== null);
  // Snapshot the full ordering before wiping so an "Undo" can restore every row.
  const previousItems = st.relation.items.slice();
  st.relation.items = selectedIndices.map(idx => st.relation.items[idx]);
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_unselected', removed: unselectedCount, removed_ids: removedIds });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: unselectedCount}), 'success', 8000, {
    actionLabel: t('relation.toast.undo'),
    onAction: () => restoreItemsSnapshot(st, previousItems, unselectedCount)
  });
}

/**
 * Restores a full pre-deletion ordering of rows captured before a
 * "remove unselected" wipe, then re-renders. Used by the "Undo" toast action.
 * @param {object} st - Relation state
 * @param {Array} previousItems - The full items array as it was before deletion
 * @param {number} restoredCount - Number of rows that were removed (for the toast)
 */
function restoreItemsSnapshot(st, previousItems, restoredCount) {
  if (!previousItems) return;
  st.relation.items = previousItems;
  logOperation(st, { op: 'restore_removed', count: restoredCount });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_restored', {count: restoredCount}), 'success');
}

/**
 * Wraps a cell/input element with attribute prefix, suffix, and description decorations.
 * Supports vertical/horizontal orientation via att.display_orientation.
 * @param {HTMLElement} wrapper - The inner element to wrap
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {HTMLElement} The wrapped element (or original if no decorations needed)
 */
function wrapWithAttProps(wrapper, st, colIdx) {
  const att = getAtt(st, colIdx);
  if (!att) return wrapper;
  const prefix = getI18nText(att.prefix);
  const suffix = getI18nText(att.suffix);
  if (!prefix && !suffix) return wrapper;
  const outer = document.createElement('div');
  const orientation = att.display_orientation || 'vertical';
  outer.className = 'att-cell-wrapper' + (orientation === 'vertical' ? ' att-orientation-vertical' : '');
  if (prefix) {
    const pre = document.createElement('span');
    pre.className = 'att-prefix';
    pre.textContent = prefix;
    outer.appendChild(pre);
  }
  outer.appendChild(wrapper);
  if (suffix) {
    const suf = document.createElement('span');
    suf.className = 'att-suffix';
    suf.textContent = suffix;
    outer.appendChild(suf);
  }
  return outer;
}

/**
 * Applies attribute-driven HTML input properties: autocomplete, interface_width CSS class,
 * and length constraints (maxlength, minlength).
 * @param {HTMLInputElement} input - The input element to configure
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 */
function applyAttInputProps(input, st, colIdx) {
  const att = getAtt(st, colIdx);
  if (!att) return;
  if (att.autocomplete) input.setAttribute('autocomplete', 'on');
  else input.setAttribute('autocomplete', 'off');
  if (att.interface_width) input.classList.add('input-size-' + att.interface_width);
  if (att.length_max) input.setAttribute('maxlength', att.length_max);
  if (att.length_min) input.setAttribute('minlength', att.length_min);
}



// createInputForType, getInputType, getInputSizeClass, formatValueForInput moved to ui/cell-editors.js

/**
 * Returns an HTML string for the sort indicator arrow and priority badge for a column.
 * Shows ↑/↓ direction and numeric priority when multiple sort criteria exist.
 * @param {number} colIdx - Column index
 * @param {object} [st=state] - Relation state
 * @returns {string} HTML string with sort indicator, or empty string if column is not sorted
 */
function getSortIndicator(colIdx, st = state) {
  const criterion = getSortCriteria(st).find(c => c.column === colIdx);
  if (!criterion) return '';
  
  const priority = getSortCriteria(st).length > 1 ? `<span class="sort-priority">${getSortCriteria(st).indexOf(criterion) + 1}</span>` : '';
  const arrow = criterion.direction === 'asc' ? '↑' : '↓';
  return `<span class="sort-indicator">${arrow}${priority}</span>`;
}

/**
 * Applies conditional formatting rules to a table cell. Checks formatting rules for color,
 * background, font weight/style, data bars (gradient fill based on min/max), and prepended icons.
 * Also applies persisted cell colors from relation.colored_items.
 * @param {*} value - Cell value to evaluate against conditions
 * @param {number} colIdx - Column index
 * @param {HTMLElement} cell - The TD element to style
 * @param {number} rowIdx - Row index (for persisted color lookup)
 * @param {object} [st=state] - Relation state
 */
function applyConditionalFormatting(value, colIdx, cell, rowIdx, st = state) {
  const rules = getFormatting(st)[colIdx];
  // For derived/lookup (calculated) columns the raw columnType is 'derived'/'lookup',
  // which would defeat the type-specific branches below (e.g. data bars). Use the
  // resolved presentation type so conditions and data bars evaluate on real values.
  let type = st.columnTypes[colIdx];
  const derivedCell = resolveDerivedCell(st, rowIdx, colIdx);
  if (derivedCell && derivedCell.type) type = derivedCell.type;
  
  if (rules && rules.length > 0) {
    for (const rule of rules) {
      if (matchesFormattingCondition(value, rule.condition, type)) {
        if (rule.style.color) cell.style.color = rule.style.color;
        if (rule.style.backgroundColor) {
          cell.style.backgroundColor = rule.style.backgroundColor;
          if (!rule.style.color) {
            const textColor = getContrastTextColor(rule.style.backgroundColor);
            if (textColor) cell.style.color = textColor;
          }
        }
        if (rule.style.fontWeight) cell.style.fontWeight = rule.style.fontWeight;
        if (rule.style.fontStyle) cell.style.fontStyle = rule.style.fontStyle;
        
        if (rule.style.dataBar && (type === 'int' || type === 'float' || type === 'range' || type === 'number' || type === 'date' || type === 'datetime' || type === 'time')) {
          const stats = calculateStatistics(colIdx, st);
          const sMin = stats.numMin !== undefined ? stats.numMin : stats.min;
          const sMax = stats.numMax !== undefined ? stats.numMax : stats.max;
          if (sMin !== undefined && sMax !== undefined && sMax !== sMin) {
            let numValue = value;
            const attDateNum = getAttDateNumeric(value);
            if (attDateNum !== null) {
              numValue = attDateNum;
            } else if (type === 'date' || type === 'datetime') {
              numValue = new Date(value).getTime();
            } else if (type === 'time') {
              const [h, m, s] = String(value).split(':').map(Number);
              numValue = (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
            }
            const percent = ((numValue - sMin) / (sMax - sMin)) * 100;
            cell.style.background = `linear-gradient(to right, ${rule.style.dataBar} ${percent}%, transparent ${percent}%)`;
          }
        }
        
        if (rule.style.icon) {
          const iconSpan = document.createElement('span');
          iconSpan.className = 'format-icon';
          iconSpan.textContent = rule.style.icon;
          cell.insertBefore(iconSpan, cell.firstChild);
        }
      }
    }
  }
  
  applyPersistedColor(colIdx, cell, rowIdx);
}

/**
 * Applies persisted per-cell colors from relation.colored_items.
 * Looks up the row's ID and checks if a color entry exists for this column+row combination.
 * Auto-calculates contrast text color for readability.
 * @param {number} colIdx - Column index
 * @param {HTMLElement} cell - The TD element to style
 * @param {number} rowIdx - Row index in items array
 * @issue Uses global `state` instead of accepting `st` parameter — inconsistent with other functions
 */
function applyPersistedColor(colIdx, cell, rowIdx) {
  if (!state.relation || !state.relation.colored_items) return;
  if (!state.columnNames || !state.relation.items) return;
  
  const colName = state.columnNames[colIdx];
  const coloredItems = state.relation.colored_items[colName];
  if (!coloredItems || coloredItems.length === 0) return;
  
  const idColIdx = state.columnNames.indexOf('id');
  if (idColIdx < 0) return;
  
  const row = state.relation.items[rowIdx];
  if (!row) return;
  
  const rowId = row[idColIdx];
  
  if (rowId === null || rowId === undefined) return;
  
  const colorItem = coloredItems.find(item => item.id === rowId);
  if (colorItem) {
    cell.style.backgroundColor = colorItem.color;
    const textColor = getContrastTextColor(colorItem.color);
    if (textColor) cell.style.color = textColor;
  }
}

/**
 * Evaluates whether a cell value matches a conditional formatting rule.
 * Supports: equals, gt, gte, lt, lte, isNull, isNotNull, contains, and activeFilter.
 * All numeric comparisons are sequential (multiple conditions AND together).
 * @param {*} value - The cell value
 * @param {object} condition - The condition object with comparison operators
 * @param {string} type - Column type (currently unused but available for type-specific logic)
 * @returns {boolean} True if the value matches the condition
 */
function matchesFormattingCondition(value, condition, type) {
  if (condition.activeFilter) return hasActiveFilter();
  if (condition.equals !== undefined) return value === condition.equals;
  if (condition.gt !== undefined && value <= condition.gt) return false;
  if (condition.gte !== undefined && value < condition.gte) return false;
  if (condition.lt !== undefined && value >= condition.lt) return false;
  if (condition.lte !== undefined && value > condition.lte) return false;
  if (condition.isNull) return value === null || value === undefined;
  if (condition.isNotNull) return value !== null && value !== undefined;
  if (condition.contains && typeof value === 'string') {
    return value.toLowerCase().includes(condition.contains.toLowerCase());
  }
  return true;
}

/**
 * Renders the full pagination bar including record counts, page size selector, navigation buttons,
 * page input, multi-selection action menu, and cardinality warnings.
 * Attaches event listeners for page navigation, size changes, and multi-action dropdown.
 * @param {object} [st=state] - Relation state
 */
function renderPagination(st = state) {
  // Get container - from instance container or pagination container
  const paginationContainer = st.container
    ? st.container.querySelector('.relation-pagination')
    : el('.relation-pagination');
  if (!paginationContainer) return;
  
  const totalRecords = st.relation.items.length;
  const filteredRecords = getSortedIndices(st).length;
  const selectedRecords = getSelectedRows(st).size;
  
  // Handle empty results: show 0 of 0 with disabled controls
  const hasResults = filteredRecords > 0;
  const totalPages = hasResults ? getTotalPages(st) : 0;
  const currentPage = hasResults ? getCurrentPage(st) : 0;
  
  const hasFilter = filteredRecords !== totalRecords;
  
  const cardinalityMinUnmet = isCardinalityMinUnmet(st);
  const cardinalityMaxReached = isCardinalityMaxReached(st);
  const cardinalityMin = st.rel_options.cardinality_min || 0;
  const cardinalityMax = st.rel_options.cardinality_max;
  
  const showMulticheck = st.rel_options.show_multicheck;
  paginationContainer.innerHTML = `
    <div class="pagination-left">
      <div class="pagination-info">
        <span class="pagination-total" data-i18n="relation.pagination.total">${totalRecords} ${t('relation.pagination.total')}</span>
        ${hasFilter ? `<span class="pagination-filtered" data-i18n="relation.pagination.filtered">${filteredRecords} ${t('relation.pagination.filtered')}</span>` : ''}
        <span class="pagination-selected${showMulticheck ? '' : ' hidden'}" data-i18n="relation.pagination.checked">${selectedRecords} ${t('relation.pagination.checked')}</span>
        ${cardinalityMinUnmet ? `<span class="cardinality-warning cardinality-min-warning" title="${tf('relation.cardinality.min_required', {min: cardinalityMin})}">⚠ min ${cardinalityMin}</span>` : ''}
        ${cardinalityMaxReached ? `<span class="cardinality-warning cardinality-max-warning" title="${tf('relation.cardinality.max_reached', {max: cardinalityMax})}">⚠ max ${cardinalityMax}</span>` : ''}
      </div>
      <div class="pagination-actions${showMulticheck && (st.rel_options.general_multi_options || []).length > 0 ? '' : ' hidden'}">
        ${buildMultiOptionsMenuHtml(st, selectedRecords, filteredRecords)}
      </div>
    </div>
    <div class="pagination-right">
      <div class="pagination-size">
        <select class="page-size-select" ${!hasResults ? 'disabled' : ''}>
          <option value="5" ${getPageSize(st) === 5 ? 'selected' : ''}>5 ${t('relation.pagination.per_page')}</option>
          <option value="10" ${getPageSize(st) === 10 ? 'selected' : ''}>10 ${t('relation.pagination.per_page')}</option>
          <option value="20" ${getPageSize(st) === 20 ? 'selected' : ''}>20 ${t('relation.pagination.per_page')}</option>
          <option value="50" ${getPageSize(st) === 50 ? 'selected' : ''}>50 ${t('relation.pagination.per_page')}</option>
          <option value="100" ${getPageSize(st) === 100 ? 'selected' : ''}>100 ${t('relation.pagination.per_page')}</option>
          <option value="all" ${getPageSize(st) === 'all' ? 'selected' : ''} data-i18n="relation.pagination.all">${t('relation.pagination.all')}</option>
        </select>
      </div>
      <div class="pagination-nav">
        <button class="btn-page btn-first" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>⟨⟨</button>
        <button class="btn-page btn-prev" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>⟨</button>
        <span class="page-indicator">
          <input type="number" class="page-input" value="${currentPage}" min="${hasResults ? 1 : 0}" max="${totalPages}" ${!hasResults ? 'disabled' : ''} />
          <span data-i18n="relation.pagination.of">${t('relation.pagination.of')}\u00A0${totalPages}</span>
        </span>
        <button class="btn-page btn-next" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>⟩</button>
        <button class="btn-page btn-last" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>⟩⟩</button>
      </div>
    </div>
  `;
  
  // Helper to query within container or global
  const queryEl = (selector) => paginationContainer.querySelector(selector);
  
  // Event listeners
  queryEl('.page-size-select')?.addEventListener('change', (e) => {
    setPageSize(st, e.target.value === 'all' ? 'all' : parseInt(e.target.value));
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  queryEl('.btn-first')?.addEventListener('click', () => {
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  queryEl('.btn-prev')?.addEventListener('click', () => {
    if (getCurrentPage(st) > 1) {
      setCurrentPage(st, getCurrentPage(st) - 1);
      renderTable(st);
    }
  });
  
  queryEl('.btn-next')?.addEventListener('click', () => {
    if (getCurrentPage(st) < getTotalPages(st)) {
      setCurrentPage(st, getCurrentPage(st) + 1);
      renderTable(st);
    }
  });
  
  queryEl('.btn-last')?.addEventListener('click', () => {
    setCurrentPage(st, getTotalPages(st));
    renderTable(st);
  });
  
  queryEl('.page-input')?.addEventListener('change', (e) => {
    const raw = String(e.target.value).trim();
    const page = parseInt(raw, 10);
    if (raw !== '' && /^\d+$/.test(raw) && Number.isInteger(page) && page >= 1 && page <= getTotalPages(st)) {
      setCurrentPage(st, page);
      renderTable(st);
    } else {
      e.target.value = getCurrentPage(st);
    }
  });
  
  const checkedTrigger = queryEl('.checked-actions-trigger');
  const checkedMenu = queryEl('.checked-actions-menu');
  if (checkedTrigger && checkedMenu) {
    checkedTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = checkedMenu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) {
        const rect = checkedTrigger.getBoundingClientRect();
        const vpW = window.innerWidth;
        const vpH = window.innerHeight;
        checkedMenu.style.position = 'fixed';
        checkedMenu.style.maxWidth = (vpW - 8) + 'px';
        checkedMenu.classList.add('open');
        const menuW = checkedMenu.offsetWidth;
        const menuH = checkedMenu.offsetHeight;
        checkedMenu.style.left = Math.max(4, Math.min(rect.left, vpW - menuW - 4)) + 'px';
        if (rect.bottom + menuH > vpH - 4) {
          checkedMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
        } else {
          checkedMenu.style.top = rect.bottom + 'px';
        }
      }
    });
    checkedMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn && !btn.disabled) {
        checkedMenu.classList.remove('open');
        handleMultiAction(st, btn.dataset.action);
      }
    });
  }
}

/**
 * Synchronizes footer table column widths with the main table header widths.
 * Uses requestAnimationFrame to wait for DOM rendering. Also syncs horizontal scroll
 * between the main table wrapper and footer wrapper.
 * @param {HTMLTableElement} mainTable - The main data table
 * @param {HTMLTableElement} footerTable - The footer/stats table to sync
 */
function syncFooterColumnWidths(mainTable, footerTable) {
  // Wait for DOM to render, then sync widths
  requestAnimationFrame(() => {
    // Select the actual header row (last tr in thead), skipping breadcrumb and parent rows
    const headerRow = mainTable.querySelector('thead tr:last-child');
    const mainCells = headerRow ? headerRow.querySelectorAll('th') : [];
    const footerCells = footerTable.querySelectorAll('tfoot td');
    
    mainCells.forEach((th, idx) => {
      if (footerCells[idx]) {
        footerCells[idx].style.width = th.offsetWidth + 'px';
        footerCells[idx].style.minWidth = th.offsetWidth + 'px';
      }
    });
    
    // Match total table width
    footerTable.style.width = mainTable.offsetWidth + 'px';
  });
  
  // Sync horizontal scroll (footer has overflow hidden, main controls scroll)
  const tableWrapper = mainTable.closest('.relation-table-wrapper');
  const footerWrapper = footerTable.closest('.relation-footer-wrapper');
  
  if (tableWrapper && footerWrapper) {
    tableWrapper.addEventListener('scroll', () => {
      footerWrapper.scrollLeft = tableWrapper.scrollLeft;
    });
  }
}

import { setTableDeps, renderTable } from './views/table.js';
setTableDeps({ appendDerivedCellInput, applyConditionalFormatting, attachTableEventListeners, el, getColumnWidth, getCurrentPageIndices, getSortIndicator, getVisibleColumnIndices, renderGroupByPanel, renderPagination, reorderRowByDragDrop, setupResizeHandle, shouldShowHierarchy, syncFooterColumnWidths, updateHeaderCheckbox });

// Global flag to prevent menu close after long press
let longPressJustTriggered = false;

/**
 * Adds long-press support to a DOM element. Triggers callback after holding for `duration` ms.
 * Supports both mouse and touch events. Cancels on move or early release.
 * @param {HTMLElement} element - The target element
 * @param {Function} callback - Function called on long press with the triggering event
 * @param {number} [duration=500] - Hold duration in milliseconds
 */
function addLongPressSupport(element, callback, duration = 500) {
  let pressTimer = null;
  let longPressTriggered = false;
  
  const startPress = (e) => {
    longPressTriggered = false;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    pressTimer = setTimeout(() => {
      longPressTriggered = true;
      longPressJustTriggered = true;
      callback(e, clientX, clientY);
      // Reset flag after a short delay to allow click events to be ignored
      setTimeout(() => { longPressJustTriggered = false; }, 300);
    }, duration);
  };
  
  const cancelPress = () => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  };
  
  element.addEventListener('mousedown', startPress);
  element.addEventListener('mouseup', cancelPress);
  element.addEventListener('mouseleave', cancelPress);
  element.addEventListener('touchstart', (e) => {
    // Prevent default context menu on long press
    e.target.addEventListener('contextmenu', (ev) => ev.preventDefault(), { once: true });
    startPress(e);
  }, { passive: true });
  element.addEventListener('touchend', cancelPress);
  element.addEventListener('touchmove', cancelPress);
  
  // Return a function to check if long press was triggered (to prevent click)
  element._wasLongPress = () => longPressTriggered;
}

/**
 * Attaches all event listeners to the rendered table: header click (sort/column-select),
 * header context-menu, select-all checkbox, row checkboxes, pagination controls,
 * page-size selector, cell editing (change/input/focusout for inline edits), row ops buttons,
 * double-click (hierarchy drill-down or configured action), nested relation cell buttons,
 * long-press for row context menu, drag-and-drop row reordering, and hierarchy breadcrumb
 * navigation. Called at the end of renderTable().
 * @param {object} [st=state] - Relation state
 * @param {HTMLElement|null} [container=null] - Override container (defaults to st.container)
 */
function attachTableEventListeners(st = state, container = null) {
  // Get the table container to scope event listener queries
  const tableContainer = container || el('.relation-table-container');
  if (!tableContainer) return;
  
  // Header click for sorting
  tableContainer.querySelectorAll('.relation-th-sortable').forEach(th => {
    // Add long press support for context menu
    addLongPressSupport(th, (e, clientX, clientY) => {
      e.preventDefault?.();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenu(colIdx, clientX, clientY, st);
    });
    
    th.addEventListener('click', (e) => {
      // Skip if this was a long press
      if (th._wasLongPress && th._wasLongPress()) return;
      
      const colIdx = parseInt(th.dataset.col);
      if (e.ctrlKey || e.metaKey) {
        // Ctrl+click toggles column selection
        if (getSelectedColumns(st).has(colIdx)) {
          getSelectedColumns(st).delete(colIdx);
        } else {
          getSelectedColumns(st).add(colIdx);
        }
        renderTable(st);
      } else {
        // Normal click or shift+click for sorting
        handleSort(colIdx, e.shiftKey, st);
      }
    });
    
    th.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenu(colIdx, e.clientX, e.clientY, st);
    });
  });
  
  // Filter icon click - opens appropriate filter dialog
  tableContainer.querySelectorAll('.filter-icon').forEach(icon => {
    icon.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent header click/sort
      const colIdx = parseInt(icon.dataset.col);
      openFilterDialogForColumn(colIdx, st);
    });
  });
  
  // Bin info badge click - shows bin intervals popup
  tableContainer.querySelectorAll('.bin-info-badge').forEach(badge => {
    badge.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevent header click/sort
      const colIdx = parseInt(badge.dataset.col);
      showBinIntervalsPopup(colIdx, e.clientX, e.clientY, st);
    });
  });
  
  // Select all checkbox
  tableContainer.querySelector('.select-all-checkbox')?.addEventListener('click', () => toggleSelectAll(st));
  
  // Row selection
  tableContainer.querySelectorAll('.row-select-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      const rowIdx = parseInt(e.target.dataset.rowIdx);
      if (e.target.checked) {
        getSelectedRows(st).add(rowIdx);
      } else {
        getSelectedRows(st).delete(rowIdx);
      }
      updateHeaderCheckbox(st, tableContainer);
      renderPagination(st);
      e.target.closest('tr').classList.toggle('row-selected', e.target.checked);
    });
  });
  
  // Row click for highlighting
  tableContainer.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('click', (e) => {
      // Don't highlight if clicking directly on interactive elements
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      // Also skip if clicking on a nested table or its contents
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      // Toggle highlight: if same row clicked again, unhighlight
      const currentHighlight = getHighlightedRow(st);
      if (currentHighlight === rowIdx) {
        setHighlightedRow(st, null);
        tr.classList.remove('row-highlighted');
      } else {
        // Remove highlight from previous row
        tableContainer.querySelectorAll('tbody tr.row-highlighted').forEach(row => {
          row.classList.remove('row-highlighted');
        });
        setHighlightedRow(st, rowIdx);
        tr.classList.add('row-highlighted');
      }
    });
  });
  
  // Statistics buttons
  tableContainer.querySelectorAll('.btn-stats').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      showStatisticsPanel(colIdx, st);
    });
  });
  
  // Cell editing
  tableContainer.addEventListener('change', (e) => {
    if (e.target.matches('.relation-input, .relation-textarea, .relation-select')) {
      if (!guardHierarchyCycle(st, e.target)) return;
      updateRelationFromInput(e.target, st);
    }
  });
  
  // Row operations button
  tableContainer.querySelectorAll('.btn-row-ops').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      showRowMenuForInstance(st, rowIdx, e.clientX, e.clientY);
    });
  });
  
  // Relation cell buttons (for nested relations)
  tableContainer.querySelectorAll('.relation-cell-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      const colIdx = parseInt(btn.dataset.col);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });
  
  // Hierarchy Up button - navigate to parent level
  const btnParentUp = tableContainer.querySelector('.btn-parent-up');
  if (btnParentUp && !btnParentUp.disabled) {
    btnParentUp.addEventListener('click', (e) => {
      navigateHierarchyUp(st);
    });
  }
  
  // Show all descendants checkbox
  const showAllCb = tableContainer.querySelector('.hierarchy-show-all-checkbox');
  if (showAllCb) {
    showAllCb.addEventListener('change', (e) => {
      setShowAllDescendants(st, e.target.checked);
      setCurrentPage(st, 1);
      renderTable(st);
    });
  }
  
  // Column resize handles
  tableContainer.querySelectorAll('.col-resize-handle').forEach(handle => {
    handle.addEventListener('click', (e) => { e.stopPropagation(); });
    handle.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const colIdx = parseInt(handle.dataset.col);
      const cv = getColumnsVisible(st) || {};
      const newCV = Object.keys(cv).length > 0 ? { ...cv } : {};
      if (Object.keys(newCV).length === 0) {
        st.columnNames.forEach((n) => { newCV[n] = 0; });
      }
      newCV[st.columnNames[colIdx]] = 0;
      setColumnsVisible(st, newCV);
      logOperation(st, { op: 'resize_column', column: st.columnNames[colIdx], width: 0 });
      renderTable(st);
    });
    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const colIdx = parseInt(handle.dataset.col);
      const th = handle.closest('th');
      const startX = e.clientX;
      const startWidth = th.offsetWidth;
      handle.classList.add('resizing');
      
      const onMouseMove = (moveE) => {
        const newWidth = Math.max(30, startWidth + (moveE.clientX - startX));
        th.style.width = newWidth + 'px';
        th.style.minWidth = newWidth + 'px';
        th.style.maxWidth = newWidth + 'px';
      };
      
      const onMouseUp = (upE) => {
        handle.classList.remove('resizing');
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        const finalWidth = th.offsetWidth;
        const cv = getColumnsVisible(st) || {};
        const newCV = Object.keys(cv).length > 0 ? { ...cv } : {};
        if (Object.keys(newCV).length === 0) {
          st.columnNames.forEach((n) => { newCV[n] = 0; });
        }
        newCV[st.columnNames[colIdx]] = finalWidth;
        setColumnsVisible(st, newCV);
        logOperation(st, { op: 'resize_column', column: st.columnNames[colIdx], width: finalWidth });
      };
      
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    });
  });

  // Column drag & drop reorder
  const headerThs = tableContainer.querySelectorAll('th.relation-th-sortable');
  headerThs.forEach(th => {
    th.setAttribute('draggable', 'true');
    th.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', th.dataset.col);
      e.dataTransfer.effectAllowed = 'move';
      th.classList.add('th-dragging');
    });
    th.addEventListener('dragend', () => {
      th.classList.remove('th-dragging');
      headerThs.forEach(t => t.classList.remove('th-drag-over'));
    });
    th.addEventListener('dragover', (e) => {
      e.preventDefault();
      th.classList.add('th-drag-over');
    });
    th.addEventListener('dragleave', () => {
      th.classList.remove('th-drag-over');
    });
    th.addEventListener('drop', (e) => {
      e.preventDefault();
      headerThs.forEach(t => t.classList.remove('th-drag-over'));
      const fromColIdx = parseInt(e.dataTransfer.getData('text/plain'));
      const toColIdx = parseInt(th.dataset.col);
      if (fromColIdx === toColIdx) return;
      
      const cv = getColumnsVisible(st) || {};
      let orderedNames;
      if (Object.keys(cv).length > 0) {
        orderedNames = Object.keys(cv);
      } else {
        orderedNames = [...st.columnNames];
      }
      
      const fromName = st.columnNames[fromColIdx];
      const toName = st.columnNames[toColIdx];
      const fromPos = orderedNames.indexOf(fromName);
      const toPos = orderedNames.indexOf(toName);
      
      if (fromPos === -1 || toPos === -1) return;
      
      orderedNames.splice(fromPos, 1);
      orderedNames.splice(toPos, 0, fromName);
      
      const newCV = {};
      orderedNames.forEach(name => {
        newCV[name] = cv[name] || 0;
      });
      setColumnsVisible(st, newCV);
      logOperation(st, { op: 'reorder_column', column: fromName, after: toName });
      renderTable(st);
    });
  });

  // Double-click on row - hierarchy drill-down takes priority, otherwise OnDoubleClickAction
  const dblClickAction = st.rel_options.OnDoubleClickAction || 'view';
  const DOUBLE_CLICK_ACTION_MAP = {
    'view': 'view-row',
    'edit': 'edit-row',
    'copy': 'copy-row',
    'new': 'new-row',
    'new_fast': 'new-fast-row',
    'delete': 'delete-row',
    'paper_form': 'paper-form-row',
    'print': 'print-row'
  };
  tableContainer.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('dblclick', (e) => {
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      if (shouldShowHierarchy(st)) {
        navigateHierarchyDown(rowIdx, st);
        return;
      }
      
      const mappedAction = DOUBLE_CLICK_ACTION_MAP[dblClickAction];
      if (mappedAction) {
        handleRowOperation(st, rowIdx, mappedAction);
      }
    });
  });
}

/**
 * Updates a tri-state boolean checkbox DOM element. Cycles through true/false/null states
 * with corresponding CSS classes (bool-tristate-true/false/null).
 * Uses setTimeout to ensure DOM properties are set after the event cycle.
 * @param {HTMLInputElement} checkbox - The checkbox element
 * @param {boolean|null} value - The boolean value (true, false, or null for indeterminate)
 */
function updateBoolCheckbox(checkbox, value) {
  checkbox.classList.remove('bool-tristate-true', 'bool-tristate-false', 'bool-tristate-null');
  
  // Use setTimeout to ensure DOM properties are set after the event cycle completes
  setTimeout(() => {
    if (value === true) {
      checkbox.checked = true;
      checkbox.indeterminate = false;
      checkbox.classList.add('bool-tristate-true');
    } else if (value === false) {
      checkbox.checked = false;
      checkbox.indeterminate = false;
      checkbox.classList.add('bool-tristate-false');
    } else {
      checkbox.checked = false;
      checkbox.indeterminate = true;
      checkbox.classList.add('bool-tristate-null');
    }
  }, 0);
}

/**
 * Handles column sort click. Cycles through: unsorted → asc → desc → unsorted.
 * When addToExisting is false, clears other sort criteria (single-column sort).
 * When true, adds to existing multi-column sort (Shift+click behavior).
 * @param {number} colIdx - Column index to sort by
 * @param {boolean} addToExisting - If true, add to multi-sort; if false, replace sort
 * @param {object} [st=state] - Relation state
 */
function handleSort(colIdx, addToExisting, st = state) {
  const existingIdx = getSortCriteria(st).findIndex(c => c.column === colIdx);
  
  if (existingIdx >= 0) {
    const existing = getSortCriteria(st)[existingIdx];
    if (existing.direction === 'asc') {
      existing.direction = 'desc';
    } else {
      getSortCriteria(st).splice(existingIdx, 1);
    }
  } else {
    if (!addToExisting) {
      setSortCriteria(st, []);
    }
    getSortCriteria(st).push({ column: colIdx, direction: 'asc' });
  }
  
  renderTable(st);
}

setColumnMenuDeps({
  t: function(k) { return t(k); },
  tf: function(k, v) { return tf(k, v); },
  el: function(s, st) { return el(s, st); },
  renderTable: function(st) { return renderTable(st); },
  showToast: function(m, type) { return showToast(m, type); },
  calculateStatistics: function(colIdx, st) { return calculateStatistics(colIdx, st); },
  applyFilters: function(st) { return applyFilters(st); },
  applySorting: function(st) { return applySorting(st); },
  getAtt: function(st, colIdx) { return getAtt(st, colIdx); },
  getAttI18nTitle: function(st, colIdx) { return getAttI18nTitle(st, colIdx); },
  getI18nText: function(v, l) { return getI18nText(v, l); },
  getColumnOptions: function(st, colName) { return getColumnOptions(st, colName); },
  translateKind: function(k) { return translateKind(k); },
  isColumnVisible: function(st, colIdx) { return isColumnVisible(st, colIdx); },
  getColumnWidth: function(st, colIdx) { return getColumnWidth(st, colIdx); },
  insertColumnAfterInVisible: function(st, src, newCol) { return insertColumnAfterInVisible(st, src, newCol); },
  shouldShowHierarchy: function(st) { return shouldShowHierarchy(st); },
  showSortPanelDialog: function(st) { return showSortPanelDialog(st); },
  getMultiBaseType: function(type) { return getMultiBaseType(type); },
  isLongPressJustTriggered: function() { return longPressJustTriggered; }
});

setHierarchyDeps({
  renderTable: function(st) { return renderTable(st); },
  renderCardsView: function(st) { return renderCardsView(st); },
  closeAllMenus: function() { return closeAllMenus(); },
  insertColumnAfterInVisible: function(st, src, newCol) { return insertColumnAfterInVisible(st, src, newCol); }
});


/**
 * Sends a question about the relation data to the AI backend (/api/ai/analyze).
 * Displays loading state, handles filter-type responses (with apply button) and
 * answer-type responses (HTML display). Logs entries to AI history.
 * @param {string} question - The user's natural language question
 * @param {object} [st=state] - Relation state
 * @async
 */
async function askAI(question, st = state) {
  const aiView = st.container ? st.container.querySelector('.view-ai') : el('.view-ai');
  const responseDiv = aiView ? aiView.querySelector('.ai-response') : el('.ai-response');
  if (!responseDiv) return;
  
  // Check for empty items
  if (!st.relation || !st.relation.items || st.relation.items.length === 0) {
    responseDiv.innerHTML = '<p class="text-muted-foreground">' + t('relation.ai.no_data') + '</p>';
    return;
  }
  
  const modelSelect = aiView ? aiView.querySelector('.ai-model-select') : el('.ai-model-select');
  const selectedModel = modelSelect ? modelSelect.value : 'gpt-4.1-mini';
  
  responseDiv.innerHTML = '';
  responseDiv.classList.add('loading');
  
  try {
    const response = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        relation: st.relation,
        model: selectedModel
      })
    });
    
    if (!response.ok) throw new Error('AI request failed');
    
    const result = await response.json();
    responseDiv.classList.remove('loading');
    
    if (result.type === 'filter' && result.conditions) {
      responseDiv.innerHTML = `
        <div>${result.description || t('relation.ai.filter_suggestion')}</div>
        <div class="ai-filter-result">
          <span>Filter: ${result.conditions.map(c => `${c.column} ${c.operator} ${c.value ?? ''}`).join(' AND ')}</span>
          <button class="btn-apply-ai-filter">${t('relation.ai.apply_filter')}</button>
        </div>
      `;
      
      responseDiv.querySelector('.btn-apply-ai-filter')?.addEventListener('click', () => {
        applyAIFilter(result.conditions, st);
      });
      const filterDesc = result.description || result.conditions.map(c => `${c.column} ${c.operator} ${c.value ?? ''}`).join(' AND ');
      addAiHistoryEntry(st, question, filterDesc, selectedModel);
    } else if (result.type === 'answer') {
      let html = result.text || '';
      if (!/<[a-z][\s\S]*>/i.test(html)) {
        html = html.replace(/\n/g, '<br>');
      }
      responseDiv.innerHTML = `<div class="ai-response-content">${html}</div>`;
      addAiHistoryEntry(st, question, html, selectedModel);
    } else {
      responseDiv.innerHTML = `<div>${JSON.stringify(result)}</div>`;
      addAiHistoryEntry(st, question, JSON.stringify(result), selectedModel);
    }
  } catch (error) {
    responseDiv.classList.remove('loading');
    responseDiv.innerHTML = `<div class="ai-error">Error: ${error.message}</div>`;
  }
}

/**
 * Applies AI-generated filter conditions to the relation. Translates AI condition operators
 * (equals, contains, gt, gte, lt, lte, isNull, isNotNull) into the internal filter system.
 * For comparison operators, pre-scans all rows to build a matching value set.
 * @param {Array<{column: string, operator: string, value: *}>} conditions - AI filter conditions
 * @param {object} [st=state] - Relation state
 */
function applyAIFilter(conditions, st = state) {
  conditions.forEach(cond => {
    const colIdx = st.columnNames.indexOf(cond.column);
    if (colIdx === -1) return;
    
    const colType = st.columnTypes[colIdx];
    
    let filterType, filterValue;
    switch (cond.operator) {
      case 'equals':
        filterType = 'values';
        filterValue = new Set([cond.value]);
        break;
      case 'contains':
        filterType = 'values';
        const matchingValues = new Set();
        st.relation.items.forEach(row => {
          const val = row[colIdx];
          if (val && String(val).toLowerCase().includes(String(cond.value).toLowerCase())) {
            matchingValues.add(val);
          }
        });
        filterValue = matchingValues;
        break;
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte':
        filterType = 'values';
        const numericMatches = new Set();
        st.relation.items.forEach(row => {
          const val = row[colIdx];
          const numVal = parseFloat(val);
          const condVal = parseFloat(cond.value);
          if (!isNaN(numVal) && !isNaN(condVal)) {
            if ((cond.operator === 'gt' && numVal > condVal) ||
                (cond.operator === 'gte' && numVal >= condVal) ||
                (cond.operator === 'lt' && numVal < condVal) ||
                (cond.operator === 'lte' && numVal <= condVal)) {
              numericMatches.add(val);
            }
          }
        });
        filterValue = numericMatches;
        break;
      case 'isNull':
        filterType = 'null';
        break;
      case 'isNotNull':
        filterType = 'notNull';
        break;
      default:
        return;
    }
    
    if (filterType === 'values' && filterValue) {
      getFilters(st)[colIdx] = { type: 'values', values: filterValue };
    } else if (filterType === 'null') {
      getFilters(st)[colIdx] = { type: 'null' };
    } else if (filterType === 'notNull') {
      getFilters(st)[colIdx] = { type: 'notNull' };
    }
  });
  
  setCurrentPage(st, 1);
  applyFilters(st);
  renderTable(st);
  showToast(t('relation.toast.ai_filter'));
}

// View tab icons SVG definitions
const VIEW_DISPLAY_NAMES = {};

const VIEW_TAB_ICONS = {
  table: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/></svg>',
  cards: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
  pivot: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3H3v18h18V3Z"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
  analysis: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 16l4-8 4 4 4-6"/><circle cx="7" cy="16" r="1.5"/><circle cx="11" cy="8" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="19" cy="6" r="1.5"/></svg>',
  ai: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>',
  saved: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>',
  structure: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><line x1="10" y1="6.5" x2="14" y2="6.5"/><line x1="10" y1="17.5" x2="14" y2="17.5"/><line x1="6.5" y1="10" x2="6.5" y2="14"/><line x1="17.5" y1="10" x2="17.5" y2="14"/></svg>',
  agenda: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
};

/**
 * Renders the view tab bar (Table, Cards, Pivot, Analysis, AI, Saved, etc.)
 * dynamically based on rel_options.general_view_options. Creates left section (tabs)
 * and right section (quick search, always-visible options, keyboard help badge).
 * Hides Cards tab when hierarchy mode is active.
 * @note Only operates on the global `state` — not parametrized for instances
 */
function renderViewTabs() {
  const viewTabs = el('.view-tabs');
  if (!viewTabs) return;
  
  // Clear existing tabs
  viewTabs.innerHTML = '';
  
  let viewOptions = state.rel_options.general_view_options || DEFAULT_REL_OPTIONS.general_view_options;
  
  if (state.rel_options.show_hierarchy) {
    viewOptions = viewOptions.filter(v => v.toLowerCase() !== 'cards');
  }
  
  // Create left section for tabs
  const tabsLeft = document.createElement('div');
  tabsLeft.className = 'view-tabs-left';
  
  viewOptions.forEach((viewName, idx) => {
    const viewKey = viewName.toLowerCase();
    const btn = document.createElement('button');
    btn.className = 'view-tab' + (idx === 0 ? ' active' : '');
    btn.dataset.view = viewKey;
    btn.dataset.testid = 'tab-' + viewKey;
    const i18nKey = 'relation.view.' + viewKey;
    const label = t(i18nKey) || VIEW_DISPLAY_NAMES[viewKey] || viewName;
    btn.innerHTML = (VIEW_TAB_ICONS[viewKey] || '') + ' <span data-i18n="' + i18nKey + '">' + label + '</span>';
    
    btn.addEventListener('click', () => {
      switchView(viewKey);
    });
    
    tabsLeft.appendChild(btn);
  });
  
  viewTabs.appendChild(tabsLeft);
  
  // Create right section for search, always-visible options and help badge
  const hasTableView = viewOptions.some(v => v.toLowerCase() === 'table');
  const hasCardsView = viewOptions.some(v => v.toLowerCase() === 'cards');
  const showSearchAndActions = hasTableView || hasCardsView;
  const initialView = viewOptions[0]?.toLowerCase() || 'table';
  const searchActionsDisplay = (initialView === 'table' || initialView === 'cards') ? '' : 'display: none;';
  
  const tabsRight = document.createElement('div');
  tabsRight.className = 'view-tabs-right';
  
  // Add search input (only for table/cards views)
  if (showSearchAndActions) {
    if (shouldShowLessonIcon()) {
      const hintBtn = document.createElement('button');
      hintBtn.className = 'lesson-hint-icon';
      hintBtn.setAttribute('data-testid', 'button-lesson-hint');
      hintBtn.title = t('relation.lessons.lessons');
      hintBtn.textContent = '🎓';
      hintBtn.addEventListener('click', () => showLessonPanel(state));
      tabsRight.appendChild(hintBtn);
    }

    const searchWrapper = document.createElement('div');
    searchWrapper.className = 'quick-search-wrapper';
    searchWrapper.style.cssText = searchActionsDisplay;
    searchWrapper.innerHTML = `
      <input type="text" class="quick-search-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search" data-testid="input-quick-search">
      <button class="quick-search-clear" title="${t('relation.common.clear_search')}" data-testid="button-clear-search">✕</button>
    `;
    tabsRight.appendChild(searchWrapper);
    
    // Add search event listeners (for main state only - nested instances use initInstanceEventListeners)
    const searchInput = searchWrapper.querySelector('.quick-search-input');
    const clearBtn = searchWrapper.querySelector('.quick-search-clear');
    
    searchInput.addEventListener('input', (e) => {
      applyQuickSearch(state, e.target.value);
      const currentView = getCurrentView(state);
      if (currentView === 'cards') {
        renderCardsView(state);
      } else {
        renderTable(state);
      }
      clearBtn.style.display = e.target.value ? 'block' : 'none';
    });
    
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      applyQuickSearch(state, '');
      const currentView = getCurrentView(state);
      if (currentView === 'cards') {
        renderCardsView(state);
      } else {
        renderTable(state);
      }
    });
  }
  
  // Add always-visible options select (only for table/cards views)
  const alwaysVisibleOptions = getEffectiveAlwaysVisibleOptions(state.rel_options);
  if (showSearchAndActions && alwaysVisibleOptions.length > 0) {
    const selectWrapper = document.createElement('div');
    selectWrapper.className = 'always-visible-wrapper';
    selectWrapper.style.cssText = searchActionsDisplay;
    selectWrapper.innerHTML = buildAlwaysVisibleOptionsHtml(alwaysVisibleOptions, state);
    tabsRight.appendChild(selectWrapper);
    
    const avTrigger = selectWrapper.querySelector('.always-visible-trigger');
    const avMenu = selectWrapper.querySelector('.always-visible-menu');
    if (avTrigger && avMenu) {
      avTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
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
          handleAlwaysVisibleAction(state, action);
        }
      });
    }

  }

  const superadminOptions = state.rel_options.general_superadmin_options || DEFAULT_REL_OPTIONS.general_superadmin_options;
  if (showSearchAndActions && superadminOptions.length > 0) {
    const saWrapper = document.createElement('div');
    saWrapper.className = 'superadmin-options-wrapper';
    saWrapper.style.cssText = searchActionsDisplay;
    saWrapper.innerHTML = buildSuperadminOptionsHtml(superadminOptions, state);
    tabsRight.appendChild(saWrapper);

    const saTrigger = saWrapper.querySelector('.superadmin-options-trigger');
    const saMenu = saWrapper.querySelector('.superadmin-options-menu');
    if (saTrigger && saMenu) {
      saTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = saMenu.classList.contains('open');
        closeAllMenus();
        if (!isOpen) {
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
          handleAlwaysVisibleAction(state, action);
        }
      });
    }
  }
  
  // Add help badge (only if table view is available)
  if (hasTableView) {
    const initialView = viewOptions[0]?.toLowerCase() || 'table';
    const badgeDisplay = initialView === 'table' ? '' : 'display: none;';
    const badgeSpan = document.createElement('span');
    badgeSpan.className = 'keyboard-help-badge';
    badgeSpan.title = t('relation.shortcuts.help_badge');
    badgeSpan.dataset.i18nTitle = 'relation.shortcuts.help_badge';
    badgeSpan.dataset.testid = 'button-help-keyboard';
    badgeSpan.style.cssText = badgeDisplay;
    badgeSpan.textContent = 'ℹ';
    tabsRight.appendChild(badgeSpan);
    
    // Add hover event to show tooltip with fixed positioning
    badgeSpan.addEventListener('mouseenter', showKeyboardHelpTooltip);
    badgeSpan.addEventListener('mouseleave', hideKeyboardHelpTooltip);
  }
  
  // Append right section if it has any content
  if (tabsRight.children.length > 0 || tabsRight.innerHTML.trim()) {
    viewTabs.appendChild(tabsRight);
  }
  
  // Show view tabs
  viewTabs.style.display = 'flex';
}

let keyboardHelpTooltipEl = null;

/**
 * Shows a fixed-position keyboard shortcuts tooltip near the help badge.
 * Positions above the badge by default, adjusts if near viewport edges.
 * @param {MouseEvent} e - The mouseenter event from the help badge
 */
function showKeyboardHelpTooltip(e) {
  const badge = e.currentTarget;
  const rect = badge.getBoundingClientRect();
  
  // Remove existing tooltip if any
  hideKeyboardHelpTooltip();
  
  // Create tooltip element
  keyboardHelpTooltipEl = document.createElement('div');
  keyboardHelpTooltipEl.className = 'keyboard-help-tooltip-fixed';
  keyboardHelpTooltipEl.dataset.testid = 'text-keyboard-shortcuts';
  keyboardHelpTooltipEl.innerHTML = `
    <strong>${t('relation.common.keyboard_shortcuts_title')}</strong><br>
    <b>Right-click</b> — ${t('relation.common.shortcut_rightclick')}<br>
    <b>Shift+click</b> — ${t('relation.common.shortcut_shiftclick')}<br>
    <b>Ctrl+click</b> — ${t('relation.common.shortcut_ctrlclick')}<br>
    <b>TAB / SHIFT+TAB</b> — ${t('relation.common.shortcut_tab')}<br>
    <b>↑ ↓</b> — ${t('relation.common.shortcut_arrows')}<br>
    <b>Enter</b> — ${t('relation.common.shortcut_enter')}<br>
    <b>Escape</b> — ${t('relation.common.shortcut_escape')}
  `;
  
  document.body.appendChild(keyboardHelpTooltipEl);
  
  // Calculate position
  const tooltipRect = keyboardHelpTooltipEl.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // Position above the badge by default
  let top = rect.top - tooltipRect.height - 8;
  let left = rect.right - tooltipRect.width;
  
  // If would go off top, position below
  if (top < 8) {
    top = rect.bottom + 8;
  }
  
  // If would go off left, adjust
  if (left < 8) {
    left = 8;
  }
  
  // If would go off right, adjust
  if (left + tooltipRect.width > viewportWidth - 8) {
    left = viewportWidth - tooltipRect.width - 8;
  }
  
  keyboardHelpTooltipEl.style.top = top + 'px';
  keyboardHelpTooltipEl.style.left = left + 'px';
}

/**
 * Removes the keyboard help tooltip from the DOM.
 */
function hideKeyboardHelpTooltip() {
  if (keyboardHelpTooltipEl) {
    keyboardHelpTooltipEl.remove();
    keyboardHelpTooltipEl = null;
  }
}

/**
 * Renders the group-by panel UI showing active grouping columns with value selectors.
 * Each group column gets a dropdown of unique values with item counts.
 * Includes remove-group and clear-all-groups buttons.
 * @param {object} [st=state] - Relation state
 */
function renderGroupByPanel(st = state) {
  let panelContainer = null;
  if (st.container) {
    const mainPanel = st.container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
    const scope = mainPanel || st.container;
    const candidates = scope.querySelectorAll('.group-by-panel-container');
    for (const c of candidates) {
      if (!isInsideNestedRelation(c, scope)) { panelContainer = c; break; }
    }
  } else {
    panelContainer = el('.group-by-panel-container');
  }
  
  if (!panelContainer) return;
  
  panelContainer.innerHTML = '';
  
  if (getGroupByColumns(st).length === 0) return;
  
  const groupInfo = document.createElement('div');
  groupInfo.className = 'group-by-indicator';
  
  let groupHtml = '<span>' + t('relation.common.grouped_by') + ':</span>';
  getGroupByColumns(st).forEach(colIdx => {
    const colName = st.columnNames[colIdx];
    const uniqueValues = getUniqueValuesForColumn(colIdx, st);
    const currentValue = getGroupBySelectedValues(st)[colIdx];
    const hasSelection = currentValue !== undefined;
    
    const colType = st.columnTypes[colIdx];
    const totalItems = st.relation.items ? st.relation.items.length : 0;
    
    const getItemCountForValue = (value) => {
      if (!st.relation.items) return 0;
      let count = 0;
      for (let i = 0; i < st.relation.items.length; i++) {
        const itemValue = resolveGroupValue(st, i, colIdx);
        if (value === null) {
          if (itemValue === null || itemValue === undefined) count++;
        } else if (String(itemValue) === String(value)) {
          count++;
        }
      }
      return count;
    };
    
    groupHtml += `
      <div class="group-by-col" data-col="${colIdx}">
        <strong>${colName}:</strong>
        <select class="group-value-select" data-col="${colIdx}">
          <option value="__all__"${!hasSelection ? ' selected' : ''}>All (${uniqueValues.length}) #${totalItems}</option>
          ${uniqueValues.map(v => {
            const val = v === null ? '__null__' : v;
            const itemCount = getItemCountForValue(v);
            let label;
            if (v === null) {
              label = '(null)';
            } else if (colType === 'select') {
              const colOptions = getColumnOptions(st, colName);
              label = (colOptions && colOptions[v] !== undefined) ? colOptions[v] : String(v);
            } else {
              label = String(v);
            }
            const selected = hasSelection && String(currentValue) === String(v) ? ' selected' : '';
            return `<option value="${val}"${selected}>${escapeHtml(label)} #${itemCount}</option>`;
          }).join('')}
        </select>
        <button class="btn-remove-group" data-col="${colIdx}" title="${t('relation.common.remove_grouping')}">✕</button>
      </div>
    `;
  });
  groupHtml += '<button class="btn-clear-groups" data-testid="button-clear-groups">✕ Clear</button>';
  
  groupInfo.innerHTML = groupHtml;
  panelContainer.appendChild(groupInfo);
  
  groupInfo.querySelector('.btn-clear-groups').addEventListener('click', () => {
    setGroupByColumns(st, []);
    setGroupBySelectedValues(st, {});
    getUiState(st).groupAllKeepVisible = false;
    logOperation(st, { op: 'clear_groups' });
    renderGroupByPanel(st);
    const currentView = getCurrentView(st);
    if (currentView === 'cards') {
      renderCardsView(st);
    } else if (currentView === 'table') {
      renderTable(st);
    }
  });
  
  groupInfo.querySelectorAll('.group-value-select').forEach(select => {
    select.addEventListener('change', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      const value = e.target.value;
      
      if (value === '__all__') {
        delete getGroupBySelectedValues(st)[colIdx];
      } else if (value === '__null__') {
        getGroupBySelectedValues(st)[colIdx] = null;
      } else {
        getGroupBySelectedValues(st)[colIdx] = value;
      }
      
      logOperation(st, { op: 'group_select_value', column: st.columnNames[colIdx], value: value === '__all__' ? null : (value === '__null__' ? null : value) });
      
      setCurrentPage(st, 1);
      const currentView = getCurrentView(st);
      if (currentView === 'cards') {
        renderCardsView(st);
      } else if (currentView === 'table') {
        renderTable(st);
      }
    });
  });
  
  groupInfo.querySelectorAll('.btn-remove-group').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      const currentGroups = getGroupByColumns(st);
      const newGroups = currentGroups.filter(idx => idx !== colIdx);
      setGroupByColumns(st, newGroups);
      delete getGroupBySelectedValues(st)[colIdx];
      getUiState(st).groupAllKeepVisible = false;
      logOperation(st, { op: 'remove_group', column: st.columnNames[colIdx] });
      setCurrentPage(st, 1);
      renderGroupByPanel(st);
      const currentView = getCurrentView(st);
      if (currentView === 'cards') {
        renderCardsView(st);
      } else if (currentView === 'table') {
        renderTable(st);
      }
    });
  });
}

/**
 * Resolves the effective list of always-visible action options for a relation.
 * The template operations (Manage/Enter/Exit/Apply) are gated entirely by the
 * relation's `show_templates` flag: when enabled, any missing template ops are
 * appended so template management is reachable straight from the actions menu;
 * when disabled, every template op is stripped out even if it still lingers in
 * the relation's `general_always_visible_options` checklist.
 * @param {object} relOptions - The relation's rel_options object
 * @returns {string[]} The effective always-visible option keys
 */
function getEffectiveAlwaysVisibleOptions(relOptions) {
  const base = (relOptions && relOptions.general_always_visible_options) || DEFAULT_REL_OPTIONS.general_always_visible_options;
  if (!relOptions || !relOptions.show_templates) {
    return base.filter(op => !TEMPLATE_ALWAYS_VISIBLE_OPS.includes(op));
  }
  const result = [...base];
  for (const op of TEMPLATE_ALWAYS_VISIBLE_OPS) {
    if (!result.includes(op)) result.push(op);
  }
  return result;
}

/**
 * Switches the active view (table/cards/pivot/analysis/ai/saved/structure/agenda) for the global state.
 * Updates tab active states, toggles view content visibility, and shows/hides search/action bars.
 * Triggers view-specific rendering (e.g., renderCardsView, initPivotConfig, renderAnalysis).
 * @param {string} viewName - View key (e.g., 'table', 'cards', 'pivot')
 */
function switchView(viewName) {
  setCurrentView(state, viewName);
  
  // Update tab states (scoped to main panel, skipping nested relations)
  elAllMain('.view-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  
  // Show/hide search, new button, actions and help badge based on view (only for table/cards)
  const isTableOrCards = viewName === 'table' || viewName === 'cards';
  const helpBadge = elMain('.keyboard-help-badge');
  if (helpBadge) {
    helpBadge.style.display = viewName === 'table' ? '' : 'none';
  }
  const searchWrapper = elMain('.quick-search-wrapper');
  if (searchWrapper) searchWrapper.style.display = isTableOrCards ? '' : 'none';
  const newQuickBtn = elMain('.btn-new-quick');
  if (newQuickBtn) newQuickBtn.style.display = isTableOrCards ? '' : 'none';
  const actionsWrapper = elMain('.always-visible-wrapper');
  if (actionsWrapper) actionsWrapper.style.display = isTableOrCards ? '' : 'none';
  const saWrapperMain = elMain('.superadmin-options-wrapper');
  if (saWrapperMain) saWrapperMain.style.display = isTableOrCards ? '' : 'none';
  const assocBtns = elMain('.assoc-toolbar-buttons');
  if (assocBtns) assocBtns.style.display = isTableOrCards ? '' : 'none';
  
  // Show/hide view content (scoped to main panel, skipping nested relations)
  elAllMain('.view-content').forEach(content => {
    content.style.display = 'none';
  });
  const viewEl = elMain('.view-' + viewName);
  if (viewEl) viewEl.style.display = 'block';
  
  // Render specific view content
  if (viewName === 'cards') {
    renderCardsView();
  } else if (viewName === 'pivot') {
    initPivotConfig();
  } else if (viewName === 'analysis') {
    renderAnalysis(state);
  } else if (viewName === 'ai') {
    renderAI(state);
  } else if (viewName === 'saved') {
    renderSaved(state);
  } else if (viewName === 'structure') {
    renderStructure(state);
  } else if (viewName === 'agenda') {
    renderAgendaView(state);
  }
}


import { setRelationInstanceDeps, initRelationInstance, switchViewForInstance } from './views/relation-instance.js';
setRelationInstanceDeps({ buildColumnDependencies, getEffectiveAlwaysVisibleOptions, getNavigationBreadcrumbs, hideKeyboardHelpTooltip, isInsideNestedRelation, renderAI, renderAnalysis, renderPivot, renderSaved, resolveAttColumns, showKeyboardHelpTooltip, switchView, updateDetailPanelState, VIEW_DISPLAY_NAMES, VIEW_TAB_ICONS, all_entities });

setClusteringDeps({
  state: state,
  el: el,
  showToast: showToast,
  logOperation: logOperation,
  resolveColumnKind: resolveColumnKind,
  getSortedIndices: getSortedIndices,
  getFilteredIndices: getFilteredIndices,
  setFilteredIndices: setFilteredIndices,
  setSortedIndices: setSortedIndices,
  getDiagramNodes: getDiagramNodes,
  setDiagramNodes: setDiagramNodes,
  getColumnsVisible: getColumnsVisible,
  setColumnsVisible: setColumnsVisible,
  relationInstances: relationInstances,
  unregisterRelation: unregisterRelation,
  initRelationInstance: initRelationInstance,
  switchViewForInstance: switchViewForInstance
});

setAdvancedSearchDeps({
  all_entities: all_entities,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  tf: function(k, p) { return (window.tf || function(x) { return x; })(k, p); },
  el: el,
  getAtt: getAtt,
  getAttDisplayName: getAttDisplayName,
  isAssociationAtt: isAssociationAtt,
  getAssociationConfig: getAssociationConfig,
  isPointerAtt: isPointerAtt,
  getPointerConfig: getPointerConfig,
  resolveAttColumns: resolveAttColumns,
  showToast: showToast,
  renderTable: renderTable,
  saveCurrentViewAsDefault: saveCurrentViewAsDefault,
  applyFilters: applyFilters,
  applySorting: applySorting,
  updateJsonOutput: updateJsonOutput,
  showContentBasedOnMode: showContentBasedOnMode,
  getDetailPanel: getDetailPanel,
  closeAllMenus: closeAllMenus,
  isCardinalityMaxReached: isCardinalityMaxReached,
  getHighlightedRow: getHighlightedRow,
  handleRowOperation: handleRowOperation,
  openSelectOneDialog: openSelectOneDialog,
  openSelectManyDialog: openSelectManyDialog,
  openChooseManyDialog: openChooseManyDialog,
  showImportDialog: showImportDialog,
  showExportDialog: showExportDialog,
  performIntegrityCheck: performIntegrityCheck,
  logOperation: logOperation,
  getRowId: getRowId,
  getRelationContainer: getRelationContainer,
  parseTimeToMs: parseTimeToMs,
  setFilteredIndices: setFilteredIndices,
  setSortedIndices: setSortedIndices,
  getFilteredIndices: getFilteredIndices,
  getUiState: getUiState,
  clearDetailPanel: clearDetailPanel,
  outputRelationState: outputRelationState,
  outputRelationStateFull: outputRelationStateFull,
  getColumnOptions: getColumnOptions,
  showTemplateEnterDialog: showTemplateEnterDialog,
  showTemplateApplyDialog: showTemplateApplyDialog,
  showTemplateManageDialog: showTemplateManageDialog,
  canManageTemplates: canManageTemplates,
  isTemplateMode: isTemplateMode,
  getActiveItems: getActiveItems,
  enterTemplateMode: enterTemplateMode,
  exitTemplateMode: exitTemplateMode,
  generateDemoDataForEntity: generateDemoDataForEntity,
  getColumnGenerationInfo: getColumnGenerationInfo,
  getDemoGeneratorNames: getDemoGeneratorNames,
  getDistributionNames: getDistributionNames,
  getDistributionParams: getDistributionParams,
  getDistributionRangeWarning: getDistributionRangeWarning,
  resolveColumnKind: resolveColumnKind,
  showFeedbackDialog: showFeedbackDialog,
  showLessonPanel: showLessonPanel,
  toggleCdmMenu: toggleCdmMenu,
  openNestedRelationDialog: openNestedRelationDialog,
  buildVirtualRelationFromPipeline: buildVirtualRelationFromPipeline
});

setVirtualRelationsDeps({
  getAllEntities: function() { return all_entities; },
  resolveAttColumns: resolveAttColumns,
  renderTable: renderTable,
  recomputeRelation: recomputeRelation,
  executePipelineOp: executePipelineOp,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  tf: function(k, p) { return (window.tf || function(x) { return x; })(k, p); },
  showToast: showToast
});

setFeedbackDeps({
  saveFeedback: function(item) {
    const entity = all_entities['feedback'];
    if (entity) {
      const items = entity.items || (entity.relation && entity.relation.items);
      if (items) {
        const cols = Object.keys(FEEDBACK_JSON.columns);
        const row = cols.map(c => {
          if (c === 'ID') return String(-(items.length + 1));
          if (c === 'Username') return item.username || '';
          if (c === 'DateTime') return item.dateTime || new Date().toISOString();
          if (c === 'Content') return item.content || '';
          if (c === 'Type') return item.type || '';
          if (c === 'Context') return item.context || '';
          return '';
        });
        items.push(row);
      }
    }
    return fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: item.username || '',
        type: item.type || '',
        content: item.content || '',
        context: item.context || '',
        dateTime: item.dateTime || new Date().toISOString()
      })
    }).then(function(res) {
      if (!res.ok) {
        return res.json().catch(function() { return {}; }).then(function(body) {
          throw new Error((body && body.error) || ('HTTP ' + res.status));
        });
      }
      return res.json();
    });
  },
  showToast: showToast
});

setFeedbackManagerDeps({
  showToast: showToast,
  openAsRelation: function(items) {
    const cols = Object.keys(FEEDBACK_JSON.columns);
    const rows = (items || []).map(it => cols.map(c => {
      if (c === 'ID') return String(it.id);
      if (c === 'Username') return it.username || '';
      if (c === 'DateTime') return it.dateTime || '';
      if (c === 'Content') return it.content || '';
      if (c === 'Type') return it.type || '';
      if (c === 'Context') return it.context || '';
      if (c === 'State') return it.state || '';
      return '';
    }));
    FEEDBACK_JSON.items = rows;
    if (all_entities['feedback']) all_entities['feedback'].items = rows;
    loadRelationFromEntity(FEEDBACK_JSON);
  }
});

setLessonPanelDeps({
  all_entities: all_entities,
  showFeedbackDialog: showFeedbackDialog,
  enterDemoMode: enterDemoMode,
  showToast: showToast,
  isDemoActive: isDemoActive,
  showConfirmDialog: showConfirmDialog,
  showLessonPanel: function(st) { showLessonPanel(st); }
});

setDemoModeDeps({
  showToast: showToast,
  showLessonPanel: function(st) { showLessonPanel(st); },
  closeLessonPanel: closeLessonPanel,
  reopenLessonPanel: function(lessonId, st) { openLessonPanelOnLesson(lessonId, st || state); }
});

window.__relationState = state;

/**
 * Wrapper for renderCardsView with state parameter.
 * @param {object} [st=state] - Relation state
 */
function renderCards(st = state) {
  renderCardsView(st);
}

/**
 * Initializes pivot view configuration and binds the help badge toggle.
 * @param {object} [st=state] - Relation state
 */
function renderPivot(st = state) {
  initPivotConfig(st);
  const container = st.container || document.querySelector(".relation-container");
  if (container) {
    const badge = container.querySelector(".pivot-help-badge");
    if (badge && !badge._helpBound) {
      badge._helpBound = true;
      badge.addEventListener("click", () => {
        const panel = container.querySelector(".pivot-help-panel");
        if (panel) panel.style.display = panel.style.display === "none" ? "block" : "none";
      });
    }
  }
}

/**
 * Initializes correlation analysis configuration.
 * @param {object} [st=state] - Relation state
 */
function renderCorrelation(st = state) {
  initCorrelationConfig(st);
}

/**
 * Renders the Analysis view with sub-tabs (pairwise, matrix, clustering, multivariate).
 * Clones and re-binds sub-tab click handlers, initializes the active sub-view,
 * and sets up help badge toggles for each analysis panel.
 * @param {object} [st=state] - Relation state
 */
function renderAnalysis(st = state) {
  const container = st.container || document.querySelector('.relation-container');
  if (!container) return;
  const analysisView = container.querySelector('.view-analysis');
  if (!analysisView) return;

  const subTabs = analysisView.querySelectorAll('.analysis-sub-tab');
  const subContents = analysisView.querySelectorAll('.analysis-subtab-content');

  subTabs.forEach(tab => {
    const newTab = tab.cloneNode(true);
    tab.parentNode.replaceChild(newTab, tab);
    newTab.addEventListener('click', () => {
      analysisView.querySelectorAll('.analysis-sub-tab').forEach(t => t.classList.remove('active'));
      newTab.classList.add('active');
      subContents.forEach(c => { c.classList.remove('active'); c.style.display = 'none'; });
      const target = analysisView.querySelector('.analysis-' + newTab.dataset.subtab);
      if (target) { target.classList.add('active'); target.style.display = ''; }
      const subtab = newTab.dataset.subtab;
      if (subtab === 'pairwise') initCorrelationConfig(st);
      else if (subtab === 'matrix') initMatrixView(st);
      else if (subtab === 'clustering') initDiagramView(st);
      else if (subtab === 'multivariate') initMultivariateView(st);
    });
  });

  const activeTab = analysisView.querySelector('.analysis-sub-tab.active');
  const activeSubtab = activeTab ? activeTab.dataset.subtab : 'pairwise';
  if (activeSubtab === 'pairwise') initCorrelationConfig(st);
  else if (activeSubtab === 'matrix') initMatrixView(st);
  else if (activeSubtab === 'clustering') initDiagramView(st);
  else if (activeSubtab === 'multivariate') initMultivariateView(st);

  function setupPanelHelpBadge(badgeSel, panelSel) {
    const badge = analysisView.querySelector(badgeSel);
    if (badge && !badge._helpBound) {
      badge._helpBound = true;
      badge.addEventListener('click', () => {
        const panel = analysisView.querySelector(panelSel);
        if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      });
    }
  }
  setupPanelHelpBadge('.matrix-help-badge', '.matrix-help-panel');
  setupPanelHelpBadge('.clustering-help-badge', '.clustering-help-panel');
  setupPanelHelpBadge('.multivariate-help-badge', '.multivariate-help-panel');
  setupPanelHelpBadge('.pairwise-help-badge', '.pairwise-help-panel');
}

/**
 * Initializes the AI view and binds the help badge toggle.
 * @param {object} [st=state] - Relation state
 */
function renderAI(st = state) {
  initAIView(st);
  const container = st.container || document.querySelector(".relation-container");
  if (container) {
    const badge = container.querySelector(".ai-help-badge");
    if (badge && !badge._helpBound) {
      badge._helpBound = true;
      badge.addEventListener("click", () => {
        const panel = container.querySelector(".ai-help-panel");
        if (panel) panel.style.display = panel.style.display === "none" ? "block" : "none";
      });
    }
  }
}

/**
 * Initializes the Saved Views panel.
 * @param {object} [st=state] - Relation state
 */
function renderSaved(st = state) {
  initSavedView(st);
}


/**
 * Legacy *WithState variant of askAI. Sends question to /api/ai/analyze with column context
 * and sample data. Less complete than the parametrized askAI — consider removal.
 * @param {string} question - The user's question
 * @param {object} [st=state] - Relation state
 * @async
 * @deprecated Use askAI(question, st) instead
 */
async function askAIWithState(question, st = state) {
  if (!st.relation) return;
  
  const responseContainer = st.container ? st.container.querySelector('.ai-response') : el('.ai-response');
  if (!responseContainer) return;
  
  responseContainer.innerHTML = '<p class="text-muted-foreground">' + t('relation.ai.analyzing') + '</p>';
  
  try {
    const context = {
      columns: st.columnNames.map((name, i) => ({ name, type: st.columnTypes[i] })),
      rowCount: st.relation.items.length,
      sampleData: st.relation.items.slice(0, 5)
    };
    
    const response = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context })
    });
    
    if (!response.ok) throw new Error('AI request failed');
    
    const result = await response.json();
    responseContainer.innerHTML = '<div class="ai-result">' + escapeHtml(result.answer || result.response || t('relation.ai.no_response')) + '</div>';
  } catch (error) {
    responseContainer.innerHTML = '<p class="text-error">Error: ' + escapeHtml(error.message) + '</p>';
  }
}

// renderTableWithState removed - using parametrized renderTable(st) directly

/**
 * Legacy *WithState variant of getSortIndicator. Uses ▲/▼ arrows instead of ↑/↓.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} HTML sort indicator string
 * @deprecated Use getSortIndicator(colIdx, st) instead
 */
function getSortIndicatorWithState(st, colIdx) {
  const criteria = getSortCriteria(st);
  const sortInfo = criteria.find(c => c.column === colIdx);
  if (!sortInfo) return '';
  
  const position = criteria.findIndex(c => c.column === colIdx) + 1;
  const arrow = sortInfo.direction === 'asc' ? '▲' : '▼';
  return criteria.length > 1 ? ` <span class="sort-indicator">${arrow}<sub>${position}</sub></span>` : ` <span class="sort-indicator">${arrow}</span>`;
}

/**
 * Legacy *WithState variant of updateHeaderCheckbox. Operates on page indices only
 * (vs all sorted indices in the parametrized version).
 * @param {object} st - Relation state
 * @param {HTMLElement} container - Container element
 * @deprecated Use updateHeaderCheckbox(st, container) instead
 */
function updateHeaderCheckboxWithState(st, container) {
  const headerCheckbox = container.querySelector('.select-all-checkbox');
  if (!headerCheckbox) return;
  
  const pageIndices = getCurrentPageIndices(st);
  const selectedOnPage = pageIndices.filter(idx => getSelectedRows(st).has(idx)).length;
  
  if (selectedOnPage === 0) {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = false;
  } else if (selectedOnPage === pageIndices.length) {
    headerCheckbox.checked = true;
    headerCheckbox.indeterminate = false;
  } else {
    headerCheckbox.checked = false;
    headerCheckbox.indeterminate = true;
  }
}

/**
 * Legacy *WithState variant of renderPagination. Renders a simpler pagination bar
 * without multi-action menus or cardinality warnings.
 * @param {object} st - Relation state
 * @param {HTMLElement} paginationDiv - The pagination container element
 * @deprecated Use renderPagination(st) instead
 */
function renderPaginationWithState(st, paginationDiv) {
  const totalItems = getSortedIndices(st).length;
  const pageSize = getPageSize(st);
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  
  // Handle empty results: show 0 of 0 with disabled controls
  const hasResults = totalItems > 0;
  const totalPages = hasResults ? Math.max(1, Math.ceil(totalItems / effectivePageSize)) : 0;
  const currentPage = hasResults ? getCurrentPage(st) : 0;
  
  const selectedCount = getSelectedRows(st).size;
  const showMulticheck = st.rel_options.show_multicheck;
  
  paginationDiv.innerHTML = `
    <span class="pagination-info" data-i18n="relation.pagination.rows">${totalItems} ${t('relation.pagination.rows')}</span>
    <span class="pagination-selected${showMulticheck ? '' : ' hidden'}" data-i18n="relation.pagination.checked">${selectedCount} ${t('relation.pagination.checked')}</span>
    <select class="page-size-select" ${!hasResults ? 'disabled' : ''}>
      <option value="10" ${pageSize === 10 ? 'selected' : ''}>10</option>
      <option value="20" ${pageSize === 20 ? 'selected' : ''}>20</option>
      <option value="50" ${pageSize === 50 ? 'selected' : ''}>50</option>
      <option value="100" ${pageSize === 100 ? 'selected' : ''}>100</option>
      <option value="all" ${pageSize === 'all' ? 'selected' : ''} data-i18n="relation.pagination.all">${t('relation.pagination.all')}</option>
    </select>
    <button class="btn btn-sm page-btn" data-action="first" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>«</button>
    <button class="btn btn-sm page-btn" data-action="prev" ${!hasResults || currentPage === 1 ? 'disabled' : ''}>‹</button>
    <span class="page-info" data-i18n="relation.pagination.page">${t('relation.pagination.page')}\u00A0${currentPage}\u00A0${t('relation.pagination.of')}\u00A0${totalPages}</span>
    <button class="btn btn-sm page-btn" data-action="next" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>›</button>
    <button class="btn btn-sm page-btn" data-action="last" ${!hasResults || currentPage >= totalPages ? 'disabled' : ''}>»</button>
  `;
}

/**
 * Legacy *WithState variant that delegates to createInputForType.
 * @param {object} st - Relation state
 * @param {string} type - Column type
 * @param {*} value - Current value
 * @param {number} rowIdx - Row index
 * @param {number} colIdx - Column index
 * @param {boolean} editable - Whether the input should be editable
 * @returns {string} HTML input string
 * @deprecated Use createInputForType directly
 */
function createInputForTypeWithState(st, type, value, rowIdx, colIdx, editable) {
  // Delegate to createInputForType, forwarding the per-instance state `st` so rendering
  // never falls back to the global `state` singleton.
  return createInputForType(type, value, rowIdx, colIdx, editable, st);
}

/**
 * Legacy *WithState variant of applyConditionalFormatting. Less complete — uses undefined
 * evaluateCondition function instead of matchesFormattingCondition.
 * @param {object} st - Relation state
 * @param {*} value - Cell value
 * @param {number} colIdx - Column index
 * @param {HTMLElement} td - The TD element
 * @param {number} rowIdx - Row index
 * @deprecated Use applyConditionalFormatting(value, colIdx, cell, rowIdx, st) instead
 * @issue References undefined `evaluateCondition` — will throw at runtime
 */
function applyConditionalFormattingWithState(st, value, colIdx, td, rowIdx) {
  const formatting = getFormatting(st);
  if (!formatting[colIdx]) return;
  
  const rules = formatting[colIdx];
  for (const rule of rules) {
    if (evaluateCondition(value, rule.operator, rule.value)) {
      td.style.backgroundColor = rule.bgColor || '';
      td.style.color = rule.textColor || '';
      break;
    }
  }
}

/**
 * Legacy *WithState variant of attachTableEventListeners. Attaches header sort, selection,
 * pagination, cell editing, row ops, and double-click listeners for a specific instance.
 * @param {object} st - Relation state
 * @param {HTMLElement} container - The table container element
 * @deprecated The parametrized attachTableEventListeners is integrated into renderTable
 */
function attachTableEventListenersWithState(st, container) {
  const totalItems = getSortedIndices(st).length;
  const pageSize = getPageSize(st);
  const effectivePageSize = pageSize === 'all' ? totalItems : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectivePageSize));
  
  // Header click for sorting
  container.querySelectorAll('.relation-th-sortable').forEach(th => {
    th.addEventListener('click', (e) => {
      const colIdx = parseInt(th.dataset.col);
      if (e.ctrlKey || e.metaKey) {
        if (getSelectedColumns(st).has(colIdx)) {
          getSelectedColumns(st).delete(colIdx);
        } else {
          getSelectedColumns(st).add(colIdx);
        }
        renderTable(st);
      } else {
        handleSortWithState(st, colIdx, e.shiftKey);
      }
    });
    
    th.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const colIdx = parseInt(th.dataset.col);
      showColumnMenuForInstance(st, colIdx, e.clientX, e.clientY);
    });
  });
  
  // Select all checkbox
  container.querySelector('.select-all-checkbox')?.addEventListener('click', () => {
    toggleSelectAllWithState(st, container);
  });
  
  // Row selection
  container.querySelectorAll('.row-select-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      const rowIdx = parseInt(e.target.dataset.rowIdx);
      if (e.target.checked) {
        getSelectedRows(st).add(rowIdx);
      } else {
        getSelectedRows(st).delete(rowIdx);
      }
      updateHeaderCheckboxWithState(st, container);
      renderPaginationWithState(st, container.querySelector('.relation-pagination'));
      e.target.closest('tr').classList.toggle('row-selected', e.target.checked);
    });
  });
  
  // Statistics buttons
  container.querySelectorAll('.btn-stats').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const colIdx = parseInt(e.target.dataset.col);
      showStatisticsPanelForInstance(st, colIdx);
    });
  });
  
  // Page size change
  container.querySelector('.page-size-select')?.addEventListener('change', (e) => {
    const newSize = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
    setPageSize(st, newSize);
    setCurrentPage(st, 1);
    renderTable(st);
  });
  
  // Pagination buttons
  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'first') setCurrentPage(st, 1);
      else if (action === 'prev') setCurrentPage(st, Math.max(1, getCurrentPage(st) - 1));
      else if (action === 'next') setCurrentPage(st, Math.min(totalPages, getCurrentPage(st) + 1));
      else if (action === 'last') setCurrentPage(st, totalPages);
      renderTable(st);
    });
  });
  
  // Cell editing
  container.addEventListener('change', (e) => {
    if (e.target.matches('.relation-input, .relation-textarea, .relation-select')) {
      if (!guardHierarchyCycle(st, e.target)) return;
      updateRelationFromInputWithState(st, e.target);
    }
  });
  
  // Row operations button
  container.querySelectorAll('.btn-row-ops').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      showRowMenuForInstance(st, rowIdx, e.clientX, e.clientY);
    });
  });
  
  // Relation cell buttons (for nested relations)
  container.querySelectorAll('.relation-cell-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const rowIdx = parseInt(btn.dataset.row);
      const colIdx = parseInt(btn.dataset.col);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });

  // Double-click on row - hierarchy drill-down takes priority, otherwise OnDoubleClickAction
  const dblClickActionNested = st.rel_options.OnDoubleClickAction || 'view';
  const NESTED_DOUBLE_CLICK_MAP = {
    'view': 'view-row',
    'edit': 'edit-row',
    'copy': 'copy-row',
    'new': 'new-row',
    'new_fast': 'new-fast-row',
    'delete': 'delete-row',
    'paper_form': 'paper-form-row',
    'print': 'print-row'
  };
  container.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('dblclick', (e) => {
      if (e.target.matches('input, button, select, textarea, .btn-row-ops')) return;
      if (e.target.closest('.nested-relation-table-dynamic')) return;
      
      const rowIdx = parseInt(tr.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      
      if (shouldShowHierarchy(st)) {
        navigateHierarchyDown(rowIdx, st);
        return;
      }
      
      const mappedAction = NESTED_DOUBLE_CLICK_MAP[dblClickActionNested];
      if (mappedAction) {
        handleRowOperation(st, rowIdx, mappedAction);
      }
    });
  });
}

/**
 * Legacy *WithState variant of handleSort. Same cycle logic (unsorted→asc→desc→unsorted).
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {boolean} addToExisting - Whether to add to multi-sort
 * @deprecated Use handleSort(colIdx, addToExisting, st) instead
 */
function handleSortWithState(st, colIdx, addToExisting) {
  const criteria = getSortCriteria(st);
  const existingIdx = criteria.findIndex(c => c.column === colIdx);
  
  if (existingIdx >= 0) {
    const existing = criteria[existingIdx];
    if (existing.direction === 'asc') {
      existing.direction = 'desc';
    } else {
      criteria.splice(existingIdx, 1);
    }
  } else {
    if (!addToExisting) {
      setSortCriteria(st, []);
    }
    getSortCriteria(st).push({ column: colIdx, direction: 'asc' });
  }
  
  renderTable(st);
}

/**
 * Legacy *WithState variant of toggleSelectAll. Operates on current page indices only.
 * @param {object} st - Relation state
 * @param {HTMLElement} container - Container element
 * @deprecated Use toggleSelectAll(st) instead
 */
function toggleSelectAllWithState(st, container) {
  const pageIndices = getCurrentPageIndices(st);
  const allSelected = pageIndices.every(idx => getSelectedRows(st).has(idx));
  
  if (allSelected) {
    pageIndices.forEach(idx => getSelectedRows(st).delete(idx));
  } else {
    pageIndices.forEach(idx => getSelectedRows(st).add(idx));
  }
  
  renderTable(st);
}

/**
 * Guards inline edits to the hierarchy (parent) column against circular references.
 * Returns true when the edit is safe to commit; returns false when the new parent
 * would make the row its own ancestor (or itself), in which case the input is
 * reverted to its previous value and an error toast is shown.
 * @param {object} st - Relation state
 * @param {HTMLInputElement} input - The changed input (with data-row / data-col)
 * @returns {boolean} Whether the commit may proceed
 */
function guardHierarchyCycle(st, input) {
  const hierarchyColumn = st.rel_options && st.rel_options.hierarchy_column;
  if (!hierarchyColumn) return true;
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  if (isNaN(rowIdx) || isNaN(colIdx)) return true;
  if (st.columnNames[colIdx] !== hierarchyColumn) return true;
  const item = st.relation.items[rowIdx];
  if (!item) return true;
  const idColIdx = st.columnNames.indexOf('ID') >= 0 ? st.columnNames.indexOf('ID') : st.columnNames.indexOf('id');
  if (idColIdx < 0) return true;
  if (!wouldCreateHierarchyCycle(st, item[idColIdx], input.value)) return true;
  const oldValue = item[colIdx];
  input.value = oldValue === null || oldValue === undefined ? '' : String(oldValue);
  showToast(t('relation.hierarchy.cycle_error'), 'error');
  return false;
}

/**
 * Legacy *WithState variant for updating relation data from an inline input change.
 * Handles boolean, int, float, and string types. Stamps audit fields and logs the operation.
 * @param {object} st - Relation state
 * @param {HTMLInputElement} input - The changed input element (with data-row and data-col)
 * @deprecated Use updateRelationFromInput(input, st) instead
 */
function updateRelationFromInputWithState(st, input) {
  const rowIdx = parseInt(input.dataset.row);
  const colIdx = parseInt(input.dataset.col);
  const type = st.columnTypes[colIdx];
  
  let value;
  if (type === 'boolean') {
    if (input.indeterminate) value = null;
    else value = input.checked;
  } else if (type === 'int') {
    value = input.value === '' ? null : parseInt(input.value);
  } else if (type === 'float' || type === 'range') {
    value = input.value === '' ? null : parseFloat(input.value);
  } else {
    value = input.value;
  }
  
  const oldValue = st.relation.items[rowIdx][colIdx];
  st.relation.items[rowIdx][colIdx] = value;
  
  if (oldValue !== value) {
    stampAuditFields(st, st.relation.items[rowIdx], false);
    logOperation(st, {
      op: 'inline_edit',
      id: getRowId(st, st.relation.items[rowIdx]),
      column: st.columnNames[colIdx],
      old: oldValue,
      new: value
    });
  }
}

/**
 * Shows a simplified context menu for a column header in a nested instance.
 * Offers sort ascending/descending, filter, and clear filter options.
 * @param {object} st - Instance state
 * @param {number} colIdx - Column index
 * @param {number} x - Mouse X position
 * @param {number} y - Mouse Y position
 */
function showColumnMenuForInstance(st, colIdx, x, y) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'column-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const type = st.columnTypes[colIdx];
  const name = st.columnNames[colIdx];
  
  menu.innerHTML = `
    <div class="column-menu-header">${name} (${type})</div>
    <div class="column-menu-item" data-action="sort-asc">${t('relation.colmenu.sort_ascending')}</div>
    <div class="column-menu-item" data-action="sort-desc">${t('relation.colmenu.sort_descending')}</div>
    <div class="column-menu-separator"></div>
    <div class="column-menu-item" data-action="filter">${t('relation.colmenu.filter_dots')}</div>
    <div class="column-menu-item" data-action="clear-filter" ${!getFilters(st)[colIdx] ? 'style="display:none"' : ''}>${t('relation.colmenu.clear_filter')}</div>
  `;
  
  document.body.appendChild(menu);
  adjustMenuPosition(menu);
  
  menu.querySelectorAll('.column-menu-item').forEach(item => {
    item.addEventListener('click', () => {
      const action = item.dataset.action;
      if (action === 'sort-asc') {
        setSortCriteria(st, [{ column: colIdx, direction: 'asc' }]);
        renderTable(st);
      } else if (action === 'sort-desc') {
        setSortCriteria(st, [{ column: colIdx, direction: 'desc' }]);
        renderTable(st);
      } else if (action === 'clear-filter') {
        delete getFilters(st)[colIdx];
        setCurrentPage(st, 1);
        renderTable(st);
      }
      menu.remove();
    });
  });
  
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 10);
}

/**
 * Shows a context menu for a row in a nested instance with line operations
 * (view, edit, copy, new, delete, etc.) and bulk operations for selected rows.
 * Respects cardinality constraints for row-adding operations.
 * @param {object} st - Instance state
 * @param {number} rowIdx - Row index
 * @param {number} x - Mouse X position
 * @param {number} y - Mouse Y position
 */
function showRowMenuForInstance(st, rowIdx, x, y) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'row-ops-menu';
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const hasSelection = getSelectedRows(st).size > 0;
  const maxReached = isCardinalityMaxReached(st);
  
  const lineOperationsMap = {
    'View': { action: 'view-row', icon: '👁', label: t('relation.lineops.view') },
    'Edit': { action: 'edit-row', icon: '✏️', label: t('relation.lineops.edit') },
    'Copy': { action: 'copy-row', icon: '📋', label: t('relation.lineops.copy') },
    'New': { action: 'new-row', icon: '➕', label: t('relation.lineops.new') },
    'New Fast': { action: 'new-fast-row', icon: '⚡', label: t('relation.lineops.new_fast') },
    'Delete': { action: 'delete-row', icon: '🗑️', label: t('relation.lineops.delete') },
    'Paper Form': { action: 'paper-form-row', icon: '📄', label: t('relation.lineops.paper_form') },
    'Print': { action: 'print-row', icon: '🖨️', label: t('relation.lineops.print') }
  };
  
  const lineOptions = st.rel_options.general_line_options || DEFAULT_REL_OPTIONS.general_line_options;
  
  const lineButtonsHtml = lineOptions
    .filter(opt => lineOperationsMap[opt])
    .map(opt => {
      const op = lineOperationsMap[opt];
      const disabled = maxReached && CARDINALITY_BLOCKED_LINE.has(op.action) ? ' disabled' : '';
      return `<button class="column-menu-item" data-action="${op.action}" data-testid="button-row-${op.action}"${disabled}>${op.icon} ${op.label}</button>`;
    })
    .join('\n    ');
  
  menu.innerHTML = `
    ${lineButtonsHtml}
    ${hasSelection ? `
      <div class="column-menu-section">
        <div class="column-menu-title">${tf('relation.multiops.checked_rows', {count: getSelectedRows(st).size})}</div>
        <button class="column-menu-item" data-action="delete-selected">🗑️ ${t('relation.multiops.remove_checked')}</button>
      </div>
    ` : ''}
  `;
  
  document.body.appendChild(menu);
  adjustMenuPosition(menu);
  
  menu.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.action;
    
    handleRowOperation(st, rowIdx, action);
    menu.remove();
  });
  
  setTimeout(() => {
    document.addEventListener('click', function closeMenu(e) {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', closeMenu);
      }
    });
  }, 10);
}

/**
 * Simple display formatter for values — a lighter alternative to formatCellValue.
 * Handles boolean (✓/✗), relation (📋 count), and falls back to escaped string.
 * @param {*} value - The value to format
 * @param {string} type - Column type
 * @returns {string} Formatted display string
 */
function formatValueForDisplay(value, type) {
  if (value === null || value === undefined) return '';
  if (type === 'boolean') return value ? '✓ true' : '✗ false';
  if (type === 'relation') return `📋 ${value?.items?.length || 0} rows`;
  return escapeHtml(String(value));
}

/**
 * Generates HTML for an edit input based on column type. Handles 30+ types including:
 * i18n, object, set/bag/tuple, multi-value, boolean, number (with spin buttons),
 * select (with accordion), radio, textarea, date/datetime/time (with calendar),
 * relation, pointer, file, guid, ulid, fid, credit_card, bank_account, regex, code,
 * isbn, color (with palette), and range (with slider).
 * @param {string} type - Column type
 * @param {*} value - Current cell value
 * @param {number} colIdx - Column index
 * @param {object} st - Relation state
 * @returns {string} HTML string for the edit input
 */
function createEditInputHtml(type, value, colIdx, st) {
  const att = getAtt(st, colIdx);
  if (type === 'i18n') {
    const objJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : {}));
    return `<div class="i18n-editor" data-col="${colIdx}" data-values="${objJson}"></div>`;
  }
  if (type === 'object') {
    const objJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : {}));
    return `<div class="object-editor" data-col="${colIdx}" data-values="${objJson}"></div>`;
  }
  if (type === 'bundle') {
    return `<div class="bundle-editor att-composite att-composite-bundle" data-col="${colIdx}"></div>`;
  }
  if (type === 'set' || type === 'bag' || type === 'tuple') {
    
    return buildCollectionEditor(value, type, colIdx, att);

  }
  if (isMultiBehavior(type, att)) {
    const baseType = getMultiBaseType(type);
    const arrJson = escapeAttr(JSON.stringify(Array.isArray(value) ? value : []));
    return `<div class="multi-value-editor" data-col="${colIdx}" data-base-type="${baseType}" data-values="${arrJson}"></div>`;
  }
  const sizeClass = getInputSizeClass(type);
  if (type === 'boolean') {
    return `<input type="checkbox" data-col="${colIdx}" ${value ? 'checked' : ''}>`;
  } else if (type === 'number' || isNumberAttColumn(colIdx, st)) {
    const numCfg = getNumberConfig(att);
    const numObj = (value && typeof value === 'object' && 'value' in value) ? value : parseNumberInput(value, numCfg);
    const useSpinButtons = numCfg.show_spin_buttons && isNumberContinuous(numCfg);
    let html = '<div class="number-input-wrapper" data-col="' + colIdx + '">';
    if (useSpinButtons) {
      const stepVal = numCfg.step || (numCfg.decimal_units !== null && numCfg.decimal_units !== undefined ? Math.pow(10, -numCfg.decimal_units) : 'any');
      html += '<input type="number" class="relation-input number-input input-size-medium" data-col="' + colIdx + '"';
      html += ' value="' + (numObj.value !== null ? numObj.value : '') + '"';
      html += ' step="' + stepVal + '"';
      if (numCfg.min !== null) html += ' min="' + numCfg.min + '"';
      if (numCfg.max !== null) html += ' max="' + numCfg.max + '"';
      html += '>';
    } else {
      html += '<input type="text" class="relation-input number-input input-size-medium" data-col="' + colIdx + '"';
      html += ' value="' + escapeHtml(numObj.input || '') + '"';
      html += ' placeholder="' + (numCfg.group || 'R') + '">';
    }
    if (numObj.error !== null && numObj.error !== undefined) {
      html += '<span class="number-error-display"> ± ' + escapeHtml(typeof numObj.error === 'object' ? formatNumberValue({ value: numObj.error, error: null }, numCfg) : String(numObj.error)) + '</span>';
    }
    html += '</div>';
    return html;
  } else if (type === 'int' || type === 'float') {
    return `<input type="number" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${value !== null ? value : ''}" ${type === 'float' ? 'step="any"' : ''}>`;
  } else if (type === 'select' && (st.options[st.columnNames[colIdx]] || (isAttObject(st.relation?.columns?.[st.columnNames[colIdx]]) && st.relation.columns[st.columnNames[colIdx]].options))) {
    const colName = st.columnNames[colIdx];
    const suppl = getSelectSupplementaryOptions(st, colName);
    if (suppl.hasAccordion) {
      const valJson = escapeAttr(value !== null && value !== undefined ? String(value) : '');
      return `<div class="accordion-select-placeholder" data-col="${colIdx}" data-value="${valJson}"></div>`;
    }
    const options = getColumnOptions(st, colName);
    let html = `<select class="relation-select input-size-long" data-col="${colIdx}">`;
    html += '<option value="">' + t('relation.common.select_placeholder') + '</option>';
    Object.entries(options).forEach(([k, v]) => {
      html += `<option value="${escapeHtml(k)}" ${value === k ? 'selected' : ''}>${escapeHtml(v)}</option>`;
    });
    html += '</select>';
    return html;
  } else if (type === 'radio' && st.options[st.columnNames[colIdx]]) {
    const options = st.options[st.columnNames[colIdx]];
    let html = `<div class="relation-radio-group input-size-long" data-col="${colIdx}">`;
    Object.entries(options).forEach(([k, v]) => {
      html += `<label><input type="radio" name="edit_radio_${colIdx}" value="${escapeHtml(k)}" ${value === k ? 'checked' : ''}> <span>${escapeHtml(v)}</span></label>`;
    });
    html += '</div>';
    return html;
  } else if (type === 'textarea') {
    return `<textarea class="relation-textarea input-size-long" data-col="${colIdx}" rows="3">${value !== null ? escapeHtml(value) : ''}</textarea>`;
  } else if ((type === 'date' || type === 'datetime' || type === 'time') && isAttDateColumn(colIdx, st)) {
    const valJson = escapeAttr(JSON.stringify(value !== null && value !== undefined ? value : null));
    return `<div class="calendar-date-editor" data-col="${colIdx}" data-value="${valJson}"></div>`;
  } else if (type === 'date') {
    return `<input type="date" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${value !== null ? escapeHtml(value) : ''}">`;
  } else if (type === 'datetime') {
    return `<input type="datetime-local" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${value !== null ? escapeHtml(value) : ''}">`;
  } else if (type === 'time') {
    return `<input type="time" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${value !== null ? escapeHtml(value) : ''}">`;
  } else if (type === 'relation') {
    return `<span class="view-value">📋 ${value?.items?.length || 0} rows</span>`;
  } else if (type === 'pointer') {
    const items = value?.items || [];
    if (items.length > 0) {
      const entity = items[0][1] || '';
      const fk = items[0][2] || '';
      return `<span class="view-value">🔗 ${entity} #${fk}</span>`;
    }
    return `<span class="view-value">🔗 —</span>`;
  } else if (type === 'file') {
    return `<span class="view-value">📎 ${value?.items?.length || 0} files</span>`;
  } else if (type === 'guid') {
    const valStr = escapeHtml(value || '');
    return `<div class="guid-edit-wrapper" data-col="${colIdx}" data-value="${valStr}"></div>`;
  } else if (type === 'ulid') {
    const valStr = escapeHtml(value || '');
    return `<div class="ulid-edit-wrapper" data-col="${colIdx}" data-value="${valStr}"></div>`;
  } else if (type === 'fid') {
    const valStr = escapeHtml(value || '');
    return `<div class="fid-edit-wrapper" data-col="${colIdx}" data-value="${valStr}"></div>`;
  } else if (type === 'credit_card') {
    const valJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : {}));
    return `<div class="credit-card-edit-wrapper" data-col="${colIdx}" data-value="${valJson}"></div>`;
  } else if (type === 'bank_account') {
    const valJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : {}));
    return `<div class="bank-account-edit-wrapper" data-col="${colIdx}" data-value="${valJson}"></div>`;
  } else if (type === 'regular_expression') {
    const valJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : { pattern: '', flags: '' }));
    return `<div class="regex-edit-wrapper" data-col="${colIdx}" data-value="${valJson}"></div>`;
  } else if (type === 'code') {
    const valJson = escapeAttr(JSON.stringify(value && typeof value === 'object' ? value : { code: '', language: 'javascript' }));
    return `<div class="code-edit-wrapper" data-col="${colIdx}" data-value="${valJson}"></div>`;
  } else if (type === 'isbn') {
    const valStr = escapeHtml(value || '');
    return `<div class="isbn-edit-wrapper" data-col="${colIdx}" data-value="${valStr}"></div>`;
  } else if (type === 'color') {
    return `<div class="color-edit-row"><input type="color" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${value || '#000000'}"><button type="button" class="color-edit-btn color-edit-palette-btn" data-col="${colIdx}" data-testid="button-color-palette-${colIdx}">🎨 ${t('relation.color.palette')}</button><button type="button" class="color-edit-btn color-edit-named-btn" data-col="${colIdx}" data-testid="button-color-named-${colIdx}">📛 ${t('relation.color.named_colors')}</button></div>`;
  } else if (type === 'range') {
    const att = getAtt(st, colIdx);
    const rangeCfg = getRangeConfig(att);
    const minVal = rangeCfg.min;
    const maxVal = rangeCfg.max !== null ? rangeCfg.max : 100;
    const curVal = value !== null && value !== undefined ? value : minVal;
    const uid = 'range_' + colIdx + '_' + Date.now();
    let html = '<div class="range-edit-wrapper" data-col="' + colIdx + '">';
    html += '<div class="range-controls">';
    html += '<span class="range-label-min">' + minVal + '</span>';
    html += '<input type="range" class="range-slider" data-col="' + colIdx + '" id="' + uid + '" min="' + minVal + '" max="' + maxVal + '" value="' + curVal + '">';
    if (rangeCfg.max !== null) html += '<span class="range-label-max">' + maxVal + '</span>';
    html += '<input type="number" class="relation-input range-number" data-col="' + colIdx + '" data-range-id="' + uid + '" min="' + minVal + '" max="' + maxVal + '" value="' + curVal + '">';
    html += '</div>';
    html += '</div>';
    return html;
  } else {
    const displayVal = value !== null && value !== undefined
      ? (typeof value === 'object' ? escapeHtml(JSON.stringify(value)) : escapeHtml(value))
      : '';
    return `<input type="${getInputType(type)}" class="relation-input ${sizeClass}" data-col="${colIdx}" value="${displayVal}">`;
  }
}

/**
 * Shows a basic statistics popup for a column in a nested instance.
 * Displays count, min, max, and mean for numeric columns. Handles multi-value flattening.
 * @param {object} st - Instance state
 * @param {number} colIdx - Column index
 */
function showStatisticsPanelForInstance(st, colIdx) {
  const type = st.columnTypes[colIdx];
  const instBaseType = getMultiBaseType(type);
  const name = st.columnNames[colIdx];
  const att = getAtt(st, colIdx);
  const isMulti = isMultiBehavior(type, att);
  const rawValues = getFilteredIndices(st).map(idx => st.relation.items[idx][colIdx]).filter(v => v !== null && v !== undefined);
  
  let values;
  if (isMulti) {
    values = [];
    for (const v of rawValues) {
      if (Array.isArray(v)) {
        for (const item of v) {
          if (item !== null && item !== undefined) values.push(item);
        }
      } else {
        values.push(v);
      }
    }
  } else {
    values = rawValues;
  }
  
  const popup = document.createElement('div');
  popup.className = 'stats-popup';
  popup.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; z-index: 1000; min-width: 200px;';
  
  let statsHtml = `<h4 style="margin-bottom: 0.5rem;">${name} Statistics</h4>`;
  statsHtml += `<p>Count: ${values.length}</p>`;
  
  if (['int', 'float', 'range', 'number'].includes(instBaseType) && values.length > 0) {
    const numValues = values.map(v => {
      if (instBaseType === 'number' && v && typeof v === 'object' && 'value' in v) return typeof v.value === 'number' ? v.value : NaN;
      return Number(v);
    }).filter(n => !isNaN(n));
    if (numValues.length > 0) {
      const sum = numValues.reduce((a, b) => a + b, 0);
      const mean = sum / numValues.length;
      const min = Math.min(...numValues);
      const max = Math.max(...numValues);
      statsHtml += `<p>Min: ${min.toFixed(2)}</p>`;
      statsHtml += `<p>Max: ${max.toFixed(2)}</p>`;
      statsHtml += `<p>Mean: ${mean.toFixed(2)}</p>`;
    }
  }
  
  popup.innerHTML = statsHtml;
  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn btn-sm';
  closeBtn.textContent = 'Close';
  closeBtn.addEventListener('click', () => popup.remove());
  popup.appendChild(closeBtn);
  
  document.body.appendChild(popup);
}

// Duplicate functions removed - using parametrized versions

// Expose functions needed by extracted modules (data/export.js, data/import.js, data/integrity.js)
window._rb = {
  getLogRelation,
  DEFAULT_REL_OPTIONS,
  getAtt,
  getAttProp,
  getSelectedRows,
  getHighlightedRow,
  showToast,
  buildRowRecord,
  convertValue,
  logOperation,
  renderTable,
  checkCalendarConsistency,
  resolveColumnKind,
  getActiveKind,
  getFilteredIndices,
  isVirtualRelation,
  createVirtualRecord,
  all_entities,
  CALENDAR_DEFINITIONS
};

import { setInitDeps, init } from './app-init.js';
setInitDeps({ askAI, el, parseRelation, renderPagination, renderViewTabs, setupResizeHandle, all_entities });

/**
 * Sets up the resize handle for the table container, allowing users to drag to resize
 * the table height. Supports both mouse and touch events. Uses page coordinates to
 * handle scroll correctly. Auto-scrolls when the drag nears the bottom of the viewport.
 * Persists the final height via setManualResizeHeight().
 */
function setupResizeHandle() {
  const container = el('.relation-table-container');
  const handle = container?.querySelector('.resize-handle');
  const wrapper = container?.querySelector('.relation-table-wrapper');
  
  if (!handle || !container) return;
  
  let isResizing = false;
  let startPageY = 0;  // Use page coordinates (includes scroll)
  let startHeight = 0;
  let scrollInterval = null;
  
  // Get the main content area for adding padding
  const mainContent = document.querySelector('.main-content') || document.body;
  
  const startResize = (pageY) => {
    isResizing = true;
    startPageY = pageY;
    startHeight = wrapper ? wrapper.offsetHeight : container.offsetHeight;
    document.body.style.cursor = 'nwse-resize';
    document.body.style.userSelect = 'none';
  };
  
  const updateSize = (pageY) => {
    if (!isResizing) return;
    
    // Use page coordinates to account for scroll
    const deltaY = pageY - startPageY;
    const newHeight = Math.max(200, startHeight + deltaY);
    
    if (wrapper) {
      wrapper.style.maxHeight = newHeight + 'px';
    }
    container.style.minHeight = (newHeight + 50) + 'px';
    
    // Add large padding to allow page to grow
    mainContent.style.paddingBottom = (newHeight + 500) + 'px';
  };
  
  const startAutoScroll = () => {
    if (scrollInterval) return;
    scrollInterval = setInterval(() => {
      window.scrollBy({ top: 5, behavior: 'instant' });
    }, 30);
  };
  
  const stopAutoScroll = () => {
    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
  };
  
  const handleMove = (clientY, pageY) => {
    if (!isResizing) return;
    
    updateSize(pageY);
    
    // Auto-scroll when near bottom of viewport
    const viewportHeight = window.innerHeight;
    if (clientY > viewportHeight - 80) {
      startAutoScroll();
    } else {
      stopAutoScroll();
    }
  };
  
  const endResize = () => {
    if (isResizing) {
      // Save the manual resize height
      if (wrapper) {
        const currentHeight = parseInt(wrapper.style.maxHeight);
        if (currentHeight) {
          setManualResizeHeight(state, currentHeight);
        }
      }
      isResizing = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      mainContent.style.paddingBottom = '';
      stopAutoScroll();
    }
  };
  
  handle.addEventListener('mousedown', (e) => {
    e.preventDefault();
    startResize(e.pageY);
  });
  
  document.addEventListener('mousemove', (e) => {
    handleMove(e.clientY, e.pageY);
  });
  
  document.addEventListener('mouseup', endResize);
  
  handle.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    startResize(touch.pageY);
  }, { passive: true });
  
  document.addEventListener('touchmove', (e) => {
    if (!isResizing) return;
    const touch = e.touches[0];
    handleMove(touch.clientY, touch.pageY);
  }, { passive: true });
  
  document.addEventListener('touchend', endResize);

  document.addEventListener('click', (e) => {
    const openMenus = document.querySelectorAll('.always-visible-menu.open, .superadmin-options-menu.open, .checked-actions-menu.open, .row-ops-menu, .column-menu');
    if (openMenus.length === 0) return;
    const clickedInsideMenu = e.target.closest('.always-visible-menu, .always-visible-trigger, .superadmin-options-menu, .superadmin-options-trigger, .checked-actions-menu, .checked-actions-trigger, .row-ops-menu, .btn-row-ops, .column-menu');
    if (!clickedInsideMenu) {
      closeAllMenus();
    }
  });

}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
