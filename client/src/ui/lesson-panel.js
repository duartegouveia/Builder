import { isSheetLesson } from '../lessons/sheet-catalog.js';
import { renderSheetLesson } from '../lessons/sheet-panel.js';
import { SCHEMA_VERSION, lessonCatalog, progression, actionKey, migrateProgress, mergeProgress } from '../core/lesson-progress.js';
import { activeRoot, available, liveCheck, inLiveScope, liveMutation } from './lesson-live.js';
import { createPractice, mountPractice } from './lesson-practice.js';
import { getAssociationForeignKey } from '../core/associations.js';

let _deps = {};
let _panelOpen = false;
let _currentLessonId = null;
let _currentActionIdx = 0;
let _lastSt = null;

let origin, exercise, stopDemo;
let inactive = [];
function protectProject(panel) {
  // Keep keyboard focus and pointer events out of the underlying working relation.
  inactive = [...document.body.children].filter((el) => el !== panel && !el.inert);
  inactive.forEach((el) => (el.inert = true));
}
function restoreProject() {
  inactive.forEach((el) => (el.inert = false));
  inactive = [];
}
const list = { expanded: new Map(), top: 0, focus: null };
// Rehearsal hides previous ticks in this detail only; never erase earned history.
let replay = null;

function rememberList(panel) {
  if (!panel?.querySelector('.lesson-panel-list')) return;
  list.top = panel.scrollTop;
  const active = document.activeElement;
  if (active?.matches('.lesson-item')) list.focus = active.dataset.testid;
}

function leaveExercise() {
  disarmMilestone();
  stopDemo?.();
  stopDemo = null;
  restoreProject();
  exercise = null;
  replay = null;
}

export function setLessonPanelDeps(deps) {
  _deps = deps;
}

/* ----------------------------------------------------------------------------
 * Central milestone detector.
 *
 * One managed set of delegated capture-phase listeners (installed lazily, never
 * removed once installed) inspects every event against the single currently
 * "armed" milestone. Arming/disarming is just a variable swap — no per-action
 * window globals, no per-action listeners to leak. Switching lessons or closing
 * the panel disarms, so no orphan handlers remain.
 * ------------------------------------------------------------------------- */

const _LISTEN_EVENTS = [
  'click',
  'change',
  'input',
  'keydown',
  'mouseup',
  'mousedown',
  'dblclick',
  'contextmenu',
  'focusin',
  'focus',
  'mouseover',
];

let _armed = null; // { milestone, actionId, lessonId, st }
let _detectorInstalled = false;

function installDetector() {
  if (_detectorInstalled) return;
  _LISTEN_EVENTS.forEach((type) => {
    document.addEventListener(type, onDetectorEvent, true);
  });
  _detectorInstalled = true;
}

function disarmMilestone() {
  clearTimeout(_armed?.pending);
  _armed?.observer?.disconnect();
  _armed?.target?.classList.remove('lesson-focus-target');
  _armed = null;
}

/**
 * Event-type gate shared by the custom (sort) and synchronous match paths:
 * does this event's type belong to the milestone's `on` list, and (for keydown)
 * does the pressed key match the milestone's `key` filter? Pure; exported for
 * tests.
 */
export function milestoneEventArmed(m, e) {
  if (!m || !m.on) return false;
  const candidate = e.type === 'mouseover' ? 'mouseenter' : e.type;
  if (m.on.indexOf(candidate) === -1) return false;
  if (candidate === 'keydown' && m.key && m.key.indexOf(e.key) === -1) return false;
  return true;
}

function onDetectorEvent(e) {
  if (!_armed) return;
  if (_deps.isDemoActive && _deps.isDemoActive()) return;

  const m = _armed.milestone;
  if (!milestoneEventArmed(m, e)) return;

  const snap = _armed;
  if (!e.target?.closest || !snap.root.contains(e.target)) return;
  if (!snap.practice && !inLiveScope(snap.st, e.target)) return;
  if (!milestoneSyncMatch(m, e, snap.root)) return;
  const control = m.target && e.target.closest(m.target);
  const col = Number.parseInt(control?.dataset.col, 10);
  const shift = e.shiftKey || (m.custom && !!snap.root.querySelector('input[type=checkbox]:checked'));
  if (
    snap.practice &&
    e.type === 'click' &&
    ['-55', '-56'].includes(snap.actionId) &&
    !e.target.closest('button')
  )
    return;
  const before = m.custom && JSON.stringify(snap.model?.sortCriteria);
  // Only mutations caused by this event, not previous activity or the panel itself.
  if (snap.observer) {
    snap.observer.takeRecords();
    snap.changed = false;
  }
  const version = ++snap.version;
  clearTimeout(snap.pending);
  snap.pending = setTimeout(
    () => {
      if (
        _armed !== snap ||
        version !== snap.version ||
        _deps.isDemoActive?.() ||
        !snap.root.isConnected
      )
        return;
      if (m.custom) {
        if (before === JSON.stringify(snap.model.sortCriteria)) return;
        if (['sort_remove', 'sort_desc'].includes(m.custom) && col !== snap.model.startColumn) return;
        if (!checkSortCustom(m.custom, col, shift, snap.model)) return;
      } else if (snap.practice ? !snap.practice.check() : !snap.confirm(control, e, snap.changed))
        return;
      fireArmed(snap);
    },
    m.custom ? 40 : e.type === 'input' ? 400 : 0,
  );
}

export function milestoneSyncMatch(m, e, root = document) {
  if (m.outside) {
    for (let i = 0; i < m.outside.length; i++) {
      if (e.target.closest && e.target.closest(m.outside[i])) return false;
    }
    if (m.requires && !root.querySelector(m.requires)) return false;
    return true;
  }

  if (m.target) {
    let el = null;
    if (m.match === 'closest') {
      el = e.target.closest ? e.target.closest(m.target) : null;
    } else {
      el = e.target.matches && e.target.matches(m.target) ? e.target : null;
    }
    if (!el) return false;
    if (m.nonEmptyValue) {
      const v = el.value;
      if (v == null || String(v).trim() === '') return false;
    }
    if (m.requires && !root.querySelector(m.requires)) return false;
    return true;
  }

  if (m.requires && !root.querySelector(m.requires)) return false;
  return true;
}

export function checkSortCustom(custom, col, shift, st) {
  const crit = (st && st.sortCriteria) || [];
  if (custom === 'sort_clear') return crit.length === 0;
  if (custom === 'sort_simple') {
    if (shift || isNaN(col)) return false;
    return !!crit.find((c) => c.column === col);
  }
  if (custom === 'sort_multi') {
    if (!shift) return false;
    return crit.length >= 2;
  }
  if (isNaN(col)) return false;
  const hit = crit.find((c) => c.column === col);
  if (custom === 'sort_asc') return !!(hit && hit.direction === 'asc');
  if (custom === 'sort_desc') return !!(hit && hit.direction === 'desc');
  if (custom === 'sort_remove') return !hit;
  return false;
}

function fireArmed(armed) {
  if (_armed !== armed) return;
  disarmMilestone();
  if (armed.practice) exercise = armed.model;
  if (replay) {
    const key = actionKey(armed.lessonId, armed.actionId);
    replay[key] = true;
    if (getCompletedActions()[key]) {
      renderPanelContent(armed.panel, armed.st);
      return;
    }
  }
  completeActionFlow(armed.actionId, armed.lessonId, armed.st);
}

function wirePractice(panel, st) {
  const attempt = panel.querySelector('.lesson-try');
  if (!attempt) return;
  const actions = getActionsForLesson(_currentLessonId);
  const cols = getActionColumns();
  const row = actions[_currentActionIdx],
    id = row[cols.ID],
    guide = row[cols.Guide];
  const m = guide?.milestone;
  const show = panel.querySelector('.lesson-show-me-btn');
  const area = panel.querySelector('.lesson-practice');
  const note = panel.querySelector('.lesson-status');
  const cancel = panel.querySelector('.lesson-cancel');
  const reset = () => {
    exercise = null;
    renderPanelContent(panel, st);
    panel.querySelector('.lesson-try')?.focus();
  };
  const missing = () => {
    disarmMilestone();
    const prev = actions[_currentActionIdx - 1];
    note.textContent = tf('relation.lessons.missing', {
      need: prev ? getI18nValue(prev[cols.Context]) : t('relation.lessons.ready'),
    });
    panel.querySelector('.lesson-repose').focus();
  };
  const start = (demo) => {
    disarmMilestone();
    stopDemo?.();
    stopDemo = null;
    note.textContent = '';
    if (!m) return missing();
    const model = guide.practice ? structuredClone(exercise || createPractice()) : st;
    const root = guide.practice ? area : activeRoot(st, m);
    area.hidden = !guide.practice;
    restoreProject();
    area.inert = demo;
    area.onclick = null;
    area.replaceChildren();
    const practice = guide.practice && mountPractice(root, model, id, _currentLessonId, reset);
    const selector = id === '-72' ? '.btn-add-pivot-value' : m.target;
    const target = practice?.target || (selector && available(root, selector, practice ? null : st));
    if (
      !target ||
      !target.isConnected ||
      !root.contains(target) ||
      (m.requires && !root.querySelector(m.requires))
    )
      return missing();
    if (practice) protectProject(panel);
    panel.classList.add('practising');
    panel.classList.toggle('local-practice', !!practice);
    cancel.hidden = false;
    panel.scrollTop = 0;
    if (!practice) {
      const bounds = target.getBoundingClientRect();
      panel.classList.toggle('dock-left', bounds.left > window.innerWidth / 2);
      panel.classList.toggle('dock-bottom', bounds.top < window.innerHeight / 2);
    }
    target.scrollIntoView?.({ block: 'nearest' });
    if (demo) {
      const finish = () => {
        if (!panel.contains(show)) return;
        stopDemo = null;
        show.textContent = t('relation.demo.repeat');
        note.textContent = t('relation.demo.your_turn') + ' · ' + t('relation.lessons.try');
        attempt.focus({ preventScroll: true });
      };
      if (!_deps.enterDemoMode) return missing();
      stopDemo = _deps.enterDemoMode(row, cols, _currentLessonId, st, { root, target, finish, missing });
      return;
    }

    note.textContent = t(practice ? 'relation.lessons.practice' : 'relation.demo.your_turn');
    installDetector();
    _armed = {
      target,
      milestone: m,
      actionId: id,
      lessonId: _currentLessonId,
      st,
      root,
      model,
      practice,
      panel,
      version: 0,
      confirm: practice ? null : liveCheck(root, target, id),
    };
    if (!practice) {
      const snap = _armed;
      snap.observer = new window.MutationObserver((records) => {
        if (records.some((r) => liveMutation(st, root, r))) snap.changed = true;
      });
      snap.observer.observe(document.body, {
        subtree: true,
        attributes: true,
        childList: true,
        characterData: true,
      });
    }
    if (!m.on.includes('focus') && !m.on.includes('focusin')) target.focus?.({ preventScroll: true });
    else target.classList.add('lesson-focus-target');
  };
  cancel.onclick = () => renderPanelContent(panel, st);
  panel.querySelector('.lesson-repose').onclick = reset;
  show.onclick = () => start(true);
  attempt.onclick = () => start(false);
}

function t(k) { return (window.t || function(x) { return x; })(k); }
function tf(k, vals) {
  let s = t(k);
  if (vals) Object.keys(vals).forEach(key => { s = s.replace('{' + key + '}', vals[key]); });
  return s;
}

function getInterfaceClassEntity() {
  if (_deps.all_entities) {
    if (_deps.all_entities['interface_class']) return _deps.all_entities['interface_class'];
    if (Array.isArray(_deps.all_entities)) return _deps.all_entities.find(e => e.name === 'interface_class');
  }
  return null;
}

function getActionEntity() {
  if (_deps.all_entities) {
    if (_deps.all_entities['interface_class_action']) return _deps.all_entities['interface_class_action'];
    if (Array.isArray(_deps.all_entities)) return _deps.all_entities.find(e => e.name === 'interface_class_action');
  }
  return null;
}

function getActionUserEntity() {
  if (_deps.all_entities) {
    if (_deps.all_entities['interface_class_action_user']) return _deps.all_entities['interface_class_action_user'];
    if (Array.isArray(_deps.all_entities)) return _deps.all_entities.find(e => e.name === 'interface_class_action_user');
  }
  return null;
}

function getClassUserEntity() {
  if (_deps.all_entities) {
    if (_deps.all_entities['interface_class_user']) return _deps.all_entities['interface_class_user'];
    if (Array.isArray(_deps.all_entities)) return _deps.all_entities.find(e => e.name === 'interface_class_user');
  }
  return null;
}

function getUsername() {
  return window.currentUser || '';
}

function getInterfaceScore() {
  const stored = localStorage.getItem('interface_score');
  return stored ? parseInt(stored, 10) : 0;
}

function setInterfaceScore(score) {
  localStorage.setItem('interface_score', String(score));
}

function catalog() {
  return lessonCatalog(getInterfaceClassEntity() || undefined, getActionEntity() || undefined);
}

function currentProgress() {
  return progression(readCache(), catalog());
}

function canOpen(id) {
  const course = catalog();
  const lesson = course.byId.get(String(id));
  return !!lesson && lesson.level <= progression(readCache(), course).level;
}

function getLevelName(level) {
  if (level >= 10) return t('relation.lessons.level_advanced');
  if (level >= 1) return t('relation.lessons.level_intermediate');
  return t('relation.lessons.level_initiation');
}

function getLessons() {
  const entity = getInterfaceClassEntity();
  if (!entity || !entity.items) return [];
  return entity.items;
}

function getLessonColumns() {
  const entity = getInterfaceClassEntity();
  if (!entity) return {};
  const cols = {};
  if (entity.columns && typeof entity.columns === 'object' && !Array.isArray(entity.columns)) {
    Object.keys(entity.columns).forEach((key, idx) => { cols[key] = idx; });
  } else if (entity.atts) {
    entity.atts.forEach((att, idx) => {
      const name = typeof att === 'string' ? att : (att.name || Object.keys(att)[0]);
      cols[name] = idx;
    });
  }
  return cols;
}

function getActions() {
  const entity = getActionEntity();
  if (!entity || !entity.items) return [];
  return entity.items;
}

function getActionColumns() {
  const entity = getActionEntity();
  if (!entity) return {};
  const cols = {};
  if (entity.columns && typeof entity.columns === 'object' && !Array.isArray(entity.columns)) {
    Object.keys(entity.columns).forEach((key, idx) => { cols[key] = idx; });
    return cols;
  }
  if (!entity.atts) return cols;
  entity.atts.forEach((att, idx) => {
    const name = typeof att === 'string' ? att : (att.name || Object.keys(att)[0]);
    cols[name] = idx;
  });
  return cols;
}

function getI18nValue(val) {
  if (!val || typeof val !== 'object') return String(val || '');
  const lang = window.currentLang || 'pt';
  return val[lang] || val['en'] || val['pt'] || Object.values(val)[0] || '';
}

function getCompletedActions() {
  const stored = localStorage.getItem('lesson_completed_actions');
  return stored ? JSON.parse(stored) : {};
}

export function markActionCompleted(actionId, lessonId = catalog().owners.get(String(actionId)), push = true) {
  if (!canOpen(lessonId) || !catalog().byId.get(String(lessonId)).actions.includes(String(actionId))) return false;
  runClientMigration();
  const completed = getCompletedActions();
  const key = actionKey(lessonId, actionId);
  if (!completed[key]) {
    completed[key] = new Date().toISOString();
    localStorage.setItem('lesson_completed_actions', JSON.stringify(completed));
    if (push) pushProgressToServer();
  }
  return true;
}

function getCompletedLessons() {
  const stored = localStorage.getItem('lesson_completed_lessons');
  return stored ? JSON.parse(stored) : {};
}

/**
 * Formats a lesson-completion ISO instant into a short locale date string,
 * respecting the app's current language. Returns '' when the value is missing
 * or unparseable so callers can skip rendering.
 */
export function formatCompletionDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const lang = window.currentLang || 'pt';
    return d.toLocaleDateString(lang, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch (_) {
    return '';
  }
}

/** Returns the formatted completion date for a lesson, or '' if not completed. */
export function getLessonCompletionDate(lessonId) {
  runClientMigration();
  const entry = getCompletedLessons()[lessonId];
  return entry ? formatCompletionDate(entry.date) : '';
}

export function markLessonCompleted(lessonId) {
  if (!canOpen(lessonId)) return;
  runClientMigration();
  const cache = readCache();
  if (cache.completedLessons[lessonId]) return;
  const course = catalog();
  const { points } = course.byId.get(String(lessonId));
  cache.completedLessons[lessonId] = { date: new Date().toISOString(), points };
  cache.score += points;
  writeCache(migrateProgress(cache, course));
  pushProgressToServer();
}

export function getLessonStatus(lessonId) {
  runClientMigration();
  if (getCompletedLessons()[lessonId]) return 'completed';
  const completed = getCompletedActions();
  const id = getActionColumns().ID;
  return getActionsForLesson(lessonId).some(a => completed[actionKey(lessonId, a[id])]) ? 'started' : 'not_started';
}

function getActionsForLesson(lessonId) {
  const actionEntity = getActionEntity();
  if (!actionEntity || !actionEntity.items) return [];

  const actionCols = getActionColumns();
  const classIdx = actionCols['Class'];
  const orderIdx = actionCols['Order'];

  return actionEntity.items.filter(a => {
    const classVal = a[classIdx];
    if (!classVal) return false;
    if (typeof classVal === 'object' && classVal.items) {
      return classVal.items.some(ref => String(getAssociationForeignKey(ref, classVal)) === String(lessonId));
    }
    return String(classVal) === String(lessonId);
  }).sort((a, b) => (a[orderIdx] || 0) - (b[orderIdx] || 0));
}

function buildLessonTree() {
  const lessons = getLessons();
  if (!lessons.length) return [];
  const cols = getLessonColumns();
  const idIdx = cols['ID'];
  const topicIdx = cols['Topic'];
  const levelIdx = cols['Level'];
  const parentIdx = cols['parent'];
  const orderIdx = cols['Order'];
  const pointsIdx = cols['Points'];
  const summaryIdx = cols['Summary'];

  const nodes = lessons.filter(item => item[cols.Published] !== false).map(item => {
    let parentId = null;
    const parentVal = item[parentIdx];
    if (parentVal && typeof parentVal === 'object' && parentVal.items && parentVal.items.length > 0) {
      parentId = getAssociationForeignKey(parentVal.items[0], parentVal);
    } else if (parentVal && typeof parentVal !== 'object') {
      parentId = parentVal;
    }

    return {
      id: item[idIdx],
      topic: getI18nValue(item[topicIdx]),
      level: item[levelIdx],
      parentId: parentId,
      order: item[orderIdx] || 0,
      points: item[pointsIdx] || 0,
      summary: getI18nValue(item[summaryIdx]),
      children: []
    };
  });

  const map = {};
  nodes.forEach(n => { map[n.id] = n; });

  const roots = [];
  nodes.forEach(n => {
    if (n.parentId && map[n.parentId]) {
      map[n.parentId].children.push(n);
    } else {
      roots.push(n);
    }
  });

  const sortRecursive = (arr) => {
    arr.sort((a, b) => a.order - b.order);
    arr.forEach(n => sortRecursive(n.children));
  };
  sortRecursive(roots);

  return roots;
}

function getTotalPoints(node) {
  let sum = node.children.length ? 0 : Number(node.points || 0);
  (node.children || []).forEach(c => { sum += getTotalPoints(c); });
  return sum;
}

function getLeafCount(node) {
  if (!node.children || node.children.length === 0) return 1;
  let count = 0;
  node.children.forEach(c => { count += getLeafCount(c); });
  return count;
}

function getStatusIcon(lessonId) {
  const status = getLessonStatus(lessonId);
  if (status === 'completed') return '✓';
  if (status === 'started') return '◐';
  return '○';
}

let _suppressNextToggle = false;

/* ----------------------------------------------------------------------------
 * Progress persistence.
 *
 * Server (`/api/progress`) is the durable store; localStorage is a cache so the
 * UI renders instantly and works offline. On open we pull the server copy and
 * union it into the cache; on every change we push the cache to the server.
 * Migration is keyed by schema version (no fixed-id checks).
 * ------------------------------------------------------------------------- */

let resetEpoch = 0;

function readCache() {
  return {
    version: Number(localStorage.getItem('lesson_schema_version')),
    score: getInterfaceScore(),
    maxLevel: Number(localStorage.getItem('lesson_max_level')),
    completedActions: getCompletedActions(),
    completedLessons: getCompletedLessons(),
    ambiguousActions: JSON.parse(localStorage.getItem('lesson_ambiguous_actions') || '{}')
  };
}

function writeCache(cache) {
  localStorage.setItem('lesson_ambiguous_actions', JSON.stringify(cache.ambiguousActions));
  localStorage.setItem('lesson_completed_actions', JSON.stringify(cache.completedActions));
  localStorage.setItem('lesson_completed_lessons', JSON.stringify(cache.completedLessons));
  localStorage.setItem('lesson_max_level', String(cache.maxLevel));
  setInterfaceScore(cache.score);
  localStorage.setItem('lesson_schema_version', String(cache.version));
}

function legacySheetStorageKey() {
  return 'sheet-training:' + (getUsername() || 'local');
}

function migrateLegacySheetTraining() {
  const key = legacySheetStorageKey();
  const raw = localStorage.getItem(key);
  if (!raw) return;
  let legacy;
  try {
    legacy = JSON.parse(raw);
  } catch (_) {
    localStorage.removeItem(key);
    return;
  }
  if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
    const course = catalog();
    const cache = readCache();
    let added = 0;
    for (const [id, entry] of Object.entries(legacy)) {
      const lessonId = String(id);
      if (!isSheetLesson(lessonId) || !entry || typeof entry !== 'object') continue;
      const lesson = course.byId.get(lessonId);
      if (!lesson || cache.completedLessons[lessonId]) continue;
      cache.completedLessons[lessonId] = {
        date: entry.date || new Date().toISOString(),
        points: lesson.points,
      };
      added += lesson.points;
    }
    if (added > 0) {
      cache.score += added;
      writeCache(migrateProgress(cache, course));
    }
  }
  localStorage.removeItem(key);
}

function runClientMigration() {
  migrateLegacySheetTraining();
  if (Number(localStorage.getItem('lesson_schema_version')) >= SCHEMA_VERSION) return;
  writeCache(migrateProgress(readCache(), catalog()));
}

function differs(a, b) {
  return a.score !== b.score || a.maxLevel !== b.maxLevel ||
    ['completedActions', 'completedLessons', 'ambiguousActions'].some(field =>
      Object.keys(a[field]).some(key => !Object.hasOwn(b[field], key)));
}

export function mergeServerProgressIntoCache(data) {
  if (!data || typeof data !== 'object') return false;
  const course = catalog();
  const local = migrateProgress(readCache(), course);
  const merged = mergeProgress(local, data, course);
  writeCache(merged);
  return differs(merged, local);
}

function pushProgressToServer() {
  try {
    const epoch = resetEpoch;
    const payload = { username: getUsername(), ...readCache() };
    fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(res => res.ok ? res.json() : null).then(result => {
      if (epoch === resetEpoch && result?.progress && payload.username === getUsername()) {
        applyServerUpdate(result.progress);
      }
    }).catch(() => {});
  } catch (e) { /* offline: cache still holds the truth */ }
}

/**
 * Clears the learner's progress everywhere: local cache (the instant source for
 * the UI) and the durable server record (so other devices stop re-seeding it).
 * The server reset is per-user — only this learner's record is wiped.
 */
export function resetMyProgress(panel, st) {
  // Capture a pre-reset snapshot so the learner can undo an accidental wipe
  // within the toast window. Read it before touching localStorage.
  runClientMigration();
  const snapshot = migrateProgress(readCache(), catalog());
  resetEpoch++;

  try {
    localStorage.removeItem('lesson_completed_actions');
    localStorage.removeItem('lesson_completed_lessons');
    localStorage.removeItem('lesson_max_level');
    localStorage.removeItem('lesson_ambiguous_actions');
    localStorage.removeItem(legacySheetStorageKey());
    localStorage.setItem('lesson_schema_version', String(SCHEMA_VERSION));
    setInterfaceScore(0);
  } catch (e) { /* localStorage unavailable: still try the server */ }

  try {
    fetch('/api/progress/_reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: getUsername() })
    }).catch(() => {});
  } catch (e) { /* offline: local cache is already cleared */ }

  disarmMilestone();
  _currentLessonId = null;
  _currentActionIdx = 0;

  if (_deps.showToast) {
    _deps.showToast(t('relation.lessons.progress_reset_done'), 'success', 8000, {
      actionLabel: t('relation.lessons.progress_reset_undo'),
      onAction: () => restoreProgressSnapshot(snapshot, panel, st)
    });
  }

  const target = panel || document.querySelector('.lesson-panel');
  if (target) renderPanelContent(target, st);
}

/**
 * Restores a pre-reset progress snapshot: rewrites the local cache, re-pushes it
 * to the server (the union-merge save path rebuilds the wiped record), and
 * re-renders the panel. Used by the "Undo" action on the reset toast.
 * @param {{score:number, completedActions:object, completedLessons:object}} snapshot
 * @param {HTMLElement} panel
 * @param {object} st
 */
function restoreProgressSnapshot(snapshot, panel, st) {
  try {
    writeCache(snapshot);
  } catch (e) { /* localStorage unavailable: still try the server */ }

  pushProgressToServer();

  if (_deps.showToast) {
    _deps.showToast(t('relation.lessons.progress_reset_restored'), 'success', 3000);
  }

  const target = panel || document.querySelector('.lesson-panel');
  if (target) renderPanelContent(target, st);
}

function applyServerUpdate(data) {
  if (mergeServerProgressIntoCache(data) && _panelOpen && !isSheetLesson(_currentLessonId)) {
    const panel = document.querySelector('.lesson-panel');
    const current = panel?.querySelector('.current')?.dataset.actionId;
    if (panel && !replay && (!current || getCompletedActions()[actionKey(_currentLessonId,current)])) renderPanelContent(panel, _lastSt);
  }
}

function syncProgressFromServer() {
  const epoch = resetEpoch;
  let url;
  try {
    url = '/api/progress?username=' + encodeURIComponent(getUsername());
  } catch (e) { return; }
  fetch(url)
    .then(res => (res && res.ok) ? res.json() : null)
    .then(data => {
      if (!data || epoch !== resetEpoch) return;
      applyServerUpdate(data);
      if (differs(readCache(), migrateProgress(data, catalog()))) pushProgressToServer();
    })
    .catch(err => console.warn('[lessons] progress sync failed', err));
}

function openPanelInternal(st) {
  origin = document.activeElement;
  if (!origin || origin === document.body || origin.closest?.('.always-visible-menu'))
    origin =
      st?.container?.querySelector('.always-visible-trigger') ||
      document.querySelector('.always-visible-trigger');
  _panelOpen = true;
  runClientMigration();
  const state = currentProgress();
  if (state.level > readCache().maxLevel) localStorage.setItem('lesson_max_level', String(state.level));
  syncProgressFromServer();

  let panel = document.querySelector('.lesson-panel');
  if (panel) panel.remove();

  panel = document.createElement('div');
  panel.className = 'lesson-panel';
  panel.dataset.testid = 'lesson-panel';

  document.body.appendChild(panel);
  panel.addEventListener('focusin', (e) => {
    if (e.target.matches('.lesson-item')) list.focus = e.target.dataset.testid;
  });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (e.target.closest('.practice-help')) return;
    if (panel.classList.contains('practising')) panel.querySelector('.lesson-cancel').click();
    else if (_currentLessonId) panel.querySelector('.lesson-back-btn').click();
    else closeLessonPanel();
  });
  panel.addEventListener('click', (e) => e.stopPropagation());
  renderPanelContent(panel, st);
}

export function openLessonPanelOnLesson(lessonId, st) {
  disarmMilestone();
  if(_currentLessonId!==String(lessonId)) leaveExercise();
  rememberList(document.querySelector('.lesson-panel'));
  _currentLessonId = String(lessonId);
  _currentActionIdx = 0;

  if (_panelOpen) {
    let panel = document.querySelector('.lesson-panel');
    if (!panel) {
      openPanelInternal(st);
    } else {
      renderPanelContent(panel, st);
    }
  } else {
    openPanelInternal(st);
  }

  _suppressNextToggle = true;
  setTimeout(function() { _suppressNextToggle = false; }, 0);
}

export function showLessonPanel(st) {
  if (_suppressNextToggle) {
    _suppressNextToggle = false;
    if (!_panelOpen) {
      openPanelInternal(st);
    } else {
      const panel = document.querySelector('.lesson-panel');
      if (panel) renderPanelContent(panel, st);
    }
    return;
  }
  if (_panelOpen) {
    closeLessonPanel();
    return;
  }
  openPanelInternal(st);
}

export function closeLessonPanel() {
  rememberList(document.querySelector('.lesson-panel'));
  leaveExercise();
  _panelOpen = false;
  _suppressNextToggle=false;
  _currentLessonId = null;
  _currentActionIdx = 0;
  const panel = document.querySelector('.lesson-panel');
  if (panel) panel.remove();
  if(origin?.isConnected) origin.focus({preventScroll:true});
  origin=null;
}

export function isLessonPanelOpen() {
  return _panelOpen;
}

function renderPanelContent(panel, st) {
  rememberList(panel);
  disarmMilestone();stopDemo?.();stopDemo=null;
  restoreProject();
  const focused=panel.contains?.(document.activeElement) && document.activeElement.dataset?.testid;
  panel.className='lesson-panel';
  _lastSt = st;
  if (_currentLessonId && !canOpen(_currentLessonId)) {
    disarmMilestone();
    _currentLessonId = null;
  }
  if (isSheetLesson(_currentLessonId)) {
    protectProject(panel);
    renderSheetLesson(panel, _currentLessonId, () => {
      _currentLessonId = null;
      renderPanelContent(panel, st);
    }, closeLessonPanel, {
      getProgress: currentProgress,
      onComplete: (lessonId) => {
        runClientMigration();
        const fresh = !getCompletedLessons()[lessonId];
        if (fresh) markLessonCompleted(lessonId);
        return fresh;
      },
    });
    panel.querySelector('.lesson-back-btn').focus({ preventScroll: true });
    return;
  }
  // Recover a last step saved before an interruption or split across devices
  // before drawing the header, never as a side effect of rendering the detail.
  if (_currentLessonId) {
    const actions = catalog().byId.get(String(_currentLessonId)).actions;
    const done = getCompletedActions();
    if (actions.length && actions.every(id => done[actionKey(_currentLessonId, id)])) markLessonCompleted(_currentLessonId);
  }
  const { score, level, remaining, next, complete, percent: progressPercent, count: completedCount } = currentProgress();
  const levelName = getLevelName(level);
  const username = getUsername();

  let html = '<div class="lesson-panel-header">';
  html += '<div class="lesson-panel-title-bar">';
  html += '<span class="lesson-panel-title">🎓 ' + t('relation.lessons.panel_title') + '</span>';
  html += '<button class="lesson-panel-close" data-testid="lesson-panel-close" aria-label="' + t('relation.lessons.exit') + '">&times;</button>';
  html += '</div>';

  if (username) {
    html += '<div class="lesson-panel-user">' + username + '</div>';
  }

  let scoreHtml = '<div class="lesson-panel-score">';
  scoreHtml += '<div class="lesson-panel-points">' + tf('relation.lessons.points_current', { current: score }) + ' · ' + levelName + '</div>';
  const message = complete ? t('relation.lessons.course_complete')
    : next ? tf('relation.lessons.points_remaining', { remaining })
    : remaining ? tf('relation.lessons.course_remaining', { remaining })
    : tf('relation.lessons.lessons_remaining', { count: catalog().leaves.length - completedCount });
  scoreHtml += '<div class="lesson-panel-remaining">' + message + '</div>';
  scoreHtml += '<div class="lesson-panel-progress-bar"><div class="lesson-panel-progress-fill" style="width:' + progressPercent + '%"></div></div>';
  scoreHtml += '</div>';

  html += scoreHtml;
  html += '<div class="lesson-panel-summary">';
  html += '<span class="lesson-panel-completed" data-testid="text-completed-lessons">' + tf('relation.lessons.completed_count', { count: completedCount }) + '</span>';
  html += '<button class="lesson-reset-btn" data-testid="button-reset-progress">' + t('relation.lessons.reset_progress') + '</button>';
  html += '</div>';
  html += '</div>';

  if (_currentLessonId) {
    html = renderLessonDetail(st) + scoreHtml;
  } else {
    html += renderLessonList(level);
  }

  panel.innerHTML = html;
  attachPanelEvents(panel, st);
  const focus=_currentLessonId?(panel.querySelector('.lesson-try') || panel.querySelector('.lesson-back-btn')):
    [...panel.querySelectorAll('.lesson-item')].find(el=>el.dataset.testid===list.focus) || panel.querySelector('.lesson-panel-close');
  const retained=!_currentLessonId && focused && panel.querySelector(`[data-testid="${focused}"]`);
  (retained || focus)?.focus?.({preventScroll:true});
  panel.scrollTop=_currentLessonId?0:list.top;
}

function renderLessonList(userLevel) {
  const tree = buildLessonTree();
  let html = '<div class="lesson-panel-list">';

  const levelGroups = [
    { level: 0, label: t('relation.lessons.level_initiation'), maxLevel: 0 },
    { level: 1, label: t('relation.lessons.level_intermediate'), maxLevel: 1 },
    { level: 10, label: t('relation.lessons.level_advanced'), maxLevel: 10 }
  ];

  levelGroups.forEach(group => {
    const prevMax = group.maxLevel === 0 ? -1 : (group.maxLevel === 1 ? 0 : 1);
    const groupNodes = tree.filter(n => (n.level || 0) <= group.maxLevel && (n.level || 0) > prevMax);
    if (groupNodes.length === 0) {
      const matchingNodes = findNodesByLevel(tree, group.maxLevel);
      if (matchingNodes.length > 0) {
        html += renderGroupSection(group, matchingNodes, userLevel);
      }
    } else {
      html += renderGroupSection(group, groupNodes, userLevel);
    }
  });

  html += '</div>';
  return html;
}

function findNodesByLevel(tree, level) {
  const result = [];
  const walk = (nodes) => {
    nodes.forEach(n => {
      if (Number(n.level || 0) === Number(level)) result.push(n);
      if (n.children) walk(n.children);
    });
  };
  walk(tree);
  return result;
}

function renderGroupSection(group, nodes, userLevel) {
  const locked = userLevel < group.level;
  let html = '<div class="lesson-group' + (locked ? ' locked' : '') + '" data-level="' + group.level + '">';

  html += '<div class="lesson-group-items">';
  nodes.forEach(node => {
    html += renderNodeItem(node, 0, locked);
  });
  html += '</div>';

  html += '</div>';
  return html;
}

function renderNodeItem(node, depth, locked) {
  const isLeaf = !node.children || node.children.length === 0;
  const indent = depth * 16;
  let classes = 'lesson-item' + (isLeaf ? ' leaf' : ' group-node');
  if (locked && isLeaf) classes += ' locked';
  let html = '<div class="' + classes + '" data-lesson-id="' + node.id + '" style="padding-left:' + (8 + indent) + 'px;" data-testid="lesson-item-' + node.id + '">';

  if (isLeaf) {
    if (locked) {
      html += '<span class="lesson-item-lock">🔒</span>';
      html += '<span class="lesson-item-label">' + node.topic + '</span>';
      html += '<span class="lesson-item-points">' + node.points + ' ' + t('relation.lessons.points_unit') + '</span>';
    } else {
      const statusIcon = getStatusIcon(node.id);
      html += '<span class="lesson-status-icon">' + statusIcon + '</span>';
      html += '<span class="lesson-item-label">' + node.topic + '</span>';
      const completedDate = getLessonCompletionDate(node.id);
      if (completedDate) {
        html += '<span class="lesson-item-date" data-testid="lesson-date-' + node.id + '">' + tf('relation.lessons.completed_on', { date: completedDate }) + '</span>';
      }
      html += '<span class="lesson-item-points">' + node.points + ' ' + t('relation.lessons.points_unit') + '</span>';
    }
  } else {
    const totalPts = getTotalPoints(node);
    const leafCount = getLeafCount(node);
    html += '<span class="lesson-group-toggle">▶</span>';
    html += '<span class="lesson-item-label">' + node.topic + '</span>';
    html += '<span class="lesson-item-meta">#' + leafCount + ' · ' + totalPts + ' ' + t('relation.lessons.points_unit') + '</span>';
  }

  html += '</div>';

  if (!isLeaf) {
    html += '<div class="lesson-children collapsed">';
    node.children.forEach(child => {
      html += renderNodeItem(child, depth + 1, locked);
    });
    html += '</div>';
  }

  return html;
}

function renderLessonDetail(st) {
  const lessons = getLessons();
  const cols = getLessonColumns();
  const idIdx = cols['ID'];
  const topicIdx = cols['Topic'];
  const summaryIdx = cols['Summary'];
  const pointsIdx = cols['Points'];
  const levelIdx = cols['Level'];

  const lessonItem = lessons.find(l => String(l[idIdx]) === String(_currentLessonId));
  if (!lessonItem) return '<div class="lesson-detail-empty">Lesson not found</div>';

  const topic = getI18nValue(lessonItem[topicIdx]);
  const summary = getI18nValue(lessonItem[summaryIdx]);
  const points = lessonItem[pointsIdx] || 0;
  const lessonLevel = parseInt(lessonItem[levelIdx]) || 0;
  const userLevel = currentProgress().level;
  const isLessonLocked = userLevel < lessonLevel;

  const actions = getActionsForLesson(_currentLessonId);
  const completedActions = replay || getCompletedActions();
  const actionCols = getActionColumns();
  const actionIdIdx = actionCols['ID'];
  const contextIdx = actionCols['Context'];
  let html = '<div class="lesson-detail">';
  html += '<div class="lesson-detail-nav">';
  html += `<button class="lesson-back-btn" data-testid="lesson-back">← ${t('relation.lessons.back')}</button><button class="lesson-panel-close" data-testid="lesson-panel-close">${t('relation.lessons.exit')}</button>`;
  html += '</div>';
  html += '<div class="lesson-detail-header">';
  html += '<h4>' + topic + '</h4>';
  html += '<span class="lesson-detail-points">' + tf('relation.lessons.points_value', { points: points }) + '</span>';
  const detailCompletedDate = getLessonCompletionDate(_currentLessonId);
  if (detailCompletedDate) {
    html += '<span class="lesson-detail-date" data-testid="lesson-detail-date">' + tf('relation.lessons.completed_on', { date: detailCompletedDate }) + '</span>';
  }
  html += '</div>';

  if (summary) {
    html += '<div class="lesson-detail-summary">' + summary + '</div>';
  }

  const index = actions.findIndex((a) => !completedActions[actionKey(_currentLessonId,a[actionIdIdx])]);
  if (index >= 0 && !isLessonLocked) {
    const row = actions[index],
      guide = row[actionCols.Guide];
    const expected = guide?.expected;
    html += `<section class="lesson-guide">
        <strong>${t('relation.lessons.goal')} · ${t('relation.lessons.step')} ${index + 1}/${actions.length}</strong>
        <p>${getI18nValue(row[contextIdx])}</p>
        <div>${t('relation.lessons.expected')}: <b>${expected ? t(expected) : topic}</b></div>
        <div class="lesson-tools">
          <button class="lesson-show-me-btn" data-action-idx="${index}" data-testid="show-me-${row[actionIdIdx]}">${t('relation.lessons.show')}</button>
          <button class="lesson-try" data-testid="lesson-try">${t('relation.lessons.try')}</button>
          <button class="lesson-cancel" hidden>${t('relation.common.cancel')}</button>
          <button class="lesson-repose" data-testid="lesson-reset-exercise">${t('relation.lessons.reset_exercise')}</button>
        </div><div class="lesson-status" role="status"></div>
      </section><section class="lesson-practice" hidden></section>`;
  }

  let hasAnyCompleted = false;
  if (actions.length > 0) {
    html += '<div class="lesson-actions-list">';
    let firstIncompleteFound = false;
    actions.forEach((action, idx) => {
      const actionId = action[actionIdIdx];
      const context = getI18nValue(action[contextIdx]);
      const key = actionKey(_currentLessonId, actionId);
      const isCompleted = !isLessonLocked && !!completedActions[key];
      if (isCompleted) hasAnyCompleted = true;
      const isCurrent = !isLessonLocked && !firstIncompleteFound && !isCompleted;
      const isLocked = isLessonLocked || (!isCompleted && !isCurrent);
      if (isCurrent) {
        firstIncompleteFound = true;
        _currentActionIdx = idx;
      }

      html += '<div class="lesson-action-item' + (isCompleted ? ' completed' : '') + (isCurrent ? ' current' : '') + (isLocked ? ' locked' : '') + '" data-action-idx="' + idx + '" data-action-id="' + actionId + '">';
      html += '<span class="lesson-action-num">' + (idx + 1) + '.</span>';
      if (isCompleted) {
        html += '<span class="lesson-action-status">✓</span>';
      } else if (isLocked) {
        html += '<span class="lesson-action-status">🔒</span>';
      } else {
        html += '<span class="lesson-action-status">○</span>';
      }
      html += '<span class="lesson-action-context">' + context + '</span>';
      html += '</div>';
    });
    html += '</div>';
  }

  html += '<div class="lesson-detail-footer">';
  if (hasAnyCompleted) {
    html += '<button class="lesson-restart-btn" data-testid="lesson-restart">' + t('relation.lessons.restart_lesson') + '</button>';
  }
  html += '<button class="lesson-feedback-btn" data-testid="lesson-feedback">💬 ' + t('relation.feedback.give_feedback') + '</button>';
  html += '</div>';

  html += '</div>';
  return html;
}

function attachPanelEvents(panel, st) {
  panel.querySelector('.lesson-panel-close')?.addEventListener('click', closeLessonPanel);

  panel.querySelector('.lesson-reset-btn')?.addEventListener('click', () => {
    const confirmMsg = t('relation.lessons.reset_progress_confirm');
    const doReset = () => resetMyProgress(panel, st);
    if (_deps.showConfirmDialog) {
      _deps.showConfirmDialog(confirmMsg, doReset, {
        confirmText: t('relation.lessons.reset_progress'),
        cancelText: t('relation.feedback.cancel'),
        type: 'danger'
      });
    } else if (window.confirm(confirmMsg)) {
      doReset();
    }
  });

  panel.querySelectorAll('.lesson-item').forEach((item) => {
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.onkeydown = (e) => {
      if (['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        item.click();
      }
    };
  });
  panel.querySelectorAll('.lesson-item.leaf').forEach((item) => {
    item.addEventListener('click', () => {
      if (!canOpen(item.dataset.lessonId)) return;
      disarmMilestone();
      item.focus({ preventScroll: true });
      _currentLessonId = item.dataset.lessonId;
      _currentActionIdx = 0;
      renderPanelContent(panel, st);
    });
  });

  panel.querySelectorAll('.lesson-item.group-node').forEach((item) => {
    const key = item.dataset.lessonId;
    const apply = (open) => {
      item.nextElementSibling.classList.toggle('collapsed', !open);
      item.setAttribute('aria-expanded', String(open));
      item.querySelector('.lesson-group-toggle').textContent = open ? '▼' : '▶';
    };
    apply(
      list.expanded.get(key) ??
        (item.parentElement.classList.contains('lesson-group-items') &&
          Number(item.closest('.lesson-group').dataset.level) === currentProgress().level),
    );
    item.onclick = () => {
      const open = item.getAttribute('aria-expanded') !== 'true';
      list.expanded.set(key, open);
      apply(open);
      item.focus({ preventScroll: true });
    };
  });
  panel.querySelector('.lesson-back-btn')?.addEventListener('click', () => {
    leaveExercise();
    _currentLessonId = null;
    _currentActionIdx = 0;
    renderPanelContent(panel, st);
  });
  wirePractice(panel, st);

  panel.querySelector('.lesson-restart-btn')?.addEventListener('click', () => {
    leaveExercise();
    replay = {};
    _currentActionIdx = 0;
    renderPanelContent(panel, st);
  });

  panel.querySelector('.lesson-feedback-btn')?.addEventListener('click', () => {
    if (_deps.showFeedbackDialog) {
      const lessons = getLessons();
      const cols = getLessonColumns();
      const lessonItem = lessons.find(l => String(l[cols['ID']]) === String(_currentLessonId));
      const topic = lessonItem ? getI18nValue(lessonItem[cols['Topic']]) : '';
      _deps.showFeedbackDialog('Lesson: ' + topic, st);
    }
  });
}

export function shouldShowLessonIcon() {
  return !currentProgress().complete;
}

export function completeActionFlow(actionId, lessonId, st) {
  if (!markActionCompleted(actionId, lessonId, false)) return;
  disarmMilestone();

  var actionUserEntity = getActionUserEntity();
  if (actionUserEntity) {
    var items = actionUserEntity.items || [];
    var now = new Date().toISOString();
    var username = getUsername();
    var existingAction = items.find(function(row) {
      var uname = row[1];
      var actionVal = row[2];
      if (uname !== username) return false;
      if (actionVal && typeof actionVal === 'object' && actionVal.items) {
        return actionVal.items.some(function(ref) { return String(getAssociationForeignKey(ref, actionVal)) === String(actionId); });
      }
      return false;
    });
    if (!existingAction) {
      var newId = String(-(items.length + 1));
      var actionRef = {
        pot: 'relation', guid: '', name: '',
        columns: { id: 'id', entity: 'string', foreign_key: 'string' },
        rel_options: { editable: false },
        items: [['-1', 'interface_class_action', String(actionId)]]
      };
      items.push([newId, username, actionRef, now, true, now]);
      actionUserEntity.items = items;
    }
  }

  var classUserEntity = getClassUserEntity();
  if (classUserEntity) {
    var cuItems = classUserEntity.items || [];
    var cuUsername = getUsername();
    var cuNow = new Date().toISOString();
    var existing = cuItems.find(function(row) {
      var uname = row[1];
      var classVal = row[2];
      if (uname !== cuUsername) return false;
      if (classVal && typeof classVal === 'object' && classVal.items) {
        return classVal.items.some(function(ref) { return String(getAssociationForeignKey(ref, classVal)) === String(lessonId); });
      }
      return false;
    });
    if (!existing) {
      var cuNewId = String(-(cuItems.length + 1));
      var classRef = {
        pot: 'relation', guid: '', name: '',
        columns: { id: 'id', entity: 'string', foreign_key: 'string' },
        rel_options: { editable: false },
        items: [['-1', 'interface_class', String(lessonId)]]
      };
      cuItems.push([cuNewId, cuUsername, classRef, cuNow, false, '']);
      classUserEntity.items = cuItems;
    }
  }

  var actions = getActionsForLesson(lessonId);
  var completedActions = getCompletedActions();
  var actionCols = getActionColumns();
  var actionIdIdx = actionCols['ID'];
  var allDone = actions.length > 0 && actions.every(function(a) { return !!completedActions[actionKey(lessonId, a[actionIdIdx])]; });

  if (!allDone || getCompletedLessons()[lessonId]) pushProgressToServer();
  if (allDone) {
    var lessons = getLessons();
    var lessonCols = getLessonColumns();
    var pointsIdx = lessonCols['Points'];
    var lessonItem = lessons.find(function(l) { return String(l[lessonCols['ID']]) === String(lessonId); });
    var pts = lessonItem ? (lessonItem[pointsIdx] || 0) : 0;

    if (!getCompletedLessons()[lessonId]) {
      markLessonCompleted(lessonId, pts);

      if (classUserEntity) {
        var cuItems2 = classUserEntity.items || [];
        var cuUser = getUsername();
        var cuRow = cuItems2.find(function(row) {
          var classVal = row[2];
          if (row[1] !== cuUser) return false;
          if (classVal && typeof classVal === 'object' && classVal.items) {
            return classVal.items.some(function(ref) { return String(getAssociationForeignKey(ref, classVal)) === String(lessonId); });
          }
          return false;
        });
        if (cuRow) {
          cuRow[4] = true;
          cuRow[5] = new Date().toISOString();
        }
      }

      if (_deps.showToast) {
        _deps.showToast(tf('relation.lessons.points_credited', { points: pts }), 'success', 4000);
      }
    }
  }

  openLessonPanelOnLesson(lessonId, st);
}
