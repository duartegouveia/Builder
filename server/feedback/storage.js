/**
 * @file server/feedback/storage.js — Durable (Postgres/Drizzle) store for
 * user feedback.
 *
 * Kept isolated (like server/decks/, server/progress/ and server/sync/) so the
 * persistence backend only ever touches this folder. Each feedback item is one
 * row in the `feedback` table (shared/schema.js) with a server-assigned
 * auto-increment id, a lifecycle `state`, and the original captured fields
 * (username, type, content, context, dateTime). Bug reports and feature
 * requests now survive a server restart/redeploy instead of being lost from
 * memory.
 */

import { eq } from "drizzle-orm";
import { db } from "../db.js";
import { feedback } from "../../shared/schema.js";

const FEEDBACK_TYPES = ['error', 'display_issue', 'malfunction', 'improvement', 'praise'];
const FEEDBACK_STATES = ['new', 'triaged', 'resolved', 'dismissed'];

/**
 * Stores a feedback item and returns the persisted record.
 * @param {{username?:string,type?:string,content?:string,context?:string,dateTime?:string}} input
 * @returns {Promise<object>} the stored feedback record
 */
export async function addFeedback(input) {
  const item = input || {};
  const content = typeof item.content === 'string' ? item.content.trim() : '';
  if (!content) {
    throw new Error('content is required');
  }
  const type = FEEDBACK_TYPES.includes(item.type) ? item.type : 'improvement';
  const values = {
    username: typeof item.username === 'string' ? item.username : '',
    type: type,
    content: content,
    context: typeof item.context === 'string' ? item.context : '',
    dateTime: typeof item.dateTime === 'string' && item.dateTime ? item.dateTime : new Date().toISOString(),
    state: 'new',
    receivedAt: new Date().toISOString()
  };
  const rows = await db.insert(feedback).values(values).returning();
  return rows[0];
}

/**
 * Lists feedback items, newest first, with optional filters.
 * @param {{type?:string,state?:string,context?:string}} [filters]
 * @returns {Promise<object[]>}
 */
export async function listFeedback(filters) {
  const f = filters || {};
  let out = await db.select().from(feedback);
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
 * @returns {Promise<object|null>} the updated record, or null when not found
 */
export async function updateFeedbackState(id, state) {
  if (!FEEDBACK_STATES.includes(state)) {
    throw new Error('invalid state');
  }
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  const rows = await db
    .update(feedback)
    .set({ state: state, updatedAt: new Date().toISOString() })
    .where(eq(feedback.id, numericId))
    .returning();
  return rows[0] || null;
}

/**
 * Returns aggregate counts by type and by state.
 * @returns {Promise<{total:number, byType:object, byState:object}>}
 */
export async function getFeedbackSummary() {
  const items = await db.select().from(feedback);
  const byType = {};
  const byState = {};
  for (const it of items) {
    byType[it.type] = (byType[it.type] || 0) + 1;
    byState[it.state] = (byState[it.state] || 0) + 1;
  }
  return { total: items.length, byType, byState };
}

/**
 * Test/debug helper: wipes all feedback state. Refused in production.
 */
export async function resetFeedbackStorage() {
  if (process.env.NODE_ENV === 'production') return;
  await db.delete(feedback);
}

export { FEEDBACK_TYPES, FEEDBACK_STATES };
