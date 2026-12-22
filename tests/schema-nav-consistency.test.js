import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body><nav class="schema-nav-menu"></nav></body></html>');
const prevWindow = globalThis.window;
const prevDocument = globalThis.document;
globalThis.window = dom.window;
globalThis.document = dom.window.document;

const { renderSchemaNav, destroySchemaNav } = await import('../client/src/ui/schema-nav.js');

after(() => {
  destroySchemaNav();
  if (prevWindow === undefined) delete globalThis.window;
  else globalThis.window = prevWindow;
  if (prevDocument === undefined) delete globalThis.document;
  else globalThis.document = prevDocument;
});

test('renderSchemaNav: Organization virtual and real expandable entries both place the caret on the right', async () => {
  const container = document.querySelector('.schema-nav-menu');
  await renderSchemaNav(container, { loadRelation: () => {}, getLang: () => 'en' });

  const orgItem = container.querySelector('[data-testid="schema-nav-organization"]');
  assert.ok(orgItem, 'Organization top-level menu item is rendered');

  const orgArrow = orgItem.querySelector('.schema-nav-arrow');
  assert.ok(orgArrow, 'Organization has a dropdown arrow');
  orgArrow.click();

  const dropdown = orgItem.querySelector('.schema-nav-dropdown');
  assert.ok(dropdown, 'Organization dropdown opens');

  const virtualRows = [...dropdown.querySelectorAll('.schema-nav-folder-row')];
  const realRows = [...dropdown.querySelectorAll('.schema-nav-real-row')];
  assert.ok(virtualRows.length > 0, 'Organization has virtual (non-instantiable) folder rows');
  assert.ok(realRows.length > 0, 'Organization has real expandable rows');

  for (const row of virtualRows) {
    assert.equal(row.firstElementChild.className, 'schema-nav-folder-label', 'label comes first in virtual folder row');
    assert.equal(row.lastElementChild.className, 'schema-nav-chevron', 'caret sits on the right in virtual folder row');
  }
  for (const row of realRows) {
    assert.equal(row.firstElementChild.className, 'schema-nav-entity-btn', 'entity button comes first in real row');
    assert.equal(row.lastElementChild.className, 'schema-nav-chevron', 'caret sits on the right in real row');
  }
});
