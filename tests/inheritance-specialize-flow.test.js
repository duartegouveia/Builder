/**
 * Integrated tests for the IS-A "Especializar" (Specialize) row-menu flow:
 * - Parity between showRowMenuForInstance (used by active Table/Spreadsheet views)
 *   and showRowOperationsMenu when rel_options.show_is_a is enabled.
 * - Preservation of inheritance rel_options across mergeRelOptions (Parse & Display).
 * - Positive flow: two fictional entities (lab_pessoa parent + lab_autor child)
 *   registered reciprocally, clicking Specialize provisions _instance_id on the
 *   parent, creates the child record sharing the same _instance_id, and blocks
 *   duplicates on a second attempt with an already-specialized message.
 * - Negative control: no registered child target (empty can_be_children or
 *   unregistered target) explains the Structure prerequisite in all 6 languages.
 */

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { snapshotGlobals, restoreGlobalsAfter } from './helpers/test-isolation.js';

const __globalsSnapshot = snapshotGlobals();

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});

global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.localStorage = dom.window.localStorage;
global.requestAnimationFrame = () => 0;
window.currentLang = 'pt';

// Load real translations so we verify actual user-facing messages across languages.
await import('../client/src/relation-translations.js');
globalThis.t = window.t;
globalThis.tf = window.tf;

const { mergeRelOptions } = await import('../client/src/core/constants.js');
const { createRelationState } = await import('../client/src/core/state.js');
const { setTableInstanceDeps, showRowMenuForInstance } = await import('../client/src/views/table-instance.js');
const { setRowOpsDeps, showRowOperationsMenu } = await import('../client/src/ui/row-operations.js');
const { setInheritanceDeps, showSpecializeDialog } = await import('../client/src/core/inheritance.js');

restoreGlobalsAfter(__globalsSnapshot);

function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = names.map((k) => {
    const def = columns[k];
    if (typeof def === 'string') return def;
    if (def && Array.isArray(def.attribute_kind)) return def.attribute_kind[0];
    return 'string';
  });
  const atts = names.map((k) => columns[k]);
  return { names, types, atts };
}

function makeParsedRelation({ name, columns, items = [], rel_options = {} }) {
  const merged = mergeRelOptions(rel_options);
  return {
    pot: 'relation',
    name,
    columns: structuredClone(columns),
    items: structuredClone(items),
    rel_options: merged,
    options: {},
    log: [],
  };
}

function makeState(rel) {
  const st = createRelationState();
  st.relation = rel;
  st.entityName = rel.name;
  st.rel_options = rel.rel_options;
  const resolved = resolveAttColumns(rel.columns);
  st.columnNames = resolved.names;
  st.columnTypes = resolved.types;
  st.columnAtts = resolved.atts;
  st.container = document.createElement('div');
  document.body.appendChild(st.container);
  return st;
}

let toasts = [];
let renderCalls = 0;
let nextNegId = -1;
let guidSeq = 0;

function installDeps(allEntities) {
  toasts = [];
  renderCalls = 0;
  nextNegId = -1;
  guidSeq = 0;

  setInheritanceDeps({
    all_entities: allEntities,
    resolveAttColumns,
    generateGuid: () => `guid-test-${++guidSeq}`,
    getNextNegativeId: () => String(nextNegId--),
    showToast: (msg, type) => toasts.push({ msg, type }),
    renderTable: () => { renderCalls++; },
  });

  setRowOpsDeps({
    showSpecializeDialog,
    showToast: (msg, type) => toasts.push({ msg, type }),
    renderTable: () => { renderCalls++; },
  });

  setTableInstanceDeps({
    isCardinalityMaxReached: () => false,
  });
}

beforeEach(() => {
  document.body.innerHTML = '';
  window.currentLang = 'pt';
});

afterEach(() => new Promise((r) => setTimeout(r, 25)));

test('mergeRelOptions preserves IS-A options and both row menus show Especializar when show_is_a is true', () => {
  const parentRel = makeParsedRelation({
    name: 'lab_pessoa',
    columns: { id: 'id', nome: 'string' },
    items: [[1, 'Ana Silva']],
    rel_options: {
      show_is_a: true,
      can_be_children: ['lab_autor'],
    },
  });
  const parentSt = makeState(parentRel);
  installDeps({ lab_pessoa: parentRel });

  assert.equal(parentSt.rel_options.show_is_a, true);
  assert.deepEqual(parentSt.rel_options.can_be_children, ['lab_autor']);

  // Active view row menu (table & spreadsheet)
  showRowMenuForInstance(parentSt, 0, 10, 10);
  const instanceBtn = document.querySelector('.row-ops-menu [data-action="specialize-row"]');
  assert.ok(instanceBtn, 'showRowMenuForInstance should render the Especializar button when show_is_a is true');
  assert.equal(instanceBtn.dataset.testid, 'button-row-specialize');
  assert.match(instanceBtn.textContent, /Especializar/);

  // Parallel row-operations menu
  showRowOperationsMenu(0, 10, 10, parentSt);
  const opsBtn = document.querySelector('.row-ops-menu [data-action="specialize-row"]');
  assert.ok(opsBtn, 'showRowOperationsMenu should render the Especializar button when show_is_a is true');

  // When show_is_a is false, button must not appear
  const plainRel = makeParsedRelation({
    name: 'plain_entity',
    columns: { id: 'id', nome: 'string' },
    items: [[1, 'Sem Herança']],
    rel_options: { show_is_a: false },
  });
  const plainSt = makeState(plainRel);
  showRowMenuForInstance(plainSt, 0, 10, 10);
  assert.equal(
    document.querySelector('.row-ops-menu [data-action="specialize-row"]'),
    null,
    'Especializar must not appear when show_is_a is false',
  );
});

test('positive flow: Especializar provisions _instance_id, links child row, and blocks duplicates', () => {
  // Register child first, then parent — matching the Parse & Display lab workflow.
  const childRel = makeParsedRelation({
    name: 'lab_autor',
    columns: { id: 'id', nome: 'string', genero_literario: 'string' },
    items: [],
    rel_options: {
      show_is_a: true,
      is_a_parent: 'lab_pessoa',
    },
  });
  const parentRel = makeParsedRelation({
    name: 'lab_pessoa',
    columns: { id: 'id', nome: 'string' },
    items: [[1, 'Ana Silva']],
    rel_options: {
      show_is_a: true,
      can_be_children: ['lab_autor'],
    },
  });

  // Neither relation has _instance_id initially.
  assert.equal('_instance_id' in parentRel.columns, false);
  assert.equal('_instance_id' in childRel.columns, false);

  const parentSt = makeState(parentRel);
  installDeps({
    lab_autor: childRel,
    lab_pessoa: parentRel,
  });

  // 1. Open row menu via showRowMenuForInstance and click Especializar.
  showRowMenuForInstance(parentSt, 0, 10, 10);
  const specBtn = document.querySelector('.row-ops-menu [data-action="specialize-row"]');
  assert.ok(specBtn);
  specBtn.click();

  // 2. Specialization dialog should open with lab_autor selectable.
  const overlay = document.querySelector('.nested-relation-overlay');
  assert.ok(overlay, 'Specialize dialog overlay should open');
  const childOption = overlay.querySelector('[data-entity="lab_autor"]');
  assert.ok(childOption, 'lab_autor should be listed in the specialization tree');
  assert.equal(childOption.dataset.alreadySpecialized, undefined);

  childOption.click();
  overlay.querySelector('.btn-confirm').click();

  // 3. Verify _instance_id was provisioned on parent & child and values match.
  const parentCols = Object.keys(parentRel.columns);
  const childCols = Object.keys(childRel.columns);
  const parentIiIdx = parentCols.indexOf('_instance_id');
  const childIiIdx = childCols.indexOf('_instance_id');

  assert.notEqual(parentIiIdx, -1, '_instance_id should be provisioned on parent relation');
  assert.notEqual(childIiIdx, -1, '_instance_id should be provisioned on child relation');
  assert.ok(parentSt.columnNames.includes('_instance_id'), 'parent state columnNames should be refreshed');

  assert.equal(childRel.items.length, 1, 'exactly one child record should be created');
  const parentInstanceId = parentRel.items[0][parentIiIdx];
  const childInstanceId = childRel.items[0][childIiIdx];
  assert.ok(parentInstanceId, 'parent row should receive a non-empty _instance_id');
  assert.equal(childInstanceId, parentInstanceId, 'parent and child rows must share the exact same _instance_id');
  assert.equal(childRel.items[0][childCols.indexOf('nome')], 'Ana Silva', 'shared column value should propagate to child');
  assert.equal(renderCalls, 1, 'renderTable should be called after specialization');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].type, 'success');
  assert.equal(document.querySelector('.nested-relation-overlay'), null, 'dialog should close on success');

  // 4. Second attempt on the same parent row: child is marked active and duplicate is blocked.
  toasts = [];
  showRowMenuForInstance(parentSt, 0, 10, 10);
  document.querySelector('.row-ops-menu [data-action="specialize-row"]').click();

  const overlay2 = document.querySelector('.nested-relation-overlay');
  assert.ok(overlay2, 'Specialize dialog should open on second attempt');
  const childOption2 = overlay2.querySelector('[data-entity="lab_autor"]');
  assert.ok(childOption2);
  assert.equal(childOption2.dataset.alreadySpecialized, 'true', 'already-active child should be flagged');
  assert.match(childOption2.textContent, /✓/, 'already-active child should display checkmark');

  childOption2.click();
  overlay2.querySelector('.btn-confirm').click();

  assert.equal(childRel.items.length, 1, 'second attempt must not create a duplicate child row');
  assert.equal(toasts.length, 1, 'second attempt should display an already-specialized toast');
  assert.equal(toasts[0].type, 'info');
  assert.match(toasts[0].msg, /lab_autor/);
  assert.match(toasts[0].msg, /Já especializado/i);
});

test('negative control: empty or unregistered can_be_children explains the Structure prerequisite', () => {
  const cases = [
    { label: 'empty can_be_children', children: [] },
    { label: 'unregistered target entity', children: ['entidade_inexistente'] },
  ];

  for (const { label, children } of cases) {
    document.body.innerHTML = '';
    const parentRel = makeParsedRelation({
      name: 'lab_orfao',
      columns: { id: 'id', nome: 'string' },
      items: [[1, 'Registo Solto']],
      rel_options: {
        show_is_a: true,
        can_be_children: children,
      },
    });
    const parentSt = makeState(parentRel);
    installDeps({ lab_orfao: parentRel });

    showRowMenuForInstance(parentSt, 0, 10, 10);
    const specBtn = document.querySelector('.row-ops-menu [data-action="specialize-row"]');
    assert.ok(specBtn, `Especializar button should appear (${label})`);
    specBtn.click();

    assert.equal(
      document.querySelector('.nested-relation-overlay'),
      null,
      `no dialog should open when there is no registered child (${label})`,
    );
    assert.equal(toasts.length, 1, `should show info toast (${label})`);
    assert.equal(toasts[0].type, 'info');
    assert.match(toasts[0].msg, /Estrutura/i, `PT message should explain Structure prerequisite (${label})`);
    assert.match(toasts[0].msg, /registad/i, `PT message should mention registered child entity (${label})`);
  }

  // Verify all 6 languages mention their localized Structure view name.
  const expectedByLang = {
    pt: /Estrutura/i,
    en: /Structure/i,
    es: /Estructura/i,
    fr: /Structure/i,
    it: /Struttura/i,
    de: /Struktur/i,
  };
  const entry = window.RELATION_TRANSLATIONS['relation.is_a.no_can_be'];
  assert.ok(entry, 'relation.is_a.no_can_be translation entry must exist');
  for (const [lang, pattern] of Object.entries(expectedByLang)) {
    assert.match(entry[lang], pattern, `relation.is_a.no_can_be[${lang}] should mention Structure`);
  }
});
