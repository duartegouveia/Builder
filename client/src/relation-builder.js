import './styles.css';
import { QA_TEXT_RELATION } from './qa/qa-text-relation.js';
import { CALENDAR_DEFINITIONS, UTC_OFFSETS, CALENDAR_VALIDATION_MESSAGES, CALENDAR_DESCRIPTIONS, isGregorianLeapYear, gregorianDaysInMonth, gregorianDaysInYear, gregorianToJDN, jdnToGregorian, gregorianWeekday, weekdayFromJDN, isHijriLeapYear, hijriDaysInMonth, hijriToJDN, jdnToHijri, isJulianLeapYear, julianToJDN, jdnToJulian, rumiToJDN, jdnToRumi, isFrenchRepublicanLeapYear, frenchRepublicanToJDN, jdnToFrenchRepublican, chineseApproxToJDN, jdnToChineseApprox, getJapaneseEra, japaneseToJDN, jdnToJapanese, convertBetweenCalendars, calendarToJDN, jdnToCalendar, timeToFraction, fractionToTime, timeToSwatchBeats, swatchBeatsToTime, timeToDecimal, decimalToTime, applyTimezoneOffset, dateToNumericValue, numericValueToDate, validateDateComponents, getCalendarUnitRange, canUseNativeDateInput, checkCalendarConsistency, formatCalendarDate, getCalendarDescription } from './calendar-engine.js';
import { COLUMN_TYPES, ALL_LANGUAGES, ATT_KIND_MAP, CONTAINER_KINDS, DEFAULT_ATT, DEFAULT_NUMBER_CONFIG, NUMBER_GROUPS, OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS, NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, SET_KINDS, EXPRESSION_OPERATOR_REGISTRY, COLOR_PALETTES, NAMED_COLORS_RELATION, DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, TEMPLATE_ALWAYS_VISIBLE_OPS, mergeRelOptions, CARDINALITY_BLOCKED_ALWAYS_VISIBLE, CARDINALITY_BLOCKED_LINE, CARDINALITY_BLOCKED_MULTI, AUDIT_ATTRIBUTE_KINDS, canonicalizeRecommendedAttribute } from './core/constants.js';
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
import { evaluateRow } from './core/field-validation.js';
import { setPointerDeps, isPointerAtt, getPointerConfig, validatePointerTargets } from './core/pointers.js';
import { setCorrelationDeps, initCorrelationConfig, calculateCorrelation, analyzeAllPairs } from './views/correlation.js';
import { setMatrixDeps, initMatrixView, matrixToNumeric, matrixHeatmapColor, calculateMatrix, initMultivariateView, updateMultivariateUI } from './views/matrix.js';
import { setLookupDeps, isLookupAtt, getLookupConfig, validateLookupPaths, resolveLookupPath, resolveLookupColumnDef } from './core/lookups.js';
import { setDerivedDeps, isDerivedAtt, getDerivedConfig, resolveDerivedCell, isDerivedColumn, clearDerivedCache, canAuthorDerived } from './core/derived.js';
import { setSpreadsheetEngineDeps, evaluateSpreadsheet, validateSpreadsheetFormula, getCellAddress, buildAddressModel } from './core/spreadsheet-engine.js';
import { setConditionalDeps } from './core/conditional.js';
import { setConditionalFormatDeps, matchesFormattingCondition } from './core/conditional-format.js';
import { setAuditDeps, isAuditAtt, getAuditKind, isCreatedAudit, isModifiedAudit, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay, stampAuditFields } from './core/audit.js';
import { setAssociationDeps, isAssociationAtt, getAssociationConfig, validateAssociationCounterparts, createEmptyAssociationRelation, configureAssociationRelation, buildAssociationDisplayRelation, syncAssociationDisplay, getNextAssociationId, getAssociationColumnIndices, getAssociationEntity, getAssociationForeignKey } from './core/associations.js';
import { setHierarchyDeps, getHierarchyParentId, navigateHierarchyUp, navigateHierarchyDown, countDirectChildren, countAllDescendants, getAllDescendantValues, wouldCreateHierarchyCycle, buildHierarchyPath, getHierarchyAscendants, getHierarchyDescendantIds, getHierarchyPathString, deriveHierarchyAscendants, deriveHierarchyDescendants, deriveHierarchyPath, computeHierarchyChildsColumn, buildChildrenCountMap, isHierarchyLeaf } from './core/hierarchy.js';
import { setClusteringDeps, runClustering, addClustersAsColumn, kMeansClustering, applyCollisionDetection, tSNE, computeJointProbabilities, renderDiagram, setupDiagramClickHandler, handleDiagramClick, showDiagramPopup, hideDiagramPopup, closeDiagramPopupOnOutsideClick, reinitRelationFromStructure, stripBase64FromFileColumns } from './views/clustering.js';
import { setSavedDeps, initSavedView, createSavedSnapshot, createSavedSnapshotMulti, restoreSavedSnapshot, deleteSavedView, renderSavedViewsList } from './views/saved.js';
import { setSortingDeps, applySorting, compareValues, buildCollator, showSortPanelDialog } from './core/sorting.js';
import { setAIDeps, renderAiPromptsList, ensureAiHistoryRelation, renderAiHistoryRelation, addAiHistoryEntry, fetchAIModels, populateModelSelect, initAIView } from './views/ai.js';
import { setVirtualRelationsDeps, buildVirtualRelationFromPipeline, isVirtualRelation, createVirtualRecord, previewVirtualUpdate, overwriteKey } from './core/virtual-relations.js';
import { recomputeRelation } from './data/sync-pending.js';
import { scheduleSaveRelation } from './data/offline-store.js';
import { setAdvancedSearchDeps, getOperatorsForType, buildCriterionRow, evaluateCriterion, evaluateGroup, executePipelineOp, executeSetOp, executeJoinOp, executeGroupByOp, executeAdvancedSearch, pipelineToPortable, pipelineFromPortable, saveAdvancedSearch, loadAdvancedSearch, deleteAdvancedSearch, showSaveSearchDialog, showAdvancedSearchPanel, buildAlwaysVisibleOptionsHtml, buildSuperadminOptionsHtml, handleAlwaysVisibleAction, getInputTypeForColumn, criteriaToPortable, criteriaFromPortable, findSharedColumns, rowMatchesOnColumns } from './ui/advanced-search.js';
import { setPivotDeps, getCategoricalOrNumericColumns, initPivotConfig, renderPivotValuesConfig, computePivotData, generatePivotTable, renderPivotChart, downloadPivotChart, getAggLabels, getAggShortLabels, CHART_COLORS } from './views/pivot.js';
import { setMultiOpsDeps, getMultiOperationsList, buildMultiOptionsHtml, buildMultiOptionsMenuHtml, handleMultiAction, buildMultiPanelNavigationHtml, alignMultiPanelFieldHeights, renderMultiPanelContent, setupMultiPanelSyncScroll, setupMergeRadioEvents, setupMultiPanelNavEvents, findNextAvailablePos, showMultiEditDialog, showGroupEditDialog, showMergeDialog, showMultiCopyDialog, showMultiDeleteDialog } from './ui/multi-operations.js';
import { setColumnMenuDeps, showColumnMenu, handleColumnMenuAction, showColumnsVisibilityDialog, applyPositionFilter, applyOutliersFilter, applyBinning, applyColorBinning, showBinIntervalsPopup, applyColorScale, showIconSetDialog, openFilterDialogForColumn, showFilterValuesDialog, showFilterComparisonDialog, showFilterTextCriteriaDialog, showStatisticsPanel, closeAllMenus, closeChildDialogs, hasActiveFilter, removeColumn, removeSelectedColumns, showDataBarColorDialog, showActiveFilterColorDialog, applyActiveFilterColor, toggleGroupBy, groupByAllColumns, expandRelationColumn, expandRelationColumnThis, showGroupColumnsDialog, groupColumnsIntoRelation, adjustMenuPosition, countSyllables, getColumnUniqueColors, showBinningHelpDialog, ICON_SETS } from './ui/column-menu.js';
import { setSelectionDeps, cloneRelationForSelection, sortItemsForSelection, getIdColumnIndex, getSelectionRowId, setupSelectionSearch, selectionSearchHtml, openSelectOneDialog, openSelectManyDialog, openChooseManyDialog } from './ui/selection-dialogs.js';
import { setCellRendererDeps, buildAssociationCell, createEmptyPointerRelation, getNextPointerId, getColumnDateConfig, isAttDateColumn, getAttDateNumeric, numericToGregorianDisplay, componentsToNumeric, buildCalendarPanel, buildCalendarDateInput, buildMultiInput, buildPointerCell, openPointerSelect, addPointerRecord, removePointerRecord, openAssociationSelect, addAssociationBidirectional, removeAssociationRecord, syncCounterpartAssociation, syncAssociationDraftChanges, handleAssocAddFromToolbar, showCounterpartPicker, getAssociatedForeignKeys, findIdColIdx, getCounterpartOccupiedIds, performAssocAdd, rebuildAssociations, openAssocSelectManyDialog, resolveAssociationFkLabel, buildAssociationCompanionDropdown, openRelationInNewTab } from './ui/cell-renderers.js';
import { setStructureDeps, getAllKindTypes, getAttKindFromType, buildStructureColumnRows, convertValueForKindChange, canConvertKind, buildKindSelect, buildRelOptionsPanel, buildRelationInfoPanel, renderStructure, renderColumnEditor, applySingleStructureChange, applyAllStructureChanges, initDiagramView } from './views/structure.js';
import { setSchemaDeps, filterRelOptionsDefaults, expandRelOptionsWithDefaults, cleanRelationOutputFull, cleanRelationOutput, filterAttDefaults, expandAttToFull, cleanColumnsCompact, cleanColumnsFull, resolveRelOptionsNamedReferences, unresolveRelOptionsNamedReferences, prepareRelationForOutput, outputRelationState, outputRelationStateFull, outputToConsoleAndElements } from './data/schema.js';
import { setBundleStorageMode, getBundleStorageMode, initBundleStorageModeFromStorage, applyBundleStorageFromInput, resolveBundleStorageMode, BUNDLE_STORAGE_PREF_KEY } from './data/bundle-storage.js';
import { setOptionsDeps, loadOptionsFromSource, invalidateOptionsSourceCache, getResolvedOptions, getColumnOptions, resolveOptionsForDisplay, getRawOptions, getFixedOptions, getRecentlyUsedOptions, getMostUsedOptions, getSelectSupplementaryOptions, getAssociationSupplementaryOptions, updateRecentlyUsed, recalcMostUsed, updateSelectSupplementaryOnSave, recalcMostUsedForAllSelectColumns } from './core/options.js';
import { setStatisticsDeps, calculateStatistics } from './core/statistics.js';
import { setFilteringDeps, applyFilters, matchesCriteria, getUniqueValuesForColumn, parseTimeToMs, applyQuickSearch, filterByQuickSearch, buildSearchInputHtml } from './core/filtering.js';
import { paginateIndices } from './core/pagination.js';
import { setCellEditorDeps, createInputForType, getInputType, getInputSizeClass, formatValueForInput } from './ui/cell-editors.js';
import { parseCSV, detectCSVSeparator, parseCSVLine, parseJSONFile, parseXMLFile, parseHTMLFile, parseExcelXML } from './data/parsers.js';
import { setRowOpsDeps, showRowOperationsMenu, handleRowOperation, startAnchoredInsert, getNextNegativeId, isAttVisibleInOperation, isAttIncludedInNewFast, generateRowFormattedContent, formatValueForViewDisplay, injectDatapotViewUi, initRelationFieldsInContainer, initMergeEditorsInContainer, readMergeFieldValue, parseSpreadsheetCellValue, createSpreadsheetCellEditor, initMultiInputsInContainer, buildI18nEditor, buildArrayOfObjectsEditor, buildObjectEditor, initI18nEditorsInContainer, initObjectEditorsInContainer, initCalendarDateEditorsInContainer, initNumberEditorsInContainer, initColorEditorsInContainer, initSpecialKindEditorsInContainer, showColorPaletteForInput, showNamedColorsDialog, createEmptyFileRelation, processFilesForRelation, initFileFieldsInContainer, renderFileGallery, closeRowOperationPanel, showRowViewDialog, showRowCopyDialog, showRowDeleteDialog, showRowNewDialog, showRowPaperFormDialog, showRowPrintDialog, showRowEditDialog, showNestedRelationDialog, openNestedRelationDialog, focusFirstElement, showContentBasedOnMode, showContentInDetailPanel, showContentInPopup, clearDetailPanel, showNestedRelationDialogFromData, updateRelationFromInput, scrollFirstErrorIntoView } from './ui/row-operations.js';
import { setDemoDeps, generateDemoRelation, generateDemoDataForEntity, generateNumberFromDistributions, getColumnGenerationInfo, getDemoGeneratorNames, getDistributionNames, getDistributionParams, getDistributionRangeWarning, suggestWidenedBounds } from './core/demo.js';
import { setCardsDeps, renderCardsView } from './views/cards.js';
import { setFeedbackDeps, showFeedbackDialog } from './ui/feedback-dialog.js';
import { setFeedbackManagerDeps, showFeedbackManager } from './ui/feedback-manager.js';
import { setLessonPanelDeps, showLessonPanel, closeLessonPanel, openLessonPanelOnLesson, shouldShowLessonIcon } from './ui/lesson-panel.js';
import { setDemoModeDeps, enterDemoMode, exitDemoMode, isDemoActive } from './ui/demo-mode.js';
import { setAccordionDeps, buildAccordionSelectWidget, initAccordionSelectsInContainer } from './ui/accordion.js';
import { renderSchemaNav, destroySchemaNav } from './ui/schema-nav.js';
import { initSyncPanel } from './ui/sync-panel.js';
import { renderGroupByPanel, setGroupByPanelDeps } from './ui/group-by-panel.js';
import { showKeyboardHelpTooltip, hideKeyboardHelpTooltip } from './ui/keyboard-help-tooltip.js';
import { initDatapotInbox } from './ui/datapot-inbox.js';
import { initCdmMenu, toggleCdmMenu, closeCdmMenus } from './ui/cdm-menu.js';
import { toggleEpistemicMenu } from './ui/epistemic-menu.js';
let ALL_SCHEMA_ENTITIES = null;
import { setInheritanceDeps, getIsAChain, wouldCreateIsACycle, getCanBeChildren, getCanBeTree, getInheritedColumns, cascadeUpCreate, cascadeDelete, cascadeRestore, countLinkedAncestorRows, countLinkedTypeRows, cascadeDownCreate, resolveInstanceData, getActiveTypes, addMixinType, removeMixinType, getEntityFieldsBySection, showSpecializeDialog, buildActiveTypeBadges, buildSectionedForm, ensureInstanceColumns, buildIsAEditPanel, saveIsAEditPanel } from './core/inheritance.js';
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


// appendDerivedCellInput is extracted to ./views/derived-cell.js (re-imported
// under the same name) so its lookup-error/click branch is unit-testable; its
// host helpers are wired via setDerivedCellDeps alongside setTableDeps below.
import { setDerivedCellDeps, appendDerivedCellInput } from './views/derived-cell.js';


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
      const merged = { ...DEFAULT_ATT, ...canonicalizeRecommendedAttribute(val) };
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

  // Shared refresh: re-resolve each dependent lookup at the given row index and
  // update its displayed value + hidden input in the DOM.
  const refreshDependentLookups = (dependentColIndices, rowIdx) => {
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
  };

  // Association sources commit straight to the row and emit no input/change
  // event; the association cell dispatches a bubbling `assoc-changed` instead.
  // Refresh any dependent lookups when the source association changes.
  container.addEventListener('assoc-changed', (e) => {
    const colIdx = e && e.detail && typeof e.detail.colIdx === 'number' ? e.detail.colIdx : -1;
    if (colIdx < 0) return;
    const sourceColName = st.columnNames[colIdx];
    const dependentColIndices = deps[sourceColName];
    if (!dependentColIndices || dependentColIndices.length === 0) return;
    let rowIdx = st.relation.items.indexOf(row);
    const isNewRow = rowIdx < 0;
    if (isNewRow) {
      st.relation.items.push(row);
      rowIdx = st.relation.items.length - 1;
    }
    refreshDependentLookups(dependentColIndices, rowIdx);
    if (isNewRow) st.relation.items.pop();
  });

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

      refreshDependentLookups(dependentColIndices, rowIdx);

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
 * Adds a new per-column spreadsheet formula column to the relation. The column is a
 * derived att (`attribute_kind: ['derived']`, `derived.mode: 'spreadsheet'`) so it
 * is evaluated read-only by the unified derived path in BOTH the Table and
 * Spreadsheet views. Results remain dynamic and are never copied into row items.
 * @param {object} st - Relation state
 * @param {string|{name?:string,title?:string,type?:string,formula?:string,position?:string}} [specOrAfter]
 *   Either a validated draft spec `{ name, title, type, formula, position }` or a
 *   legacy `afterColName` string.
 * @returns {number} The index of the newly created column
 */
function addFormulaColumn(st, specOrAfter) {
  const isSpec = specOrAfter && typeof specOrAfter === 'object';
  const spec = isSpec ? specOrAfter : { position: specOrAfter };

  let name = String(spec.name || '').trim();
  if (!name || st.columnNames.includes(name)) {
    const base = name || 'formula';
    name = base;
    let n = 1;
    while (st.columnNames.includes(name)) { n += 1; name = base + '_' + n; }
  }

  const lang = (typeof window !== 'undefined' && window.currentLang) || 'pt';
  const titleText = String(spec.title || '').trim();
  const displayTitle = titleText
    ? { [lang]: titleText, en: titleText, pt: titleText }
    : { pt: 'Fórmula', en: 'Formula', es: 'Fórmula', fr: 'Formule', it: 'Formula', de: 'Formel' };

  st.relation.columns[name] = {
    name: displayTitle,
    attribute_kind: ['derived'],
    derived: {
      mode: 'spreadsheet',
      formula: String(spec.formula || '').trim(),
      type: spec.type || 'number',
      options: {}
    },
    editable: false
  };
  if (Array.isArray(st.relation.items)) {
    st.relation.items.forEach(row => { if (Array.isArray(row)) row.push(null); });
  }

  const resolved = resolveAttColumns(st.relation.columns);
  st.columnNames = resolved.names;
  st.columnTypes = resolved.types;
  st.columnAtts = resolved.atts;
  buildColumnDependencies(st);

  const pos = spec.position;
  if (pos === '__start__') {
    let cv = getColumnsVisible(st);
    if (!cv) {
      cv = {};
      st.columnNames.forEach(col => { cv[col] = 0; });
    }
    const reordered = { [name]: 0 };
    Object.entries(cv).forEach(([k, v]) => {
      if (k !== name) reordered[k] = v;
    });
    setColumnsVisible(st, reordered);
    logOperation(st, { op: 'columns_visible_reorder', source_column: '__start__', new_column: name });
  } else {
    const vis = getVisibleColumnIndices(st).filter(i => st.columnNames[i] !== name);
    let anchor;
    if (pos && pos !== '__end__' && st.columnNames.includes(pos)) {
      anchor = pos;
    } else {
      anchor = vis.length ? st.columnNames[vis[vis.length - 1]] : (st.columnNames[0] || name);
    }
    insertColumnAfterInVisible(st, anchor, name);
  }

  clearDerivedCache(st);
  logOperation(st, { op: 'spreadsheet_add_formula_column', column_created: name });
  if (typeof outputRelationState === 'function') outputRelationState(st);
  if (typeof updateJsonOutput === 'function') updateJsonOutput(st);
  showToast(tf('relation.toast.column_created', { col: name }), 'success');
  return st.columnNames.indexOf(name);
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
    
    // Apply default rel_options if not present or incomplete. mergeRelOptions is
    // the shared merge so this path preserves exactly the same set of saved
    // options as the instance loader (no silently dropped inheritance/hierarchy
    // settings).
    const parsedRelOptions = data.rel_options || {};
    data.rel_options = mergeRelOptions(parsedRelOptions);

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

import { resolveGroupValue, applyGroupBy, getGroupItemCount } from './core/grouping.js';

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
  getUiState: getUiState,
  evaluateSpreadsheet: evaluateSpreadsheet,
  validateSpreadsheetFormula: validateSpreadsheetFormula
});

setSpreadsheetEngineDeps({
  getSortedIndices: getSortedIndices,
  getVisibleColumnIndices: getVisibleColumnIndices,
  getGroupByColumns: getGroupByColumns,
  resolveDerivedCell: resolveDerivedCell,
  getAllEntities: function() { return all_entities; }
});

setConditionalDeps({
  all_entities: all_entities,
  resolveLookupPath: resolveLookupPath,
  isLookupAtt: isLookupAtt,
  getLookupConfig: getLookupConfig,
  formatValueForViewDisplay: formatValueForViewDisplay,
  showToast: showToast
});

setConditionalFormatDeps({
  hasActiveFilter: hasActiveFilter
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
  numericToGregorianDisplay: numericToGregorianDisplay,
  formatCellValue: formatCellValue,
  getColumnOptions: getColumnOptions,
  getAtt: getAtt,
  switchView: switchView,
  handleRowOperation: handleRowOperation,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  tf: function(k, p) { return (window.tf || function(x) { return x; })(k, p); }
});

setCardsDeps({
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  tf: function(k, p) { return (window.tf || function(x) { return x; })(k, p); },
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
  renderTable: renderActiveGrid,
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
  getAttDisplayName: getAttDisplayName,
  resolveDerivedCell: resolveDerivedCell,
  clearDerivedCache: clearDerivedCache,
  renderTable: (s) => renderActiveGrid(s),
  showToast: showToast,
  showConfirmDialog: showConfirmDialog,
  getSelectedRows: getSelectedRows,
  setSelectedRows: setSelectedRows,
  getSortedIndices: getSortedIndices,
  setSortedIndices: setSortedIndices,
  getFilteredIndices: getFilteredIndices,
  setFilteredIndices: setFilteredIndices,
  getCurrentPage: getCurrentPage,
  getCurrentPageIndices: getCurrentPageIndices,
  setCurrentPage: setCurrentPage,
  getPageSize: getPageSize,
  setPageSize: setPageSize,
  getCurrentView: getCurrentView,
  getCardsPageSize: getCardsPageSize,
  getCardsCurrentPage: getCardsCurrentPage,
  getTotalPages: getTotalPages,
  removeSelectedRows: removeSelectedRows,
  removeUnselectedRows: removeUnselectedRows,
  isCardinalityMaxReached: isCardinalityMaxReached,
  generateRowFormattedContent: generateRowFormattedContent,
  formatValueForViewDisplay: formatValueForViewDisplay,
  formatCellValue: formatCellValue,
  initMergeEditorsInContainer: initMergeEditorsInContainer,
  readMergeFieldValue: readMergeFieldValue,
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
  renderTable: (s) => renderActiveGrid(s),
  clearDerivedCache: clearDerivedCache,
  outputRelationState: outputRelationState,
  showToast: showToast,
  showConfirmDialog: showConfirmDialog,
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
  getAllDescendantValues: getAllDescendantValues,
  wouldCreateIsACycle: wouldCreateIsACycle
});

setRowOpsDeps({
  el: el,
  getAllEntities: () => all_entities,
  getAtt: getAtt,
  getAttFullName: getAttFullName,
  getAttDisplayName: getAttDisplayName,
  getI18nText: getI18nText,
  renderTable: renderTable,
  renderSpreadsheet: renderSpreadsheet,
  renderCardsView: renderCardsView,
  getCurrentView: getCurrentView,
  clearDerivedCache: clearDerivedCache,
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
  cascadeRestore: cascadeRestore,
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
    // Persist edits for offline use (debounced; fails soft if no IndexedDB).
    scheduleSaveRelation(name, st.relation);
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
  return paginateIndices(getSortedIndices(st), getPageSize(st), getCurrentPage(st)).totalPages;
}

/**
 * Returns the subset of sorted indices that belong to the current page.
 * Returns all sorted indices when page size is 'all'.
 * @param {object} [st=state] - Relation state
 * @returns {number[]} Array of item indices for the current page
 */
function getCurrentPageIndices(st = state) {
  const page = paginateIndices(getSortedIndices(st), getPageSize(st), getCurrentPage(st));
  if (page.totalItems > 0 && getCurrentPage(st) !== page.currentPage) {
    setCurrentPage(st, page.currentPage);
  }
  return page.pageIndices;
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


setDerivedCellDeps({ resolveDerivedCell, createInputForType, applyConditionalFormatting, setHighlightedRow, handleRowOperation });

import { setTableDeps, renderTable, getLookupErrorRowIndices } from './views/table.js';
setTableDeps({
  appendDerivedCellInput, applyConditionalFormatting, attachTableEventListeners, el,
  getColumnWidth, getCurrentPageIndices, getSortIndicator, getVisibleColumnIndices,
  renderGroupByPanel, renderPagination, reorderRowByDragDrop, setupResizeHandle,
  shouldShowHierarchy, syncFooterColumnWidths, updateHeaderCheckbox,
  renderGridAfterSearchClear: (st) => renderActiveGrid(st)
});

import { setSpreadsheetDeps, renderSpreadsheet } from './views/spreadsheet.js';
setSpreadsheetDeps({
  getVisibleColumnIndices, getAtt, getAttDisplayName, resolveDerivedCell, isDerivedColumn,
  clearDerivedCache, showToast, showRowEditDialog, addFormulaColumn, canAuthorDerived,
  startAnchoredInsert, showRowMenuForInstance, isCardinalityMaxReached,
  parseSpreadsheetCellValue, createSpreadsheetCellEditor, isAssociationAtt, isAuditAtt,
  evaluateRow, stampAuditFields, logOperation, syncAssociationDraftChanges,
  buildColumnDependencies, outputRelationState, updateJsonOutput,
  getAllEntities: () => all_entities
});

/**
 * Renders the shared data grid in the currently active list view. Spreadsheet
 * rendering owns its table call, so callers must dispatch here rather than ask
 * renderTable to call back into the complete spreadsheet renderer.
 */
function renderActiveGrid(st = state) {
  const view = getCurrentView(st);
  if (view === 'spreadsheet') return renderSpreadsheet(st);
  if (view === 'cards') return renderCardsView(st);
  return renderTable(st);
}

import { setTableEventsDeps, renderPagination, syncFooterColumnWidths, isLongPressJustTriggered, attachTableEventListeners } from './views/table-events.js';
setTableEventsDeps({ el, getTotalPages, isCardinalityMinUnmet, isCardinalityMaxReached, updateHeaderCheckbox, handleSort, toggleSelectAll, guardHierarchyCycle, showRowMenuForInstance, shouldShowHierarchy });

import { setTableInstanceDeps, askAIWithState, getSortIndicatorWithState, updateHeaderCheckboxWithState, renderPaginationWithState, createInputForTypeWithState, attachTableEventListenersWithState, handleSortWithState, guardHierarchyCycle, toggleSelectAllWithState, updateRelationFromInputWithState, showRowMenuForInstance, formatValueForDisplay } from './views/table-instance.js';
setTableInstanceDeps({ el, getCurrentPageIndices, isCardinalityMaxReached, shouldShowHierarchy, showStatisticsPanelForInstance });

import { setRowSelectionDeps, updateHeaderCheckbox, toggleSelectAll, invertSelection, removeSelectedRows, restoreRemovedRows, removeUnselectedRows, restoreItemsSnapshot } from './views/row-selection.js';
setRowSelectionDeps({
  el,
  renderTable,
  getCurrentPageIndices,
  updateJsonOutput,
  getMatchingIndices(st) {
    applyFilters(st);
    applySorting(st);
    return getSortedIndices(st);
  },
});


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
  
  renderActiveGrid(st);
}

setColumnMenuDeps({
  t: function(k) { return t(k); },
  tf: function(k, v) { return tf(k, v); },
  el: function(s, st) { return el(s, st); },
  renderTable: function(st) { return renderActiveGrid(st); },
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
  isLongPressJustTriggered: function() { return isLongPressJustTriggered(); }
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
  spreadsheet: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>',
};


import { setViewRenderDeps, renderViewTabs, getEffectiveAlwaysVisibleOptions, switchView, renderAI, renderAnalysis, renderPivot, renderSaved } from './views/view-render.js';
setViewRenderDeps({ el, elMain, elAllMain, VIEW_DISPLAY_NAMES, VIEW_TAB_ICONS });

setGroupByPanelDeps({
  el: (...a) => el(...a),
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  escapeHtml: (...a) => escapeHtml(...a),
  isInsideNestedRelation: (...a) => isInsideNestedRelation(...a),
  renderCardsView: (...a) => renderCardsView(...a),
  renderTable: (...a) => renderTable(...a),
});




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
  setCurrentPage: setCurrentPage,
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
  suggestWidenedBounds: suggestWidenedBounds,
  checkPermission: checkPermission,
  resolveColumnKind: resolveColumnKind,
  showFeedbackDialog: showFeedbackDialog,
  showLessonPanel: showLessonPanel,
  toggleCdmMenu: toggleCdmMenu,
  toggleEpistemicMenu: toggleEpistemicMenu,
  openNestedRelationDialog: openNestedRelationDialog,
  buildVirtualRelationFromPipeline: buildVirtualRelationFromPipeline
});

setVirtualRelationsDeps({
  getAllEntities: function() { return all_entities; },
  resolveAttColumns: resolveAttColumns,
  renderTable: renderTable,
  recomputeRelation: recomputeRelation,
  executePipelineOp: executePipelineOp,
  syncCounterpartAssociation: syncCounterpartAssociation,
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
  resetBaseContext: function() {
    try { closeAllMenus(); } catch (e) {}
    try { closeAllRelMenus(document.querySelector('.rel-menu-bar')); } catch (e) {}
    try { closeCdmMenus(); } catch (e) {}
    try { hideKeyboardHelpTooltip(); } catch (e) {}
  },
  reopenLessonPanel: function(lessonId, st) { openLessonPanelOnLesson(lessonId, st || state); }
});

window.__relationState = state;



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
      const entity = getAssociationEntity(items[0], value) || '';
      const fk = getAssociationForeignKey(items[0], value) || '';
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
  previewVirtualUpdate,
  overwriteKey,
  all_entities,
  CALENDAR_DEFINITIONS,
  scrollFirstErrorIntoView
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
