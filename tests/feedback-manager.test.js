import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import { setFeedbackManagerDeps, showFeedbackManager } from '../client/src/ui/feedback-manager.js';

registerGlobalsTeardown();

const ITEM_ERROR = {
  id: 1,
  username: 'alice',
  dateTime: '2026-12-20T10:00:00.000Z',
  content: 'Crash ao guardar',
  type: 'error',
  context: 'orders',
  state: 'new',
};

const ITEM_PRAISE = {
  id: 2,
  username: 'bob',
  dateTime: '2026-12-20T11:00:00.000Z',
  content: 'Excelente pesquisa',
  type: 'praise',
  context: 'invoices',
  state: 'resolved',
};

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    json: async () => body,
  };
}

async function flushMicrotasks(turns = 6) {
  for (let i = 0; i < turns; i += 1) {
    await Promise.resolve();
  }
}

function setupDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/' });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Event = dom.window.Event;
  window.t = (key) => key;
  return dom;
}

function q(testId) {
  return document.querySelector(`[data-testid="${testId}"]`);
}

test('filters by type error and opens relation with only ID 1 without extra unfiltered fetch', async () => {
  setupDom();
  const fetchCalls = [];
  const openedWith = [];
  const toasts = [];

  globalThis.fetch = async (url) => {
    fetchCalls.push(String(url));
    const parsed = new URL(String(url), 'https://example.test');
    const type = parsed.searchParams.get('type');
    if (type === 'error') {
      return jsonResponse({ items: [ITEM_ERROR], summary: { total: 1 } });
    }
    return jsonResponse({ items: [ITEM_ERROR, ITEM_PRAISE], summary: { total: 2 } });
  };

  setFeedbackManagerDeps({
    showToast: (msg, kind) => toasts.push({ msg, kind }),
    openAsRelation: (items) => openedWith.push(items),
  });

  showFeedbackManager();
  assert.equal(q('feedback-open-relation').disabled, true, 'disabled during initial load');
  assert.ok(q('feedback-manager-loading'), 'shows loading indicator initially');

  await flushMicrotasks();

  assert.deepEqual(fetchCalls, ['/api/feedback']);
  assert.ok(q('feedback-row-1'));
  assert.ok(q('feedback-row-2'));
  assert.equal(q('feedback-open-relation').disabled, false);

  const typeSel = q('feedback-filter-type');
  typeSel.value = 'error';
  typeSel.dispatchEvent(new Event('change'));

  assert.equal(q('feedback-open-relation').disabled, true, 'disabled while filtered request is in flight');
  await flushMicrotasks();

  assert.deepEqual(fetchCalls, ['/api/feedback', '/api/feedback?type=error']);
  assert.ok(q('feedback-row-1'));
  assert.equal(q('feedback-row-2'), null);
  assert.equal(q('feedback-open-relation').disabled, false);

  q('feedback-open-relation').click();

  assert.deepEqual(fetchCalls, ['/api/feedback', '/api/feedback?type=error'], 'no extra fetch on Open as Relation');
  assert.equal(openedWith.length, 1);
  assert.deepEqual(openedWith[0].map((it) => it.id), [1]);
  assert.equal(document.querySelector('.feedback-manager-dialog'), null, 'dialog closes after successful open');
  assert.equal(toasts.length, 0);
});

test('fast context search with debounce invalidates local copy and disables Open as Relation until loaded', async () => {
  setupDom();
  const fetchCalls = [];
  const pending = [];
  const openedWith = [];

  globalThis.fetch = (url) => {
    fetchCalls.push(String(url));
    const d = createDeferred();
    pending.push({ url: String(url), deferred: d });
    return d.promise;
  };

  setFeedbackManagerDeps({
    showToast: () => {},
    openAsRelation: (items) => openedWith.push(items),
  });

  showFeedbackManager();
  assert.equal(fetchCalls.length, 1);
  pending[0].deferred.resolve(jsonResponse({ items: [ITEM_ERROR, ITEM_PRAISE], summary: { total: 2 } }));
  await flushMicrotasks();

  const openBtn = q('feedback-open-relation');
  const contextInput = q('feedback-filter-context');
  assert.equal(openBtn.disabled, false);

  // Rapid typing triggers debounce
  contextInput.value = 'ord';
  contextInput.dispatchEvent(new Event('input'));
  assert.equal(openBtn.disabled, true, 'disabled immediately during debounce');
  assert.ok(q('feedback-manager-loading'), 'shows loading indicator during debounce');

  // Even forcing a click while disabled/invalidated must not open stale items
  openBtn.click();
  assert.equal(openedWith.length, 0);

  await new Promise((r) => setTimeout(r, 120));
  contextInput.value = '  orders  ';
  contextInput.dispatchEvent(new Event('input'));
  assert.equal(openBtn.disabled, true, 'still disabled after second keystroke');
  assert.equal(fetchCalls.length, 1, 'debounced fetch has not fired yet');

  // Wait for 300ms debounce to fire
  await new Promise((r) => setTimeout(r, 340));
  assert.deepEqual(fetchCalls, ['/api/feedback', '/api/feedback?context=orders']);
  assert.equal(openBtn.disabled, true, 'still disabled while debounced fetch is in flight');

  pending[1].deferred.resolve(jsonResponse({ items: [ITEM_ERROR], summary: { total: 1 } }));
  await flushMicrotasks();

  assert.equal(openBtn.disabled, false, 're-enabled after debounced response arrives');
  openBtn.click();
  assert.equal(openedWith.length, 1);
  assert.deepEqual(openedWith[0].map((it) => it.id), [1]);
  assert.equal(fetchCalls.length, 2, 'no extra fetch on open');
});

test('out-of-order responses and late failures from stale requests are ignored', async () => {
  setupDom();
  const requests = [];
  const openedWith = [];

  globalThis.fetch = (url) => {
    const d = createDeferred();
    requests.push({ url: String(url), deferred: d });
    return d.promise;
  };

  setFeedbackManagerDeps({
    showToast: () => {},
    openAsRelation: (items) => openedWith.push(items),
  });

  showFeedbackManager();
  requests[0].deferred.resolve(jsonResponse({ items: [ITEM_ERROR, ITEM_PRAISE], summary: { total: 2 } }));
  await flushMicrotasks();

  const typeSel = q('feedback-filter-type');
  const openBtn = q('feedback-open-relation');

  // Request #1: filter type=error (slow)
  typeSel.value = 'error';
  typeSel.dispatchEvent(new Event('change'));
  assert.equal(openBtn.disabled, true);

  // Request #2: filter type=praise (fast)
  typeSel.value = 'praise';
  typeSel.dispatchEvent(new Event('change'));
  assert.equal(openBtn.disabled, true);
  assert.equal(requests.length, 3);

  // Newer request (#2, praise) resolves FIRST
  requests[2].deferred.resolve(jsonResponse({ items: [ITEM_PRAISE], summary: { total: 1 } }));
  await flushMicrotasks();

  assert.ok(q('feedback-row-2'));
  assert.equal(q('feedback-row-1'), null);
  assert.match(q('feedback-manager-summary').textContent, /1/);
  assert.equal(openBtn.disabled, false);

  // Older request (#1, error) resolves LATER — must be ignored
  requests[1].deferred.resolve(jsonResponse({ items: [ITEM_ERROR], summary: { total: 99 } }));
  await flushMicrotasks();

  assert.ok(q('feedback-row-2'), 'praise row remains visible');
  assert.equal(q('feedback-row-1'), null, 'stale error row must not replace praise row');
  assert.match(q('feedback-manager-summary').textContent, /1/, 'stale summary must not overwrite current summary');
  assert.equal(openBtn.disabled, false);

  // Trigger another slow request (#3, state=new) then supersede with (#4, state=resolved)
  const stateSel = q('feedback-filter-state');
  stateSel.value = 'new';
  stateSel.dispatchEvent(new Event('change'));
  stateSel.value = 'resolved';
  stateSel.dispatchEvent(new Event('change'));

  requests[4].deferred.resolve(jsonResponse({ items: [ITEM_PRAISE], summary: { total: 1 } }));
  await flushMicrotasks();
  assert.equal(openBtn.disabled, false);

  // Older request (#3) FAILS later — must be ignored
  requests[3].deferred.reject(new Error('network timeout'));
  await flushMicrotasks();

  assert.equal(q('feedback-manager-error'), null, 'stale rejection must not show error');
  assert.ok(q('feedback-row-2'), 'current list preserved after stale failure');
  assert.equal(openBtn.disabled, false);

  openBtn.click();
  assert.equal(openedWith.length, 1);
  assert.deepEqual(openedWith[0].map((it) => it.id), [2]);
});

test('load failure disables open and stays distinct from empty and loading; open failure keeps dialog open and preserves isolated clone', async () => {
  setupDom();
  const toasts = [];
  const fetchCalls = [];
  let shouldFailOpen = true;
  const openedBatches = [];

  globalThis.fetch = async (url) => {
    fetchCalls.push(String(url));
    const parsed = new URL(String(url), 'https://example.test');
    const type = parsed.searchParams.get('type');
    if (type === 'malfunction') {
      return jsonResponse({ error: 'boom' }, { ok: false, status: 500 });
    }
    if (type === 'improvement') {
      return jsonResponse({ items: [], summary: { total: 0 } });
    }
    return jsonResponse({ items: [ITEM_ERROR], summary: { total: 1 } });
  };

  setFeedbackManagerDeps({
    showToast: (msg, kind) => toasts.push({ msg, kind }),
    openAsRelation: (items) => {
      if (shouldFailOpen) {
        // Mutate received copy before failing to verify structuredClone isolation
        items[0].content = 'MUTATED';
        items.push({ id: 999 });
        throw new Error('open failed');
      }
      openedBatches.push(items);
    },
  });

  showFeedbackManager();
  await flushMicrotasks();

  const typeSel = q('feedback-filter-type');
  const openBtn = q('feedback-open-relation');

  // 1. Load failure state
  typeSel.value = 'malfunction';
  typeSel.dispatchEvent(new Event('change'));
  await flushMicrotasks();

  assert.ok(q('feedback-manager-error'), 'renders error state');
  assert.equal(q('feedback-manager-empty'), null, 'error is not rendered as empty');
  assert.equal(q('feedback-manager-loading'), null, 'error is not rendered as loading');
  assert.equal(q('feedback-manager-summary').textContent, '', 'clears stale summary on error');
  assert.equal(openBtn.disabled, true, 'open button disabled on load error');

  // 2. Empty result state (distinct from error and loading)
  typeSel.value = 'improvement';
  typeSel.dispatchEvent(new Event('change'));
  await flushMicrotasks();

  assert.ok(q('feedback-manager-empty'), 'renders empty state');
  assert.equal(q('feedback-manager-error'), null, 'empty is not rendered as error');
  assert.equal(q('feedback-manager-loading'), null, 'empty is not rendered as loading');
  assert.match(q('feedback-manager-summary').textContent, /0/, 'summary shows 0 for empty result');
  assert.equal(openBtn.disabled, false, 'valid empty result allows opening empty filtered relation');

  // 3. Open failure keeps dialog open, shows toast, and does not corrupt local items
  typeSel.value = '';
  typeSel.dispatchEvent(new Event('change'));
  await flushMicrotasks();

  const callsBeforeOpen = fetchCalls.length;
  openBtn.click();

  assert.equal(fetchCalls.length, callsBeforeOpen, 'no extra fetch on failed open');
  assert.ok(document.querySelector('.feedback-manager-dialog'), 'dialog stays open when openAsRelation throws');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].kind, 'error');
  assert.equal(toasts[0].msg, 'relation.feedback.load_error');

  // Retry open when openAsRelation succeeds: receives unmutated clone and closes dialog
  shouldFailOpen = false;
  openBtn.click();

  assert.equal(openedBatches.length, 1);
  assert.equal(openedBatches[0].length, 1);
  assert.equal(openedBatches[0][0].id, 1);
  assert.equal(openedBatches[0][0].content, ITEM_ERROR.content, 'structuredClone protected internal items from prior mutation');
  assert.equal(document.querySelector('.feedback-manager-dialog'), null, 'dialog closes once open succeeds');
});

test('async openAsRelation rejection keeps dialog open and informs user', async () => {
  setupDom();
  const toasts = [];
  const openDeferred = createDeferred();

  globalThis.fetch = async () => jsonResponse({ items: [ITEM_ERROR], summary: { total: 1 } });

  setFeedbackManagerDeps({
    showToast: (msg, kind) => toasts.push({ msg, kind }),
    openAsRelation: () => openDeferred.promise,
  });

  showFeedbackManager();
  await flushMicrotasks();

  const openBtn = q('feedback-open-relation');
  openBtn.click();
  assert.equal(openBtn.disabled, true, 'disabled while async open is pending');
  assert.ok(document.querySelector('.feedback-manager-dialog'), 'dialog stays open while async open is pending');

  openDeferred.reject(new Error('async open failed'));
  await flushMicrotasks();

  assert.ok(document.querySelector('.feedback-manager-dialog'), 'dialog remains open after async rejection');
  assert.equal(openBtn.disabled, false, 'button re-enabled after async rejection');
  assert.equal(toasts.length, 1);
  assert.equal(toasts[0].kind, 'error');

  // Clean up dialog
  q('feedback-manager-close').click();
  assert.equal(document.querySelector('.feedback-manager-dialog'), null);
});
