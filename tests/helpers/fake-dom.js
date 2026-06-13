/**
 * Minimal DOM doubles for exercising the lesson milestone detector in Node.
 *
 * The detector predicates only ever touch a tiny slice of the DOM:
 *   - e.target.closest(sel)  → ancestor lookup
 *   - e.target.matches(sel)  → self match
 *   - e.target.value         → for nonEmptyValue
 *   - document.querySelector(sel) → for `requires`
 * so we model exactly that and nothing more.
 */

/**
 * Builds a fake event.
 * @param {string} type - DOM event type (e.g. 'click', 'keydown', 'mouseover').
 * @param {object} opts
 * @param {string[]} [opts.matches]  - selectors that e.target.matches() returns true for.
 * @param {object}   [opts.closest]  - map selector → element returned by e.target.closest().
 *                                      A truthy value means "found"; use a stub element object.
 * @param {*}        [opts.value]    - e.target.value (for nonEmptyValue milestones).
 * @param {boolean}  [opts.shiftKey] - modifier flag (sort multi).
 * @param {string}   [opts.key]      - keyboard key (for keydown milestones).
 */
export function makeEvent(type, opts = {}) {
  const matches = opts.matches || [];
  const closestMap = opts.closest || {};
  return {
    type,
    shiftKey: !!opts.shiftKey,
    key: opts.key,
    target: {
      value: opts.value,
      matches(sel) { return matches.indexOf(sel) !== -1; },
      closest(sel) {
        return Object.prototype.hasOwnProperty.call(closestMap, sel) ? closestMap[sel] : null;
      }
    }
  };
}

/**
 * Installs a global `window`/`document` whose `querySelector` reports the given
 * selectors as present. Returns a control object to mutate the present set and
 * restore the previous globals.
 */
export function installFakeDocument(presentSelectors = []) {
  const present = new Set(presentSelectors);
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;

  globalThis.window = globalThis.window || {};
  globalThis.document = {
    querySelector(sel) { return present.has(sel) ? { _stub: sel } : null; }
  };

  return {
    setPresent(sel) { present.add(sel); },
    clear() { present.clear(); },
    restore() {
      globalThis.window = prevWindow;
      globalThis.document = prevDocument;
    }
  };
}

/** A simple stub element usable as a `closest` hit. */
export const STUB_EL = { _stub: true };
