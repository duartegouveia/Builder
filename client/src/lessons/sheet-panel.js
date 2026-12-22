import { sheetActions, sheetLessons, sheetStepMeta } from './sheet-catalog.js';
import { lessonCatalog, progression } from '../core/lesson-progress.js';
import { getAssociationForeignKey } from '../core/associations.js';

const label = (text) => text[window.currentLang] || text.pt;
const hintLabel = {
  pt: 'Pista',
  en: 'Hint',
  es: 'Pista',
  fr: 'Indice',
  it: 'Suggerimento',
  de: 'Hinweis',
};
export function renderSheetLesson(panel, id, back, close, { getProgress, onComplete } = {}) {
  const lesson = sheetLessons.find((row) => row[0] === id);
  const steps = sheetActions.filter(([, ref]) => getAssociationForeignKey(ref.items[0], ref) === id);
  const readProgress = getProgress || (() => progression({}, lessonCatalog()));
  const user = window.currentUser || '';
  let index = 0;
  panel.classList.add('sheet-practice');
  panel.innerHTML = `<iframe title="Folha de Cálculo" sandbox="allow-scripts allow-same-origin allow-modals"></iframe>
    <div class="lesson-detail">
    <div class="lesson-panel-title-bar"><button class="lesson-back-btn" data-testid="lesson-back">◀ ${window.t('relation.lessons.panel_title')}</button>
    <button class="lesson-panel-close" data-testid="lesson-panel-close">×</button></div>
    <div class="lesson-detail-summary">${label(sheetLessons[0][1])}</div>
    <h3>${label(lesson[1])}</h3><p class="lesson-panel-points"></p>
    <div class="lesson-actions-list"></div><p role="status"></p>
    <button class="lesson-restart-btn" data-testid="lesson-restart">${window.t('relation.lessons.restart_lesson')}</button></div>`;
  const find = (sel) => panel.querySelector(sel);
  const frame = find('iframe');
  const status = find('[role=status]');
  find('.lesson-back-btn').onclick = back;
  find('.lesson-panel-close').onclick = close;
  find('.lesson-restart-btn').onclick = () =>
    renderSheetLesson(panel, id, back, close, { getProgress, onComplete });
  function draw() {
    const p = readProgress();
    find('.lesson-panel-points').textContent =
      `${p.score} / ${p.total} ${window.t('relation.lessons.points_unit')}`;
    find('.lesson-actions-list').innerHTML = steps
      .map(
        (
          [action, , context],
          i,
        ) => {
          const meta = i === index ? sheetStepMeta.get(String(action)) : null;
          const explanationHtml = meta?.explanation
            ? `<p class="lesson-step-explanation" data-testid="lesson-step-explanation">${label(meta.explanation)}</p>`
            : '';
          const hintHtml = meta?.hint
            ? `<details class="lesson-step-hint" data-testid="lesson-step-hint" open><summary>${label(hintLabel)}</summary><p>${label(meta.hint)}</p></details>`
            : '';
          return `<div class="lesson-action-item ${i === index ? 'current' : i < index ? 'completed' : 'locked'}" data-action-id="${action}">
      <span>${i < index ? '✓' : i + 1}</span><span class="lesson-action-context">${label(context)}</span>
      ${explanationHtml}${hintHtml}
      ${i === index ? `<button disabled class="lesson-show-me-btn" data-testid="show-me-${action}">▶ ${window.t('relation.lessons.show_me')}</button>` : ''}</div>`;
        },
      )
      .join('');
    const show = find('.lesson-show-me-btn');
    if (show && frame.contentWindow?.sheetDemo) {
      show.disabled = false;
      show.onclick = () => frame.contentWindow.sheetDemo();
    }
  }
  // A detached frame (including a previous attempt) cannot credit the next run.
  frame.addEventListener('sheet-step', (e) => {
    if (index >= steps.length || !frame.isConnected || (window.currentUser || '') !== user || e.detail.id !== steps[index]?.[0])
      return;
    status.textContent = e.detail.help || '';
    status.dataset.observed = e.detail.observed || '';
    if (e.detail.success) {
      index++;
      if (index === steps.length) {
        const fresh = onComplete ? onComplete(id) : false;
        status.textContent = '✓ ' + label(lesson[1]) + (fresh ? ' +' + lesson[6] : '');
      }
    }
    draw();
  });
  frame.addEventListener('sheet-exit', () => {
    if (!frame.isConnected) return;
    back();
  });
  draw();
  frame.src = '/sheet-training.html#' + id;
}
