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
  dialog.style.cssText = 'background:var(--surface-raised,#fff);border-radius:8px;padding:24px;width:90vw;max-width:560px;box-shadow:0 4px 24px rgba(0,0,0,0.2);box-sizing:border-box;';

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
      '<span class="feedback-username" style="display:block;padding:6px 10px;font-size:0.9rem;color:var(--foreground);" data-testid="feedback-username">' + username + '</span>' +
    '</div>' +
    '<div style="margin-bottom:12px;">' +
      '<label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.85rem;">' + t('relation.feedback.type') + '</label>' +
      '<select class="feedback-type" style="width:100%;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;font-size:0.9rem;background:var(--surface-base);color:var(--foreground);" data-testid="feedback-type">' + typeOptions + '</select>' +
    '</div>' +
    '<div style="margin-bottom:12px;">' +
      '<label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.85rem;">' + t('relation.feedback.content') + '</label>' +
      '<textarea class="feedback-content" rows="5" style="width:100%;padding:6px 10px;border:1px solid var(--border-subtle);border-radius:4px;font-size:0.9rem;resize:vertical;background:var(--surface-base);color:var(--foreground);" data-testid="feedback-content">' + (autoContext ? '[' + autoContext + '] ' : '') + '</textarea>' +
    '</div>' +
    '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
      '<button class="feedback-cancel" style="padding:6px 16px;border:1px solid var(--border-subtle);border-radius:4px;background:var(--surface-base);color:var(--foreground);cursor:pointer;" data-testid="feedback-cancel">' + t('relation.feedback.cancel') + '</button>' +
      '<button class="feedback-submit" style="padding:6px 16px;border:none;border-radius:4px;background:var(--primary-600,#4f46e5);color:#fff;cursor:pointer;font-weight:600;" data-testid="feedback-submit">' + t('relation.feedback.submit') + '</button>' +
    '</div>';

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  dialog.querySelector('.feedback-cancel').addEventListener('click', () => {
    overlay.remove();
  });

  const submitBtn = dialog.querySelector('.feedback-submit');
  submitBtn.addEventListener('click', () => {
    const type = dialog.querySelector('.feedback-type').value;
    const content = dialog.querySelector('.feedback-content').value.trim();

    if (!content) {
      dialog.querySelector('.feedback-content').style.borderColor = 'red';
      return;
    }

    const feedbackItem = {
      username: username,
      type: type,
      content: content,
      context: autoContext || '',
      dateTime: new Date().toISOString()
    };

    const finishSuccess = () => {
      overlay.remove();
      if (_deps.showToast) {
        _deps.showToast(t('relation.feedback.submit_success'), 'success');
      }
    };

    const finishError = (err) => {
      submitBtn.disabled = false;
      submitBtn.textContent = t('relation.feedback.submit');
      if (_deps.showToast) {
        _deps.showToast(t('relation.feedback.submit_error'), 'error');
      }
      if (err) console.error('[feedback] submit failed:', err);
    };

    if (_deps.saveFeedback) {
      const result = _deps.saveFeedback(feedbackItem);
      if (result && typeof result.then === 'function') {
        submitBtn.disabled = true;
        submitBtn.textContent = t('relation.feedback.submitting');
        result.then(finishSuccess).catch(finishError);
      } else {
        finishSuccess();
      }
    } else {
      finishSuccess();
    }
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
