/**
 * Resilience tests for the "Show me" demo engine (client/src/ui/demo-mode.js).
 *
 * The demo is purely illustrative: it walks a ghost cursor over real DOM targets
 * and is meant to DEGRADE GRACEFULLY rather than throw. These tests drive the
 * public `enterDemoMode` entry point against a fake browser + auto-draining
 * virtual clock (so its multi-second waits/polls finish instantly) and lock in:
 *
 *   - targets that never appear are skipped and counted (one console.warn each),
 *   - the `relation.demo.steps_skipped` toast fires when ANY step is broken,
 *   - the `relation.demo.no_visual` toast fires for empty-step guides,
 *   - the demo NEVER dispatches a real DOM event on its targets.
 *
 * The actual completion path (real user action → milestone detector) is covered
 * by lessons-milestone.test.js; here we only assert the demo's resilience.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { installFakeBrowser } from './helpers/fake-dom.js';

const { enterDemoMode, isDemoActive, exitDemoMode } = await import('../client/src/ui/demo-mode.js');

const { setDemoModeDeps } = await import('../client/src/ui/demo-mode.js');

/** Builds a keydown event whose stopPropagation/preventDefault are spies. */
function makeKeydownEvent(key) {
  const ev = {
    type: 'keydown',
    key: key || 'a',
    stoppedPropagation: false,
    preventedDefault: false,
    stopPropagation() { this.stoppedPropagation = true; },
    preventDefault() { this.preventedDefault = true; }
  };
  return ev;
}

const COLS = { ID: 0, Guide: 1 };

/** Builds an action row carrying a declarative demo guide. */
function makeAction(steps, repeatable) {
  const guide = { demo: { steps } };
  if (repeatable === false) guide.demo.repeatable = false;
  return ['act-1', guide];
}

/**
 * Runs the demo for `steps` against a fresh fake browser, returning everything a
 * test needs to assert on: fired toasts, warn count, the dispatch sink, etc.
 * `presentTargets` is the set of selectors that DO resolve to an element.
 */
async function runDemo(steps, { presentTargets = [], repeatable } = {}) {
  const browser = installFakeBrowser();

  const toasts = [];
  setDemoModeDeps({
    closeLessonPanel() {},
    reopenLessonPanel() {},
    showToast(message, kind, duration) { toasts.push({ message, kind, duration }); }
  });

  const targets = new Map();
  for (const sel of presentTargets) targets.set(sel, browser.makeTarget(sel));

  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };

  try {
    enterDemoMode(makeAction(steps, repeatable), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();
  } finally {
    console.warn = realWarn;
  }

  const skippedWarnings = warnings.filter(w => w.indexOf('demo step target not found') !== -1);

  return {
    browser,
    toasts,
    warnings,
    skippedWarnings,
    targets,
    active: isDemoActive(),
    overlayPresent: !!browser.document.querySelector('.demo-overlay'),
    yourTurnPresent: !!browser.document.querySelector('.demo-your-turn')
  };
}

/* ---------------------------------------------------------------------------
 * Missing targets are skipped, counted, and surface the steps_skipped toast.
 * ------------------------------------------------------------------------- */

test('missing targets are skipped and counted (one warning each)', async () => {
  const steps = [
    { target: '#ghost-1', click: true },
    { target: '#ghost-2', click: true }
  ];
  const r = await runDemo(steps);

  assert.equal(r.skippedWarnings.length, 2, 'one skip warning per missing target');
  assert.ok(r.skippedWarnings[0].indexOf('#ghost-1') !== -1);
  assert.ok(r.skippedWarnings[1].indexOf('#ghost-2') !== -1);
  r.browser.restore();
});

test('steps_skipped toast fires when any step is broken', async () => {
  const r = await runDemo([{ target: '#never-here', click: true }]);

  const msgs = r.toasts.map(t => t.message);
  assert.ok(msgs.includes('relation.demo.steps_skipped'), 'steps_skipped toast fired');
  assert.ok(!msgs.includes('relation.demo.no_visual'), 'no_visual not used when steps exist');
  r.browser.restore();
});

test('a partial demo (one present, one missing) still warns once and toasts', async () => {
  const steps = [
    { target: '#real', click: true },
    { target: '#missing', click: true }
  ];
  const r = await runDemo(steps, { presentTargets: ['#real'] });

  assert.equal(r.skippedWarnings.length, 1, 'only the missing target warns');
  assert.ok(r.skippedWarnings[0].indexOf('#missing') !== -1);
  assert.ok(r.toasts.map(t => t.message).includes('relation.demo.steps_skipped'));
  r.browser.restore();
});

/* ---------------------------------------------------------------------------
 * Empty-step guides surface the no_visual toast (and no skip warning).
 * ------------------------------------------------------------------------- */

test('no_visual toast fires for an empty-step guide', async () => {
  const r = await runDemo([]);

  const msgs = r.toasts.map(t => t.message);
  assert.ok(msgs.includes('relation.demo.no_visual'), 'no_visual toast fired');
  assert.ok(!msgs.includes('relation.demo.steps_skipped'), 'no skip toast with zero steps');
  assert.equal(r.skippedWarnings.length, 0, 'nothing to skip');
  r.browser.restore();
});

/* ---------------------------------------------------------------------------
 * A fully-resolvable demo neither warns nor toasts, and cleans up.
 * ------------------------------------------------------------------------- */

test('all targets present: no skip warning, no resilience toast, demo exits cleanly', async () => {
  const r = await runDemo([{ target: '#real', click: true }], { presentTargets: ['#real'] });

  assert.equal(r.skippedWarnings.length, 0, 'nothing skipped');
  const msgs = r.toasts.map(t => t.message);
  assert.ok(!msgs.includes('relation.demo.steps_skipped'));
  assert.ok(!msgs.includes('relation.demo.no_visual'));

  assert.equal(r.active, false, 'demo is no longer active after it finishes');
  assert.equal(r.overlayPresent, false, 'the demo overlay was removed');
  assert.equal(r.yourTurnPresent, true, 'the "your turn" prompt was shown');
  r.browser.restore();
});

/* ---------------------------------------------------------------------------
 * Happy-path pointing: a present target is scrolled to, measured, pointed at,
 * and highlighted — all without dispatching a real DOM event.
 * ------------------------------------------------------------------------- */

test('a present target is pointed at: scrollIntoView + getBoundingClientRect run and the target is highlighted, with no real event', async () => {
  const browser = installFakeBrowser();
  const toasts = [];
  setDemoModeDeps({
    closeLessonPanel() {},
    reopenLessonPanel() {},
    showToast(message, kind, duration) { toasts.push({ message, kind, duration }); }
  });

  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };

  const target = browser.makeTarget('#real');

  // Spy on the exact pointing path the demo drives over a present target:
  // it scrolls the target into view, measures its box to aim the ghost cursor,
  // and (for a `click` step) flashes an outline highlight on it.
  let scrollCalls = 0;
  target.scrollIntoView = () => { scrollCalls++; };

  let rectReads = 0;
  const baseRect = target.getBoundingClientRect();
  target.getBoundingClientRect = () => { rectReads++; return baseRect; };

  // highlight() flips el.style.outline on, then resets it after 1.8s; under the
  // auto-draining clock that reset has already run by `idle()`, so we record
  // every write rather than reading the (restored) final value.
  const outlineWrites = [];
  let outlineValue = '';
  Object.defineProperty(target.style, 'outline', {
    configurable: true,
    get() { return outlineValue; },
    set(v) { outlineValue = v; outlineWrites.push(v); }
  });

  try {
    enterDemoMode(makeAction([{ target: '#real', click: true }]), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();
  } finally {
    console.warn = realWarn;
  }

  assert.ok(scrollCalls >= 1, 'the present target was scrolled into view');
  assert.ok(rectReads >= 1, 'the target geometry was measured to aim the ghost cursor');
  assert.ok(
    outlineWrites.some(v => typeof v === 'string' && v.indexOf('solid') !== -1),
    'the target received a highlight outline'
  );

  // Pointed at, never clicked for real.
  assert.equal(browser.dispatchedEvents().length, 0, 'no real DOM events dispatched');
  assert.equal(target.dispatched.length, 0, 'the target itself received no dispatch');

  // A fully-present demo is a clean run: no skip warning, no resilience toast.
  assert.equal(countSkips(warnings), 0, 'nothing was skipped');
  const msgs = toasts.map(t => t.message);
  assert.ok(!msgs.includes('relation.demo.steps_skipped'), 'no skip toast on a clean run');
  assert.ok(!msgs.includes('relation.demo.no_visual'), 'no_visual not used when a step ran');

  assert.equal(isDemoActive(), false, 'the demo exited after pointing');
  assert.ok(browser.document.querySelector('.demo-your-turn'), 'the "your turn" prompt was shown');
  browser.restore();
});

/* ---------------------------------------------------------------------------
 * The dedicated `clickOutside` step: the ghost cursor sweeps to a corner and
 * "clicks" empty space (no target). It must complete cleanly.
 * ------------------------------------------------------------------------- */

test('a clickOutside step completes cleanly: no warning, no skip/no_visual toast, demo exits to the your-turn prompt', async () => {
  const browser = installFakeBrowser();
  const toasts = [];
  setDemoModeDeps({
    closeLessonPanel() {},
    reopenLessonPanel() {},
    showToast(message, kind, duration) { toasts.push({ message, kind, duration }); }
  });

  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };

  try {
    enterDemoMode(makeAction([{ clickOutside: true }]), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();
  } finally {
    console.warn = realWarn;
  }

  // There is no target to resolve, so nothing can be skipped...
  assert.equal(countSkips(warnings), 0, 'clickOutside has no target to miss');
  // ...and it still counts as a real (visual) step, so neither resilience toast fires.
  const msgs = toasts.map(t => t.message);
  assert.ok(!msgs.includes('relation.demo.steps_skipped'), 'nothing was skipped');
  assert.ok(!msgs.includes('relation.demo.no_visual'), 'the clickOutside step counts as a visual step');

  // It "clicks" empty space — purely a cursor effect, never a real DOM event.
  assert.equal(browser.dispatchedEvents().length, 0, 'clicking empty space dispatches no real event');

  assert.equal(isDemoActive(), false, 'the demo exited cleanly');
  assert.ok(browser.document.querySelector('.demo-your-turn'), 'the "your turn" prompt was shown');
  browser.restore();
});

/* ---------------------------------------------------------------------------
 * The demo NEVER dispatches a real DOM event on its targets.
 * ------------------------------------------------------------------------- */

test('the demo never dispatches a real DOM event on a target', async () => {
  const r = await runDemo([{ target: '#real', click: true }], { presentTargets: ['#real'] });

  // No element (including the highlighted/"clicked" target) received a dispatch.
  assert.equal(r.browser.dispatchedEvents().length, 0, 'no real DOM events dispatched');

  const target = r.targets.get('#real');
  assert.equal(target.dispatched.length, 0, 'the target was pointed at, not clicked for real');
  r.browser.restore();
});

test('a real click handler on the target is never invoked by the demo', async () => {
  const browser = installFakeBrowser();
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast() {} });

  const target = browser.makeTarget('#armed');
  let handlerCalls = 0;
  target.addEventListener('click', () => { handlerCalls++; });

  enterDemoMode(makeAction([{ target: '#armed', click: true }]), COLS, 'lesson-1', { sortCriteria: [] });
  await browser.idle();

  assert.equal(handlerCalls, 0, 'the real click handler was never triggered');
  assert.equal(browser.dispatchedEvents().length, 0, 'nothing was dispatched');
  browser.restore();
});

/* ---------------------------------------------------------------------------
 * Re-entrancy guard: enterDemoMode is a no-op while a demo is already running.
 * ------------------------------------------------------------------------- */

test('enterDemoMode is ignored while a demo is already active', async () => {
  const browser = installFakeBrowser();
  const toasts = [];
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast: (m) => toasts.push(m) });

  // First call starts the demo; second call (before it finishes) must be ignored.
  enterDemoMode(makeAction([]), COLS, 'lesson-1', { sortCriteria: [] });
  assert.equal(isDemoActive(), true, 'demo became active');
  enterDemoMode(makeAction([{ target: '#x' }]), COLS, 'lesson-1', { sortCriteria: [] });

  await browser.idle();

  // Only the first (empty) demo ran → exactly one no_visual toast, no skip toast.
  assert.deepEqual(toasts, ['relation.demo.no_visual']);
  assert.equal(isDemoActive(), false);
  browser.restore();
});

/* ---------------------------------------------------------------------------
 * Post-demo "your turn" prompt: the Repeat and OK/Continue buttons.
 *
 * After a demo finishes, showYourTurnPrompt renders a small panel with an
 * (optional) Repeat button and an always-present OK button. The buttons are
 * injected via innerHTML, so the fake browser resolves them to stable stub
 * elements; `stub.click()` invokes the listener the demo wired onto them.
 * ------------------------------------------------------------------------- */

/** Counts the demo's "target not found" skip warnings seen so far. */
function countSkips(warnings) {
  return warnings.filter(w => w.indexOf('demo step target not found') !== -1).length;
}

test('clicking Repeat re-runs the demo (re-enters and replays steps)', async () => {
  const browser = installFakeBrowser();
  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast() {} });

  try {
    // A single missing-target step: each run logs exactly one skip warning, so
    // the warning count is a precise witness that the steps actually replayed.
    enterDemoMode(makeAction([{ target: '#missing', click: true }]), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();

    assert.equal(countSkips(warnings), 1, 'first run walked the (missing) step once');
    assert.equal(isDemoActive(), false, 'demo finished after the first run');

    const prompt = browser.document.querySelector('.demo-your-turn');
    assert.ok(prompt, 'the "your turn" prompt was shown');
    const repeatBtn = prompt.querySelector('.demo-repeat-btn');
    assert.ok(repeatBtn, 'a repeatable demo with steps renders the Repeat button');

    repeatBtn.click();
    assert.equal(isDemoActive(), true, 'clicking Repeat re-enters demo mode');

    await browser.idle();
    assert.equal(countSkips(warnings), 2, 'Repeat replayed the step (a second skip warning)');
    assert.equal(isDemoActive(), false, 'the replayed demo finished too');
    assert.ok(browser.document.querySelector('.demo-your-turn'), 'a fresh prompt is shown after the replay');
  } finally {
    console.warn = realWarn;
    browser.restore();
  }
});

test('clicking OK reopens the lesson panel via reopenLessonPanel', async () => {
  const browser = installFakeBrowser();
  const reopenCalls = [];
  setDemoModeDeps({
    closeLessonPanel() {},
    reopenLessonPanel(lessonId, st) { reopenCalls.push({ lessonId, st }); },
    showToast() {}
  });

  try {
    const st = { sortCriteria: [] };
    enterDemoMode(makeAction([]), COLS, 'lesson-7', st);
    await browser.idle();

    const okBtn = browser.document.querySelector('.demo-your-turn').querySelector('.demo-continue-btn');
    assert.ok(okBtn, 'the OK/Continue button is always rendered');

    okBtn.click();
    assert.equal(reopenCalls.length, 1, 'reopenLessonPanel was called once');
    assert.equal(reopenCalls[0].lessonId, 'lesson-7', 'with the demo\'s lessonId');
    assert.equal(reopenCalls[0].st, st, 'and the relation state');
  } finally {
    browser.restore();
  }
});

test('clicking OK falls back to showLessonPanel when reopenLessonPanel is absent', async () => {
  const browser = installFakeBrowser();
  const showCalls = [];
  // No reopenLessonPanel dep: the OK handler must fall back to showLessonPanel.
  setDemoModeDeps({
    closeLessonPanel() {},
    showLessonPanel(st) { showCalls.push(st); },
    showToast() {}
  });

  try {
    const st = { sortCriteria: [] };
    enterDemoMode(makeAction([]), COLS, 'lesson-9', st);
    await browser.idle();

    const okBtn = browser.document.querySelector('.demo-your-turn').querySelector('.demo-continue-btn');
    okBtn.click();

    assert.equal(showCalls.length, 1, 'showLessonPanel was used as the fallback');
    assert.equal(showCalls[0], st, 'with the relation state');
  } finally {
    browser.restore();
  }
});

test('the Repeat button is absent for a non-repeatable guide', async () => {
  const browser = installFakeBrowser();
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast() {} });

  try {
    // repeatable === false, even though there is a (present) step → a clean run.
    browser.makeTarget('#real');
    enterDemoMode(makeAction([{ target: '#real', click: true }], false), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();

    const prompt = browser.document.querySelector('.demo-your-turn');
    assert.ok(prompt, 'the prompt is still shown');
    assert.equal(prompt.querySelector('.demo-repeat-btn'), null, 'no Repeat button for a non-repeatable demo');
    assert.ok(prompt.querySelector('.demo-continue-btn'), 'but the OK button remains');
  } finally {
    browser.restore();
  }
});

test('the Repeat button is absent for an empty-step guide', async () => {
  const browser = installFakeBrowser();
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast() {} });

  try {
    enterDemoMode(makeAction([]), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();

    const prompt = browser.document.querySelector('.demo-your-turn');
    assert.ok(prompt, 'the prompt is still shown for an empty-step guide');
    assert.equal(prompt.querySelector('.demo-repeat-btn'), null, 'nothing to repeat → no Repeat button');
    assert.ok(prompt.querySelector('.demo-continue-btn'), 'but the OK button remains');
  } finally {
    browser.restore();
  }
});

/* ---------------------------------------------------------------------------
 * Input shield: while a demo runs, the capture-phase keydown handler swallows
 * stray keystrokes (stopPropagation + preventDefault), and that listener is
 * torn down once the demo exits so normal typing works again afterwards.
 * ------------------------------------------------------------------------- */

test('a keydown is blocked while the demo runs and the listener is removed after it exits', async () => {
  const browser = installFakeBrowser();
  setDemoModeDeps({ closeLessonPanel() {}, reopenLessonPanel() {}, showToast() {} });

  const target = browser.makeTarget('#real');

  // Mid-walk, while the demo is active and the keydown shield is installed,
  // press a key through the document and capture how the shield handled it.
  let midDemoKey = null;
  let midDemoActive = null;
  let midDemoListeners = null;
  target.scrollIntoView = () => {
    midDemoActive = isDemoActive();
    midDemoListeners = browser.documentListenerCount('keydown');
    midDemoKey = makeKeydownEvent('Enter');
    browser.document.dispatchEvent(midDemoKey);
  };

  try {
    enterDemoMode(makeAction([{ target: '#real', click: true }]), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();

    // While active, exactly one keydown shield was installed and it swallowed the key.
    assert.equal(midDemoActive, true, 'the key was pressed while the demo was active');
    assert.equal(midDemoListeners, 1, 'the capture-phase keydown shield was installed');
    assert.ok(midDemoKey, 'a keydown was dispatched mid-demo');
    assert.ok(midDemoKey.stoppedPropagation, 'the shield called stopPropagation on the keydown');
    assert.ok(midDemoKey.preventedDefault, 'the shield called preventDefault on the keydown');

    // After the demo exits the shield is gone, so later keys pass through untouched.
    assert.equal(isDemoActive(), false, 'the demo exited');
    assert.equal(browser.documentListenerCount('keydown'), 0, 'the keydown listener was removed on exit');

    const afterKey = makeKeydownEvent('Enter');
    browser.document.dispatchEvent(afterKey);
    assert.ok(!afterKey.stoppedPropagation, 'a keydown after exit is NOT swallowed');
    assert.ok(!afterKey.preventedDefault, 'a keydown after exit is NOT prevented');
  } finally {
    browser.restore();
  }
});

/* ---------------------------------------------------------------------------
 * Cancelling mid-walk: calling exitDemoMode while a multi-step demo is running
 * makes the loop bail out at its `if (!_demoActive) break` guard — the later
 * steps never run (so no "target not found" warnings), and the overlay + the
 * keydown shield are torn down.
 * ------------------------------------------------------------------------- */

test('cancelling a demo mid-walk stops early without warning and tears down the overlay', async () => {
  const browser = installFakeBrowser();
  const toasts = [];
  setDemoModeDeps({
    closeLessonPanel() {},
    reopenLessonPanel() {},
    showToast(message, kind, duration) { toasts.push({ message, kind, duration }); }
  });

  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => { warnings.push(args.join(' ')); };

  // Step 1 resolves; the later steps point at targets that never exist — if the
  // walk continued past the cancel, each would log a "target not found" warning.
  const steps = [
    { target: '#step-1', click: true },
    { target: '#never-2', click: true },
    { target: '#never-3', click: true }
  ];
  const first = browser.makeTarget('#step-1');

  // Cancel the demo from outside the moment the first step is being pointed at.
  let overlayDuringWalk = null;
  first.scrollIntoView = () => {
    overlayDuringWalk = !!browser.document.querySelector('.demo-overlay');
    exitDemoMode();
  };

  try {
    enterDemoMode(makeAction(steps), COLS, 'lesson-1', { sortCriteria: [] });
    await browser.idle();
  } finally {
    console.warn = realWarn;
  }

  // The overlay existed mid-walk, proving we cancelled after the demo had started.
  assert.equal(overlayDuringWalk, true, 'the overlay was up when we cancelled');

  // The later (missing) steps were never reached, so nothing was skipped/warned.
  assert.equal(countSkips(warnings), 0, 'the demo stopped before reaching the missing steps');
  const msgs = toasts.map(t => t.message);
  assert.ok(!msgs.includes('relation.demo.steps_skipped'), 'no skip toast — nothing was skipped');

  // The cancel tore everything down: no longer active, overlay gone, shield gone.
  assert.equal(isDemoActive(), false, 'the demo is no longer active after the cancel');
  assert.equal(browser.document.querySelector('.demo-overlay'), null, 'the overlay was torn down');
  assert.equal(browser.documentListenerCount('keydown'), 0, 'the keydown shield was removed');

  browser.restore();
});
