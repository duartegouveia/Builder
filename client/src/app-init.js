import { initJsonPanel, resetJsonPanel } from './ui/json-panel.js';
import { initBarControls } from './ui/superadmin.js';
/**
   * @file app-init.js — Relation Builder page bootstrap
   *
   * Extracted from the Relation Builder God object. Holds init(), the one-time
   * page bootstrap invoked at the bottom of relation-builder.js: it wires the
   * theme manager, i18n, CDM/schema navigation, sync + datapot inbox panels,
   * the application menu and its code-modeled relations, default relation load,
   * and global event listeners.
   *
   * Pure/importable deps are imported directly. Five host-owned helpers
   * (el, parseRelation, renderPagination, renderViewTabs, setupResizeHandle)
   * and the mutated-in-place `all_entities` registry are injected via setInitDeps().
   * `t`/`tf` are runtime globals.
   */

  import { UTC_OFFSETS } from './calendar-engine.js';
  import { ALL_EPISTEMIC_ENTITIES } from './epistemic/epistemic-entities.js';
  import { DEFAULT_REL_OPTIONS } from './core/constants.js';
  import { generateDemoRelation } from './core/demo.js';
  import { rbacEnforceMenuVisibility, showRbacAdminDialog } from './core/rbac.js';
  import { getCurrentView, getPivotConfig, relationInstances, setManualResizeHeight, state, unregisterRelation } from './core/state.js';
  import { isI18nObject } from './core/utils.js';
  import { initBundleStorageModeFromStorage } from './data/bundle-storage.js';
  import { scheduleSaveRelation, saveManyRelations, hydrateEntities, requestPersistentStorage, isOfflineStoreAvailable } from './data/offline-store.js';
  import { ACTORS_JSON, ADMIN_DATA_MANAGEMENT_JSON, ALL_COMPANIES_JSON, ALL_PRICELISTS_JSON, ALL_PRODUCTS_JSON, ALL_STOCKS_JSON, AUDITLOG_JSON, CATALOG_PRODUCT_CONVERSIONS_JSON, CATEGORIES_JSON, COLOR_OPTIONS_JSON, COMPANY_TYPES_JSON, DISTRIBUTOR_JSON, FEEDBACK_JSON, INTERFACE_CLASS_ACTION_JSON, INTERFACE_CLASS_ACTION_USER_JSON, INTERFACE_CLASS_JSON, INTERFACE_CLASS_USER_JSON, MENUS_JSON, PERMISSIONS_JSON, PRICELISTS_JSON, PRICELIST_PARTNER_JSON, PRICELIST_PRODUCTS_JSON, PRODUCTS_JSON, PRODUCT_BRANDS_JSON, PRODUCT_CATALOG_JSON, PRODUCT_CATEGORY_JSON, PRODUCT_FAMILIES_JSON, PRODUCT_SPECIES_JSON, ROLES_JSON, STOCKS_JSON, STOCK_HISTORIC_INVENTORY_DETAIL_JSON, STOCK_HISTORIC_INVENTORY_JSON, STOCK_IMPORTS_DETAILS_JSON, STOCK_IMPORTS_STATES_DETAILS_JSON, STOCK_IMPORTS_STATES_JSON, STOCK_IMPORTS_TYPES_JSON, STOCK_IMPORT_JSON, STOCK_INVENTORY_DETAIL_JSON, STOCK_INVENTORY_JSON, STOCK_WAREHOUSE_JSON, TEXT_OPTIONS_JSON, USERS_JSON, USER_PREFERENCES_JSON } from './entities_as_json.js';
  import { QA_TEXT_RELATION } from './qa/qa-text-relation.js';
  import { initCdmMenu } from './ui/cdm-menu.js';
  import { initEpistemicMenu } from './ui/epistemic-menu.js';
  import { openRelationInNewTab } from './ui/cell-renderers.js';
  import { initDatapotInbox } from './ui/datapot-inbox.js';
  import { initDatapotsPanel } from './ui/datapot-list-panel.js';
  import { initActionpotsPanel } from './ui/actionpot-panel.js';
  import { initStructurepotsPanel } from './ui/structurepot-panel.js';
  import { initTransactionsPanel } from './ui/transaction-panel.js';
  import { showToast } from './ui/dialogs.js';
  import { showFeedbackManager } from './ui/feedback-manager.js';
  import { showRowEditDialog } from './ui/row-operations.js';
  import { destroySchemaNav, renderSchemaNav } from './ui/schema-nav.js';
  import { initSyncPanel } from './ui/sync-panel.js';
import { initRelationPersistenceIndicator, renderRelationPersistenceIndicator } from './ui/relation-persistence-indicator.js';
  import { initThemeManager } from './ui/theme-manager.js';
  import { addClustersAsColumn, runClustering } from './views/clustering.js';
  import { analyzeAllPairs, calculateCorrelation } from './views/correlation.js';
  import { generatePivotTable, renderPivotValuesConfig } from './views/pivot.js';
  import { initRelationInstance } from './views/relation-instance.js';
  import { renderSpreadsheet } from './views/spreadsheet.js';
  import { renderTable } from './views/table.js';

  /** @type {Object} Dependency-injection container populated by setInitDeps. */
  let _deps = {};
  let all_entities;

  /**
   * Registers host-owned helpers and the all_entities registry used by init().
   * @param {Object} d - Map of 5 host functions + all_entities.
   */
  export function setInitDeps(d) {
    _deps = d || {};
    all_entities = d.all_entities;
  }

function el(...a) { return _deps.el(...a); }
function parseRelation(...a) { return _deps.parseRelation(...a); }
function renderPagination(...a) { return _deps.renderPagination(...a); }
function renderViewTabs(...a) { return _deps.renderViewTabs(...a); }
function setupResizeHandle(...a) { return _deps.setupResizeHandle(...a); }

/**
 * Persists every known entity (bundled + CDM + epistemic + lazily-loaded
 * Schema.org) into IndexedDB for full offline browsing. Triggered ONLY by the
 * explicit "Download all data" menu item — never automatically. Also requests
 * persistent storage so the browser is less likely to evict the offline cache.
 */
async function downloadAllOfflineData() {
  if (!isOfflineStoreAvailable()) {
    showToast('Offline storage is not available in this browser.', 'error');
    return;
  }
  showToast('Downloading all data for offline use…', 'info');
  try {
    // Register the lazy Schema.org entities so they are included in the snapshot.
    try {
      const mod = await import('./schema/schema-registry.js');
      mod.ALL_SCHEMA_ENTITIES.forEach(function (entity) {
        if (entity && entity.name && !all_entities[entity.name]) {
          all_entities[entity.name] = entity;
        }
      });
    } catch (err) {
      console.warn('[offline] Could not load schema entities for download:', err);
    }
    // Register the lazy CDM entities too (deferred at startup, may not be in yet).
    try {
      const cdm = await import('./cdm/cdm-entities.js');
      cdm.ALL_CDM_ENTITIES.forEach(function (entity) {
        if (entity && entity.name && !all_entities[entity.name]) {
          all_entities[entity.name] = entity;
        }
      });
    } catch (err) {
      console.warn('[offline] Could not load CDM entities for download:', err);
    }
    const entries = [];
    Object.keys(all_entities || {}).forEach(function (name) {
      const data = all_entities[name];
      if (data && (data.pot === 'relation' || Array.isArray(data.items))) {
        entries.push({ name: name, data: data });
      }
    });
    const saved = await saveManyRelations(entries);
    await requestPersistentStorage();
    showToast('Saved ' + saved + ' relations for offline use.', 'success');
  } catch (err) {
    console.error('[offline] Download all failed:', err);
    showToast('Failed to download all data for offline use.', 'error');
  }
}

  /**
 * Wires the Preferences language selector to the i18n state and localStorage.
 * On startup, if a persisted `relation_lang` exists AND the translation table
 * actually carries that language, it is loaded into `window.currentLang` and
 * reflected in the dropdown. On change it persists the choice under
 * `relation_lang`, updates `window.currentLang`, re-applies translations and
 * runs the optional `onChange` callback (host re-renders + schema-nav refresh).
 * Safe to call when the selector is absent (no-op).
 * @param {Document} [doc=document] - Document to query (injectable for tests).
 * @param {Function} [onChange] - Host callback run after persist+applyTranslations.
 */
export function wireLangSelector(doc, onChange) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return;
  var langSelector = d.getElementById('lang-selector');
  if (!langSelector) return;
  var saved = localStorage.getItem('relation_lang');
  if (saved && window.RELATION_TRANSLATIONS && window.RELATION_TRANSLATIONS['relation.common.close'] && window.RELATION_TRANSLATIONS['relation.common.close'][saved]) {
    window.currentLang = saved;
    langSelector.value = saved;
  }
  langSelector.addEventListener('change', function(e) {
    window.currentLang = e.target.value;
    localStorage.setItem('relation_lang', e.target.value);
    if (window.applyTranslations) window.applyTranslations();
    if (typeof onChange === 'function') onChange(e);
  });
}

function getSeparatorsEqualErrorMessage() {
  var translated = (typeof window !== 'undefined' && typeof window.t === 'function')
    ? window.t('relation.preferences.separators_equal_error')
    : '';
  return (translated && translated !== 'relation.preferences.separators_equal_error')
    ? translated
    : 'Decimal and thousands separators cannot be the same.';
}

function setSeparatorsErrorUi(doc, message) {
  var decInput = doc.getElementById('decimal-sep-input');
  var thousInput = doc.getElementById('thousands-sep-input');
  var errEl = doc.getElementById('separators-error-msg');
  if (message) {
    if (decInput) decInput.setAttribute('aria-invalid', 'true');
    if (thousInput) thousInput.setAttribute('aria-invalid', 'true');
    if (errEl) {
      errEl.textContent = message;
      errEl.style.display = 'block';
    }
  } else {
    if (decInput) decInput.removeAttribute('aria-invalid');
    if (thousInput) thousInput.removeAttribute('aria-invalid');
    if (errEl) {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
  }
}

/**
 * Validates and commits the decimal/thousands separator pair when both inputs
 * exist, or the individual input when mounted standalone.
 *
 * When both inputs are present and temporarily equal (e.g. mid-swap between
 * `.` and `,`), the invalid pair is NOT persisted to `window.*` or
 * `localStorage` and the inputs are NOT reverted, allowing the user to change
 * the companion input without getting stuck.
 *
 * @param {Document} doc
 * @param {Function} [onValidChange]
 * @returns {{ valid: boolean, error?: string }}
 */
export function syncNumberSeparators(doc, onValidChange) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return { valid: true };
  var decInput = d.getElementById('decimal-sep-input');
  var thousInput = d.getElementById('thousands-sep-input');

  if (decInput && thousInput) {
    var nextDec = decInput.value || '.';
    var nextThous = thousInput.value || ',';
    if (nextDec === nextThous) {
      var msg = getSeparatorsEqualErrorMessage();
      setSeparatorsErrorUi(d, msg);
      return { valid: false, error: msg };
    }
    decInput.value = nextDec;
    thousInput.value = nextThous;
    window.decimalSeparator = nextDec;
    window.thousandsSeparator = nextThous;
    localStorage.setItem('relation_decimal_sep', nextDec);
    localStorage.setItem('relation_thousands_sep', nextThous);
    setSeparatorsErrorUi(d, null);
    if (typeof onValidChange === 'function') onValidChange({ decSep: nextDec, thousSep: nextThous });
    return { valid: true };
  }

  if (decInput) {
    var soloDec = decInput.value || '.';
    if (typeof window.thousandsSeparator === 'string' && window.thousandsSeparator.length > 0 && soloDec === window.thousandsSeparator) {
      var decMsg = getSeparatorsEqualErrorMessage();
      setSeparatorsErrorUi(d, decMsg);
      return { valid: false, error: decMsg };
    }
    window.decimalSeparator = soloDec;
    localStorage.setItem('relation_decimal_sep', soloDec);
    setSeparatorsErrorUi(d, null);
    if (typeof onValidChange === 'function') onValidChange({ decSep: soloDec });
    return { valid: true };
  }

  if (thousInput) {
    var soloThous = thousInput.value || ',';
    if (typeof window.decimalSeparator === 'string' && window.decimalSeparator.length > 0 && soloThous === window.decimalSeparator) {
      var thousMsg = getSeparatorsEqualErrorMessage();
      setSeparatorsErrorUi(d, thousMsg);
      return { valid: false, error: thousMsg };
    }
    window.thousandsSeparator = soloThous;
    localStorage.setItem('relation_thousands_sep', soloThous);
    setSeparatorsErrorUi(d, null);
    if (typeof onValidChange === 'function') onValidChange({ thousSep: soloThous });
    return { valid: true };
  }

  return { valid: true };
}

/**
 * Wires the Preferences decimal-separator input to `window.decimalSeparator`
 * and localStorage. Reflects the current value on startup and persists the
 * choice under `relation_decimal_sep` on change (empty falls back to '.').
 * Safe to call when the input is absent (no-op).
 * @param {Document} [doc=document] - Document to query (injectable for tests).
 * @param {Function} [onValidChange] - Optional callback invoked after valid persistence.
 */
function clearErrorIfPairDistinct(doc) {
  var decInput = doc.getElementById('decimal-sep-input');
  var thousInput = doc.getElementById('thousands-sep-input');
  if (decInput && thousInput && decInput.value && thousInput.value && decInput.value !== thousInput.value) {
    setSeparatorsErrorUi(doc, null);
  }
}

export function wireDecimalSepInput(doc, onValidChange) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return;
  var decimalSepInput = d.getElementById('decimal-sep-input');
  if (!decimalSepInput) return;
  decimalSepInput.value = window.decimalSeparator || '.';
  decimalSepInput.addEventListener('input', function() {
    clearErrorIfPairDistinct(d);
  });
  decimalSepInput.addEventListener('change', function() {
    syncNumberSeparators(d, onValidChange);
  });
}

/**
 * Wires the Preferences thousands-separator input to `window.thousandsSeparator`
 * and localStorage. Reflects the current value on startup and persists the
 * choice under `relation_thousands_sep` on change (empty falls back to ',').
 * Safe to call when the input is absent (no-op).
 * @param {Document} [doc=document] - Document to query (injectable for tests).
 * @param {Function} [onValidChange] - Optional callback invoked after valid persistence.
 */
export function wireThousandsSepInput(doc, onValidChange) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return;
  var thousandsSepInput = d.getElementById('thousands-sep-input');
  if (!thousandsSepInput) return;
  thousandsSepInput.value = window.thousandsSeparator || ',';
  thousandsSepInput.addEventListener('input', function() {
    clearErrorIfPairDistinct(d);
  });
  thousandsSepInput.addEventListener('change', function() {
    syncNumberSeparators(d, onValidChange);
  });
}

/**
 * Wires the Preferences user (actor) input to `window.currentUser` and
 * localStorage. Reflects the current value on startup and persists the choice
 * under `relation_user` on change. This actor is used across the DataPot
 * epistemic layer, so silent loss of persistence must be guarded against.
 * Safe to call when the input is absent (no-op).
 * @param {Document} [doc=document] - Document to query (injectable for tests).
 */
export function wireUserInput(doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return;
  var userInput = d.getElementById('user-input');
  if (!userInput) return;
  userInput.value = window.currentUser || '';
  if (userInput.tagName === 'SELECT' && userInput.value !== window.currentUser) {
    userInput.value = 'DuarteGouveia';
    window.currentUser = userInput.value;
    localStorage.setItem('relation_user', userInput.value);
  }
  userInput.addEventListener('change', function() {
    window.currentUser = userInput.value;
    localStorage.setItem('relation_user', userInput.value);
  });
}

/**
 * Wires the Preferences UTC timezone selector. Populates its options from
 * UTC_OFFSETS, pre-selecting the entry matching `window.currentUserUTC`, then
 * persists the choice under `relation_utc` and updates `window.currentUserUTC`
 * on change. Safe to call when the selector is absent (no-op).
 * @param {Document} [doc=document] - Document to query (injectable for tests).
 */
export function wireUtcSelector(doc) {
  var d = doc || (typeof document !== 'undefined' ? document : null);
  if (!d) return;
  var utcSelector = d.getElementById('utc-selector');
  if (!utcSelector) return;
  UTC_OFFSETS.forEach(function(entry) {
    var opt = d.createElement('option');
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
export function init() {
  try {
  wireLangSelector(document, function() {
    updateRelationTitleH2();
    if (state && state.relation) {
      renderViewTabs();
      renderPagination(state);
      renderTable(state);
    }
    document.querySelectorAll('.ai-input-section').forEach(section => section.dispatchEvent(new Event('languageChanged')));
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

  try { initSyncPanel(); } catch (e) { console.error('[sync-panel] init failed', e); }
  try { initRelationPersistenceIndicator(() => state); } catch (e) { console.error('[persistence-indicator] init failed', e); }
  try { initDatapotInbox(); } catch (e) { console.error('[datapot-inbox] init failed', e); }
  try { initDatapotsPanel(); } catch (e) { console.error('[datapots-panel] init failed', e); }
  try { initActionpotsPanel(); } catch (e) { console.error('[actionpots-panel] init failed', e); }
  try { initStructurepotsPanel(); } catch (e) { console.error('[structurepots-panel] init failed', e); }
  try { initTransactionsPanel(); } catch (e) { console.error('[transactions-panel] init failed', e); }

  var prefsOverlay = document.getElementById('preferences-dialog-overlay');
  var prefsBtn = document.getElementById('preferences-btn');
  var prefsCloseBtn = document.getElementById('preferences-dialog-close');
  var prefsDialog = document.getElementById('preferences-dialog');

  function refreshActiveViewForSeparators() {
    var instances = relationInstances && typeof relationInstances.values === 'function'
      ? Array.from(relationInstances.values()).filter(function(inst) { return inst && inst.relation; })
      : [];
    var targets = instances.length > 0 ? instances : (state && state.relation ? [state] : []);
    targets.forEach(function(inst) {
      if (getCurrentView(inst) === 'spreadsheet') {
        renderSpreadsheet(inst);
      } else {
        renderTable(inst);
      }
    });
    window.dispatchEvent(new Event('numberSeparatorsChanged'));
  }

  function showPreferencesDialog() {
    if (prefsOverlay) {
      var decEl = document.getElementById('decimal-sep-input');
      var thousEl = document.getElementById('thousands-sep-input');
      if (decEl) decEl.value = window.decimalSeparator || '.';
      if (thousEl) thousEl.value = window.thousandsSeparator || ',';
      setSeparatorsErrorUi(document, null);
      prefsOverlay.style.display = 'flex';
      if (window.applyTranslations) window.applyTranslations(prefsOverlay);
    }
  }

  function hidePreferencesDialog(cancelInvalid) {
    if (!prefsOverlay) return;
    var check = syncNumberSeparators(document, refreshActiveViewForSeparators);
    if (!check.valid) {
      if (cancelInvalid) {
        var decEl = document.getElementById('decimal-sep-input');
        var thousEl = document.getElementById('thousands-sep-input');
        if (decEl) decEl.value = window.decimalSeparator || '.';
        if (thousEl) thousEl.value = window.thousandsSeparator || ',';
        setSeparatorsErrorUi(document, null);
        prefsOverlay.style.display = 'none';
        return;
      }
      if (check.error) showToast(check.error, 'error');
      var focusEl = document.getElementById('thousands-sep-input') || document.getElementById('decimal-sep-input');
      if (focusEl) focusEl.focus();
      return;
    }
    prefsOverlay.style.display = 'none';
  }

  if (prefsBtn) prefsBtn.addEventListener('click', showPreferencesDialog);
  if (prefsCloseBtn) prefsCloseBtn.addEventListener('click', function() { hidePreferencesDialog(false); });
  if (prefsOverlay) {
    prefsOverlay.addEventListener('click', function(e) {
      if (e.target === prefsOverlay) hidePreferencesDialog(false);
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && prefsOverlay.style.display !== 'none') hidePreferencesDialog(true);
    });
  }

  wireUserInput(document);

  wireDecimalSepInput(document, refreshActiveViewForSeparators);
  wireThousandsSepInput(document, refreshActiveViewForSeparators);
  initBundleStorageModeFromStorage();
  wireUtcSelector(document);

  initThemeManager();
  const relationContainer = document.querySelector('.relation');
  if (relationContainer) {
    relationContainer.classList.add('relation_' + state.uid);
  }
  
  const textarea = document.querySelector('.relation-json');
  const btnGenerate = document.querySelector('.btn-generate-demo');
  const btnParse = document.querySelector('.btn-parse-relation');

  initJsonPanel(showToast);
  initBarControls();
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
    if (liveData && liveData.pot === 'relation') {
      if (!createMainRelationInstance(liveData)) return;
      // createSecondRelationInstance(liveData);
      // Lazily persist opened relations for offline use (debounced).
      if (name) scheduleSaveRelation(name, liveData);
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
      "recommended": false,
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
        if (!tempState) return showRelationLoadError(previewPanel);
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
          "name": { "pt": "Chinês (aproximação)", "en": "Chinese (approximation)" },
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

  var downloadAllBtn = document.querySelector('[data-testid="menu-download-all-offline"]');
  if (downloadAllBtn) {
    downloadAllBtn.addEventListener('click', function (e) {
      e.preventDefault();
      downloadAllOfflineData();
    });
  }

  rbacEnforceMenuVisibility(document.querySelector('.main-nav-menu'));
  rbacEnforceMenuVisibility(document.querySelector('.superadmin-nav-menu'));

  var schemaNavContainer = document.querySelector('[data-testid="schema-nav-menu"]');
  if (schemaNavContainer) {
    schemaNavContainer.style.display = '';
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
    schemaNavContainer._lazyInit();
  }

  initCdmMenu(loadRelationFromEntity);
  // Register the ~200KB CDM entity registry into all_entities off the critical
  // path. The CDM menu bar is built from a static mapping (no registry needed),
  // and the default first-paint relation never references CDM entities — they are
  // only needed for cross-references and the "download all" snapshot.
  (window.requestIdleCallback || function (cb) { return setTimeout(cb, 0); })(function () {
    import('./cdm/cdm-entities.js').then(function (mod) {
      mod.ALL_CDM_ENTITIES.forEach(function (entity) {
        if (entity && entity.name && !all_entities[entity.name]) {
          all_entities[entity.name] = entity;
        }
      });
    }).catch(function (err) {
      console.warn('[cdm] background entity registration failed:', err);
    });
  });

  ALL_EPISTEMIC_ENTITIES.forEach(function(entity) {
    if (entity && entity.name && !all_entities[entity.name]) {
      all_entities[entity.name] = entity;
    }
  });
  initEpistemicMenu(loadRelationFromEntity);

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
  }

  // Restore any offline-saved relations (the user's edits win over bundled
  // defaults), then load the default relation. The IndexedDB read is awaited
  // only for this first render so the rest of init() stays synchronous; it
  // fails soft (resolves to 0) when IndexedDB is unavailable.
  hydrateEntities(all_entities).finally(function () {
    if (!_openTabToken) {
      const _defaultEntry = menuMapping.find(([id]) => id === 'menu-product-category');
      if (_defaultEntry) {
        loadRelationFromEntity(_defaultEntry[1]);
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
    }
    const _loadingEl = document.getElementById('relation-loading-indicator');
    if (_loadingEl) _loadingEl.remove();
  });
  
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
    if (!createMainRelationInstance(newRel)) return;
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
        newH2.style.cssText = 'margin: 0 0 1rem 0; font-family: var(--font-sans); font-size: var(--type-title-size); font-weight: var(--type-title-weight); line-height: var(--type-title-line); color: var(--foreground);';
        mainContainer.parentNode.insertBefore(newH2, mainContainer);
      }
    }
  }

  function showRelationLoadError(container) {
    delete container.dataset.relationUid;
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = window.t?.('relation.init_failed') || 'Não foi possível carregar a relação. Recarregue a página.';
    container.replaceChildren(message);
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
    if (!mainState) {
      resetJsonPanel(null);
      return showRelationLoadError(mainContainer);
    }
    
    mainContainer.dataset.relationUid = mainState.uid;
    
    Object.assign(state, mainState);
    resetJsonPanel(state.relation);
    
    const name = mainState.relation && mainState.relation.name;
    if (name) {
      all_entities[name] = mainState.relation;
    }

    updateRelationTitleH2();
    renderRelationPersistenceIndicator(state);
    return mainState;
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
    if (!secondState) return showRelationLoadError(secondContainer);
    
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
  
  // Resize handle functionality
  setupResizeHandle();
  
  } catch (e) {
    console.error('[RelationBuilder] init() error:', e);
  }
}
