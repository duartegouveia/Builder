import { detectDuplicates, applyDuplicates } from '../core/duplicates.js';

export function reviewDuplicates(st, deps) {
  const { t, tf, showToast } = deps;
  const blocked = () => showToast(t('relation.preview.blocked'), 'warning');
  const plan = detectDuplicates(st, deps.all_entities);
  if (plan.ambiguous) return blocked();
  const summary = tf('relation.preview.candidates', {count:plan.records.size - plan.groups.length});
  if (!plan.groups.length) return showToast(summary, 'info');
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:#0007';
  function element(parent, tag, text) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    parent.append(el);
    return el;
  }
  const dialog = element(overlay,'section');
  dialog.style.cssText = 'background:var(--surface-raised,#fff);width:min(640px,94vw);max-height:85vh;display:flex;flex-direction:column;border-radius:8px;overflow:hidden';
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-label',summary);
  element(dialog,'strong',summary).className = 'filter-dialog-header';
  const body = element(dialog,'div');
  body.style.cssText = 'padding:16px;overflow:auto;overflow-wrap:anywhere;line-height:1.6';
  element(body,'div', `${t('relation.export.scope')}: ${plan.rel.name} · ${t('relation.export.scope_all')} (${plan.rel.items.length})`);
  element(body,'div', t('relation.preview.no_merge'));
  const selected = new Set();
  const describe = fields => fields.map(([n,v]) => `${n}: ${JSON.stringify(v)}`).join(' · ');
  for (const [keep,...copies] of plan.groups) {
    const group = element(body,'fieldset');
    group.style.cssText = 'margin:16px 0 0;min-width:0;border:1px solid var(--border-subtle,#bbb);border-radius:6px;padding:12px';
    element(group,'legend',describe(keep.values));
    for (const record of [keep,...copies]) {
      const label = element(group,'label');
      label.style.display = 'block';
      if (record !== keep) {
        const box = element(label,'input');
        box.type = 'checkbox';
        box.onchange = () => {
          if (box.checked) selected.add(record.id); else selected.delete(record.id);
          confirm.disabled = !selected.size;
          confirm.textContent = `${t('relation.common.delete')} (${selected.size})`;
        };
      }
      element(label,'strong',` ${record === keep ? t('relation.preview.keep') : t('relation.common.remove')} ID ${record.id}`);
      if (record.relations.length) element(group,'div',`→ ${describe(record.relations)}`);
      if (record.from.length) element(group,'div',`← ${JSON.stringify(record.from)}`);
    }
  }
  const footer = element(dialog,'div');
  footer.className = 'filter-dialog-footer';
  const cancel = element(footer,'button',t('relation.common.cancel'));
  cancel.className = 'btn btn-outline';
  const confirm = element(footer,'button',`${t('relation.common.delete')} (0)`);
  confirm.className = 'btn btn-primary';
  confirm.disabled = true;
  cancel.onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  overlay.onkeydown = e => { if (e.key === 'Escape') overlay.remove(); };
  confirm.onclick = () => {
    if (!selected.size || !overlay.isConnected) return;
    let undo;
    try { undo = applyDuplicates(st, plan, [...selected], deps); }
    catch { return blocked(); }
    overlay.remove();
    showToast(tf('relation.toast.records_deleted', {count:selected.size}), 'success', 12000, {
      actionLabel:t('relation.toast.undo'),
      onAction: () => {
        try { undo(); } catch { return blocked(); }
        showToast(tf('relation.toast.records_restored',{count:selected.size}), 'success');
      }
    });
  };
  document.body.append(overlay);
  cancel.focus();
}
