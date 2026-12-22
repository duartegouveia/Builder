import { sheetActions, sheetLessons } from './sheet-catalog.js';
import { lessonCatalog, progression } from '../core/lesson-progress.js';
import { getAssociationForeignKey } from '../core/associations.js';

const storageKey = () => 'sheet-training:' + (window.currentUser || 'local');
const history = () => JSON.parse(localStorage.getItem(storageKey()) || '{}');
export const sheetCompletion = (id) => history()[id];
const label = (text) => text[window.currentLang] || text.pt;
export function renderSheetLesson(panel, id, back, close) {
  const lesson = sheetLessons.find((row) => row[0] === id);
  const steps = sheetActions.filter(([, ref]) => getAssociationForeignKey(ref.items[0], ref) === id);
  const course = lessonCatalog(undefined, undefined, 'training');
  const key = storageKey();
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
  find('.lesson-restart-btn').onclick = () => renderSheetLesson(panel, id, back, close);
  function draw() {
    const p = progression({ completedLessons: history() }, course);
    find('.lesson-panel-points').textContent =
      `${p.score} / ${p.total} ${window.t('relation.lessons.points_unit')}`;
    find('.lesson-actions-list').innerHTML = steps
      .map(
        (
          [action, , context],
          i,
        ) => `<div class="lesson-action-item ${i === index ? 'current' : i < index ? 'completed' : 'locked'}" data-action-id="${action}">
      <span>${i < index ? '✓' : i + 1}</span><span class="lesson-action-context">${label(context)}</span>
      ${i === index ? `<button disabled class="lesson-show-me-btn" data-testid="show-me-${action}">▶ ${window.t('relation.lessons.show_me')}</button>` : ''}</div>`,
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
    if (index >= steps.length || !frame.isConnected || storageKey() !== key || e.detail.id !== steps[index]?.[0])
      return;
    status.textContent = e.detail.help || '';
    status.dataset.observed = e.detail.observed || '';
    if (e.detail.success) {
      index++;
      if (index === steps.length) {
        const completed = history();
        const fresh = !completed[id];
        if (fresh) {
          completed[id] = { date: new Date().toISOString(), points: lesson[6] };
          localStorage.setItem(key, JSON.stringify(completed));
        }
        status.textContent = '✓ ' + label(lesson[1]) + (fresh ? ' +' + lesson[6] : '');
      }
    }
    draw();
  });
  draw();
  frame.src = '/sheet-training.html#' + id;
}
