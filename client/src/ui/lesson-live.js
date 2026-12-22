// Menus and record dialogs are portals: their DOM parent is body, not the
// relation container. Never treat another embedded relation as such a portal.
const portals = [
  '.column-menu',
  '.row-ops-menu',
  '.stats-panel',
  '.nested-relation-overlay',
  '.nested-relation-dialog',
  '.confirm-dialog-overlay',
  '.paper-form-content',
  '.row-op-panel',
  '.print-record',
  '.export-confirm',
  '.export-dialog',
  'input[name="export-format"]',
  '.popup-content-body',
  '[role="dialog"]',
].join(',');

export function inLiveScope(st, node) {
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  if (!el || el.closest('.lesson-panel')) return false;
  const instance = el.closest('.relation-instance,.relation-container');
  if (!instance) return true;
  const source = st?.container || document.querySelector('.relation-container');
  return source === instance || instance === source?.closest?.('.relation-instance,.relation-container');
}

export function liveMutation(st, root, record) {
  if (!inLiveScope(st, record.target)) return false;
  if (root.contains(record.target) && record.target !== document.body) return true;
  if (record.target.closest?.(portals)) return true;
  return [...record.addedNodes, ...record.removedNodes].some(
    (node) => inLiveScope(st, node) && (node.matches?.(portals) || node.querySelector?.(portals)),
  );
}

export function activeRoot(st, m) {
  if (
    m.target?.startsWith('#') ||
    /preferences|theme-picker|rbac|audit|nav-administration/.test(m.target)
  )
    return document;
  const source = st?.container || document.querySelector('.relation-container');
  if (!source || !m.target || available(source, m.target, st)) return source || document;
  const floating = available(document, m.target, st);
  return floating?.closest(portals) ? document : source;
}

export function available(root, selector, st) {
  return [...root.querySelectorAll(selector)].find(
    (el) =>
      (!st || inLiveScope(st, el)) &&
      !el.disabled &&
      !el.closest('[hidden]') &&
      (el.checkVisibility?.() ?? true),
  );
}

// Non-writing application commands remain bound to the originating instance.
export function liveCheck(root, target, actionId) {
  const value = target.value;

  const count = root.querySelectorAll('.pivot-value-agg').length;
  const theme = document.documentElement.dataset.theme;
  const palette = document.documentElement.dataset.visualTheme;
  const font = document.documentElement.style.fontSize;
  const page = root.querySelector('.relation-pagination')?.textContent;
  const initialActive = target.matches('.active');
  const previous = root.querySelector('.pivot-table-container table');
  return (control, e, changed) => {
    if (control?.matches('#theme-toggle')) return theme !== document.documentElement.dataset.theme;
    if (control?.matches('.theme-picker-option'))
      return palette !== document.documentElement.dataset.visualTheme;
    if (control?.matches('#font-increase,#font-decrease'))
      return font !== document.documentElement.style.fontSize;
    if (actionId === '-22') return root.querySelector('.relation-pagination')?.textContent !== page;
    if (actionId === '-72') {
      const idx = Number(control.dataset.idx);
      const field = root.querySelectorAll('.pivot-value-col')[idx];
      return idx >= count && !!field?.value && !!root.querySelectorAll('.pivot-value-agg')[idx]?.value;
    }
    if (actionId === '-73') {
      const result = root.querySelector('.pivot-table-container table');
      return result && result !== previous;
    }
    if (control?.matches('.view-tab')) return !initialActive && control.classList.contains('active');
    if (control?.matches('select,input,textarea') && ['change', 'input'].includes(e.type))
      return control.value !== value;
    if (control?.matches('#preferences-btn'))
      return changed && !!available(document, '#preferences-dialog-close');
    if (control?.matches('#color-wheel-toggle')) return changed && !!available(document, '.cw-panel');
    if (control?.matches('#preferences-dialog-close'))
      return !available(document, '#preferences-dialog-close');
    if (control?.matches('input,select,textarea'))
      return document.activeElement === control || control.checked;
    // A few discovery steps ask only to locate/focus a region.
    if (['-21', '-64', '-66', '-110', '-115', '-116'].includes(actionId)) return root.contains(control);
    return changed;
  };
}
