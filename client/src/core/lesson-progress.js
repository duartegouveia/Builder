import { isSheetLesson } from '../lessons/sheet-catalog.js';
import { INTERFACE_CLASS_JSON, INTERFACE_CLASS_ACTION_JSON } from '../entities_as_json.js';
import { getAssociationForeignKey } from './associations.js';

export const SCHEMA_VERSION = 3;
export const actionKey = (lesson, action) => `${lesson}:${action}`;
const levels = [0, 1, 10];
const collisions = {
  '-126': [['9', '-126'], ['18', '-129']],
  '-200': [['10', '-200'], ['15', '-130']]
};

function reference(cell) {
  return cell?.items ? getAssociationForeignKey(cell.items[0], cell) : cell;
}

function records(entity) {
  const names = entity.columns && !Array.isArray(entity.columns) ? Object.keys(entity.columns)
    : entity.atts.map(att => typeof att === 'string' ? att : att.name || Object.keys(att)[0]);
  return entity.items.map(row => Object.fromEntries(names.map((key, i) => [key, row[i]])));
}

export function lessonCatalog(classes = INTERFACE_CLASS_JSON, actions = INTERFACE_CLASS_ACTION_JSON, profile = 'all') {
  const rows = records(classes);
  const parents = new Set(rows.map(row => String(reference(row.parent))));
  const leaves = rows.filter(row => !parents.has(String(row.ID)) && row.Published !== false)
    .filter(row => profile === 'all' || isSheetLesson(row.ID) === (profile === 'training'))
    .map(row => ({ id: String(row.ID), level: Number(row.Level || 0), points: Number(row.Points || 0), actions: [] }));
  const byId = new Map(leaves.map(l => [l.id, l]));
  const owners = new Map();
  for (const row of records(actions)) {
    const lesson = byId.get(String(reference(row.Class)));
    if (!lesson) continue;
    const id = String(row.ID);
    lesson.actions.push(id);
    owners.set(id, owners.has(id) ? null : lesson.id);
  }
  return { leaves, byId, owners };
}

const published = lessonCatalog();

// Smallest multiple of 10 strictly greater than 60% of the available points
// (clamped to available so tiny synthetic catalogues remain unlockable).
const unlockThreshold = (available) =>
  available > 0 ? Math.min(available, (Math.floor((available * 3) / 50) + 1) * 10) : 0;

export function progression({ score = 0, completedLessons = {}, maxLevel = 0 } = {}, catalog = published) {
  const totals = { 0: 0, 1: 0, 10: 0 };
  let count = 0, earned = 0;
  for (const { id, points, level } of catalog.leaves) {
    totals[level] += points;
    if (completedLessons[id]) {
      count++;
      earned += points;
    }
  }
  // A historical balance is a floor, never an extra award on top of the union.
  score = Math.max(earned, Number.isFinite(score) ? score : 0);
  const thresholds = {
    0: 0,
    1: unlockThreshold(totals[0]),
    10: unlockThreshold(totals[0] + totals[1]),
  };
  const total = totals[0] + totals[1] + totals[10];
  const level = levels.reduce((best, n) => totals[n] && score >= thresholds[n] ? Math.max(best, n) : best,
    levels.includes(maxLevel) ? maxLevel : 0);
  const next = levels.find(n => n > level && totals[n]);
  const complete = count > 0 && count === catalog.leaves.length;
  const target = next ? thresholds[next] : total;
  const remaining = Math.max(0, target - score);
  // A surplus balance cannot fill the course bar while lessons are missing.
  const percent = complete ? 100 : target ? Math.min(99, Math.floor(score * 100 / target)) : 0;
  return { totals, thresholds, total, score, level, next, count, complete, target, remaining, percent };
}

const map = value => value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};

// Always migrate each source independently. A completion from a later sync is
// not evidence about a timestamp from the other device.
export function migrateProgress(data = {}, catalog = published) {
  const completedLessons = map(data.completedLessons);
  const completedActions = map(data.completedActions);
  const ambiguousActions = map(data.ambiguousActions);
  if (!(data.version >= SCHEMA_VERSION)) {
    for (const [id, stamp] of Object.entries(completedActions)) {
      if (Object.hasOwn(collisions, id)) {
        delete completedActions[id];
        const proven = collisions[id].filter(([lesson]) => completedLessons[lesson]?.date);
        if (!proven.length) ambiguousActions[id] = stamp;
        for (const [lesson, action] of proven) completedActions[actionKey(lesson, action)] ??= stamp;
      } else {
        const owner = catalog.owners.get(id);
        if (!owner) continue; // unknown historical keys are inert
        delete completedActions[id];
        completedActions[actionKey(owner, id)] ??= stamp;
      }
    }
  }
  const { score, level } = progression({ ...data, completedLessons }, catalog);
  return { version: SCHEMA_VERSION, score, maxLevel: level, completedLessons, completedActions, ambiguousActions };
}

export function mergeProgress(current, incoming, catalog = published) {
  const a = migrateProgress(current, catalog);
  const b = migrateProgress(incoming, catalog);
  const merged = migrateProgress({
    version: SCHEMA_VERSION,
    score: Math.max(a.score, b.score), maxLevel: Math.max(a.maxLevel, b.maxLevel),
    completedLessons: { ...b.completedLessons, ...a.completedLessons },
    completedActions: { ...b.completedActions, ...a.completedActions },
    ambiguousActions: { ...b.ambiguousActions, ...a.ambiguousActions }
  }, catalog);

  // Devices may have recorded complementary steps, or a last action may
  // have reached storage just before its lesson credit was written.
  for (const { id, actions, points, level } of catalog.leaves) {
    if (merged.completedLessons[id] || !actions.length || level > merged.maxLevel) continue;
    const dates = actions.map(action => merged.completedActions[actionKey(id, action)]);
    if (!dates.every(Boolean)) continue;
    merged.completedLessons[id] = { date: dates.sort().at(-1), points };
    merged.score += points;
  }
  return migrateProgress(merged, catalog);
}
