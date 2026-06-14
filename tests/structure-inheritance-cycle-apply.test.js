/**
 * jsdom end-to-end tests for the circular-inheritance guard wired into the
 * rel-options (relation settings) panel Apply handler in
 * client/src/views/structure.js (buildRelOptionsPanel, ~line 2052).
 *
 * tests/inheritance-cycle-guard.test.js already covers the pure detector
 * (wouldCreateIsACycle) in isolation. This file covers the UI wiring that uses
 * it: when the user picks a parent (is_a_parent dropdown) or checks a child
 * (can_be_children checklist) that would close an is_a loop and then clicks
 * Apply, the whole Apply must abort — a warning toast fires and NOTHING is
 * written back to the relation's rel_options.
 *
 * Both paths are driven exactly as a user would: render the panel, change the
 * relevant control (dispatching a real DOM 'change' event so the pending buffer
 * fills), click the Apply button, then assert on the toast spy + that the
 * rel_options were left untouched.
 *
 * The cycle detector reads its own entity registry (core/inheritance.js, via
 * setInheritanceDeps) while the panel reads getAllEntities() from structure.js
 * (via setStructureDeps); both are pointed at the SAME fake all_entities map so
 * the rendered dropdown/checklist and the detector agree on the hierarchy.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import { buildRelOptionsPanel, setStructureDeps } from '../client/src/views/structure.js';
import { setInheritanceDeps } from '../client/src/core/inheritance.js';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

/* --------------------------- jsdom ambient setup -------------------------- */

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
// The panel schedules tri-state refreshes via requestAnimationFrame; a no-op
// keeps rendering synchronous and side-effect free for the test.
global.requestAnimationFrame = (fn) => { void fn; return 0; };

// t()/tf() fall back to echoing the key when window.t/tf are absent, which is
// enough: labels/titles render as their translation keys and a fired toast is
// detected via the spy, not its text.
window.t = (k) => k;
window.tf = (k) => k;

/* ------------------------------- helpers --------------------------------- */

/**
 * Points BOTH the panel's entity registry and the cycle detector's registry at
 * the same map, and installs a toast spy.
 * @param {Object} entities - all_entities map: name -> { rel_options }.
 * @returns {{calls: Array}} The toast spy's recorded calls.
 */
function wire(entities) {
  const toastCalls = [];
  const showToast = (msg, type, dur) => { toastCalls.push({ msg, type, dur }); };
  setStructureDeps({
    all_entities: entities,
    showToast,
    // commit() would call these, but the cycle path aborts before commit, so
    // they exist only to satisfy the closure if it ever got that far.
    resolveAttColumns: (columns) => ({ names: Object.keys(columns || {}), types: [], atts: [] }),
    buildColumnDependencies: () => {},
  });
  setInheritanceDeps({ all_entities: entities });
  return { calls: toastCalls };
}

/** Renders the panel for `st` and returns its root element. */
function renderPanel(st) {
  const panel = buildRelOptionsPanel(st, () => {});
  dom.window.document.body.appendChild(panel);
  return panel;
}

/** Dispatches a bubbling, cancelable DOM event. */
function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
}

/** Finds the rel-options row whose <label> text equals `labelKey`, returns its <select>. */
function selectForLabel(panel, labelKey) {
  const rows = [...panel.querySelectorAll('.rel-options-row')];
  const row = rows.find(r => {
    const lbl = r.querySelector('label');
    return lbl && lbl.textContent === labelKey;
  });
  return row ? row.querySelector('select') : null;
}

/** Finds the checklist checkbox for `itemName` within the section titled `titleKey`. */
function checklistCheckbox(panel, titleKey, itemName) {
  const sections = [...panel.querySelectorAll('.rel-options-section')];
  const sec = sections.find(s => {
    const title = s.querySelector('.rel-options-section-title');
    return title && title.textContent.includes(titleKey);
  });
  if (!sec) return null;
  const item = [...sec.querySelectorAll('.rel-options-chk-item')].find(lbl => {
    const sp = lbl.querySelector('span');
    return sp && sp.textContent === itemName;
  });
  return item ? item.querySelector('input[type="checkbox"]') : null;
}

/** Clicks the panel's Apply button. */
function clickApply(panel) {
  const applyBtn = [...panel.querySelectorAll('button')].find(
    b => b.textContent === 'relation.structure.ro_apply'
  );
  assert.ok(applyBtn, 'Apply button should exist');
  applyBtn.click();
}

/** Builds the state object the panel expects for entity `name` with rel_options `ro`. */
function stateFor(name, ro) {
  return { name, relation: { name, columns: {}, items: [], rel_options: ro }, rel_options: ro };
}

/* ============================ is_a_parent path ============================ */

test('is_a_parent dropdown: choosing a parent that closes a loop blocks Apply', () => {
  // B already inherits from A. Setting A's parent to B would close A->B->A.
  const roA = {};
  const entities = {
    A: { rel_options: roA },
    B: { rel_options: { show_is_a: true, is_a_parent: 'A' } },
  };
  const spy = wire(entities);

  const st = stateFor('A', roA);
  const panel = renderPanel(st);

  const sel = selectForLabel(panel, 'relation.structure.ro_is_a_parent');
  assert.ok(sel, 'is_a_parent dropdown should render');
  sel.value = 'B';
  fire(sel, 'change');

  clickApply(panel);

  // A warning toast fired...
  const errors = spy.calls.filter(c => c.type === 'error');
  assert.equal(errors.length, 1, 'exactly one error toast should fire');
  // ...and NOTHING was written: A's parent stays unset on both refs.
  assert.equal(roA.is_a_parent ?? null, null, 'is_a_parent must not be written');
  assert.equal(st.relation.rel_options.is_a_parent ?? null, null);
  // No success toast slipped through.
  assert.equal(spy.calls.filter(c => c.type === 'success').length, 0);
});

test('is_a_parent dropdown: choosing a non-looping parent applies normally', () => {
  // Animal has no ancestors, so Dog -> Animal is a clean assignment.
  const roDog = {};
  const entities = {
    Animal: { rel_options: {} },
    Dog: { rel_options: roDog },
  };
  const spy = wire(entities);

  const st = stateFor('Dog', roDog);
  const panel = renderPanel(st);

  const sel = selectForLabel(panel, 'relation.structure.ro_is_a_parent');
  sel.value = 'Animal';
  fire(sel, 'change');

  clickApply(panel);

  assert.equal(spy.calls.filter(c => c.type === 'error').length, 0, 'no error toast');
  assert.equal(roDog.is_a_parent, 'Animal', 'the clean parent is written through');
});

/* ========================= can_be_children path ========================== */

test('can_be_children checklist: adopting a child that closes a loop blocks Apply', () => {
  // A already inherits from B. Adding B as A's child would close B->A->B.
  const roA = { show_is_a: true, is_a_parent: 'B' };
  const entities = {
    A: { rel_options: roA },
    B: { rel_options: {} },
  };
  const spy = wire(entities);

  const st = stateFor('A', roA);
  const panel = renderPanel(st);

  const chk = checklistCheckbox(panel, 'relation.structure.ro_can_be_children', 'B');
  assert.ok(chk, 'can_be_children checkbox for B should render');
  chk.checked = true;
  fire(chk, 'change');

  clickApply(panel);

  const errors = spy.calls.filter(c => c.type === 'error');
  assert.equal(errors.length, 1, 'exactly one error toast should fire');
  // The children list must NOT have gained B.
  assert.ok(
    !Array.isArray(roA.can_be_children) || !roA.can_be_children.includes('B'),
    'can_be_children must not be written'
  );
  assert.equal(spy.calls.filter(c => c.type === 'success').length, 0);
});

test('can_be_children checklist: adopting an unrelated child applies normally', () => {
  // Cat has no relationship to Animal, so Animal can adopt it cleanly.
  const roAnimal = {};
  const entities = {
    Animal: { rel_options: roAnimal },
    Cat: { rel_options: {} },
  };
  const spy = wire(entities);

  const st = stateFor('Animal', roAnimal);
  const panel = renderPanel(st);

  const chk = checklistCheckbox(panel, 'relation.structure.ro_can_be_children', 'Cat');
  assert.ok(chk, 'can_be_children checkbox for Cat should render');
  chk.checked = true;
  fire(chk, 'change');

  clickApply(panel);

  assert.equal(spy.calls.filter(c => c.type === 'error').length, 0, 'no error toast');
  assert.ok(
    Array.isArray(roAnimal.can_be_children) && roAnimal.can_be_children.includes('Cat'),
    'the clean child is written through'
  );
});
