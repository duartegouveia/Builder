/**
 * Tests for the printed-form page-assignment math in
 * client/src/ui/row-operations.js (Paper Form, Task #315):
 *
 *   assignPaperFormPages(heights, budget) returns the 0-based page index each
 *   block belongs to. A block taller than one page ("overflow") spans several
 *   physical sheets and only partially fills its final one; the following block
 *   must continue on that same sheet instead of being pushed onto a brand-new
 *   page, so the partially-filled sheet of a tall section is not left blank.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { assignPaperFormPages } from '../client/src/ui/row-operations.js';

const BUDGET = 100;

test('blocks that fit pack onto a single page', () => {
  assert.deepEqual(assignPaperFormPages([30, 30, 30], BUDGET), [0, 0, 0]);
});

test('a block that does not fit the remaining space starts a new page', () => {
  // 60 + 60 = 120 > 100, so the second block moves to page 1.
  assert.deepEqual(assignPaperFormPages([60, 60, 30], BUDGET), [0, 1, 1]);
});

test('a normal block whole-fits and is never split across pages', () => {
  // 90 fills most of page 0; 20 would overflow, so it gets its own new page.
  assert.deepEqual(assignPaperFormPages([90, 20], BUDGET), [0, 1]);
});

test('an overflow block lets the following block continue on the same page', () => {
  // 250 spans pages: it starts on page 0 and its final sheet is ~50% full
  // (250 % 100 = 50). The next 30-tall block fits in that leftover, so it stays
  // on the SAME page block (page 0) rather than wasting the partial sheet.
  assert.deepEqual(assignPaperFormPages([250, 30], BUDGET), [0, 0]);
});

test('an overflow block preceded by content starts a fresh page', () => {
  // 40 lands on page 0; the 250 overflow block cannot fit the remaining 60, so
  // it begins a fresh page (1) — its heading is never orphaned at the bottom of
  // page 0. The trailing 40 continues after the overflow on the same page (1).
  assert.deepEqual(assignPaperFormPages([40, 250, 40], BUDGET), [0, 1, 1]);
});

test('continuation after an overflow respects the carried-over fill', () => {
  // 250 % 100 = 50 used on the overflow's final sheet. A following 70-tall block
  // would push past the budget (50 + 70 = 120 > 100), so it moves to a new page.
  assert.deepEqual(assignPaperFormPages([250, 70], BUDGET), [0, 1]);
});

test('an exact-multiple overflow leaves a fresh sheet for the next block', () => {
  // 200 % 100 = 0, so the next block starts fresh within the same flow.
  assert.deepEqual(assignPaperFormPages([200, 30], BUDGET), [0, 0]);
});

test('empty input yields no pages', () => {
  assert.deepEqual(assignPaperFormPages([], BUDGET), []);
});
