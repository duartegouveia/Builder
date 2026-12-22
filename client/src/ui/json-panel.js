import { syncToggle, targetFor, visible } from './superadmin.js';

const action = 'relation-json-toggle';
const modeKeys = { compact: 'relation.rowops.output_state', full: 'relation.rowops.output_state_full', editor: 'relation.sa.editor' };
const t = key => window.t?.(key) || key;
let owner;
let draft = false;
let revision = 0;

function describe(panel, mode) {
  const field = panel.querySelector('.relation-json');
  panel.dataset.mode = mode;
  panel.querySelector('.json-mode').textContent = t(modeKeys[mode]);
  panel.querySelector('.json-size').textContent = new TextEncoder().encode(field.value).length + ' ' + t('relation.sa.bytes');
}

function expand(panel, open) {
  panel.querySelector('.json-section-body').style.display = open ? 'block' : 'none';
  panel.querySelector('.json-toggle-arrow').textContent = open ? '▼' : '▶';
  panel.querySelector('[data-testid="json-section-toggle"]').setAttribute('aria-expanded', String(open));
}

export function toggleJsonPanel(open) {
  const panel = targetFor(action);
  if (!panel) return;
  open ??= !visible(panel);
  panel.style.display = open ? 'block' : 'none';
  if (open) {
    expand(panel, true);
    panel.querySelector('[data-testid="json-section-toggle"]').focus({ preventScroll: true });
    panel.scrollIntoView?.({ block: 'start' });
  } else {
    document.querySelector('.relation-main-instance .superadmin-options-trigger')?.focus();
  }
  syncToggle(action);
}

// Bind the shared editor to the newly loaded relation, even for URL/QA loads.
export function resetJsonPanel(relation) {
  const panel = targetFor(action);
  if (!panel) return;
  panel.querySelector('.json-preview-panel')?.replaceChildren();
  revision++;
  owner = relation;
  draft = false;
  panel.querySelector('.relation-json').value = relation ? JSON.stringify(relation, null, 2) : '';
  describe(panel, 'editor');
}

export function presentRelationJson(st, requestedMode, serialize) {
  const panel = targetFor(action);
  if (!panel) return;
  // Automatic writes must not overwrite a draft or another instance's output.
  if (!requestedMode && (draft || owner !== st.relation)) return;
  const mode = requestedMode || panel.dataset.mode || 'editor';
  const text = mode === 'editor' ? JSON.stringify(st.relation, null, 2) : serialize(mode);
  panel.querySelector('.relation-json').value = text;
  revision++;
  owner = st.relation;
  draft = false;
  describe(panel, mode);
  if (requestedMode) toggleJsonPanel(true);
}

export function initJsonPanel(showToast) {
  const panel = targetFor(action);
  if (!panel) return;
  const field = panel.querySelector('.relation-json');
  window.applyTranslations?.(panel.querySelector('.json-header-actions'));
  expand(panel, false);
  panel.querySelector('[data-testid="json-section-toggle"]').onclick = event => {
    expand(panel, event.currentTarget.getAttribute('aria-expanded') !== 'true');
  };
  panel.querySelector('.json-close').onclick = () => toggleJsonPanel(false);
  function edited() {
    draft = true;
    describe(panel, 'editor');
  }
  field.addEventListener('input', edited);
  // The existing sample/conversion buttons assign textarea.value directly.
  panel.querySelector('.json-section-body').addEventListener('click', event => {
    if (!event.target.closest('.card-header button')) return;
    const before = field.value;
    const previousRevision = revision;
    // Run after the button's handler. Loads and parses bind a new relation,
    // while examples and conversions only replace the draft text.
    event.currentTarget.addEventListener('click', () => {
      if (revision === previousRevision && before !== field.value) edited();
    }, { once: true });
  }, true);
  window.addEventListener('languageChanged', () => describe(panel, panel.dataset.mode || 'editor'));
  panel.querySelector('.json-copy').onclick = async () => {
    try {
      await window.navigator.clipboard.writeText(field.value);
      showToast(t('relation.spreadsheet.copied'), 'success');
    } catch { showToast(t('relation.sa.failed'), 'error'); }
  };
  panel.querySelector('.json-download').onclick = () => {
    let url;
    try {
      const link = document.createElement('a');
      url = URL.createObjectURL(new Blob([field.value], { type: 'application/json;charset=utf-8' }));
      link.href = url;
      link.download = `relation-${panel.dataset.mode || 'editor'}.json`;
      link.click();
      showToast(t('relation.sa.downloaded'), 'success');
    } catch { showToast(t('relation.sa.failed'), 'error'); }
    finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
  };
}
