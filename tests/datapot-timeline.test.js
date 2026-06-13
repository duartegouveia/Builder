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

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createOpLog,
  makeDatapotRef,
  setOp
} from '../client/src/data/datapot.js';

import {
  buildTimelineModel,
  formatInstant,
  hasTimelineData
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
