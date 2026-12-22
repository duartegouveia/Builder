// Keys are persisted in relation definitions. Only their presentation is localised.
export const commandGroups = [
  ['relation.sa.diagnostics', ['Integrity Check', 'Output State', 'Output State Full', 'Relation JSON']],
  ['relation.sa.menus', ['Superadmin Menu', 'Schema Menu', 'CDM Menu', 'Epistemic Menu']],
  ['relation.sa.selection', ['Select One', 'Select Many', 'Choose Many']],
  ['relation.sa.test_data', ['Remove Duplicates', 'Generate Demo Data']]
];

const bars = new Map([
  ['superadmin-menu-toggle', 'relation.nav.label_superadmin'],
  ['schema-menu-toggle', 'relation.nav.label_schema'],
  ['cdm-menu-toggle', 'relation.nav.label_cdm'],
  ['epistemic-menu-toggle', 'relation.nav.label_epistemic']
]);
const translate = key => window.t?.(key) || key;
export function targetFor(action) {
  if (typeof document === 'undefined' || !document.querySelector) return null;
  if (action === 'relation-json-toggle') return document.querySelector('.relation-json-section');
  if (bars.has(action)) return document.querySelector(`[data-testid="${action.split('-')[0]}-nav-menu"]`);
}
export function visible(target) {
  return !!target && !target.hidden && target.style.display !== 'none' &&
    target.ownerDocument?.defaultView?.getComputedStyle(target).display !== 'none';
}
export function stateKey(open) {
  return open ? 'relation.sa.open' : 'relation.sa.closed';
}
export function syncToggle(action) {
  const target = targetFor(action);
  if (!target) return;
  const open = visible(target);
  document.querySelectorAll(`.superadmin-options-menu [data-action="${action}"]`).forEach(btn => {
    btn.setAttribute('aria-expanded', String(open));
    const status = btn.querySelector('.sa-state');
    if (status) status.textContent = translate(stateKey(open));
  });
}

export function initBarControls() {
  for (const [action, key] of bars) {
    const nav = targetFor(action);
    if (!nav) continue;
    nav.tabIndex = -1;
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn btn-outline btn-sm sa-collapse';
    close.textContent = '×';
    close.onclick = () => {
      nav.style.display = 'none';
      syncToggle(action);
      document.querySelector('.relation-main-instance .superadmin-options-trigger')?.focus();
    };
    function refresh() {
      nav.setAttribute('aria-label', translate(key));
      close.title = translate('relation.common.close') + ': ' + translate(key);
      close.setAttribute('aria-label', close.title);
      // Schema replaces the bar's children after lazy loading and language changes.
      if (!nav.contains(close)) nav.append(close);
      syncToggle(action);
    }
    refresh();
    new MutationObserver(refresh).observe(nav, { childList: true, attributeFilter: ['style', 'hidden'] });
    window.addEventListener('languageChanged', refresh);
  }
}

export function toggleBar(action, deps, t, showToast) {
  if (!bars.has(action)) return false;
  const nav = targetFor(action);
  if (!nav) return true;
  const opening = !visible(nav);
  if (action === 'cdm-menu-toggle' && deps.toggleCdmMenu) deps.toggleCdmMenu();
  else if (action === 'epistemic-menu-toggle' && deps.toggleEpistemicMenu) deps.toggleEpistemicMenu();
  else nav.style.display = opening ? 'flex' : 'none';
  syncToggle(action);
  if (opening) {
    if (nav._lazyInit && !nav._lazyInitDone) nav._lazyInit();
    showToast(t(bars.get(action)) + ' · ' + t(stateKey(true)), 'success', 6000, {
      actionLabel: t('relation.sa.go'),
      onAction() {
        if (!visible(nav)) return;
        nav.focus({ preventScroll: true });
        nav.scrollIntoView?.({ block: 'center' });
      }
    });
  }
  return true;
}
