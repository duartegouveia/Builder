/**
 * jsdom integration tests for the touch-drag edge auto-scroll in the structure
 * editor (client/src/views/structure.js).
 *
 * When a finger drags a structure row near the top/bottom edge of the scrollable
 * field list, the editor auto-scrolls the list each animation frame and re-runs
 * the drop-target highlight so freshly revealed rows light up. This behaviour is
 * touch-only and lives inside the renderStructure() closure (updateAutoScroll,
 * autoScrollStep, getStructureScrollEl), so it is exercised here through the real
 * rendered table by dispatching synthetic touch events.
 *
 * jsdom performs no layout, so the scroll metrics the code reads (scrollHeight,
 * clientHeight, getBoundingClientRect, scrollTop) are mocked on the scroll
 * container, requestAnimationFrame/cancelAnimationFrame are stubbed into a manual
 * queue we flush a frame at a time, the long-press timer is driven with
 * node:test mock timers, and elementFromPoint maps a finger position to the row
 * under it based on the current scrollTop (so scrolling reveals new rows).
 *
 * The tests assert:
 *  - the list scrolls toward the edge the finger is near (down near bottom, up
 *    near top),
 *  - the per-frame scroll step grows as the finger gets closer to the edge,
 *  - scrolling stops when the finger returns to the middle, and
 *  - the drop-target highlight follows the rows revealed by auto-scroll.
 */
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
  pretendToBeVisual: true,
  url: 'http://localhost/',
});
registerGlobalsTeardown();
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.navigator = dom.window.navigator;
window.t = (k) => k;
window.tf = (k) => k;
global.t = window.t;
global.tf = window.tf;

// getStructureScrollEl walks ancestors calling window.getComputedStyle(el).
// jsdom's computed style does not reflect inline overflow reliably, so resolve
// overflowY straight from the element's inline style.
window.getComputedStyle = (el) => ({
  overflowY: (el && el.style && el.style.overflowY) || 'visible',
  getPropertyValue: () => '',
});

// Manual requestAnimationFrame queue: callbacks are collected and only run when
// the test explicitly flushes a frame, so the auto-scroll loop is deterministic.
let rafQueue = [];
let rafSeq = 0;
global.requestAnimationFrame = (cb) => { rafSeq++; rafQueue.push({ id: rafSeq, cb }); return rafSeq; };
global.cancelAnimationFrame = (id) => { rafQueue = rafQueue.filter((r) => r.id !== id); };
window.requestAnimationFrame = global.requestAnimationFrame;
window.cancelAnimationFrame = global.cancelAnimationFrame;

/** Runs up to n queued animation frames (the loop re-queues itself each step). */
function flushRAF(n = 1) {
  for (let i = 0; i < n; i++) {
    const next = rafQueue.shift();
    if (!next) break;
    next.cb();
  }
}

/** Builds the {names,types,atts} triple from a columns map. */
function resolveAttColumns(columns) {
  const names = Object.keys(columns || {});
  const types = names.map((n) => (columns[n] && typeof columns[n] === 'object'
    ? (columns[n].attribute_kind && columns[n].attribute_kind[0]) || 'string'
    : columns[n] || 'string'));
  const atts = names.map((n) => (columns[n] && typeof columns[n] === 'object' ? columns[n] : null));
  return { names, types, atts };
}

const noop = () => {};
const { DEFAULT_REL_OPTIONS } = await import('../client/src/core/constants.js');
const { setStructureDeps, renderStructure } = await import('../client/src/views/structure.js');
setStructureDeps({
  el: (sel) => document.querySelector(sel),
  elMain: (sel) => document.querySelector(sel),
  getAtt: (st, i) => st.columnAtts[i] || { attribute_kind: [st.columnTypes[i] || 'string'] },
  isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
  getAttDisplayName: (st, i) => st.columnNames[i],
  translateKind: (k) => k,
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
});
// Re-assert this file's module singletons before every test so another file's
// top-level setStructureDeps cannot bleed in when isolation is off.
beforeEach(() => {
  setStructureDeps({
    el: (sel) => document.querySelector(sel),
    elMain: (sel) => document.querySelector(sel),
    getAtt: (st, i) => st.columnAtts[i] || { attribute_kind: [st.columnTypes[i] || 'string'] },
    isAttObject: (v) => !!v && typeof v === 'object' && Array.isArray(v.attribute_kind),
    getAttDisplayName: (st, i) => st.columnNames[i],
    translateKind: (k) => k,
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
  });
});

const ROW_H = 40;            // virtual per-row height used by elementFromPoint
const VIEW_TOP = 0;          // scroll container's top in client coords
const VIEW_HEIGHT = 600;     // visible height of the scroll container

/**
 * Renders a structure editor with a tall, scrollable field list and wires up the
 * faked scroll metrics + touch helpers needed to drive the auto-scroll loop.
 */
function buildScene(colCount = 40) {
  rafQueue = [];
  const columns = {};
  for (let i = 0; i < colCount; i++) columns['c' + i] = 'string';
  const resolved = resolveAttColumns(columns);

  document.body.innerHTML = '';
  const container = document.createElement('div');
  const structurePanel = document.createElement('div');
  structurePanel.className = 'structure-panel';
  container.appendChild(structurePanel);
  document.body.appendChild(container);

  const st = {
    container,
    relation: { columns, items: [] },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: { ...JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)), editable: true },
  };

  renderStructure(st);

  // Make the structure panel the scroll container with mocked layout metrics.
  const contentHeight = colCount * ROW_H;
  const maxScroll = Math.max(0, contentHeight - VIEW_HEIGHT);
  const scroll = { top: 0 };
  structurePanel.style.overflowY = 'auto';
  Object.defineProperty(structurePanel, 'scrollHeight', { configurable: true, get: () => contentHeight });
  Object.defineProperty(structurePanel, 'clientHeight', { configurable: true, get: () => VIEW_HEIGHT });
  Object.defineProperty(structurePanel, 'scrollTop', {
    configurable: true,
    get: () => scroll.top,
    set: (v) => { scroll.top = Math.max(0, Math.min(v, maxScroll)); },
  });
  structurePanel.getBoundingClientRect = () => ({
    top: VIEW_TOP, bottom: VIEW_TOP + VIEW_HEIGHT, left: 0, right: 400, width: 400, height: VIEW_HEIGHT,
  });

  const rows = () => structurePanel.querySelectorAll('.structure-columns-table tbody tr');

  // Map a finger position to the row under it given the current scroll offset, so
  // scrolling the list down brings higher-index rows under a stationary finger.
  document.elementFromPoint = (x, y) => {
    const list = rows();
    if (!list.length) return null;
    let idx = Math.floor((scroll.top + (y - VIEW_TOP)) / ROW_H);
    if (idx < 0) idx = 0;
    if (idx >= list.length) idx = list.length - 1;
    return list[idx];
  };

  /** Dispatches a touch event carrying a single touch point at (x, y). */
  function fireTouch(el, type, x, y) {
    const ev = new dom.window.Event(type, { bubbles: true, cancelable: true });
    const touch = { clientX: x, clientY: y };
    ev.touches = (type === 'touchend' || type === 'touchcancel') ? [] : [touch];
    ev.changedTouches = [touch];
    el.dispatchEvent(ev);
    return ev;
  }

  /** Long-presses a row to begin a touch drag (advances the press timer). */
  function startDrag(srcIdx, x, y) {
    const src = rows()[srcIdx];
    fireTouch(src, 'touchstart', x, y);
    mock.timers.tick(450); // exceed TOUCH_DRAG_LONG_PRESS_MS (400)
    rafQueue = []; // discard frames queued by the initial render/panels
    return src;
  }

  /** Moves the finger during an active drag. */
  function move(src, x, y) { fireTouch(src, 'touchmove', x, y); }

  /** Index of the row currently carrying a drop-target highlight, or -1. */
  function highlightedIdx() {
    const el = structurePanel.querySelector(
      '.structure-columns-table tbody tr.drag-over, .structure-columns-table tbody tr.drag-into',
    );
    return el ? parseInt(el.dataset.idx) : -1;
  }

  return { st, structurePanel, scroll, rows, fireTouch, startDrag, move, highlightedIdx };
}

/** Single-frame scroll delta for a finger held at fingerY, list pre-scrolled to startTop. */
function firstFrameDelta(fingerY, startTop) {
  const scene = buildScene();
  scene.scroll.top = startTop;
  const src = scene.startDrag(2, 50, 300);
  scene.move(src, 50, fingerY);
  const before = scene.scroll.top;
  flushRAF(1);
  const after = scene.scroll.top;
  return after - before;
}

const PAGE_HEIGHT = 600; // window.innerHeight for the page-scroll fallback scenes

/**
 * Renders a structure editor with NO scrollable ancestor, so getStructureScrollEl()
 * falls back to document.scrollingElement and getStructureScrollBounds() uses
 * {top:0, bottom: window.innerHeight}. This mirrors the most common real mobile
 * layout, where the whole page scrolls instead of an inner list. The faked layout
 * metrics live on document.scrollingElement / window.innerHeight instead of a
 * dedicated container.
 */
function buildPageScene(colCount = 40) {
  rafQueue = [];
  const columns = {};
  for (let i = 0; i < colCount; i++) columns['c' + i] = 'string';
  const resolved = resolveAttColumns(columns);

  document.body.innerHTML = '';
  const container = document.createElement('div');
  const structurePanel = document.createElement('div');
  structurePanel.className = 'structure-panel';
  container.appendChild(structurePanel);
  document.body.appendChild(container);

  const st = {
    container,
    relation: { columns, items: [] },
    columnNames: resolved.names,
    columnTypes: resolved.types,
    columnAtts: resolved.atts,
    rel_options: { ...JSON.parse(JSON.stringify(DEFAULT_REL_OPTIONS)), editable: true },
  };

  renderStructure(st);

  // No overflowY on any ancestor → getStructureScrollEl() returns the page scroller.
  const contentHeight = colCount * ROW_H;
  const maxScroll = Math.max(0, contentHeight - PAGE_HEIGHT);
  const scroll = { top: 0 };

  // window.innerHeight is what the page-scroll bounds fall back to.
  Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => PAGE_HEIGHT });

  // Make document.scrollingElement.scrollTop a real, clamped, settable property so
  // the auto-scroll loop can drive page scrolling like a browser would.
  const pageScroller = document.scrollingElement || document.documentElement;
  Object.defineProperty(pageScroller, 'scrollTop', {
    configurable: true,
    get: () => scroll.top,
    set: (v) => { scroll.top = Math.max(0, Math.min(v, maxScroll)); },
  });

  const rows = () => structurePanel.querySelectorAll('.structure-columns-table tbody tr');

  // Map a finger position to the row under it given the current PAGE scroll offset.
  document.elementFromPoint = (x, y) => {
    const list = rows();
    if (!list.length) return null;
    let idx = Math.floor((scroll.top + y) / ROW_H);
    if (idx < 0) idx = 0;
    if (idx >= list.length) idx = list.length - 1;
    return list[idx];
  };

  function fireTouch(el, type, x, y) {
    const ev = new dom.window.Event(type, { bubbles: true, cancelable: true });
    const touch = { clientX: x, clientY: y };
    ev.touches = (type === 'touchend' || type === 'touchcancel') ? [] : [touch];
    ev.changedTouches = [touch];
    el.dispatchEvent(ev);
    return ev;
  }

  function startDrag(srcIdx, x, y) {
    const src = rows()[srcIdx];
    fireTouch(src, 'touchstart', x, y);
    mock.timers.tick(450);
    rafQueue = [];
    return src;
  }

  function move(src, x, y) { fireTouch(src, 'touchmove', x, y); }

  /** Index of the row currently carrying a drop-target highlight, or -1. */
  function highlightedIdx() {
    const el = structurePanel.querySelector(
      '.structure-columns-table tbody tr.drag-over, .structure-columns-table tbody tr.drag-into',
    );
    return el ? parseInt(el.dataset.idx) : -1;
  }

  return { st, structurePanel, scroll, rows, fireTouch, startDrag, move, highlightedIdx };
}

/** Single-frame PAGE scroll delta for a finger held at fingerY, page pre-scrolled to startTop. */
function firstFramePageDelta(fingerY, startTop) {
  const scene = buildPageScene();
  scene.scroll.top = startTop;
  const src = scene.startDrag(2, 50, 300);
  scene.move(src, 50, fingerY);
  const before = scene.scroll.top;
  flushRAF(1);
  const after = scene.scroll.top;
  return after - before;
}

test.before(() => { mock.timers.enable({ apis: ['setTimeout'] }); });
test.after(() => { mock.timers.reset(); });

test('auto-scroll moves the list toward the edge the finger is near', () => {
  // Finger near the bottom edge scrolls the list down (positive delta).
  const downDelta = firstFrameDelta(VIEW_HEIGHT - 5, 0);
  assert.ok(downDelta > 0, `expected downward scroll near bottom, got ${downDelta}`);

  // Finger near the top edge scrolls the list up (negative delta).
  const upDelta = firstFrameDelta(VIEW_TOP + 5, 800);
  assert.ok(upDelta < 0, `expected upward scroll near top, got ${upDelta}`);
});

test('auto-scroll speed scales with how close the finger is to the edge', () => {
  const nearEdge = Math.abs(firstFrameDelta(VIEW_HEIGHT - 1, 0));
  const farFromEdge = Math.abs(firstFrameDelta(VIEW_HEIGHT - 40, 0));
  assert.ok(nearEdge > 0 && farFromEdge > 0, 'both positions should auto-scroll');
  assert.ok(
    nearEdge > farFromEdge,
    `expected faster scroll nearer the edge: near=${nearEdge} far=${farFromEdge}`,
  );
});

test('auto-scroll stops when the finger returns to the middle', () => {
  const scene = buildScene();
  const src = scene.startDrag(2, 50, 300);

  // Drag near the bottom edge: the list should start scrolling.
  scene.move(src, 50, VIEW_HEIGHT - 5);
  flushRAF(1);
  const movedTo = scene.scroll.top;
  assert.ok(movedTo > 0, 'list should have scrolled while near the edge');

  // Return the finger to the middle: scrolling must halt and stay put.
  scene.move(src, 50, VIEW_HEIGHT / 2);
  flushRAF(5);
  assert.equal(scene.scroll.top, movedTo, 'scroll position should freeze in the middle');
});

test('the drop-target highlight follows rows revealed by auto-scroll', () => {
  const scene = buildScene();
  const src = scene.startDrag(0, 50, 100); // drag the first row

  // Hold the finger near the bottom; the row under it gets highlighted.
  scene.move(src, 50, VIEW_HEIGHT - 20);
  const startIdx = scene.highlightedIdx();
  assert.ok(startIdx > 0, `expected a highlighted target row, got ${startIdx}`);

  // As the list auto-scrolls, newly revealed rows slide under the finger and the
  // highlight should move to a higher-index row.
  flushRAF(25);
  const endIdx = scene.highlightedIdx();
  assert.ok(
    endIdx > startIdx,
    `highlight should follow revealed rows: start=${startIdx} end=${endIdx}`,
  );

  // Exactly one row should carry the highlight at a time.
  const highlighted = scene.structurePanel.querySelectorAll(
    '.structure-columns-table tbody tr.drag-over, .structure-columns-table tbody tr.drag-into',
  );
  assert.equal(highlighted.length, 1, 'only one row should be highlighted');
});

// --- Page-scroll fallback (no inner scrollable list) ---------------------------
// These mirror the inner-container cases above but exercise the branch where
// getStructureScrollEl() finds no scrollable ancestor and falls back to
// document.scrollingElement, with getStructureScrollBounds() using window.innerHeight.

test('page auto-scroll moves the page toward the edge the finger is near', () => {
  // Finger near the bottom edge: the page should scroll down (positive delta).
  const down = buildPageScene();
  const downSrc = down.startDrag(2, 50, 300);
  down.move(downSrc, 50, PAGE_HEIGHT - 5);
  const downBefore = down.scroll.top;
  flushRAF(1);
  assert.ok(down.scroll.top - downBefore > 0, `expected page to scroll down near bottom, got ${down.scroll.top - downBefore}`);

  // Finger near the top edge: the page should scroll up (negative delta).
  const up = buildPageScene();
  up.scroll.top = 800;
  const upSrc = up.startDrag(2, 50, 300);
  up.move(upSrc, 50, 5);
  const upBefore = up.scroll.top;
  flushRAF(1);
  assert.ok(up.scroll.top - upBefore < 0, `expected page to scroll up near top, got ${up.scroll.top - upBefore}`);
});

test('page auto-scroll stops when the finger returns to the middle', () => {
  const scene = buildPageScene();
  const src = scene.startDrag(2, 50, 300);

  // Drag near the bottom edge: the page should start scrolling.
  scene.move(src, 50, PAGE_HEIGHT - 5);
  flushRAF(1);
  const movedTo = scene.scroll.top;
  assert.ok(movedTo > 0, 'page should have scrolled while near the edge');

  // Return the finger to the middle: scrolling must halt and stay put.
  scene.move(src, 50, PAGE_HEIGHT / 2);
  flushRAF(5);
  assert.equal(scene.scroll.top, movedTo, 'page scroll position should freeze in the middle');
});

test('page auto-scroll speed scales with how close the finger is to the edge', () => {
  const nearEdge = Math.abs(firstFramePageDelta(PAGE_HEIGHT - 1, 0));
  const farFromEdge = Math.abs(firstFramePageDelta(PAGE_HEIGHT - 40, 0));
  assert.ok(nearEdge > 0 && farFromEdge > 0, 'both positions should auto-scroll');
  assert.ok(
    nearEdge > farFromEdge,
    `expected faster page scroll nearer the edge: near=${nearEdge} far=${farFromEdge}`,
  );
});

test('the drop-target highlight follows rows revealed by page auto-scroll', () => {
  const scene = buildPageScene();
  const src = scene.startDrag(0, 50, 100); // drag the first row

  // Hold the finger near the bottom; the row under it gets highlighted.
  scene.move(src, 50, PAGE_HEIGHT - 20);
  const startIdx = scene.highlightedIdx();
  assert.ok(startIdx > 0, `expected a highlighted target row, got ${startIdx}`);

  // As the page auto-scrolls, newly revealed rows slide under the finger and the
  // highlight should move to a higher-index row.
  flushRAF(25);
  const endIdx = scene.highlightedIdx();
  assert.ok(
    endIdx > startIdx,
    `highlight should follow revealed rows: start=${startIdx} end=${endIdx}`,
  );

  // Exactly one row should carry the highlight at a time.
  const highlighted = scene.structurePanel.querySelectorAll(
    '.structure-columns-table tbody tr.drag-over, .structure-columns-table tbody tr.drag-into',
  );
  assert.equal(highlighted.length, 1, 'only one row should be highlighted');
});
