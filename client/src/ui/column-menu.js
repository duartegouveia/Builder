import { columnImpact } from '../core/column-impact.js';
import { state, getUiState, getSelectedRows, setSelectedRows, getSortCriteria, setSortCriteria, getFilters, setFilters, getFormatting, setFormatting, getGroupByColumns, setGroupByColumns, getGroupBySelectedValues, setGroupBySelectedValues, getSelectedColumns, setSelectedColumns, getPivotConfig, setPivotConfig, getDiagramNodes, setDiagramNodes, getFilteredIndices, setFilteredIndices, getSortedIndices, setSortedIndices, getQuickSearchText, getColumnsVisible, setColumnsVisible, getBinning, setBinning, getBinningConfig, setBinningConfig, setCurrentPage, setExpandedGroups } from '../core/state.js';
import { COLOR_PALETTES, DEFAULT_REL_OPTIONS } from '../core/constants.js';
import { escapeHtml, getWcagContrastRatio, getContrastTextColor, computeQuartile, logOperation } from '../core/utils.js';
import { generateCategoricalHistogramSVG, generateFrequencyTableHTML, generateBooleanHistogramSVG, generateBooleanFrequencyTableHTML, generateStatsExplanationsHTML, downloadBoxPlotImage, generateBoxPlotSVG, generateSkewnessSVG, generateKurtosisSVG, generateDateTimeBoxPlotSVG } from './charts.js';
import { deriveHierarchyAscendants, deriveHierarchyDescendants, deriveHierarchyPath } from '../core/hierarchy.js';

/** @type {Object} Dependency injection container for external functions provided by relation-builder */
let _deps = {};
let _closeActiveColumnMenu = null;
let _columnMenuSequence = 0;

/**
 * Registers external dependencies used throughout the column menu module.
 * Uses the dependency injection pattern to decouple this module from relation-builder.
 * All injected functions are accessed via local proxy functions (t, tf, el, renderTable, etc.).
 * @param {Object} deps - Object containing function references (t, tf, el, renderTable, showToast, calculateStatistics, applyFilters, applySorting, getAtt, getAttI18nTitle, getI18nText, getColumnOptions, translateKind, isColumnVisible, getColumnWidth, insertColumnAfterInVisible, shouldShowHierarchy, showSortPanelDialog, getMultiBaseType, isLongPressJustTriggered)
 */
export function setColumnMenuDeps(deps) {
  _deps = deps;
}

/** @param {string} key - Translation key. @returns {string} Translated string or key as fallback. */
function t(key) { return _deps.t ? _deps.t(key) : key; }
/** @param {string} key - Translation key with variable placeholders. @param {Object} vars - Variables to interpolate. @returns {string} Translated string with variables substituted. */
function tf(key, vars) { return _deps.tf ? _deps.tf(key, vars) : key; }
/** @param {string} selector - CSS selector. @param {Object} st - Relation state. @returns {Element|null} Scoped DOM element. */
function el(selector, st) { return _deps.el ? _deps.el(selector, st) : null; }
/** @param {Object} st - Relation state to re-render. */
function renderTable(st) { if (_deps.renderTable) _deps.renderTable(st); }
/** @param {string} msg - Toast message. @param {string} type - Toast type ('success'|'info'|'warning'|'error'). */
function showToast(msg, type) { if (_deps.showToast) _deps.showToast(msg, type); }
/** @param {number} colIdx - Column index. @param {Object} st - Relation state. @returns {Object} Statistics object for the column. */
function calculateStatistics(colIdx, st) { return _deps.calculateStatistics ? _deps.calculateStatistics(colIdx, st) : {}; }
/** @param {Object} st - Relation state; recomputes filtered indices from current filters. */
function applyFilters(st) { if (_deps.applyFilters) _deps.applyFilters(st); }
/** @param {Object} st - Relation state; recomputes sorted indices from current sort criteria. */
function applySorting(st) { if (_deps.applySorting) _deps.applySorting(st); }
/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {Object|null} Attribute config object for the column. */
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {string} Internationalized column title. */
function getAttI18nTitle(st, colIdx) { return _deps.getAttI18nTitle ? _deps.getAttI18nTitle(st, colIdx) : (st.columnNames ? st.columnNames[colIdx] : ''); }
/** @param {*} value - Value containing i18n variants. @param {string} lang - Language code. @returns {*} Localized text or original value. */
function getI18nText(value, lang) { return _deps.getI18nText ? _deps.getI18nText(value, lang) : value; }
/** @param {Object} st - Relation state. @param {string} colName - Column name. @returns {Object} Column options map (key→display HTML). */
function getColumnOptions(st, colName) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {}; }
/** @param {string} kind - Attribute kind identifier. @returns {string} Translated kind name in the current language. */
function translateKind(kind) { return _deps.translateKind ? _deps.translateKind(kind) : kind; }
/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {boolean} Whether the column is visible. */
function isColumnVisible(st, colIdx) { return _deps.isColumnVisible ? _deps.isColumnVisible(st, colIdx) : true; }
/** @param {Object} st - Relation state. @param {number} colIdx - Column index. @returns {number} Column width in pixels (0 = auto). */
function getColumnWidth(st, colIdx) { return _deps.getColumnWidth ? _deps.getColumnWidth(st, colIdx) : 0; }
/** @param {Object} st - Relation state. @param {string} src - Source column name. @param {string} newCol - New column name to insert after src. */
function insertColumnAfterInVisible(st, src, newCol) { if (_deps.insertColumnAfterInVisible) _deps.insertColumnAfterInVisible(st, src, newCol); }
/** @param {Object} st - Relation state. @returns {boolean} Whether hierarchy display is enabled. */
function shouldShowHierarchy(st) { return _deps.shouldShowHierarchy ? _deps.shouldShowHierarchy(st) : false; }
/** @param {Object} st - Relation state; opens the multi-column sort panel dialog. */
function showSortPanelDialog(st) { if (_deps.showSortPanelDialog) _deps.showSortPanelDialog(st); }
/** @param {string} type - Column type, possibly a multi-kind variant. @returns {string} The base type for multi-kind columns. */
function getMultiBaseType(type) { return _deps.getMultiBaseType ? _deps.getMultiBaseType(type) : type; }
/** @returns {boolean} Whether a touch long-press event just fired (prevents menu from closing on touch release). */
function isLongPressJustTriggered() { return _deps.isLongPressJustTriggered ? _deps.isLongPressJustTriggered() : false; }


/**
 * Adjusts a floating menu's position to ensure it stays within the viewport.
 * Checks all four edges (right, bottom, left, top) and repositions with a 10px margin.
 * Pattern: Boundary-clamping for absolutely-positioned popup menus.
 * @param {HTMLElement} menu - The menu DOM element with inline left/top styles.
 */
export function adjustMenuPosition(menu) {
  const margin = 8;
  const rect = menu.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const maxWidth = Math.max(0, viewportWidth - margin * 2);
  const maxHeight = Math.max(0, viewportHeight - margin * 2);
  menu.style.maxWidth = `${maxWidth}px`;
  menu.style.maxHeight = `${maxHeight}px`;
  menu.style.overflowY = 'auto';
  menu.style.overflowX = 'hidden';

  const width = Math.min(rect.width || menu.offsetWidth || 200, maxWidth);
  const height = Math.min(rect.height || menu.offsetHeight || 0, maxHeight);
  const requestedLeft = Number.parseFloat(menu.style.left);
  const requestedTop = Number.parseFloat(menu.style.top);
  const left = Number.isFinite(requestedLeft) ? requestedLeft : rect.left;
  const top = Number.isFinite(requestedTop) ? requestedTop : rect.top;
  menu.style.left = `${Math.max(margin, Math.min(left, viewportWidth - width - margin))}px`;
  menu.style.top = `${Math.max(margin, Math.min(top, viewportHeight - height - margin))}px`;
}

/**
 * Estimates the number of syllables in an English word using regex heuristics.
 * Used by Flesch Reading Ease and Flesch-Kincaid readability score calculations.
 * Pattern: Regex-based syllable counting (strips silent-e, counts vowel groups).
 * Note: This is an approximation; non-English words may produce inaccurate results.
 * @param {string} word - The word to count syllables for.
 * @returns {number} Estimated syllable count (minimum 1).
 */
export function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 2) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const matches = word.match(/[aeiouy]{1,2}/g);
  return matches ? matches.length : 1;
}

/**
 * Creates and displays the column context menu at the specified coordinates.
 * Renders an accordion-based menu with sections for: Sort, Filter (values, comparison, top-N,
 * outliers, null/not-null), Binning (equal width/freq, Sturges, Scott, color binning,
 * row number, rank, dense rank), Group By, Relation (Cartesian product), Column operations
 * (show/hide, select, derive date/time/float/text/hierarchy columns, remove), and Formatting
 * (data bars, color scale, icon sets). Each section conditionally renders based on column type
 * and rel_options flags. Handles inline action buttons for top-N, outlier, and binning inputs
 * directly within the menu via delegated click handler. Closes on outside click.
 * @param {number} colIdx - Zero-based column index.
 * @param {number} x - Horizontal pixel position for the menu.
 * @param {number} y - Vertical pixel position for the menu.
 * @param {Object} [st=state] - Relation state object.
 */
export function showColumnMenu(colIdx, x, y, st = state, trigger = null) {
  closeAllMenus();
  
  const menu = document.createElement('div');
  menu.className = 'column-menu';
  menu.id = `column-menu-${++_columnMenuSequence}`;
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', tf('relation.colmenu.options_for', { column: st.columnNames[colIdx] }));
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  
  const type = st.columnTypes[colIdx];
  const name = st.columnNames[colIdx];
  
  const isGrouped = getGroupByColumns(st).includes(colIdx);
  const isSelected = getSelectedColumns(st).has(colIdx);
  
  menu.innerHTML = `
    <div class="column-menu-header">${name} (${type})</div>
    <div class="column-menu-accordion">
      <div class="accordion-section" data-section="sort">
        <div class="accordion-header">${t('relation.colmenu.sort')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          <button class="column-menu-item" data-action="sort-clear">${t('relation.colmenu.sort_clear')}</button>
          <button class="column-menu-item" data-action="sort-asc">${t('relation.colmenu.sort_asc')}</button>
          <button class="column-menu-item" data-action="sort-desc">${t('relation.colmenu.sort_desc')}</button>
          <button class="column-menu-item" data-action="sort-panel">${t('relation.colmenu.sort_panel')}</button>
        </div>
      </div>
      <div class="accordion-section" data-section="filter">
        <div class="accordion-header">${t('relation.colmenu.filter')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          <button class="column-menu-item" data-action="filter-clear">${t('relation.colmenu.filter_clear')}</button>
          <button class="column-menu-item" data-action="filter-null">${t('relation.colmenu.only_null')}</button>
          <button class="column-menu-item" data-action="filter-not-null">${t('relation.colmenu.not_null')}</button>
          <button class="column-menu-item" data-action="filter-values">${t('relation.colmenu.filter_values')}</button>
          ${(type === 'string' || type === 'textarea') && st.rel_options.show_filter_criteria ? `
            <button class="column-menu-item" data-action="filter-text-criteria">${t('relation.colmenu.filter_criteria')}</button>
          ` : ''}
          ${(type === 'int' || type === 'float' || type === 'range' || type === 'number' || type === 'date' || type === 'datetime' || type === 'time') && st.rel_options.show_filter_comparison ? `
            <button class="column-menu-item" data-action="filter-comparison">${t('relation.colmenu.filter_comparison')}</button>
          ` : ''}
          ${(type === 'int' || type === 'float' || type === 'range' || type === 'number' || type === 'date' || type === 'datetime' || type === 'time') && st.rel_options.show_filter_topn ? `
            <div class="column-menu-item-inline" data-testid="filter-topn-row">
              <select class="filter-position-select" data-testid="select-filter-position">
                <option value="top">${t('relation.colmenu.top')}</option>
                <option value="middle">${t('relation.colmenu.middle')}</option>
                <option value="bottom">${t('relation.colmenu.bottom')}</option>
              </select>
              <input type="number" class="filter-n-input" value="10" min="1" step="1" data-testid="input-filter-n">
              <button class="btn-apply-filter" data-action="apply-topn" data-testid="button-apply-topn">${t('relation.common.apply')}</button>
            </div>
            <div class="column-menu-item-inline" data-testid="filter-topn-percent-row">
              <select class="filter-position-select filter-position-pct" data-testid="select-filter-position-pct">
                <option value="top">${t('relation.colmenu.top')}</option>
                <option value="middle">${t('relation.colmenu.middle')}</option>
                <option value="bottom">${t('relation.colmenu.bottom')}</option>
              </select>
              <input type="number" class="filter-n-input filter-pct-input" value="10" min="1" max="100" step="1" data-testid="input-filter-pct">
              <span class="pct-symbol">%</span>
              <button class="btn-apply-filter" data-action="apply-topn-pct" data-testid="button-apply-topn-pct">${t('relation.common.apply')}</button>
            </div>
          ` : ''}
          ${(type === 'int' || type === 'float' || type === 'range') && st.rel_options.show_filter_outliers ? `
            <div class="column-menu-item-inline outliers-row" data-testid="filter-outliers-row">
              <span class="filter-label">${t('relation.colmenu.outliers')}</span>
              <select class="filter-outlier-method" data-testid="select-outlier-method">
                <option value="iqr">IQR</option>
                <option value="std">${t('relation.colmenu.std_dev')}</option>
              </select>
              <span class="filter-mult-symbol">×</span>
              <input type="number" class="filter-mult-input" value="1.5" min="0.1" step="0.1" data-testid="input-outlier-mult">
              <span class="filter-arrow-symbol">→</span>
              <select class="filter-outlier-mode" data-testid="select-outlier-mode">
                <option value="keep">${t('relation.colmenu.choose_outliers')}</option>
                <option value="remove">${t('relation.colmenu.choose_not_outliers')}</option>
              </select>
              <button class="btn-apply-filter" data-action="apply-outliers" data-testid="button-apply-outliers">${t('relation.common.apply')}</button>
            </div>
          ` : ''}
        </div>
      </div>
      ${st.rel_options.show_groupby ? `
      <div class="accordion-section" data-section="group">
        <div class="accordion-header">${t('relation.colmenu.group_by')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          ${type === 'id' ? `
          <button class="column-menu-item disabled" disabled title="${t('relation.colmenu.group_not_id')}">${t('relation.colmenu.group_this')}</button>
          ` : `
          <button class="column-menu-item ${isGrouped ? 'active' : ''}" data-action="toggle-group">${isGrouped ? t('relation.colmenu.grouped') : t('relation.colmenu.group_this')}</button>
          `}
          <button class="column-menu-item" data-action="group-all">${t('relation.colmenu.group_all')}</button>
          <button class="column-menu-item" data-action="clear-groups">${t('relation.colmenu.clear_groups')}</button>
        </div>
      </div>
      ` : ''}
      <div class="accordion-section" data-section="binning">
        <div class="accordion-header">${t('relation.colmenu.binning_header')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          ${st.rel_options.kind_specific !== false && (type === 'int' || type === 'float' || type === 'range') && st.rel_options.show_binning ? `
          <div class="column-menu-item-inline binning-row" data-testid="binning-row">
            <span class="filter-label">${t('relation.colmenu.bins_label')}</span>
            <input type="number" class="filter-n-input binning-count-input" value="5" min="2" max="50" step="1" data-testid="input-binning-count">
            <select class="filter-position-select binning-method-select" data-testid="select-binning-method">
              <option value="equal_width">${t('relation.colmenu.equal_width')}</option>
              <option value="equal_freq">${t('relation.colmenu.equal_freq')}</option>
              <option value="sturges">Sturges</option>
              <option value="scott">Scott</option>
            </select>
            <button class="btn-info-small" data-action="binning-help" data-testid="button-binning-help" title="${t('relation.colmenu.learn_binning')}">ⓘ</button>
          </div>
          <div class="column-menu-item-inline">
            <button class="btn-apply-filter" data-action="apply-binning" data-testid="button-apply-binning">${t('relation.colmenu.create_bin')}</button>
          </div>
          ` : ''}
          <div class="column-menu-separator"></div>
          <button class="column-menu-item" data-action="row-number">${t('relation.colmenu.row_number')}</button>
          <button class="column-menu-item" data-action="rank">${t('relation.colmenu.rank')}</button>
          <button class="column-menu-item" data-action="dense-rank">${t('relation.colmenu.dense_rank')}</button>
          <div class="column-menu-separator"></div>
          <div class="column-menu-item-inline">
            <button class="btn-apply-filter color-binning-btn" data-action="apply-color-binning" data-testid="button-apply-color-binning" data-col="${colIdx}">${t('relation.colmenu.create_from_colors')}</button>
          </div>
          <div class="binning-note">${t('relation.colmenu.binning_note')}</div>
        </div>
      </div>
      ${st.rel_options.kind_specific !== false && type === 'relation' && st.rel_options.show_cartesian_product ? `
      <div class="accordion-section" data-section="relation">
        <div class="accordion-header">${t('relation.colmenu.relation_section')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          <button class="column-menu-item" data-action="expand-relation-this">${t('relation.colmenu.cartesian_this')}</button>
          <button class="column-menu-item" data-action="expand-relation">${t('relation.colmenu.cartesian_all')}</button>
        </div>
      </div>
      ` : ''}
      <div class="accordion-section" data-section="column">
        <div class="accordion-header">${t('relation.colmenu.column_section')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          <button class="column-menu-item" data-action="show-hide-columns">${t('relation.colmenu.show_hide')}</button>
          <button class="column-menu-item" data-action="hide-column">${t('relation.colmenu.hide_column')}</button>
          <button class="column-menu-item ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}" data-action="hide-selected-cols" ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}>${t('relation.colmenu.hide_selected')} (${getSelectedColumns(st).size})</button>
          <div class="column-menu-separator"></div>
          <button class="column-menu-item ${isSelected ? 'active' : ''}" data-action="toggle-select-col">${isSelected ? t('relation.colmenu.selected') : t('relation.colmenu.select_column')}</button>
          <button class="column-menu-item" data-action="select-all-cols">${t('relation.colmenu.select_all_cols')}</button>
          <button class="column-menu-item ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}" data-action="group-selected-cols" ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}>${t('relation.colmenu.group_selected')}</button>
          <button class="column-menu-item ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}" data-action="clear-col-selection" ${getSelectedColumns(st).size > 0 ? '' : 'disabled'}>${t('relation.colmenu.clear_selection')}</button>
          ${st.rel_options.kind_specific !== false && (type === 'date' || type === 'datetime') && st.rel_options.show_derived_columns ? `
          <div class="column-menu-separator"></div>
          <div class="column-menu-sublabel">${t('relation.colmenu.derived_date')}</div>
          <button class="column-menu-item" data-action="derive-year">${t('relation.colmenu.extract_year')} → ${name}_year</button>
          <button class="column-menu-item" data-action="derive-month">${t('relation.colmenu.extract_month')} → ${name}_month</button>
          <button class="column-menu-item" data-action="derive-day">${t('relation.colmenu.extract_day')} → ${name}_day</button>
          <button class="column-menu-item" data-action="derive-dayofweek">${t('relation.colmenu.extract_dayofweek')} → ${name}_dayofweek</button>
          <button class="column-menu-item" data-action="derive-weekofyear">${t('relation.colmenu.extract_weekofyear')} → ${name}_weekofyear</button>
          <button class="column-menu-item" data-action="derive-quarter">${t('relation.colmenu.extract_quarter')} → ${name}_quarter</button>
          <button class="column-menu-item" data-action="derive-semester">${t('relation.colmenu.extract_semester')} → ${name}_semester</button>
          ` : ''}
          ${st.rel_options.kind_specific !== false && (type === 'time' || type === 'datetime') && st.rel_options.show_derived_columns ? `
          <div class="column-menu-separator"></div>
          <div class="column-menu-sublabel">${t('relation.colmenu.derived_time')}</div>
          <button class="column-menu-item" data-action="derive-hour">${t('relation.colmenu.extract_hour')} → ${name}_hour</button>
          <button class="column-menu-item" data-action="derive-minute">${t('relation.colmenu.extract_minute')} → ${name}_minute</button>
          <button class="column-menu-item" data-action="derive-second">${t('relation.colmenu.extract_second')} → ${name}_second</button>
          <button class="column-menu-item" data-action="derive-ampm">${t('relation.colmenu.extract_ampm')} → ${name}_ampm</button>
          <button class="column-menu-item" data-action="derive-hour12">${t('relation.colmenu.extract_hour12')} → ${name}_hour12</button>
          ` : ''}
          ${st.rel_options.kind_specific !== false && (type === 'float' || type === 'range') && st.rel_options.show_derived_columns ? `
          <div class="column-menu-separator"></div>
          <div class="column-menu-sublabel">${t('relation.colmenu.derived_float')}</div>
          <div class="column-menu-item-inline">
            <span class="filter-label">${t('relation.colmenu.round_to')}</span>
            <input type="number" class="filter-n-input derive-round-n" value="2" min="0" max="10" step="1">
            <span class="filter-label">${t('relation.colmenu.decimals')}</span>
            <button class="btn-apply-filter" data-action="derive-round">${t('relation.colmenu.create_btn')}</button>
          </div>
          ` : ''}
          ${st.rel_options.kind_specific !== false && (type === 'string' || type === 'textarea') && st.rel_options.show_derived_columns ? `
          <div class="column-menu-separator"></div>
          <div class="column-menu-sublabel">${t('relation.colmenu.derived_text')}</div>
          <button class="column-menu-item" data-action="derive-length">${t('relation.colmenu.length_chars')} → ${name}_length</button>
          <button class="column-menu-item" data-action="derive-bytes">${t('relation.colmenu.length_bytes')} → ${name}_bytes</button>
          <button class="column-menu-item" data-action="derive-flesch-ease">${t('relation.colmenu.flesch_ease_label')} → ${name}_flesch_ease <span class="info-badge" data-tooltip="${t('relation.colmenu.flesch_reading')}" title="${t('relation.colmenu.flesch_reading')}">ⓘ</span></button>
          <button class="column-menu-item" data-action="derive-flesch-kincaid">${t('relation.colmenu.flesch_kincaid_label')} → ${name}_flesch_kincaid <span class="info-badge" data-tooltip="${t('relation.colmenu.flesch_kincaid')}" title="${t('relation.colmenu.flesch_kincaid')}">ⓘ</span></button>
          ${type === 'textarea' ? `
          <button class="column-menu-item" data-action="derive-sentences">${t('relation.colmenu.sentence_count')} → ${name}_sentences</button>
          ` : ''}
          ` : ''}
          ${st.rel_options.kind_specific !== false && (shouldShowHierarchy(st) && name === st.rel_options.hierarchy_column) && st.rel_options.show_derived_columns ? `
          <div class="column-menu-separator"></div>
          <div class="column-menu-sublabel">${t('relation.colmenu.derived_hierarchy')}</div>
          <button class="column-menu-item" data-action="derive-hierarchy-ascendants">${t('relation.colmenu.ascendants')} → ${name}_ascendants</button>
          <button class="column-menu-item" data-action="derive-hierarchy-descendants">${t('relation.colmenu.descendants')} → ${name}_descendants</button>
          <button class="column-menu-item" data-action="derive-hierarchy-path">${t('relation.colmenu.hierarchy_path')} → ${name}_path</button>
          ` : ''}
          <div class="column-menu-separator"></div>
          <button class="column-menu-item" data-action="remove-column">${t('relation.colmenu.remove_column')}</button>
          <button class="column-menu-item ${getSelectedColumns(st).size > 1 ? '' : 'disabled'}" data-action="remove-selected-cols" ${getSelectedColumns(st).size > 1 ? '' : 'disabled'}>${t('relation.colmenu.remove_selected')} (${getSelectedColumns(st).size})</button>
        </div>
      </div>
      ${st.rel_options.show_formatting ? `
      <div class="accordion-section" data-section="formatting">
        <div class="accordion-header">${t('relation.colmenu.formatting')} <span class="accordion-arrow">▶</span></div>
        <div class="accordion-content">
          <button class="column-menu-item" data-action="format-databar">${t('relation.colmenu.color_bar')}</button>
          <button class="column-menu-item" data-action="format-color-scale">${t('relation.colmenu.color_scale')}</button>
          <button class="column-menu-item" data-action="format-icon-set">${t('relation.colmenu.icon_set')}</button>
          <button class="column-menu-item" data-action="format-active-filter">${t('relation.colmenu.color_results')}</button>
          <button class="column-menu-item" data-action="format-clear">${t('relation.colmenu.clear_formatting')}</button>
        </div>
      </div>
      ` : ''}
    </div>
  `;
  
  document.body.appendChild(menu);

  if (trigger) {
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', menu.id);
  }
  const closeColumnMenu = (restoreFocus = false) => {
    menu.remove();
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-controls');
    }
    if (dismissMenu) document.removeEventListener('click', dismissMenu);
    if (_closeActiveColumnMenu === closeColumnMenu) _closeActiveColumnMenu = null;
    if (restoreFocus && trigger?.isConnected) trigger.focus();
  };
  _closeActiveColumnMenu = closeColumnMenu;

  menu.querySelectorAll('.accordion-header').forEach((header, index) => {
    const section = header.parentElement;
    const content = section.querySelector('.accordion-content');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = header.className;
    button.innerHTML = header.innerHTML;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', `${menu.id}-section-${index}`);
    content.id = `${menu.id}-section-${index}`;
    section.replaceChild(button, header);
  });
  
  // Accordion behavior - only one open at a time
  menu.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', (e) => {
      e.stopPropagation();
      const section = header.parentElement;
      const isOpen = section.classList.contains('open');
      
      // Close all sections
      menu.querySelectorAll('.accordion-section').forEach(s => s.classList.remove('open'));
      
      // Open clicked section if it was closed
      if (!isOpen) {
        section.classList.add('open');
      }
      menu.querySelectorAll('.accordion-header').forEach((button) => {
        button.setAttribute('aria-expanded', String(button.parentElement.classList.contains('open')));
      });
      
      // Adjust position after size change
      requestAnimationFrame(() => adjustMenuPosition(menu));
    });
  });
  
  // Initial position adjustment
  requestAnimationFrame(() => adjustMenuPosition(menu));
  menu.querySelector('.accordion-header')?.focus();

  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeColumnMenu(true);
      return;
    }
    if (e.key === 'Enter' && e.target.matches('button') && !e.target.disabled) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (e.target.matches('input, select, textarea')) return;

    const controls = [...menu.querySelectorAll('.accordion-header, .accordion-content button, .accordion-content input, .accordion-content select, .accordion-content textarea')]
      .filter((control) => {
        const section = control.closest('.accordion-section');
        if (control.disabled || (section && control.closest('.accordion-content') && !section.classList.contains('open'))) return false;
        return control.getAttribute('type') !== 'hidden';
      });
    if (!controls.length) return;
    e.preventDefault();
    const currentIndex = controls.indexOf(document.activeElement);
    const offset = e.key === 'ArrowDown' ? 1 : -1;
    const nextIndex = currentIndex < 0
      ? (offset > 0 ? 0 : controls.length - 1)
      : (currentIndex + offset + controls.length) % controls.length;
    controls[nextIndex].focus();
    controls[nextIndex].scrollIntoView?.({ block: 'nearest' });
  });
  
  // Disable color binning button if < 2 unique colors
  const colorBinBtn = menu.querySelector('.color-binning-btn');
  if (colorBinBtn) {
    const uniqueColors = getColumnUniqueColors(colIdx, st);
    if (uniqueColors.length < 2) {
      colorBinBtn.disabled = true;
      colorBinBtn.classList.add('disabled');
      colorBinBtn.title = t('relation.colmenu.requires_colors');
    } else {
      colorBinBtn.title = tf('relation.colmenu.create_bins_from', {count: uniqueColors.length});
    }
  }
  
  menu.addEventListener('click', (e) => {
    const actionTarget = e.target.closest('[data-action]');
    const action = actionTarget?.dataset.action;
    if (!action) return;
    
    // Handle inline filter actions with input values
    if (action === 'apply-topn') {
      const row = actionTarget.closest('.column-menu-item-inline');
      const position = row.querySelector('.filter-position-select').value;
      const n = parseInt(row.querySelector('.filter-n-input').value) || 10;
      if (n > 0) {
        applyPositionFilter(colIdx, position, n, false, st);
        closeColumnMenu();
        setCurrentPage(st, 1);
        renderTable(st);
        showToast(t('relation.toast.filter_topn'), 'success');
      }
      return;
    }
    if (action === 'apply-topn-pct') {
      const row = actionTarget.closest('.column-menu-item-inline');
      const position = row.querySelector('.filter-position-select').value;
      const pct = parseInt(row.querySelector('.filter-pct-input').value) || 10;
      if (pct > 0 && pct <= 100) {
        applyPositionFilter(colIdx, position, pct, true, st);
        closeColumnMenu();
        setCurrentPage(st, 1);
        renderTable(st);
        showToast(t('relation.toast.filter_percent'), 'success');
      }
      return;
    }
    if (action === 'apply-outliers') {
      const row = actionTarget.closest('.column-menu-item-inline');
      const method = row.querySelector('.filter-outlier-method').value;
      const multiplier = parseFloat(row.querySelector('.filter-mult-input').value) || 1.5;
      const mode = row.querySelector('.filter-outlier-mode').value;
      if (multiplier > 0) {
        applyOutliersFilter(colIdx, method, multiplier, mode, st);
        closeColumnMenu();
        setCurrentPage(st, 1);
        renderTable(st);
        showToast(t('relation.toast.filter_outlier'), 'success');
      }
      return;
    }
    if (action === 'apply-color-binning') {
      applyColorBinning(colIdx, st);
      closeColumnMenu();
      renderTable(st);
      showToast(t('relation.toast.created_from_colors'), 'success');
      return;
    }
    if (action === 'apply-binning') {
      const section = menu.querySelector('[data-section="binning"]');
      const bins = parseInt(section.querySelector('.binning-count-input').value) || 5;
      const method = section.querySelector('.binning-method-select').value;
      if (bins >= 2) {
        applyBinning(colIdx, bins, method, st);
        closeColumnMenu();
        renderTable(st);
        showToast(t('relation.toast.binning_applied'), 'success');
      }
      return;
    }
    if (action === 'binning-help') {
      showBinningHelpDialog();
      return;
    }
    
    handleColumnMenuAction(colIdx, action, st);
    closeColumnMenu();
  });
  
  function dismissMenu(e) {
    // Don't close if this click is from a long press release
    if (isLongPressJustTriggered()) return;
    
    if (!menu.contains(e.target)) {
      closeColumnMenu();
    }
  }
  document.addEventListener('click', dismissMenu);
}

/**
 * Opens a modal dialog for configuring column visibility and ordering.
 * Displays all columns as draggable rows with checkboxes (visible/hidden) and width inputs.
 * Supports drag-and-drop reordering, select all/deselect all, and applies the new
 * columns_visible configuration on confirm. Respects show_id and show_column_kind options.
 * Pattern: Overlay modal with drag-and-drop list reordering.
 * @param {Object} st - Relation state object.
 */
export function showColumnsVisibilityDialog(st) {
  closeAllMenus();
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';
  
  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';
  dialog.style.maxWidth = '640px';
  dialog.style.maxHeight = '85vh';
  
  const currentCV = getColumnsVisible(st);
  const showId = st.rel_options.show_id !== false;
  const showKind = st.rel_options.show_column_kind !== false;
  const lang = window.currentLang || 'pt';
  const allCols = st.columnNames.map((name, idx) => ({
    name,
    type: st.columnTypes[idx],
    idx,
    visible: isColumnVisible(st, idx),
    width: getColumnWidth(st, idx)
  })).filter(col => !(col.type === 'id' && !showId));
  
  const orderedCols = [];
  if (currentCV && Object.keys(currentCV).length > 0) {
    for (const colName of Object.keys(currentCV)) {
      const col = allCols.find(c => c.name === colName);
      if (col) orderedCols.push(col);
    }
    allCols.forEach(col => {
      if (!orderedCols.includes(col)) orderedCols.push(col);
    });
  } else {
    orderedCols.push(...allCols);
  }
  
  /**
   * Returns the display label for a column, preferring the i18n attribute name if available.
   * @param {{idx: number, name: string}} col - Column descriptor with index and name.
   * @returns {string} Localized column label or raw column name as fallback.
   */
  function getColLabel(col) {
    const att = getAtt(st, col.idx);
    if (att && att.name) {
      const label = getI18nText(att.name, lang);
      if (label) return label;
    }
    return col.name;
  }
  
  let listHtml = '';
  orderedCols.forEach((col, displayIdx) => {
    const label = getColLabel(col);
    const kindHtml = showKind ? ` <small>(${translateKind(col.type)})</small>` : '';
    listHtml += `
      <div class="cv-row" draggable="true" data-col-name="${col.name}" data-col-idx="${col.idx}">
        <span class="cv-drag-handle">☰</span>
        <label class="cv-checkbox-label">
          <input type="checkbox" class="cv-checkbox" ${col.visible ? 'checked' : ''} data-col-name="${col.name}">
          <span>${label}${kindHtml}</span>
        </label>
        <input type="number" class="cv-width-input" value="${col.width}" min="0" max="1000" step="10" data-col-name="${col.name}" title="${t('relation.colmenu.width_px')}">
      </div>`;
  });
  
  dialog.innerHTML = `
    <div class="confirm-dialog-content" style="position:relative;">
      <h3>${t('relation.colmenu.show_hide_title')}</h3>
      <button class="btn btn-outline cv-close-btn" style="position:absolute;top:10px;right:10px;padding:2px 8px;font-size:16px;line-height:1;border:none;background:none;cursor:pointer;color:var(--text-secondary);">✕</button>
      <div class="cv-actions-bar">
        <button class="btn btn-sm cv-select-all">${t('relation.colmenu.select_all_btn')}</button>
        <button class="btn btn-sm cv-deselect-all">${t('relation.colmenu.deselect_all_btn')}</button>
      </div>
      <div class="cv-columns-header">
        <span class="cv-header-col">${t('relation.colmenu.cv_column_header')}</span>
        <span class="cv-header-width">${t('relation.colmenu.cv_width_header')}</span>
      </div>
      <div class="cv-columns-list">${listHtml}</div>
    </div>
    <div class="confirm-dialog-buttons">
      <button class="btn btn-outline cv-cancel">${t('relation.common.cancel')}</button>
      <button class="btn btn-primary cv-apply">${t('relation.common.apply')}</button>
    </div>
  `;
  
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
  
  const list = dialog.querySelector('.cv-columns-list');
  let draggedRow = null;
  
  list.querySelectorAll('.cv-row').forEach(row => {
    row.addEventListener('dragstart', (e) => {
      draggedRow = row;
      row.classList.add('cv-dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragend', () => {
      row.classList.remove('cv-dragging');
      draggedRow = null;
      list.querySelectorAll('.cv-row').forEach(r => r.classList.remove('cv-drag-over'));
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedRow && draggedRow !== row) {
        row.classList.add('cv-drag-over');
      }
    });
    row.addEventListener('dragleave', () => {
      row.classList.remove('cv-drag-over');
    });
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      if (draggedRow && draggedRow !== row) {
        const allRows = [...list.querySelectorAll('.cv-row')];
        const dragIdx = allRows.indexOf(draggedRow);
        const dropIdx = allRows.indexOf(row);
        if (dragIdx < dropIdx) {
          row.after(draggedRow);
        } else {
          row.before(draggedRow);
        }
      }
      list.querySelectorAll('.cv-row').forEach(r => r.classList.remove('cv-drag-over'));
    });
  });
  
  dialog.querySelector('.cv-select-all').addEventListener('click', () => {
    dialog.querySelectorAll('.cv-checkbox').forEach(cb => cb.checked = true);
  });
  dialog.querySelector('.cv-deselect-all').addEventListener('click', () => {
    dialog.querySelectorAll('.cv-checkbox').forEach(cb => cb.checked = false);
  });
  
  dialog.querySelector('.cv-cancel').addEventListener('click', () => overlay.remove());
  dialog.querySelector('.cv-close-btn').addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  
  dialog.querySelector('.cv-apply').addEventListener('click', () => {
    const rows = dialog.querySelectorAll('.cv-row');
    const newCV = {};
    let anyChecked = false;
    rows.forEach(row => {
      const colName = row.dataset.colName;
      const checkbox = row.querySelector('.cv-checkbox');
      const widthInput = row.querySelector('.cv-width-input');
      if (checkbox.checked) {
        anyChecked = true;
        newCV[colName] = parseInt(widthInput.value) || 0;
      }
    });
    if (!anyChecked) {
      setColumnsVisible(st, null);
    } else if (Object.keys(newCV).length === st.columnNames.length) {
      const allDefault = st.columnNames.every((name, i) => Object.keys(newCV)[i] === name) &&
                          Object.values(newCV).every(w => w === 0);
      setColumnsVisible(st, allDefault ? null : newCV);
    } else {
      setColumnsVisible(st, newCV);
    }
    logOperation(st, { op: 'columns_visible', columns_visible: getColumnsVisible(st) });
    overlay.remove();
    renderTable(st);
    showToast(t('relation.toast.columns_visibility'), 'success');
  });
}

/**
 * Dispatches a column menu action to the appropriate handler.
 * Handles sort (asc/desc/clear/panel), filter (values/comparison/text/null/not-null/clear),
 * formatting (data bar, color scale, icon set, active filter color, clear), group by
 * (toggle/all/clear), relation expansion (this column/all), derived columns (date parts,
 * time parts, float rounding, string metrics, readability scores, hierarchy derivations),
 * column selection (toggle/all/group/clear), visibility (show-hide/hide/hide-selected),
 * and column removal (single/selected). Creates new derived columns with appropriate types
 * and inserts them after the source column. Logs each operation for audit trail.
 * Issue: The 'derive-round' case re-queries the menu DOM for the input value, which could
 * fail if the menu is already removed by the time the handler runs.
 * @param {number} colIdx - Zero-based column index.
 * @param {string} action - Action identifier string (e.g., 'sort-asc', 'filter-values').
 * @param {Object} [st=state] - Relation state object.
 */
export function handleColumnMenuAction(colIdx, action, st = state) {
  if (action === 'remove-column' || action === 'remove-selected-cols') {
    if (!st.rel_options?.editable || st.relation?._virtual) {
      showToast(t('relation.spreadsheet.readonly_relation'), 'info');
      return;
    }
    const indices = action === 'remove-column' ? [colIdx] : [...getSelectedColumns(st)];
    if (!indices.length || indices.length >= st.columnNames.length) return;
    const names = indices.map(i => st.columnNames[i]);
    const message = tf('relation.structure.delete_col_confirm', { col: names.join(', ') });
    if (!window.confirm(message + columnImpact(st, names, t))) return;
  }
  switch (action) {
    case 'sort-panel':
      showSortPanelDialog(st);
      return;
    case 'sort-asc':
      setSortCriteria(st, [{ column: colIdx, direction: 'asc' }]);
      logOperation(st, { op: 'sort', column: st.columnNames[colIdx], direction: 'asc', options: { caseInsensitive: true, accentInsensitive: true, punctuationInsensitive: true, parseNumbers: true } });
      showToast(tf('relation.toast.sort_asc', {col: st.columnNames[colIdx]}), 'success');
      break;
    case 'sort-desc':
      setSortCriteria(st, [{ column: colIdx, direction: 'desc' }]);
      logOperation(st, { op: 'sort', column: st.columnNames[colIdx], direction: 'desc', options: { caseInsensitive: true, accentInsensitive: true, punctuationInsensitive: true, parseNumbers: true } });
      showToast(tf('relation.toast.sort_desc', {col: st.columnNames[colIdx]}), 'success');
      break;
    case 'sort-clear':
      setSortCriteria(st, getSortCriteria(st).filter(c => c.column !== colIdx));
      logOperation(st, { op: 'sort_clear', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.sort_cleared', {col: st.columnNames[colIdx]}), 'info');
      break;
    case 'filter-values':
      showFilterValuesDialog(colIdx, st);
      return;
    case 'filter-comparison':
      showFilterComparisonDialog(colIdx, st);
      return;
    case 'filter-text-criteria':
      showFilterTextCriteriaDialog(colIdx, st);
      return;
    case 'filter-null':
      getFilters(st)[colIdx] = { type: 'criteria', criteria: { nullOnly: true } };
      logOperation(st, { op: 'filter_null', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.filter_null', {col: st.columnNames[colIdx]}), 'success');
      break;
    case 'filter-not-null':
      getFilters(st)[colIdx] = { type: 'criteria', criteria: { notNull: true } };
      logOperation(st, { op: 'filter_not_null', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.filter_not_null', {col: st.columnNames[colIdx]}), 'success');
      break;
    case 'filter-clear':
      delete getFilters(st)[colIdx];
      logOperation(st, { op: 'filter_clear', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.filter_cleared', {col: st.columnNames[colIdx]}), 'info');
      break;
    case 'format-databar':
      showDataBarColorDialog(colIdx, st);
      return;
    case 'format-color-scale':
      applyColorScale(colIdx, st);
      logOperation(st, { op: 'format_color_scale', column: st.columnNames[colIdx], colors: ['#f87171', '#fb923c', '#facc15', '#a3e635', '#4ade80'], steps: 5 });
      showToast(tf('relation.toast.color_scale_applied', {col: st.columnNames[colIdx]}), 'success');
      break;
    case 'format-icon-set':
      showIconSetDialog(colIdx, st);
      return;
    case 'format-clear':
      delete getFormatting(st)[colIdx];
      // Also clear persisted colors for this column
      if (st.relation.colored_items) {
        const colName = st.columnNames[colIdx];
        delete st.relation.colored_items[colName];
      }
      logOperation(st, { op: 'format_clear', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.format_cleared', {col: st.columnNames[colIdx]}), 'info');
      break;
    case 'toggle-group':
      toggleGroupBy(colIdx, st);
      logOperation(st, { op: 'toggle_group', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.group_changed', {col: st.columnNames[colIdx]}), 'success');
      return;
    case 'group-all':
      groupByAllColumns(st);
      logOperation(st, { op: 'group_all' });
      showToast(t('relation.toast.group_all'), 'success');
      return;
    case 'clear-groups':
      setGroupByColumns(st, []);
      setGroupBySelectedValues(st, {});
      getUiState(st).groupAllKeepVisible = false;
      logOperation(st, { op: 'clear_groups' });
      showToast(t('relation.toast.groups_cleared'), 'info');
      break;
    case 'expand-relation':
      expandRelationColumn(colIdx, st);
      logOperation(st, { op: 'expand_relation', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.cartesian_all', {col: st.columnNames[colIdx]}), 'success');
      return;
    case 'expand-relation-this':
      expandRelationColumnThis(colIdx, st);
      logOperation(st, { op: 'expand_relation_this', column: st.columnNames[colIdx] });
      showToast(tf('relation.toast.cartesian_this', {col: st.columnNames[colIdx]}), 'success');
      return;
    case 'row-number': {
      let newColName = 'row_number';
      let counter = 2;
      while (st.columnNames.includes(newColName)) {
        newColName = 'row_number_' + counter++;
      }
      st.relation.columns[newColName] = 'int';
      st.columnNames.push(newColName);
      st.columnTypes.push('int');
      const sortedIndices = getSortedIndices(st);
      st.relation.items.forEach(row => row.push(null));
      sortedIndices.forEach((itemIdx, sortPos) => {
        st.relation.items[itemIdx][st.columnNames.length - 1] = sortPos + 1;
      });
      setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
      setSortedIndices(st, [...getFilteredIndices(st)]);
      insertColumnAfterInVisible(st, st.columnNames[colIdx], newColName);
      logOperation(st, { op: 'row_number', column_created: newColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: newColName}), 'success');
      break;
    }
    case 'rank': {
      const name = st.columnNames[colIdx];
      const rankColName = name + '_rank';
      let rankColIdx = st.columnNames.indexOf(rankColName);
      const rankIsNew = rankColIdx === -1;
      if (rankIsNew) {
        st.relation.columns[rankColName] = 'int';
        st.columnNames.push(rankColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        rankColIdx = st.columnNames.length - 1;
      }
      const itemsWithIdx = st.relation.items.map((row, idx) => ({ idx, val: row[colIdx] }));
      itemsWithIdx.sort((a, b) => {
        if (a.val === null && b.val === null) return 0;
        if (a.val === null) return 1;
        if (b.val === null) return -1;
        if (typeof a.val === 'string') return a.val.localeCompare(b.val);
        return a.val - b.val;
      });
      let currentRank = 1;
      for (let i = 0; i < itemsWithIdx.length; i++) {
        if (i > 0 && itemsWithIdx[i].val !== itemsWithIdx[i - 1].val) {
          currentRank = i + 1;
        }
        st.relation.items[itemsWithIdx[i].idx][rankColIdx] = itemsWithIdx[i].val === null ? null : currentRank;
      }
      if (rankIsNew) insertColumnAfterInVisible(st, name, rankColName);
      logOperation(st, { op: 'rank', column: name, column_created: rankColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: rankColName}), 'success');
      break;
    }
    case 'dense-rank': {
      const name = st.columnNames[colIdx];
      const denseColName = name + '_dense_rank';
      let denseColIdx = st.columnNames.indexOf(denseColName);
      const denseIsNew = denseColIdx === -1;
      if (denseIsNew) {
        st.relation.columns[denseColName] = 'int';
        st.columnNames.push(denseColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        denseColIdx = st.columnNames.length - 1;
      }
      const denseItems = st.relation.items.map((row, idx) => ({ idx, val: row[colIdx] }));
      denseItems.sort((a, b) => {
        if (a.val === null && b.val === null) return 0;
        if (a.val === null) return 1;
        if (b.val === null) return -1;
        if (typeof a.val === 'string') return a.val.localeCompare(b.val);
        return a.val - b.val;
      });
      let denseRank = 1;
      for (let i = 0; i < denseItems.length; i++) {
        if (i > 0 && denseItems[i].val !== denseItems[i - 1].val) {
          denseRank++;
        }
        st.relation.items[denseItems[i].idx][denseColIdx] = denseItems[i].val === null ? null : denseRank;
      }
      if (denseIsNew) insertColumnAfterInVisible(st, name, denseColName);
      logOperation(st, { op: 'dense_rank', column: name, column_created: denseColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: denseColName}), 'success');
      break;
    }
    // === Derived Columns: Date ===
    case 'derive-year':
    case 'derive-month':
    case 'derive-day':
    case 'derive-dayofweek':
    case 'derive-weekofyear':
    case 'derive-quarter':
    case 'derive-semester': {
      const deriveName = action.replace('derive-', '');
      const deriveColName = st.columnNames[colIdx] + '_' + deriveName;
      let deriveColIdx = st.columnNames.indexOf(deriveColName);
      const isNew = deriveColIdx === -1;
      if (isNew) {
        st.relation.columns[deriveColName] = 'int';
        st.columnNames.push(deriveColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        deriveColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || val === '') {
          row[deriveColIdx] = null;
          return;
        }
        const d = new Date(val);
        if (isNaN(d.getTime())) { row[deriveColIdx] = null; return; }
        switch (deriveName) {
          case 'year': row[deriveColIdx] = d.getFullYear(); break;
          case 'month': row[deriveColIdx] = d.getMonth() + 1; break;
          case 'day': row[deriveColIdx] = d.getDate(); break;
          case 'dayofweek': row[deriveColIdx] = d.getDay() + 1; break; // Sunday=1
          case 'weekofyear': {
            const oneJan = new Date(d.getFullYear(), 0, 1);
            const days = Math.floor((d - oneJan) / 86400000);
            row[deriveColIdx] = Math.ceil((days + oneJan.getDay() + 1) / 7);
            break;
          }
          case 'quarter': row[deriveColIdx] = Math.ceil((d.getMonth() + 1) / 3); break;
          case 'semester': row[deriveColIdx] = d.getMonth() < 6 ? 1 : 2; break;
        }
      });
      if (isNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], deriveColName);
      logOperation(st, { op: 'derive', type: deriveName, source_column: st.columnNames[colIdx], column_created: deriveColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: deriveColName}), 'success');
      return;
    }
    // === Derived Columns: Time ===
    case 'derive-hour':
    case 'derive-minute':
    case 'derive-second':
    case 'derive-hour12': {
      const tDeriveName = action.replace('derive-', '');
      const tColName = st.columnNames[colIdx] + '_' + tDeriveName;
      let tColIdx = st.columnNames.indexOf(tColName);
      const tIsNew = tColIdx === -1;
      if (tIsNew) {
        st.relation.columns[tColName] = 'int';
        st.columnNames.push(tColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        tColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || val === '') { row[tColIdx] = null; return; }
        let hours, minutes, seconds;
        if (typeof val === 'string' && val.includes(':')) {
          const parts = val.split(':');
          hours = parseInt(parts[0]) || 0;
          minutes = parseInt(parts[1]) || 0;
          seconds = parseInt(parts[2]) || 0;
        } else {
          const d = new Date(val);
          if (isNaN(d.getTime())) { row[tColIdx] = null; return; }
          hours = d.getHours();
          minutes = d.getMinutes();
          seconds = d.getSeconds();
        }
        switch (tDeriveName) {
          case 'hour': row[tColIdx] = hours; break;
          case 'minute': row[tColIdx] = minutes; break;
          case 'second': row[tColIdx] = seconds; break;
          case 'hour12': row[tColIdx] = hours === 0 ? 12 : (hours > 12 ? hours - 12 : hours); break;
        }
      });
      if (tIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], tColName);
      logOperation(st, { op: 'derive', type: tDeriveName, source_column: st.columnNames[colIdx], column_created: tColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: tColName}), 'success');
      return;
    }
    case 'derive-ampm': {
      const ampmColName = st.columnNames[colIdx] + '_ampm';
      let ampmColIdx = st.columnNames.indexOf(ampmColName);
      const ampmIsNew = ampmColIdx === -1;
      if (ampmIsNew) {
        st.relation.columns[ampmColName] = 'string';
        st.columnNames.push(ampmColName);
        st.columnTypes.push('string');
        st.relation.items.forEach(row => row.push(null));
        ampmColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || val === '') { row[ampmColIdx] = null; return; }
        let hours;
        if (typeof val === 'string' && val.includes(':')) {
          hours = parseInt(val.split(':')[0]) || 0;
        } else {
          const d = new Date(val);
          if (isNaN(d.getTime())) { row[ampmColIdx] = null; return; }
          hours = d.getHours();
        }
        row[ampmColIdx] = hours < 12 ? 'am' : 'pm';
      });
      if (ampmIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], ampmColName);
      logOperation(st, { op: 'derive', type: 'ampm', source_column: st.columnNames[colIdx], column_created: ampmColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: ampmColName}), 'success');
      return;
    }
    // === Derived Columns: Float rounding ===
    case 'derive-round': {
      const menu = document.querySelector('.column-menu');
      const nInput = menu?.querySelector('.derive-round-n');
      const n = nInput ? parseInt(nInput.value) : 2;
      const roundColName = st.columnNames[colIdx] + '_round' + n;
      let roundColIdx = st.columnNames.indexOf(roundColName);
      const roundIsNew = roundColIdx === -1;
      if (roundIsNew) {
        st.relation.columns[roundColName] = 'float';
        st.columnNames.push(roundColName);
        st.columnTypes.push('float');
        st.relation.items.forEach(row => row.push(null));
        roundColIdx = st.columnNames.length - 1;
      }
      const factor = Math.pow(10, n);
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined) { row[roundColIdx] = null; return; }
        const num = parseFloat(val);
        row[roundColIdx] = isNaN(num) ? null : Math.round(num * factor) / factor;
      });
      if (roundIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], roundColName);
      logOperation(st, { op: 'derive', type: 'round', source_column: st.columnNames[colIdx], column_created: roundColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: roundColName}), 'success');
      return;
    }
    // === Derived Columns: String metrics ===
    case 'derive-length': {
      const lenColName = st.columnNames[colIdx] + '_length';
      let lenColIdx = st.columnNames.indexOf(lenColName);
      const lenIsNew = lenColIdx === -1;
      if (lenIsNew) {
        st.relation.columns[lenColName] = 'int';
        st.columnNames.push(lenColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        lenColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        row[lenColIdx] = val === null || val === undefined ? null : [...String(val)].length;
      });
      if (lenIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], lenColName);
      logOperation(st, { op: 'derive', type: 'length', source_column: st.columnNames[colIdx], column_created: lenColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: lenColName}), 'success');
      return;
    }
    case 'derive-bytes': {
      const bytesColName = st.columnNames[colIdx] + '_bytes';
      let bytesColIdx = st.columnNames.indexOf(bytesColName);
      const bytesIsNew = bytesColIdx === -1;
      if (bytesIsNew) {
        st.relation.columns[bytesColName] = 'int';
        st.columnNames.push(bytesColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        bytesColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        row[bytesColIdx] = val === null || val === undefined ? null : new TextEncoder().encode(String(val)).length;
      });
      if (bytesIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], bytesColName);
      logOperation(st, { op: 'derive', type: 'bytes', source_column: st.columnNames[colIdx], column_created: bytesColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: bytesColName}), 'success');
      return;
    }
    case 'derive-flesch-ease': {
      const feColName = st.columnNames[colIdx] + '_flesch_ease';
      let feColIdx = st.columnNames.indexOf(feColName);
      const feIsNew = feColIdx === -1;
      if (feIsNew) {
        st.relation.columns[feColName] = 'float';
        st.columnNames.push(feColName);
        st.columnTypes.push('float');
        st.relation.items.forEach(row => row.push(null));
        feColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || String(val).trim() === '') { row[feColIdx] = null; return; }
        const text = String(val);
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
        const words = text.split(/\s+/).filter(w => w.length > 0);
        const totalWords = words.length || 1;
        const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
        const score = 206.835 - 1.015 * (totalWords / sentences) - 84.6 * (totalSyllables / totalWords);
        row[feColIdx] = Math.round(score * 100) / 100;
      });
      if (feIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], feColName);
      logOperation(st, { op: 'derive', type: 'flesch_ease', source_column: st.columnNames[colIdx], column_created: feColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: feColName}), 'success');
      return;
    }
    case 'derive-flesch-kincaid': {
      const fkColName = st.columnNames[colIdx] + '_flesch_kincaid';
      let fkColIdx = st.columnNames.indexOf(fkColName);
      const fkIsNew = fkColIdx === -1;
      if (fkIsNew) {
        st.relation.columns[fkColName] = 'float';
        st.columnNames.push(fkColName);
        st.columnTypes.push('float');
        st.relation.items.forEach(row => row.push(null));
        fkColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || String(val).trim() === '') { row[fkColIdx] = null; return; }
        const text = String(val);
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
        const words = text.split(/\s+/).filter(w => w.length > 0);
        const totalWords = words.length || 1;
        const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
        const score = 0.39 * (totalWords / sentences) + 11.8 * (totalSyllables / totalWords) - 15.59;
        row[fkColIdx] = Math.round(score * 100) / 100;
      });
      if (fkIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], fkColName);
      logOperation(st, { op: 'derive', type: 'flesch_kincaid', source_column: st.columnNames[colIdx], column_created: fkColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: fkColName}), 'success');
      return;
    }
    case 'derive-sentences': {
      const sentColName = st.columnNames[colIdx] + '_sentences';
      let sentColIdx = st.columnNames.indexOf(sentColName);
      const sentIsNew = sentColIdx === -1;
      if (sentIsNew) {
        st.relation.columns[sentColName] = 'int';
        st.columnNames.push(sentColName);
        st.columnTypes.push('int');
        st.relation.items.forEach(row => row.push(null));
        sentColIdx = st.columnNames.length - 1;
      }
      st.relation.items.forEach(row => {
        const val = row[colIdx];
        if (val === null || val === undefined || String(val).trim() === '') { row[sentColIdx] = null; return; }
        row[sentColIdx] = String(val).split(/[.!?]+/).filter(s => s.trim().length > 0).length;
      });
      if (sentIsNew) insertColumnAfterInVisible(st, st.columnNames[colIdx], sentColName);
      logOperation(st, { op: 'derive', type: 'sentences', source_column: st.columnNames[colIdx], column_created: sentColName });
      closeAllMenus();
      renderTable(st);
      showToast(tf('relation.toast.column_created', {col: sentColName}), 'success');
      return;
    }
    case 'derive-hierarchy-ascendants': {
      deriveHierarchyAscendants(st, colIdx);
      return;
    }
    case 'derive-hierarchy-descendants': {
      deriveHierarchyDescendants(st, colIdx);
      return;
    }
    case 'derive-hierarchy-path': {
      deriveHierarchyPath(st, colIdx);
      return;
    }
    case 'toggle-select-col':
      if (getSelectedColumns(st).has(colIdx)) {
        getSelectedColumns(st).delete(colIdx);
      } else {
        getSelectedColumns(st).add(colIdx);
      }
      break;
    case 'select-all-cols':
      st.columnNames.forEach((_, idx) => {
        getSelectedColumns(st).add(idx);
      });
      break;
    case 'group-selected-cols':
      showGroupColumnsDialog(st);
      return;
    case 'clear-col-selection':
      getSelectedColumns(st).clear();
      break;
    case 'show-hide-columns':
      showColumnsVisibilityDialog(st);
      return;
    case 'hide-column': {
      const cv = getColumnsVisible(st) || {};
      const newCV = {};
      if (Object.keys(cv).length === 0) {
        st.columnNames.forEach((n, i) => { if (i !== colIdx) newCV[n] = 0; });
      } else {
        for (const [n, w] of Object.entries(cv)) {
          if (n !== st.columnNames[colIdx]) newCV[n] = w;
        }
      }
      setColumnsVisible(st, Object.keys(newCV).length > 0 ? newCV : null);
      logOperation(st, { op: 'hide_column', column: st.columnNames[colIdx] });
      closeAllMenus();
      renderTable(st);
      showToast(t('relation.toast.column_hidden'), 'success');
      return;
    }
    case 'hide-selected-cols': {
      const cv = getColumnsVisible(st) || {};
      const selectedCols = getSelectedColumns(st);
      const selectedNames = new Set([...selectedCols].map(i => st.columnNames[i]));
      const newCV = {};
      if (Object.keys(cv).length === 0) {
        st.columnNames.forEach((n, i) => { if (!selectedNames.has(n)) newCV[n] = 0; });
      } else {
        for (const [n, w] of Object.entries(cv)) {
          if (!selectedNames.has(n)) newCV[n] = w;
        }
      }
      setColumnsVisible(st, Object.keys(newCV).length > 0 ? newCV : null);
      logOperation(st, { op: 'hide_selected_columns', columns: [...selectedNames] });
      getSelectedColumns(st).clear();
      closeAllMenus();
      renderTable(st);
      showToast(t('relation.toast.columns_hidden'), 'success');
      return;
    }
    case 'format-active-filter':
      showActiveFilterColorDialog(colIdx, st);
      return;
    case 'remove-column': {
      const removedColName = st.columnNames[colIdx];
      logOperation(st, { op: 'remove_column', column: removedColName });
      removeColumn(colIdx, st);
      showToast(tf('relation.toast.column_removed', {col: removedColName}), 'success');
      break;
    }
    case 'remove-selected-cols': {
      const removedSelCols = [...getSelectedColumns(st)].map(c => st.columnNames[c]);
      logOperation(st, { op: 'remove_selected_columns', columns: removedSelCols });
      removeSelectedColumns(st);
      showToast(t('relation.toast.columns_removed'), 'success');
      break;
    }
  }
  setCurrentPage(st, 1);
  renderTable(st);
}

/**
 * Applies a positional filter (top-N, bottom-N, or middle-N) to a numeric column.
 * Sorts values descending, then selects the requested count of rows by position.
 * Stores the result as an indices-based filter for accurate handling of duplicate values.
 * @param {number} colIdx - Zero-based column index.
 * @param {string} position - Position mode: 'top', 'bottom', or 'middle'.
 * @param {number} n - Count (absolute) or percentage (if isPercent is true).
 * @param {boolean} isPercent - If true, n is treated as a percentage of non-null values.
 * @param {Object} [st=state] - Relation state object.
 */
export function applyPositionFilter(colIdx, position, n, isPercent, st = state) {
  const values = st.relation.items
    .map((row, idx) => ({ value: row[colIdx], idx }))
    .filter(item => item.value !== null && item.value !== undefined)
    .sort((a, b) => b.value - a.value);
  
  const totalCount = values.length;
  const count = isPercent ? Math.ceil(totalCount * n / 100) : Math.min(n, totalCount);
  
  let selectedIndices;
  
  if (position === 'top') {
    // Top N: take first N from sorted (highest values)
    selectedIndices = values.slice(0, count).map(item => item.idx);
  } else if (position === 'bottom') {
    // Bottom N: take last N from sorted (lowest values)
    selectedIndices = values.slice(-count).map(item => item.idx);
  } else if (position === 'middle') {
    // Middle N: take N around the median
    const middleStart = Math.max(0, Math.floor((totalCount - count) / 2));
    selectedIndices = values.slice(middleStart, middleStart + count).map(item => item.idx);
  }
  
  // Use indices-based filter for accuracy with duplicates
  getFilters(st)[colIdx] = { type: 'indices', indices: new Set(selectedIndices) };
}

/**
 * Applies an outlier detection filter to a numeric column using IQR or standard deviation.
 * IQR method: bounds = [Q1 - k*IQR, Q3 + k*IQR]. StdDev method: bounds = [mean - k*σ, mean + k*σ].
 * Can either keep outliers (values outside bounds) or remove them (keep values inside bounds).
 * Uses computeQuartile for linear-interpolation quartile calculation.
 * @param {number} colIdx - Zero-based column index.
 * @param {string} method - Detection method: 'iqr' or 'std'.
 * @param {number} multiplier - Sensitivity multiplier (e.g., 1.5 for IQR, 2.0 for std dev).
 * @param {string} mode - Filter mode: 'keep' (keep outliers) or 'remove' (remove outliers).
 * @param {Object} [st=state] - Relation state object.
 */
export function applyOutliersFilter(colIdx, method, multiplier, mode, st = state) {
  const values = st.relation.items
    .map((row, idx) => ({ value: row[colIdx], idx }))
    .filter(item => item.value !== null && item.value !== undefined && typeof item.value === 'number');
  
  if (values.length === 0) return;
  
  const numericValues = values.map(v => v.value).sort((a, b) => a - b);
  
  let lowerBound, upperBound;
  
  if (method === 'iqr') {
    // IQR method (using linear interpolation)
    const q1 = computeQuartile(numericValues, 0.25);
    const q3 = computeQuartile(numericValues, 0.75);
    const iqr = q3 - q1;
    lowerBound = q1 - multiplier * iqr;
    upperBound = q3 + multiplier * iqr;
  } else {
    // Standard deviation method
    const mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
    const variance = numericValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / numericValues.length;
    const stdDev = Math.sqrt(variance);
    lowerBound = mean - multiplier * stdDev;
    upperBound = mean + multiplier * stdDev;
  }
  
  // Filter based on mode
  let selectedIndices;
  if (mode === 'keep') {
    // Keep only outliers (values outside bounds)
    selectedIndices = values
      .filter(v => v.value < lowerBound || v.value > upperBound)
      .map(v => v.idx);
  } else {
    // Remove outliers (keep values inside bounds)
    selectedIndices = values
      .filter(v => v.value >= lowerBound && v.value <= upperBound)
      .map(v => v.idx);
  }
  
  getFilters(st)[colIdx] = { type: 'indices', indices: new Set(selectedIndices) };
}

/**
 * Creates a binning column that categorizes numeric values into discrete bins.
 * Supports four methods: equal_width (uniform intervals), equal_freq (uniform row counts),
 * Sturges (log2(n)+1 bins), and Scott (bin width = 3.5σ/n^(1/3)).
 * If the _bin column already exists, updates its values; otherwise inserts a new column
 * after the source column and shifts all index-based state (sort criteria, filters,
 * formatting, group-by, selected columns, binning configs).
 * Stores bin configuration (edges, labels, method, source) for popup display.
 * @param {number} colIdx - Zero-based column index of the source numeric column.
 * @param {number} numBins - Requested number of bins (overridden for Sturges/Scott).
 * @param {string} method - Binning method: 'equal_width', 'equal_freq', 'sturges', or 'scott'.
 * @param {Object} [st=state] - Relation state object.
 */
export function applyBinning(colIdx, numBins, method, st = state) {
  const values = st.relation.items
    .map(row => row[colIdx])
    .filter(v => v !== null && v !== undefined && typeof v === 'number');
  
  if (values.length === 0) return;
  
  const sortedValues = [...values].sort((a, b) => a - b);
  const min = sortedValues[0];
  const max = sortedValues[sortedValues.length - 1];
  const range = max - min;
  
  let bins = numBins;
  
  // Calculate optimal bins for auto methods
  if (method === 'sturges') {
    bins = Math.ceil(Math.log2(values.length) + 1);
  } else if (method === 'scott') {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const binWidth = 3.5 * stdDev / Math.pow(values.length, 1/3);
    bins = Math.max(2, Math.ceil(range / binWidth));
  }
  
  let edges = [];
  
  if (method === 'equal_freq') {
    // Equal frequency binning
    const binSize = Math.ceil(sortedValues.length / bins);
    edges = [min];
    for (let i = 1; i < bins; i++) {
      const idx = Math.min(i * binSize, sortedValues.length - 1);
      edges.push(sortedValues[idx]);
    }
    edges.push(max + 0.001); // Ensure max is included
  } else {
    // Equal width binning (default for equal_width, sturges, scott)
    const binWidth = range / bins;
    for (let i = 0; i <= bins; i++) {
      edges.push(min + i * binWidth);
    }
  }
  
  /**
   * Determines which bin (1-indexed) a numeric value falls into based on the computed edges.
   * Returns null for non-numeric or null values. Handles the max-value edge case by
   * assigning it to the last bin.
   * @param {*} value - The value to classify.
   * @returns {number|null} Bin number (1-indexed) or null if value is not numeric.
   */
  function getBinNumber(value) {
    if (value === null || value === undefined || typeof value !== 'number') return null;
    for (let i = 0; i < edges.length - 1; i++) {
      if (value >= edges[i] && value < edges[i + 1]) {
        return i + 1; // 1-indexed bins
      }
    }
    // Handle edge case for max value
    if (value >= edges[edges.length - 2]) {
      return edges.length - 1; // Last bin
    }
    return null;
  }
  
  // Create new column name
  const originalColName = st.columnNames[colIdx];
  const newColName = originalColName + '_bin';
  const insertIdx = colIdx + 1;
  
  // Build bin labels for the popup
  const binLabels = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const left = edges[i];
    const right = edges[i + 1];
    binLabels.push(`Bin ${i + 1}: [${left.toFixed(2)}, ${right.toFixed(2)})`);
  }
  
  // Check if column already exists
  if (st.columnNames.includes(newColName)) {
    // Update existing bin column values instead of creating new one
    const existingBinIdx = st.columnNames.indexOf(newColName);
    st.relation.items.forEach(row => {
      const value = row[colIdx];
      row[existingBinIdx] = getBinNumber(value);
    });
    // Store bin config for the existing _bin column
    setBinningConfig(st, existingBinIdx, {
      bins: edges.length - 1,
      method: method,
      edges: edges,
      labels: binLabels,
      sourceColumn: originalColName
    });
    return;
  }
  
  // Insert new column into columns object
  const newColumnsObj = {};
  let idx = 0;
  for (const [name, type] of Object.entries(st.relation.columns)) {
    newColumnsObj[name] = type;
    if (idx === colIdx) {
      newColumnsObj[newColName] = 'int';
    }
    idx++;
  }
  
  // Insert bin value into each row
  st.relation.items.forEach(row => {
    const value = row[colIdx];
    const binNum = getBinNumber(value);
    row.splice(insertIdx, 0, binNum);
  });
  
  // Update relation and state
  st.relation.columns = newColumnsObj;
  st.columnNames = Object.keys(newColumnsObj);
  st.columnTypes = Object.values(newColumnsObj);
  
  // Shift all index-based state that comes after insertIdx
  // Sort criteria
  setSortCriteria(st, getSortCriteria(st).map(c => ({
    ...c,
    column: c.column >= insertIdx ? c.column + 1 : c.column
  })));
  
  // Filters
  const newFilters = {};
  for (const [i, filter] of Object.entries(getFilters(st))) {
    const oldIdx = parseInt(i);
    newFilters[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = filter;
  }
  setFilters(st, newFilters);
  
  // Formatting
  const newFormatting = {};
  for (const [i, fmt] of Object.entries(getFormatting(st))) {
    const oldIdx = parseInt(i);
    newFormatting[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = fmt;
  }
  setFormatting(st, newFormatting);
  
  // Group by columns
  setGroupByColumns(st, getGroupByColumns(st).map(c => c >= insertIdx ? c + 1 : c));
  
  // Group by selected values (shift keys)
  const oldGroupByVals = getGroupBySelectedValues(st);
  const newGroupByVals = {};
  for (const [i, vals] of Object.entries(oldGroupByVals)) {
    const oldIdx = parseInt(i);
    newGroupByVals[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = vals;
  }
  setGroupBySelectedValues(st, newGroupByVals);
  
  // Selected columns
  const oldSelected = getSelectedColumns(st);
  const newSelected = new Set();
  for (const c of oldSelected) {
    newSelected.add(c >= insertIdx ? c + 1 : c);
  }
  setSelectedColumns(st, newSelected);
  
  // Store bin config for the new _bin column
  setBinningConfig(st, insertIdx, {
    bins: edges.length - 1,
    method: method,
    edges: edges,
    labels: binLabels,
    sourceColumn: originalColName
  });
  
  insertColumnAfterInVisible(st, originalColName, newColName);
  
  // Update JSON textarea
  const jsonTextarea = document.querySelector('.relation-json');
  if (jsonTextarea) {
    jsonTextarea.value = JSON.stringify(st.relation, null, 2);
  }
}

/**
 * Retrieves the set of unique colors applied to a column's rows via colored_items.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 * @returns {string[]} Array of unique color strings (hex/rgb), empty if no colors applied.
 */
export function getColumnUniqueColors(colIdx, st = state) {
  const colName = st.columnNames[colIdx];
  const coloredItems = st.relation.colored_items?.[colName];
  if (!coloredItems || coloredItems.length === 0) return [];
  
  const uniqueColors = new Set(coloredItems.map(item => item.color).filter(c => c));
  return [...uniqueColors];
}

/**
 * Creates a binning column based on the colors applied to a column's cells.
 * Each unique color becomes a bin (1-indexed). Requires an 'id' column to match
 * colored_items to rows. If the _bin column exists, updates it; otherwise creates
 * a new column and shifts all index-based state. Minimum 2 unique colors required.
 * Issue: Uses alert() for missing 'id' column instead of showToast for consistency.
 * @param {number} colIdx - Zero-based column index of the colored column.
 * @param {Object} [st=state] - Relation state object.
 */
export function applyColorBinning(colIdx, st = state) {
  const colName = st.columnNames[colIdx];
  const coloredItems = st.relation.colored_items?.[colName];
  if (!coloredItems || coloredItems.length === 0) return;
  
  const uniqueColors = getColumnUniqueColors(colIdx, st);
  if (uniqueColors.length < 2) return;
  
  // Create a map from color to bin number (1-indexed)
  const colorToBin = {};
  uniqueColors.forEach((color, idx) => {
    colorToBin[color] = idx + 1;
  });
  
  // Create new column name
  const newColName = colName + '_bin';
  const insertIdx = colIdx + 1;
  
  // Build bin labels for the popup
  const binLabels = uniqueColors.map((color, idx) => 
    `Bin ${idx + 1}: ${color}`
  );
  
  // Check if column already exists
  if (st.columnNames.includes(newColName)) {
    // Update existing bin column
    const existingBinIdx = st.columnNames.indexOf(newColName);
    const idColIdx = st.columnNames.indexOf('id');
    if (idColIdx < 0) {
      alert('No "id" column found. Cannot apply color binning.');
      return;
    }
    
    st.relation.items.forEach(row => {
      const rowId = row[idColIdx];
      const colorItem = coloredItems.find(item => item.id === rowId);
      row[existingBinIdx] = colorItem ? colorToBin[colorItem.color] : null;
    });
    
    // Store bin config
    setBinningConfig(st, existingBinIdx, {
      bins: uniqueColors.length,
      method: 'colors',
      edges: [],
      labels: binLabels,
      sourceColumn: colName,
      colorMap: colorToBin
    });
    return;
  }
  
  const idColIdx = st.columnNames.indexOf('id');
  if (idColIdx < 0) {
    alert('No "id" column found. Cannot apply color binning.');
    return;
  }
  
  // Insert new column into columns object
  const newColumnsObj = {};
  let idx = 0;
  for (const [name, type] of Object.entries(st.relation.columns)) {
    newColumnsObj[name] = type;
    if (idx === colIdx) {
      newColumnsObj[newColName] = 'int';
    }
    idx++;
  }
  
  // Insert bin value into each row based on color
  st.relation.items.forEach(row => {
    const rowId = row[idColIdx];
    const colorItem = coloredItems.find(item => item.id === rowId);
    const binNum = colorItem ? colorToBin[colorItem.color] : null;
    row.splice(insertIdx, 0, binNum);
  });
  
  // Update relation and state
  st.relation.columns = newColumnsObj;
  st.columnNames = Object.keys(newColumnsObj);
  st.columnTypes = Object.values(newColumnsObj);
  
  // Shift all index-based state that comes after insertIdx
  setSortCriteria(st, getSortCriteria(st).map(c => ({
    ...c,
    column: c.column >= insertIdx ? c.column + 1 : c.column
  })));
  
  const newFilters = {};
  for (const [i, filter] of Object.entries(getFilters(st))) {
    const oldIdx = parseInt(i);
    newFilters[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = filter;
  }
  setFilters(st, newFilters);
  
  const newFormatting = {};
  for (const [i, fmt] of Object.entries(getFormatting(st))) {
    const oldIdx = parseInt(i);
    newFormatting[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = fmt;
  }
  setFormatting(st, newFormatting);
  
  setGroupByColumns(st, getGroupByColumns(st).map(c => c >= insertIdx ? c + 1 : c));
  
  const oldGroupByVals = getGroupBySelectedValues(st);
  const newGroupByVals = {};
  for (const [i, vals] of Object.entries(oldGroupByVals)) {
    const oldIdx = parseInt(i);
    newGroupByVals[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = vals;
  }
  setGroupBySelectedValues(st, newGroupByVals);
  
  const oldSelected = getSelectedColumns(st);
  const newSelected = new Set();
  for (const c of oldSelected) {
    newSelected.add(c >= insertIdx ? c + 1 : c);
  }
  setSelectedColumns(st, newSelected);
  
  // Shift binning configs
  const oldBinning = getBinning(st);
  const newBinning = {};
  for (const [i, config] of Object.entries(oldBinning)) {
    const oldIdx = parseInt(i);
    newBinning[oldIdx >= insertIdx ? oldIdx + 1 : oldIdx] = config;
  }
  setBinning(st, newBinning);
  
  // Store bin config for the new _bin column
  setBinningConfig(st, insertIdx, {
    bins: uniqueColors.length,
    method: 'colors',
    edges: [],
    labels: binLabels,
    sourceColumn: colName,
    colorMap: colorToBin
  });
  
  insertColumnAfterInVisible(st, colName, newColName);
  
  // Update JSON textarea
  const jsonTextarea = document.querySelector('.relation-json');
  if (jsonTextarea) {
    jsonTextarea.value = JSON.stringify(st.relation, null, 2);
  }
}

/**
 * Shows a popup displaying the bin intervals/labels for a binned column.
 * Renders bin configuration info (source column, method, bin count) and each
 * bin's range or color swatch. Adjusts position to stay within viewport.
 * Closes on outside click or close button.
 * @param {number} colIdx - Zero-based column index of the binned column.
 * @param {number} x - Horizontal pixel position for the popup.
 * @param {number} y - Vertical pixel position for the popup.
 * @param {Object} [st=state] - Relation state object.
 */
export function showBinIntervalsPopup(colIdx, x, y, st = state) {
  closeAllMenus();
  
  const binConfig = getBinningConfig(st, colIdx);
  if (!binConfig) return;
  
  const popup = document.createElement('div');
  popup.className = 'bin-intervals-popup';
  popup.style.left = x + 'px';
  popup.style.top = y + 'px';
  
  const colName = st.columnNames[colIdx];
  const methodNames = {
    'equal_width': t('relation.colmenu.equal_width'),
    'equal_freq': t('relation.colmenu.equal_freq'),
    'sturges': 'Sturges',
    'scott': 'Scott',
    'colors': t('relation.binning.cell_colors')
  };
  
  // For color binning, show color swatches
  const labelsHtml = binConfig.labels.map(label => {
    if (binConfig.method === 'colors' && binConfig.colorMap) {
      // Extract color from label like "Bin 1: #ff0000"
      const colorMatch = label.match(/#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgb\([^)]+\)|rgba\([^)]+\)/);
      const color = colorMatch ? colorMatch[0] : null;
      if (color) {
        return `<div class="bin-interval-item"><span class="color-swatch" style="background-color: ${color}; display: inline-block; width: 14px; height: 14px; border-radius: 2px; margin-right: 6px; vertical-align: middle;"></span>${label}</div>`;
      }
    }
    return `<div class="bin-interval-item">${label}</div>`;
  }).join('');
  
  popup.innerHTML = `
    <div class="bin-popup-header">
      <span>${colName}</span>
      <button class="btn-close-popup">✕</button>
    </div>
    <div class="bin-popup-info">
      <div>${t('relation.binning.source')}: <strong>${binConfig.sourceColumn}</strong></div>
      <div>${t('relation.binning.method_label')}: <strong>${methodNames[binConfig.method] || binConfig.method}</strong></div>
      <div>${t('relation.binning.bins_label')}: <strong>${binConfig.bins}</strong></div>
    </div>
    <div class="bin-popup-intervals">
      ${labelsHtml}
    </div>
  `;
  
  document.body.appendChild(popup);
  
  // Adjust position if off-screen
  const rect = popup.getBoundingClientRect();
  if (rect.right > window.innerWidth) {
    popup.style.left = (window.innerWidth - rect.width - 10) + 'px';
  }
  if (rect.bottom > window.innerHeight) {
    popup.style.top = (window.innerHeight - rect.height - 10) + 'px';
  }
  
  // Close button
  popup.querySelector('.btn-close-popup').addEventListener('click', () => popup.remove());
  
  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', function closePopup(e) {
      if (!popup.contains(e.target)) {
        popup.remove();
        document.removeEventListener('click', closePopup);
      }
    });
  }, 0);
}

/**
 * Displays a help dialog explaining the four binning methods (equal width, equal frequency,
 * Sturges, Scott) with translated descriptions. Closes on button click or outside click.
 * Pattern: Document-level click listener with capture+once for auto-dismiss.
 */
export function showBinningHelpDialog() {
  const dialog = document.createElement('div');
  dialog.className = 'binning-help-dialog';
  dialog.innerHTML = `
    <h3>${t('relation.binning.title')}</h3>
    <div class="method-item">
      <div class="method-name">${t('relation.colmenu.equal_width')}</div>
      <div class="method-desc">${t('relation.binning.equal_width_desc')}</div>
    </div>
    <div class="method-item">
      <div class="method-name">${t('relation.binning.equal_frequency')}</div>
      <div class="method-desc">${t('relation.binning.equal_freq_desc')}</div>
    </div>
    <div class="method-item">
      <div class="method-name">Sturges</div>
      <div class="method-desc">${t('relation.binning.sturges_desc')}</div>
    </div>
    <div class="method-item">
      <div class="method-name">Scott</div>
      <div class="method-desc">${t('relation.binning.scott_desc')}</div>
    </div>
    <button class="btn-close-dialog">${t('relation.common.close')}</button>
  `;
  
  document.body.appendChild(dialog);
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  
  document.addEventListener('click', function closeDialog(e) {
    if (!dialog.contains(e.target)) {
      dialog.remove();
      document.removeEventListener('click', closeDialog);
    }
  }, { capture: true, once: true });
}

/**
 * Applies a 5-step color scale formatting to a numeric column.
 * Divides the column's value range into 5 equal segments and assigns background colors
 * from red through yellow to green. Stores _colorScale metadata for legend display.
 * Requires valid min/max from calculateStatistics; returns silently if range is zero.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function applyColorScale(colIdx, st = state) {
  const stats = calculateStatistics(colIdx, st);
  if (stats.min === undefined || stats.max === undefined) return;
  
  const range = stats.max - stats.min;
  if (range === 0) return;
  
  const rules = [];
  const steps = 5;
  const colors = ['#f87171', '#fb923c', '#facc15', '#a3e635', '#4ade80'];
  
  for (let i = 0; i < steps; i++) {
    const minVal = stats.min + (range / steps) * i;
    const maxVal = stats.min + (range / steps) * (i + 1);
    const upperCondition = (i === steps - 1) ? { lte: maxVal } : { lt: maxVal };
    rules.push({
      condition: { gte: minVal, ...upperCondition },
      style: { backgroundColor: colors[i] }
    });
  }
  
  // Mark as color scale with metadata for legend display
  rules._colorScale = { min: stats.min, max: stats.max, colors: colors };
  
  getFormatting(st)[colIdx] = rules;
}

/**
 * Predefined icon sets for conditional formatting of numeric columns.
 * Each set has a name and an array of icons ordered from highest to lowest value.
 * Used by showIconSetDialog to let users choose visual indicators for value ranges.
 * @type {Array<{name: string, icons: string[]}>}
 */
export const ICON_SETS = [
  { name: 'Arrows', icons: ['↑', '↗', '→', '↘', '↓'] },
  { name: 'Arrows (3)', icons: ['↑', '→', '↓'] },
  { name: 'Traffic Lights', icons: ['🟢', '🟡', '🔴'] },
  { name: 'Traffic Lights (4)', icons: ['🟢', '🟡', '🟠', '🔴'] },
  { name: 'Stars', icons: ['★★★', '★★☆', '★☆☆', '☆☆☆'] },
  { name: 'Stars (3)', icons: ['★★★', '★★☆', '☆☆☆'] },
  { name: 'Checks', icons: ['✓', '~', '✗'] },
  { name: 'Flags', icons: ['🟩', '🟨', '🟥'] },
  { name: 'Circles', icons: ['⬤', '◕', '◑', '◔', '○'] },
  { name: 'Triangles', icons: ['▲', '▶', '▼'] },
  { name: 'Bars', icons: ['█', '▆', '▄', '▂', '░'] },
  { name: 'Thumbs', icons: ['👍', '👎'] },
  { name: 'Medals', icons: ['🥇', '🥈', '🥉'] },
  { name: 'Progress', icons: ['■■■■', '■■■□', '■■□□', '■□□□', '□□□□'] }
];

/**
 * Opens a dialog for selecting and applying an icon set to a numeric column.
 * Shows all available ICON_SETS in a dropdown with a live preview of icon-to-range mapping.
 * Supports reversing icon order. Applies formatting rules that divide the column's
 * value range into equal segments, each assigned an icon. Stores _iconSet metadata.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showIconSetDialog(colIdx, st = state) {
  const stats = calculateStatistics(colIdx, st);
  if (stats.min === undefined || stats.max === undefined) {
    showToast(t('relation.toast.icon_set_numeric'), 'warning');
    return;
  }

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog icon-set-dialog';

  let selectedSetIdx = 0;
  let reversed = false;

  /**
   * Generates an HTML preview table showing icon-to-value-range mapping for the selected icon set.
   * @param {number} setIdx - Index into ICON_SETS array.
   * @param {boolean} rev - Whether to reverse the icon order.
   * @returns {string} HTML string with a preview table of icons and their value ranges.
   */
  function getPreviewHTML(setIdx, rev) {
    const set = ICON_SETS[setIdx];
    const icons = rev ? [...set.icons].reverse() : set.icons;
    const numMin = typeof stats.min === 'number' ? stats.min : (typeof stats.numMin === 'number' ? stats.numMin : 0);
    const numMax = typeof stats.max === 'number' ? stats.max : (typeof stats.numMax === 'number' ? stats.numMax : 1);
    const range = numMax - numMin;
    const steps = icons.length;
    let html = '<div class="icon-set-preview-table">';
    html += '<div class="icon-set-preview-header"><span>Icon</span><span>Range</span></div>';
    for (let i = 0; i < steps; i++) {
      const minVal = (numMin + (range / steps) * i).toFixed(1);
      const maxVal = (numMin + (range / steps) * (i + 1)).toFixed(1);
      const rangeLabel = i === steps - 1 ? `${minVal} – ${maxVal}` : `${minVal} – <${maxVal}`;
      html += `<div class="icon-set-preview-row"><span class="icon-set-preview-icon">${icons[i]}</span><span class="icon-set-preview-range">${rangeLabel}</span></div>`;
    }
    html += '</div>';
    return html;
  }

  /**
   * Renders the icon set dialog content including the icon set dropdown, reverse checkbox,
   * preview area, and action buttons. Re-renders the full dialog innerHTML on each call.
   */
  function renderDialog() {
    dialog.innerHTML = `
      <div class="dialog-header">
        <span class="dialog-title">Icon Set — ${st.columnNames[colIdx]}</span>
        <button class="dialog-close" title="${t('relation.common.close')}">✕</button>
      </div>
      <div class="dialog-body" style="overflow-y:auto;">
        <div class="icon-set-selector">
          <label class="icon-set-label">Icon Set:</label>
          <select class="icon-set-select" data-testid="select-icon-set">
            ${ICON_SETS.map((s, i) => `<option value="${i}" ${i === selectedSetIdx ? 'selected' : ''}>${s.name}  ${s.icons.join(' ')}</option>`).join('')}
          </select>
        </div>
        <div class="icon-set-options">
          <label class="icon-set-reverse-label"><input type="checkbox" class="icon-set-reverse" ${reversed ? 'checked' : ''} data-testid="checkbox-icon-set-reverse"> Reverse order</label>
        </div>
        <div class="icon-set-preview-label">Preview (min: ${stats.min}, max: ${stats.max}):</div>
        <div class="icon-set-preview" data-testid="icon-set-preview">
          ${getPreviewHTML(selectedSetIdx, reversed)}
        </div>
      </div>
      <div class="dialog-footer" style="display:flex;justify-content:space-between;">
        <button class="btn btn-primary icon-set-apply" data-testid="button-icon-set-apply">Aplicar</button>
        <button class="btn icon-set-close" data-testid="button-icon-set-close">Fechar</button>
      </div>
    `;
  }

  renderDialog();

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const closeDialog = () => {
    overlay.remove();
  };

  dialog.querySelector('.dialog-close').addEventListener('click', closeDialog);
  dialog.querySelector('.icon-set-close').addEventListener('click', closeDialog);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeDialog();
  });

  dialog.querySelector('.icon-set-select').addEventListener('change', (e) => {
    selectedSetIdx = parseInt(e.target.value);
    dialog.querySelector('.icon-set-preview').innerHTML = getPreviewHTML(selectedSetIdx, reversed);
  });

  dialog.querySelector('.icon-set-reverse').addEventListener('change', (e) => {
    reversed = e.target.checked;
    dialog.querySelector('.icon-set-preview').innerHTML = getPreviewHTML(selectedSetIdx, reversed);
  });

  dialog.querySelector('.icon-set-apply').addEventListener('click', () => {
    const set = ICON_SETS[selectedSetIdx];
    const icons = reversed ? [...set.icons].reverse() : set.icons;
    const range = stats.max - stats.min;
    const steps = icons.length;
    const rules = [];

    for (let i = 0; i < steps; i++) {
      const minVal = stats.min + (range / steps) * i;
      const maxVal = stats.min + (range / steps) * (i + 1);
      const upperCondition = (i === steps - 1) ? { lte: maxVal } : { lt: maxVal };
      rules.push({
        condition: { gte: minVal, ...upperCondition },
        style: { icon: icons[i] }
      });
    }

    rules._iconSet = { name: set.name, reversed, min: stats.min, max: stats.max };
    getFormatting(st)[colIdx] = rules;
    logOperation(st, { op: 'format_icon_set', column: st.columnNames[colIdx], iconSet: set.name, reversed });
    renderTable(st);
    closeDialog();
  });
}

/**
 * Opens the appropriate filter dialog for a column based on its type and existing filter.
 * Routes to showFilterTextCriteriaDialog for string/textarea, showFilterComparisonDialog for
 * numeric/date/time types, or showFilterValuesDialog as default. If a filter already exists,
 * re-opens the dialog matching its type (values, text criteria, comparison, null).
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function openFilterDialogForColumn(colIdx, st = state) {
  const filter = getFilters(st)[colIdx];
  const type = st.columnTypes[colIdx];
  
  if (!filter) {
    // No filter, open appropriate default dialog based on column type
    if (type === 'string' || type === 'textarea') {
      showFilterTextCriteriaDialog(colIdx, st);
    } else if (type === 'int' || type === 'float' || type === 'range' || type === 'date' || type === 'datetime' || type === 'time') {
      showFilterComparisonDialog(colIdx, st);
    } else {
      showFilterValuesDialog(colIdx, st);
    }
    return;
  }
  
  // Open dialog based on current filter type
  if (filter.type === 'values') {
    showFilterValuesDialog(colIdx, st);
  } else if (filter.type === 'indices') {
    // Top 10 / Top 10% - show values dialog to see selected items
    showFilterValuesDialog(colIdx, st);
  } else if (filter.type === 'criteria') {
    if (filter.criteria.textOp) {
      showFilterTextCriteriaDialog(colIdx, st);
    } else if (filter.criteria.comparison) {
      showFilterComparisonDialog(colIdx, st);
    } else if (filter.criteria.nullOnly || filter.criteria.notNull) {
      // Null filters - show values dialog
      showFilterValuesDialog(colIdx, st);
    } else {
      showFilterValuesDialog(colIdx, st);
    }
  } else {
    showFilterValuesDialog(colIdx, st);
  }
}

/**
 * Opens a checkbox-based filter dialog for selecting specific column values.
 * Counts occurrences of each value, supports sorting by natural order, ascending, descending,
 * or histogram frequency (asc/desc). Includes search with "Find Next" cycling (wraps around),
 * select all/none, clear column filter, and clear all filters. Displays column options
 * (select/radio labels) as display text when available. Preserves search highlight across
 * sort changes. Stores filter as {type: 'values', values: [...]}.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showFilterValuesDialog(colIdx, st = state) {
  closeAllMenus();
  
  const colName = st.columnNames[colIdx];
  const colOptions = getColumnOptions(st, colName);
  const hasOptions = Object.keys(colOptions).length > 0;
  
  /**
   * Returns the display label for a column value, mapping option keys to their
   * display text (with HTML tags stripped) when column options are defined.
   * Returns '(null)' for null values.
   * @param {*} v - The raw value to get a label for.
   * @returns {string} Human-readable display label.
   */
  const getDisplayLabel = (v) => {
    if (v === null) return '(null)';
    if (hasOptions && colOptions[v] !== undefined) {
      // Strip HTML tags for text display
      const html = colOptions[v];
      const temp = document.createElement('div');
      temp.innerHTML = html;
      return temp.textContent || temp.innerText || String(v);
    }
    return String(v);
  };
  
  // Count occurrences of each value
  const valueCounts = new Map();
  const naturalOrder = [];
  st.relation.items.forEach(row => {
    const v = row[colIdx];
    if (!valueCounts.has(v)) {
      valueCounts.set(v, 0);
      naturalOrder.push(v);
    }
    valueCounts.set(v, valueCounts.get(v) + 1);
  });
  
  const currentFilter = getFilters(st)[colIdx];
  const selectedValues = currentFilter?.type === 'values' ? new Set(currentFilter.values) : new Set();
  
  const dialog = document.createElement('div');
  dialog.className = 'filter-dialog';
  
  /**
   * Sorts the unique column values by the specified order using display labels.
   * Supports natural (insertion order), ascending, descending, histogram-desc
   * (most frequent first), and histogram-asc (least frequent first).
   * Null values are sorted to the beginning (asc) or end (desc).
   * @param {string} order - Sort order: 'natural'|'asc'|'desc'|'histogram-desc'|'histogram-asc'.
   * @returns {Array} Sorted array of unique values.
   */
  function sortValues(order) {
    let sorted = [...naturalOrder];
    if (order === 'asc') {
      sorted.sort((a, b) => {
        if (a === null) return -1;
        if (b === null) return 1;
        // Sort by display label, not key
        return getDisplayLabel(a).localeCompare(getDisplayLabel(b), undefined, { numeric: true });
      });
    } else if (order === 'desc') {
      sorted.sort((a, b) => {
        if (a === null) return 1;
        if (b === null) return -1;
        return getDisplayLabel(b).localeCompare(getDisplayLabel(a), undefined, { numeric: true });
      });
    } else if (order === 'histogram-desc') {
      sorted.sort((a, b) => {
        const countDiff = valueCounts.get(b) - valueCounts.get(a);
        if (countDiff !== 0) return countDiff;
        if (a === null) return 1;
        if (b === null) return -1;
        return getDisplayLabel(a).localeCompare(getDisplayLabel(b), undefined, { numeric: true });
      });
    } else if (order === 'histogram-asc') {
      sorted.sort((a, b) => {
        const countDiff = valueCounts.get(a) - valueCounts.get(b);
        if (countDiff !== 0) return countDiff;
        if (a === null) return -1;
        if (b === null) return 1;
        return getDisplayLabel(a).localeCompare(getDisplayLabel(b), undefined, { numeric: true });
      });
    }
    return sorted;
  }
  
  /**
   * Renders the checkbox list of filter values sorted by the given order.
   * Each item shows the display label, occurrence count badge (if >1), and a checkbox
   * reflecting current selection state. Re-attaches change listeners on each render.
   * @param {string} order - Sort order for the values list.
   */
  function renderValuesList(order) {
    const sorted = sortValues(order);
    const listEl = dialog.querySelector('.filter-values-list');
    listEl.innerHTML = sorted.map(v => {
      const displayLabel = getDisplayLabel(v).substring(0, 50);
      const count = valueCounts.get(v);
      const countLabel = count > 1 ? ` <span class="filter-value-count">#${count}</span>` : '';
      const checked = selectedValues.has(v) ? 'checked' : '';
      const dataValue = v === null ? '__null__' : String(v).replace(/"/g, '&quot;');
      return `<label class="filter-value-item"><input type="checkbox" data-value="${dataValue}" ${checked}><span>${displayLabel}${countLabel}</span></label>`;
    }).join('');
    
    // Re-attach checkbox listeners
    listEl.querySelectorAll('.filter-value-item input').forEach(cb => {
      cb.addEventListener('change', () => {
        const val = cb.dataset.value === '__null__' ? null : cb.dataset.value;
        if (cb.checked) {
          selectedValues.add(val);
        } else {
          selectedValues.delete(val);
        }
      });
    });
  }
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${tf('relation.filter.dialog_title', {name: st.columnNames[colIdx]})}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="filter-search-row">
      <input type="text" class="filter-search filter-input" placeholder="${t('relation.common.search')}" data-i18n-placeholder="relation.common.search">
      <button class="btn btn-sm filter-search-btn">${t('relation.filter.find_btn')}</button>
      <button class="btn btn-sm filter-search-clear">${t('relation.filter.clear_btn')}</button>
    </div>
    <div class="filter-dialog-actions">
      <button class="btn btn-sm filter-select-all">${t('relation.filter.select_all')}</button>
      <button class="btn btn-sm filter-select-none">${t('relation.filter.select_none')}</button>
      <select class="filter-sort-select filter-sort">
        <option value="natural">${t('relation.filter.natural_order')}</option>
        <option value="asc">${t('relation.filter.ascending')}</option>
        <option value="desc">${t('relation.filter.descending')}</option>
        <option value="histogram-desc">${t('relation.filter.histogram_desc')}</option>
        <option value="histogram-asc">${t('relation.filter.histogram_asc')}</option>
      </select>
    </div>
    <div class="filter-values-list"></div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline filter-clear">${t('relation.filter.clear_column')}</button>
      <button class="btn btn-outline filter-clear-all">${t('relation.filter.clear_all')}</button>
      <button class="btn btn-outline filter-cancel">${t('relation.filter.cancel_btn')}</button>
      <button class="btn btn-primary filter-apply">${t('relation.filter.apply_btn')}</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  renderValuesList('natural');
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  dialog.querySelector('.filter-cancel').addEventListener('click', () => dialog.remove());
  dialog.querySelector('.filter-clear').addEventListener('click', () => {
    delete getFilters(st)[colIdx];
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  dialog.querySelector('.filter-clear-all').addEventListener('click', () => {
    setFilters(st, {});
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  
  // Search functionality - declare early so sort handler can use it
  let lastSearchIndex = -1;
  let lastSearchTerm = '';
  
  dialog.querySelector('.filter-sort').addEventListener('change', (e) => {
    // Get currently highlighted value before re-render
    const highlightedItem = dialog.querySelector('.filter-value-item.search-highlight input');
    const highlightedValue = highlightedItem ? highlightedItem.dataset.value : null;
    
    renderValuesList(e.target.value);
    
    // Restore highlight and scroll to preserved item
    if (highlightedValue !== null) {
      const listEl = dialog.querySelector('.filter-values-list');
      const items = listEl.querySelectorAll('.filter-value-item');
      for (let i = 0; i < items.length; i++) {
        const input = items[i].querySelector('input');
        if (input && input.dataset.value === highlightedValue) {
          items[i].classList.add('search-highlight');
          items[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
          lastSearchIndex = i;
          break;
        }
      }
    }
  });
  
  dialog.querySelector('.filter-select-all').addEventListener('click', () => {
    dialog.querySelectorAll('.filter-value-item input').forEach(cb => {
      cb.checked = true;
      const val = cb.dataset.value === '__null__' ? null : cb.dataset.value;
      selectedValues.add(val);
    });
  });
  
  dialog.querySelector('.filter-select-none').addEventListener('click', () => {
    dialog.querySelectorAll('.filter-value-item input').forEach(cb => cb.checked = false);
    selectedValues.clear();
  });
  
  /**
   * Clears the search input, removes all search highlights, resets the search index,
   * and scrolls the filter values list back to the top.
   */
  const clearSearch = () => {
    const searchInput = dialog.querySelector('.filter-search');
    const listEl = dialog.querySelector('.filter-values-list');
    const items = listEl.querySelectorAll('.filter-value-item');
    
    searchInput.value = '';
    lastSearchIndex = -1;
    lastSearchTerm = '';
    items.forEach(item => item.classList.remove('search-highlight'));
    listEl.scrollTop = 0;
  };
  
  /**
   * Performs a "Find Next" search through the filter value items.
   * Starts searching from the item after the last match, wraps around to the beginning
   * if no match is found after the current position. Highlights the found item and
   * scrolls it into view. Resets the search index when the search term changes.
   */
  const performSearch = () => {
    const searchInput = dialog.querySelector('.filter-search');
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (!searchTerm) {
      clearSearch();
      return;
    }
    
    const listEl = dialog.querySelector('.filter-values-list');
    const items = listEl.querySelectorAll('.filter-value-item');
    
    // If search term changed, reset
    if (searchTerm !== lastSearchTerm) {
      lastSearchIndex = -1;
      lastSearchTerm = searchTerm;
      // Remove previous highlights
      items.forEach(item => item.classList.remove('search-highlight'));
    }
    
    // Find next matching item starting from lastSearchIndex + 1
    let foundIndex = -1;
    for (let i = lastSearchIndex + 1; i < items.length; i++) {
      const text = items[i].textContent.toLowerCase();
      if (text.includes(searchTerm)) {
        foundIndex = i;
        break;
      }
    }
    
    // If not found, wrap around to beginning
    if (foundIndex === -1) {
      for (let i = 0; i <= lastSearchIndex && i < items.length; i++) {
        const text = items[i].textContent.toLowerCase();
        if (text.includes(searchTerm)) {
          foundIndex = i;
          break;
        }
      }
    }
    
    if (foundIndex !== -1) {
      // Remove previous highlights
      items.forEach(item => item.classList.remove('search-highlight'));
      
      // Highlight and scroll to found item
      const foundItem = items[foundIndex];
      foundItem.classList.add('search-highlight');
      foundItem.scrollIntoView({ block: 'center', behavior: 'smooth' });
      foundItem.querySelector('input')?.focus();
      lastSearchIndex = foundIndex;
    }
  };
  
  dialog.querySelector('.filter-search-btn').addEventListener('click', performSearch);
  dialog.querySelector('.filter-search-clear').addEventListener('click', clearSearch);
  dialog.querySelector('.filter-search').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      performSearch();
    }
  });
  
  dialog.querySelector('.filter-apply').addEventListener('click', () => {
    if (selectedValues.size === 0 || selectedValues.size === naturalOrder.length) {
      delete getFilters(st)[colIdx];
      logOperation(st, { op: 'filter_clear', column: st.columnNames[colIdx] });
    } else {
      getFilters(st)[colIdx] = { type: 'values', values: [...selectedValues] };
      logOperation(st, { op: 'filter_values', column: st.columnNames[colIdx], values: [...selectedValues] });
    }
    
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
}

/**
 * Opens a comparison-based filter dialog for numeric, date, datetime, or time columns.
 * Supports operators: eq, neq, gt, gte, lt, lte, between. For 'between', shows a second
 * value input. Adapts input type based on column type (number/date/datetime-local/time).
 * Stores filter as {type: 'criteria', criteria: {comparison, value, value2?}}.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showFilterComparisonDialog(colIdx, st = state) {
  closeAllMenus();
  
  const type = st.columnTypes[colIdx];
  const name = st.columnNames[colIdx];
  const currentFilter = getFilters(st)[colIdx];
  
  const isDateTime = type === 'date' || type === 'datetime' || type === 'time';
  let inputType = 'number';
  if (type === 'date') inputType = 'date';
  if (type === 'datetime') inputType = 'datetime-local';
  if (type === 'time') inputType = 'time';
  
  const currentComparison = currentFilter?.criteria?.comparison || 'eq';
  const currentValue = currentFilter?.criteria?.value || '';
  const currentValue2 = currentFilter?.criteria?.value2 || '';
  
  const dialog = document.createElement('div');
  dialog.className = 'filter-dialog';
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${tf('relation.filter.dialog_title', {name: name})}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="filter-comparison-form">
      <div class="filter-form-row">
        <label>${t('relation.filter.operator')}</label>
        <select class="filter-comparison-op filter-select">
          <option value="eq" ${currentComparison === 'eq' ? 'selected' : ''}>${t('relation.filter.op_equal')}</option>
          <option value="neq" ${currentComparison === 'neq' ? 'selected' : ''}>${t('relation.filter.op_not_equal')}</option>
          <option value="gt" ${currentComparison === 'gt' ? 'selected' : ''}>${t('relation.filter.op_greater')}</option>
          <option value="gte" ${currentComparison === 'gte' ? 'selected' : ''}>${t('relation.filter.op_greater_equal')}</option>
          <option value="lt" ${currentComparison === 'lt' ? 'selected' : ''}>${t('relation.filter.op_less')}</option>
          <option value="lte" ${currentComparison === 'lte' ? 'selected' : ''}>${t('relation.filter.op_less_equal')}</option>
          <option value="between" ${currentComparison === 'between' ? 'selected' : ''}>${t('relation.filter.op_between')}</option>
        </select>
      </div>
      <div class="filter-form-row">
        <label class="filter-value-label">${t('relation.filter.value_label')}</label>
        <input type="${inputType}" class="filter-comparison-value filter-input" value="${currentValue}" ${type === 'float' || type === 'range' ? 'step="0.001"' : ''}>
      </div>
      <div class="filter-form-row filter-value2-row" style="display: ${currentComparison === 'between' ? 'flex' : 'none'}">
        <label>${t('relation.filter.to_label')}</label>
        <input type="${inputType}" class="filter-comparison-value2 filter-input" value="${currentValue2}" ${type === 'float' || type === 'range' ? 'step="0.001"' : ''}>
      </div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline filter-clear">${t('relation.filter.clear_column')}</button>
      <button class="btn btn-outline filter-clear-all">${t('relation.filter.clear_all')}</button>
      <button class="btn btn-outline filter-cancel">${t('relation.filter.cancel_btn')}</button>
      <button class="btn btn-primary filter-apply">${t('relation.filter.apply_btn')}</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  const opSelect = dialog.querySelector('.filter-comparison-op');
  const value2Row = dialog.querySelector('.filter-value2-row');
  const valueLabel = dialog.querySelector('.filter-value-label');
  const valueInput = dialog.querySelector('.filter-comparison-value');
  
  dialog.querySelector('.filter-clear').addEventListener('click', () => {
    delete getFilters(st)[colIdx];
    logOperation(st, { op: 'filter_clear', column: st.columnNames[colIdx] });
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  dialog.querySelector('.filter-clear-all').addEventListener('click', () => {
    logOperation(st, { op: 'filter_clear_all' });
    setFilters(st, {});
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  
  opSelect.addEventListener('change', () => {
    const isBetween = opSelect.value === 'between';
    value2Row.style.display = isBetween ? 'flex' : 'none';
    valueLabel.textContent = isBetween ? t('relation.filter.from_label') : t('relation.filter.value_label');
    valueInput.focus();
  });
  
  // Focus value input by default
  valueInput.focus();
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  dialog.querySelector('.filter-cancel').addEventListener('click', () => dialog.remove());
  
  dialog.querySelector('.filter-apply').addEventListener('click', () => {
    const comparison = opSelect.value;
    const value = dialog.querySelector('.filter-comparison-value').value;
    const value2 = dialog.querySelector('.filter-comparison-value2').value;
    
    if (!value) {
      dialog.remove();
      return;
    }
    
    const criteria = { comparison, value };
    if (comparison === 'between' && value2) {
      criteria.value2 = value2;
    }
    
    getFilters(st)[colIdx] = { type: 'criteria', criteria };
    logOperation(st, { op: 'filter_comparison', column: st.columnNames[colIdx], comparison, value, value2: criteria.value2 || null });
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
}

/**
 * Opens a text criteria filter dialog for string/textarea columns.
 * Supports operators: includes, equals, startsWith, endsWith, regex.
 * Has a case-sensitive toggle and shows a regex help section with pattern examples
 * when regex mode is selected. Validates regex patterns before applying.
 * Stores filter as {type: 'criteria', criteria: {textOp, textValue, caseSensitive}}.
 * Issue: Uses alert() for invalid regex instead of showToast for consistency.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showFilterTextCriteriaDialog(colIdx, st = state) {
  closeAllMenus();
  
  const name = st.columnNames[colIdx];
  const existingFilter = getFilters(st)[colIdx];
  
  // Get current filter values if any
  let currentOp = 'includes';
  let currentValue = '';
  let currentCaseSensitive = false;
  
  if (existingFilter?.type === 'criteria' && existingFilter.criteria.textOp) {
    currentOp = existingFilter.criteria.textOp;
    currentValue = existingFilter.criteria.textValue || '';
    currentCaseSensitive = existingFilter.criteria.caseSensitive || false;
  }
  
  const dialog = document.createElement('div');
  dialog.className = 'filter-dialog';
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${tf('relation.filter.dialog_title', {name: name})}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="filter-comparison-form">
      <div class="filter-form-row">
        <label>${t('relation.filter.operator')}</label>
        <select class="filter-text-op filter-select">
          <option value="includes" ${currentOp === 'includes' ? 'selected' : ''}>${t('relation.filter.text_includes')}</option>
          <option value="equals" ${currentOp === 'equals' ? 'selected' : ''}>${t('relation.filter.text_equal_to')}</option>
          <option value="startsWith" ${currentOp === 'startsWith' ? 'selected' : ''}>${t('relation.filter.text_starts_with')}</option>
          <option value="endsWith" ${currentOp === 'endsWith' ? 'selected' : ''}>${t('relation.filter.text_ends_with')}</option>
          <option value="regex" ${currentOp === 'regex' ? 'selected' : ''}>${t('relation.filter.text_regex')}</option>
        </select>
      </div>
      <div class="filter-form-row">
        <label class="filter-text-value-label">${t('relation.filter.text_label')}</label>
        <input type="text" class="filter-text-value filter-input" value="${currentValue.replace(/"/g, '&quot;')}" placeholder="${t('relation.filter.enter_text')}">
      </div>
      <div class="filter-form-row filter-case-row">
        <label></label>
        <label class="checkbox-label">
          <input type="checkbox" class="filter-case-sensitive" ${currentCaseSensitive ? 'checked' : ''}>
          ${t('relation.filter.case_sensitive')}
        </label>
      </div>
      <div class="filter-regex-help filter-regex-hint" style="display: ${currentOp === 'regex' ? 'block' : 'none'}">
        <div class="regex-help-title">${t('relation.filter.special_codes')}</div>
        <div class="regex-help-grid">
          <span class="regex-code">\\d</span><span>digit (0-9)</span>
          <span class="regex-code">\\D</span><span>non-digit</span>
          <span class="regex-code">\\w</span><span>word char (a-z, A-Z, 0-9, _)</span>
          <span class="regex-code">\\W</span><span>non-word char</span>
          <span class="regex-code">\\s</span><span>whitespace</span>
          <span class="regex-code">\\S</span><span>non-whitespace</span>
          <span class="regex-code">.</span><span>any character</span>
          <span class="regex-code">^</span><span>start of text</span>
          <span class="regex-code">$</span><span>end of text</span>
          <span class="regex-code">*</span><span>0 or more</span>
          <span class="regex-code">+</span><span>1 or more</span>
          <span class="regex-code">?</span><span>0 or 1</span>
          <span class="regex-code">{n}</span><span>exactly n times</span>
          <span class="regex-code">{n,m}</span><span>n to m times</span>
          <span class="regex-code">[abc]</span><span>a, b, or c</span>
          <span class="regex-code">[^abc]</span><span>not a, b, or c</span>
          <span class="regex-code">(a|b)</span><span>a or b</span>
        </div>
        <div class="regex-help-title" style="margin-top: 6px;">${t('relation.filter.examples')}</div>
        <div class="regex-examples">
          <code>^[A-Z]</code> starts with uppercase<br>
          <code>\\d{3}-\\d{4}</code> phone like 123-4567<br>
          <code>@.*\\.com$</code> ends with @...com
        </div>
      </div>
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline filter-clear">${t('relation.filter.clear_column')}</button>
      <button class="btn btn-outline filter-clear-all">${t('relation.filter.clear_all')}</button>
      <button class="btn btn-outline filter-cancel">${t('relation.filter.cancel_btn')}</button>
      <button class="btn btn-primary filter-apply">${t('relation.filter.apply_btn')}</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  const opSelect = dialog.querySelector('.filter-text-op');
  const regexHint = dialog.querySelector('.filter-regex-hint');
  const valueLabel = dialog.querySelector('.filter-text-value-label');
  
  const textInput = dialog.querySelector('.filter-text-value');
  
  dialog.querySelector('.filter-clear').addEventListener('click', () => {
    delete getFilters(st)[colIdx];
    logOperation(st, { op: 'filter_clear', column: st.columnNames[colIdx] });
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  dialog.querySelector('.filter-clear-all').addEventListener('click', () => {
    logOperation(st, { op: 'filter_clear_all' });
    setFilters(st, {});
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
  
  opSelect.addEventListener('change', () => {
    const isRegex = opSelect.value === 'regex';
    regexHint.style.display = isRegex ? 'block' : 'none';
    valueLabel.textContent = isRegex ? t('relation.filter.pattern_label') : t('relation.filter.text_label');
    textInput.focus();
  });
  
  // Focus text input by default
  textInput.focus();
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  dialog.querySelector('.filter-cancel').addEventListener('click', () => dialog.remove());
  
  dialog.querySelector('.filter-apply').addEventListener('click', () => {
    const textOp = opSelect.value;
    const textValue = dialog.querySelector('.filter-text-value').value;
    const caseSensitive = dialog.querySelector('.filter-case-sensitive').checked;
    
    if (!textValue) {
      dialog.remove();
      return;
    }
    
    // Validate regex if needed
    if (textOp === 'regex') {
      try {
        new RegExp(textValue, caseSensitive ? '' : 'i');
      } catch (e) {
        alert('Invalid regular expression: ' + e.message);
        return;
      }
    }
    
    getFilters(st)[colIdx] = { 
      type: 'criteria', 
      criteria: { textOp, textValue, caseSensitive } 
    };
    logOperation(st, { op: 'filter_text', column: st.columnNames[colIdx], textOp, textValue, caseSensitive });
    setCurrentPage(st, 1);
    dialog.remove();
    renderTable(st);
  });
}

/**
 * Displays or toggles a statistics panel for a column (closes if already open).
 * Renders type-specific statistics:
 * - Numeric (int/float/range/number): box plot, min/max/range/sum, mean/median/mode,
 *   std dev/variance, quartiles/IQR, outliers, skewness/kurtosis distribution shape charts.
 * - Categorical (select/radio): histogram SVG, mode/mode count, dispersion measures
 *   (variation ratio, entropy, Gini-Simpson, IQV), frequency table.
 * - Boolean: histogram, mode, entropy, dispersion measures, frequency table.
 * - String/textarea: unique count, top values, character count stats with box plot,
 *   line count stats (textarea only) with distribution shape.
 * - Date/datetime/time: date box plot, min/max/range, mean/median/mode, std dev,
 *   quartiles/IQR, outliers, distribution shape.
 * - Relation: row count statistics with box plot and distribution shape.
 * Supports violin plot toggle, box plot image download, and info badge popups.
 * Closes on outside click (excluding stats button clicks).
 * Note: Uses global `state` instead of parameterized st for statistics calculation.
 * @param {number} colIdx - Zero-based column index.
 */
export function showStatisticsPanel(colIdx) {
  // Check if panel for this column is already open - if so, close it (toggle behavior)
  const existingPanel = document.querySelector(`.stats-panel[data-col="${colIdx}"]`);
  if (existingPanel) {
    existingPanel.remove();
    return;
  }
  
  closeAllMenus();
  
  const stats = calculateStatistics(colIdx);
  const type = state.columnTypes[colIdx];
  const resolvedBaseType = getMultiBaseType(type);
  const name = state.columnNames[colIdx];
  const displayTitle = getAttI18nTitle(state, colIdx);
  
  const panel = document.createElement('div');
  panel.className = 'stats-panel';
  panel.dataset.col = colIdx;
  
  const nonNullPercent = stats.total > 0 ? ((stats.nonNull / stats.total) * 100).toFixed(2) : '0.00';
  
  const totalLabel = stats.isMulti ? t('relation.stats.total_values') || t('relation.stats.total_records') : t('relation.stats.total_records');
  let statsHtml = `
    <div class="stats-row"><span>${totalLabel}</span><span>${stats.total} (100.00%)</span></div>
    <div class="stats-row"><span>${t('relation.stats.non_null')}</span><span>${stats.nonNull} (${nonNullPercent}%)</span></div>
    <div class="stats-row"><span>${t('relation.stats.null_count')}</span><span>${stats.nullCount} (${stats.nullPercent}%)</span></div>
  `;
  
  if (resolvedBaseType === 'int' || resolvedBaseType === 'float' || resolvedBaseType === 'range' || resolvedBaseType === 'number') {
    statsHtml += generateBoxPlotSVG(stats);
    
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.min')}</span><span>${stats.min?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.max')}</span><span>${stats.max?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.range')}</span><span>${stats.range?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.sum')}</span><span>${stats.sum?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.mean')}</span><span>${stats.mean?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.median')}</span><span>${stats.median?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${stats.mode?.slice(0, 3).join(', ') ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.std_dev')}</span><span>${stats.stdDev?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.variance')}</span><span>${stats.variance?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.q1')}</span><span>${stats.q1?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.q3')}</span><span>${stats.q3?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.iqr')}</span><span>${stats.iqr?.toFixed(3) ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.outliers')}</span><span>${stats.outliers?.length ?? 0}</span></div>
      <div class="stats-row"><span>${t('relation.stats.far_outliers')}</span><span>${stats.farOutliers?.length ?? 0}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.distribution_shape')}</div>
      <div class="shape-charts-row">
        ${generateSkewnessSVG(stats.skewness)}
        ${generateKurtosisSVG(stats.kurtosis)}
      </div>
    `;
  } else if (type === 'select' || type === 'radio') {
    const colOptions = state.options[name] || {};
    const modeDisplay = stats.mode?.map(k => colOptions[k] || k).join(', ') || '—';
    
    // Add histogram
    statsHtml += generateCategoricalHistogramSVG(stats, name, getColumnOptions(state, name));
    
    // Centrality measures
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.centrality')}</div>
      <div class="stats-row"><span>${t('relation.stats.categories')}</span><span>${stats.categoryCount}</span></div>
      <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${modeDisplay}</span></div>
      <div class="stats-row"><span>${t('relation.stats.mode_count')}</span><span>${stats.modeCount} (${stats.modePercent}%)</span></div>
    `;
    
    // Dispersion measures
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.dispersion')}</div>
      <div class="stats-row"><span>${t('relation.stats.variation_ratio')}</span><span>${stats.variationRatio?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.entropy')}</span><span>${stats.entropy?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.max_entropy')}</span><span>${stats.maxEntropy?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.norm_entropy')}</span><span>${stats.normalizedEntropy?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.gini_simpson')}</span><span>${stats.giniSimpson?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.iqv')}</span><span>${stats.iqv?.toFixed(4) ?? '—'}</span></div>
    `;
    
    // Frequency table (combined)
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.freq_table')}</div>
      ${generateFrequencyTableHTML(stats, name, getColumnOptions(state, name))}
    `;
  } else if (type === 'boolean') {
    // Generate boolean histogram (similar to categorical)
    statsHtml += generateBooleanHistogramSVG(stats);
    
    // Basic counts
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.centrality')}</div>
      <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${stats.mode?.join(', ') ?? '—'} (${stats.modePercent}%)</span></div>
      <div class="stats-row"><span>${t('relation.stats.categories')}</span><span>${stats.categoryCount}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.dispersion')}</div>
      <div class="stats-row"><span>${t('relation.stats.entropy')}</span><span>${stats.entropy?.toFixed(4) ?? '—'} bits</span></div>
      <div class="stats-row"><span>${t('relation.stats.max_entropy')}</span><span>${stats.maxEntropy?.toFixed(4) ?? '—'} bits</span></div>
      <div class="stats-row"><span>${t('relation.stats.norm_entropy')}</span><span>${stats.normalizedEntropy?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.gini_simpson')}</span><span>${stats.giniSimpson?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.iqv')}</span><span>${stats.iqv?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.variation_ratio')}</span><span>${stats.variationRatio?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.freq_table')}</div>
      ${generateBooleanFrequencyTableHTML(stats)}
    `;
  } else if (type === 'string' || type === 'textarea') {
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.unique_values')}</span><span>${stats.uniqueCount}</span></div>
    `;
    if (stats.topValues) {
      statsHtml += `<div class="stats-subtitle">${t('relation.stats.top_values')}</div>`;
      stats.topValues.forEach(([val, count]) => {
        statsHtml += `<div class="stats-row stats-row-small"><span>${String(val).substring(0, 20)}</span><span>${count}</span></div>`;
      });
    }
    
    // Length statistics (Unicode character count)
    if (stats.lengthStats) {
      const ls = stats.lengthStats;
      statsHtml += generateBoxPlotSVG(ls);
      statsHtml += `
        <div class="stats-divider"></div>
        <div class="stats-subtitle">${t('relation.stats.char_count_stats')}</div>
        <div class="stats-row"><span>${t('relation.stats.min_chars')}</span><span>${ls.min ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.max_chars')}</span><span>${ls.max ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.range')}</span><span>${ls.range ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.total_chars')}</span><span>${ls.sum ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.mean')}</span><span>${ls.mean?.toFixed(2) ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.median')}</span><span>${ls.median ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${ls.mode?.join(', ') ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.std_dev_sigma')}</span><span>${ls.stdDev?.toFixed(4) ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.variance_sigma')}</span><span>${ls.variance?.toFixed(4) ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.q1')}</span><span>${ls.q1 ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.q3')}</span><span>${ls.q3 ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.iqr')}</span><span>${ls.iqr ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.outliers')}</span><span>${ls.outliers?.length ?? 0}</span></div>
        <div class="stats-row"><span>${t('relation.stats.far_outliers')}</span><span>${ls.farOutliers?.length ?? 0}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-subtitle">${t('relation.stats.distribution_shape')}</div>
        <div class="shape-charts-row">
          ${generateSkewnessSVG(ls.skewness)}
          ${generateKurtosisSVG(ls.kurtosis)}
        </div>
      `;
    }
    
    // Line count statistics (only for textarea)
    if (stats.lineStats) {
      const lns = stats.lineStats;
      statsHtml += generateBoxPlotSVG(lns);
      statsHtml += `
        <div class="stats-divider"></div>
        <div class="stats-subtitle">${t('relation.stats.line_count_stats')}</div>
        <div class="stats-row"><span>${t('relation.stats.min_lines')}</span><span>${lns.min ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.max_lines')}</span><span>${lns.max ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.range')}</span><span>${lns.range ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.total_lines')}</span><span>${lns.sum ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.mean')}</span><span>${lns.mean?.toFixed(2) ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.median')}</span><span>${lns.median ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${lns.mode?.join(', ') ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.std_dev_sigma')}</span><span>${lns.stdDev?.toFixed(4) ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.variance_sigma')}</span><span>${lns.variance?.toFixed(4) ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.q1')}</span><span>${lns.q1 ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.q3')}</span><span>${lns.q3 ?? '—'}</span></div>
        <div class="stats-row"><span>${t('relation.stats.iqr')}</span><span>${lns.iqr ?? '—'}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-row"><span>${t('relation.stats.outliers')}</span><span>${lns.outliers?.length ?? 0}</span></div>
        <div class="stats-row"><span>${t('relation.stats.far_outliers')}</span><span>${lns.farOutliers?.length ?? 0}</span></div>
        <div class="stats-divider"></div>
        <div class="stats-subtitle">${t('relation.stats.distribution_shape')}</div>
        <div class="shape-charts-row">
          ${generateSkewnessSVG(lns.skewness)}
          ${generateKurtosisSVG(lns.kurtosis)}
        </div>
      `;
    }
  } else if (type === 'date' || type === 'datetime' || type === 'time') {
    const label = type === 'time' ? 'Time' : 'Date';
    
    // Box plot for date/time values
    statsHtml += generateDateTimeBoxPlotSVG(stats, type);
    
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${tf('relation.stats.min_date', {label: label})}</span><span>${stats.min ?? '—'}</span></div>
      <div class="stats-row"><span>${tf('relation.stats.max_date', {label: label})}</span><span>${stats.max ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.range')}</span><span>${stats.range ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.mean')}</span><span>${stats.mean ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.median')}</span><span>${stats.median ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${stats.mode?.slice(0, 3).join(', ') ?? '—'}${stats.modeCount ? ' (' + stats.modeCount + '×)' : ''}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.std_dev')}</span><span>${stats.stdDevFormatted ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.q1')}</span><span>${stats.q1 ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.q3')}</span><span>${stats.q3 ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.iqr')}</span><span>${stats.iqr ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.outliers')}</span><span>${stats.outliers?.length ?? 0}</span></div>
      <div class="stats-row"><span>${t('relation.stats.far_outliers')}</span><span>${stats.farOutliers?.length ?? 0}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.distribution_shape')}</div>
      <div class="shape-charts-row">
        ${generateSkewnessSVG(stats.skewness)}
        ${generateKurtosisSVG(stats.kurtosis)}
      </div>
    `;
  } else if (type === 'relation') {
    statsHtml += generateBoxPlotSVG(stats);
    statsHtml += `
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.row_count_stats')}</div>
      <div class="stats-row"><span>${t('relation.stats.min_rows')}</span><span>${stats.min ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.max_rows')}</span><span>${stats.max ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.range')}</span><span>${stats.range ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.total_rows')}</span><span>${stats.sum ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.mean')}</span><span>${stats.mean?.toFixed(2) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.median')}</span><span>${stats.median ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.mode')}</span><span>${stats.mode?.join(', ') ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.std_dev_sigma')}</span><span>${stats.stdDev?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.variance_sigma')}</span><span>${stats.variance?.toFixed(4) ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.q1')}</span><span>${stats.q1 ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.q3')}</span><span>${stats.q3 ?? '—'}</span></div>
      <div class="stats-row"><span>${t('relation.stats.iqr')}</span><span>${stats.iqr ?? '—'}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-row"><span>${t('relation.stats.outliers')}</span><span>${stats.outliers?.length ?? 0}</span></div>
      <div class="stats-row"><span>${t('relation.stats.far_outliers')}</span><span>${stats.farOutliers?.length ?? 0}</span></div>
      <div class="stats-divider"></div>
      <div class="stats-subtitle">${t('relation.stats.distribution_shape')}</div>
      <div class="shape-charts-row">
        ${generateSkewnessSVG(stats.skewness)}
        ${generateKurtosisSVG(stats.kurtosis)}
      </div>
    `;
  }
  
  // Add explanations section
  const explanationsHtml = generateStatsExplanationsHTML(type);
  
  panel.innerHTML = `
    <div class="stats-panel-header">
      <span>${t('relation.stats.statistics_label')} ${displayTitle}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="stats-panel-content">${statsHtml}${explanationsHtml}</div>
  `;
  
  document.body.appendChild(panel);
  
  panel.querySelectorAll('.violin-checkbox').forEach(cb => {
    cb.addEventListener('change', function() {
      const vid = this.getAttribute('data-violin-toggle');
      const violinG = panel.querySelector(`[data-violin-id="${vid}"]`);
      if (violinG) violinG.style.display = this.checked ? '' : 'none';
    });
  });
  
  panel.querySelectorAll('.boxplot-download-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const format = this.dataset.format;
      const bpUid = this.dataset.uid;
      const container = this.closest('.boxplot-container');
      if (!container) return;
      const svgEl = container.querySelector('.boxplot-svg');
      if (!svgEl) return;
      downloadBoxPlotImage(svgEl, format, displayTitle);
    });
  });
  
  panel.querySelector('.btn-close-dialog').addEventListener('click', () => panel.remove());
  
  panel.querySelectorAll('.info-badge[data-info-text]').forEach(badge => {
    badge.style.cursor = 'pointer';
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      const existing = panel.querySelector('.info-badge-popup');
      if (existing) { existing.remove(); return; }
      const popup = document.createElement('div');
      popup.className = 'info-badge-popup';
      popup.textContent = badge.dataset.infoText;
      badge.parentElement.style.position = 'relative';
      badge.parentElement.appendChild(popup);
      document.addEventListener('click', function dismissPopup(ev) {
        if (!popup.contains(ev.target) && ev.target !== badge) {
          popup.remove();
          document.removeEventListener('click', dismissPopup);
        }
      });
    });
  });
  
  document.addEventListener('click', function closePanel(e) {
    if (!panel.contains(e.target) && !e.target.classList.contains('btn-stats')) {
      panel.remove();
      document.removeEventListener('click', closePanel);
    }
  });
}

/**
 * Removes all floating menus and dialogs from the DOM (column menus, filter dialogs,
 * stats panels, row-ops menus, non-selection nested relation dialogs, group column dialogs,
 * color palette dialogs). Also closes open always-visible and checked-actions menus.
 */
export function closeAllMenus() {
  if (_closeActiveColumnMenu) _closeActiveColumnMenu();
  document.querySelectorAll('.column-menu-trigger[aria-expanded="true"]').forEach(trigger => {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
  });
  document.querySelectorAll('.column-menu, .filter-dialog, .stats-panel, .row-ops-menu, .nested-relation-dialog:not(.selection-dialog), .group-cols-dialog, .color-palette-dialog').forEach(el => el.remove());
  document.querySelectorAll('.always-visible-menu.open, .checked-actions-menu.open, .superadmin-options-menu.open').forEach(el => el.classList.remove('open'));
}

/**
 * Removes child-level floating dialogs (column menus, filter dialogs, stats panels,
 * row-ops menus, group column dialogs, color palette dialogs, named color dialogs,
 * info badge popups). Similar to closeAllMenus but includes named-colors-dialog
 * and info-badge-popup while excluding nested-relation-dialog.
 */
export function closeChildDialogs() {
  if (_closeActiveColumnMenu) _closeActiveColumnMenu();
  document.querySelectorAll('.column-menu-trigger[aria-expanded="true"]').forEach(trigger => {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
  });
  document.querySelectorAll('.column-menu, .filter-dialog, .stats-panel, .row-ops-menu, .group-cols-dialog, .color-palette-dialog, .named-colors-dialog, .info-badge-popup').forEach(el => el.remove());
  document.querySelectorAll('.always-visible-menu.open, .checked-actions-menu.open, .superadmin-options-menu.open').forEach(el => el.classList.remove('open'));
}

/**
 * Checks whether any column has an active filter applied.
 * @param {Object} [st=state] - Relation state object.
 * @returns {boolean} True if at least one filter exists.
 */
export function hasActiveFilter(st = state) {
  return Object.keys(getFilters(st)).length > 0;
}

/**
 * Removes a column from the relation and shifts all index-based state accordingly.
 * Removes the column from columnNames, columnTypes, relation.columns, and each row's data.
 * Shifts sort criteria, filters, formatting, group-by columns, group-by selected values,
 * binning configs, and clears selected rows/columns, pivot config, expanded groups,
 * and diagram nodes. Re-applies filters and sorting after removal.
 * Will not remove the last remaining column.
 * @param {number} colIdx - Zero-based column index to remove.
 * @param {Object} [st=state] - Relation state object.
 */
export function removeColumn(colIdx, st = state) {
  if (st.columnNames.length <= 1) return;
  
  const colName = st.columnNames[colIdx];
  
  st.columnNames.splice(colIdx, 1);
  st.columnTypes.splice(colIdx, 1);
  st.columnAtts?.splice(colIdx, 1);
  delete st.options[colName];
  
  st.relation.items = st.relation.items.map(row => {
    const newRow = [...row];
    newRow.splice(colIdx, 1);
    return newRow;
  });
  
  // Keep the surviving attributes (especially formulas), not just their type tokens.
  delete st.relation.columns[colName];
  _deps.buildColumnDependencies?.(st);
  
  setSortCriteria(st, getSortCriteria(st)
    .filter(c => c.column !== colIdx)
    .map(c => ({ ...c, column: c.column > colIdx ? c.column - 1 : c.column })));
  
  const newFilters = {};
  for (const [idx, filter] of Object.entries(getFilters(st))) {
    const i = parseInt(idx);
    if (i < colIdx) newFilters[i] = filter;
    else if (i > colIdx) newFilters[i - 1] = filter;
  }
  setFilters(st, newFilters);
  
  const newFormatting = {};
  for (const [idx, fmt] of Object.entries(getFormatting(st))) {
    const i = parseInt(idx);
    if (i < colIdx) newFormatting[i] = fmt;
    else if (i > colIdx) newFormatting[i - 1] = fmt;
  }
  setFormatting(st, newFormatting);
  
  getSelectedColumns(st).clear();
  setGroupByColumns(st, getGroupByColumns(st)
    .filter(c => c !== colIdx)
    .map(c => c > colIdx ? c - 1 : c));
  
  const newGroupBySelectedValues = {};
  for (const [idx, val] of Object.entries(getGroupBySelectedValues(st))) {
    const i = parseInt(idx);
    if (i < colIdx) newGroupBySelectedValues[i] = val;
    else if (i > colIdx) newGroupBySelectedValues[i - 1] = val;
  }
  setGroupBySelectedValues(st, newGroupBySelectedValues);
  
  // Handle binning config - delete and shift indices
  const newBinning = {};
  for (const [idx, config] of Object.entries(getBinning(st))) {
    const i = parseInt(idx);
    if (i < colIdx) newBinning[i] = config;
    else if (i > colIdx) newBinning[i - 1] = config;
    // Skip i === colIdx to delete it
  }
  setBinning(st, newBinning);
  
  getSelectedRows(st).clear();
  setPivotConfig(st, { rowDim: null, colDim: null });
  setExpandedGroups(st, new Set());
  setDiagramNodes(st, []);
  
  applyFilters(st);
  applySorting(st);
}

/**
 * Removes all currently selected columns by calling removeColumn in reverse index order
 * (highest index first to avoid index shifting issues during sequential removal).
 * @param {Object} [st=state] - Relation state object.
 */
export function removeSelectedColumns(st = state) {
  const cols = [...getSelectedColumns(st)].sort((a, b) => b - a);
  cols.forEach(colIdx => removeColumn(colIdx, st));
}

/**
 * Opens a color palette dialog for selecting a data bar color for a numeric column.
 * Displays all COLOR_PALETTES with WCAG contrast ratio information on each swatch.
 * Shows a "T" indicator on swatches where white text would be used.
 * Applies formatting as a data bar rule on color selection.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showDataBarColorDialog(colIdx, st = state) {
  closeAllMenus();
  
  const dialog = document.createElement('div');
  dialog.className = 'color-palette-dialog';
  
  let palettesHtml = '';
  for (const [key, palette] of Object.entries(COLOR_PALETTES)) {
    palettesHtml += `
      <div class="palette-section" data-palette="${key}">
        <div class="palette-name">${palette.name}</div>
        <div class="palette-colors">
          ${palette.colors.map(c => {
            const textColor = getContrastTextColor(c);
            const ratio = getWcagContrastRatio(c, textColor);
            const wcagLevel = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Below AA';
            const showT = textColor === '#ffffff';
            return `<button class="color-swatch" data-color="${c}" style="background-color: ${c}" title="Contrast ${ratio.toFixed(1)}:1 (${wcagLevel})">${showT ? '<span style="color: white; font-size: 10px; font-weight: bold;">T</span>' : ''}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }
  
  dialog.innerHTML = `
    <div class="color-palette-header">
      <span>${t('relation.dialog.choose_color_databar')}</span>
      <span class="info-badge" title="Contrast calculated per WCAG 2.1 (Web Content Accessibility Guidelines).\nMetric: Contrast Ratio = (L1 + 0.05) / (L2 + 0.05), where L = relative luminance.\nText color is white on dark backgrounds, black on light backgrounds.\nMinimum levels: AA = 4.5:1 (normal text), AA Large = 3:1 (large text).\nRecommended: AAA = 7:1 (normal text), AAA Large = 4.5:1 (large text).\nThe &quot;T&quot; indicator shows white text will be used on that color.">ⓘ</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="color-palettes-container">
      ${palettesHtml}
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  
  dialog.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      getFormatting(st)[colIdx] = [{ condition: {}, style: { dataBar: swatch.dataset.color } }];
      logOperation(st, { op: 'format_databar', column: st.columnNames[colIdx], color: swatch.dataset.color });
      dialog.remove();
      renderTable(st);
    });
  });
}

/**
 * Opens a color palette dialog for applying a background color to filtered/searched result rows.
 * Similar to showDataBarColorDialog but calls applyActiveFilterColor on selection,
 * which persists colors to colored_items based on currently visible rows.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function showActiveFilterColorDialog(colIdx, st = state) {
  closeAllMenus();
  
  const dialog = document.createElement('div');
  dialog.className = 'color-palette-dialog';
  
  let palettesHtml = '';
  for (const [key, palette] of Object.entries(COLOR_PALETTES)) {
    palettesHtml += `
      <div class="palette-section" data-palette="${key}">
        <div class="palette-name">${palette.name}</div>
        <div class="palette-colors">
          ${palette.colors.map(c => {
            const textColor = getContrastTextColor(c);
            const ratio = getWcagContrastRatio(c, textColor);
            const wcagLevel = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Below AA';
            const showT = textColor === '#ffffff';
            return `<button class="color-swatch" data-color="${c}" style="background-color: ${c}" title="Contrast ${ratio.toFixed(1)}:1 (${wcagLevel})">${showT ? '<span style="color: white; font-size: 10px; font-weight: bold;">T</span>' : ''}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }
  
  dialog.innerHTML = `
    <div class="color-palette-header">
      <span>${t('relation.dialog.choose_color_results')}</span>
      <span class="info-badge" title="Contrast calculated per WCAG 2.1 (Web Content Accessibility Guidelines).\nMetric: Contrast Ratio = (L1 + 0.05) / (L2 + 0.05), where L = relative luminance.\nText color is white on dark backgrounds, black on light backgrounds.\nMinimum levels: AA = 4.5:1 (normal text), AA Large = 3:1 (large text).\nRecommended: AAA = 7:1 (normal text), AAA Large = 4.5:1 (large text).\nThe &quot;T&quot; indicator shows white text will be used on that color.">ⓘ</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="color-palettes-container">
      ${palettesHtml}
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  
  dialog.querySelectorAll('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      applyActiveFilterColor(colIdx, swatch.dataset.color, st);
      dialog.remove();
    });
  });
}

/**
 * Applies a color to all currently visible (filtered/searched) rows for a specific column.
 * Persists colors in st.relation.colored_items[colName] as [{id, color}] entries.
 * If filters or quick search are active, colors only the visible rows; otherwise all rows.
 * Requires an 'id' column to identify rows. Updates existing color entries or creates new ones.
 * Issue: Uses alert() for missing 'id' column instead of showToast.
 * @param {number} colIdx - Zero-based column index.
 * @param {string} color - CSS color string to apply.
 * @param {Object} [st=state] - Relation state object.
 */
export function applyActiveFilterColor(colIdx, color, st = state) {
  const colName = st.columnNames[colIdx];
  const idColIdx = st.columnNames.indexOf('id');
  
  if (idColIdx < 0) {
    alert('No "id" column found. Cannot persist color.');
    return;
  }
  
  if (!st.relation.colored_items) {
    st.relation.colored_items = {};
  }
  if (!st.relation.colored_items[colName]) {
    st.relation.colored_items[colName] = [];
  }
  
  const coloredItems = st.relation.colored_items[colName];
  
  // Apply to current results: if filters/search active, use sorted indices; otherwise all items
  const hasFiltersOrSearch = hasActiveFilter(st) || getQuickSearchText(st).length > 0;
  const indicesToColor = hasFiltersOrSearch 
    ? getSortedIndices(st) 
    : st.relation.items.map((_, idx) => idx);
  
  indicesToColor.forEach(rowIdx => {
    const row = st.relation.items[rowIdx];
    const rowId = row[idColIdx];
    
    if (rowId === null || rowId === undefined) return;
    
    const existingIdx = coloredItems.findIndex(item => item.id === rowId);
    if (existingIdx >= 0) {
      coloredItems[existingIdx].color = color;
    } else {
      coloredItems.push({ id: rowId, color: color });
    }
  });
  
  renderTable(st);
}

/**
 * Toggles a column's group-by status. If already grouped, removes it and deletes its
 * selected values; if not grouped, adds it. Resets groupAllKeepVisible flag, sets
 * page to 1, and re-renders.
 * @param {number} colIdx - Zero-based column index.
 * @param {Object} [st=state] - Relation state object.
 */
export function toggleGroupBy(colIdx, st = state) {
  const currentGroups = getGroupByColumns(st);
  const idx = currentGroups.indexOf(colIdx);
  if (idx >= 0) {
    const newGroups = currentGroups.filter(i => i !== colIdx);
    setGroupByColumns(st, newGroups);
    delete getGroupBySelectedValues(st)[colIdx];
  } else {
    currentGroups.push(colIdx);
    setGroupByColumns(st, currentGroups);
  }
  getUiState(st).groupAllKeepVisible = false;
  setCurrentPage(st, 1);
  renderTable(st);
}

/**
 * Groups by all non-id columns simultaneously. Clears existing group-by selected values
 * and sets groupAllKeepVisible to true (keeps all group values expanded).
 * @param {Object} [st=state] - Relation state object.
 */
export function groupByAllColumns(st = state) {
  const allCols = [];
  st.columnTypes.forEach((type, idx) => {
    if (type !== 'id') {
      allCols.push(idx);
    }
  });
  setGroupByColumns(st, allCols);
  setGroupBySelectedValues(st, {});
  getUiState(st).groupAllKeepVisible = true;
  setCurrentPage(st, 1);
  renderTable(st);
}

/**
 * Expands ALL relation-type columns by computing the Cartesian product of nested rows.
 * Finds all relation columns, collects their nested column schemas, then for each row
 * produces the Cartesian product of all nested relation items. Non-relation columns
 * are preserved as base values. Replaces the entire relation structure, resets all
 * index-based state (sort, filter, formatting, groups), and updates the JSON textarea.
 * Pattern: Cartesian product via iterative array reduce.
 * @param {number} colIdx - Zero-based column index (used for logging, but all relation columns are expanded).
 * @param {Object} [st=state] - Relation state object.
 */
export function expandRelationColumn(colIdx, st = state) {
  // Find ALL relation columns
  const relationColIndices = [];
  st.columnTypes.forEach((type, idx) => {
    if (type === 'relation') {
      relationColIndices.push(idx);
    }
  });
  
  if (relationColIndices.length === 0) return;
  
  // Collect all nested columns from all relation columns
  const allNestedColumns = {};
  st.relation.items.forEach(row => {
    relationColIndices.forEach(relColIdx => {
      const nestedRelation = row[relColIdx];
      if (nestedRelation && nestedRelation.columns) {
        Object.assign(allNestedColumns, nestedRelation.columns);
      }
    });
  });
  
  // Build new column structure: non-relation columns + all nested columns
  const newColumnsObj = {};
  st.columnNames.forEach((name, idx) => {
    if (st.columnTypes[idx] !== 'relation') {
      newColumnsObj[name] = st.columnTypes[idx];
    }
  });
  Object.assign(newColumnsObj, allNestedColumns);
  
  const nestedColNames = Object.keys(allNestedColumns);
  const nonRelationColIndices = [];
  st.columnTypes.forEach((type, idx) => {
    if (type !== 'relation') {
      nonRelationColIndices.push(idx);
    }
  });
  
  // Generate Cartesian product of all relation columns
  let newItems = [];
  
  st.relation.items.forEach(row => {
    // Start with base row (non-relation values)
    const baseValues = nonRelationColIndices.map(idx => row[idx]);
    
    // Collect arrays of rows from each relation column
    const relationRowArrays = relationColIndices.map(relColIdx => {
      const nestedRelation = row[relColIdx];
      if (!nestedRelation || !nestedRelation.items || nestedRelation.items.length === 0) {
        // No nested data - return array with nulls for all nested columns from this relation
        const nestedColCount = nestedRelation?.columns ? Object.keys(nestedRelation.columns).length : 0;
        return [new Array(nestedColCount).fill(null)];
      }
      return nestedRelation.items;
    });
    
    /**
     * Computes the Cartesian product of an array of arrays using iterative reduce.
     * Each element of the result is the concatenation of one element from each input array.
     * @param {Array<Array>} arrays - Array of arrays to combine.
     * @returns {Array<Array>} Array of all possible combinations (flattened row arrays).
     */
    function cartesianProduct(arrays) {
      if (arrays.length === 0) return [[]];
      return arrays.reduce((acc, curr) => {
        const result = [];
        acc.forEach(a => {
          curr.forEach(b => {
            result.push([...a, ...b]);
          });
        });
        return result;
      }, [[]]);
    }
    
    const cartesian = cartesianProduct(relationRowArrays);
    
    // Create new rows combining base values with cartesian product results
    cartesian.forEach(nestedValues => {
      // Map nested values to correct positions based on column names
      const newRow = [...baseValues];
      
      // Add values for each nested column (in order of allNestedColumns)
      let offset = 0;
      relationColIndices.forEach(relColIdx => {
        const nestedRelation = row[relColIdx];
        if (nestedRelation && nestedRelation.columns) {
          const nestedColNamesForThis = Object.keys(nestedRelation.columns);
          nestedColNamesForThis.forEach((ncName, ncIdx) => {
            const targetIdx = nestedColNames.indexOf(ncName);
            if (targetIdx >= 0) {
              const valueIdx = offset + ncIdx;
              if (valueIdx < nestedValues.length) {
                newRow[nonRelationColIndices.length + targetIdx] = nestedValues[valueIdx];
              }
            }
          });
          offset += nestedColNamesForThis.length;
        }
      });
      
      // Fill any missing nested columns with null
      while (newRow.length < nonRelationColIndices.length + nestedColNames.length) {
        newRow.push(null);
      }
      
      newItems.push(newRow);
    });
  });
  
  st.relation = {
    pot: 'relation',
    columns: newColumnsObj,
    items: newItems
  };
  
  st.columnNames = Object.keys(newColumnsObj);
  st.columnTypes = Object.values(newColumnsObj);
  setFilteredIndices(st, [...Array(newItems.length).keys()]);
  setSortedIndices(st, [...getFilteredIndices(st)]);
  setSelectedRows(st, new Set());
  setSortCriteria(st, []);
  setFilters(st, {});
  setFormatting(st, {});
  setGroupByColumns(st, []);
  setGroupBySelectedValues(st, {});
  setCurrentPage(st, 1);
  
  el('.relation-json').value = JSON.stringify(st.relation, null, 2);
  renderTable(st);
}

/**
 * Expands a single relation-type column by flattening its nested rows into the parent.
 * For each parent row, creates one output row per nested item (or one row with nulls
 * if no nested items). Removes the relation column and adds all nested columns.
 * Resets all index-based state and updates the JSON textarea.
 * @param {number} colIdx - Zero-based column index of the relation column to expand.
 * @param {Object} [st=state] - Relation state object.
 */
export function expandRelationColumnThis(colIdx, st = state) {
  if (st.columnTypes[colIdx] !== 'relation') return;

  const nestedColumns = {};
  st.relation.items.forEach(row => {
    const nestedRelation = row[colIdx];
    if (nestedRelation && nestedRelation.columns) {
      Object.assign(nestedColumns, nestedRelation.columns);
    }
  });

  const newColumnsObj = {};
  st.columnNames.forEach((name, idx) => {
    if (idx !== colIdx) {
      newColumnsObj[name] = st.columnTypes[idx];
    }
  });
  Object.assign(newColumnsObj, nestedColumns);

  const nestedColNames = Object.keys(nestedColumns);
  const otherColIndices = st.columnNames.map((_, idx) => idx).filter(idx => idx !== colIdx);

  let newItems = [];

  st.relation.items.forEach(row => {
    const baseValues = otherColIndices.map(idx => row[idx]);
    const nestedRelation = row[colIdx];

    if (!nestedRelation || !nestedRelation.items || nestedRelation.items.length === 0) {
      const newRow = [...baseValues];
      nestedColNames.forEach(() => newRow.push(null));
      newItems.push(newRow);
      return;
    }

    const nestedRelColNames = Object.keys(nestedRelation.columns || {});

    nestedRelation.items.forEach(subRow => {
      const newRow = [...baseValues];
      nestedColNames.forEach(ncName => {
        const subIdx = nestedRelColNames.indexOf(ncName);
        newRow.push(subIdx >= 0 && subIdx < subRow.length ? subRow[subIdx] : null);
      });
      newItems.push(newRow);
    });
  });

  st.relation = {
    pot: 'relation',
    columns: newColumnsObj,
    items: newItems
  };

  st.columnNames = Object.keys(newColumnsObj);
  st.columnTypes = Object.values(newColumnsObj);
  setFilteredIndices(st, [...Array(newItems.length).keys()]);
  setSortedIndices(st, [...getFilteredIndices(st)]);
  setSelectedRows(st, new Set());
  setSortCriteria(st, []);
  setFilters(st, {});
  setFormatting(st, {});
  setGroupByColumns(st, []);
  setGroupBySelectedValues(st, {});
  setCurrentPage(st, 1);

  el('.relation-json').value = JSON.stringify(st.relation, null, 2);
  renderTable(st);
}

/**
 * Opens a dialog for grouping selected columns into a nested relation column.
 * Shows the selected column names and prompts for a new relation column name
 * (defaults to 'nested_data'). Calls groupColumnsIntoRelation on confirm.
 * @param {Object} [st=state] - Relation state object.
 */
export function showGroupColumnsDialog(st = state) {
  closeAllMenus();
  
  const selectedCols = [...getSelectedColumns(st)];
  if (selectedCols.length === 0) return;
  
  const dialog = document.createElement('div');
  dialog.className = 'group-cols-dialog';
  
  const colNames = selectedCols.map(i => st.columnNames[i]).join(', ');
  
  dialog.innerHTML = `
    <div class="filter-dialog-header">
      <span>${t('relation.dialog.group_columns')}</span>
      <button class="btn-close-dialog">✕</button>
    </div>
    <div class="group-cols-content">
      <p>${t('relation.dialog.selected_columns')}: <strong>${colNames}</strong></p>
      <label>New relation column name:</label>
      <input type="text" class="group-col-name relation-input" value="nested_data" />
    </div>
    <div class="filter-dialog-footer">
      <button class="btn btn-outline group-cancel">Cancel</button>
      <button class="btn btn-primary group-apply">Group</button>
    </div>
  `;
  
  document.body.appendChild(dialog);
  
  dialog.querySelector('.btn-close-dialog').addEventListener('click', () => dialog.remove());
  dialog.querySelector('.group-cancel').addEventListener('click', () => dialog.remove());
  
  dialog.querySelector('.group-apply').addEventListener('click', () => {
    const newColName = dialog.querySelector('.group-col-name').value.trim() || 'nested_data';
    groupColumnsIntoRelation(selectedCols, newColName, st);
    dialog.remove();
  });
}

/**
 * Groups multiple columns into a single nested relation column.
 * For each row, extracts the values from the specified columns into a nested relation
 * with one item, removes those columns from the parent, and appends the new relation
 * column. Resets all index-based state and updates the JSON textarea.
 * This is the inverse of expandRelationColumnThis.
 * @param {number[]} colIndices - Array of zero-based column indices to group.
 * @param {string} newColName - Name for the new relation column.
 * @param {Object} [st=state] - Relation state object.
 */
export function groupColumnsIntoRelation(colIndices, newColName, st = state) {
  const nestedColumnNames = colIndices.map(i => st.columnNames[i]);
  const nestedColumnTypes = colIndices.map(i => st.columnTypes[i]);
  
  const nestedColumns = {};
  nestedColumnNames.forEach((name, i) => {
    nestedColumns[name] = nestedColumnTypes[i];
  });
  
  const newItems = st.relation.items.map(row => {
    const nestedRow = colIndices.map(i => row[i]);
    const nestedRelation = {
      pot: 'relation',
      columns: nestedColumns,
      items: [nestedRow]
    };
    
    const newRow = row.filter((_, i) => !colIndices.includes(i));
    newRow.push(nestedRelation);
    return newRow;
  });
  
  const newColumnsObj = {};
  st.columnNames.forEach((name, i) => {
    if (!colIndices.includes(i)) {
      newColumnsObj[name] = st.columnTypes[i];
    }
  });
  newColumnsObj[newColName] = 'relation';
  
  st.relation = {
    pot: 'relation',
    columns: newColumnsObj,
    items: newItems
  };
  
  st.columnNames = Object.keys(newColumnsObj);
  st.columnTypes = Object.values(newColumnsObj);
  setFilteredIndices(st, [...Array(newItems.length).keys()]);
  setSortedIndices(st, [...getFilteredIndices(st)]);
  setSelectedRows(st, new Set());
  setSelectedColumns(st, new Set());
  setSortCriteria(st, []);
  setFilters(st, {});
  setFormatting(st, {});
  setGroupByColumns(st, []);
  setGroupBySelectedValues(st, {});
  setCurrentPage(st, 1);
  
  el('.relation-json').value = JSON.stringify(st.relation, null, 2);
  renderTable(st);

}
