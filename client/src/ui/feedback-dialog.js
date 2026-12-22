import { getCurrentView } from '../core/state.js';

let _deps = {};

export function setFeedbackDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }

export function showFeedbackDialog(context, st) {
  const overlay = document.createElement('div');
  overlay.className = 'nested-relation-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';

  const dialog = document.createElement('div');
  dialog.className = 'feedback-dialog';
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:24px;max-height:90vh;overflow:auto;width:90vw;max-width:560px;box-shadow:0 4px 24px rgba(0,0,0,0.2);box-sizing:border-box;';

  const autoContext = context || detectContext(st);

  const feedbackTypes = [
    { value: 'error', label: t('relation.feedback.type_error') },
    { value: 'display_issue', label: t('relation.feedback.type_display_issue') },
    { value: 'malfunction', label: t('relation.feedback.type_malfunction') },
    { value: 'improvement', label: t('relation.feedback.type_improvement') },
    { value: 'praise', label: t('relation.feedback.type_praise') }
  ];

  const typeOptions = feedbackTypes.map(ft =>
    '<option value="' + ft.value + '">' + ft.label + '</option>'
  ).join('');

  const username = window.currentUser || '';

  dialog.innerHTML =
    '<h3 style="margin:0 0 16px 0;color:var(--title-color);">💬 ' + t('relation.feedback.give_feedback') + '</h3>' +
    '<div style="margin-bottom:12px;">' +
      '<label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.85rem;">' + t('relation.entity.username') + '</label>' +
      '<span class="feedback-username" style="display:block;padding:6px 10px;font-size:0.9rem;color:var(--foreground);" data-testid="feedback-username"></span>' +
    '</div>' +
    '<div style="margin-bottom:12px;">' +
      '<label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.85rem;">' + t('relation.feedback.type') + '</label>' +
      '<select class="feedback-type" style="width:100%;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;font-size:0.9rem;background:var(--surface-base);color:var(--foreground);" data-testid="feedback-type">' + typeOptions + '</select>' +
    '</div>' +
    '<div style="margin-bottom:12px;">' +
      '<label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.85rem;">' + t('relation.feedback.content') + '</label>' +
      '<textarea class="feedback-content" rows="5" style="width:100%;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;font-size:0.9rem;resize:vertical;background:var(--surface-base);color:var(--foreground);" data-testid="feedback-content"></textarea>' +
    '</div>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
      '<button class="feedback-cancel" style="padding:6px 16px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);cursor:pointer;" data-testid="feedback-cancel">' + t('relation.feedback.cancel') + '</button>' +
      '<button class="feedback-submit" style="padding:6px 16px;border:none;border-radius:4px;background:var(--primary-600,#4f46e5);color:#fff;cursor:pointer;font-weight:600;" data-testid="feedback-submit">' + t('relation.feedback.review') + '</button>' +
    '</div>';

  dialog.querySelector('.feedback-username').textContent = username;
  const editor = document.createElement('div');
  editor.append(...dialog.childNodes);
  const review = document.createElement('div');
  review.hidden = true;
  review.innerHTML = `
    <h3>${t('relation.feedback.review')}</h3>
    <dl style="white-space:pre-wrap;overflow-wrap:anywhere"></dl>
    <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
      <button class="btn btn-outline feedback-cancel">${t('relation.feedback.cancel')}</button>
      <button class="btn btn-outline feedback-back" data-testid="feedback-back">${t('relation.feedback.back')}</button>
      <button class="btn btn-primary feedback-confirm" data-testid="feedback-confirm">${t('relation.feedback.submit')}</button>
    </div>`;
  dialog.append(editor, review);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const message = editor.querySelector('.feedback-content');
  const type = editor.querySelector('.feedback-type');
  const confirm = review.querySelector('.feedback-confirm');
  let pending = null;
  let sending = false;
  const cancel = () => {
    if (sending) return;
    pending = null;
    overlay.remove();
  };
  overlay.addEventListener('click', e => { if (e.target === overlay) cancel(); });
  dialog.querySelectorAll('.feedback-cancel').forEach(btn => btn.addEventListener('click', cancel));
  editor.querySelector('.feedback-submit').addEventListener('click', () => {
    if (sending || editor.hidden) return;
    const content = message.value.trim();
    if (!content) {
      message.style.borderColor = 'red';
      message.focus();
      return;
    }
    pending = Object.freeze({ username, type: type.value, content, context: autoContext || '', dateTime: new Date().toISOString() });
    const list = review.querySelector('dl');
    list.replaceChildren();
    for (const [label, value] of [
      [t('relation.feedback.type'), type.selectedOptions[0].textContent + ' (' + pending.type + ')'],
      [t('relation.feedback.content'), pending.content],
      [t('relation.entity.username'), pending.username],
      [t('relation.feedback.context'), pending.context],
      [t('relation.feedback.date'), pending.dateTime],
    ]) {
      const title = document.createElement('dt');
      title.style.fontWeight = '600';
      title.textContent = label;
      const detail = document.createElement('dd');
      detail.style.margin = '4px 0 12px';
      detail.textContent = value;
      list.append(title, detail);
    }
    editor.hidden = true;
    review.hidden = false;
    review.querySelector('.feedback-back').focus();
  });
  review.querySelector('.feedback-back').addEventListener('click', () => {
    if (sending) return;
    pending = null;
    review.hidden = true;
    editor.hidden = false;
    message.focus();
  });
  confirm.addEventListener('click', async () => {
    if (!pending || sending || !overlay.isConnected) return;
    sending = true;
    review.querySelectorAll('button').forEach(btn => { btn.disabled = true; });
    confirm.textContent = t('relation.feedback.submitting');
    try {
      await _deps.saveFeedback(pending);
    } catch (err) {
      sending = false;
      review.querySelectorAll('button').forEach(btn => { btn.disabled = false; });
      confirm.textContent = t('relation.feedback.submit');
      _deps.showToast?.(t('relation.feedback.submit_error'), 'error');
      return;
    }
    pending = null;
    overlay.remove();
    _deps.showToast?.(t('relation.feedback.submit_success'), 'success');
  });

  setTimeout(() => {
    const contentEl = dialog.querySelector('.feedback-content');
    if (contentEl) contentEl.focus();
  }, 100);
}

function detectContext(st) {
  if (!st) return '';
  const view = getCurrentView(st);
  const name = st.relation ? st.relation.name : '';
  return (name ? name + ' / ' : '') + (view || 'table');
}
