import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';
import { showFeedbackManager, setFeedbackManagerDeps } from '../client/src/ui/feedback-manager.js';

registerGlobalsTeardown();

function createDeferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flushMicrotasks(turns = 8) {
  for (let i = 0; i < turns; i++) {
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 0));
}

function makeJsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function setupDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/',
  });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Event = dom.window.Event;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.window.t = (k) => k;
  return dom;
}

function makeItems(overrides = {}) {
  return [
    {
      id: 'fb-101',
      dateTime: '2026-12-20T10:00:00.000Z',
      username: 'alice',
      type: 'error',
      context: 'clients',
      content: 'Erro ao gravar registo',
      state: 'new',
      ...(overrides.first || {}),
    },
    {
      id: 'fb-202',
      dateTime: '2026-12-20T11:00:00.000Z',
      username: 'bruno',
      type: 'error',
      context: 'clients',
      content: 'Segundo registo independente',
      state: 'triaged',
      ...(overrides.second || {}),
    },
  ];
}

test('PATCH 409, 403 and network failure roll back to confirmed state, preserve filters/focus and leave second ID untouched, then 200 updates and reloads filtered list', async () => {
  setupDom();
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const toasts = [];
    const fetchCalls = [];
    let currentItems = makeItems();
    let patchHandler = null;
    let onToastHook = null;

    setFeedbackManagerDeps({
      showToast(message, level) {
        toasts.push({ message, level });
        if (onToastHook) onToastHook(message, level);
      },
    });

    globalThis.fetch = (url, opts = {}) => {
      const method = (opts.method || 'GET').toUpperCase();
      fetchCalls.push({ url: String(url), method, body: opts.body || null });

      if (method === 'GET') {
        return Promise.resolve(makeJsonResponse(200, {
          summary: { total: currentItems.length },
          items: currentItems.map((it) => ({ ...it })),
        }));
      }
      if (method === 'PATCH') {
        return patchHandler(String(url), opts);
      }
      throw new Error('Unexpected method: ' + method);
    };

    showFeedbackManager();
    await flushMicrotasks();

    const typeSel = document.querySelector('[data-testid="feedback-filter-type"]');
    const stateSel = document.querySelector('[data-testid="feedback-filter-state"]');
    const contextInput = document.querySelector('[data-testid="feedback-filter-context"]');

    // Apply active filters and reload cleanly
    typeSel.value = 'error';
    typeSel.dispatchEvent(new Event('change', { bubbles: true }));
    await flushMicrotasks();

    stateSel.value = 'new';
    stateSel.dispatchEvent(new Event('change', { bubbles: true }));
    await flushMicrotasks();

    contextInput.value = 'clients';
    const refreshBtn = document.querySelector('[data-testid="feedback-manager-refresh"]');
    refreshBtn.click();
    await flushMicrotasks();

    assert.equal(typeSel.value, 'error');
    assert.equal(stateSel.value, 'new');
    assert.equal(contextInput.value, 'clients');

    const getCountBeforeFailures = fetchCalls.filter((c) => c.method === 'GET').length;

    const failureModes = [
      {
        label: 'HTTP 409',
        respond: (deferred) => deferred.resolve(makeJsonResponse(409, { ok: false, error: 'conflict' })),
      },
      {
        label: 'HTTP 403',
        respond: (deferred) => deferred.resolve(makeJsonResponse(403, { ok: false, error: 'forbidden' })),
      },
      {
        label: 'network failure',
        respond: (deferred) => deferred.reject(new TypeError('Failed to fetch')),
      },
    ];

    for (const mode of failureModes) {
      toasts.length = 0;
      const deferred = createDeferred();
      patchHandler = () => deferred.promise;

      const sel1 = document.querySelector('[data-testid="feedback-state-fb-101"]');
      const sel2 = document.querySelector('[data-testid="feedback-state-fb-202"]');

      assert.equal(sel1.value, 'new', `${mode.label}: initial value should be new`);
      assert.equal(sel1.dataset.confirmedState, 'new', `${mode.label}: confirmed state should be new`);
      assert.equal(sel2.value, 'triaged', `${mode.label}: second ID initial value`);
      assert.equal(sel2.disabled, false, `${mode.label}: second ID starts enabled`);

      // Change first ID from new -> resolved
      sel1.value = 'resolved';
      sel1.dispatchEvent(new Event('change', { bubbles: true }));

      // While in flight: only sel1 is disabled; confirmedState unchanged; sel2 unaffected
      assert.equal(sel1.disabled, true, `${mode.label}: sel1 disabled while PATCH pending`);
      assert.equal(sel1.dataset.confirmedState, 'new', `${mode.label}: confirmed state unchanged before server confirmation`);
      assert.equal(sel2.disabled, false, `${mode.label}: sel2 remains enabled while sel1 is pending`);
      assert.equal(sel2.value, 'triaged', `${mode.label}: sel2 value untouched`);

      mode.respond(deferred);
      await flushMicrotasks();

      // After failure: sel1 rolled back, enabled, focused, 1 error toast, 0 success toasts, filters intact, no GET reload
      assert.equal(sel1.value, 'new', `${mode.label}: sel1 rolled back to confirmed state`);
      assert.equal(sel1.dataset.confirmedState, 'new', `${mode.label}: confirmed state remains new`);
      assert.equal(sel1.disabled, false, `${mode.label}: sel1 re-enabled for retry`);
      assert.equal(document.activeElement, sel1, `${mode.label}: sel1 regains focus after failure`);

      const errors = toasts.filter((x) => x.level === 'error');
      const successes = toasts.filter((x) => x.level === 'success');
      assert.equal(errors.length, 1, `${mode.label}: exactly 1 error toast`);
      assert.equal(successes.length, 0, `${mode.label}: 0 success toasts`);

      assert.equal(typeSel.value, 'error', `${mode.label}: type filter preserved`);
      assert.equal(stateSel.value, 'new', `${mode.label}: state filter preserved`);
      assert.equal(contextInput.value, 'clients', `${mode.label}: context filter preserved`);

      assert.equal(
        fetchCalls.filter((c) => c.method === 'GET').length,
        getCountBeforeFailures,
        `${mode.label}: no reload GET triggered on failure`,
      );

      // Second ID completely untouched
      assert.equal(sel2.value, 'triaged', `${mode.label}: second ID value untouched after failure`);
      assert.equal(sel2.dataset.confirmedState, 'triaged', `${mode.label}: second ID confirmed state untouched`);
      assert.equal(sel2.disabled, false, `${mode.label}: second ID still enabled`);
    }

    // Now succeed with HTTP 200 and verify server-returned state adoption + filtered reload
    toasts.length = 0;
    const sel1BeforeSuccess = document.querySelector('[data-testid="feedback-state-fb-101"]');
    let observedBeforeReload = null;
    onToastHook = (msg, level) => {
      if (level === 'success') {
        observedBeforeReload = {
          value: sel1BeforeSuccess.value,
          confirmedState: sel1BeforeSuccess.dataset.confirmedState,
          disabled: sel1BeforeSuccess.disabled,
        };
      }
    };

    patchHandler = (url, opts) => {
      assert.equal(url, '/api/feedback/fb-101');
      assert.deepEqual(JSON.parse(opts.body), { state: 'resolved' });
      currentItems = makeItems({ first: { state: 'resolved' } });
      return Promise.resolve(makeJsonResponse(200, {
        ok: true,
        item: { id: 'fb-101', state: 'resolved' },
      }));
    };

    sel1BeforeSuccess.value = 'resolved';
    sel1BeforeSuccess.dispatchEvent(new Event('change', { bubbles: true }));
    await flushMicrotasks();

    assert.deepEqual(observedBeforeReload, {
      value: 'resolved',
      confirmedState: 'resolved',
      disabled: false,
    });

    assert.equal(toasts.filter((x) => x.level === 'success').length, 1);
    assert.equal(toasts.filter((x) => x.level === 'error').length, 0);

    const getCalls = fetchCalls.filter((c) => c.method === 'GET');
    assert.equal(getCalls.length, getCountBeforeFailures + 1, 'triggers filtered reload on 200');
    const lastGetUrl = getCalls[getCalls.length - 1].url;
    assert.equal(lastGetUrl, '/api/feedback?type=error&state=new&context=clients');

    const sel1Reloaded = document.querySelector('[data-testid="feedback-state-fb-101"]');
    const sel2Reloaded = document.querySelector('[data-testid="feedback-state-fb-202"]');
    assert.equal(sel1Reloaded.value, 'resolved');
    assert.equal(sel1Reloaded.dataset.confirmedState, 'resolved');
    assert.equal(sel2Reloaded.value, 'triaged');
    assert.equal(sel2Reloaded.dataset.confirmedState, 'triaged');
  } finally {
    console.error = originalConsoleError;
  }
});

test('PATCH 200 adopts the server-returned state even when it differs from requested state', async () => {
  setupDom();
  const toasts = [];
  let observed = null;

  setFeedbackManagerDeps({
    showToast(message, level) {
      toasts.push({ message, level });
      const sel = document.querySelector('[data-testid="feedback-state-fb-101"]');
      if (level === 'success' && sel) {
        observed = { value: sel.value, confirmedState: sel.dataset.confirmedState, disabled: sel.disabled };
      }
    },
  });

  let reloadItems = makeItems({ first: { state: 'triaged' } });
  let getCount = 0;

  globalThis.fetch = (url, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    if (method === 'GET') {
      getCount++;
      const items = getCount === 1 ? makeItems() : reloadItems;
      return Promise.resolve(makeJsonResponse(200, { summary: { total: items.length }, items }));
    }
    if (method === 'PATCH') {
      return Promise.resolve(makeJsonResponse(200, {
        ok: true,
        item: { id: 'fb-101', state: 'triaged' },
      }));
    }
    throw new Error('Unexpected method: ' + method);
  };

  showFeedbackManager();
  await flushMicrotasks();

  const sel1 = document.querySelector('[data-testid="feedback-state-fb-101"]');
  sel1.value = 'resolved';
  sel1.dispatchEvent(new Event('change', { bubbles: true }));
  await flushMicrotasks();

  assert.deepEqual(observed, {
    value: 'triaged',
    confirmedState: 'triaged',
    disabled: false,
  });
  assert.equal(toasts.filter((x) => x.level === 'success').length, 1);
  assert.equal(document.querySelector('[data-testid="feedback-state-fb-101"]').value, 'triaged');
});

test('stale PATCH responses (both failure and success) after reload do not mutate newer render or other rows', async () => {
  setupDom();
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const toasts = [];
    let getCount = 0;
    const pendingPatches = [];

    setFeedbackManagerDeps({
      showToast(message, level) {
        toasts.push({ message, level });
      },
    });

    let serverItems = makeItems();

    globalThis.fetch = (url, opts = {}) => {
      const method = (opts.method || 'GET').toUpperCase();
      if (method === 'GET') {
        getCount++;
        return Promise.resolve(makeJsonResponse(200, {
          summary: { total: serverItems.length },
          items: serverItems.map((it) => ({ ...it })),
        }));
      }
      if (method === 'PATCH') {
        const d = createDeferred();
        pendingPatches.push({ url: String(url), deferred: d });
        return d.promise;
      }
      throw new Error('Unexpected method: ' + method);
    };

    showFeedbackManager();
    await flushMicrotasks();

    // Start two in-flight PATCH requests on the initial render
    const oldSel1 = document.querySelector('[data-testid="feedback-state-fb-101"]');
    const oldSel2 = document.querySelector('[data-testid="feedback-state-fb-202"]');

    oldSel1.value = 'resolved';
    oldSel1.dispatchEvent(new Event('change', { bubbles: true }));

    oldSel2.value = 'dismissed';
    oldSel2.dispatchEvent(new Event('change', { bubbles: true }));

    assert.equal(pendingPatches.length, 2);
    assert.equal(oldSel1.disabled, true);
    assert.equal(oldSel2.disabled, true);

    // Now reload the list with updated server state before either PATCH settles
    serverItems = makeItems({
      first: { state: 'triaged' },
      second: { state: 'new' },
    });
    document.querySelector('[data-testid="feedback-manager-refresh"]').click();
    await flushMicrotasks();

    const getCountAfterRefresh = getCount;
    const newSel1 = document.querySelector('[data-testid="feedback-state-fb-101"]');
    const newSel2 = document.querySelector('[data-testid="feedback-state-fb-202"]');
    assert.notEqual(newSel1, oldSel1);
    assert.equal(newSel1.value, 'triaged');
    assert.equal(newSel1.dataset.confirmedState, 'triaged');
    assert.equal(newSel1.disabled, false);
    assert.equal(newSel2.value, 'new');
    assert.equal(newSel2.dataset.confirmedState, 'new');
    assert.equal(newSel2.disabled, false);

    // Focus newSel2 so we can verify stale failure does not steal focus
    newSel2.focus();
    assert.equal(document.activeElement, newSel2);

    // Settle first stale PATCH with 409 failure and second stale PATCH with 200 success
    pendingPatches[0].deferred.resolve(makeJsonResponse(409, { ok: false, error: 'conflict' }));
    pendingPatches[1].deferred.resolve(makeJsonResponse(200, {
      ok: true,
      item: { id: 'fb-202', state: 'dismissed' },
    }));
    await flushMicrotasks();

    // Neither stale response should affect the current DOM, focus, toasts, or trigger a reload
    assert.equal(newSel1.value, 'triaged');
    assert.equal(newSel1.dataset.confirmedState, 'triaged');
    assert.equal(newSel1.disabled, false);
    assert.equal(newSel2.value, 'new');
    assert.equal(newSel2.dataset.confirmedState, 'new');
    assert.equal(newSel2.disabled, false);
    assert.equal(document.activeElement, newSel2);
    assert.equal(toasts.length, 0);
    assert.equal(getCount, getCountAfterRefresh);
  } finally {
    console.error = originalConsoleError;
  }
});

test('stale PATCH response is ignored if selector data-id was mutated to another row', async () => {
  setupDom();
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const toasts = [];
    const deferred = createDeferred();

    setFeedbackManagerDeps({
      showToast(message, level) {
        toasts.push({ message, level });
      },
    });

    globalThis.fetch = (url, opts = {}) => {
      const method = (opts.method || 'GET').toUpperCase();
      if (method === 'GET') {
        const items = makeItems();
        return Promise.resolve(makeJsonResponse(200, { summary: { total: items.length }, items }));
      }
      if (method === 'PATCH') {
        return deferred.promise;
      }
      throw new Error('Unexpected method: ' + method);
    };

    showFeedbackManager();
    await flushMicrotasks();

    const sel1 = document.querySelector('[data-testid="feedback-state-fb-101"]');
    sel1.value = 'resolved';
    sel1.dispatchEvent(new Event('change', { bubbles: true }));

    // Simulate selector being reassigned to another ID before response returns
    sel1.setAttribute('data-id', 'fb-999');
    sel1.dataset.confirmedState = 'dismissed';
    sel1.value = 'dismissed';
    sel1.disabled = false;

    deferred.resolve(makeJsonResponse(409, { ok: false, error: 'conflict' }));
    await flushMicrotasks();

    assert.equal(sel1.value, 'dismissed');
    assert.equal(sel1.dataset.confirmedState, 'dismissed');
    assert.equal(sel1.disabled, false);
    assert.equal(toasts.length, 0);
  } finally {
    console.error = originalConsoleError;
  }
});
