/**
 * @file server/feedback/storage.js — In-memory store for user feedback.
 *
 * Kept isolated (like server/sync/) so a future Drizzle/Postgres swap only
 * needs to touch this folder. Holds an append-only list of feedback items,
 * each with a server-assigned id, a lifecycle `state`, and the original
 * captured fields (username, type, content, context, dateTime).
 */

const FEEDBACK_TYPES = ['error', 'display_issue', 'malfunction', 'improvement', 'praise'];
const FEEDBACK_STATES = ['new', 'triaged', 'resolved', 'dismissed'];

let _items = [];
let _seq = 1;

function nextId() {
  return _seq++;
}

/**
 * Stores a feedback item and returns the persisted record.
 * @param {{username?:string,type?:string,content?:string,context?:string,dateTime?:string}} input
 * @returns {object} the stored feedback record
 */
export function addFeedback(input) {
  const item = input || {};
  const content = typeof item.content === 'string' ? item.content.trim() : '';
  if (!content) {
    throw new Error('content is required');
  }
  const type = FEEDBACK_TYPES.includes(item.type) ? item.type : 'improvement';
  const record = {
    id: nextId(),
    username: typeof item.username === 'string' ? item.username : '',
    type: type,
    content: content,
    context: typeof item.context === 'string' ? item.context : '',
    dateTime: typeof item.dateTime === 'string' && item.dateTime ? item.dateTime : new Date().toISOString(),
    state: 'new',
    receivedAt: new Date().toISOString()
  };
  _items.push(record);
  return record;
}

/**
 * Lists feedback items, newest first, with optional filters.
 * @param {{type?:string,state?:string,context?:string}} [filters]
 * @returns {object[]}
 */
export function listFeedback(filters) {
  const f = filters || {};
  let out = _items.slice();
  if (f.type) out = out.filter(it => it.type === f.type);
  if (f.state) out = out.filter(it => it.state === f.state);
  if (f.context) {
    const needle = String(f.context).toLowerCase();
    out = out.filter(it => (it.context || '').toLowerCase().includes(needle));
  }
  out.sort((a, b) => (b.id - a.id));
  return out;
}

/**
 * Updates the lifecycle state of a feedback item.
 * @param {number|string} id
 * @param {string} state
 * @returns {object|null} the updated record, or null when not found
 */
export function updateFeedbackState(id, state) {
  if (!FEEDBACK_STATES.includes(state)) {
    throw new Error('invalid state');
  }
  const target = _items.find(it => String(it.id) === String(id));
  if (!target) return null;
  target.state = state;
  target.updatedAt = new Date().toISOString();
  return target;
}

/**
 * Returns aggregate counts by type and by state.
 * @returns {{total:number, byType:object, byState:object}}
 */
export function getFeedbackSummary() {
  const byType = {};
  const byState = {};
  for (const it of _items) {
    byType[it.type] = (byType[it.type] || 0) + 1;
    byState[it.state] = (byState[it.state] || 0) + 1;
  }
  return { total: _items.length, byType, byState };
}

/**
 * Test/debug helper: wipes all feedback state.
 */
export function resetFeedbackStorage() {
  _items = [];
  _seq = 1;
}

export { FEEDBACK_TYPES, FEEDBACK_STATES };
