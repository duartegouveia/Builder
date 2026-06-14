/**
 * Cross-file test isolation helpers.
 *
 * node's per-file process isolation (the default for `node --test`) normally
 * hides the fact that many test files mutate shared globals (`globalThis.window`,
 * `globalThis.t`, jsdom's `document`/`navigator`, timer stubs, …) at module
 * top-level and never clean up. The moment isolation is turned off, or two test
 * files are imported into a single process, that leakage makes results
 * order-dependent.
 *
 * `registerGlobalsTeardown()` snapshots the current value of a broad set of
 * globals and restores them after the calling file's tests finish, so each file
 * leaves the global namespace exactly as it found it. Call it ONCE, as the very
 * first top-level statement of a test file — before any global is mutated — so
 * the snapshot captures the pristine pre-file state.
 */

import { after } from 'node:test';

/**
 * The globals that test files are known to stub. Restoring this whole set (even
 * keys a given file never touches) is safe: untouched keys snapshot and restore
 * to the same value, a harmless no-op.
 */
const DEFAULT_KEYS = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  't',
  'tf',
  'Event',
  'CustomEvent',
  'Node',
  'HTMLElement',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'confirm',
  'alert',
  'fetch',
  'FileReader',
  'Blob',
  'URL',
  'setInterval',
  'clearInterval',
  'MutationObserver',
  'DOMParser',
  'matchMedia',
];

/**
 * Snapshot the current values of the given globals and restore them (or delete
 * them, if they did not exist before) once the calling file's tests complete.
 *
 * @param {string[]} [extraKeys] - Additional global keys to snapshot/restore on
 *   top of the default set (for any global not already covered).
 */
export function snapshotGlobals(extraKeys = []) {
  const keys = [...new Set([...DEFAULT_KEYS, ...extraKeys])];
  return keys.map((k) => ({
    k,
    had: Object.prototype.hasOwnProperty.call(globalThis, k),
    val: globalThis[k],
  }));
}

function restoreSnapshot(snapshot) {
  for (const { k, had, val } of snapshot) {
    if (had) {
      globalThis[k] = val;
    } else {
      try {
        delete globalThis[k];
      } catch {
        globalThis[k] = undefined;
      }
    }
  }
}

/**
 * Register an `after()` hook that restores a previously-captured snapshot.
 *
 * The hook first yields a macrotask so any orphaned `setTimeout(0)` /
 * `requestAnimationFrame` callbacks a test scheduled but did not await fire
 * while the stubbed globals are still in place. Restoring before they run would
 * turn those harmless deferred callbacks into `window is not defined` crashes.
 *
 * @param {ReturnType<typeof snapshotGlobals>} snapshot
 */
export function restoreGlobalsAfter(snapshot) {
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    restoreSnapshot(snapshot);
  });
}

export function registerGlobalsTeardown(extraKeys = []) {
  restoreGlobalsAfter(snapshotGlobals(extraKeys));
}
