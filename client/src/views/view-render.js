/**
 * @file view-render.js — View rendering & dispatch
 *
 * Extracted from the relation-builder entry module. Owns the "render" layer for
 * the GLOBAL `state` relation: building the view tab bar, switching the active
 * view, and the thin per-view render dispatchers (cards/pivot/correlation/
 * analysis/ai/saved). Nested relation instances have their own dispatch in
 * `views/relation-instance.js`.
 *
 * Host-owned helpers that live in the entry module (the scoped DOM accessors
 * `el`/`elMain`/`elAllMain` and the `VIEW_DISPLAY_NAMES`/`VIEW_TAB_ICONS` value
 * objects) are injected via {@link setViewRenderDeps}; everything else is
 * imported directly. The extracted functions are re-imported into the entry
 * module under identical names, so every existing call site and dependency
 * injection block keeps working untouched.
 */

import { refreshTemplateCommands, renderTemplateTopBar } from '../core/templates.js';
import { DEFAULT_REL_OPTIONS, TEMPLATE_ALWAYS_VISIBLE_OPS } from '../core/constants.js';
import { hasNewFastEligibleAttributes } from '../core/column-introspection.js';
import { state, relationInstances, getCurrentView, setCurrentView, getQuickSearchText } from '../core/state.js';
import { applyQuickSearch } from '../core/filtering.js';
import { shouldShowLessonIcon, showLessonPanel } from '../ui/lesson-panel.js';
import { buildAlwaysVisibleOptionsHtml, buildSuperadminOptionsHtml, refreshSuperadminMenu, handleAlwaysVisibleAction } from '../ui/advanced-search.js';
import { closeAllMenus } from '../ui/column-menu.js';
import { showKeyboardHelpTooltip, hideKeyboardHelpTooltip } from '../ui/keyboard-help-tooltip.js';
import { renderCardsView } from './cards.js';
import { renderTable } from './table.js';
import { renderSpreadsheet, unmountSpreadsheet } from './spreadsheet.js';
import { initPivotConfig } from './pivot.js';
import { initCorrelationConfig } from './correlation.js';
import { initMatrixView, initMultivariateView } from './matrix.js';
import { initDiagramView, renderStructure } from './structure.js';
import { renderAgendaView } from './agenda.js';
import { initAIView } from './ai.js';
import { initSavedView } from './saved.js';

/** Translation helper bound to the global `window.t` (with passthrough fallback). */
function t(key) { return (window.t || function (x) { return x; })(key); }

// Host-owned dependencies injected from the entry module.
let _el;
let _elMain;
let _elAllMain;
let VIEW_DISPLAY_NAMES = {};
let VIEW_TAB_ICONS = {};

/**
 * Injects host-owned dependencies (scoped DOM accessors and the view label/icon
 * value objects) from the entry module. Must be called once at startup before
 * any of the exported render functions run.
 * @param {object} deps - Dependency bag
 */
export function setViewRenderDeps(deps) {
  _el = deps.el;
  _elMain = deps.elMain;
  _elAllMain = deps.elAllMain;
  VIEW_DISPLAY_NAMES = deps.VIEW_DISPLAY_NAMES;
  VIEW_TAB_ICONS = deps.VIEW_TAB_ICONS;
}

function el(...a) { return _el(...a); }
function elMain(...a) { return _elMain(...a); }
function elAllMain(...a) { return _elAllMain(...a); }

/**
 * Renders the view tab bar (Table, Cards, Pivot, Analysis, AI, Saved, etc.)
 * dynamically based on rel_options.general_view_options. Creates left section (tabs)
 * and right section (quick search, always-visible options, keyboard help badge).
 * Hides Cards tab when hierarchy mode is active.
 * @note Only operates on the global `state` — not parametrized for instances
 */
export function renderViewTabs() {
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
  const hasSpreadsheetView = viewOptions.some(v => v.toLowerCase() === 'spreadsheet');
  const showSearchAndActions = hasTableView || hasCardsView || hasSpreadsheetView;
  const initialView = viewOptions[0]?.toLowerCase() || 'table';
  const searchActionsDisplay = (initialView === 'table' || initialView === 'cards' || initialView === 'spreadsheet') ? '' : 'display: none;';
  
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
      hintBtn.addEventListener('click', () => {
        hintBtn.focus({ preventScroll: true });
        showLessonPanel(state);
      });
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
      } else if (currentView === 'spreadsheet') {
        renderSpreadsheet(state);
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
      } else if (currentView === 'spreadsheet') {
        renderSpreadsheet(state);
      } else {
        renderTable(state);
      }
    });
  }
  
  // Add always-visible options select (only for table/cards views)
  const alwaysVisibleOptions = getEffectiveAlwaysVisibleOptions(state.rel_options, state);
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
        refreshTemplateCommands(state);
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
        refreshTemplateCommands(state);
          const isOpen = saMenu.classList.contains('open');
        closeAllMenus();
        if (!isOpen) {
          const options = state.rel_options.general_superadmin_options || DEFAULT_REL_OPTIONS.general_superadmin_options;
          refreshSuperadminMenu(saMenu, options, state);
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

/**
 * Resolves the effective list of always-visible action options for a relation.
 * The template operations (Manage/Enter/Exit/Apply) are gated by the relation's
 * `show_templates` flag. When templates are enabled the four ops are seeded into
 * `general_always_visible_options` up front by mergeRelOptions, so here we simply
 * pass the checklist through — this lets a user uncheck an individual template op
 * and have it disappear from the actions menu (checklist state == menu state).
 * When templates are disabled, every template op is stripped out even if it still
 * lingers in the relation's `general_always_visible_options` checklist.
 * @param {object} relOptions - The relation's rel_options object
 * @param {object} [stateOrRelation] - Relation state or definition used to gate `'New Fast'`
 * @returns {string[]} The effective always-visible option keys
 */
export function getEffectiveAlwaysVisibleOptions(relOptions, stateOrRelation) {
  const base = (relOptions && relOptions.general_always_visible_options) || DEFAULT_REL_OPTIONS.general_always_visible_options;
  let options = (!relOptions || !relOptions.show_templates)
    ? base.filter(op => !TEMPLATE_ALWAYS_VISIBLE_OPS.includes(op))
    : [...base];
  if (stateOrRelation !== undefined && !hasNewFastEligibleAttributes(stateOrRelation)) {
    options = options.filter(op => op !== 'New Fast');
  }
  return options;
}

/**
 * Switches the active view (table/cards/pivot/analysis/ai/saved/structure/agenda) for the global state.
 * Updates tab active states, toggles view content visibility, and shows/hides search/action bars.
 * Triggers view-specific rendering (e.g., renderCardsView, initPivotConfig, renderAnalysis).
 * @param {string} viewName - View key (e.g., 'table', 'cards', 'pivot')
 */
export function switchView(viewName) {
  // The main state is a shallow snapshot. ƒ + replaces the instance's column arrays.
  const live = relationInstances.get(state.uid);
  const active = live && live.container === state.container && live.relation === state.relation ? live : state;
  if (viewName !== 'spreadsheet') {
    unmountSpreadsheet(active);
  }
  setCurrentView(state, viewName);
  renderTemplateTopBar(state);
  
  // Update tab states (scoped to main panel, skipping nested relations)
  elAllMain('.view-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  
  // Show/hide search, new button, actions and help badge based on view (only for table/cards)
  const isTableOrCards = viewName === 'table' || viewName === 'cards' || viewName === 'spreadsheet';
  const helpBadge = elMain('.keyboard-help-badge');
  if (helpBadge) {
    helpBadge.style.display = viewName === 'table' ? '' : 'none';
  }
  const searchWrapper = elMain('.quick-search-wrapper');
  if (searchWrapper) {
    searchWrapper.style.display = isTableOrCards ? '' : 'none';
    const searchInput = searchWrapper.querySelector('.quick-search-input');
    const clearBtn = searchWrapper.querySelector('.quick-search-clear');
    const activeSearch = getQuickSearchText(state) || '';
    if (searchInput && searchInput.value !== activeSearch) searchInput.value = activeSearch;
    if (clearBtn) clearBtn.style.display = activeSearch ? 'block' : 'none';
  }
  const newQuickBtn = elMain('.btn-new-quick');
  if (newQuickBtn) newQuickBtn.style.display = (isTableOrCards && !newQuickBtn.disabled) ? '' : 'none';
  const newFastQuickBtn = elMain('.btn-new-fast-quick');
  if (newFastQuickBtn) newFastQuickBtn.style.display = (isTableOrCards && !newFastQuickBtn.disabled) ? '' : 'none';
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
  if (viewName === 'table') {
    renderTable(state);
  } else if (viewName === 'cards') {
    renderCardsView();
  } else if (viewName === 'spreadsheet') {
    renderSpreadsheet(active);
  } else if (viewName === 'pivot') {
    initPivotConfig();
  } else if (viewName === 'analysis') {
    renderAnalysis(state);
  } else if (viewName === 'ai') {
    renderAI(state);
  } else if (viewName === 'saved') {
    renderSaved(state);
  } else if (viewName === 'structure') {
    renderStructure(active, viewEl);
  } else if (viewName === 'agenda') {
    renderAgendaView(state);
  }
}

/**
 * Wrapper for renderCardsView with state parameter.
 * @param {object} [st=state] - Relation state
 */
export function renderCards(st = state) {
  renderCardsView(st);
}

/**
 * Initializes pivot view configuration and binds the help badge toggle.
 * @param {object} [st=state] - Relation state
 */
export function renderPivot(st = state) {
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
export function renderCorrelation(st = state) {
  initCorrelationConfig(st);
}

/**
 * Renders the Analysis view with sub-tabs (pairwise, matrix, clustering, multivariate).
 * Clones and re-binds sub-tab click handlers, initializes the active sub-view,
 * and sets up help badge toggles for each analysis panel.
 * @param {object} [st=state] - Relation state
 */
export function renderAnalysis(st = state) {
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
export function renderAI(st = state) {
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
export function renderSaved(st = state) {
  initSavedView(st);
}
