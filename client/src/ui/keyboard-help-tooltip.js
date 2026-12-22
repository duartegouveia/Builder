/**
 * @file ui/keyboard-help-tooltip.js — Fixed-position keyboard shortcuts tooltip for the Relation Builder.
 *
 * Extracted from the Relation Builder entry module. Self-contained: depends only
 * on the global `window.t` translator and browser DOM APIs, so it needs no
 * dependency injection.
 */

let keyboardHelpTooltipEl = null;

function t(key) { return (typeof window.t === 'function') ? window.t(key) : key; }

/**
 * Shows a fixed-position keyboard shortcuts tooltip near the help badge.
 * Positions above the badge by default, adjusts if near viewport edges.
 * @param {MouseEvent} e - The mouseenter event from the help badge
 */
export function showKeyboardHelpTooltip(e) {
  const badge = e.currentTarget;
  const rect = badge.getBoundingClientRect();
  
  // Remove existing tooltip if any
  hideKeyboardHelpTooltip();
  
  // Create tooltip element
  keyboardHelpTooltipEl = document.createElement('div');
  keyboardHelpTooltipEl.className = 'keyboard-help-tooltip-fixed';
  keyboardHelpTooltipEl.dataset.testid = 'text-keyboard-shortcuts';
  keyboardHelpTooltipEl.innerHTML = `
    <strong>${t('relation.common.keyboard_shortcuts_title')}</strong><br>
    <b>Right-click</b> — ${t('relation.common.shortcut_rightclick')}<br>
    <b>Shift+F10</b> — ${t('relation.common.shortcut_shiftf10')}<br>
    <b>Shift+click</b> — ${t('relation.common.shortcut_shiftclick')}<br>
    <b>Ctrl+click</b> — ${t('relation.common.shortcut_ctrlclick')}<br>
    <b>TAB / SHIFT+TAB</b> — ${t('relation.common.shortcut_tab')}<br>
    <b>↑ ↓</b> — ${t('relation.common.shortcut_arrows')}<br>
    <b>Enter</b> — ${t('relation.common.shortcut_enter')}<br>
    <b>Escape</b> — ${t('relation.common.shortcut_escape')}
  `;
  
  document.body.appendChild(keyboardHelpTooltipEl);
  
  // Calculate position
  const tooltipRect = keyboardHelpTooltipEl.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // Position above the badge by default
  let top = rect.top - tooltipRect.height - 8;
  let left = rect.right - tooltipRect.width;
  
  // If would go off top, position below
  if (top < 8) {
    top = rect.bottom + 8;
  }
  
  // If would go off left, adjust
  if (left < 8) {
    left = 8;
  }
  
  // If would go off right, adjust
  if (left + tooltipRect.width > viewportWidth - 8) {
    left = viewportWidth - tooltipRect.width - 8;
  }
  
  keyboardHelpTooltipEl.style.top = top + 'px';
  keyboardHelpTooltipEl.style.left = left + 'px';
}

/**
 * Removes the keyboard help tooltip from the DOM.
 */
export function hideKeyboardHelpTooltip() {
  if (keyboardHelpTooltipEl) {
    keyboardHelpTooltipEl.remove();
    keyboardHelpTooltipEl = null;
  }
}
