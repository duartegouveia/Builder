/**
 * Regression test for the advanced-search "leave template mode" path in
 * client/src/ui/advanced-search.js.
 *
 * The `template-exit` always-visible action used to fall back to setting
 * `window.templateName = ''` directly whenever its injected
 * `_deps.exitTemplateMode` was missing. That bypass cleared the global flag but
 * never restored the owner relation's real `items` from `_baseItems`, leaving
 * the relation shadowed by the template array — the exact data-safety class the
 * canonical exit was built to prevent.
 *
 * These tests prove that, even with NO `exitTemplateMode` dependency injected,
 * triggering the `template-exit` action routes through the canonical exit in
 * core/templates.js: the real records are restored and template mode is cleared.
 *
 * The DOM/localStorage doubles must be installed BEFORE importing the modules:
 * templates.js seeds `window.templateName` at load and the enter/exit paths
 * touch `document` and `localStorage` at call time.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { el, installFakeLocalStorage } from './helpers/fake-dom.js';

installFakeLocalStorage();

globalThis.window = globalThis.window || {};

const _templateBar = el('div', { id: 'template-top-bar' });
const _docAttrs = new Set();
globalThis.document = {
  documentElement: {
    setAttribute(k) { _docAttrs.add(k); },
    removeAttribute(k) { _docAttrs.delete(k); },
    hasAttribute(k) { return _docAttrs.has(k); }
  },
  getElementById(id) { return id === 'template-top-bar' ? _templateBar : null; },
  createElement(tag) { return el(tag); },
  body: el('body')
};

const {
  enterTemplateMode,
  isTemplateMode,
  setTemplateDeps
} = await import('../client/src/core/templates.js');

const {
  handleAlwaysVisibleAction,
  setAdvancedSearchDeps
} = await import('../client/src/ui/advanced-search.js');

/**
 * Resets globals and wires deps for both modules. Crucially, the advanced-search
 * deps are wired WITHOUT `exitTemplateMode`, forcing the canonical fallback.
 */
function reset(entities = {}) {
  window.templateName = '';
  _docAttrs.clear();
  if (typeof localStorage !== 'undefined') localStorage.clear();
  setTemplateDeps({ all_entities: entities, renderTable() {} });
  setAdvancedSearchDeps({
    all_entities: entities,
    renderTable() {},
    showToast() {}
    // NOTE: no exitTemplateMode injected — exercises the canonical fallback.
  });
}

test('template-exit action restores real records when no exitTemplateMode dep is injected', () => {
  const realItems = [['real-1'], ['real-2']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });
  const st = { relation: rel };

  enterTemplateMode(st, 'T');
  assert.equal(isTemplateMode(), true, 'sanity: in template mode after enter');
  assert.notEqual(rel.items, realItems, 'sanity: items swapped to the template array');

  // Add a draft row while in template mode (must not leak into real records).
  rel.items.push(['draft']);

  handleAlwaysVisibleAction(st, 'template-exit');

  assert.equal(window.templateName, '', 'global template name cleared');
  assert.equal(isTemplateMode(), false, 'no longer in template mode');
  assert.equal(rel.items, realItems, 'owner items restored to the real array');
  assert.deepEqual(rel.items, [['real-1'], ['real-2']], 'real records intact');
  assert.deepEqual(rel.template_items.T, [['draft']], 'template edits preserved on the template array');
});

test('template-exit action also works when exitTemplateMode IS injected', () => {
  const realItems = [['real']];
  const rel = { name: 'person', items: realItems };
  reset({ person: rel });
  const st = { relation: rel };

  let injectedCalled = false;
  setAdvancedSearchDeps({
    all_entities: { person: rel },
    renderTable() {},
    showToast() {},
    exitTemplateMode(s) {
      injectedCalled = true;
      // Mirror the canonical behavior for the assertion below.
      if (s.relation._baseItems) s.relation.items = s.relation._baseItems;
      window.templateName = '';
    }
  });

  enterTemplateMode(st, 'T');
  handleAlwaysVisibleAction(st, 'template-exit');

  assert.equal(injectedCalled, true, 'injected exitTemplateMode used when present');
  assert.equal(window.templateName, '', 'template mode cleared');
  assert.equal(rel.items, realItems, 'owner items restored');
});
