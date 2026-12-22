/**
 * Unit and DOM rendering tests for kind-label translation across the UI:
 *   - `translateKind` (client/src/core/attribute-display.js): direct lookup,
 *     distinct `media` vs `file`, `text`/`bundle`/`i18n` across all 6 languages,
 *     normalized alias fallback (`checkbox` -> `boolean`, `radio_button` -> `radio`),
 *     technical fallback without `relation.kind.` prefix, and recursive
 *     `lookup:<target>` / `derived:<target>` resolution.
 *   - Table view (`renderTable`) & Structure view (`renderStructure`) rendering
 *     of `docs/exemplo-modelo-completo.json` in Portuguese (`Texto` for `text`,
 *     zero `relation.kind.*` leaks).
 *   - Structure kind selectors (`buildKindSelect`, `buildBundleMembersEditor`)
 *     with and without `_deps.translateKind` injected, verifying no `<option>`
 *     leaks `relation.kind.` while serialized `value` attributes stay intact.
 *   - Multi-kind selector (`buildMultiKindSelectorHtml` & `initMultiKindSelectors`),
 *     verifying translated labels and intact `data-kind` serialized values.
 */

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.requestAnimationFrame = () => 0;

// Load real translations onto window (sets window.RELATION_TRANSLATIONS, window.t, window.tf).
await import('../client/src/relation-translations.js');
window.currentLang = 'pt';
globalThis.t = (k) => window.t(k);
globalThis.tf = (k, v) => window.tf(k, v);

const { translateKind } = await import('../client/src/core/attribute-display.js');
const { DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');
const { resolveKindType } = await import('../client/src/core/kind-registry.js');
const { setTableDeps, renderTable } = await import('../client/src/views/table.js');
const {
  setStructureDeps,
  renderStructure,
  buildKindSelect,
  buildBundleMembersEditor,
} = await import('../client/src/views/structure.js');
const {
  buildMultiKindSelectorHtml,
  initMultiKindSelectors,
  initMultiKindConfig,
} = await import('../client/src/kinds/multi-kind.js');

const SUPPORTED_LANGS = ['pt', 'en', 'es', 'fr', 'it', 'de'];
const noop = () => {};

function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = names.map((n) => {
    const col = columns[n];
    if (col && typeof col === 'object' && Array.isArray(col.attribute_kind)) {
      return resolveKindType(col.attribute_kind[0] || 'string');
    }
    return typeof col === 'string' ? col : 'string';
  });
  const atts = names.map((n) => {
    const col = columns[n];
    return col && typeof col === 'object' && Array.isArray(col.attribute_kind) ? col : null;
  });
  return { names, types, atts };
}

function installDefaultDeps({ omitTranslateKind = false } = {}) {
  setTableDeps({
    appendDerivedCellInput: () => false,
    applyConditionalFormatting: noop,
    attachTableEventListeners: noop,
    el: (sel) => document.querySelector(sel),
    getColumnWidth: () => 0,
    getCurrentPageIndices: (st) => st.relation.items.map((_, i) => i),
    getSortIndicator: () => '',
    getVisibleColumnIndices: (st) => st.columnNames.map((_, i) => i),
    renderGroupByPanel: noop,
    renderPagination: noop,
    reorderRowByDragDrop: noop,
    setupResizeHandle: noop,
    shouldShowHierarchy: () => false,
    syncFooterColumnWidths: noop,
    updateHeaderCheckbox: noop,
  });

  const structDeps = {
    el: (sel) => document.querySelector(sel),
    elMain: (sel) => document.querySelector(sel),
    getAtt: (st, i) => st.columnAtts[i] || { attribute_kind: [st.columnTypes[i] || 'string'] },
    isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
    getAttDisplayName: (st, i) => st.columnNames[i],
    resolveAttColumns,
    buildColumnDependencies: noop,
    updateJsonOutput: noop,
    renderTable: noop,
    showToast: noop,
    showConfirmDialog: (m, cb) => cb && cb(),
    buildObjectEditor: () => document.createElement('div'),
    all_entities: {},
    isAssociationAtt: () => false,
    getAssociationConfig: () => null,
    getColumnOptions: () => ({}),
    isLookupAtt: () => false,
  };
  if (!omitTranslateKind) {
    structDeps.translateKind = translateKind;
  }
  setStructureDeps(structDeps);
}

beforeEach(() => {
  window.currentLang = 'pt';
  document.body.innerHTML = '';
  installDefaultDeps();
});

test('translateKind translates text, media (distinct from file), bundle, and i18n in all 6 languages', () => {
  for (const lang of SUPPORTED_LANGS) {
    window.currentLang = lang;
    for (const kind of ['text', 'media', 'file', 'bundle', 'i18n']) {
      const label = translateKind(kind);
      assert.ok(label && typeof label === 'string', `${lang}: ${kind} should produce a non-empty label`);
      assert.ok(!label.includes('relation.kind.'), `${lang}: ${kind} must not leak relation.kind. (got "${label}")`);
      assert.notEqual(label, kind, `${lang}: ${kind} should be translated, not raw key`);
    }
    assert.notEqual(
      translateKind('media'),
      translateKind('file'),
      `${lang}: media must stay distinct from file`,
    );
  }

  window.currentLang = 'pt';
  assert.equal(translateKind('text'), 'Texto');
});

test('translateKind resolves normalized alias kinds (checkbox, radio_button) via resolveKindType', () => {
  window.currentLang = 'pt';
  assert.equal(translateKind('checkbox'), translateKind('boolean'));
  assert.equal(translateKind('radio_button'), translateKind('radio'));
  assert.ok(!translateKind('checkbox').includes('relation.kind.'));
  assert.ok(!translateKind('radio_button').includes('relation.kind.'));

  window.currentLang = 'en';
  assert.equal(translateKind('checkbox'), 'Boolean');
  assert.equal(translateKind('radio_button'), 'Radio');
});

test('translateKind falls back to technical kind name without relation.kind. prefix for unknown kinds or empty translations', () => {
  assert.equal(translateKind(''), '');
  assert.equal(translateKind(null), '');
  assert.equal(translateKind(undefined), '');
  assert.equal(translateKind('custom_untranslated_kind'), 'custom_untranslated_kind');

  const origT = window.t;
  try {
    // Simulate a translator that returns empty string
    window.t = () => '';
    assert.equal(translateKind('text'), 'text');
    assert.equal(translateKind('custom_kind'), 'custom_kind');

    // Simulate a translator that always echoes the raw key
    window.t = (k) => k;
    assert.equal(translateKind('text'), 'text');
    assert.equal(translateKind('checkbox'), 'checkbox');
    assert.equal(translateKind('lookup:text'), 'Lookup:text');
    assert.equal(translateKind('derived:number'), 'Derived:number');
  } finally {
    window.t = origT;
  }
});

test('translateKind recursively translates lookup:<target> and derived:<target> with the same fallback chain', () => {
  window.currentLang = 'pt';
  assert.equal(translateKind('lookup:text'), 'Consulta:Texto');
  assert.equal(translateKind('lookup:media'), 'Consulta:' + translateKind('media'));
  assert.equal(translateKind('lookup:checkbox'), 'Consulta:Booleano');
  assert.equal(translateKind('lookup:unknown_target'), 'Consulta:unknown_target');

  assert.equal(translateKind('derived:text'), 'Derivado:Texto');
  assert.equal(translateKind('derived:number'), 'Derivado:Número');
  assert.equal(translateKind('derived:radio_button'), 'Derivado:Rádio');
  assert.equal(translateKind('derived:unknown_target'), 'Derivado:unknown_target');

  window.currentLang = 'en';
  assert.equal(translateKind('lookup:text'), 'Lookup:Text');
  assert.equal(translateKind('derived:checkbox'), 'Derived:Boolean');
});

test('docs/exemplo-modelo-completo.json renders Texto in Table and Structure views in Portuguese with zero relation.kind. leaks', () => {
  const model = JSON.parse(
    readFileSync(resolve(root, 'docs/exemplo-modelo-completo.json'), 'utf8'),
  );
  const pessoaRel = model.relations.find((r) => r.name === 'pessoa');
  assert.ok(pessoaRel, 'expected pessoa relation in docs/exemplo-modelo-completo.json');

  window.currentLang = 'pt';
  const { names, types, atts } = resolveAttColumns(pessoaRel.columns);

  const wrapper = document.createElement('div');
  const tableContainer = document.createElement('div');
  tableContainer.className = 'relation-table-container';
  const structureView = document.createElement('div');
  structureView.className = 'view-structure';
  const structurePanel = document.createElement('div');
  structurePanel.className = 'structure-panel';
  structureView.appendChild(structurePanel);
  wrapper.appendChild(tableContainer);
  wrapper.appendChild(structureView);
  document.body.appendChild(wrapper);

  const st = {
    container: wrapper,
    columnNames: names,
    columnTypes: types,
    columnAtts: atts,
    relation: JSON.parse(JSON.stringify(pessoaRel)),
    options: {},
    schemaErrorsByColumn: {},
    rel_options: Object.assign({}, DEFAULT_REL_OPTIONS, pessoaRel.rel_options, {
      show_column_kind: true,
      show_id: true,
      show_multicheck: false,
      show_natural_order: false,
      show_stats: false,
      general_line_options: [],
    }),
  };

  // 1. Table view
  renderTable(st);
  const colTypeEls = Array.from(tableContainer.querySelectorAll('.relation-col-type'));
  assert.ok(colTypeEls.length > 0, 'expected column type badges in table header');
  const colTypeByName = {};
  tableContainer.querySelectorAll('thead th[data-col]').forEach((th) => {
    const idx = parseInt(th.dataset.col, 10);
    const typeEl = th.querySelector('.relation-col-type');
    if (typeEl) colTypeByName[st.columnNames[idx]] = typeEl.textContent.trim();
  });
  assert.equal(colTypeByName.nome, 'TEXTO', 'nome (text) should display TEXTO in Table header');
  assert.equal(colTypeByName.email, 'TEXTO', 'email (text) should display TEXTO in Table header');
  for (const el of colTypeEls) {
    assert.ok(!el.textContent.includes('relation.kind.'), `Table header leaked key: "${el.textContent}"`);
  }

  // 2. Structure view
  renderStructure(st, structureView);
  const kindBadges = Array.from(structureView.querySelectorAll('.structure-kind-badge'));
  assert.ok(kindBadges.length > 0, 'expected kind badges in Structure view');
  const badgeByCol = {};
  structureView.querySelectorAll('tbody tr').forEach((tr) => {
    const nameEl = tr.querySelector('.struct-col-name strong');
    const badgeEl = tr.querySelector('.structure-kind-badge');
    if (nameEl && badgeEl) {
      badgeByCol[nameEl.textContent.trim()] = badgeEl.textContent.trim();
    }
  });
  assert.ok(
    badgeByCol.nome && badgeByCol.nome.startsWith('Texto'),
    `nome (text) should display Texto in Structure view (got "${badgeByCol.nome}")`,
  );
  assert.ok(
    badgeByCol.email && badgeByCol.email.startsWith('Texto'),
    `email (text) should display Texto in Structure view (got "${badgeByCol.email}")`,
  );
  for (const badge of kindBadges) {
    assert.ok(!badge.textContent.includes('relation.kind.'), `Structure badge leaked key: "${badge.textContent}"`);
  }
  for (const opt of structureView.querySelectorAll('option')) {
    assert.ok(!opt.textContent.includes('relation.kind.'), `Structure option leaked key: "${opt.textContent}"`);
  }
});

test('Structure kind selectors never leak relation.kind. (with or without injected translateKind) and preserve serialized option values', () => {
  for (const omitTranslateKind of [false, true]) {
    installDefaultDeps({ omitTranslateKind });

    for (const lang of SUPPORTED_LANGS) {
      window.currentLang = lang;
      const select = buildKindSelect('string', noop);
      const options = Array.from(select.querySelectorAll('option'));
      assert.ok(options.length > 20, 'expected buildKindSelect to populate kind options');

      for (const opt of options) {
        assert.ok(opt.value && !opt.value.includes('relation.kind.'), `option.value must stay raw token: "${opt.value}"`);
        assert.ok(
          opt.textContent && !opt.textContent.includes('relation.kind.'),
          `lang=${lang} omit=${omitTranslateKind}: option "${opt.value}" leaked key "${opt.textContent}"`,
        );
      }

      // Serialized values for key kinds must remain unchanged
      const values = new Set(options.map((o) => o.value));
      for (const expectedVal of ['string', 'file', 'bundle', 'i18n', 'association', 'boolean', 'radio']) {
        assert.ok(values.has(expectedVal), `expected serialized option value "${expectedVal}"`);
      }

      // Verify media option preserves its original identifier ('media') with internalType 'file'
      // while displaying the distinct media label, alongside the separate 'file' option.
      const attGroup = select.querySelectorAll('optgroup')[1];
      const attLabels = Array.from(attGroup.querySelectorAll('option')).map((o) => ({
        value: o.value,
        internalType: o.dataset.internalType,
        text: o.textContent,
      }));
      assert.ok(
        attLabels.some((o) => o.value === 'media' && o.internalType === 'file' && o.text === translateKind('media')),
        `lang=${lang}: att optgroup should display distinct media label with value="media" and internalType="file"`,
      );
      assert.ok(
        attLabels.some((o) => o.value === 'file' && o.internalType === 'file' && o.text === translateKind('file')),
        `lang=${lang}: att optgroup should also display file label with value="file"`,
      );
    }

    // Also inspect bundle member kind selector
    window.currentLang = 'pt';
    const host = document.createElement('div');
    buildBundleMembersEditor(host, [{ name: 'campo', attribute_kind: 'text' }], noop);
    const memberOpts = Array.from(host.querySelectorAll('select.structure-bundle-member-kind option'));
    assert.ok(memberOpts.length > 0, 'expected bundle member kind options');
    for (const opt of memberOpts) {
      assert.ok(!opt.textContent.includes('relation.kind.'), `bundle member option leaked key: "${opt.textContent}"`);
    }
  }
});

test('Multi-kind selector renders translated labels via translateKind and preserves data-kind serialized values', () => {
  window.currentLang = 'pt';
  const att = {
    name: 'valor',
    attribute_kind: ['text', 'media', 'bundle', 'i18n', 'checkbox', 'custom_untranslated'],
  };
  initMultiKindConfig(att);

  const wrapper = document.createElement('div');
  wrapper.className = 'row-field';
  wrapper.innerHTML = buildMultiKindSelectorHtml(att, 0) + '<div class="multikind-input-area"></div>';
  document.body.appendChild(wrapper);

  const activeLabel = wrapper.querySelector('.multikind-active-label');
  assert.equal(activeLabel.textContent, 'Texto');

  const options = Array.from(wrapper.querySelectorAll('.multikind-option'));
  assert.deepEqual(
    options.map((o) => o.dataset.kind),
    ['text', 'media', 'bundle', 'i18n', 'checkbox', 'custom_untranslated'],
    'data-kind serialized values must remain unchanged',
  );
  assert.deepEqual(
    options.map((o) => o.textContent),
    [
      'Texto',
      translateKind('media'),
      translateKind('bundle'),
      translateKind('i18n'),
      'Booleano',
      'custom_untranslated',
    ],
  );
  for (const o of options) {
    assert.ok(!o.textContent.includes('relation.kind.'), `multi-kind option leaked key: "${o.textContent}"`);
  }

  // Click through options and confirm active label updates via translateKind without leaking keys
  const st = { columnAtts: [att] };
  initMultiKindSelectors(wrapper, st, [null], {
    getAtt: () => att,
    createEditInputHtml: () => '<input />',
    initRelationFieldsInContainer: noop,
  });

  const mediaOpt = wrapper.querySelector('.multikind-option[data-kind="media"]');
  mediaOpt.click();
  assert.equal(activeLabel.textContent, translateKind('media'));
  assert.notEqual(activeLabel.textContent, translateKind('file'));

  const checkboxOpt = wrapper.querySelector('.multikind-option[data-kind="checkbox"]');
  checkboxOpt.click();
  assert.equal(activeLabel.textContent, 'Booleano');

  const unknownOpt = wrapper.querySelector('.multikind-option[data-kind="custom_untranslated"]');
  unknownOpt.click();
  assert.equal(activeLabel.textContent, 'custom_untranslated');
  assert.ok(!activeLabel.textContent.includes('relation.kind.'));
});
