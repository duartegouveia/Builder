/**
 * Unit tests for the pure timeline model builder in
 * client/src/ui/datapot-timeline.js (DataPot slice 11).
 *
 * These exercise `buildTimelineModel` against logs produced by the real
 * slice-2/3/4 engine (`client/src/data/datapot.js`): segment positioning
 * within the numeric domain, infinite (open) endpoints, auto-fit vs. explicit
 * zoom windows, the objective + per-actor_believing layer split, and the
 * `as_of_atime` time-travel cut. DOM rendering is intentionally not covered
 * here (no DOM in the node:test runner); the helpers `formatInstant` and
 * `hasTimelineData` are also locked in.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  createOpLog,
  makeDatapotRef,
  setOp,
  opsForDatapot
} from '../client/src/data/datapot.js';

import {
  buildTimelineModel,
  formatInstant,
  formatDuration,
  hasTimelineData,
  renderDatapotTimeline,
  mountDatapotTimeline
} from '../client/src/ui/datapot-timeline.js';

const TEMPORAL = { datapot_temporal: true, datapot_objective: true };
const TEMPORAL_SUBJ = { datapot_temporal: true, datapot_subjective: true };

/** Records one objective temporal `set` with the given btime interval. */
function setInterval(log, record, attribute, value, since, until) {
  return setOp(log, {
    datapot_ref: makeDatapotRef('R', record, attribute),
    attributeFlags: TEMPORAL,
    value,
    btime: { since, until }
  });
}

const objectiveLayer = (m) => m.layers.find(l => l.isObjective);
const actorLayer = (m, actor) => m.layers.find(l => l.key === 'actor:' + actor);

/* --------------------------- formatInstant -------------------------------- */

test('formatInstant: infinities render as glyphs', () => {
  assert.equal(formatInstant(-Infinity), '-∞');
  assert.equal(formatInstant(Infinity), '+∞');
});

test('formatInstant: finite instant renders compact YYYY-MM-DD HH:MM', () => {
  const n = Date.parse('2024-03-01T08:30:00.000Z');
  assert.equal(formatInstant(n), '2024-03-01 08:30');
});

/* --------------------------- formatDuration ------------------------------- */

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS_T = 24 * HOUR_MS;

test('formatDuration: picks sensible units across magnitudes', () => {
  assert.equal(formatDuration(30 * 1000), '≈ 30 s');
  assert.equal(formatDuration(5 * MIN_MS), '≈ 5 min');
  assert.equal(formatDuration(3 * HOUR_MS + 12 * MIN_MS), '≈ 3.2 h');
  assert.equal(formatDuration(68 * DAY_MS_T), '≈ 2.3 mo');
  assert.equal(formatDuration(2 * DAY_MS_T), '≈ 2 d');
  assert.equal(formatDuration(800 * DAY_MS_T), '≈ 2.2 y');
});

test('formatDuration: non-finite spans render empty', () => {
  assert.equal(formatDuration(Infinity), '');
  assert.equal(formatDuration(NaN), '');
});

/* --------------------------- hasTimelineData ------------------------------ */

test('hasTimelineData: false with no ops, true after a set', () => {
  const log = createOpLog();
  assert.equal(hasTimelineData(log, 1, 'status'), false);
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  assert.equal(hasTimelineData(log, 1, 'status'), true);
});

/* --------------------------- segment positioning -------------------------- */

test('buildTimelineModel: two abutting intervals become two breakable segments', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const m = buildTimelineModel(log, 1, 'status');
  const obj = objectiveLayer(m);
  assert.ok(obj, 'objective layer present');

  const defined = obj.segments.filter(s => s.defined);
  assert.equal(defined.length, 2, 'one segment per interval value');
  const vals = defined.map(s => s.value);
  assert.ok(vals.includes('open') && vals.includes('closed'));

  // Segments are ordered and do not overlap.
  for (let i = 1; i < defined.length; i++) {
    assert.ok(defined[i].leftPct >= defined[i - 1].leftPct - 1e-9, 'segments ordered left→right');
  }
  // All positions are within [0,100].
  for (const s of defined) {
    assert.ok(s.leftPct >= -1e-9 && s.leftPct <= 100 + 1e-9);
    assert.ok(s.widthPct > 0 && s.leftPct + s.widthPct <= 100 + 1e-9);
  }
  assert.equal(m.hasAnyData, true);
});

test('buildTimelineModel: an open-ended (+∞) interval is flagged infiniteRight and reaches the edge', () => {
  const log = createOpLog();
  // since fixed, until = null  →  [t, +∞)
  setInterval(log, 2, 'flag', 'on', '2024-05-01T00:00:00Z', null);

  const m = buildTimelineModel(log, 2, 'flag');
  const obj = objectiveLayer(m);
  const seg = obj.segments.find(s => s.defined && s.value === 'on');
  assert.ok(seg, 'defined segment exists');
  assert.equal(seg.infiniteRight, true);
  assert.equal(seg.untilLabel, '+∞');
  // Reaches the right edge of the domain.
  assert.ok(seg.leftPct + seg.widthPct >= 100 - 1e-6);
});

test('buildTimelineModel: a fully-unbounded (-∞,+∞) value spans the whole domain', () => {
  const log = createOpLog();
  setInterval(log, 3, 'k', 'v', null, null);

  const m = buildTimelineModel(log, 3, 'k');
  const obj = objectiveLayer(m);
  const seg = obj.segments.find(s => s.defined);
  assert.ok(seg);
  assert.equal(seg.infiniteLeft, true);
  assert.equal(seg.infiniteRight, true);
  assert.ok(seg.leftPct <= 1e-6, 'starts at left edge');
  assert.ok(seg.leftPct + seg.widthPct >= 100 - 1e-6, 'reaches right edge');
});

/* --------------------------- zoom window ---------------------------------- */

test('buildTimelineModel: explicit viewRange overrides the auto-fit domain', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const sinceN = Date.parse('2024-02-10T00:00:00Z');
  const untilN = Date.parse('2024-02-20T00:00:00Z');
  const m = buildTimelineModel(log, 1, 'status', { viewRange: { sinceN, untilN } });

  assert.equal(m.domain.sinceN, sinceN);
  assert.equal(m.domain.untilN, untilN);

  const obj = objectiveLayer(m);
  // Only the 'closed' interval intersects this window.
  const defined = obj.segments.filter(s => s.defined);
  assert.equal(defined.length, 1);
  assert.equal(defined[0].value, 'closed');
  // It is clipped on both sides (openLeft + openRight relative to the window).
  assert.equal(defined[0].openLeft, true);
  assert.equal(defined[0].openRight, true);
});

/* --------------------------- layers --------------------------------------- */

test('buildTimelineModel: by_actor_believing produces one layer per believer plus objective', () => {
  const log = createOpLog();
  // Objective base.
  setInterval(log, 7, 'mood', 'neutral', null, null);
  // Alice believes something subjective.
  setOp(log, {
    datapot_ref: makeDatapotRef('R', 7, 'mood'),
    attributeFlags: TEMPORAL_SUBJ,
    value: 'happy',
    btime: { since: '2024-06-01T00:00:00Z', until: null },
    actor: 'alice',
    actors_saying: ['alice'],
    actors_believing: ['alice']
  });

  const m = buildTimelineModel(log, 7, 'mood');
  assert.ok(objectiveLayer(m), 'objective layer present');
  const al = actorLayer(m, 'alice');
  assert.ok(al, 'alice believer layer present');
  assert.ok(al.segments.some(s => s.defined && s.value === 'happy'),
    "alice's layer reflects her believed value");
});

/* --------------------------- time travel ---------------------------------- */

test('buildTimelineModel: as_of_atime before any op hides all data', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', null);

  // Every op gets a system atime of "now"; an as_of in the far past excludes them.
  const m = buildTimelineModel(log, 1, 'status', { as_of_atime: '2000-01-01T00:00:00Z' });
  assert.equal(m.hasAnyData, false);

  const obj = objectiveLayer(m);
  assert.ok(obj);
  assert.equal(obj.segments.filter(s => s.defined).length, 0);
});

test('buildTimelineModel: atimeMin/atimeMax span is populated from recorded ops', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', null);
  const m = buildTimelineModel(log, 1, 'status');
  assert.ok(Number.isFinite(m.atimeMin));
  assert.ok(Number.isFinite(m.atimeMax));
  assert.ok(m.atimeMax >= m.atimeMin);
});

/* --------------------------- empty ---------------------------------------- */

test('buildTimelineModel: empty datapot yields a valid domain and no data', () => {
  const log = createOpLog();
  const m = buildTimelineModel(log, 99, 'nope');
  assert.equal(m.hasAnyData, false);
  assert.ok(m.domain.untilN > m.domain.sinceN, 'domain is a positive span');
  assert.equal(m.atimeMin, null);
  assert.equal(m.atimeMax, null);
});

/* ========================================================================== *
 * DOM interaction tests for `renderDatapotTimeline` (jsdom).
 *
 * The pure model builder above never touches a DOM. These exercise the
 * interactive layer painted by `renderDatapotTimeline`: segment click →
 * contributing-`set`-ops details panel, per-layer visibility toggles, the
 * time-travel slider, and the zoom / pan / fit controls. A single jsdom
 * window is installed as the ambient `window`/`document`; each test renders
 * into a fresh container so view state never leaks between cases.
 * ========================================================================== */

import { registerGlobalsTeardown } from './helpers/test-isolation.js';
registerGlobalsTeardown();

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>',
  { url: 'http://localhost/' });
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;
global.HTMLElement = dom.window.HTMLElement;
global.localStorage = dom.window.localStorage;

// renderDatapotTimeline now persists each timeline's zoom/hidden-layer/
// time-travel window to localStorage keyed by record+attribute. Clear it
// between tests so persisted state from one case never leaks into the next.
beforeEach(() => { try { localStorage.clear(); } catch (_) { /* ignore */ } });

/** A fresh, attached container to render a timeline into. */
function freshContainer() {
  const el = dom.window.document.createElement('div');
  dom.window.document.body.appendChild(el);
  return el;
}

/** Dispatches a DOM event of `type` on `el` (bubbling, cancelable). */
function fire(el, type) {
  el.dispatchEvent(new dom.window.Event(type, { bubbles: true, cancelable: true }));
}

/** The visible value labels of the segments inside one layer's bar. */
function segLabels(container, layerKey) {
  const bar = container.querySelector(
    '[data-testid="tl-bar-' + layerKey.replace(/[^a-z0-9]+/gi, '-') + '"]');
  if (!bar) return [];
  return Array.from(bar.querySelectorAll('.datapot-tl-seg-label')).map(s => s.textContent);
}

/* --------------------------- segment click → details ---------------------- */

test('renderDatapotTimeline: clicking a segment opens the details panel with its set ops', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  // No details panel before any interaction.
  assert.equal(container.querySelector('[data-testid="tl-details"]'), null);

  // Find the clickable 'open' segment and click it.
  const segs = Array.from(container.querySelectorAll('.datapot-tl-seg-clickable'));
  const openSeg = segs.find(s => {
    const lbl = s.querySelector('.datapot-tl-seg-label');
    return lbl && lbl.textContent === 'open';
  });
  assert.ok(openSeg, 'a clickable "open" segment is rendered');
  openSeg.click();

  // Details panel now present and reflects exactly the 'open' set op.
  const details = container.querySelector('[data-testid="tl-details"]');
  assert.ok(details, 'details panel opened after click');
  const values = Array.from(details.querySelectorAll('.datapot-tl-di-value'))
    .map(s => s.textContent);
  assert.deepEqual(values, ['open'], 'only the contributing "open" set op is listed');

  // Closing the panel removes it again.
  container.querySelector('[data-testid="button-tl-close-details"]').click();
  assert.equal(container.querySelector('[data-testid="tl-details"]'), null,
    'details panel closes via the ✕ button');
});

test('renderDatapotTimeline: selecting another segment swaps the details to that op', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const pick = (val) => Array.from(container.querySelectorAll('.datapot-tl-seg-clickable'))
    .find(s => {
      const lbl = s.querySelector('.datapot-tl-seg-label');
      return lbl && lbl.textContent === val;
    });

  pick('closed').click();
  let values = Array.from(
    container.querySelector('[data-testid="tl-details"]')
      .querySelectorAll('.datapot-tl-di-value')).map(s => s.textContent);
  assert.deepEqual(values, ['closed']);

  pick('open').click();
  values = Array.from(
    container.querySelector('[data-testid="tl-details"]')
      .querySelectorAll('.datapot-tl-di-value')).map(s => s.textContent);
  assert.deepEqual(values, ['open'], 'details follow the newly selected segment');
});

/* --------------------------- layer toggle --------------------------------- */

test('renderDatapotTimeline: unchecking a layer toggle hides that layer\'s row', () => {
  const log = createOpLog();
  // Objective base + a believer layer (alice) → two layers, toggles rendered.
  setInterval(log, 7, 'mood', 'neutral', null, null);
  setOp(log, {
    datapot_ref: makeDatapotRef('R', 7, 'mood'),
    attributeFlags: TEMPORAL_SUBJ,
    value: 'happy',
    btime: { since: '2024-06-01T00:00:00Z', until: null },
    actor: 'alice',
    actors_saying: ['alice'],
    actors_believing: ['alice']
  });

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 7, attribute: 'mood' });

  // Both rows present initially.
  assert.equal(container.querySelectorAll('.datapot-tl-row').length, 2);
  assert.ok(container.querySelector('[data-testid="tl-bar-actor-alice"]'),
    "alice's bar is rendered");

  // Uncheck alice's layer toggle.
  const cb = container.querySelector('[data-testid="check-tl-layer-actor-alice"]');
  assert.ok(cb, "alice's layer toggle exists");
  assert.equal(cb.checked, true);
  cb.checked = false;
  fire(cb, 'change');

  // Re-rendered with alice's row gone, objective still present.
  assert.equal(container.querySelectorAll('.datapot-tl-row').length, 1,
    'only one row remains after hiding alice');
  assert.equal(container.querySelector('[data-testid="tl-bar-actor-alice"]'), null,
    "alice's bar is hidden");
  assert.ok(container.querySelector('.datapot-tl-row-objective'),
    'objective row stays visible');

  // Re-checking restores the row.
  const cb2 = container.querySelector('[data-testid="check-tl-layer-actor-alice"]');
  cb2.checked = true;
  fire(cb2, 'change');
  assert.equal(container.querySelectorAll('.datapot-tl-row').length, 2,
    "alice's row returns when re-checked");
});

/* --------------------------- time-travel slider --------------------------- */

test('renderDatapotTimeline: moving the time-travel slider re-renders as of that instant', () => {
  const log = createOpLog();
  // Two overlapping objective sets on the same open-ended interval; the later
  // one overrides 'pending' with 'done'. With distinct atimes the slider can
  // travel to before the second op was recorded.
  setInterval(log, 5, 'task', 'pending', '2024-01-01T00:00:00Z', null);
  setInterval(log, 5, 'task', 'done',    '2024-01-01T00:00:00Z', null);

  // atime is system-assigned (often identical within the same ms); space the
  // two ops a second apart so atimeMin < atimeMax and the slider renders.
  const ops = opsForDatapot(log, 5, 'task');
  assert.equal(ops.length, 2);
  const base = Date.parse('2025-01-01T00:00:00Z');
  ops[0].atime = new Date(base).toISOString();
  ops[1].atime = new Date(base + 1000).toISOString();

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 5, attribute: 'task' });

  // Live view: the later 'done' op wins.
  assert.deepEqual(segLabels(container, '__objective__'), ['done']);
  const asOf = container.querySelector('[data-testid="text-tl-as-of"]');
  assert.equal(asOf.textContent, 'ao vivo', 'starts live');

  const slider = container.querySelector('[data-testid="slider-tl-time-travel"]');
  assert.ok(slider, 'time-travel slider rendered (distinct atimes)');

  // Travel to before the second op: only 'pending' should remain.
  slider.value = String(base);
  fire(slider, 'change');

  assert.deepEqual(segLabels(container, '__objective__'), ['pending'],
    'as-of the first atime, only the original value is shown');
  const asOf2 = container.querySelector('[data-testid="text-tl-as-of"]');
  assert.equal(asOf2.textContent, formatInstant(base),
    'as-of label shows the travelled instant, not "ao vivo"');

  // The "live" button returns to the latest state.
  container.querySelector('[data-testid="button-tl-live"]').click();
  assert.deepEqual(segLabels(container, '__objective__'), ['done'],
    'live button restores the latest value');
});

test('renderDatapotTimeline: dragging the slider (input) previews the as-of label live but defers the bar re-render until change', () => {
  const log = createOpLog();
  // Same setup as the slider test above: two overlapping objective sets where
  // the later 'done' overrides 'pending', spaced a second apart in atime so the
  // slider can travel to before the second op was recorded.
  setInterval(log, 8, 'task', 'pending', '2024-01-01T00:00:00Z', null);
  setInterval(log, 8, 'task', 'done',    '2024-01-01T00:00:00Z', null);

  const ops = opsForDatapot(log, 8, 'task');
  assert.equal(ops.length, 2);
  const base = Date.parse('2025-01-01T00:00:00Z');
  ops[0].atime = new Date(base).toISOString();
  ops[1].atime = new Date(base + 1000).toISOString();

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 8, attribute: 'task' });

  // Live view: the later 'done' op wins.
  assert.deepEqual(segLabels(container, '__objective__'), ['done']);

  const slider = container.querySelector('[data-testid="slider-tl-time-travel"]');
  assert.ok(slider, 'time-travel slider rendered (distinct atimes)');

  // Drag the slider back to before the second op WITHOUT releasing it: the
  // `input` handler fires. The "as of" label must track the dragged instant
  // live, but the segment bars must NOT re-render yet (no commit on input).
  slider.value = String(base);
  fire(slider, 'input');

  const asOfDragging = container.querySelector('[data-testid="text-tl-as-of"]');
  assert.equal(asOfDragging.textContent, formatInstant(base),
    'as-of label updates live to the dragged instant during input (no longer "ao vivo")');
  assert.deepEqual(segLabels(container, '__objective__'), ['done'],
    'segment bars stay put on input — still showing the live value until release');

  // Release the slider: the `change` handler commits the instant and re-renders
  // the bars as of that moment, so only the original 'pending' value remains.
  fire(slider, 'change');

  assert.deepEqual(segLabels(container, '__objective__'), ['pending'],
    'change commits the dragged instant and re-renders the bars as of that time');
  const asOfReleased = container.querySelector('[data-testid="text-tl-as-of"]');
  assert.equal(asOfReleased.textContent, formatInstant(base),
    'as-of label still shows the committed instant after release');
});

test('renderDatapotTimeline: no slider when every op shares one atime', () => {
  const log = createOpLog();
  setInterval(log, 6, 'k', 'v', '2024-01-01T00:00:00Z', null);
  const ops = opsForDatapot(log, 6, 'k');
  for (const op of ops) op.atime = '2025-01-01T00:00:00.000Z';

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 6, attribute: 'k' });
  assert.equal(container.querySelector('[data-testid="slider-tl-time-travel"]'), null,
    'slider is suppressed when atimeMin === atimeMax');
});

/* --------------------------- zoom / pan / fit ----------------------------- */

test('renderDatapotTimeline: zoom-in narrows the axis span, fit restores it', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const axisTicks = () => Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent);
  const spanMs = () => {
    const ticks = axisTicks();
    return Date.parse(ticks[2].replace(' ', 'T') + ':00Z') -
           Date.parse(ticks[0].replace(' ', 'T') + ':00Z');
  };

  const original = spanMs();
  assert.ok(original > 0, 'auto-fit produces a positive axis span');

  container.querySelector('[data-testid="button-tl-zoom-in"]').click();
  const zoomed = spanMs();
  assert.ok(zoomed < original, 'zoom-in narrows the visible axis span');

  container.querySelector('[data-testid="button-tl-zoom-out"]').click();
  container.querySelector('[data-testid="button-tl-zoom-out"]').click();
  assert.ok(spanMs() > zoomed, 'zoom-out widens the visible axis span');

  // Fit returns to the auto-fit domain.
  container.querySelector('[data-testid="button-tl-fit"]').click();
  assert.equal(spanMs(), original, 'fit restores the original auto-fit span');
});

test('renderDatapotTimeline: pan shifts the axis window without changing its span', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const leftTick = () => container.querySelectorAll('.datapot-tl-axis-tick')[0].textContent;
  const before = leftTick();

  container.querySelector('[data-testid="button-tl-pan-right"]').click();
  const after = leftTick();
  assert.notEqual(after, before, 'panning right moves the left edge forward in time');
  assert.ok(Date.parse(after.replace(' ', 'T') + ':00Z') >
            Date.parse(before.replace(' ', 'T') + ':00Z'),
    'left edge advances');
});

/* --------------------------- view-state persistence ---------------------- */

test('renderDatapotTimeline: restores the last zoom window when reopened for the same record+attribute', () => {
  localStorage.clear();
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const ctx = { log, record: 1, attribute: 'status', relation: 'R' };
  const spanMs = (container) => {
    const ticks = Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
      .map(t => t.textContent);
    return Date.parse(ticks[2].replace(' ', 'T') + ':00Z') -
           Date.parse(ticks[0].replace(' ', 'T') + ':00Z');
  };

  // First open: zoom in, capturing the resulting (narrower) span.
  const first = freshContainer();
  renderDatapotTimeline(first, ctx);
  const original = spanMs(first);
  first.querySelector('[data-testid="button-tl-zoom-in"]').click();
  const zoomed = spanMs(first);
  assert.ok(zoomed < original, 'zoom-in narrows the span');

  // Reopen (fresh container, same ctx): the narrowed window is restored.
  const second = freshContainer();
  renderDatapotTimeline(second, ctx);
  assert.equal(spanMs(second), zoomed, 'reopening restores the last zoom window');

  // Fit clears the persisted window so the next reopen auto-fits again.
  second.querySelector('[data-testid="button-tl-fit"]').click();
  const third = freshContainer();
  renderDatapotTimeline(third, ctx);
  assert.equal(spanMs(third), original, 'after Fit, reopening auto-fits again');
  localStorage.clear();
});

test('renderDatapotTimeline: restored zoom is scoped per record+attribute', () => {
  localStorage.clear();
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');
  setInterval(log, 2, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 2, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const spanMs = (container) => {
    const ticks = Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
      .map(t => t.textContent);
    return Date.parse(ticks[2].replace(' ', 'T') + ':00Z') -
           Date.parse(ticks[0].replace(' ', 'T') + ':00Z');
  };

  // Zoom record 1; record 2 must stay at its own auto-fit.
  const c1 = freshContainer();
  renderDatapotTimeline(c1, { log, record: 1, attribute: 'status', relation: 'R' });
  const fit = spanMs(c1);
  c1.querySelector('[data-testid="button-tl-zoom-in"]').click();
  const zoomed1 = spanMs(c1);

  const c2 = freshContainer();
  renderDatapotTimeline(c2, { log, record: 2, attribute: 'status', relation: 'R' });
  assert.equal(spanMs(c2), fit, 'record 2 keeps its own auto-fit, unaffected by record 1');
  assert.ok(zoomed1 < fit, 'record 1 was indeed zoomed');
  localStorage.clear();
});

/* --------------------------- zoom-to span / range ------------------------ */

test('renderDatapotTimeline: zoom-to-span narrows to the most recent N units, fit restores', () => {
  const log = createOpLog();
  // A year-long objective interval so a 30-day span is clearly narrower.
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-12-31T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const ticks = () => Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent);
  const parseTick = (s) => Date.parse(s.replace(' ', 'T') + ':00Z');
  const spanMs = () => { const tk = ticks(); return parseTick(tk[2]) - parseTick(tk[0]); };

  const original = spanMs();
  const rightBefore = parseTick(ticks()[2]);

  // Set the span control to 30 days and apply.
  const amount = container.querySelector('[data-testid="input-tl-span-amount"]');
  const unit = container.querySelector('[data-testid="select-tl-span-unit"]');
  assert.ok(amount && unit, 'span controls rendered');
  amount.value = '30';
  unit.value = 'days';
  container.querySelector('[data-testid="button-tl-span-apply"]').click();

  const spanned = spanMs();
  assert.ok(spanned < original, 'span zoom narrows the visible axis span');
  const DAY = 24 * 60 * 60 * 1000;
  assert.ok(Math.abs(spanned - 30 * DAY) < 60 * 1000,
    'visible span is ~30 days');
  // The window keeps the previous right edge (most recent N units).
  assert.ok(Math.abs(parseTick(ticks()[2]) - rightBefore) < 60 * 1000,
    'span zoom keeps the right edge anchored');

  container.querySelector('[data-testid="button-tl-fit"]').click();
  assert.equal(spanMs(), original, 'fit restores the original auto-fit span');
});

test('renderDatapotTimeline: zoom-to-range sets the exact typed window', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const from = container.querySelector('[data-testid="input-tl-range-from"]');
  const to = container.querySelector('[data-testid="input-tl-range-to"]');
  assert.ok(from && to, 'range inputs rendered');
  // Pre-filled with the current (auto-fit) domain.
  assert.match(from.value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'from prefilled');

  from.value = '2024-02-10T00:00';
  to.value = '2024-02-20T00:00';
  container.querySelector('[data-testid="button-tl-range-apply"]').click();

  const ticks = Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent);
  assert.equal(ticks[0], '2024-02-10 00:00', 'left edge is the typed start');
  assert.equal(ticks[2], '2024-02-20 00:00', 'right edge is the typed end');

  // Only the 'closed' interval intersects this window.
  const labels = Array.from(container.querySelectorAll('.datapot-tl-seg-label'))
    .map(s => s.textContent);
  assert.deepEqual(labels, ['closed'], 'only the in-range value is shown');
});

test('renderDatapotTimeline: a span preset zooms to the most recent N days', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-12-31T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const ticks = () => Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent);
  const parseTick = (s) => Date.parse(s.replace(' ', 'T') + ':00Z');
  const spanMs = () => { const tk = ticks(); return parseTick(tk[2]) - parseTick(tk[0]); };

  const original = spanMs();
  const rightBefore = parseTick(ticks()[2]);

  const btn = container.querySelector('[data-testid="button-tl-preset-7d"]');
  assert.ok(btn, '7-day preset button rendered');
  btn.click();

  const DAY = 24 * 60 * 60 * 1000;
  const spanned = spanMs();
  assert.ok(spanned < original, 'preset narrows the visible axis span');
  assert.ok(Math.abs(spanned - 7 * DAY) < 60 * 1000, 'visible span is ~7 days');
  assert.ok(Math.abs(parseTick(ticks()[2]) - rightBefore) < 60 * 1000,
    'preset keeps the right edge anchored');
});

test('renderDatapotTimeline: the "this year" preset zooms to the current UTC year', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-12-31T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const btn = container.querySelector('[data-testid="button-tl-preset-this-year"]');
  assert.ok(btn, 'this-year preset button rendered');
  btn.click();

  const ticks = Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent);
  const year = new Date().getUTCFullYear();
  assert.equal(ticks[0], `${year}-01-01 00:00`, 'left edge is Jan 1 of this year');
  assert.equal(ticks[2], `${year + 1}-01-01 00:00`, 'right edge is next Jan 1');
});

test('renderDatapotTimeline: an inverted or blank typed range is ignored', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const ticksStr = () => Array.from(container.querySelectorAll('.datapot-tl-axis-tick'))
    .map(t => t.textContent).join('|');
  const before = ticksStr();

  const from = container.querySelector('[data-testid="input-tl-range-from"]');
  const to = container.querySelector('[data-testid="input-tl-range-to"]');

  // Inverted (to < from): no change.
  from.value = '2024-03-01T00:00';
  to.value = '2024-01-01T00:00';
  container.querySelector('[data-testid="button-tl-range-apply"]').click();
  assert.equal(ticksStr(), before, 'inverted range is ignored');

  // Blank: no change.
  from.value = '';
  to.value = '';
  container.querySelector('[data-testid="button-tl-range-apply"]').click();
  assert.equal(ticksStr(), before, 'blank range is ignored');
});

/* --------------------------- drag-to-zoom brush label --------------------- */

test('attachBrush: dragging shows a live range label that disappears on release', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const bar = container.querySelector('.datapot-tl-bar');
  assert.ok(bar, 'a timeline bar is rendered');
  // jsdom has no layout: give the bar a real rect so the brush math runs.
  bar.getBoundingClientRect = () => ({
    left: 0, right: 200, top: 0, bottom: 26, width: 200, height: 26,
  });

  const pointer = (type, clientX) => bar.dispatchEvent(
    new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 }));

  pointer('pointerdown', 20);
  pointer('pointermove', 140); // > MIN_DRAG_PX → brush + label appear

  const label = container.querySelector('[data-testid="text-tl-brush-range"]');
  assert.ok(label, 'a range label appears while dragging');
  assert.match(label.textContent, /\d{4}-\d{2}-\d{2}.*→.*\d{4}-\d{2}-\d{2}/,
    'label shows a start → end instant range');

  const dur = container.querySelector('[data-testid="text-tl-brush-duration"]');
  assert.ok(dur, 'a duration line appears while dragging');
  assert.match(dur.textContent, /≈\s+\S+\s+\S+/,
    'duration line shows an approximate value with a unit');
  const firstDur = dur.textContent;

  pointer('pointermove', 180); // grow the selection → label updates live
  assert.notEqual(container.querySelector('[data-testid="text-tl-brush-duration"]').textContent,
    firstDur, 'duration updates as the drag grows');

  pointer('pointerup', 180);
  assert.equal(container.querySelector('[data-testid="text-tl-brush-range"]'), null,
    'label is removed on release');
  assert.equal(container.querySelector('[data-testid="text-tl-brush-duration"]'), null,
    'duration is removed on release');
});

test('renderDatapotTimeline: a no-data datapot still renders controls and an empty axis', () => {
  const log = createOpLog();
  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 42, attribute: 'absent' });

  assert.ok(container.querySelector('[data-testid="button-tl-zoom-in"]'),
    'controls render even with no data');
  assert.ok(container.querySelector('.datapot-tl-axis'), 'axis renders');
  assert.equal(container.querySelectorAll('.datapot-tl-seg-label').length, 0,
    'no value segments without data');
  assert.equal(container.querySelector('[data-testid="slider-tl-time-travel"]'), null,
    'no time-travel slider without recorded ops');
});

/* ========================================================================== *
 * Collapsible section (`mountDatapotTimeline`) + keyboard segment access.
 *
 * These lock in the two interactive paths not covered above: the lazy-render
 * collapsible "Timeline" section (caret ▸/▾, aria-expanded, render-once) and
 * keyboard activation of a focused segment (Enter / Space → details panel),
 * which must mirror the click path.
 * ========================================================================== */

/* --------------------------- collapsible section -------------------------- */

test('mountDatapotTimeline: starts collapsed and unrendered, expands lazily once', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const section = mountDatapotTimeline({ log, record: 1, attribute: 'status' });
  freshContainer().appendChild(section);

  const toggle = section.querySelector('[data-testid="button-datapot-tl-toggle-status"]');
  const body = section.querySelector('.datapot-tl-body');
  assert.ok(toggle, 'toggle button rendered');
  assert.ok(body, 'body element rendered');

  // Collapsed + unrendered to start. (renderDatapotTimeline renders INTO the
  // body and sets the body's own class to 'datapot-timeline', so the marker of
  // a render is a rendered child — here the zoom-in control — not a descendant
  // with the timeline class.)
  assert.equal(body.hasAttribute('hidden'), true, 'body starts hidden');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false', 'aria-expanded false initially');
  assert.equal(toggle.querySelector('.datapot-caret').textContent, '▸', 'caret points right when collapsed');
  assert.equal(body.classList.contains('datapot-timeline'), false, 'body not yet rendered into');
  assert.equal(body.children.length, 0, 'body empty before first expand');
  assert.equal(body.querySelector('[data-testid="button-tl-zoom-in"]'), null,
    'no timeline controls before first expand');

  // First expand → renders + updates caret/aria.
  toggle.click();
  assert.equal(body.hasAttribute('hidden'), false, 'body shown after expand');
  assert.equal(toggle.getAttribute('aria-expanded'), 'true', 'aria-expanded true when open');
  assert.equal(toggle.querySelector('.datapot-caret').textContent, '▾', 'caret points down when open');
  assert.equal(body.classList.contains('datapot-timeline'), true, 'body rendered into on first expand');
  assert.ok(body.querySelector('[data-testid="button-tl-zoom-in"]'), 'timeline controls present in body');
});

test('mountDatapotTimeline: collapse then re-expand reuses the first render (no re-render)', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');

  const section = mountDatapotTimeline({ log, record: 1, attribute: 'status' });
  freshContainer().appendChild(section);

  const toggle = section.querySelector('[data-testid="button-datapot-tl-toggle-status"]');
  const body = section.querySelector('.datapot-tl-body');

  toggle.click();                                    // expand (renders once)
  // `render()` clears and rebuilds the body's children on every call, so the
  // controls node's identity is a reliable witness of whether a re-render
  // happened.
  const firstControls = body.querySelector('.datapot-tl-controls');
  assert.ok(firstControls, 'rendered on first expand');

  toggle.click();                                    // collapse
  assert.equal(body.hasAttribute('hidden'), true, 'body hidden after collapse');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false', 'aria-expanded false after collapse');
  assert.equal(toggle.querySelector('.datapot-caret').textContent, '▸', 'caret back to right when collapsed');
  // Body retains the already-rendered nodes even while hidden.
  assert.equal(body.querySelector('.datapot-tl-controls'), firstControls,
    'rendered timeline persists in the collapsed body');

  toggle.click();                                    // re-expand
  assert.equal(body.hasAttribute('hidden'), false, 'body shown again after re-expand');
  // Same DOM node → it was not re-rendered.
  assert.equal(body.querySelector('.datapot-tl-controls'), firstControls,
    're-expand reuses the original render rather than rebuilding it');
});

/* --------------------------- keyboard segment access ---------------------- */

/** Dispatches a keydown of `key` on `el` (bubbling, cancelable). */
function fireKey(el, key) {
  el.dispatchEvent(new dom.window.KeyboardEvent('keydown',
    { key, bubbles: true, cancelable: true }));
}

/** Finds the clickable segment whose visible label equals `val`. */
function clickableSeg(container, val) {
  return Array.from(container.querySelectorAll('.datapot-tl-seg-clickable')).find(s => {
    const lbl = s.querySelector('.datapot-tl-seg-label');
    return lbl && lbl.textContent === val;
  });
}

test('renderDatapotTimeline: pressing Enter on a focused segment opens its details', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  assert.equal(container.querySelector('[data-testid="tl-details"]'), null,
    'no details panel before any interaction');

  const openSeg = clickableSeg(container, 'open');
  assert.ok(openSeg, 'a clickable "open" segment is rendered');
  assert.equal(openSeg.tabIndex, 0, 'segment is focusable');
  assert.equal(openSeg.getAttribute('role'), 'button', 'segment has button role');

  fireKey(openSeg, 'Enter');

  const details = container.querySelector('[data-testid="tl-details"]');
  assert.ok(details, 'details panel opened after Enter');
  const values = Array.from(details.querySelectorAll('.datapot-tl-di-value')).map(s => s.textContent);
  assert.deepEqual(values, ['open'], 'only the contributing "open" set op is listed');
});

test('renderDatapotTimeline: pressing Space on a focused segment opens its details', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open',   '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');
  setInterval(log, 1, 'status', 'closed', '2024-02-01T00:00:00Z', '2024-03-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const closedSeg = clickableSeg(container, 'closed');
  assert.ok(closedSeg, 'a clickable "closed" segment is rendered');

  fireKey(closedSeg, ' ');

  const details = container.querySelector('[data-testid="tl-details"]');
  assert.ok(details, 'details panel opened after Space');
  const values = Array.from(details.querySelectorAll('.datapot-tl-di-value')).map(s => s.textContent);
  assert.deepEqual(values, ['closed'], 'Space mirrors the click path for the "closed" segment');
});

test('renderDatapotTimeline: an unrelated key on a focused segment does not open details', () => {
  const log = createOpLog();
  setInterval(log, 1, 'status', 'open', '2024-01-01T00:00:00Z', '2024-02-01T00:00:00Z');

  const container = freshContainer();
  renderDatapotTimeline(container, { log, record: 1, attribute: 'status' });

  const openSeg = clickableSeg(container, 'open');
  assert.ok(openSeg, 'a clickable "open" segment is rendered');

  fireKey(openSeg, 'a');
  assert.equal(container.querySelector('[data-testid="tl-details"]'), null,
    'a non-activating key leaves the details panel closed');
});
