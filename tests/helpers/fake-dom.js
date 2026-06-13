/**
 * Minimal DOM doubles for exercising the lesson milestone detector in Node.
 *
 * The detector predicates only ever touch a tiny slice of the DOM:
 *   - e.target.closest(sel)  → ancestor lookup
 *   - e.target.matches(sel)  → self match
 *   - e.target.value         → for nonEmptyValue
 *   - document.querySelector(sel) → for `requires`
 * so we model exactly that and nothing more.
 */

/**
 * Builds a fake event.
 * @param {string} type - DOM event type (e.g. 'click', 'keydown', 'mouseover').
 * @param {object} opts
 * @param {string[]} [opts.matches]  - selectors that e.target.matches() returns true for.
 * @param {object}   [opts.closest]  - map selector → element returned by e.target.closest().
 *                                      A truthy value means "found"; use a stub element object.
 * @param {*}        [opts.value]    - e.target.value (for nonEmptyValue milestones).
 * @param {boolean}  [opts.shiftKey] - modifier flag (sort multi).
 * @param {string}   [opts.key]      - keyboard key (for keydown milestones).
 */
export function makeEvent(type, opts = {}) {
  const matches = opts.matches || [];
  const closestMap = opts.closest || {};
  return {
    type,
    shiftKey: !!opts.shiftKey,
    key: opts.key,
    target: {
      value: opts.value,
      matches(sel) { return matches.indexOf(sel) !== -1; },
      closest(sel) {
        return Object.prototype.hasOwnProperty.call(closestMap, sel) ? closestMap[sel] : null;
      }
    }
  };
}

/**
 * Installs a global `window`/`document` whose `querySelector` reports the given
 * selectors as present. Returns a control object to mutate the present set and
 * restore the previous globals.
 *
 * The document is also "render-safe": it answers `createElement`, exposes a
 * `body` with an `appendChild`, and accepts `addEventListener`, so code paths
 * that re-render a panel (build an element, set innerHTML, attach delegated
 * listeners) run without throwing. Created elements are inert stubs whose
 * `querySelector` returns null and `querySelectorAll` returns [], so the
 * event-wiring pass becomes a no-op rather than a crash.
 */
export function installFakeDocument(presentSelectors = []) {
  const present = new Set(presentSelectors);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;

  globalThis.window = globalThis.window || {};
  globalThis.document = {
    querySelector(sel) { return present.has(sel) ? { _stub: sel } : null; },
    createElement() { return makeStubElement(); },
    addEventListener() {},
    removeEventListener() {},
    body: { appendChild() {}, removeChild() {} }
  };

  return {
    setPresent(sel) { present.add(sel); },
    clear() { present.clear(); },
    restore() {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    }
  };
}

/** An inert detached element: settable innerHTML, no children to find. */
function makeStubElement() {
  return {
    className: '',
    innerHTML: '',
    dataset: {},
    style: {},
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    remove() {},
    querySelector() { return null; },
    querySelectorAll() { return []; }
  };
}

/**
 * Installs a global `localStorage` backed by a plain object. Returns a control
 * object exposing the raw store and a `clear()` so tests start from a known
 * state.
 */
export function installFakeLocalStorage(seed = {}) {
  const store = Object.assign(Object.create(null), seed);
  const prev = globalThis.localStorage;
  globalThis.localStorage = {
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; },
    clear() { Object.keys(store).forEach(k => delete store[k]); }
  };
  return {
    store,
    get(k) { return globalThis.localStorage.getItem(k); },
    json(k) { const v = globalThis.localStorage.getItem(k); return v == null ? null : JSON.parse(v); },
    clear() { globalThis.localStorage.clear(); },
    restore() { globalThis.localStorage = prev; }
  };
}

/**
 * Installs a no-op global `fetch` that resolves to a non-ok response, so the
 * fire-and-forget progress push/pull never touches a real network and never
 * feeds data back into the cache. Returns a control with the recorded calls.
 */
export function installFakeFetch() {
  const calls = [];
  const prev = globalThis.fetch;
  globalThis.fetch = function(url, opts) {
    calls.push({ url, opts });
    return Promise.resolve({ ok: false, json() { return Promise.resolve(null); } });
  };
  return {
    calls,
    restore() { globalThis.fetch = prev; }
  };
}

/** A simple stub element usable as a `closest` hit. */
export const STUB_EL = { _stub: true };

/* ===========================================================================
 * Richer DOM double for the conditional (showhide / setvalue) engine
 * (client/src/core/conditional.js).
 *
 * The conditional engine walks the form with attribute selectors that the
 * minimal doubles above cannot answer:
 *   - [data-col="N"], [data-field-col="N"], [data-lookup-col="N"]
 *   - descendant combinators, e.g. `[data-col="N"] input`
 *   - tag + attribute, e.g. `input[type="radio"]`, plus the `:checked` pseudo
 *   - `.class` selectors (e.g. `.row-field-value`)
 * and it drives real-time updates by attaching `input`/`change` listeners to
 * source controls and dispatching events. `el()` builds a tree of nodes that
 * support querySelector/querySelectorAll/closest for those selectors and
 * addEventListener/dispatchEvent with bubbling, so listener-driven cascades
 * (initConditionalRules) can be exercised end to end. `fireEvent()` is a small
 * helper to simulate a user changing a control.
 * ========================================================================= */

/**
 * Parses a single compound selector token (no combinators, no commas) into a
 * predicate over a fake element.
 */
function parseSimpleSelector(token) {
  let s = token.trim();
  let tag = null;
  const attrs = [];
  const classes = [];
  const pseudos = [];
  const tagM = s.match(/^[a-zA-Z][\w-]*/);
  if (tagM) { tag = tagM[0].toUpperCase(); s = s.slice(tagM[0].length); }
  let m;
  for (;;) {
    if ((m = s.match(/^\[([\w-]+)="([^"]*)"\]/))) { attrs.push([m[1], m[2]]); s = s.slice(m[0].length); }
    else if ((m = s.match(/^\.([\w-]+)/))) { classes.push(m[1]); s = s.slice(m[0].length); }
    else if ((m = s.match(/^:([\w-]+)/))) { pseudos.push(m[1]); s = s.slice(m[0].length); }
    else break;
  }
  return (el) => {
    if (!el || !el._isFakeEl) return false;
    if (tag && el.tagName !== tag) return false;
    for (const [k, v] of attrs) {
      const cur = (k === 'type') ? el.type : el.getAttribute(k);
      if (String(cur == null ? '' : cur) !== v) return false;
    }
    for (const c of classes) { if (!el.classList.contains(c)) return false; }
    for (const p of pseudos) {
      if (p === 'checked' && !el.checked) return false;
    }
    return true;
  };
}

/** Matches a descendant-combinator token sequence (parts split by whitespace). */
function matchesToken(el, token) {
  const parts = token.trim().split(/\s+/);
  const last = parts.pop();
  if (!parseSimpleSelector(last)(el)) return false;
  let idx = parts.length - 1;
  let anc = el.parentNode;
  while (idx >= 0) {
    const pred = parseSimpleSelector(parts[idx]);
    let found = false;
    let node = anc;
    while (node) {
      if (pred(node)) { found = true; anc = node.parentNode; break; }
      node = node.parentNode;
    }
    if (!found) return false;
    idx--;
  }
  return true;
}

/** Matches a full selector (comma-separated list of compound tokens). */
function matchesSelector(el, selector) {
  return String(selector).split(',').map(s => s.trim()).filter(Boolean)
    .some(tok => matchesToken(el, tok));
}

/**
 * Creates a fake DOM element.
 * @param {string} tag - Tag name (e.g. 'div', 'input', 'select').
 * @param {object} [attrs] - Attribute map. Recognized keys include `class`,
 *   `type`, `value`, `checked`, and any `data-*`/other attribute.
 * @param {Array} [children] - Child elements.
 */
export function el(tag, attrs = {}, children = []) {
  const attrMap = {};
  const classes = new Set();
  let value = '';
  let valueExplicit = false;
  let selected = false;
  let checked = false;
  let type;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') { String(v).split(/\s+/).filter(Boolean).forEach(c => classes.add(c)); }
    else if (k === 'value') { value = v; valueExplicit = true; attrMap.value = v; }
    else if (k === 'checked') { checked = !!v; }
    else if (k === 'selected') { selected = !!v; }
    else if (k === 'type') { type = v; attrMap.type = v; }
    else { attrMap[k] = v; }
  }
  const listeners = {};
  const node = {
    _isFakeEl: true,
    tagName: String(tag).toUpperCase(),
    style: {},
    dataset: {},
    children: [],
    parentNode: null,
    get type() { return type; },
    set type(v) { type = v; },
    // A <select> with no explicitly-set value reflects its selected <option>
    // (mirroring real DOM), so code that pre-selects via `option.selected = true`
    // reads the chosen value back from the select.
    get value() {
      if (node.tagName === 'SELECT' && !valueExplicit) {
        const opt = node.children.find(c => c && c.tagName === 'OPTION' && c.selected);
        if (opt) return opt.value;
      }
      return value;
    },
    set value(v) { value = v; valueExplicit = true; },
    get selected() { return selected; },
    set selected(v) { selected = !!v; },
    get checked() { return checked; },
    set checked(v) { checked = !!v; },
    get className() { return [...classes].join(' '); },
    set className(v) {
      classes.clear();
      String(v).split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
    },
    // The assigned string is stored (so code that writes display markup and
    // later reads it back works), and assigning '' additionally detaches all
    // children — modeling the production "wipe a container before re-render"
    // pattern so stale nodes don't survive a querySelector.
    get innerHTML() { return node._innerHTML || ''; },
    set innerHTML(v) {
      node._innerHTML = String(v);
      if (String(v) === '') {
        node.children.forEach(c => { if (c) c.parentNode = null; });
        node.children.length = 0;
      }
    },
    classList: {
      add(n) { classes.add(n); },
      remove(n) { classes.delete(n); },
      contains(n) { return classes.has(n); },
      toggle(n, force) {
        const on = force === undefined ? !classes.has(n) : !!force;
        if (on) classes.add(n); else classes.delete(n);
        return on;
      }
    },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null; },
    setAttribute(k, v) { attrMap[k] = v; },
    appendChild(child) {
      node.children.push(child);
      if (child) child.parentNode = node;
      return child;
    },
    remove() {
      const p = node.parentNode;
      if (p && p.children) {
        const i = p.children.indexOf(node);
        if (i !== -1) p.children.splice(i, 1);
      }
      node.parentNode = null;
    },
    focus() {},
    _descendants() {
      const out = [];
      const walk = (n) => n.children.forEach(c => { out.push(c); walk(c); });
      walk(node);
      return out;
    },
    querySelector(sel) {
      return node._descendants().find(d => matchesSelector(d, sel)) || null;
    },
    querySelectorAll(sel) {
      return node._descendants().filter(d => matchesSelector(d, sel));
    },
    closest(sel) {
      let n = node;
      while (n) {
        if (n._isFakeEl && matchesSelector(n, sel)) return n;
        n = n.parentNode;
      }
      return null;
    },
    addEventListener(t, fn) { (listeners[t] || (listeners[t] = [])).push(fn); },
    removeEventListener(t, fn) {
      const list = listeners[t];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i !== -1) list.splice(i, 1);
    },
    dispatchEvent(ev) {
      const type2 = ev && ev.type;
      if (ev && ev.target == null) { try { ev.target = node; } catch (_) { /* read-only Event */ } }
      let cur = node;
      while (cur) {
        const list = cur._isFakeEl ? cur._listeners[type2] : null;
        if (list) list.slice().forEach(fn => fn.call(cur, ev));
        if (!ev || !ev.bubbles) break;
        cur = cur.parentNode;
      }
      return true;
    },
    _listeners: listeners
  };
  (children || []).forEach(c => node.appendChild(c));
  return node;
}

/**
 * Simulates a user-driven change on a control: optionally sets its value/checked
 * state, then dispatches a bubbling `input` and `change` event so listeners
 * attached by initConditionalRules fire.
 * @param {object} target - A fake element from `el()`.
 * @param {object} [opts] - { value, checked } to apply before dispatching.
 */
export function fireEvent(target, opts = {}) {
  if (Object.prototype.hasOwnProperty.call(opts, 'value')) target.value = opts.value;
  if (Object.prototype.hasOwnProperty.call(opts, 'checked')) target.checked = opts.checked;
  target.dispatchEvent({ type: 'input', bubbles: true, target });
  target.dispatchEvent({ type: 'change', bubbles: true, target });
}

/**
 * Installs a global `window`/`document` whose `createElement` produces rich
 * `el()` nodes (the same factory used above), and whose `body` is itself an
 * `el()` node. This lets code that imperatively builds a dialog
 * (createElement → setAttribute('data-testid') → addEventListener('click') →
 * appendChild → document.body.appendChild(overlay)) be exercised end to end:
 * after the dialog is shown, a test can locate a button via
 * `document.body.querySelector('[data-testid="..."]')` and click it with
 * `fireClick()`.
 *
 * @param {object} [opts]
 * @param {(k:string)=>string} [opts.t]  - translator for window.t (default: identity).
 * @param {(k:string,p?:object)=>string} [opts.tf] - param translator for window.tf.
 * @returns control object: { document, body, query, queryAll, restore }.
 */
export function installElDocument(opts = {}) {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const body = el('body');
  const documentObj = {
    body,
    createElement(tag) { return el(tag); },
    querySelector(sel) { return body.querySelector(sel); },
    querySelectorAll(sel) { return body.querySelectorAll(sel); },
    addEventListener() {},
    removeEventListener() {}
  };
  globalThis.window = Object.assign(globalThis.window || {}, {
    t: opts.t || ((x) => x),
    tf: opts.tf || ((x) => x)
  });
  globalThis.document = documentObj;
  return {
    document: documentObj,
    body,
    /** First descendant of body matching the selector (e.g. a data-testid). */
    query(sel) { return body.querySelector(sel); },
    /** All descendants of body matching the selector. */
    queryAll(sel) { return body.querySelectorAll(sel); },
    restore() {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    }
  };
}

/**
 * Dispatches a (non-bubbling by default) `click` event on a fake `el()` node so
 * its `addEventListener('click', …)` handlers fire.
 * @param {object} target - A fake element from `el()`.
 */
export function fireClick(target) {
  target.dispatchEvent({ type: 'click', bubbles: false, target });
}

/* ===========================================================================
 * Fake browser for the demo engine (client/src/ui/demo-mode.js)
 *
 * demo-mode.js has no imports and only ever touches the global browser surface
 * at call time: document.createElement / body.appendChild / querySelector,
 * element style / dataset / innerHTML / getBoundingClientRect / scrollIntoView /
 * addEventListener / remove, window.innerWidth|innerHeight|t, and the timer
 * primitives (setTimeout / setInterval / clearInterval / Date.now) used by its
 * `wait`/`waitForElement` polling.
 *
 * `installFakeBrowser` models exactly that, plus an auto-draining VIRTUAL clock
 * so the demo's multi-second animation/polling waits complete instantly in real
 * time while still advancing `Date.now()` deterministically (so a missing
 * target's 4 s `waitForElement` timeout actually elapses). Crucially, the fake
 * elements record every `dispatchEvent`, so a test can prove the demo never
 * fires a real DOM event.
 * ========================================================================= */

function selectorMatches(el, sel) {
  if (!el || !sel) return false;
  if (sel[0] === '.') {
    const want = sel.slice(1).split('.').filter(Boolean);
    const have = String(el.className || '').split(/\s+/);
    return want.every(c => have.indexOf(c) !== -1);
  }
  if (sel[0] === '#') return el.id === sel.slice(1);
  const dt = sel.match(/^\[data-testid="(.+)"\]$/);
  if (dt) return el.dataset && el.dataset.testid === dt[1];
  return false;
}

function makeFakeElement(tag, sink) {
  const listeners = {};
  const children = [];
  const stubCache = {};
  const el = {
    tagName: String(tag).toUpperCase(),
    className: '',
    id: '',
    dataset: {},
    style: {},
    textContent: '',
    _innerHTML: '',
    children,
    parentNode: null,
    /** Every event the code attempted to dispatch on this element. */
    dispatched: [],
    get innerHTML() { return this._innerHTML; },
    set innerHTML(v) { this._innerHTML = String(v); },
    appendChild(child) {
      children.push(child);
      if (child) child.parentNode = el;
      return child;
    },
    addEventListener(type, fn) { (listeners[type] || (listeners[type] = [])).push(fn); },
    removeEventListener(type, fn) {
      const list = listeners[type];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i !== -1) list.splice(i, 1);
    },
    dispatchEvent(ev) {
      el.dispatched.push(ev);
      if (sink) sink.push({ el, ev });
      (listeners[(ev && ev.type) || ''] || []).forEach(fn => fn(ev));
      return true;
    },
    /**
     * Invokes the element's registered `click` listeners directly, the way a
     * real `HTMLElement.click()` does. Unlike `dispatchEvent`, this does NOT
     * record into the dispatch sink — it models a user pressing one of the
     * "your turn" prompt buttons (Repeat / OK), not the demo firing a synthetic
     * event on one of its targets.
     */
    click() {
      (listeners['click'] || []).slice().forEach(fn => fn({ type: 'click', target: el }));
    },
    getBoundingClientRect() {
      return { left: 100, top: 100, width: 40, height: 20, right: 140, bottom: 120, x: 100, y: 100 };
    },
    scrollIntoView() {},
    remove() {
      if (el.parentNode && el.parentNode.children) {
        const i = el.parentNode.children.indexOf(el);
        if (i !== -1) el.parentNode.children.splice(i, 1);
      }
      el.parentNode = null;
      if (typeof el._onRemove === 'function') el._onRemove();
    },
    querySelector(sel) {
      for (const c of children) {
        if (selectorMatches(c, sel)) return c;
        const found = c.querySelector ? c.querySelector(sel) : null;
        if (found) return found;
      }
      // Buttons in the "your turn" prompt are injected via innerHTML, never as
      // real child nodes; return a stable stub when the markup mentions them so
      // the demo's addEventListener wiring doesn't throw. The cached stub is
      // returned for every lookup of the same selector, so a test can fetch the
      // same button the demo wired a listener onto and invoke it via `click()`.
      const token = sel.replace(/^[.#]/, '');
      if (el._innerHTML && el._innerHTML.indexOf(token) !== -1) {
        return stubCache[sel] || (stubCache[sel] = makeFakeElement('button', sink));
      }
      return null;
    },
    _listeners: listeners
  };
  return el;
}

/**
 * Installs fake `window`/`document` and an auto-draining virtual clock.
 *
 * @param {object} [opts]
 * @param {(k:string)=>string} [opts.t] - translator for window.t (default: identity).
 * @returns control object: { makeTarget, present, dispatchedEvents, now, idle, document, restore }
 */
export function installFakeBrowser(opts = {}) {
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    setTimeout: globalThis.setTimeout,
    setInterval: globalThis.setInterval,
    clearTimeout: globalThis.clearTimeout,
    clearInterval: globalThis.clearInterval,
    dateNow: Date.now
  };

  const present = new Map();      // selector → element resolvable by querySelector
  const topLevel = [];           // elements appended to document.body
  const dispatched = [];         // every (el, ev) the demo tried to dispatch

  function findInTree(el, sel) {
    if (selectorMatches(el, sel)) return el;
    for (const c of (el.children || [])) {
      const f = findInTree(c, sel);
      if (f) return f;
    }
    return null;
  }

  function docQuery(sel) {
    if (present.has(sel)) return present.get(sel);
    for (const el of topLevel) {
      const f = findInTree(el, sel);
      if (f) return f;
    }
    return null;
  }

  const body = makeFakeElement('body', dispatched);
  body.appendChild = (child) => {
    topLevel.push(child);
    if (child) {
      child.parentNode = body;
      child._onRemove = () => {
        const i = topLevel.indexOf(child);
        if (i !== -1) topLevel.splice(i, 1);
      };
    }
    return child;
  };

  // Document-level listeners (the demo installs a capture-phase `keydown` shield
  // on `document` while it runs). We track them so a test can dispatch a keydown
  // through `document.dispatchEvent` and prove the shield blocks it, and can
  // assert the listener is gone after the demo exits.
  const docListeners = {};
  const documentObj = {
    body,
    createElement: (tag) => makeFakeElement(tag, dispatched),
    querySelector: docQuery,
    addEventListener(type, fn) { (docListeners[type] || (docListeners[type] = [])).push(fn); },
    removeEventListener(type, fn) {
      const list = docListeners[type];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i !== -1) list.splice(i, 1);
    },
    dispatchEvent(ev) {
      dispatched.push({ el: documentObj, ev });
      (docListeners[(ev && ev.type) || ''] || []).slice().forEach(fn => fn(ev));
      return true;
    }
  };

  // ---- virtual clock --------------------------------------------------------
  let now = 0;
  let seq = 0;
  let timers = [];
  let draining = false;
  let drainPromise = Promise.resolve();

  function schedule() {
    if (!draining) drainPromise = drain();
  }

  async function drain() {
    draining = true;
    try {
      let guard = 0;
      for (;;) {
        await Promise.resolve();
        if (timers.length === 0) {
          await Promise.resolve();
          if (timers.length === 0) break;
        }
        if (++guard > 100000) break; // safety: never spin forever
        timers.sort((a, b) => (a.due - b.due) || (a.id - b.id));
        const timer = timers[0];
        if (now < timer.due) now = timer.due;
        if (timer.kind === 'interval') timer.due = now + timer.ms;
        else timers.shift();
        try { timer.fn(); } catch (e) { /* browsers swallow timer errors */ }
      }
    } finally {
      draining = false;
    }
  }

  globalThis.setTimeout = (fn, ms) => {
    const id = ++seq;
    timers.push({ id, due: now + (ms || 0), fn, kind: 'timeout' });
    schedule();
    return id;
  };
  globalThis.setInterval = (fn, ms) => {
    const id = ++seq;
    timers.push({ id, due: now + (ms || 0), fn, ms: ms || 0, kind: 'interval' });
    schedule();
    return id;
  };
  globalThis.clearTimeout = (id) => { timers = timers.filter(t => t.id !== id); };
  globalThis.clearInterval = globalThis.clearTimeout;
  Date.now = () => now;

  globalThis.window = { innerWidth: 1024, innerHeight: 768, t: opts.t || ((x) => x) };
  globalThis.document = documentObj;

  return {
    document: documentObj,
    /** Register a target element so querySelector(selector) resolves to it. */
    makeTarget(selector) {
      const el = makeFakeElement('div', dispatched);
      present.set(selector, el);
      return el;
    },
    present,
    /** All (el, ev) pairs the demo attempted to dispatch — expected to stay empty. */
    dispatchedEvents() { return dispatched; },
    /** Number of document-level listeners registered for `type` (e.g. the keydown shield). */
    documentListenerCount(type) { return (docListeners[type] || []).length; },
    now() { return now; },
    /** Resolves once the virtual clock has no remaining timers. */
    async idle() {
      for (let i = 0; i < 100000; i++) {
        await drainPromise;
        if (!draining && timers.length === 0) return;
        await Promise.resolve();
      }
    },
    restore() {
      globalThis.window = prev.window;
      globalThis.document = prev.document;
      globalThis.setTimeout = prev.setTimeout;
      globalThis.setInterval = prev.setInterval;
      globalThis.clearTimeout = prev.clearTimeout;
      globalThis.clearInterval = prev.clearInterval;
      Date.now = prev.dateNow;
    }
  };
}
