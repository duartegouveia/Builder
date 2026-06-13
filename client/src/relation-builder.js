import './styles.css';
import { QA_TEXT_RELATION } from './qa/qa-text-relation.js';
import { CALENDAR_DEFINITIONS, UTC_OFFSETS, CALENDAR_VALIDATION_MESSAGES, CALENDAR_DESCRIPTIONS, isGregorianLeapYear, gregorianDaysInMonth, gregorianDaysInYear, gregorianToJDN, jdnToGregorian, gregorianWeekday, weekdayFromJDN, isHijriLeapYear, hijriDaysInMonth, hijriToJDN, jdnToHijri, isJulianLeapYear, julianToJDN, jdnToJulian, rumiToJDN, jdnToRumi, isFrenchRepublicanLeapYear, frenchRepublicanToJDN, jdnToFrenchRepublican, chineseApproxToJDN, jdnToChineseApprox, getJapaneseEra, japaneseToJDN, jdnToJapanese, convertBetweenCalendars, calendarToJDN, jdnToCalendar, timeToFraction, fractionToTime, timeToSwatchBeats, swatchBeatsToTime, timeToDecimal, decimalToTime, applyTimezoneOffset, dateToNumericValue, numericValueToDate, validateDateComponents, getCalendarUnitRange, canUseNativeDateInput, checkCalendarConsistency, formatCalendarDate, getCalendarDescription } from './calendar-engine.js';
import { COLUMN_TYPES, ALL_LANGUAGES, ATT_KIND_MAP, CONTAINER_KINDS, DEFAULT_ATT, DEFAULT_NUMBER_CONFIG, NUMBER_GROUPS, OBJECT_PROPERTY_DESCRIPTOR_DEFAULTS, NUMERIC_EXPRESSION_KINDS, PROPOSITION_KINDS, SET_KINDS, EXPRESSION_OPERATOR_REGISTRY, COLOR_PALETTES, NAMED_COLORS_RELATION, DEFAULT_REL_OPTIONS, DEFAULT_UI_STATE, CARDINALITY_BLOCKED_ALWAYS_VISIBLE, CARDINALITY_BLOCKED_LINE, CARDINALITY_BLOCKED_MULTI, AUDIT_ATTRIBUTE_KINDS } from './core/constants.js';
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
import { setDerivedDeps, isDerivedAtt, getDerivedConfig, resolveDerivedCell, clearDerivedCache, canAuthorDerived } from './core/derived.js';
import { setConditionalDeps } from './core/conditional.js';
import { setAuditDeps, isAuditAtt, getAuditKind, isCreatedAudit, isModifiedAudit, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay, stampAuditFields } from './core/audit.js';
import { setAssociationDeps, isAssociationAtt, getAssociationConfig, validateAssociationCounterparts, createEmptyAssociationRelation, configureAssociationRelation, buildAssociationDisplayRelation, syncAssociationDisplay, getNextAssociationId } from './core/associations.js';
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
import { setOptionsDeps, loadOptionsFromSource, invalidateOptionsSourceCache, getResolvedOptions, getColumnOptions, resolveOptionsForDisplay, getRawOptions, getFixedOptions, getRecentlyUsedOptions, getMostUsedOptions, getSelectSupplementaryOptions, getAssociationSupplementaryOptions, updateRecentlyUsed, recalcMostUsed, updateSelectSupplementaryOnSave, recalcMostUsedForAllSelectColumns } from './core/options.js';
import { setStatisticsDeps, calculateStatistics } from './core/statistics.js';
import { setFilteringDeps, applyFilters, matchesCriteria, getUniqueValuesForColumn, parseTimeToMs, applyQuickSearch, filterByQuickSearch, buildSearchInputHtml } from './core/filtering.js';
import { setCellEditorDeps, createInputForType, getInputType, getInputSizeClass, formatValueForInput } from './ui/cell-editors.js';
import { parseCSV, detectCSVSeparator, parseCSVLine, parseJSONFile, parseXMLFile, parseHTMLFile, parseExcelXML } from './data/parsers.js';
import { setRowOpsDeps, showRowOperationsMenu, handleRowOperation, getNextNegativeId, isAttVisibleInOperation, isAttIncludedInNewFast, generateRowFormattedContent, formatValueForViewDisplay, initRelationFieldsInContainer, initMultiInputsInContainer, buildI18nEditor, buildArrayOfObjectsEditor, buildObjectEditor, initI18nEditorsInContainer, initObjectEditorsInContainer, initCalendarDateEditorsInContainer, initNumberEditorsInContainer, initColorEditorsInContainer, initSpecialKindEditorsInContainer, showColorPaletteForInput, showNamedColorsDialog, createEmptyFileRelation, processFilesForRelation, initFileFieldsInContainer, renderFileGallery, closeRowOperationPanel, showRowViewDialog, showRowCopyDialog, showRowDeleteDialog, showRowNewDialog, showRowPaperFormDialog, showRowPrintDialog, showRowEditDialog, showNestedRelationDialog, openNestedRelationDialog, focusFirstElement, showContentBasedOnMode, showContentInDetailPanel, showContentInPopup, clearDetailPanel, showNestedRelationDialogFromData, updateRelationFromInput } from './ui/row-operations.js';
import { setDemoDeps, generateDemoRelation, generateDemoDataForEntity, generateNumberFromDistributions, getColumnGenerationInfo, getDemoGeneratorNames, getDistributionNames } from './core/demo.js';
import { setCardsDeps, renderCardsView } from './views/cards.js';
import { setFeedbackDeps, showFeedbackDialog } from './ui/feedback-dialog.js';
import { setFeedbackManagerDeps, showFeedbackManager } from './ui/feedback-manager.js';
import { setLessonPanelDeps, showLessonPanel, closeLessonPanel, openLessonPanelOnLesson, shouldShowLessonIcon } from './ui/lesson-panel.js';
import { setDemoModeDeps, enterDemoMode, exitDemoMode, isDemoActive } from './ui/demo-mode.js';
import { setAccordionDeps, buildAccordionSelectWidget, initAccordionSelectsInContainer } from './ui/accordion.js';
import { renderSchemaNav, destroySchemaNav } from './ui/schema-nav.js';
import { initSyncPanel } from './ui/sync-panel.js';
import { initCdmMenu, toggleCdmMenu } from './ui/cdm-menu.js';
import { ALL_CDM_ENTITIES } from './cdm/cdm-entities.js';
let ALL_SCHEMA_ENTITIES = null;
import { setInheritanceDeps, getIsAChain, getCanBeChildren, getCanBeTree, getInheritedColumns, cascadeUpCreate, cascadeUpDelete, cascadeDownCreate, resolveInstanceData, getActiveTypes, addMixinType, removeMixinType, getEntityFieldsBySection, showSpecializeDialog, buildActiveTypeBadges, buildSectionedForm, ensureInstanceColumns, buildIsAEditPanel, saveIsAEditPanel } from './core/inheritance.js';
import { setTemplateDeps, isTemplateMode, getActiveItems, setActiveItems, getTemplateNames, getTemplateNamesAcrossAllEntities, getTemplateInfo, ensureTemplateItems, applyTemplate, deleteTemplate, renameTemplate, canManageTemplates, showTemplateEnterDialog, showTemplateApplyDialog, showTemplateManageDialog, enterTemplateMode, exitTemplateMode, syncItemsForMode, renderTemplateTopBar, hideTemplateTopBar } from './core/templates.js';

/**
 * Resolves the effective column kind from a column definition value.
 * Handles both simple string kinds (e.g., 'string', 'int') and complex attribute objects
 * with multi-kind support via `attribute_kind` arrays.
 * @param {string|object} colValue - Column definition: either a kind string or an attribute object
 * @returns {string} The resolved kind string (e.g., 'string', 'int', 'date')
 * @note Uses ATT_KIND_MAP for alias resolution (e.g., 'text' → 'string')
 * @issue No validation that colValue.attribute_kind contains valid kind strings
 */
function resolveColumnKind(colValue) {
  if (typeof colValue === 'string') return colValue;
  if (colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind) && colValue.attribute_kind.length > 0) {
    const activeKind = colValue._active_kind || colValue.attribute_kind[0];
    return ATT_KIND_MAP[activeKind] || activeKind;
  }
  return 'string';
}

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
 * Extracts date/datetime column values from a relation state for agenda/calendar display.
 * Iterates all columns, finds date/datetime kinds, and collects date strings per column.
 * Supports multiple date formats: numeric JDN objects, ISO strings, raw numbers, and Date instances.
 * @param {object} st - Relation state with columnTypes, columnNames, and relation.items
 * @returns {Array<{name:string, color:string, dates:Array<{date:string, rowId:number}>, visible:boolean, colIdx:number}>}
 *   Array of date sets, one per date/datetime column, each with extracted dates and a cycling color
 * @issue Uses a fixed 8-color palette that may not be sufficient for relations with many date columns
 * @issue Does not handle timezone offsets for string-based date parsing
 */
function extractAgendaDates(st) {
  const items = st?.relation?.items || st?.data;
  if (!items || !st.columnTypes) return [];
  const dateSets = [];
  const colors = ['#4a9eff', '#e53935', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#d81b60', '#5c6bc0'];
  let colorIdx = 0;
  for (let c = 0; c < st.columnTypes.length; c++) {
    const rawKind = st.columnTypes[c];
    const kind = resolveColumnKind(rawKind);
    if (kind !== 'date' && kind !== 'datetime') continue;
    const name = getAttI18nTitle(st, c) || st.columnNames[c] || 'Date ' + c;
    const dates = [];
    for (let r = 0; r < items.length; r++) {
      const val = items[r][c];
      if (!val) continue;
      let dateStr = null;
      if (typeof val === 'object' && val.numeric !== undefined) {
        const jdn = Math.round(val.numeric);
        const greg = jdnToGregorian(jdn);
        if (greg) {
          dateStr = greg.year + '-' + String(greg.month).padStart(2, '0') + '-' + String(greg.day).padStart(2, '0');
        }
      } else if (typeof val === 'string') {
        const d = new Date(val);
        if (!isNaN(d.getTime())) {
          dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
      } else if (typeof val === 'number') {
        const jdn = Math.round(val);
        const greg = jdnToGregorian(jdn);
        if (greg) {
          dateStr = greg.year + '-' + String(greg.month).padStart(2, '0') + '-' + String(greg.day).padStart(2, '0');
        }
      } else if (val instanceof Date) {
        dateStr = val.getFullYear() + '-' + String(val.getMonth() + 1).padStart(2, '0') + '-' + String(val.getDate()).padStart(2, '0');
      }
      if (dateStr) {
        dates.push({ date: dateStr, rowId: r });
      }
    }
    dateSets.push({ name: name, color: colors[colorIdx % colors.length], dates: dates, visible: true, colIdx: c });
    colorIdx++;
  }
  return dateSets;
}

/**
 * Checks if a column type string represents a multi-value type (prefixed with 'multi_').
 * @param {string} type - The column type string
 * @returns {boolean} True if the type starts with 'multi_'
 */
function isMultiType(type) {
  return typeof type === 'string' && type.startsWith('multi_');
}

/**
 * Strips the 'multi_' prefix from a multi-value type to get the base type.
 * @param {string} type - The column type string (e.g., 'multi_int')
 * @returns {string} The base type (e.g., 'int'), or the original type if not multi
 */
function getMultiBaseType(type) {
  if (isMultiType(type)) return type.substring(6);
  return type;
}

/**
 * Determines if a column should behave as multi-value, either by type prefix or att.multiple flag.
 * @param {string} type - The column type
 * @param {object|null} att - The attribute configuration object
 * @returns {boolean} True if multi-value behavior applies
 */
function isMultiBehavior(type, att) {
  return isMultiType(type) || (att && att.multiple === true);
}

/**
 * Checks if a column value is a full attribute object (has an attribute_kind array).
 * Distinguishes between simple string types ('int') and rich attribute definitions.
 * @param {*} colValue - The column definition value from relation.columns
 * @returns {boolean} True if the value is an attribute object
 */
function isAttObject(colValue) {
  return colValue && typeof colValue === 'object' && Array.isArray(colValue.attribute_kind);
}

/**
 * Retrieves the attribute definition object for a column by index.
 * Returns null for simple string types or missing attributes.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {object|null} The attribute object or null
 */
function getAtt(st, colIdx) {
  if (!st.columnAtts) return null;
  const att = st.columnAtts[colIdx];
  if (!att || typeof att === 'string') return null;
  return att;
}

/**
 * Gets a specific property from a column's attribute, with fallback to DEFAULT_ATT.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @param {string} prop - Property name to retrieve
 * @param {*} [fallback] - Override fallback; uses DEFAULT_ATT[prop] if not provided
 * @returns {*} The property value
 */
function getAttProp(st, colIdx, prop, fallback) {
  const att = getAtt(st, colIdx);
  if (!att) return fallback !== undefined ? fallback : DEFAULT_ATT[prop];
  return att[prop] !== undefined ? att[prop] : (fallback !== undefined ? fallback : DEFAULT_ATT[prop]);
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
  cellEl.appendChild(createInputForType(result.type || 'string', result.value, rowIdx, colIdx, false, st));
  if (applyCond) applyConditionalFormatting(result.value, colIdx, cellEl, rowIdx, st);
  return true;
}

/**
 * Gets the internationalized title for a column, trying att.name then att.short_name with
 * language fallback (current → en → pt). Falls back to the raw column name.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The localized column title
 */
function getAttI18nTitle(st, colIdx) {
  const lang = window.currentLang || 'pt';
  const att = getAtt(st, colIdx);
  if (att) {
    const name = att.name;
    if (name && typeof name === 'object') {
      return name[lang] || name.en || name.pt || st.columnNames[colIdx];
    }
    if (name && typeof name === 'string') return name;
    const shortName = att.short_name;
    if (shortName && typeof shortName === 'object') {
      return shortName[lang] || shortName.en || shortName.pt || st.columnNames[colIdx];
    }
    if (shortName && typeof shortName === 'string') return shortName;
  }
  return st.columnNames[colIdx];
}

/**
 * Gets the display name for a column, preferring short_name over name.
 * Uses getI18nText for localization resolution.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The display name
 */
function getAttDisplayName(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att) {
    const shortName = att.short_name;
    if (shortName) {
      const resolved = getI18nText(shortName);
      if (resolved) return resolved;
    }
    const name = att.name;
    if (name) {
      const resolved = getI18nText(name);
      if (resolved) return resolved;
    }
  }
  return st.columnNames[colIdx];
}

/**
 * Gets the full (non-abbreviated) name for a column, using att.name only.
 * Falls back to raw column name from st.columnNames.
 * @param {object} st - Relation state
 * @param {number} colIdx - Column index
 * @returns {string} The full column name
 */
function getAttFullName(st, colIdx) {
  const att = getAtt(st, colIdx);
  if (att && att.name) {
    const resolved = getI18nText(att.name);
    if (resolved) return resolved;
  }
  return st.columnNames[colIdx];
}


/**
 * Resolves an internationalized text value. Supports strings, i18n objects ({pt:'...', en:'...'}),
 * and falls back to first value or String coercion.
 * @param {string|object|*} value - The text or i18n object
 * @param {string} [lang] - Language code override; defaults to window.currentLang or 'pt'
 * @returns {string} The resolved text
 */
function getI18nText(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const l = lang || window.currentLang || 'pt';
    return value[l] || value.en || value.pt || Object.values(value)[0] || '';
  }
  return String(value);
}

/**
 * Translates a column kind into a human-readable label using the i18n system.
 * Handles 'lookup:target' compound kinds by translating both parts.
 * @param {string} kind - The kind string (e.g., 'string', 'lookup:product')
 * @returns {string} Translated label or the original kind if no translation found
 */
function translateKind(kind) {
  if (!kind) return '';
  var baseKind = kind;
  if (kind.indexOf('lookup:') === 0) {
    var lookupTarget = kind.substring(7);
    var translatedTarget = t('relation.kind.' + lookupTarget) || lookupTarget;
    var translatedLookup = t('relation.kind.lookup') || 'Lookup';
    return translatedLookup + ':' + translatedTarget;
  }
  if (kind.indexOf('derived:') === 0) {
    var derivedTarget = kind.substring(8);
    var translatedDerivedTarget = t('relation.kind.' + derivedTarget) || derivedTarget;
    var translatedDerived = t('relation.kind.derived') || 'Derived';
    return translatedDerived + ':' + translatedDerivedTarget;
  }
  return t('relation.kind.' + baseKind) || kind;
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
 * Looks up a human-readable color name from a hex value using the NAMED_COLORS_RELATION.
 * Performs case-insensitive hex comparison and resolves i18n color names.
 * @param {string} hex - Hex color string (e.g., '#FF0000')
 * @returns {string|null} Localized color name or null if not found
 */
function getNamedColorName(hex) {
  if (!hex) return null;
  const h = hex.toUpperCase();
  const colNames = Object.keys(NAMED_COLORS_RELATION.columns);
  const hexIdx = colNames.indexOf('hex');
  const nameIdx = colNames.indexOf('name');
  for (let i = 0; i < NAMED_COLORS_RELATION.items.length; i++) {
    if (NAMED_COLORS_RELATION.items[i][hexIdx].toUpperCase() === h) {
      const nameVal = NAMED_COLORS_RELATION.items[i][nameIdx];
      if (nameVal && typeof nameVal === 'object') {
        const lang = window.currentLang || 'pt';
        return nameVal[lang] || nameVal.en || nameVal.pt || null;
      }
      return String(nameVal || '');
    }
  }
  return null;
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
function applyGroupBy(st = state) {
  if (getGroupByColumns(st).length === 0) {
    setGroupedData(st, null);
    return;
  }
  
  const groups = new Map();
  
  getFilteredIndices(st).forEach(idx => {
    const row = st.relation.items[idx];
    const key = getGroupByColumns(st).map(colIdx => JSON.stringify(row[colIdx])).join('|');
    
    if (!groups.has(key)) {
      groups.set(key, {
        keyValues: getGroupByColumns(st).map(colIdx => row[colIdx]),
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

/**
 * Formats a cell value for table display based on its column type.
 * Handles 30+ types including boolean, number, relation, textarea, select, color, url, email,
 * gps, html, guid, ulid, credit_card, bank_account, isbn, regex, fid, code, qr_code, etc.
 * Returns HTML string with appropriate formatting and icons. Recursively handles multi-value types.
 * @param {*} value - The cell value
 * @param {string} type - Column type identifier
 * @param {string} colName - Column name for options lookup
 * @param {object|null} st - Relation state (null disables attribute lookup)
 * @returns {string} HTML string for cell display
 * @issue Uses global `state` instead of `st` param for select/radio option lookup (line 921)
 */
function formatCellValue(value, type, colName, st) {
  if (value === null || value === undefined) return '';
  
  const colIdx = st ? st.columnNames.indexOf(colName) : -1;
  const att = colIdx >= 0 ? getAtt(st, colIdx) : null;
  if (isMultiBehavior(type, att)) {
    const baseType = getMultiBaseType(type);
    const arr = Array.isArray(value) ? value : [value];
    if (arr.length === 0) return '';
    return arr.map(v => formatCellValue(v, baseType, colName, null)).join('<br>');
  }
  
  if (type === 'relation') {
    if (st) {
      const colIdx = st.columnNames.indexOf(colName);
      const att = colIdx >= 0 && st.columnAtts ? st.columnAtts[colIdx] : null;
      if (isAssociationAtt(att)) {
        const items = value?.items || [];
        if (items.length === 0) return '<span class="assoc-cell-empty">—</span>';
        const cfg = getAssociationConfig(att);
        const labels = items.map(row => {
          const entity = row[1] || '';
          const fk = row[2] || '';
          return resolveAssociationFkLabel(entity, fk, cfg);
        });
        const tooltip = labels.join(', ');
        const display = labels.length === 1 ? labels[0] : labels.join(' · ');
        return `<span class="assoc-cell-summary" title="${escapeHtml(tooltip)}">${escapeHtml(display)}</span>`;
      }
    }
    const count = value?.items?.length || 0;
    return `<span class="relation-cell-icon" title="${count} rows">📋 ${count}</span>`;
  }
  if (type === 'boolean') {
    // Checkboxes are handled separately in renderTable to allow interaction
    if (value === true) return '<span class="bool-display bool-display-true">✓</span>';
    if (value === false) return '<span class="bool-display bool-display-false">✗</span>';
    return '<span class="bool-display bool-display-null">—</span>';
  }
  if (type === 'number') {
    const att = colIdx >= 0 ? getAtt(st, colIdx) : null;
    const cfg = getNumberConfig(att);
    if (value && typeof value === 'object' && 'input' in value) {
      const display = value.input || formatNumberValue(value, cfg);
      return '<span class="number-cell-display">' + escapeHtml(display) + '</span>';
    }
    if (typeof value === 'number' || typeof value === 'string') {
      const numObj = parseNumberInput(value, cfg);
      const display = numObj.input || formatNumberValue(numObj, cfg);
      return '<span class="number-cell-display">' + escapeHtml(display) + '</span>';
    }
    return '';
  }
  if (type === 'textarea') {
    return `<span class="multiline-preview">${String(value).substring(0, 50)}${value.length > 50 ? '...' : ''}</span>`;
  }
  if (type === 'select' || type === 'radio') {
    const colOptions = getColumnOptions(state, colName);
    if (colOptions && colOptions[value] !== undefined) {
      return `<span class="${type === 'radio' ? 'radio-display' : 'select-display'}">${colOptions[value]}</span>`;
    }
    return `<span class="select-display-key">${value}</span>`;
  }
  if (type === 'password') {
    return '<span class="password-cell-mask">••••••••</span>';
  }
  if (type === 'color') {
    const colorName = getNamedColorName(String(value));
    const colorTip = colorName ? escapeHtml(colorName + ' (' + String(value) + ')') : escapeHtml(String(value));
    return '<span class="color-cell-swatch" style="background:' + escapeHtml(String(value)) + '" title="' + colorTip + '"></span>' + escapeHtml(String(value));
  }
  if (type === 'file') {
    const count = value?.items?.length || 0;
    return '<span class="relation-cell-icon" title="' + count + ' files">📎 ' + count + '</span>';
  }
  if (type === 'i18n' && value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '';
    return entries.map(([k, v]) => '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(String(v))).join('<br>');
  }
  if (type === 'object' && value && typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '';
    return entries.map(([k, v]) => {
      const display = Array.isArray(v) ? '[' + v.join(', ') + ']' : (typeof v === 'object' && v !== null ? '{...}' : String(v));
      return '<b>' + escapeHtml(k) + '</b>: ' + escapeHtml(display);
    }).join('<br>');
  }
  if (type === 'bundle') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return '<span class="assoc-cell-empty">—</span>';
    const entries = Object.entries(value);
    if (entries.length === 0) return '<span class="assoc-cell-empty">—</span>';
    const parts = entries.map(([k, v]) => {
      const display = (v !== null && typeof v === 'object') ? '{…}' : String(v);
      return escapeHtml(k) + ': ' + escapeHtml(display);
    });
    return '<span class="bundle-cell-summary" title="' + escapeHtml(parts.join(', ')) + '">' + parts.join(' · ') + '</span>';
  }
  if (type === 'url' && value) {
    return '<a href="' + escapeHtml(String(value)) + '" target="_blank" rel="noopener" title="' + escapeHtml(String(value)) + '">' + escapeHtml(String(value).substring(0, 40)) + (String(value).length > 40 ? '...' : '') + '</a>';
  }
  if (type === 'email' && value) {
    return '<a href="mailto:' + escapeHtml(String(value)) + '">' + escapeHtml(String(value)) + '</a>';
  }
  if (type === 'gps' && value) {
    const coords = String(value);
    return '<span class="gps-card-icon" data-coords="' + escapeHtml(coords) + '" title="' + escapeHtml(coords) + '">📍 ' + escapeHtml(coords.substring(0, 25)) + '</span>';
  }
  if (type === 'html' && value) {
    const stripped = String(value).replace(/<[^>]*>/g, '');
    const preview = stripped.substring(0, 50) + (stripped.length > 50 ? '...' : '');
    return '<span class="html-card-icon" data-html="' + escapeAttr(String(value)) + '" title="' + escapeHtml(preview) + '">📄 ' + escapeHtml(preview) + '</span>';
  }
  if (type === 'guid') {
    return value ? '<span class="guid-cell-display" title="' + escapeHtml(String(value)) + '">' + escapeHtml(String(value)) + '</span>' : '';
  }
  if (type === 'ulid') {
    const ts = value ? ulidTimestamp(String(value)) : null;
    const tip = ts ? escapeHtml(String(value) + ' (' + ts.toISOString() + ')') : escapeHtml(String(value || ''));
    return value ? '<span class="ulid-cell-display" title="' + tip + '">' + escapeHtml(String(value)) + '</span>' : '';
  }
  if (type === 'credit_card') {
    if (!value || typeof value !== 'object') return '';
    const cc = parseCreditCardValue(value);
    const networkSym = CARD_NETWORK_SYMBOLS[cc.card_network] || '💳';
    const display = cc.masked_number || ('**** ' + (cc.last4 || ''));
    const expiry = cc.expiry_month && cc.expiry_year ? String(cc.expiry_month).padStart(2, '0') + '/' + String(cc.expiry_year).slice(-2) : '';
    return '<span class="credit-card-cell-display" title="' + escapeHtml(cc.cardholder_name + (expiry ? ' ' + expiry : '')) + '">' + networkSym + ' ' + escapeHtml(display) + (cc.cardholder_name ? ' <small>' + escapeHtml(cc.cardholder_name) + '</small>' : '') + '</span>';
  }
  if (type === 'bank_account') {
    if (!value || typeof value !== 'object') return '';
    const ba = parseBankAccountValue(value);
    const cc = getIBANCountry(ba.iban);
    const flag = COUNTRY_FLAGS[cc] || '';
    const formatted = formatIBAN(ba.iban);
    return '<span class="bank-account-cell-display" title="' + escapeHtml((ba.bank_name || '') + ' ' + (ba.account_holder || '')) + '">' + flag + ' ' + escapeHtml(formatted) + (ba.bank_name ? ' <small>' + escapeHtml(ba.bank_name) + '</small>' : '') + '</span>';
  }
  if (type === 'isbn') {
    if (!value) return '';
    const formatted = formatISBN(String(value));
    const valid = validateISBN(String(value));
    return '<span class="isbn-cell-display' + (valid ? '' : ' isbn-invalid') + '" title="' + escapeHtml(formatted) + '">' + escapeHtml(formatted) + '</span>';
  }
  if (type === 'regular_expression') {
    if (!value) return '';
    const pattern = typeof value === 'object' ? (value.pattern || '') : String(value);
    const flags = typeof value === 'object' ? (value.flags || '') : '';
    return '<span class="regex-cell-display" title="' + escapeHtml('/' + pattern + '/' + flags) + '">/' + escapeHtml(pattern) + '/' + escapeHtml(flags) + '</span>';
  }
  if (type === 'fid') {
    if (!value) return '';
    const nato = fidToNatoPhonetic(String(value));
    return '<span class="fid-cell-display" title="' + escapeHtml(nato) + '">' + escapeHtml(String(value)) + '</span>';
  }
  if (type === 'code') {
    if (!value) return '';
    const codeVal = (value && typeof value === 'object') ? value : { code: String(value || ''), language: 'javascript' };
    const codeStr = codeVal.code || '';
    const lang = codeVal.language || 'javascript';
    const firstLine = codeStr.split('\n')[0] || '';
    const preview = firstLine.substring(0, 50) + (firstLine.length > 50 ? '...' : '');
    const badge = '<span class="code-lang-badge">' + escapeHtml(lang) + '</span>';
    return '<span class="code-cell-display" title="' + escapeHtml(codeStr.substring(0, 200)) + '">' + badge + ' <code>' + escapeHtml(preview) + '</code></span>';
  }
  if (type === 'button' && value) {
    return '<span class="button-card-icon" title="' + t('relation.cards.actions') + '">🔘</span>';
  }
  if (type === 'qr_code' && value) {
    return '<span class="qr-card-icon" data-qr="' + escapeHtml(String(value)) + '" title="' + escapeHtml(String(value)) + '"><canvas class="qr-card-canvas" width="64" height="64"></canvas><span class="qr-card-text">' + escapeHtml(String(value).substring(0, 20)) + (String(value).length > 20 ? '...' : '') + '</span></span>';
  }
  
  if (Array.isArray(value)) {
    return value.map(v => {
      if (v === null || v === undefined) return '';
      if (typeof v === 'object') { try { return escapeHtml(JSON.stringify(v)); } catch(e) { return escapeHtml(String(v)); } }
      return escapeHtml(String(v));
    }).join('<br>');
  }

  if (value && typeof value === 'object') {
    try { return escapeHtml(JSON.stringify(value)); } catch(e) { return escapeHtml(String(value)); }
  }

  return escapeHtml(String(value));
}

import { KNOWN_COLUMN_KINDS, KNOWN_ATTRIBUTE_KINDS_LOOK_AND_BEHAVE, KNOWN_ATT_KEYS, getKnownRelOptionsKeys, KNOWN_RELATION_KEYS, checkRelationIntegrity, performIntegrityCheck } from './data/integrity.js';
import { getExportItems, exportToCSV, exportToExcelXML, exportToXML, escapeXML, exportToHTML, exportToTSV, exportToSQL, exportToCassandraCQL, exportToFirebaseJSON, exportToInfluxDBLineProtocol, exportToDBUnitXML, downloadFile, openInNewTab, showExportDialog, getMimeType, interpolateTemplate } from './data/export.js';
import { showImportDialog } from './data/import.js';
import { KIND_REGISTRY, registerKind, getKind, getKindMethod } from './core/kind-registry.js';
import { LOG_LEVELS, rbLog, rbLogAction, rbLogWithContext, clearLog, getLogEntries, getLogRelation } from './core/logger.js';
import { isI18nObject, escapeHtml, escapeAttr, getRelativeLuminance, getWcagContrastRatio, getContrastTextColor, computeQuartile, generateUID, resolveSingleItemMode, logOperation, buildRowRecord, getRowId, getRowIdByIdx, resolveGroupDynamicItems } from './core/utils.js';
import { relationsRegistry, state, relationInstances, initializeUiState, serializeFilters, deserializeFilters, serializeUiState, deserializeUiState, registerRelation, unregisterRelation, findRelation, createRelationState, getUiState, getSelectedRows, setSelectedRows, getSortCriteria, setSortCriteria, getFilters, setFilters, getFormatting, setFormatting, getGroupByColumns, setGroupByColumns, getGroupedData, setGroupedData, getExpandedGroups, setExpandedGroups, getGroupBySelectedValues, setGroupBySelectedValues, getSelectedColumns, setSelectedColumns, getPivotConfig, setPivotConfig, getDiagramNodes, setDiagramNodes, getFilteredIndices, setFilteredIndices, getSortedIndices, setSortedIndices, getQuickSearchText, setQuickSearchText, getColumnsVisible, setColumnsVisible, getBinning, setBinning, getBinningConfig, setBinningConfig, getCurrentView, setCurrentView, getPageSize, setPageSize, getCurrentPage, setCurrentPage, getManualResizeHeight, setManualResizeHeight, getCardsPageSize, setCardsPageSize, getCardsCurrentPage, setCardsCurrentPage, getHighlightedRow, setHighlightedRow, getCurrentHierarchyValue, setCurrentHierarchyValue, getShowAllDescendants, setShowAllDescendants } from './core/state.js';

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
  getColumnOptions: getColumnOptions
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
  numericToGregorianDisplay: numericToGregorianDisplay
});

setFilteringDeps({
  state: state,
  t: function(k) { return (window.t || function(x) { return x; })(k); },
  shouldShowHierarchy: shouldShowHierarchy,
  getVisibleColumnIndices: getVisibleColumnIndices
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
  showToast: showToast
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
  buildObjectEditor: buildObjectEditor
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
  syncAssociationDisplay: syncAssociationDisplay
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


/**
 * Displays a modal confirmation dialog with Confirm/Cancel buttons.
 * Creates an overlay with programmatic DOM construction. Auto-focuses the confirm button.
 * @param {string} message - The confirmation message text
 * @param {Function} onConfirm - Callback invoked when user clicks confirm
 * @param {object} [options] - Dialog options
 * @param {string} [options.confirmText='Confirmar'] - Confirm button label
 * @param {string} [options.cancelText='Cancelar'] - Cancel button label
 * @param {string} [options.type='danger'] - Button style type (maps to btn-{type} CSS class)
 */
function showConfirmDialog(message, onConfirm, options = {}) {
  const { confirmText = 'Confirmar', cancelText = 'Cancelar', type = 'danger' } = options;
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  const msg = document.createElement('p');
  msg.className = 'confirm-dialog-message';
  msg.textContent = message;
  dialog.appendChild(msg);
  const btnRow = document.createElement('div');
  btnRow.className = 'confirm-dialog-buttons';
  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'btn btn-outline';
  cancelBtn.textContent = cancelText;
  cancelBtn.addEventListener('click', () => overlay.remove());
  const confirmBtn = document.createElement('button');
  confirmBtn.className = `btn btn-${type}`;
  confirmBtn.textContent = confirmText;
  confirmBtn.addEventListener('click', () => { overlay.remove(); onConfirm(); });
  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(confirmBtn);
  dialog.appendChild(btnRow);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  confirmBtn.focus();
}

/**
 * Shows a temporary toast notification message. Creates a toast container if needed.
 * Toasts auto-dismiss after duration and can be manually closed via the ✕ button.
 * @param {string} message - Toast message text
 * @param {string} [type='info'] - Toast type ('info', 'success', 'error', 'warning')
 * @param {number} [duration=3000] - Auto-dismiss duration in milliseconds
 */
function showToast(message, type = 'info', duration = 3000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  toast.appendChild(msgSpan);

  const closeBtn = document.createElement('button');
  closeBtn.className = 'toast-close';
  closeBtn.textContent = '\u2715';
  closeBtn.addEventListener('click', () => removeToast(toast));
  toast.appendChild(closeBtn);

  container.appendChild(toast);

  const timer = setTimeout(() => removeToast(toast), duration);

  function removeToast(el) {
    clearTimeout(timer);
    el.classList.add('toast-fade-out');
    el.addEventListener('animationend', () => el.remove());
  }
}

/**
 * Shows a generic modal dialog with a title and HTML content.
 * Supports close via button click or clicking outside the dialog.
 * @param {string} title - Dialog title (rendered as HTML inside an h3)
 * @param {string} contentHtml - HTML content for the dialog body
 */
function showGenericDialog(title, contentHtml) {
  const overlay = document.createElement('div');
  overlay.className = 'generic-dialog-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';
  const dialog = document.createElement('div');
  dialog.style.cssText = 'background:var(--card-bg,#fff);border-radius:8px;padding:20px;max-width:500px;width:90%;max-height:80vh;overflow:auto;box-shadow:0 4px 20px rgba(0,0,0,0.3);';
  dialog.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><h3 style="margin:0;">' + title + '</h3><button style="background:none;border:none;font-size:20px;cursor:pointer;color:var(--text);">✕</button></div><div>' + contentHtml + '</div>';
  dialog.querySelector('button').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
}

/**
 * Renders a QR code matrix onto an HTML canvas element.
 * Uses generateQrMatrix for matrix generation, then draws filled rectangles for dark modules.
 * @param {HTMLCanvasElement} canvas - Target canvas element
 * @param {string} data - Data to encode in the QR code
 * @param {number} size - Canvas size in pixels (square)
 */
function renderQrToCanvas(canvas, data, size) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const modules = generateQrMatrix(data);
  const cellSize = size / modules.length;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#000000';
  for (let r = 0; r < modules.length; r++) {
    for (let c = 0; c < modules[r].length; c++) {
      if (modules[r][c]) {
        ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize);
      }
    }
  }
}

/**
 * Generates a simplified QR-like matrix from input data.
 * Places finder patterns at corners and fills data bits in a zigzag pattern.
 * Matrix size scales from 21 to 41 based on data length.
 * @param {*} data - Data to encode (converted to string)
 * @returns {boolean[][]} 2D boolean matrix where true = dark module
 * @note This is a simplified QR implementation — not standards-compliant
 */
function generateQrMatrix(data) {
  const str = String(data);
  const size = Math.max(21, Math.min(21 + Math.ceil(str.length / 10) * 4, 41));
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));
  function setFinderPattern(row, col) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (row + r < size && col + c < size) {
          matrix[row + r][col + c] = isEdge || isInner;
        }
      }
    }
  }
  setFinderPattern(0, 0);
  setFinderPattern(0, size - 7);
  setFinderPattern(size - 7, 0);
  let bitIdx = 0;
  const bits = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    for (let b = 7; b >= 0; b--) bits.push((code >> b) & 1);
  }
  for (let c = size - 1; c >= 1; c -= 2) {
    if (c === 6) c = 5;
    for (let r = 0; r < size; r++) {
      for (let dc = 0; dc < 2; dc++) {
        const col = c - dc;
        if (col < 0 || col >= size) continue;
        if (matrix[r][col]) continue;
        if (r < 9 && col < 9) continue;
        if (r < 9 && col >= size - 8) continue;
        if (r >= size - 8 && col < 9) continue;
        if (bitIdx < bits.length) {
          matrix[r][col] = bits[bitIdx] === 1;
          bitIdx++;
        } else {
          matrix[r][col] = (r + col) % 2 === 0;
        }
      }
    }
  }
  return matrix;
}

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
  indicesToRemove.forEach(idx => {
    st.relation.items.splice(idx, 1);
  });
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_selected', count: removedCount, ids: removedIds, records: removedRecords });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: removedCount}), 'success');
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
  st.relation.items = selectedIndices.map(idx => st.relation.items[idx]);
  
  getSelectedRows(st).clear();
  logOperation(st, { op: 'remove_unselected', removed: unselectedCount, removed_ids: removedIds });
  setCurrentPage(st, 1);
  renderTable(st);
  updateJsonOutput(st);
  showToast(tf('relation.toast.records_deleted', {count: unselectedCount}), 'success');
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
  const type = st.columnTypes[colIdx];
  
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

/**
 * Main table rendering function — the core of the relation display.
 * Rebuilds the entire table DOM including: template mode banner, hierarchy breadcrumbs,
 * column headers with sort indicators, data rows with cell formatting, group-by sections,
 * footer statistics, pagination, and event listener attachment.
 * Handles: filtering, sorting, RBAC enforcement, conditional formatting, drag-drop reorder,
 * editable/readonly modes, multi-select checkboxes, and audit column collapsing.
 * @param {object} [st=state] - Relation state
 * @note This is the most called function — triggers a full DOM rebuild on every data change
 */
function renderTable(st = state) {
  try {
  syncItemsForMode(st);
  
  // Update group-by panel
  renderGroupByPanel(st);
  
  // Get container - from instance container or global DOM
  const container = st.container 
    ? st.container.querySelector('.relation-table-container')
    : el('.relation-table-container');
  
  if (!container) return;
  container.innerHTML = '';

  if (isTemplateMode()) {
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
  const pageIndices = getCurrentPageIndices(st);
  
  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'relation-table-wrapper';
  
  const table = document.createElement('table');
  table.className = 'relation-table';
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
      const activeKind = colAtt._active_kind || colAtt.attribute_kind[0];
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
    const filterIcon = getFilters(st)[idx] ? `<span class="filter-icon" data-col="${idx}" title="${t('relation.filter.active')}">⧩</span>` : '';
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
    const binInfoBadge = binConfig ? `<span class="bin-info-badge" data-col="${idx}" title="${t('relation.hierarchy.bin_intervals')}">ⓘ</span>` : '';

    // Schema validation badge: surface init-time configuration errors on the column header
    const colSchemaErrors = (st.schemaErrorsByColumn && st.schemaErrorsByColumn[st.columnNames[idx]]) || [];
    let schemaErrorBadge = '';
    if (colSchemaErrors.length > 0) {
      const msgs = colSchemaErrors.map(e => (e.messageKey ? tf(e.messageKey, e.params) : e.message) || e.message).join('\n');
      schemaErrorBadge = `<span class="schema-error-badge" data-col="${idx}" title="${msgs.replace(/"/g, '&quot;')}">⚠</span>`;
    }
    
    let displayType = att ? (att._active_kind || att.attribute_kind[0]) : type;
    if (type === 'lookup' && isLookupAtt(att)) {
      const lookupCfg = getLookupConfig(att);
      const resolvedCol = resolveLookupColumnDef(st, lookupCfg.path);
      if (resolvedCol.targetType) {
        displayType = 'lookup:' + resolvedCol.targetType;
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
        <span class="relation-col-name"${colNameTitleAttr}>${headerName}${binInfoBadge}${schemaErrorBadge}${sortIndicator}${filterIcon}</span>
        ${showColumnKind ? `<span class="relation-col-type">${translateKind(displayType).toUpperCase()}</span>` : ''}
        ${colorScaleLegend}
      </div>
    `;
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
  hierIndicator.textContent = '🌳 ' + t('relation.hierarchy.indicator_label');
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
  infoBadge.dataset.testid = 'hierarchy-info-badge';
  infoBadge.addEventListener('click', (e) => {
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
  });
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

  pageIndices.forEach((rowIdx) => {
    const row = st.relation.items[rowIdx];
    const tr = document.createElement('tr');
    tr.dataset.rowIdx = rowIdx;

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
    selectTd.appendChild(selectCheckbox);
    tr.appendChild(selectTd);
    
    // Drag handle for DragDrop_Order
    const orderCfg = st.rel_options.order || {};
    const dragDropEnabled = orderCfg.DragDrop_Order !== false;
    const orderColName = orderCfg.Coluna_Order || 'order';
    const orderColIdx = st.columnNames.indexOf(orderColName);
    const hasSortOrFilter = getSortCriteria(st).length > 0 || Object.keys(getFilters(st)).length > 0;
    const canDragDrop = dragDropEnabled && orderColIdx >= 0 && !hasSortOrFilter;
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
    if (lineOpts.length > 0) {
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
      opsBtn.textContent = '⋮';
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

      if (appendDerivedCellInput(td, st, rowIdx, colIdx, true)) {
        // unified derived cell (lookup or generic derived): read-only, errors shown inline
      } else {
        const value = row[colIdx];
        let cellEditable = colAtt && colAtt.readonly ? false : st.rel_options.editable;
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
  });
  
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
  const alwaysVisibleOptions = state.rel_options.general_always_visible_options || DEFAULT_REL_OPTIONS.general_always_visible_options;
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
      return st.relation.items.filter(item => {
        const itemValue = item[colIdx];
        if (value === null) return itemValue === null || itemValue === undefined;
        return String(itemValue) === String(value);
      }).length;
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

/**
 * Renders the agenda/calendar view by extracting date columns and delegating to
 * window.createAgendaView. Creates a calendar, legend, and drill-down area for day clicks.
 * Falls back to a "not loaded" message if the agenda module isn't available.
 * @param {object} st - Relation state (defaults to global state if null)
 */
function renderAgendaView(st) {
  if (!st) st = state;
  const container = st.container ? st.container.querySelector('.view-agenda') : elMain('.view-agenda');
  if (!container) return;
  container.innerHTML = '';
  const dateSets = extractAgendaDates(st);
  if (typeof window.createAgendaView === 'function') {
    const calendarContainer = document.createElement('div');
    calendarContainer.className = 'rel-agenda-calendar-wrap';
    container.appendChild(calendarContainer);
    const legendContainer = document.createElement('div');
    legendContainer.className = 'rel-agenda-legend-wrap';
    container.appendChild(legendContainer);
    const drillArea = document.createElement('div');
    drillArea.className = 'rel-agenda-drill-area';
    container.appendChild(drillArea);
    const agendaConfig = (st.rel_options && st.rel_options.agenda_config) || {};
    const view = window.createAgendaView(calendarContainer, {
      viewMode: agendaConfig.viewMode || 'month',
      year: new Date().getFullYear(),
      month: new Date().getMonth(),
      day: new Date().getDate(),
      dateSets: dateSets,
      locale: window.currentLang || 'en',
      t: window.t || function(k) { return k; },
      onDayClick: function(key, entries) {
        drillArea.innerHTML = '';
        if (!entries || !entries.length) return;
        let tableHtml = '<h4>' + escapeHtml(key) + '</h4><table class="rel-agenda-drill-table"><thead><tr>';
        const visibleCols = st.columnNames.slice(0, Math.min(st.columnNames.length, 6));
        visibleCols.forEach(c => { tableHtml += '<th>' + escapeHtml(c) + '</th>'; });
        tableHtml += '</tr></thead><tbody>';
        const matchingRows = new Set();
        entries.forEach(e => { if (e.rowId !== undefined) matchingRows.add(e.rowId); });
        const items = st.relation?.items || [];
        matchingRows.forEach(rowIdx => {
          const row = items[rowIdx];
          if (!row) return;
          tableHtml += '<tr>';
          visibleCols.forEach((_, ci) => {
            let cellVal = row[ci];
            if (cellVal && typeof cellVal === 'object' && cellVal.numeric !== undefined) {
              cellVal = numericToGregorianDisplay(cellVal.numeric);
            }
            tableHtml += '<td>' + escapeHtml(cellVal != null ? String(cellVal) : '') + '</td>';
          });
          tableHtml += '</tr>';
        });
        tableHtml += '</tbody></table>';
        drillArea.innerHTML = tableHtml;
      }
    });
    if (typeof window.renderAgendaLegend === 'function') {
      window.renderAgendaLegend(legendContainer, dateSets, function(idx, visible) {
        dateSets[idx].visible = visible;
        if (view && view.setDateSets) view.setDateSets(dateSets);
      });
    }
  } else {
    container.innerHTML = '<p style="padding:16px;">Agenda module not loaded.</p>';
  }
}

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
function initRelationInstance(container, relationData, options = {}) {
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
  instanceState.rel_options = {
    editable: parsedRelOptions.editable ?? DEFAULT_REL_OPTIONS.editable,
    show_multicheck: parsedRelOptions.show_multicheck ?? DEFAULT_REL_OPTIONS.show_multicheck,
    show_natural_order: parsedRelOptions.show_natural_order ?? DEFAULT_REL_OPTIONS.show_natural_order,
    show_id: parsedRelOptions.show_id ?? DEFAULT_REL_OPTIONS.show_id,
    show_column_kind: parsedRelOptions.show_column_kind ?? DEFAULT_REL_OPTIONS.show_column_kind,
    show_stats: parsedRelOptions.show_stats ?? DEFAULT_REL_OPTIONS.show_stats,
    show_hierarchy: parsedRelOptions.show_hierarchy ?? DEFAULT_REL_OPTIONS.show_hierarchy,
    hierarchy_column: parsedRelOptions.hierarchy_column ?? DEFAULT_REL_OPTIONS.hierarchy_column,
    hierarchy_childs_column: parsedRelOptions.hierarchy_childs_column ?? DEFAULT_REL_OPTIONS.hierarchy_childs_column,
    hierarchy_show_column: parsedRelOptions.hierarchy_show_column ?? DEFAULT_REL_OPTIONS.hierarchy_show_column,
    hierarchy_root_value: parsedRelOptions.hierarchy_root_value ?? DEFAULT_REL_OPTIONS.hierarchy_root_value,
    hierarchy_initial_value: parsedRelOptions.hierarchy_initial_value ?? DEFAULT_REL_OPTIONS.hierarchy_initial_value,
    show_is_a: parsedRelOptions.show_is_a ?? DEFAULT_REL_OPTIONS.show_is_a,
    is_a_column: parsedRelOptions.is_a_column ?? DEFAULT_REL_OPTIONS.is_a_column,
    can_be_column: parsedRelOptions.can_be_column ?? DEFAULT_REL_OPTIONS.can_be_column,
    show_templates: parsedRelOptions.show_templates ?? DEFAULT_REL_OPTIONS.show_templates,
    single_item_mode: parsedRelOptions.single_item_mode ?? DEFAULT_REL_OPTIONS.single_item_mode,
    label_field_top_down: parsedRelOptions.label_field_top_down ?? DEFAULT_REL_OPTIONS.label_field_top_down,
    OnDoubleClickAction: parsedRelOptions.OnDoubleClickAction ?? DEFAULT_REL_OPTIONS.OnDoubleClickAction,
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
    unique_candidate_keys: parsedRelOptions.unique_candidate_keys ?? DEFAULT_REL_OPTIONS.unique_candidate_keys,
    columns_visible: parsedRelOptions.columns_visible ?? null,
    sortCriteria: parsedRelOptions.sortCriteria ?? [],
    filters: parsedRelOptions.filters ?? {},
    formatting: parsedRelOptions.formatting ?? {},
    groupByColumns: parsedRelOptions.groupByColumns ?? [],
    drill_down_rel_options: parsedRelOptions.drill_down_rel_options ?? DEFAULT_REL_OPTIONS.drill_down_rel_options,
    uiState: deserializeUiState(parsedRelOptions.uiState || { ...DEFAULT_UI_STATE })
  };

  if (instanceState._parentAssociation && instanceState.rel_options.drill_down_rel_options) {
    const ddOpts = instanceState.rel_options.drill_down_rel_options;
    for (const key of Object.keys(ddOpts)) {
      if (key !== 'uiState') {
        instanceState.rel_options[key] = ddOpts[key];
      }
    }
  }

  if (!relationData.template_items) relationData.template_items = {};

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
  const alwaysVisibleOptions = instanceState.rel_options.general_always_visible_options || DEFAULT_REL_OPTIONS.general_always_visible_options;
  const hasCardsView = viewOptions.some(v => v.toLowerCase() === 'cards');
  const showSearchAndActions = hasTableView || hasCardsView;
  const searchActionsDisplay = (initialView === 'table' || initialView === 'cards') ? '' : 'display: none;';
  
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
  const hasNewOption = alwaysVisibleOptions.includes('New') || alwaysVisibleOptions.includes('New Fast');
  const newButtonHtml = (showSearchAndActions && hasNewOption)
    ? `<button class="btn btn-primary btn-sm btn-new-quick" title="${t('relation.rowops.new')}" data-testid="button-new-quick" style="${searchActionsDisplay}">+</button>`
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
  const lessonHintHtml = shouldShowLessonIcon() ? `<button class="lesson-hint-icon" data-testid="button-lesson-hint" title="${t('relation.lessons.lessons')}">🎓</button>` : '';
  const hasRightContent = lessonHintHtml || searchHtml || assocButtonsHtml || newButtonHtml || alwaysVisibleSelectHtml || superadminSelectHtml || badgeHtml;
  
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
      ${hasRightContent ? `<div class="view-tabs-right">${lessonHintHtml}${searchHtml}${assocButtonsHtml}${newButtonHtml}${alwaysVisibleSelectHtml}${superadminSelectHtml}${badgeHtml}</div>` : ''}
    </div>
    
    <div class="view-table view-content">
      <div class="relation-table-container resizable">
        <p class="text-muted-foreground text-center py-8">Loading...</p>
        <div class="resize-handle" data-testid="resize-handle"></div>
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
            <select class="ai-model-select" data-testid="select-ai-model" style="font-size:11px;padding:2px 6px;border-radius:4px;border:1px solid var(--border);background:transparent;color:var(--text-primary);">
              <option value="gpt-4.1-mini">GPT-4.1 Mini (OpenAI)</option>
            </select>
          </div>
          <div class="ai-input-row">
            <input type="text" class="ai-question ai-question-input" placeholder="${t('relation.ai.placeholder')}" data-i18n-placeholder="relation.ai.placeholder" data-testid="input-ai-question">
            <button class="btn-ai-ask btn btn-primary btn-sm" data-testid="button-ai-ask">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            </button>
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
          <div class="saved-form-row">
            <input type="text" class="saved-name-input saved-name-input-sm" placeholder="${t('relation.saved.name_placeholder')}" maxlength="80" />
            <label class="saved-checkbox-label"><input type="checkbox" class="saved-chk-records" checked /> ${t('relation.saved.type_records')}</label>
            <label class="saved-checkbox-label"><input type="checkbox" class="saved-chk-format" checked /> ${t('relation.saved.type_format')}</label>
            <label class="saved-checkbox-label"><input type="checkbox" class="saved-chk-log" checked /> ${t('relation.saved.type_log')}</label>
            <select class="saved-scope-select">
              <option value="you">${t('relation.saved.scope_you')}</option>
              <option value="everyone">${t('relation.saved.scope_everyone')}</option>
            </select>
            <button class="btn-save-view" title="${t('relation.saved.save_btn')}">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>
              ${t('relation.saved.save_btn')}
            </button>
          </div>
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
      container.querySelectorAll('.view-tab').forEach(t => t.classList.remove('active'));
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
    lessonHintBtn.addEventListener('click', () => showLessonPanel(st));
  }
  
  // Always-visible options menu event listener
  const avContainer = container.querySelector('.always-visible-actions');
  if (avContainer) {
    const avTrigger = avContainer.querySelector('.always-visible-trigger');
    const avMenu = avContainer.querySelector('.always-visible-menu');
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
  const searchInput = container.querySelector('.quick-search-input');
  const clearBtn = container.querySelector('.quick-search-clear');
  if (searchInput && clearBtn) {
    searchInput.addEventListener('input', (e) => {
      applyQuickSearch(st, e.target.value);
      const currentView = getCurrentView(st);
      if (currentView === 'table') {
        renderTable(st);
      } else if (currentView === 'cards') {
        renderCardsView(st);
      }
      clearBtn.style.display = e.target.value ? 'block' : 'none';
    });
    
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      applyQuickSearch(st, '');
      const currentView = getCurrentView(st);
      if (currentView === 'table') {
        renderTable(st);
      } else if (currentView === 'cards') {
        renderCardsView(st);
      }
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
function switchViewForInstance(st, view) {
  setCurrentView(st, view);
  const container = st.container;
  const mainPanel = container.querySelector(':scope > .relation-flex-wrapper > .relation-main-panel');
  const scope = mainPanel || container;

  const tableWrapper = container.querySelector('.relation-table-wrapper');
  if (tableWrapper) tableWrapper.style.display = '';
  clearDetailPanel(st);
  
  // Hide all view wrappers belonging to THIS instance only (not nested relations)
  scope.querySelectorAll('.view-content').forEach(w => {
    if (!isInsideNestedRelation(w, scope)) w.style.display = 'none';
  });
  
  // Show the selected view (only the one belonging to THIS instance)
  let viewWrapper = null;
  scope.querySelectorAll(`.view-${view}`).forEach(w => {
    if (!viewWrapper && !isInsideNestedRelation(w, scope)) viewWrapper = w;
  });
  if (viewWrapper) {
    viewWrapper.style.display = 'block';
  }
  
  // Show/hide search and actions based on view (only visible for table/cards)
  const isTableOrCards = view === 'table' || view === 'cards';
  const searchWrapper = container.querySelector('.quick-search-wrapper');
  const actionsWrapper = container.querySelector('.always-visible-wrapper');
  const saWrapper = container.querySelector('.superadmin-options-wrapper');
  if (searchWrapper) searchWrapper.style.display = isTableOrCards ? '' : 'none';
  if (actionsWrapper) actionsWrapper.style.display = isTableOrCards ? '' : 'none';
  if (saWrapper) saWrapper.style.display = isTableOrCards ? '' : 'none';
  const newQuickBtn = container.querySelector(".btn-new-quick");
  if (newQuickBtn) newQuickBtn.style.display = isTableOrCards ? "" : "none";
  const assocBtns = container.querySelector(".assoc-toolbar-buttons");
  if (assocBtns) assocBtns.style.display = isTableOrCards ? "" : "none";
  
  recalcMostUsedForAllSelectColumns(st);

  // Render the view - use parametrized functions
  if (view === 'table') {
    renderTable(st);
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
    renderStructure(st);
  } else if (view === 'agenda') {
    renderAgendaView(st);
  } else {
    if (viewWrapper) {
      const inner = viewWrapper.querySelector('p');
      if (inner) inner.textContent = `Vista "${view}" - funcionalidade completa em desenvolvimento.`;
    }
  }
}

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
  getFilteredIndices,
  isVirtualRelation,
  createVirtualRecord,
  all_entities,
  CALENDAR_DEFINITIONS
};

/**
 * Main initialization function for the RelationBuilder application.
 * Sets up: language selector, theme manager, JSON editor toggle, entity load buttons,
 * entity selector dropdown, format detection (relation vs raw object), parse/generate
 * buttons, and creates the main relation instance. Also initializes the resize handle
 * and sets up the schema entity sidebar.
 * This function is called once on page load via `init()` at the bottom of the file.
 * @note Contains nested helper functions: loadRelationFromEntity, updateRelationTitleH2,
 *   createMainRelationInstance, createSecondRelationInstance, detectKind, objectToRelation,
 *   relationToObject
 */
function init() {
  try {
  const langSelector = document.getElementById('lang-selector');
  if (langSelector) {
    const saved = localStorage.getItem('relation_lang');
    if (saved && window.RELATION_TRANSLATIONS && window.RELATION_TRANSLATIONS['relation.common.close'] && window.RELATION_TRANSLATIONS['relation.common.close'][saved]) {
      window.currentLang = saved;
      langSelector.value = saved;
    }
    langSelector.addEventListener('change', (e) => {
      window.currentLang = e.target.value;
      localStorage.setItem('relation_lang', e.target.value);
      if (window.applyTranslations) window.applyTranslations();
      updateRelationTitleH2();
      if (state && state.relation) {
        renderViewTabs();
        renderPagination(state);
        renderTable(state);
      }
      window.dispatchEvent(new Event('languageChanged'));
      var schemaNavEl = document.querySelector('[data-testid="schema-nav-menu"]');
      if (schemaNavEl && schemaNavEl._lazyInitDone) {
        destroySchemaNav();
        renderSchemaNav(schemaNavEl, {
          loadRelation: loadRelationFromEntity,
          getLang: function() { return localStorage.getItem('relation_lang') || 'en'; }
        });
      }
    });
  }

  try { initSyncPanel(); } catch (e) { console.error('[sync-panel] init failed', e); }

  var prefsOverlay = document.getElementById('preferences-dialog-overlay');
  var prefsBtn = document.getElementById('preferences-btn');
  var prefsCloseBtn = document.getElementById('preferences-dialog-close');
  var prefsDialog = document.getElementById('preferences-dialog');

  function showPreferencesDialog() {
    if (prefsOverlay) {
      prefsOverlay.style.display = 'flex';
      if (window.applyTranslations) window.applyTranslations(prefsOverlay);
    }
  }

  function hidePreferencesDialog() {
    if (prefsOverlay) prefsOverlay.style.display = 'none';
  }

  if (prefsBtn) prefsBtn.addEventListener('click', showPreferencesDialog);
  if (prefsCloseBtn) prefsCloseBtn.addEventListener('click', hidePreferencesDialog);
  if (prefsOverlay) {
    prefsOverlay.addEventListener('click', function(e) {
      if (e.target === prefsOverlay) hidePreferencesDialog();
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && prefsOverlay.style.display !== 'none') hidePreferencesDialog();
    });
  }

  var userInput = document.getElementById('user-input');
  if (userInput) {
    userInput.value = window.currentUser || '';
    userInput.addEventListener('change', function() {
      window.currentUser = userInput.value;
      localStorage.setItem('relation_user', userInput.value);
    });
  }

  var decimalSepInput = document.getElementById('decimal-sep-input');
  if (decimalSepInput) {
    decimalSepInput.value = window.decimalSeparator || '.';
    decimalSepInput.addEventListener('change', function() {
      window.decimalSeparator = decimalSepInput.value || '.';
      localStorage.setItem('relation_decimal_sep', decimalSepInput.value || '.');
    });
  }

  var thousandsSepInput = document.getElementById('thousands-sep-input');
  if (thousandsSepInput) {
    thousandsSepInput.value = window.thousandsSeparator || ',';
    thousandsSepInput.addEventListener('change', function() {
      window.thousandsSeparator = thousandsSepInput.value || ',';
      localStorage.setItem('relation_thousands_sep', thousandsSepInput.value || ',');
    });
  }

  var utcSelector = document.getElementById('utc-selector');
  if (utcSelector) {
    UTC_OFFSETS.forEach(function(entry) {
      var opt = document.createElement('option');
      opt.value = entry.offset;
      opt.textContent = entry.label + (entry.name ? ' — ' + entry.name : '');
      if (parseFloat(entry.offset) === window.currentUserUTC) opt.selected = true;
      utcSelector.appendChild(opt);
    });
    utcSelector.addEventListener('change', function() {
      window.currentUserUTC = parseFloat(utcSelector.value);
      localStorage.setItem('relation_utc', utcSelector.value);
    });
  }

  initThemeManager();
  const relationContainer = document.querySelector('.relation');
  if (relationContainer) {
    relationContainer.classList.add('relation_' + state.uid);
  }
  
  const textarea = document.querySelector('.relation-json');
  const btnGenerate = document.querySelector('.btn-generate-demo');
  const btnParse = document.querySelector('.btn-parse-relation');
  const btnAiAsk = document.querySelector('.btn-ai-ask');
  const aiQuestion = document.querySelector('.ai-question');

  const jsonSection = document.querySelector('.relation-json-section');
  const jsonToggleHeader = document.querySelector('[data-testid="json-section-toggle"]');
  const jsonSectionBody = document.querySelector('.json-section-body');
  const jsonToggleArrow = document.querySelector('.json-toggle-arrow');
  if (jsonSectionBody) jsonSectionBody.style.display = 'none';
  if (jsonToggleArrow) jsonToggleArrow.innerHTML = '&#9654;';
  if (jsonToggleHeader) {
    jsonToggleHeader.addEventListener('click', () => {
      const isOpen = jsonSectionBody.style.display !== 'none';
      jsonSectionBody.style.display = isOpen ? 'none' : 'block';
      jsonToggleArrow.innerHTML = isOpen ? '&#9654;' : '&#9660;';
    });
  }
  
  function loadRelationFromEntity(jsonData) {
    const name = jsonData && jsonData.name;
    const hasLive = !!(name && all_entities[name]);
    const liveData = hasLive ? all_entities[name] : jsonData;
    if (liveData && typeof liveData === 'object') {
      if (!liveData.rel_options || typeof liveData.rel_options !== 'object') {
        liveData.rel_options = {};
      }
      liveData.rel_options.show_id = false;
      if (!hasLive && liveData.ai_history && Array.isArray(liveData.ai_history.items)) {
        liveData.ai_history.items = [];
      }
    }
    textarea.value = JSON.stringify(liveData, null, 2);
    if (liveData && liveData.pot === 'relation') {
      createMainRelationInstance(liveData);
      // createSecondRelationInstance(liveData);
    }
  }

  btnGenerate?.addEventListener('click', () => {
    const demo = generateDemoRelation();
    textarea.value = JSON.stringify(demo, null, 2);
  });
  
  const btnLoadProducts = document.querySelector('.btn-load-products');
  btnLoadProducts?.addEventListener('click', () => {
    loadRelationFromEntity(PRODUCTS_JSON);
  });
  
  const btnLoadCategories = document.querySelector('.btn-load-categories');
  btnLoadCategories?.addEventListener('click', () => {
    loadRelationFromEntity(CATEGORIES_JSON);
  });
  
  const btnLoadStocks = document.querySelector('.btn-load-stocks');
  btnLoadStocks?.addEventListener('click', () => {
    loadRelationFromEntity(STOCKS_JSON);
  });
  
  const btnLoadPriceLists = document.querySelector('.btn-load-pricelists');
  btnLoadPriceLists?.addEventListener('click', () => {
    loadRelationFromEntity(PRICELISTS_JSON);
  });

  const btnLoadUserPrefs = document.querySelector('.btn-load-user-preferences');
  if (btnLoadUserPrefs) btnLoadUserPrefs.addEventListener('click', () => { loadRelationFromEntity(USER_PREFERENCES_JSON); renderTable(state); });
  
  const btnSimpleObj = document.querySelector('.btn-simple-obj');
  btnSimpleObj?.addEventListener('click', () => {
    textarea.value = '{"a":"string","b":true,"c":"15","d":"15.5"}';
  });
  
  const btnArrayObj = document.querySelector('.btn-array-obj');
  btnArrayObj?.addEventListener('click', () => {
    textarea.value = '{"a":"string","b":true,"c":"15","d":"15.5","e":[11,12,11,13,14,15]}';
  });
  
  const btnObjectObj = document.querySelector('.btn-object-obj');
  btnObjectObj?.addEventListener('click', () => {
    textarea.value = '{"a":"string","b":true,"c":"15","d":"15.5","e":{"aa":"string","bb":true,"cc":"15","dd":"15.5"}}';
  });
  
  const btnI18n = document.querySelector('.btn-i18n');
  btnI18n?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "a": "campo a",
      "b": "campo b",
      "label": {
        "de": "xpto_de",
        "en": "xpto_en",
        "pt": "xpto_pt"
      }
    }, null, 2);
  });
  
  const btnAttributeObj = document.querySelector('.btn-attribute-obj');
  btnAttributeObj?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "attribute_kind": ["text"],
      "entity": "",
      "entity_as": "",
      "visible": true,
      "readonly": false,
      "autocomplete": false,
      "save_to_database": true,
      "display_orientation": "vertical",
      "label_field_orientation": "horizontal",
      "show_label": true,
      "name": "",
      "label_prefix": "",
      "label_suffix": "",
      "show_description": true,
      "description": "",
      "short_name": "",
      "interface_width": "long",
      "mandatory": false,
      "recomended": false,
      "prefix": "",
      "suffix": "",
      "class": [],
      "datapot_show_attribute_details": false,
      "datapot_temporal": false,
      "datapot_objective": false,
      "datapot_subjective": false,
      "datapot_subjective_fuzzy_belief": false,
      "datapot_subjective_justified": false,
      "datapot_subjective_justified_fuzzy_belief": false,
      "default_value": null,
      "length_max": null,
      "length_min": null,
      "demo_data_use_ai": true,
      "demo_data_relevant_attributes": [],
      "validations": [],
      "conditions": [],
      "visible_in_view": true,
      "visible_in_edit": true,
      "visible_in_new": true,
      "visible_in_advanced_search": true,
      "visible_in_delete": true,
      "visible_in_copy": true,
      "visible_in_multi_copy": true,
      "visible_in_multi_delete": true,
      "visible_in_multi_view": true,
      "visible_in_multi_edit": true,
      "visible_in_multi_merge": true,
      "visible_in_multi_group_edit": true,
      "visible_in_export_pdf": true,
      "visible_in_export_excel": true,
      "visible_in_export_csv": true
    }, null, 2);
  });
  
  const btnRelObj = document.querySelector('.btn-rel-obj');
  btnRelObj?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
  "pot": "relation",
  "guid": "",
  "name": "",
  "columns": { "a": "string", "b": "boolean", "c": "int", "d": "float" },
  "options": {
    "relation.single_item_mode": [ "dialog", "right", "bottom" ]
  },
  "rel_options": {
    "editable": false,
    "show_multicheck": true,
    "show_natural_order": true,
    "show_id": true,
    "show_column_kind": true,
    "show_stats": true,
    "show_hierarchy": true,
    "hierarchy_column": "parent",
    "hierarchy_root_value": "",
    "single_item_mode": "dialog",
    "label_field_top_down": true,
    "OnDoubleClickAction": "view",
    "general_view_options": ["Table", "Cards", "Pivot", "Analysis", "AI", "Saved", "Structure"],
    "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Paper Form","Select One","Select Many","Choose Many","Import from File","Export to file","Output State"],
    "general_line_options": ["View","Edit","Copy","New","New Fast","Delete","Paper Form"],
    "general_multi_options": ["Invert Page","Invert All","Remove Checked","Remove Unchecked","Multi View","Multi Edit","Multi Copy","Multi Delete","Group Edit","Merge"]
  },
  "items": []
}, null, 2);
  });
  
  const btnObjToRel = document.querySelector('.btn-obj-to-rel');
  btnObjToRel?.addEventListener('click', () => {
    const relTemplate = {
      "pot": "relation",
      "guid": "",
      "name": "",
      "columns": {},
      "options": {
        "relation.single_item_mode": [ "dialog", "right", "bottom" ]
      },
      "rel_options": {
        "editable": false,
        "show_multicheck": true,
        "show_natural_order": true,
        "show_id": true,
        "show_column_kind": true,
        "show_stats": true,
        "show_hierarchy": true,
        "hierarchy_column": "parent",
        "hierarchy_root_value": "",
        "single_item_mode": "dialog",
        "label_field_top_down": true,
        "OnDoubleClickAction": "view",
        "general_view_options": ["Table", "Cards", "Pivot", "Analysis", "AI", "Saved", "Structure"],
        "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Paper Form","Output State"],
        "general_line_options": ["View","Edit","Copy","New","New Fast","Delete","Paper Form"],
        "general_multi_options": ["Invert Page","Invert All","Remove Checked","Remove Unchecked","Multi View","Multi Edit","Multi Copy","Multi Delete","Group Edit","Merge"]
      },
      "items": []
    };

    let ta;
    try {
      ta = JSON.parse(textarea.value);
    } catch (e) {
      alert('Erro: O conteúdo da textarea não é JSON válido.\n' + e.message);
      return;
    }

    if (typeof ta !== 'object' || ta === null || Array.isArray(ta)) {
      alert('Erro: O conteúdo da textarea deve ser um Object (não array nem valor primitivo).');
      return;
    }

    function detectKind(value) {
      if (value === null || value === undefined) return 'text';
      if (typeof value === 'boolean') return 'boolean';
      if (typeof value === 'number') {
        return Number.isInteger(value) ? 'int' : 'float';
      }
      if (typeof value === 'string') {
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?/.test(value)) return 'datetime';
        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'date';
        if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) return 'time';
        if (value.length > 100) return 'textarea';
        const trimmed = value.trim();
        if (trimmed !== '' && !isNaN(trimmed) && isFinite(trimmed)) {
          return trimmed.includes('.') ? 'float' : 'int';
        }
        return 'string';
      }
      if (Array.isArray(value)) {
        if (value.length === 0) return 'multi_string';
        const elementKinds = value.map(v => detectKind(v));
        const uniqueKinds = [...new Set(elementKinds)];
        if (uniqueKinds.length === 1) return 'multi_' + uniqueKinds[0];
        return 'multi_string';
      }
      if (typeof value === 'object') {
        if (isI18nObject(value)) return 'i18n';
        return 'object';
      }
      return 'string';
    }

    function objectToRelation(obj) {
      const rel = JSON.parse(JSON.stringify(relTemplate));

      if (isI18nObject(obj)) {
        rel.columns['i18n'] = 'i18n';
        rel.items = [[obj]];
        return rel;
      }

      const keys = Object.keys(obj);
      const ta_kind = [];
      const rowValues = [];

      for (const key of keys) {
        const value = obj[key];
        const kind = detectKind(value);

        if (kind.startsWith('multi_') && Array.isArray(value)) {
          const baseKind = kind.replace('multi_', '');
          ta_kind.push(kind);
          const arr = value.map(v => {
            if (typeof v === 'string' && (baseKind === 'int' || baseKind === 'float')) {
              return baseKind === 'int' ? parseInt(v) : parseFloat(v);
            }
            return v;
          });
          rowValues.push(arr);
        } else if (kind === 'i18n') {
          ta_kind.push('i18n');
          rowValues.push(value);
        } else if (kind === 'object') {
          ta_kind.push('object');
          rowValues.push(value);
        } else if (kind === 'relation') {
          ta_kind.push(kind);
          const subRel = objectToRelation(value);
          rowValues.push(subRel);
        } else if (typeof value === 'string' && (kind === 'int' || kind === 'float' || kind === 'range')) {
          ta_kind.push(kind);
          rowValues.push(kind === 'int' ? parseInt(value) : parseFloat(value));
        } else {
          ta_kind.push(kind);
          rowValues.push(value);
        }
      }

      keys.forEach((key, i) => {
        rel.columns[key] = ta_kind[i];
      });

      rel.items = [rowValues];

      return rel;
    }

    const resultRel = objectToRelation(ta);
    textarea.value = JSON.stringify(resultRel, null, 2);

    const previewPanel = document.querySelector('.json-preview-panel');
    if (previewPanel) {
      const oldUid = previewPanel.dataset.relationUid;
      if (oldUid) {
        const oldClass = 'relation_' + oldUid;
        previewPanel.classList.remove(oldClass, 'relation-instance');
        relationInstances.delete(oldUid);
        unregisterRelation(oldUid);
      }
      previewPanel.innerHTML = '';

      const result = parseRelation(textarea.value);
      if (result.success && result.data.items.length > 0) {
        const relData = JSON.parse(JSON.stringify(result.data));

        const offscreen = document.createElement('div');
        const tempState = initRelationInstance(offscreen, relData, { showJsonEditor: false, isNested: true });
        previewPanel.dataset.relationUid = tempState.uid;

        previewPanel.classList.add('relation_' + tempState.uid, 'relation-instance');
        previewPanel.innerHTML = '<div class="relation-detail-panel"></div>';
        tempState.container = previewPanel;
        tempState.rel_options.single_item_mode = 'bottom';

        showRowEditDialog(tempState, 0);
      }
    }
  });

  const btnRelToObj = document.querySelector('.btn-rel-to-obj');
  btnRelToObj?.addEventListener('click', () => {
    let rel;
    try {
      rel = JSON.parse(textarea.value);
    } catch (e) {
      alert('Erro: O conteúdo da textarea não é JSON válido.\n' + e.message);
      return;
    }

    if (!rel || typeof rel !== 'object' || rel.pot !== 'relation') {
      alert('Erro: O conteúdo da textarea deve ser uma Relation válida (com pot:"relation").');
      return;
    }

    function relationToObject(relation) {
      if (!relation || !relation.columns || !relation.items || relation.items.length === 0) {
        return {};
      }
      const colNames = Object.keys(relation.columns);
      const colTypes = colNames.map(k => relation.columns[k]);
      const row = relation.items[0];
      const obj = {};

      colNames.forEach((key, i) => {
        if (key === 'id') return;
        const type = typeof colTypes[i] === 'string' ? colTypes[i] : (colTypes[i]?.kind || 'string');
        const value = row[i];

        if (type === 'i18n') {
          obj[key] = value && typeof value === 'object' ? value : {};
        } else if (type === 'object') {
          obj[key] = value && typeof value === 'object' ? value : {};
        } else if (type === 'relation' && value && typeof value === 'object' && value.pot === 'relation') {
          obj[key] = relationToObject(value);
        } else if (type.startsWith('multi_') && Array.isArray(value)) {
          obj[key] = value;
        } else if (type === 'boolean') {
          obj[key] = value === true;
        } else if (type === 'int') {
          obj[key] = value !== null && value !== undefined ? parseInt(value) : null;
        } else if (type === 'float') {
          obj[key] = value !== null && value !== undefined ? parseFloat(value) : null;
        } else {
          obj[key] = value;
        }
      });

      return obj;
    }

    const resultObj = relationToObject(rel);
    textarea.value = JSON.stringify(resultObj, null, 2);

    const previewPanel = document.querySelector('.json-preview-panel');
    if (previewPanel) {
      const oldUid = previewPanel.dataset.relationUid;
      if (oldUid) {
        const oldClass = 'relation_' + oldUid;
        previewPanel.classList.remove(oldClass, 'relation-instance');
        relationInstances.delete(oldUid);
        unregisterRelation(oldUid);
      }
      previewPanel.innerHTML = '';
      previewPanel.dataset.relationUid = '';
    }
  });
  
  document.querySelector('.btn-demo-number')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "number_variants",
      "title": { "pt": "Variantes Numéricas", "en": "Number Variants", "es": "Variantes Numéricas", "fr": "Variantes Numériques", "it": "Varianti Numeriche", "de": "Numerische Varianten" },
      "columns": {
        "id": "id",
        "guid_col": { "attribute_kind": ["guid"], "name": { "pt": "GUID", "en": "GUID" }, "readonly": true },
        "ulid_col": { "attribute_kind": ["ulid"], "name": { "pt": "ULID", "en": "ULID" }, "readonly": true },
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "readonly": true, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "int_basic": "int",
        "float_basic": "float",
        "number_att": { "attribute_kind": ["number"], "name": { "pt": "Número (att)", "en": "Number (att)" }, "short_name": "Num" },
        "range_att": { "attribute_kind": ["range"], "name": { "pt": "Intervalo", "en": "Range" }, "short_name": "Range", "range": { "min": 0, "max": 100, "step": 1 } },
        "range_decimal": { "attribute_kind": ["range"], "name": { "pt": "Intervalo Decimal", "en": "Decimal Range" }, "range": { "min": 0, "max": 10, "step": 0.1 } },
        "multi_int": "multi_int",
        "multi_float": "multi_float",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } },
        "credit_card_col": { "attribute_kind": ["credit_card"], "name": { "pt": "Cartão de Crédito", "en": "Credit Card", "es": "Tarjeta de Crédito", "fr": "Carte de Crédit", "it": "Carta di Credito", "de": "Kreditkarte" } },
        "bank_account_col": { "attribute_kind": ["bank_account"], "name": { "pt": "Conta Bancária", "en": "Bank Account", "es": "Cuenta Bancaria", "fr": "Compte Bancaire", "it": "Conto Bancario", "de": "Bankkonto" } },
        "isbn_col": { "attribute_kind": ["isbn"], "name": { "pt": "ISBN", "en": "ISBN", "es": "ISBN", "fr": "ISBN", "it": "ISBN", "de": "ISBN" }, "isbn_sites": { "Amazon": "https://www.amazon.com/dp/$isbn$", "Google Books": "https://books.google.com/books?vid=ISBN$isbn$", "OpenLibrary": "https://openlibrary.org/isbn/$isbn$", "WorldCat": "https://search.worldcat.org/search?q=bn:$isbn$" } },
        "regex_col": { "attribute_kind": ["regular_expression"], "name": { "pt": "Expressão Regular", "en": "Regular Expression", "es": "Expresión Regular", "fr": "Expression Régulière", "it": "Espressione Regolare", "de": "Regulärer Ausdruck" } },
        "code_js": { "attribute_kind": ["code"], "name": { "pt": "Código JS", "en": "Code JS", "es": "Código JS", "fr": "Code JS", "it": "Codice JS", "de": "Code JS" }, "code": { "language": "javascript" } },
        "code_py": { "attribute_kind": ["code"], "name": { "pt": "Código Python", "en": "Code Python", "es": "Código Python", "fr": "Code Python", "it": "Codice Python", "de": "Code Python" }, "code": { "language": "python" } }
      },
      "options": { "relation.single_item_mode": ["dialog", "right", "bottom"] },
      "rel_options": { "editable": false, "show_stats": true, "show_multicheck": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"] },
      "items": [
        ["1", "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d", "01HGW2N8P0ABCDEFGHJKMNPQ", "X001", 42, 3.14, 100, 75, 5.5, [1, 2, 3], [1.1, 2.2], "DuarteGouveia", "2025-12-01 09:00:00", "Admin", "2025-12-15 14:30:00", {"masked_number": "**** **** **** 4242", "last4": "4242", "card_network": "visa", "cardholder_name": "Duarte Gouveia", "expiry_month": 12, "expiry_year": 2027}, {"iban": "PT50000201231234567890154", "bic_swift": "CGDIPTPL", "account_holder": "Duarte Gouveia", "bank_name": "Caixa Geral de Depósitos"}, "978-0-13-468599-1", {"pattern": "^[A-Z]{2}\\d{4}$", "flags": "i"}, {"code": "function add(a, b) {\\n  return a + b;\\n}", "language": "javascript", "function_name": "add", "parameters": "a, b", "return_type": "number"}, {"code": "def factorial(n):\\n    if n <= 1:\\n        return 1\\n    return n * factorial(n - 1)", "language": "python", "function_name": "factorial", "parameters": "n", "return_type": "int"}],
        ["2", "b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e", "01HGW2N8P1BCDEFGHJKMNPQR", "X002", -7, 0.001, 255, 30, 8.7, [10, 20], [0.5], "Admin", "2025-11-20 10:15:00", "DuarteGouveia", "2025-12-10 11:00:00", {"masked_number": "**** **** **** 5555", "last4": "5555", "card_network": "mastercard", "cardholder_name": "Maria Silva", "expiry_month": 6, "expiry_year": 2026}, {"iban": "DE89370400440532013000", "bic_swift": "COBADEFFXXX", "account_holder": "Maria Silva", "bank_name": "Commerzbank"}, "978-0-321-12521-7", {"pattern": "[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}", "flags": "gi"}, {"code": "const greet = (name) => `Hello, ${name}!`;", "language": "javascript", "function_name": "greet", "parameters": "name", "return_type": "string"}, {"code": "def is_prime(n):\\n    if n < 2:\\n        return False\\n    for i in range(2, int(n**0.5) + 1):\\n        if n % i == 0:\\n            return False\\n    return True", "language": "python", "function_name": "is_prime", "parameters": "n", "return_type": "bool"}],
        ["3", "c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f", "01HGW2N8P2CDEFGHJKMNPQRS", "X003", 0, 99.99, 0, 100, 0.0, [100], [3.14, 2.71, 1.41], "MariaSilva", "2025-10-05 08:00:00", "MariaSilva", "2025-11-01 16:45:00", {"masked_number": "**** **** **** 0005", "last4": "0005", "card_network": "amex", "cardholder_name": "John Doe", "expiry_month": 3, "expiry_year": 2028}, {"iban": "GB29NWBK60161331926819", "bic_swift": "NWBKGB2L", "account_holder": "John Doe", "bank_name": "NatWest"}, "0-306-40615-2", {"pattern": "\\d{4}-\\d{2}-\\d{2}", "flags": ""}, {"code": "function fibonacci(n) {\\n  if (n <= 1) return n;\\n  let a = 0, b = 1;\\n  for (let i = 2; i <= n; i++) {\\n    [a, b] = [b, a + b];\\n  }\\n  return b;\\n}", "language": "javascript", "function_name": "fibonacci", "parameters": "n", "return_type": "number"}, {"code": "def flatten(lst):\\n    result = []\\n    for item in lst:\\n        if isinstance(item, list):\\n            result.extend(flatten(item))\\n        else:\\n            result.append(item)\\n    return result", "language": "python", "function_name": "flatten", "parameters": "lst", "return_type": "list"}],
        ["4", "d4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a", "01HGW2N8P3DEFGHJKMNPQRST", "X004", 1000, -42.5, 50, 0, 10.0, [5, 5, 5, 5], [0.0], "JohnDoe", "2025-09-12 13:20:00", "Admin", "2025-10-20 09:10:00", {"masked_number": "**** **** **** 1234", "last4": "1234", "card_network": "discover", "cardholder_name": "Ana Costa", "expiry_month": 9, "expiry_year": 2026}, {"iban": "FR7630006000011234567890189", "bic_swift": "BNPAFRPP", "account_holder": "Ana Costa", "bank_name": "BNP Paribas"}, "978-3-16-148410-0", {"pattern": "^https?://[\\w.-]+\\.[a-z]{2,}", "flags": "i"}, {"code": "function debounce(fn, ms) {\\n  let timer;\\n  return function(...args) {\\n    clearTimeout(timer);\\n    timer = setTimeout(() => fn.apply(this, args), ms);\\n  };\\n}", "language": "javascript", "function_name": "debounce", "parameters": "fn, ms", "return_type": "function"}, {"code": "def merge_sort(arr):\\n    if len(arr) <= 1:\\n        return arr\\n    mid = len(arr) // 2\\n    left = merge_sort(arr[:mid])\\n    right = merge_sort(arr[mid:])\\n    return merge(left, right)", "language": "python", "function_name": "merge_sort", "parameters": "arr", "return_type": "list"}],
        ["5", "e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b", "01HGW2N8P4EFGHJKMNPQRSTV", "X005", null, null, null, 50, 5.0, [], [], "Admin", "2025-08-30 07:30:00", "JohnDoe", "2025-09-15 12:00:00", null, null, null, null, null, null]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-date')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "date_calendars",
      "title": { "pt": "Calendários", "en": "Calendars", "es": "Calendarios", "fr": "Calendriers", "it": "Calendari", "de": "Kalender" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "label": "string",
        "gregorian": {
          "attribute_kind": ["date"],
          "name": { "pt": "Gregoriano", "en": "Gregorian" },
          "date": { "calendar_s": [{ "calendar": "gregorian", "min_unit": "day", "max_unit": "year" }] }
        },
        "gregorian_full": {
          "attribute_kind": ["date"],
          "name": { "pt": "Gregoriano Completo", "en": "Gregorian Full" },
          "date": { "calendar_s": [{ "calendar": "gregorian", "min_unit": "second", "max_unit": "year" }] }
        },
        "swatch_beats": {
          "attribute_kind": ["date"],
          "name": { "pt": "Swatch Beats", "en": "Swatch Beats" },
          "date": { "calendar_s": [{ "calendar": "gregorian_swatchbeats", "min_unit": "swatch_beat", "max_unit": "year" }] }
        },
        "chinese": {
          "attribute_kind": ["date"],
          "name": { "pt": "Chinês", "en": "Chinese" },
          "date": { "calendar_s": [{ "calendar": "chinese", "min_unit": "day", "max_unit": "year" }] }
        },
        "japanese": {
          "attribute_kind": ["date"],
          "name": { "pt": "Japonês", "en": "Japanese" },
          "date": { "calendar_s": [{ "calendar": "japanese", "min_unit": "day", "max_unit": "year" }] }
        },
        "hijri": {
          "attribute_kind": ["date"],
          "name": { "pt": "Hijri", "en": "Hijri" },
          "date": { "calendar_s": [{ "calendar": "hijri", "min_unit": "day", "max_unit": "year" }] }
        },
        "rumi": {
          "attribute_kind": ["date"],
          "name": { "pt": "Rumi", "en": "Rumi" },
          "date": { "calendar_s": [{ "calendar": "rumi", "min_unit": "day", "max_unit": "year" }] }
        },
        "french_republican": {
          "attribute_kind": ["date"],
          "name": { "pt": "Francês Republicano", "en": "French Republican" },
          "date": { "calendar_s": [{ "calendar": "french_republican", "min_unit": "day", "max_unit": "year" }] }
        },
        "multi_calendar": {
          "attribute_kind": ["date"],
          "name": { "pt": "Multi-Calendário", "en": "Multi-Calendar" },
          "date": { "calendar_s": [
            { "calendar": "gregorian", "min_unit": "second", "max_unit": "year" },
            { "calendar": "hijri", "min_unit": "day", "max_unit": "year" },
            { "calendar": "chinese", "min_unit": "day", "max_unit": "year" }
          ]}
        },
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": { "relation.single_item_mode": ["dialog", "right", "bottom"] },
      "rel_options": { "editable": false, "show_stats": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "f1a2b3c4-d5e6-4f7a-8b9c-0d1e2f3a4b5c", "01HGW3A1P0ABCDEFGHJKMNPQ", "X001", "Today", { "numeric": 2460730.5, "calendar": "gregorian", "components": { "year": 2025, "month": 2, "day": 24 } }, { "numeric": 2460730.520833, "calendar": "gregorian", "components": { "year": 2025, "month": 2, "day": 24, "hour": 12, "minute": 30, "second": 0 } }, null, null, null, null, null, null, null, "DuarteGouveia", "2025-02-24 10:00:00", "Admin", "2025-02-24 15:00:00"],
        ["2", "a2b3c4d5-e6f7-4a8b-9c0d-1e2f3a4b5c6d", "01HGW3A1P1BCDEFGHJKMNPQR", "X002", "New Year 2025", { "numeric": 2460676.5, "calendar": "gregorian", "components": { "year": 2025, "month": 1, "day": 1 } }, null, null, null, null, null, null, null, null, "Admin", "2025-01-01 00:00:00", "Admin", "2025-01-01 12:00:00"],
        ["3", "b3c4d5e6-f7a8-4b9c-0d1e-2f3a4b5c6d7e", "01HGW3A1P2CDEFGHJKMNPQRS", "X003", "Empty", null, null, null, null, null, null, null, null, null, "MariaSilva", "2025-02-20 08:00:00", "MariaSilva", "2025-02-20 08:00:00"]
      ]
    }, null, 2);
    const dateDemo = JSON.parse(textarea.value);
    createMainRelationInstance(dateDemo);
  });

  document.querySelector('.btn-demo-tabsheet')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "tabsheet_demo",
      "title": { "pt": "TabSheet Demo", "en": "TabSheet Demo", "es": "TabSheet Demo", "fr": "TabSheet Démo", "it": "TabSheet Demo", "de": "TabSheet Demo" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "name": "string",
        "personal_info": {
          "attribute_kind": ["tabsheet"],
          "name": { "pt": "Informação Pessoal", "en": "Personal Info" },
          "short_name": "Pessoal"
        },
        "email": "email",
        "phone": "tel",
        "birth_date": "date",
        "address_info": {
          "attribute_kind": ["tabsheet"],
          "name": { "pt": "Morada", "en": "Address" },
          "short_name": "Morada"
        },
        "street": "string",
        "city": "string",
        "country": { "attribute_kind": ["select"], "name": { "pt": "País", "en": "Country", "es": "País", "fr": "Pays", "it": "Paese", "de": "Land" }, "options": {
          "---europa": { "pt": "── Europa ──", "en": "── Europe ──", "es": "── Europa ──", "fr": "── Europe ──", "it": "── Europa ──", "de": "── Europa ──" },
          "pt": "🇵🇹 Portugal", "es": "🇪🇸 España", "fr": "🇫🇷 France", "de": "🇩🇪 Deutschland", "it": "🇮🇹 Italia", "uk": "🇬🇧 United Kingdom", "nl": "🇳🇱 Nederland", "be": "🇧🇪 Belgique", "ch": "🇨🇭 Schweiz", "at": "🇦🇹 Österreich",
          "---americas": { "pt": "── Américas ──", "en": "── Americas ──", "es": "── Américas ──", "fr": "── Amériques ──", "it": "── Americhe ──", "de": "── Amerika ──" },
          "us": "🇺🇸 United States", "br": "🇧🇷 Brasil", "ca": "🇨🇦 Canada", "mx": "🇲🇽 México", "ar": "🇦🇷 Argentina",
          "---asia": { "pt": "── Ásia ──", "en": "── Asia ──", "es": "── Asia ──", "fr": "── Asie ──", "it": "── Asia ──", "de": "── Asien ──" },
          "jp": "🇯🇵 Japan", "cn": "🇨🇳 China", "in": "🇮🇳 India", "kr": "🇰🇷 South Korea"
        }},
        "work_info": {
          "attribute_kind": ["tabsheet"],
          "name": { "pt": "Trabalho", "en": "Work" },
          "short_name": "Trabalho"
        },
        "company": "string",
        "role": "string",
        "salary": "float",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": {
        "relation.single_item_mode": ["dialog", "right", "bottom"]
      },
      "rel_options": { "editable": false, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "01HGW4B2P0ABCDEFGHJKMNPQ", "X001", "Ana Silva", null, "ana@example.com", "+351912345678", "1990-05-15", null, "Rua das Flores 10", "Lisboa", "pt", null, "TechCorp", "Developer", 45000, "DuarteGouveia", "2025-01-10 09:00:00", "Admin", "2025-02-01 14:00:00"],
        ["2", "d2e3f4a5-b6c7-4d8e-9f0a-1b2c3d4e5f6a", "01HGW4B2P1BCDEFGHJKMNPQR", "X002", "John Smith", null, "john@example.com", "+44789456123", "1985-11-20", null, "Baker Street 221B", "London", "uk", null, "FinanceInc", "Manager", 65000, "Admin", "2025-01-15 10:30:00", "JohnDoe", "2025-02-10 11:15:00"],
        ["3", "e3f4a5b6-c7d8-4e9f-0a1b-2c3d4e5f6a7b", "01HGW4B2P2CDEFGHJKMNPQRS", "X003", "Marie Dupont", null, "marie@example.com", "+33612345678", "1992-03-08", null, "Rue de la Paix 5", "Paris", "fr", null, "DesignCo", "Designer", 52000, "MariaSilva", "2025-01-20 08:45:00", "MariaSilva", "2025-01-25 16:30:00"]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-object')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "object_demo",
      "title": { "pt": "Objectos", "en": "Objects", "es": "Objetos", "fr": "Objets", "it": "Oggetti", "de": "Objekte" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "name": "string",
        "config": {
          "attribute_kind": ["object"],
          "name": { "pt": "Configuração", "en": "Configuration" },
          "short_name": "Config"
        },
        "metadata": {
          "attribute_kind": ["object"],
          "name": { "pt": "Metadados", "en": "Metadata" },
          "short_name": "Meta"
        },
        "tags": "multi_string",
        "nested_relation": "relation",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": { "relation.single_item_mode": ["dialog", "right", "bottom"] },
      "rel_options": { "editable": false, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "f4a5b6c7-d8e9-4f0a-1b2c-3d4e5f6a7b8c", "01HGW5C3P0ABCDEFGHJKMNPQ", "X001", "Server A", { "host": "192.168.1.1", "port": 8080, "ssl": true, "retries": 3 }, { "created": "2025-01-10", "version": "2.1", "env": "production" }, ["web", "api"], { "pot": "relation", "name": "logs", "columns": { "id": "id", "level": "string", "message": "string" }, "items": [["1", "info", "Started"], ["2", "warn", "High memory"]] }, "DuarteGouveia", "2025-01-10 09:00:00", "Admin", "2025-02-15 10:30:00"],
        ["2", "a5b6c7d8-e9f0-4a1b-2c3d-4e5f6a7b8c9d", "01HGW5C3P1BCDEFGHJKMNPQR", "X002", "Server B", { "host": "10.0.0.5", "port": 3000, "ssl": false, "retries": 5 }, { "created": "2025-02-01", "version": "1.0", "env": "staging" }, ["internal"], null, "Admin", "2025-02-01 11:00:00", "JohnDoe", "2025-02-20 16:00:00"],
        ["3", "b6c7d8e9-f0a1-4b2c-3d4e-5f6a7b8c9d0e", "01HGW5C3P2CDEFGHJKMNPQRS", "X003", "Server C", null, { "created": "2025-02-20", "version": "3.0", "env": "development" }, [], null, "MariaSilva", "2025-02-20 08:00:00", "MariaSilva", "2025-02-20 08:00:00"]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-group')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "group_demo",
      "title": { "pt": "Grupos de Colunas", "en": "Column Groups", "es": "Grupos de Columnas", "fr": "Groupes de Colonnes", "it": "Gruppi di Colonne", "de": "Spaltengruppen" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "name": "string",
        "identification": {
          "attribute_kind": ["group"],
          "name": { "pt": "Identificação", "en": "Identification" },
          "short_name": "ID"
        },
        "code": "string",
        "ref": "string",
        "ean": "string",
        "dimensions": {
          "attribute_kind": ["group"],
          "name": { "pt": "Dimensões", "en": "Dimensions" },
          "short_name": "Dim"
        },
        "width": "float",
        "height": "float",
        "depth": "float",
        "weight": "float",
        "pricing": {
          "attribute_kind": ["group"],
          "name": { "pt": "Preços", "en": "Pricing" },
          "short_name": "Price"
        },
        "cost": "float",
        "margin": "float",
        "sell_price": "float",
        "tax_rate": "float",
        "status": "select",
        "notes": "textarea",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": {
        "status": { "active": "✅ Ativo", "inactive": "❌ Inativo", "pending": "⏳ Pendente" },
        "relation.single_item_mode": ["dialog", "right", "bottom"]
      },
      "rel_options": { "editable": false, "show_stats": true, "show_multicheck": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "c7d8e9f0-a1b2-4c3d-4e5f-6a7b8c9d0e1f", "01HGW6D4P0ABCDEFGHJKMNPQ", "X001", "Widget Alpha", null, "WA-001", "REF-A1", "5901234123457", null, 10.5, 5.2, 3.0, 0.25, null, 8.50, 40, 11.90, 23, "active", "Best seller", "DuarteGouveia", "2025-01-05 09:00:00", "Admin", "2025-02-10 14:00:00"],
        ["2", "d8e9f0a1-b2c3-4d4e-5f6a-7b8c9d0e1f2a", "01HGW6D4P1BCDEFGHJKMNPQR", "X002", "Widget Beta", null, "WB-002", "REF-B2", "5901234123464", null, 20.0, 10.0, 8.0, 1.50, null, 15.00, 35, 20.25, 23, "active", null, "Admin", "2025-01-12 10:30:00", "JohnDoe", "2025-02-01 11:00:00"],
        ["3", "e9f0a1b2-c3d4-4e5f-6a7b-8c9d0e1f2a3b", "01HGW6D4P2CDEFGHJKMNPQRS", "X003", "Widget Gamma", null, "WG-003", "REF-G3", null, null, 5.0, 5.0, 5.0, 0.10, null, 2.00, 50, 3.00, 23, "pending", "New product", "MariaSilva", "2025-02-01 08:00:00", "MariaSilva", "2025-02-15 16:30:00"],
        ["4", "f0a1b2c3-d4e5-4f6a-7b8c-9d0e1f2a3b4c", "01HGW6D4P3DEFGHJKMNPQRST", "X004", "Widget Delta", null, "WD-004", "REF-D4", "5901234123488", null, 100.0, 50.0, 30.0, 15.0, null, 120.00, 25, 150.00, 23, "inactive", "Discontinued", "JohnDoe", "2024-11-20 13:00:00", "Admin", "2025-01-30 09:15:00"]
      ]
    }, null, 2);
  });


  document.querySelector('.btn-demo-range')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "range_variants",
      "title": { "pt": "Variantes de Intervalo", "en": "Range Variants", "es": "Variantes de Rango", "fr": "Variantes de Plage", "it": "Varianti di Intervallo", "de": "Bereichsvarianten" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "label": "string",
        "basic_range": { "attribute_kind": ["range"], "name": { "pt": "Básico (0-100)", "en": "Basic (0-100)" }, "range": { "min": 0, "max": 100, "step": 1 } },
        "decimal_range": { "attribute_kind": ["range"], "name": { "pt": "Decimal (0-10)", "en": "Decimal (0-10)" }, "range": { "min": 0, "max": 10, "step": 0.1 } },
        "negative_range": { "attribute_kind": ["range"], "name": { "pt": "Negativo (-50 a 50)", "en": "Negative (-50 to 50)" }, "range": { "min": -50, "max": 50, "step": 5 } },
        "temperature": { "attribute_kind": ["range"], "name": { "pt": "Temperatura (°C)", "en": "Temperature (°C)" }, "suffix": "°C", "range": { "min": -40, "max": 50, "step": 0.5 } },
        "percentage": { "attribute_kind": ["range"], "name": { "pt": "Percentagem", "en": "Percentage" }, "suffix": "%", "range": { "min": 0, "max": 100, "step": 1 } },
        "volume": { "attribute_kind": ["range"], "name": { "pt": "Volume (dB)", "en": "Volume (dB)" }, "suffix": " dB", "range": { "min": 0, "max": 120, "step": 1 } },
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "rel_options": { "editable": false, "show_stats": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "a1b2c3d4-0001-4a7b-8c9d-000000000001", "01HGW7E5P0ABCDEFGHJKMNPQ", "X001", "Low", 25, 2.5, -30, 5.0, 10, 30, "DuarteGouveia", "2025-01-01 09:00:00", "Admin", "2025-01-15 14:00:00"],
        ["2", "a1b2c3d4-0002-4a7b-8c9d-000000000002", "01HGW7E5P1BCDEFGHJKMNPQR", "X002", "Medium", 50, 5.0, 0, 22.0, 50, 70, "Admin", "2025-01-05 10:30:00", "DuarteGouveia", "2025-01-20 11:00:00"],
        ["3", "a1b2c3d4-0003-4a7b-8c9d-000000000003", "01HGW7E5P2CDEFGHJKMNPQRS", "X003", "High", 75, 7.5, 30, 35.5, 90, 100, "MariaSilva", "2025-01-10 08:00:00", "JohnDoe", "2025-02-01 16:30:00"],
        ["4", "a1b2c3d4-0004-4a7b-8c9d-000000000004", "01HGW7E5P3DEFGHJKMNPQRST", "X004", "Max", 100, 10.0, 50, 50.0, 100, 120, "JohnDoe", "2025-01-15 13:00:00", "Admin", "2025-02-10 09:15:00"],
        ["5", "a1b2c3d4-0005-4a7b-8c9d-000000000005", "01HGW7E5P4EFGHJKMNPQRSTV", "X005", "Zero", 0, 0.0, -50, -40.0, 0, 0, "Admin", "2025-01-20 07:30:00", "MariaSilva", "2025-02-15 12:00:00"]
      ]
    }, null, 2);
    const tabsheetDemo = JSON.parse(textarea.value);
    createMainRelationInstance(tabsheetDemo);
  });

  document.querySelector('.btn-demo-checkbox')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "checkbox_variants",
      "title": { "pt": "Variantes de Checkbox", "en": "Checkbox Variants", "es": "Variantes de Casilla", "fr": "Variantes de Case à Cocher", "it": "Varianti di Casella", "de": "Kontrollkästchen-Varianten" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "task": "string",
        "completed": "boolean",
        "urgent": { "attribute_kind": ["checkbox"], "name": { "pt": "Urgente", "en": "Urgent" } },
        "approved": { "attribute_kind": ["checkbox"], "name": { "pt": "Aprovado", "en": "Approved" } },
        "reviewed": { "attribute_kind": ["checkbox"], "name": { "pt": "Revisto", "en": "Reviewed" } },
        "published": { "attribute_kind": ["checkbox"], "name": { "pt": "Publicado", "en": "Published" } },
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "rel_options": { "editable": false, "show_stats": true, "show_multicheck": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "b2c3d4e5-1001-4a7b-8c9d-100000000001", "01HGW8F6P0ABCDEFGHJKMNPQ", "X001", "Design landing page", true, false, true, true, true, "DuarteGouveia", "2025-01-02 09:00:00", "Admin", "2025-01-20 14:00:00"],
        ["2", "b2c3d4e5-1002-4a7b-8c9d-100000000002", "01HGW8F6P1BCDEFGHJKMNPQR", "X002", "Write documentation", false, true, false, false, false, "Admin", "2025-01-05 10:30:00", "JohnDoe", "2025-01-25 11:00:00"],
        ["3", "b2c3d4e5-1003-4a7b-8c9d-100000000003", "01HGW8F6P2CDEFGHJKMNPQRS", "X003", "Fix login bug", true, true, true, true, false, "MariaSilva", "2025-01-10 08:00:00", "MariaSilva", "2025-02-01 16:30:00"],
        ["4", "b2c3d4e5-1004-4a7b-8c9d-100000000004", "01HGW8F6P3DEFGHJKMNPQRST", "X004", "Deploy to staging", false, false, true, false, false, "JohnDoe", "2025-01-15 13:00:00", "DuarteGouveia", "2025-02-05 09:15:00"],
        ["5", "b2c3d4e5-1005-4a7b-8c9d-100000000005", "01HGW8F6P4EFGHJKMNPQRSTV", "X005", "User testing", false, false, false, false, false, "Admin", "2025-01-20 07:30:00", "Admin", "2025-02-10 12:00:00"]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-radio')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "radio_variants",
      "title": { "pt": "Variantes de Radio", "en": "Radio Variants", "es": "Variantes de Radio", "fr": "Variantes de Bouton Radio", "it": "Varianti di Radio", "de": "Radio-Varianten" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "name": "string",
        "priority": { "attribute_kind": ["radio_button"], "name": { "pt": "Prioridade", "en": "Priority" }, "options": { "low": "🟢 Baixa", "medium": "🟡 Média", "high": "🔴 Alta" } },
        "status": { "attribute_kind": ["radio_button"], "name": { "pt": "Estado", "en": "Status" }, "options": { "todo": "📋 A Fazer", "progress": "🔄 Em Progresso", "done": "✅ Concluído", "blocked": "🚫 Bloqueado" } },
        "size_simple": "radio",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": {
        "size_simple": { "S": "S - Small", "M": "M - Medium", "L": "L - Large", "XL": "XL - Extra Large" }
      },
      "rel_options": { "editable": false, "show_stats": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "c3d4e5f6-2001-4a7b-8c9d-200000000001", "01HGW9G7P0ABCDEFGHJKMNPQ", "X001", "Task Alpha", "high", "progress", "M", "DuarteGouveia", "2025-01-03 09:00:00", "Admin", "2025-01-18 14:00:00"],
        ["2", "c3d4e5f6-2002-4a7b-8c9d-200000000002", "01HGW9G7P1BCDEFGHJKMNPQR", "X002", "Task Beta", "medium", "todo", "L", "Admin", "2025-01-08 10:30:00", "DuarteGouveia", "2025-01-22 11:00:00"],
        ["3", "c3d4e5f6-2003-4a7b-8c9d-200000000003", "01HGW9G7P2CDEFGHJKMNPQRS", "X003", "Task Gamma", "low", "done", "S", "MariaSilva", "2025-01-12 08:00:00", "JohnDoe", "2025-02-02 16:30:00"],
        ["4", "c3d4e5f6-2004-4a7b-8c9d-200000000004", "01HGW9G7P3DEFGHJKMNPQRST", "X004", "Task Delta", "high", "blocked", "XL", "JohnDoe", "2025-01-16 13:00:00", "MariaSilva", "2025-02-06 09:15:00"],
        ["5", "c3d4e5f6-2005-4a7b-8c9d-200000000005", "01HGW9G7P4EFGHJKMNPQRSTV", "X005", "Task Epsilon", "medium", "progress", "M", "Admin", "2025-01-21 07:30:00", "Admin", "2025-02-12 12:00:00"]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-select')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "select_variants",
      "title": { "pt": "Variantes de Select", "en": "Select Variants", "es": "Variantes de Selección", "fr": "Variantes de Sélection", "it": "Varianti di Selezione", "de": "Auswahl-Varianten" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "product": "string",
        "country": { "attribute_kind": ["select"], "name": { "pt": "País", "en": "Country", "es": "País", "fr": "Pays", "it": "Paese", "de": "Land" }, "options": {
          "PT": "🇵🇹 Portugal", "BR": "🇧🇷 Brasil", "US": "🇺🇸 United States", "GB": "🇬🇧 United Kingdom",
          "FR": "🇫🇷 France", "DE": "🇩🇪 Deutschland", "ES": "🇪🇸 España", "IT": "🇮🇹 Italia",
          "JP": "🇯🇵 Japan", "CN": "🇨🇳 China", "IN": "🇮🇳 India", "CA": "🇨🇦 Canada",
          "AU": "🇦🇺 Australia", "MX": "🇲🇽 México", "AR": "🇦🇷 Argentina", "CL": "🇨🇱 Chile",
          "CO": "🇨🇴 Colombia", "KR": "🇰🇷 South Korea", "NL": "🇳🇱 Netherlands", "SE": "🇸🇪 Sweden",
          "NO": "🇳🇴 Norway", "DK": "🇩🇰 Denmark", "FI": "🇫🇮 Finland", "PL": "🇵🇱 Poland",
          "CH": "🇨🇭 Switzerland", "AT": "🇦🇹 Austria", "BE": "🇧🇪 Belgium", "IE": "🇮🇪 Ireland",
          "NZ": "🇳🇿 New Zealand", "ZA": "🇿🇦 South Africa"
        }},
        "priority": { "attribute_kind": ["select"], "name": { "pt": "Prioridade", "en": "Priority", "es": "Prioridad", "fr": "Priorité", "it": "Priorità", "de": "Priorität" }, "options": { "critical": "🔴 Critical", "high": "🟠 High", "medium": "🟡 Medium", "low": "🟢 Low", "none": "⚪ None" } },
        "category": { "attribute_kind": ["select"], "name": { "pt": "Categoria", "en": "Category" }, "options": { "electronics": "🔌 Eletrónica", "clothing": "👕 Roupa", "food": "🍎 Alimentação", "books": "📚 Livros", "sports": "⚽ Desporto" } },
        "condition": { "attribute_kind": ["select"], "name": { "pt": "Condição", "en": "Condition" }, "options": { "new": "✨ Novo", "like_new": "👌 Como Novo", "good": "👍 Bom", "fair": "🤔 Razoável", "poor": "👎 Mau" } },
        "shipping_simple": "select",
        "currency": { "attribute_kind": ["select"], "name": { "pt": "Moeda", "en": "Currency" }, "options": { "EUR": "€ Euro", "USD": "$ US Dollar", "GBP": "£ Pound", "JPY": "¥ Yen", "BRL": "R$ Real" } },
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "options": {
        "shipping_simple": { "standard": "📦 Standard (5-7 days)", "express": "🚀 Express (2-3 days)", "overnight": "✈️ Overnight", "pickup": "🏪 In-store Pickup" },
        "country_fixed": { "all": ["PT", "BR", "US"] },
        "country_recently_used": { "DuarteGouveia": ["PT", "FR", "DE"] }
      },
      "rel_options": { "editable": true, "show_stats": true, "show_multicheck": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "d4e5f6a7-3001-4a7b-8c9d-300000000001", "01HGWAH8P0ABCDEFGHJKMNPQ", "X001", "Laptop Pro", "PT", "high", "electronics", "new", "express", "EUR", "DuarteGouveia", "2025-01-01 09:00:00", "Admin", "2025-02-01 10:00:00"],
        ["2", "d4e5f6a7-3002-4a7b-8c9d-300000000002", "01HGWAH8P1BCDEFGHJKMNPQR", "X002", "Vintage Jacket", "BR", "medium", "clothing", "good", "standard", "USD", "Admin", "2025-01-02 10:00:00", "JohnDoe", "2025-02-02 11:00:00"],
        ["3", "d4e5f6a7-3003-4a7b-8c9d-300000000003", "01HGWAH8P2CDEFGHJKMNPQRS", "X003", "Organic Apples", "US", "low", "food", "new", "pickup", "EUR", "MariaSilva", "2025-01-03 08:00:00", "MariaSilva", "2025-02-03 09:00:00"],
        ["4", "d4e5f6a7-3004-4a7b-8c9d-300000000004", "01HGWAH8P3DEFGHJKMNPQRST", "X004", "Classic Novel", "GB", "medium", "books", "like_new", "standard", "GBP", "JohnDoe", "2025-01-04 11:00:00", "DuarteGouveia", "2025-02-04 12:00:00"],
        ["5", "d4e5f6a7-3005-4a7b-8c9d-300000000005", "01HGWAH8P4EFGHJKMNPQRSTV", "X005", "Tennis Racket", "FR", "high", "sports", "fair", "express", "JPY", "Admin", "2025-01-05 09:30:00", "Admin", "2025-02-05 10:30:00"],
        ["6", "d4e5f6a7-3006-4a7b-8c9d-300000000006", "01HGWAH8P5FGHJKMNPQRSTVW", "X006", "Wireless Mouse", "DE", "critical", "electronics", "new", "overnight", "EUR", "DuarteGouveia", "2025-01-06 10:00:00", "MariaSilva", "2025-02-06 11:00:00"],
        ["7", "d4e5f6a7-3007-4a7b-8c9d-300000000007", "01HGWAH8P6GHJKMNPQRSTVWX", "X007", "Silk Scarf", "IT", "low", "clothing", "like_new", "standard", "EUR", "MariaSilva", "2025-01-07 08:30:00", "JohnDoe", "2025-02-07 09:30:00"],
        ["8", "d4e5f6a7-3008-4a7b-8c9d-300000000008", "01HGWAH8P7HJKMNPQRSTVWXY", "X008", "Green Tea", "JP", "none", "food", "new", "express", "JPY", "JohnDoe", "2025-01-08 11:30:00", "Admin", "2025-02-08 12:30:00"],
        ["9", "d4e5f6a7-3009-4a7b-8c9d-300000000009", "01HGWAH8P8JKMNPQRSTVWXYZ", "X009", "Smartphone Case", "CN", "medium", "electronics", "good", "standard", "USD", "Admin", "2025-01-09 09:00:00", "DuarteGouveia", "2025-02-09 10:00:00"],
        ["10", "d4e5f6a7-3010-4a7b-8c9d-300000000010", "01HGWAH8P9KMNPQRSTVWXYZA", "X010", "Yoga Mat", "IN", "high", "sports", "new", "express", "USD", "DuarteGouveia", "2025-01-10 10:30:00", "MariaSilva", "2025-02-10 11:30:00"],
        ["11", "d4e5f6a7-3011-4a7b-8c9d-300000000011", "01HGWAH8PAMNPQRSTVWXYZAB", "X011", "Maple Syrup", "CA", "low", "food", "new", "pickup", "USD", "MariaSilva", "2025-01-11 08:00:00", "JohnDoe", "2025-02-11 09:00:00"],
        ["12", "d4e5f6a7-3012-4a7b-8c9d-300000000012", "01HGWAH8PBNPQRSTVWXYZABC", "X012", "Surf Board", "AU", "medium", "sports", "fair", "standard", "USD", "JohnDoe", "2025-01-12 11:00:00", "Admin", "2025-02-12 12:00:00"],
        ["13", "d4e5f6a7-3013-4a7b-8c9d-300000000013", "01HGWAH8PCPQRSTVWXYZABCD", "X013", "Hot Sauce", "MX", "none", "food", "new", "standard", "USD", "Admin", "2025-01-13 09:30:00", "DuarteGouveia", "2025-02-13 10:30:00"],
        ["14", "d4e5f6a7-3014-4a7b-8c9d-300000000014", "01HGWAH8PDQRSTVWXYZABCDE", "X014", "Leather Belt", "AR", "medium", "clothing", "good", "express", "USD", "DuarteGouveia", "2025-01-14 10:00:00", "MariaSilva", "2025-02-14 11:00:00"],
        ["15", "d4e5f6a7-3015-4a7b-8c9d-300000000015", "01HGWAH8PERSTVWXYZABCDEF", "X015", "Wine Bottle", "CL", "high", "food", "new", "overnight", "EUR", "MariaSilva", "2025-01-15 08:30:00", "JohnDoe", "2025-02-15 09:30:00"],
        ["16", "d4e5f6a7-3016-4a7b-8c9d-300000000016", "01HGWAH8PFSTVWXYZABCDEFG", "X016", "Coffee Beans", "CO", "medium", "food", "new", "standard", "USD", "JohnDoe", "2025-01-16 11:30:00", "Admin", "2025-02-16 12:30:00"],
        ["17", "d4e5f6a7-3017-4a7b-8c9d-300000000017", "01HGWAH8PGTVWXYZABCDEFGH", "X017", "Headphones", "KR", "critical", "electronics", "new", "express", "USD", "Admin", "2025-01-17 09:00:00", "DuarteGouveia", "2025-02-17 10:00:00"],
        ["18", "d4e5f6a7-3018-4a7b-8c9d-300000000018", "01HGWAH8PHVWXYZABCDEFGHJ", "X018", "Bicycle Light", "NL", "low", "sports", "new", "standard", "EUR", "DuarteGouveia", "2025-01-18 10:30:00", "MariaSilva", "2025-02-18 11:30:00"],
        ["19", "d4e5f6a7-3019-4a7b-8c9d-300000000019", "01HGWAH8PJWXYZABCDEFGHJK", "X019", "Standing Desk", "SE", "high", "electronics", "like_new", "express", "EUR", "MariaSilva", "2025-01-19 08:00:00", "JohnDoe", "2025-02-19 09:00:00"],
        ["20", "d4e5f6a7-3020-4a7b-8c9d-300000000020", "01HGWAH8PKXYZABCDEFGHJKM", "X020", "Wool Sweater", "NO", "medium", "clothing", "new", "standard", "EUR", "JohnDoe", "2025-01-20 11:00:00", "Admin", "2025-02-20 12:00:00"],
        ["21", "d4e5f6a7-3021-4a7b-8c9d-300000000021", "01HGWAH8PLYZABCDEFGHJKMN", "X021", "Kitchen Knife", "DK", "low", "food", "new", "pickup", "EUR", "Admin", "2025-01-21 09:30:00", "DuarteGouveia", "2025-02-21 10:30:00"],
        ["22", "d4e5f6a7-3022-4a7b-8c9d-300000000022", "01HGWAH8PMZABCDEFGHJKMNP", "X022", "Sauna Timer", "FI", "none", "electronics", "new", "standard", "EUR", "DuarteGouveia", "2025-01-22 10:00:00", "MariaSilva", "2025-02-22 11:00:00"],
        ["23", "d4e5f6a7-3023-4a7b-8c9d-300000000023", "01HGWAH8PNABCDEFGHJKMNPQ", "X023", "History Book", "PL", "medium", "books", "good", "standard", "EUR", "MariaSilva", "2025-01-23 08:30:00", "JohnDoe", "2025-02-23 09:30:00"],
        ["24", "d4e5f6a7-3024-4a7b-8c9d-300000000024", "01HGWAH8PPBCDEFGHJKMNPQR", "X024", "Watch", "CH", "critical", "electronics", "new", "overnight", "EUR", "JohnDoe", "2025-01-24 11:30:00", "Admin", "2025-02-24 12:30:00"],
        ["25", "d4e5f6a7-3025-4a7b-8c9d-300000000025", "01HGWAH8PQCDEFGHJKMNPQRS", "X025", "Ski Goggles", "AT", "high", "sports", "new", "express", "EUR", "Admin", "2025-01-25 09:00:00", "DuarteGouveia", "2025-02-25 10:00:00"],
        ["26", "d4e5f6a7-3026-4a7b-8c9d-300000000026", "01HGWAH8PRDEFGHJKMNPQRST", "X026", "Chocolate Box", "BE", "low", "food", "new", "standard", "EUR", "DuarteGouveia", "2025-01-26 10:30:00", "MariaSilva", "2025-01-30 11:30:00"],
        ["27", "d4e5f6a7-3027-4a7b-8c9d-300000000027", "01HGWAH8PSEFGHJKMNPQRSTV", "X027", "Whiskey Glass", "IE", "medium", "food", "new", "standard", "EUR", "MariaSilva", "2025-01-27 08:00:00", "JohnDoe", "2025-01-31 09:00:00"],
        ["28", "d4e5f6a7-3028-4a7b-8c9d-300000000028", "01HGWAH8PTFGHJKMNPQRSTVW", "X028", "Hiking Boots", "NZ", "high", "sports", "good", "express", "USD", "JohnDoe", "2025-01-28 11:00:00", "Admin", "2025-02-01 12:00:00"],
        ["29", "d4e5f6a7-3029-4a7b-8c9d-300000000029", "01HGWAH8PVGHJKMNPQRSTVWX", "X029", "Rooibos Tea", "ZA", "low", "food", "new", "standard", "USD", "Admin", "2025-01-29 09:30:00", "DuarteGouveia", "2025-02-02 10:30:00"],
        ["30", "d4e5f6a7-3030-4a7b-8c9d-300000000030", "01HGWAH8PWHJKMNPQRSTVWXY", "X030", "USB Cable", "PT", "none", "electronics", "new", "standard", "EUR", "DuarteGouveia", "2025-01-30 10:00:00", "Admin", "2025-02-03 11:00:00"]
      ]
    }, null, 2);
  });

  document.querySelector('.btn-demo-color')?.addEventListener('click', () => {
    textarea.value = JSON.stringify({
      "pot": "relation",
      "name": "color_demo",
      "title": { "pt": "Demonstração de Cores", "en": "Color Demo", "es": "Demostración de Colores", "fr": "Démonstration de Couleurs", "it": "Dimostrazione Colori", "de": "Farbdemonstration" },
      "columns": {
        "id": "id",
        "guid_col": "guid",
        "ulid_col": "ulid",
        "fid_col": { "attribute_kind": ["fid"], "name": { "pt": "FID", "en": "FID" }, "fid": { "segments": [{ "type": "literal", "value": "X" }, { "type": "sequence", "padding": 3 }], "scope": "relation" } },
        "name": "string",
        "primary_color": "color",
        "secondary_color": "color",
        "created_by": { "attribute_kind": ["created_by"], "name": { "pt": "Criado por", "en": "Created by", "es": "Creado por", "fr": "Créé par", "it": "Creato da", "de": "Erstellt von" } },
        "created_when": { "attribute_kind": ["created_when"], "name": { "pt": "Data de criação", "en": "Created when", "es": "Fecha de creación", "fr": "Date de création", "it": "Data di creazione", "de": "Erstellungsdatum" } },
        "modified_by": { "attribute_kind": ["last_modified_by"], "name": { "pt": "Modificado por", "en": "Modified by", "es": "Modificado por", "fr": "Modifié par", "it": "Modificato da", "de": "Geändert von" } },
        "modified_when": { "attribute_kind": ["last_modified_when"], "name": { "pt": "Data de modificação", "en": "Modified when", "es": "Fecha de modificación", "fr": "Date de modification", "it": "Data di modifica", "de": "Änderungsdatum" } }
      },
      "rel_options": { "editable": true, "show_stats": true, "show_multicheck": true, "show_id": true, "show_column_kind": true, "single_item_mode": "dialog", "general_view_options": ["Table", "Cards", "Agenda", "Pivot", "Analysis", "AI", "Saved", "Structure"], "general_line_options": ["View", "Edit", "Copy", "New", "New Fast", "Delete", "Paper Form"], "general_always_visible_options": ["New", "New Fast", "Advanced Search", "Remove Duplicates", "Paper Form", "Select One", "Select Many", "Choose Many", "Import from File", "Export to file", "Output State", "Output State Full", "Relation JSON"], "general_multi_options": ["Invert Page", "Invert All", "Remove Checked", "Remove Unchecked", "Multi View", "Multi Edit", "Multi Copy", "Multi Delete", "Group Edit", "Merge"] },
      "items": [
        ["1", "e5f6a7b8-4001-4a7b-8c9d-400000000001", "01HGWBJ9P0ABCDEFGHJKMNPQ", "X001", "Sunset Theme", "#FF6347", "#FFD700", "DuarteGouveia", "2025-01-05 09:00:00", "Admin", "2025-02-01 10:00:00"],
        ["2", "e5f6a7b8-4002-4a7b-8c9d-400000000002", "01HGWBJ9P1BCDEFGHJKMNPQR", "X002", "Ocean Breeze", "#1E90FF", "#00CED1", "Admin", "2025-01-08 10:30:00", "DuarteGouveia", "2025-02-05 11:00:00"],
        ["3", "e5f6a7b8-4003-4a7b-8c9d-400000000003", "01HGWBJ9P2CDEFGHJKMNPQRS", "X003", "Forest Walk", "#228B22", "#8FBC8F", "MariaSilva", "2025-01-12 08:00:00", "JohnDoe", "2025-02-10 09:00:00"],
        ["4", "e5f6a7b8-4004-4a7b-8c9d-400000000004", "01HGWBJ9P3DEFGHJKMNPQRST", "X004", "Royal Night", "#4B0082", "#E6E6FA", "JohnDoe", "2025-01-15 11:00:00", "MariaSilva", "2025-02-12 12:00:00"],
        ["5", "e5f6a7b8-4005-4a7b-8c9d-400000000005", "01HGWBJ9P4EFGHJKMNPQRSTV", "X005", "Autumn Leaves", "#D2691E", "#DAA520", "Admin", "2025-01-18 09:30:00", "Admin", "2025-02-15 10:30:00"],
        ["6", "e5f6a7b8-4006-4a7b-8c9d-400000000006", "01HGWBJ9P5FGHJKMNPQRSTVW", "X006", "Cherry Blossom", "#FFB6C1", "#FF69B4", "DuarteGouveia", "2025-01-20 10:00:00", "JohnDoe", "2025-02-18 11:00:00"],
        ["7", "e5f6a7b8-4007-4a7b-8c9d-400000000007", "01HGWBJ9P6GHJKMNPQRSTVWX", "X007", "Arctic Frost", "#F0F8FF", "#708090", "MariaSilva", "2025-01-22 08:30:00", "DuarteGouveia", "2025-02-20 09:30:00"],
        ["8", "e5f6a7b8-4008-4a7b-8c9d-400000000008", "01HGWBJ9P7HJKMNPQRSTVWXY", "X008", "Tropical Paradise", "#00FF7F", "#FF4500", "JohnDoe", "2025-01-25 11:30:00", "Admin", "2025-02-22 12:30:00"]
      ]
    }, null, 2);
  });

  // Menu item event listeners - close dropdown on click
  document.querySelectorAll('.nav-dropdown-item').forEach(item => {
    item.addEventListener('click', () => {
      const dropdown = item.closest('.nav-item');
      if (dropdown) {
        dropdown.classList.add('menu-closed');
        setTimeout(() => dropdown.classList.remove('menu-closed'), 100);
      }
    });
  });
  
  const menuMapping = [
    ['menu-users', USERS_JSON],
    ['menu-audit-log', AUDITLOG_JSON],
    ['menu-all-companies', ALL_COMPANIES_JSON],
    ['menu-company-types', COMPANY_TYPES_JSON],
    ['menu-all-products', ALL_PRODUCTS_JSON],
    ['menu-product-category', PRODUCT_CATEGORY_JSON],
    ['menu-product-families', PRODUCT_FAMILIES_JSON],
    ['menu-product-species', PRODUCT_SPECIES_JSON],
    ['menu-product-brands', PRODUCT_BRANDS_JSON],
    ['menu-product-catalog', PRODUCT_CATALOG_JSON],
    ['menu-product-catalog-conversions', CATALOG_PRODUCT_CONVERSIONS_JSON],
    ['menu-all-pricelists', ALL_PRICELISTS_JSON],
    ['menu-pricelist-products', PRICELIST_PRODUCTS_JSON],
    ['menu-pricelist-partner', PRICELIST_PARTNER_JSON],
    ['menu-inventory', STOCK_INVENTORY_JSON],
    ['menu-inventory-detail', STOCK_INVENTORY_DETAIL_JSON],
    ['menu-historic-inventory', STOCK_HISTORIC_INVENTORY_JSON],
    ['menu-historic-inventory-detail', STOCK_HISTORIC_INVENTORY_DETAIL_JSON],
    ['menu-wharehouses', STOCK_WAREHOUSE_JSON],
    ['menu-imports', STOCK_IMPORT_JSON],
    ['menu-imports-details', STOCK_IMPORTS_DETAILS_JSON],
    ['menu-imports-types', STOCK_IMPORTS_TYPES_JSON],
    ['menu-imports-states', STOCK_IMPORTS_STATES_JSON],
    ['menu-imports-detail-states', STOCK_IMPORTS_STATES_DETAILS_JSON],
    ['menu-data-management', ADMIN_DATA_MANAGEMENT_JSON],
    ['menu-distributor', DISTRIBUTOR_JSON],
    ['menu-all-stocks', ALL_STOCKS_JSON],
    ['menu-text-options', TEXT_OPTIONS_JSON],
    ['menu-color-options', COLOR_OPTIONS_JSON],
    ['menu-menus', MENUS_JSON],
    ['menu-roles', ROLES_JSON],
    ['menu-actors', ACTORS_JSON],
    ['menu-permissions', PERMISSIONS_JSON],
    ['superadmin-text-options', TEXT_OPTIONS_JSON],
    ['superadmin-color-options', COLOR_OPTIONS_JSON],
    ['superadmin-users-group', USERS_JSON],
    ['superadmin-users', USERS_JSON],
    ['superadmin-roles', ROLES_JSON],
    ['superadmin-actors', ACTORS_JSON],
    ['superadmin-permissions', PERMISSIONS_JSON],
    ['superadmin-menus', MENUS_JSON],
    ['superadmin-lessons-group', INTERFACE_CLASS_JSON],
    ['superadmin-interface-class', INTERFACE_CLASS_JSON],
    ['superadmin-interface-class-action', INTERFACE_CLASS_ACTION_JSON],
    ['superadmin-interface-class-action-user', INTERFACE_CLASS_ACTION_USER_JSON],
    ['superadmin-interface-class-user', INTERFACE_CLASS_USER_JSON]
  ];
  const ALL_ENTITY_JSONS = [
    PRODUCTS_JSON, CATEGORIES_JSON, STOCKS_JSON, PRICELISTS_JSON,
    USERS_JSON, AUDITLOG_JSON, COMPANY_TYPES_JSON, ALL_STOCKS_JSON,
    DISTRIBUTOR_JSON, ADMIN_DATA_MANAGEMENT_JSON, USER_PREFERENCES_JSON,
    STOCK_IMPORTS_STATES_DETAILS_JSON, STOCK_IMPORTS_STATES_JSON,
    STOCK_IMPORTS_TYPES_JSON, STOCK_IMPORTS_DETAILS_JSON, STOCK_IMPORT_JSON,
    STOCK_WAREHOUSE_JSON, STOCK_HISTORIC_INVENTORY_DETAIL_JSON,
    STOCK_HISTORIC_INVENTORY_JSON, STOCK_INVENTORY_DETAIL_JSON,
    STOCK_INVENTORY_JSON, CATALOG_PRODUCT_CONVERSIONS_JSON,
    PRODUCT_CATALOG_JSON, PRICELIST_PARTNER_JSON, PRICELIST_PRODUCTS_JSON,
    ALL_PRICELISTS_JSON, PRODUCT_BRANDS_JSON, PRODUCT_SPECIES_JSON,
    PRODUCT_FAMILIES_JSON, PRODUCT_CATEGORY_JSON, ALL_PRODUCTS_JSON,
    ALL_COMPANIES_JSON,
    TEXT_OPTIONS_JSON, COLOR_OPTIONS_JSON,
    MENUS_JSON,
    ROLES_JSON, ACTORS_JSON, PERMISSIONS_JSON,
    INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON,
    INTERFACE_CLASS_ACTION_USER_JSON, INTERFACE_CLASS_USER_JSON,
    FEEDBACK_JSON
  ];
  ALL_ENTITY_JSONS.forEach(json => {
    if (json && json.name) {
      all_entities[json.name] = json;
    }
  });

  menuMapping.forEach(([testId, jsonData]) => {
    const menuItem = document.querySelector('[data-testid="' + testId + '"]');
    menuItem?.addEventListener('click', (e) => {
      e.preventDefault();
      loadRelationFromEntity(jsonData);
    });
  });

  var rbacAdminBtn = document.querySelector('[data-testid="menu-rbac-admin"]');
  if (rbacAdminBtn) {
    rbacAdminBtn.addEventListener('click', function(e) {
      e.preventDefault();
      showRbacAdminDialog();
    });
  }

  var feedbackAdminBtn = document.querySelector('[data-testid="superadmin-feedback"]');
  if (feedbackAdminBtn) {
    feedbackAdminBtn.addEventListener('click', function(e) {
      e.preventDefault();
      showFeedbackManager();
    });
  }

  rbacEnforceMenuVisibility(document.querySelector('.main-nav-menu'));
  rbacEnforceMenuVisibility(document.querySelector('.superadmin-nav-menu'));

  var schemaNavContainer = document.querySelector('[data-testid="schema-nav-menu"]');
  if (schemaNavContainer) {
    schemaNavContainer.style.display = 'none';
    schemaNavContainer._lazyInitDone = false;
    schemaNavContainer._lazyInitPromise = null;
    schemaNavContainer._lazyInit = function() {
      if (schemaNavContainer._lazyInitDone) return Promise.resolve();
      if (schemaNavContainer._lazyInitPromise) return schemaNavContainer._lazyInitPromise;
      schemaNavContainer._lazyInitPromise = import('./schema/schema-registry.js').then(function(mod) {
        mod.ALL_SCHEMA_ENTITIES.forEach(function(entity) {
          if (entity && entity.name && !all_entities[entity.name]) {
            all_entities[entity.name] = entity;
          }
        });
        return renderSchemaNav(schemaNavContainer, {
          loadRelation: loadRelationFromEntity,
          getLang: function() { return localStorage.getItem('relation_lang') || 'en'; }
        });
      }).then(function() {
        schemaNavContainer._lazyInitDone = true;
      }).catch(function(err) {
        console.error('[schema-nav] Lazy init failed:', err);
        schemaNavContainer._lazyInitPromise = null;
      });
      return schemaNavContainer._lazyInitPromise;
    };
  }

  ALL_CDM_ENTITIES.forEach(function(entity) {
    if (entity && entity.name && !all_entities[entity.name]) {
      all_entities[entity.name] = entity;
    }
  });
  initCdmMenu(loadRelationFromEntity);

  const _urlParams = new URLSearchParams(window.location.search);
  const _qaKind = _urlParams.get('qa');
  if (_qaKind === 'text') {
    try {
      const _qaData = JSON.parse(JSON.stringify(QA_TEXT_RELATION));
      createMainRelationInstance(_qaData);
      try { window.__qaRelation = _qaData; } catch (_) {}
      const _qaView = (_urlParams.get('view') || '').toLowerCase();
      if (_qaView) {
        setTimeout(() => {
          try {
            const _btns = document.querySelectorAll('.view-tab[data-view]');
            for (const _b of _btns) {
              const _v = (_b.getAttribute('data-view') || '').toLowerCase();
              if (_v === _qaView) { _b.click(); break; }
            }
          } catch (_) {}
        }, 200);
      }
      const _ld = document.getElementById('relation-loading-indicator');
      if (_ld) _ld.remove();
      return;
    } catch (e) {
      console.error('[QA] Failed to load qa=text relation:', e);
    }
  }
  const _openTabToken = _urlParams.get('open_tab_token');
  if (_openTabToken) {
    let _tabJson = sessionStorage.getItem(_openTabToken) || localStorage.getItem(_openTabToken);
    if (_tabJson) {
      try {
        sessionStorage.removeItem(_openTabToken);
        localStorage.removeItem(_openTabToken);
        const _tabData = JSON.parse(_tabJson);
        createMainRelationInstance(_tabData);
      } catch (e) {
        console.error('[openRelationInNewTab] Failed to parse tab data:', e);
      }
    }
  } else {
    const _firstNavItem = document.querySelector('.nav-item');
    if (_firstNavItem) {
      const _firstSub = _firstNavItem.querySelector('.nav-dropdown-item');
      if (_firstSub) {
        const _tid = _firstSub.getAttribute('data-testid');
        const _m = menuMapping.find(([id]) => id === _tid);
        if (_m) loadRelationFromEntity(_m[1]);
      }
    }
  }

  const _loadingEl = document.getElementById('relation-loading-indicator');
  if (_loadingEl) _loadingEl.remove();
  
  btnParse?.addEventListener('click', () => {
    const val = textarea.value.trim();
    if (!val) return;
    const result = parseRelation(val);
    
    if (result.success) {
      createMainRelationInstance(result.data);
      // createSecondRelationInstance(result.data);
    } else {
      alert('Parse error: ' + result.error);
    }
  });

  const btnCleanLog = document.querySelector('.btn-clean-log');
  btnCleanLog?.addEventListener('click', () => {
    if (state && state.relation && state.relation.log) {
      state.relation.log = [];
      showToast(t('relation.toast.log_cleaned') || 'Log cleaned', 'info');
    }
  });

  const btnNewRelation = document.querySelector('.btn-new-relation');
  btnNewRelation?.addEventListener('click', () => {
    const newRel = {
      pot: 'relation',
      guid: '',
      name: '',
      columns: { id: 'id' },
      rel_options: JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)),
      items: [],
      log: []
    };
    createMainRelationInstance(newRel);
    textarea.value = JSON.stringify(state.relation, null, 2);
  });

  // Create or update the main relation instance
  function updateRelationTitleH2() {
    const h2 = document.getElementById('relation-title-h2');
    if (!state || !state.relation) {
      if (h2) h2.style.display = 'none';
      return;
    }
    const rel = state.relation;
    let titleText = '';
    if (rel.title && typeof rel.title === 'object') {
      const lang = window.currentLang || 'pt';
      titleText = rel.title[lang] || rel.title['en'] || rel.title['pt'] || '';
    }
    if (!titleText && rel.name) {
      titleText = rel.name;
    }
    if (!titleText) {
      if (h2) h2.style.display = 'none';
      return;
    }
    if (h2) {
      h2.textContent = titleText;
      h2.style.display = '';
    } else {
      const mainContainer = document.querySelector('.relation-main-instance');
      if (mainContainer) {
        const newH2 = document.createElement('h2');
        newH2.id = 'relation-title-h2';
        newH2.className = 'relation-title-h2';
        newH2.textContent = titleText;
        newH2.style.cssText = 'margin: 0 0 1rem 0; font-size: 1.5rem; font-weight: 600; color: var(--foreground);';
        mainContainer.parentNode.insertBefore(newH2, mainContainer);
      }
    }
  }

  function createMainRelationInstance(relationData) {
    const mainContainer = document.querySelector('.relation-main-instance');
    if (!mainContainer) return;
    
    const oldUid = mainContainer.dataset.relationUid;
    if (oldUid) {
      relationInstances.delete(oldUid);
      unregisterRelation(oldUid);
    }
    mainContainer.innerHTML = '';
    
    const clonedData = JSON.parse(JSON.stringify(relationData));
    
    const mainState = initRelationInstance(mainContainer, clonedData, { showJsonEditor: false, isNested: false });
    
    mainContainer.dataset.relationUid = mainState.uid;
    
    Object.assign(state, mainState);
    
    const name = mainState.relation && mainState.relation.name;
    if (name) {
      all_entities[name] = mainState.relation;
    }

    updateRelationTitleH2();
  }
  
  // Create a second relation instance at the bottom of the body
  function createSecondRelationInstance(relationData) {
    // Remove existing second instance if present
    const existingSecond = document.querySelector('.relation-second-instance');
    if (existingSecond) {
      // Unregister the old instance
      const oldUid = existingSecond.dataset.relationUid;
      if (oldUid) {
        relationInstances.delete(oldUid);
        unregisterRelation(oldUid);
      }
      existingSecond.remove();
    }
    
    // Create new container at bottom of body
    const secondContainer = document.createElement('div');
    secondContainer.className = 'relation relation-second-instance';
    secondContainer.style.cssText = 'width: 100%; margin-top: 2rem; padding: 1rem; background: var(--card); border-radius: var(--radius);';
    document.body.appendChild(secondContainer);
    
    // Deep clone the relation data to avoid shared state
    const clonedData = JSON.parse(JSON.stringify(relationData));
    
    // Initialize the second instance
    const secondState = initRelationInstance(secondContainer, clonedData, { showJsonEditor: false, isNested: false });
    
    // Store uid for cleanup
    secondContainer.dataset.relationUid = secondState.uid;
  }
  
  // Pivot table events
  el('.btn-add-pivot-value')?.addEventListener('click', () => {
    if (getPivotConfig(state).values.length < 4) {
      getPivotConfig(state).values.push({ column: null, aggregation: 'count' });
      renderPivotValuesConfig();
    }
  });
  
  el('.btn-generate-pivot')?.addEventListener('click', () => generatePivotTable());
  
  // Correlation events
  el('.btn-calculate-corr')?.addEventListener('click', () => calculateCorrelation());


  const btnLoadComparison = document.querySelector('.btn-load-model-comparison');
  if (btnLoadComparison) {
    let comparisonCache = null;
    let comparisonLangCache = null;
    function resetComparisonState() {
      const resultDiv = document.querySelector('.ai-model-comparison-result');
      if (resultDiv) resultDiv.innerHTML = '';
      comparisonCache = null;
      comparisonLangCache = null;
      btnLoadComparison.textContent = t('relation.ai.load_model_comparison');
      btnLoadComparison.dataset.i18n = 'relation.ai.load_model_comparison';
    }
    window.addEventListener('languageChanged', resetComparisonState);
    btnLoadComparison.addEventListener('click', async () => {
      const resultDiv = document.querySelector('.ai-model-comparison-result');
      if (!resultDiv) return;
      const currentLang = window.currentLang || 'pt';
      if (comparisonCache && comparisonLangCache === currentLang) {
        resultDiv.innerHTML = comparisonCache;
        btnLoadComparison.textContent = t('relation.ai.refresh_comparison');
        btnLoadComparison.dataset.i18n = 'relation.ai.refresh_comparison';
        return;
      }
      const modelSelect = document.querySelector('.ai-model-select');
      const models = [];
      if (modelSelect) {
        const optgroups = modelSelect.querySelectorAll('optgroup');
        optgroups.forEach(og => {
          og.querySelectorAll('option').forEach(opt => {
            models.push({ id: opt.value, name: opt.textContent, company: og.label });
          });
        });
      }
      if (models.length === 0) {
        models.push({ id: 'gpt-4.1-mini', name: 'GPT-4.1 Mini', company: 'OpenAI' });
      }
      const useModel = modelSelect ? modelSelect.value : 'gpt-4.1-mini';
      btnLoadComparison.disabled = true;
      btnLoadComparison.textContent = t('relation.ai.loading_comparison');
      resultDiv.innerHTML = '<div class="ai-comparison-loading"><div class="spinner-small"></div> <span>' + t('relation.ai.loading_comparison') + '</span></div>';
      try {
        const resp = await fetch('/api/ai/compare-models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ models, language: currentLang, useModel })
        });
        const data = await resp.json();
        if (data.error) throw new Error(data.error);
        const safeHtml = (data.html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/on\w+\s*=/gi, '');
        resultDiv.innerHTML = '<div class="ai-comparison-content">' + safeHtml + '</div>';
        comparisonCache = resultDiv.innerHTML;
        comparisonLangCache = currentLang;
        btnLoadComparison.textContent = t('relation.ai.refresh_comparison');
        btnLoadComparison.dataset.i18n = 'relation.ai.refresh_comparison';
      } catch (err) {
        resultDiv.innerHTML = '<p class="ai-comparison-error">' + t('relation.ai.comparison_error') + '</p>';
        btnLoadComparison.textContent = t('relation.ai.load_model_comparison');
        btnLoadComparison.dataset.i18n = 'relation.ai.load_model_comparison';
      }
      btnLoadComparison.disabled = false;
    });
  }

  el('.btn-corr-all')?.addEventListener('click', () => analyzeAllPairs());
  
  // Diagram events
  el('.btn-run-clustering')?.addEventListener('click', () => runClustering());
  el('.btn-clusters-as-column')?.addEventListener('click', () => addClustersAsColumn());
  
  // AI events
  btnAiAsk?.addEventListener('click', () => {
    const question = aiQuestion?.value.trim();
    if (question) {
      askAI(question);
    }
  });
  
  aiQuestion?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      const question = aiQuestion.value.trim();
      if (question) {
        askAI(question);
      }
    }
  });
  
  // Resize handle functionality
  setupResizeHandle();
  
  // Voice input button
  const btnVoice = document.querySelector('.btn-ai-voice');
  let recognition = null;
  
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      aiQuestion.value = transcript;
      btnVoice.classList.remove('recording');
      btnVoice.querySelector('svg').style.color = '';
    };
    
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      btnVoice.classList.remove('recording');
      btnVoice.querySelector('svg').style.color = '';
      if (event.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone access to use voice input.');
      }
    };
    
    recognition.onend = () => {
      btnVoice.classList.remove('recording');
      btnVoice.querySelector('svg').style.color = '';
    };
    
    btnVoice?.addEventListener('click', () => {
      if (btnVoice.classList.contains('recording')) {
        recognition.stop();
      } else {
        const langSelect = el('.voice-language');
        recognition.lang = langSelect?.value || 'en-US';
        btnVoice.classList.add('recording');
        btnVoice.querySelector('svg').style.color = '#ef4444';
        recognition.start();
      }
    });
  } else {
    // Browser doesn't support speech recognition
    btnVoice?.addEventListener('click', () => {
      alert('Voice input is not supported in this browser. Please use Chrome or Edge.');
    });
  }
  } catch (e) {
    console.error('[RelationBuilder] init() error:', e);
  }
}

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
