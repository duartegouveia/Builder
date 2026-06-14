/**
 * Tests for pointing the user at the exact offending cell(s) in the import
 * review — client/src/data/import.js collectFailureMessages(). The review list
 * flags each failing input and shows every failing reason next to its field
 * instead of one combined line; row-level failures (no single field) and
 * match/unknown failures fall back to a row-head reason.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { registerGlobalsTeardown } from './helpers/test-isolation.js';

registerGlobalsTeardown();
globalThis.window = globalThis.window || {};

import { collectFailureMessages } from '../client/src/data/import.js';

test('validation errors are grouped per destination column', () => {
  const failure = {
    reason: 'validation_error',
    errors: [
      { field: 'name', message: 'Name is required' },
      { field: 'total', message: 'Total must be positive' },
      { field: 'name', message: 'Name is too short' },
    ],
  };
  const { byCol, rowLevel } = collectFailureMessages(failure, () => 'fallback');
  assert.deepEqual(byCol.get('name'), ['Name is required', 'Name is too short']);
  assert.deepEqual(byCol.get('total'), ['Total must be positive']);
  assert.equal(rowLevel.length, 0);
});

test('field-less errors (e.g. candidate-key) land in the row-level bucket', () => {
  const failure = {
    reason: 'validation_error',
    errors: [
      { field: 'email', message: 'Bad email' },
      { field: null, message: 'Duplicate composite key (a, b)' },
    ],
  };
  const { byCol, rowLevel } = collectFailureMessages(failure, () => 'fallback');
  assert.deepEqual(byCol.get('email'), ['Bad email']);
  assert.deepEqual(rowLevel, ['Duplicate composite key (a, b)']);
});

test('conversion errors flag the offending column with the friendly reason', () => {
  const failure = { reason: 'conversion_error', detail: 'total', column: 'total' };
  const { byCol, rowLevel } = collectFailureMessages(failure, (f) => `Could not convert ${f.column}`);
  assert.deepEqual(byCol.get('total'), ['Could not convert total']);
  assert.equal(rowLevel.length, 0);
});

test('validation errors without a per-field error list flag the failure column', () => {
  // The live import flow records validation failures as { reason, detail, column }
  // (no granular `errors` array). The offending column must still be flagged so
  // its input is highlighted in the review editor.
  const failure = { reason: 'validation_error', detail: 'Name is required', column: 'name' };
  const { byCol, rowLevel } = collectFailureMessages(failure, (f) => `Invalid ${f.column}`);
  assert.deepEqual(byCol.get('name'), ['Invalid name']);
  assert.equal(rowLevel.length, 0);
});

test('validation failures with no attributable column fall back to row-level', () => {
  const failure = { reason: 'validation_error', detail: 'Duplicate composite key', column: '' };
  const { byCol } = collectFailureMessages(failure, (f) => f.detail);
  assert.equal(byCol.size, 0);
});

test('reasonless failures (match/unknown) produce no per-field messages', () => {
  const failure = { reason: 'no_match' };
  const { byCol, rowLevel } = collectFailureMessages(failure, () => 'No matching record');
  assert.equal(byCol.size, 0);
  assert.equal(rowLevel.length, 0);
});
