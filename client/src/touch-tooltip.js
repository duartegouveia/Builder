/**
 * @file touch-tooltip.js
 * @description Touch-friendly tooltip system for mobile/tablet accessibility.
 *
 * Implements a long-press-to-reveal tooltip mechanism for touch devices, replacing
 * the native `title` attribute hover behavior which is unavailable on touchscreens.
 *
 * Pattern: IIFE module with document-level event delegation. All state is kept in
 * closure-scoped variables. No exports — this is a side-effect-only script.
 *
 * Flow:
 * 1. On `touchstart`, finds the nearest ancestor with a `title` attribute.
 * 2. Starts a 600ms long-press timer.
 * 3. If the user holds without moving beyond a 10px threshold, displays a positioned
 *    tooltip div and temporarily removes the `title` attribute (to prevent native
 *    tooltip flash on some browsers).
 * 4. Tooltip auto-dismisses after 4 seconds, or on scroll/resize/next touch.
 * 5. After a long-press triggers, the subsequent `click` event is suppressed to
 *    prevent accidental activation of the element underneath.
 *
 * Also detects touch capability and adds a `touch-device` CSS class to `<html>`,
 * updating dynamically when the pointer type changes (e.g., stylus dock/undock).
 *
 * Issues/observations:
 * - The `click` suppression listener uses `{ capture: true }` and calls
 *   `e.preventDefault()` + `e.stopPropagation()`, which correctly prevents the
 *   click from reaching the target element.
 * - The `suppressClick` flag is cleared after a 100ms timeout on `touchend`, but
 *   also cleared inside the `click` handler. The 100ms delay is a guard against
 *   race conditions where `click` fires asynchronously after `touchend`.
 * - `_savedTitle` is stored directly on the DOM element (expando property). This
 *   is a pragmatic approach but could conflict if another library uses the same
 *   property name.
 * - No `touchcancel` handler is registered. A `touchcancel` event (e.g., from a
 *   browser gesture interruption) would leave `pressTimer` active. Consider adding
 *   `document.addEventListener('touchcancel', cancelPress)` for robustness.
 * - `findTitled` walks up the DOM tree checking both `title` attribute and
 *   `_savedTitle` expando — the latter handles the case where the tooltip is
 *   already visible (title temporarily removed) and the user touches the same
 *   element again.
 */
(function() {
  'use strict';

  /** @const {number} Duration in ms the user must hold before tooltip appears */
  var LONG_PRESS_MS = 600;
  /** @const {number} Duration in ms before an active tooltip auto-dismisses */
  var AUTO_DISMISS_MS = 4000;
  /** @type {HTMLElement|null} The currently displayed tooltip DOM element */
  var activeTooltip = null;
  /** @type {HTMLElement|null} The element whose title is currently shown as a tooltip */
  var activeElement = null;
  /** @type {number|null} Timer ID for the long-press detection */
  var pressTimer = null;
  /** @type {boolean} Flag to suppress the next click event after a long-press */
  var suppressClick = false;
  /** @type {number} X coordinate of the initial touch point */
  var startX = 0;
  /** @type {number} Y coordinate of the initial touch point */
  var startY = 0;
  /** @const {number} Max pixel distance the finger can move before cancelling the long-press */
  var MOVE_THRESHOLD = 10;

  /**
   * Detects whether the current device supports touch input.
   * Checks for the `ontouchstart` event or `navigator.maxTouchPoints`.
   * @returns {boolean} True if touch input is available
   */
  function isTouch() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  /**
   * Walks up the DOM tree from `target` to find the nearest ancestor with a
   * `title` attribute or a `_savedTitle` expando (indicating a currently-active
   * tooltip whose title was temporarily removed).
   *
   * Stops at `document.body` / `document.documentElement` to avoid scanning
   * beyond meaningful content.
   *
   * @param {EventTarget} target - The initial DOM element to start searching from
   * @returns {HTMLElement|null} The nearest titled ancestor, or null if none found
   */
  function findTitled(target) {
    var el = target;
    while (el && el !== document.body && el !== document.documentElement) {
      if ((el.getAttribute && el.getAttribute('title')) || el._savedTitle) {
        if (el.dataset && el.dataset.tooltipSkip) {
          return null;
        }
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  /**
   * Dismisses the currently active tooltip, if any.
   * Removes the tooltip DOM element and restores the original `title` attribute
   * on the source element via the `_savedTitle` expando.
   * Resets `activeTooltip` and `activeElement` to null.
   */
  function dismiss() {
    if (activeTooltip) {
      activeTooltip.remove();
      activeTooltip = null;
    }
    if (activeElement && activeElement._savedTitle) {
      activeElement.setAttribute('title', activeElement._savedTitle);
      delete activeElement._savedTitle;
      activeElement = null;
    }
  }

  /**
   * Displays a tooltip for the given element.
   *
   * Workflow:
   * 1. Dismisses any existing tooltip.
   * 2. Reads and removes the element's `title` attribute (saved to `_savedTitle`).
   * 3. Creates a positioned `<div>` with class `touch-tooltip-popup` and role `tooltip`.
   * 4. Positions the tooltip centered above the element; if insufficient space above,
   *    repositions below with a `touch-tooltip-below` class for CSS arrow adjustment.
   * 5. Clamps horizontal position to stay within viewport bounds (4px margin).
   * 6. Uses `requestAnimationFrame` to add `touch-tooltip-visible` class, enabling
   *    CSS transition/animation for the entrance effect.
   * 7. Sets a `setTimeout` for auto-dismissal after `AUTO_DISMISS_MS`.
   *
   * @param {HTMLElement} el - The element to show the tooltip for (must have a `title` attribute)
   */
  function showTooltip(el) {
    dismiss();
    var text = el.getAttribute('title');
    if (!text || !text.trim()) return;

    el._savedTitle = text;
    el.removeAttribute('title');
    activeElement = el;

    var tip = document.createElement('div');
    tip.className = 'touch-tooltip-popup';
    tip.setAttribute('role', 'tooltip');
    tip.textContent = text;
    document.body.appendChild(tip);

    var rect = el.getBoundingClientRect();
    var tipW = tip.offsetWidth;
    var tipH = tip.offsetHeight;

    var left = rect.left + rect.width / 2 - tipW / 2;
    var top = rect.top - tipH - 8;

    if (top < 4) {
      top = rect.bottom + 8;
      tip.classList.add('touch-tooltip-below');
    }
    if (left < 4) left = 4;
    if (left + tipW > window.innerWidth - 4) left = window.innerWidth - tipW - 4;

    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
    requestAnimationFrame(function() {
      tip.classList.add('touch-tooltip-visible');
    });
    activeTooltip = tip;

    setTimeout(function() {
      if (activeTooltip === tip) dismiss();
    }, AUTO_DISMISS_MS);
  }

  /**
   * Cancels an in-progress long-press timer, preventing the tooltip from appearing.
   * Called when the user moves their finger beyond the threshold, lifts the finger
   * before the timer fires, or when a new touch sequence begins.
   */
  function cancelPress() {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  }

  /**
   * touchstart handler (document-level, passive).
   * If a tooltip is already active, dismisses it unless the touch landed on the
   * tooltip itself. Otherwise, records the touch start position and begins the
   * long-press timer for the nearest titled ancestor element.
   */
  document.addEventListener('touchstart', function(e) {
    if (activeTooltip) {
      var tipTouched = activeTooltip.contains(e.touches[0].target);
      if (!tipTouched) dismiss();
      return;
    }

    var touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;

    var el = findTitled(touch.target);
    if (!el) return;

    cancelPress();
    pressTimer = setTimeout(function() {
      pressTimer = null;
      suppressClick = true;
      showTooltip(el);
    }, LONG_PRESS_MS);
  }, { passive: true });

  /**
   * touchmove handler (document-level, passive).
   * Cancels the long-press timer if the finger moves beyond MOVE_THRESHOLD pixels
   * from the starting position (using squared distance to avoid sqrt).
   */
  document.addEventListener('touchmove', function(e) {
    if (!pressTimer) return;
    var touch = e.touches[0];
    var dx = touch.clientX - startX;
    var dy = touch.clientY - startY;
    if (dx * dx + dy * dy > MOVE_THRESHOLD * MOVE_THRESHOLD) {
      cancelPress();
    }
  }, { passive: true });

  /**
   * touchend handler (document-level, passive).
   * Cancels any pending long-press timer. If a tooltip was just shown
   * (suppressClick is true), schedules the flag reset after 100ms to catch
   * the asynchronous click event that browsers fire after touch sequences.
   */
  document.addEventListener('touchend', function() {
    cancelPress();
    if (suppressClick) {
      setTimeout(function() { suppressClick = false; }, 100);
    }
  }, { passive: true });

  /**
   * click handler (document-level, capture phase).
   * Intercepts and suppresses the click event that fires after a long-press
   * tooltip was shown, preventing accidental activation of the underlying element.
   * Uses capture phase to intercept before any other click handlers.
   */
  document.addEventListener('click', function(e) {
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick = false;
    }
  }, true);

  /**
   * Initial touch detection: adds `touch-device` class to <html> if touch is available.
   * This class can be used by CSS to adjust UI for touch interactions.
   */
  if (isTouch()) {
    document.documentElement.classList.add('touch-device');
  }

  /**
   * Dynamic pointer-type detection: listens for changes to `(pointer: coarse)`
   * media query and toggles the `touch-device` class accordingly. Handles
   * devices that can switch between touch and non-touch modes (e.g., convertible
   * laptops, external stylus/mouse connections).
   */
  window.matchMedia('(pointer: coarse)').addEventListener('change', function(e) {
    if (e.matches) document.documentElement.classList.add('touch-device');
    else document.documentElement.classList.remove('touch-device');
  });

  /** Dismiss tooltip on window resize (element position may have changed) */
  window.addEventListener('resize', dismiss);
  /** Dismiss tooltip on any scroll (capture phase catches nested scrollable containers) */
  window.addEventListener('scroll', dismiss, true);
})();
