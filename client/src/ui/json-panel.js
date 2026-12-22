import { syncToggle, targetFor, visible } from './superadmin.js';
import { getRelationRevision } from '../data/schema.js';

const action = 'relation-json-toggle';
const modeKeys = { compact: 'relation.rowops.output_state', full: 'relation.rowops.output_state_full', editor: 'relation.sa.editor' };
const t = key => window.t?.(key) || key;
let owner;
let draft = false;
let revision = 0;
let syncedMode = 'editor';
let pendingSnapshot = null;
let comparing = false;

function describe(panel, mode) {
  const field = panel.querySelector('.relation-json');
  panel.dataset.mode = mode;
  panel.querySelector('.json-mode').textContent = t(modeKeys[mode]);
  panel.querySelector('.json-size').textContent = new TextEncoder().encode(field.value).length + ' ' + t('relation.sa.bytes');
}

function syncDraftUi(panel) {
  const notice = panel.querySelector('.json-draft-notice');
  const compare = panel.querySelector('.json-draft-compare');
  const compareBtn = panel.querySelector('.json-draft-compare-btn');
  const field = panel.querySelector('.relation-json');
  const hasPending = Boolean(draft && pendingSnapshot);
  if (notice) {
    notice.hidden = !hasPending;
    notice.style.display = hasPending ? 'flex' : 'none';
  }
  if (!hasPending) comparing = false;
  if (compareBtn) {
    compareBtn.setAttribute('aria-expanded', String(Boolean(hasPending && comparing)));
  }
  if (compare) {
    const showCompare = Boolean(hasPending && comparing);
    compare.hidden = !showCompare;
    compare.style.display = showCompare ? 'grid' : 'none';
    if (showCompare) {
      const draftPre = compare.querySelector('.json-draft-compare-draft');
      const currentPre = compare.querySelector('.json-draft-compare-current');
      if (draftPre) draftPre.textContent = field ? field.value : '';
      if (currentPre) currentPre.textContent = pendingSnapshot.text;
    }
  }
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
  syncedMode = 'editor';
  pendingSnapshot = null;
  comparing = false;
  panel.dataset.relationRevision = String(getRelationRevision(relation));
  panel.querySelector('.relation-json').value = relation ? JSON.stringify(relation, null, 2) : '';
  syncDraftUi(panel);
  describe(panel, 'editor');
}

export function presentRelationJson(st, requestedMode, serialize, relationRevision) {
  const panel = targetFor(action);
  if (!panel) return;
  const targetRev = relationRevision !== undefined ? relationRevision : getRelationRevision(st && st.relation);
  // Automatic writes must not overwrite another instance's output.
  if (!requestedMode && owner !== st.relation) return;
  if (!requestedMode && draft) {
    const mode = syncedMode || 'editor';
    const text = mode === 'editor' ? JSON.stringify(st.relation, null, 2) : serialize(mode);
    pendingSnapshot = { text, mode, relationRevision: targetRev };
    syncDraftUi(panel);
    return;
  }
  const mode = requestedMode || panel.dataset.mode || 'editor';
  const text = mode === 'editor' ? JSON.stringify(st.relation, null, 2) : serialize(mode);
  panel.querySelector('.relation-json').value = text;
  revision++;
  owner = st.relation;
  draft = false;
  syncedMode = mode;
  pendingSnapshot = null;
  comparing = false;
  panel.dataset.relationRevision = String(targetRev);
  syncDraftUi(panel);
  describe(panel, mode);
  if (requestedMode) toggleJsonPanel(true);
}

export function initJsonPanel(showToast) {
  const panel = targetFor(action);
  if (!panel) return;
  const field = panel.querySelector('.relation-json');
  const translatePanelUi = () => {
    window.applyTranslations?.(panel.querySelector('.json-header-actions'));
    window.applyTranslations?.(panel.querySelector('.json-draft-notice'));
    window.applyTranslations?.(panel.querySelector('.json-draft-compare'));
  };
  translatePanelUi();
  syncDraftUi(panel);
  expand(panel, false);
  panel.querySelector('[data-testid="json-section-toggle"]').onclick = event => {
    expand(panel, event.currentTarget.getAttribute('aria-expanded') !== 'true');
  };
  panel.querySelector('.json-close').onclick = () => toggleJsonPanel(false);
  function edited() {
    draft = true;
    describe(panel, 'editor');
    if (comparing && pendingSnapshot) syncDraftUi(panel);
  }
  field.addEventListener('input', edited);
  const compareBtn = panel.querySelector('.json-draft-compare-btn');
  if (compareBtn) {
    compareBtn.onclick = () => {
      if (!pendingSnapshot) return;
      comparing = !comparing;
      syncDraftUi(panel);
    };
  }
  const reloadBtn = panel.querySelector('.json-draft-reload-btn');
  if (reloadBtn) {
    reloadBtn.onclick = () => {
      if (!pendingSnapshot) return;
      const snap = pendingSnapshot;
      field.value = snap.text;
      revision++;
      draft = false;
      syncedMode = snap.mode;
      pendingSnapshot = null;
      comparing = false;
      panel.dataset.relationRevision = String(snap.relationRevision);
      syncDraftUi(panel);
      describe(panel, snap.mode);
    };
  }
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
  window.addEventListener('languageChanged', () => {
    translatePanelUi();
    describe(panel, panel.dataset.mode || 'editor');
  });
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
