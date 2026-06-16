/**
 * @file pot-panel-base.js — shared scaffolding for the header "pot" panels
 * (Datapots, Actionpots, Structurepots).
 *
 * Mirrors the button + modal-overlay pattern of `sync-panel.js` but factored
 * out so the three layer panels share one set of `.pot-*` styles, one button
 * injector and one overlay lifecycle (open / close / backdrop click / Escape).
 *
 * Nothing here knows about any specific engine — each panel module supplies a
 * `render(overlay, controller)` callback that builds its own body HTML and
 * wires its own events. The base wires the backdrop, the Escape key and any
 * element carrying `data-pot-close` to the controller's `close()`.
 */

/** Translation shortcut — delegates to global `window.t`, falls back to `fallback`. */
export function tt(key, fallback) {
  if (typeof window !== 'undefined' && typeof window.t === 'function') {
    const v = window.t(key);
    if (v && v !== key) return v;
  }
  return fallback != null ? fallback : key;
}

/** HTML-escapes a value for safe interpolation into innerHTML. */
export function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Injects the shared `.pot-*` stylesheet once. */
export function injectPotPanelStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('pot-panel-styles')) return;
  const s = document.createElement('style');
  s.id = 'pot-panel-styles';
  s.textContent = `
.pot-panel-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:4vh 2vw;overflow-y:auto}
.pot-dialog{background:var(--card,#fff);color:var(--foreground,#111);width:min(920px,96vw);max-height:92vh;border-radius:.5rem;box-shadow:0 10px 30px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
.pot-header{display:flex;align-items:center;justify-content:space-between;padding:.75rem 1rem;border-bottom:1px solid var(--border,#e5e7eb)}
.pot-header h2{margin:0;font-size:1.1rem;font-weight:600;display:flex;align-items:center;gap:.5rem}
.pot-header-actions{display:flex;gap:.5rem;align-items:center}
.pot-body{padding:.75rem 1rem;overflow-y:auto;flex:1}
.pot-empty{padding:2rem;text-align:center;color:var(--muted-foreground,#6b7280)}
.pot-pill{font-size:.7rem;background:var(--muted,#eef2ff);color:var(--muted-foreground,#374151);padding:.1rem .45rem;border-radius:999px;white-space:nowrap}
.pot-acc-item{border:1px solid var(--border,#e5e7eb);border-radius:.375rem;margin-bottom:.5rem;background:var(--background,#fafafa)}
.pot-acc-head{display:flex;align-items:center;justify-content:space-between;padding:.5rem .75rem;cursor:pointer;user-select:none;gap:.5rem}
.pot-acc-title{font-weight:600;display:flex;align-items:center;gap:.5rem;flex:1;min-width:0}
.pot-acc-counts{display:flex;gap:.35rem;flex-wrap:wrap;align-items:center}
.pot-acc-toggle::before{content:"\\25B6";display:inline-block;width:1em;text-align:center}
.pot-acc-item.open .pot-acc-toggle::before{content:"\\25BC"}
.pot-acc-body{display:none;border-top:1px solid var(--border,#e5e7eb);padding:.5rem .75rem .75rem}
.pot-acc-item.open .pot-acc-body{display:block}
.pot-list{list-style:none;margin:0;padding:0}
.pot-row{display:flex;align-items:flex-start;justify-content:space-between;gap:.5rem;padding:.45rem .55rem;border:1px solid var(--border,#e5e7eb);border-radius:.3rem;margin-bottom:.4rem;background:var(--card,#fff)}
.pot-row-main{min-width:0;flex:1}
.pot-row-title{font-weight:600;font-size:.86rem;word-break:break-word}
.pot-row-meta{font-size:.72rem;color:var(--muted-foreground,#6b7280);font-family:ui-monospace,Menlo,monospace;margin-top:.15rem}
.pot-row-actions{display:flex;gap:.35rem;flex-wrap:wrap;justify-content:flex-end}
.pot-tag{font-size:.68rem;padding:.1rem .45rem;border-radius:999px;background:var(--muted,#eef2ff);color:var(--muted-foreground,#374151);white-space:nowrap}
.pot-tag.state-ready{background:#dcfce7;color:#166534}
.pot-tag.state-running{background:#fef3c7;color:#92400e}
.pot-tag.state-done{background:#e0e7ff;color:#3730a3}
.pot-tag.state-cancelled{background:#fee2e2;color:#991b1b}
.pot-btn-primary{background:#2563eb;color:#fff;border:0;border-radius:.25rem;padding:.3rem .6rem;font-size:.78rem;cursor:pointer}
.pot-btn-primary:disabled{opacity:.5;cursor:not-allowed}
.pot-btn-secondary{background:transparent;color:var(--foreground,#111);border:1px solid var(--border,#cbd5e1);border-radius:.25rem;padding:.3rem .6rem;font-size:.78rem;cursor:pointer}
.pot-detail{margin-top:.5rem;border-top:1px dashed var(--border,#e5e7eb);padding-top:.5rem}
.pot-section-title{font-size:.8rem;font-weight:600;color:var(--muted-foreground,#374151);margin:.6rem 0 .3rem}
.pot-graph-host{margin-top:.5rem;border:1px solid var(--border,#e5e7eb);border-radius:.3rem;padding:.5rem;background:var(--card,#fff)}
`;
  document.head.appendChild(s);
}

/**
 * Inserts a header control button immediately before `#preferences-btn`,
 * matching the placement used by the sync and inbox buttons. Idempotent.
 *
 * @param {Object} cfg
 * @param {string} cfg.btnId    DOM id for the button.
 * @param {string} cfg.icon     Emoji/icon rendered inside the button.
 * @param {string} cfg.i18nKey  Translation key for the title/aria-label.
 * @param {string} cfg.fallback Fallback label.
 * @param {string} cfg.testid   `data-testid` value.
 * @param {Function} cfg.onClick Click handler (opens the panel).
 * @returns {(HTMLElement|null)} The button, or null if the header is absent.
 */
export function ensurePotButton(cfg) {
  if (typeof document === 'undefined') return null;
  const prefBtn = document.getElementById('preferences-btn');
  if (!prefBtn) return null;
  let btn = document.getElementById(cfg.btnId);
  if (btn) return btn;
  const label = tt(cfg.i18nKey, cfg.fallback);
  btn = document.createElement('button');
  btn.id = cfg.btnId;
  btn.className = 'header-control-btn';
  btn.dataset.testid = cfg.testid;
  btn.dataset.i18nAttr = 'title';
  btn.dataset.i18n = cfg.i18nKey;
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.innerHTML = '<span aria-hidden="true">' + cfg.icon + '</span>';
  prefBtn.parentNode.insertBefore(btn, prefBtn);
  btn.addEventListener('click', cfg.onClick);
  return btn;
}

/**
 * Creates a modal-overlay panel controller. The supplied `render` callback is
 * invoked on every open (and may be re-invoked via `controller.render()` after
 * state changes); it receives `(overlay, controller)` and is responsible for
 * setting `overlay.innerHTML` and wiring panel-specific events. The base wires
 * the backdrop click, the Escape key and any `[data-pot-close]` element.
 *
 * @param {Object} cfg
 * @param {string} cfg.panelId   DOM id for the overlay element.
 * @param {string} cfg.testid    `data-testid` for the overlay.
 * @param {Function} cfg.render  `(overlay, controller) => void`.
 * @param {Function} [cfg.onClose] Optional teardown run on close.
 * @returns {{open:Function, close:Function, render:Function, isOpen:Function, getOverlay:Function}}
 */
export function createPotPanel(cfg) {
  let overlay = null;

  function wireBase() {
    overlay.querySelectorAll('[data-pot-close]').forEach((el) => {
      el.addEventListener('click', close);
    });
  }

  function render() {
    if (!overlay) return;
    cfg.render(overlay, controller);
    wireBase();
  }

  function open() {
    injectPotPanelStyles();
    if (overlay) { render(); return; }
    overlay = document.createElement('div');
    overlay.id = cfg.panelId;
    overlay.className = 'pot-panel-overlay';
    overlay.dataset.testid = cfg.testid;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    render();
    document.addEventListener('keydown', escClose);
  }

  function close() {
    if (typeof cfg.onClose === 'function') {
      try { cfg.onClose(); } catch (e) { /* ignore teardown errors */ }
    }
    if (overlay) { overlay.remove(); overlay = null; }
    document.removeEventListener('keydown', escClose);
  }

  function escClose(e) {
    if (e.key === 'Escape') close();
  }

  const controller = {
    open,
    close,
    render,
    isOpen: () => !!overlay,
    getOverlay: () => overlay
  };
  return controller;
}

/**
 * Builds the standard dialog shell (header with title + count pill and a close
 * button, plus a body). The close button carries `data-pot-close` so the base
 * lifecycle wires it automatically.
 *
 * @param {Object} cfg
 * @param {string} cfg.title       Header title (already translated).
 * @param {(number|null)} [cfg.count] Optional count pill value.
 * @param {string} cfg.body        Body HTML.
 * @param {string} cfg.closeTestid `data-testid` for the close button.
 * @param {string} [cfg.closeLabel] Close button label.
 * @returns {string} Dialog HTML.
 */
export function dialogShell(cfg) {
  const countPill = (cfg.count != null)
    ? ` <span class="pot-pill">${escapeHtml(String(cfg.count))}</span>` : '';
  return `
    <div class="pot-dialog" role="dialog" aria-modal="true">
      <div class="pot-header">
        <h2>${escapeHtml(cfg.title)}${countPill}</h2>
        <div class="pot-header-actions">
          <button class="pot-btn-secondary" data-pot-close data-testid="${escapeHtml(cfg.closeTestid)}">${escapeHtml(cfg.closeLabel || tt('relation.common.close', 'Close'))}</button>
        </div>
      </div>
      <div class="pot-body">${cfg.body}</div>
    </div>`;
}
