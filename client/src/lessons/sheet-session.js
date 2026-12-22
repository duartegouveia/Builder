import { initRelationInstance, switchViewForInstance } from '../views/relation-instance.js';
import { renderSpreadsheet } from '../views/spreadsheet.js';
import { showMultiEditDialog, showGroupEditDialog } from '../ui/multi-operations.js';
import { showRowEditDialog } from '../ui/row-operations.js';
import { removeUnselectedRows } from '../views/row-selection.js';
import { createSavedSnapshot, restoreSavedSnapshot } from '../views/saved.js';
import { reinitRelationFromStructure } from '../views/clustering.js';
import { getSortedIndices, relationInstances } from '../core/state.js';
import { getAssociationForeignKey } from '../core/associations.js';
import { milestoneEventArmed, milestoneSyncMatch } from '../ui/lesson-panel.js';
import { enterDemoMode, isDemoActive, setDemoModeDeps } from '../ui/demo-mode.js';
import { sheetActions } from './sheet-catalog.js';
import { observe, trainingRelation, initialExemploCopy, evaluateStep } from './sheet-checks.js';

const hints = {
  price: 'Use o teclado na célula de A, não a barra de fórmulas. Neste treino a vírgula separa os decimais (12,50); em Produtos valem as Preferências do navegador.',
  code: 'O código tem quatro caracteres. Conserve os dois zeros iniciais e o preço de A.',
  insert: 'Escolha a linha B antes de usar +↓. Se criou outra linha, reinicie e use X com preço 15.',
  sort: 'Clique no nome Preço até X ficar entre A e B.',
  manual: 'A seta descendente ainda indica ordenação. Clique de novo até a seta desaparecer.',
  undo: 'Dê foco à grelha e use Ctrl+Z. Apagar a linha não anula a criação.',
  double: 'Use Dobro como nome técnico e multiplique o preço de cada linha por dois, não um valor fixo.',
  override: 'Escolha a célula de B e o âmbito de registo. Os outros cinco valores têm de continuar iguais.',
  first: 'Desmarque os outros produtos e marque A na página 1.',
  page: 'Mantenha só A marcado e avance com o botão de página seguinte.',
  both: 'Volte à página 1 se necessário. Mantenha A e acrescente apenas F na página 2.',
  parallel: 'Use os dois painéis: 11 para A, 61 para F. Não aplique o mesmo preço aos dois.',
  common: 'Use Alteração comum, escolha definir em Taxa e conserve os preços individuais.',
  search: 'Use a pesquisa rápida com o código de moeda USD, sem filtros adicionais.',
  select: 'Mantenha USD na pesquisa e marque C, não D.',
  predict: 'Os produtos fora da pesquisa estão protegidos. Qual dos resultados ficou desmarcado?',
  remove: 'Confirme apenas com C marcado e D visível na pesquisa USD.',
  restore: 'A fotografia de registos deve repor F e o preço original de A, não só o formato.',
  pivot: 'Não use a contagem nem o total geral. Selecione Moeda em linhas e a soma de Preço nos valores.',
  pearson: 'Escolha explicitamente Pearson, não Automático. Use Preço e Dobro, não Taxa.',
  open_qtd: 'Na vista Estrutura, abra o detalhe do atributo qtd com ▶ ou duplo-clique.',
  identify_kind: 'Observe o tipo real de qtd na vista Estrutura e escolha number.',
  set_max_10: 'Altere o campo Max de qtd para 10 e clique em Guardar/Aplicar no painel.',
  reject_11: 'Abra um registo em «Testar em dados», escreva 11 em qtd e tente guardar.',
  accept_10: 'No diálogo de edição, escreva 10 em qtd e guarde o registo.',
  restore_copy: 'Clique em «Repor cópia inicial» para restaurar estrutura (max = 100) e registos originais.',
};

export function startSheetSession(id, notify, { onExit } = {}) {
  const actions = sheetActions.filter(([, ref]) => getAssociationForeignKey(ref.items[0], ref) === id);
  if (!actions.length) throw new Error('Aula inexistente');
  const session = { id };
  const root = document.querySelector('main');
  const query = (sel) => document.querySelector(sel);
  const st = initRelationInstance(root, trainingRelation(id));
  if (!st) throw new Error('Não foi possível preparar a folha de treino.');
  const liveSt = () => [...relationInstances.values()].find((s) => s.container === root) || st;
  const commands = query('#commands');
  let restoreInitialCopy = null;
  if (id === '64') {
    commands.innerHTML =
      '<button class="btn btn-outline" id="parallel">Edição paralela</button><button class="btn btn-outline" id="common">Alteração comum</button>';
    query('#parallel').onclick = () => showMultiEditDialog(st);
    query('#common').onclick = () => showGroupEditDialog(st);
  }
  if (id === '65') {
    commands.innerHTML =
      '<label>Previsão: <select id="predict"><option value="">—</option><option>C</option><option>D</option><option>C + D</option><option>A + B + D + E + F</option></select></label><button class="btn btn-outline" id="remove" disabled>Remover não marcados</button>';
    query('#remove').onclick = () => removeUnselectedRows(st, getSortedIndices(st), () => renderSpreadsheet(st));
  }
  if (id === '66') {
    const snapshot = {
      type: 'records',
      data: JSON.stringify(createSavedSnapshot(st, 'records')),
      datetime: new Date().toISOString(),
    };
    const format = { ...snapshot, type: 'format', data: JSON.stringify(createSavedSnapshot(st, 'format')) };
    st.relation.items.pop();
    st.relation.items[0][2] = 99;
    renderSpreadsheet(st);
    commands.innerHTML =
      '<button class="btn btn-outline" id="restore">Restaurar fotografia A–F</button><button class="btn btn-outline" id="format">Restaurar só o formato</button>';
    query('#format').onclick = () => restoreSavedSnapshot(st, format);
    query('#restore').onclick = () => restoreSavedSnapshot(st, snapshot);
  }
  if (id === '69') {
    session.initialCopy = initialExemploCopy();
    commands.innerHTML =
      '<label for="att-kind">Tipo real de qtd: <select id="att-kind" data-testid="select-att-kind"><option value="">—</option><option value="string">string</option><option value="int">int</option><option value="float">float</option><option value="number">number</option></select></label>' +
      '<button class="btn btn-outline" id="test-data" data-testid="button-test-data">Testar em dados</button>' +
      '<button class="btn btn-outline" id="restore-copy" data-testid="button-restore-copy">Repor cópia inicial</button>';
    restoreInitialCopy = () => {
      const cur = liveSt();
      const restored = structuredClone(session.initialCopy);
      cur.relation.columns = restored.columns;
      cur.relation.items = restored.items;
      cur.relation.options = restored.options;
      cur.relation.log = [];
      reinitRelationFromStructure(cur);
      tagRows();
    };
    query('#test-data').onclick = () => {
      const cur = liveSt();
      switchViewForInstance(cur, 'table');
      showRowEditDialog(cur, 0);
    };
    query('#restore-copy').onclick = restoreInitialCopy;
  }
  let index = 0,
    generation = 0,
    keyboardCell = null,
    demo = false;
  const current = () => actions[index];
  const send = (help = '', success = false, observed = '') => notify({ id: current()[0], help, success, observed });
  const tagRows = () => {
    const cur = liveSt();
    root.querySelectorAll('.spreadsheet-table tr[data-row-idx]').forEach((tr) => {
      tr.dataset.product = cur.relation.items[+tr.dataset.rowIdx]?.[0];
    });
    root.querySelectorAll('.structure-columns-table tbody tr').forEach((tr, i) => {
      const name = cur.columnNames?.[i];
      if (name) tr.dataset.attName = name;
    });
  };
  function ready() {
    tagRows();
    if (!current()) return;
    const { demo, milestone } = current()[3];
    const missing = demo.steps.some((step) => !query(step.target));
    send(missing ? 'Alvo indisponível. ' + hints[milestone.result] + ' Reinicie a aula.' : '');
  }
  setDemoModeDeps({
    reopenLessonPanel() {
      demo = false;
      ready();
    },
    showToast: () => send('Alvo indisponível. Reinicie a aula.'),
  });
  function showDemo() {
    if (!current() || demo) return;
    generation++;
    tagRows();
    if (current()[3].demo.steps.some((s) => !query(s.target))) {
      ready();
      return;
    }
    demo = true;
    enterDemoMode(current(), { ID: 0, Guide: 3 }, id, liveSt());
  }
  function hasOpenInternalOverlay() {
    return !!document.querySelector(
      '.nested-relation-dialog, .confirm-dialog, .ss-inline-editor, .structure-att-editor, .demo-overlay, .demo-banner, .detail-panel-overlay, [role="dialog"]',
    );
  }
  function onEscape(e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (demo || isDemoActive() || hasOpenInternalOverlay()) return;
    e.preventDefault();
    onExit?.();
  }
  function detect(e) {
    if (demo || isDemoActive() || !e.target.isConnected || e.isComposing) return;
    // Plain pagination redraws the table, not the spreadsheet. Keep the
    // exercise on its active grid, including when the learner goes back or after completion.
    if (id === '64' && e.type === 'click' && e.target.closest('.btn-page')) {
      setTimeout(() => {
        if (!root.isConnected) return;
        root.querySelector('.relation-table-container')?.replaceChildren();
        renderSpreadsheet(st);
        tagRows();
      }, 0);
    }
    if (!current()) return;
    const m = current()[3].milestone;
    const td = e.target.closest('td.ss-cell');
    if (
      e.type === 'keydown' &&
      td &&
      !e.target.closest('.ss-inline-editor') &&
      (e.key === 'F2' || e.key.length === 1)
    )
      keyboardCell = td;
    if (!milestoneEventArmed(m, e) || !milestoneSyncMatch(m, e)) return;
    tagRows();
    if (current()[3].demo.steps.some((step) => !query(step.target))) {
      ready();
      return;
    }
    const curBefore = liveSt();
    const before = observe(curBefore);
    const qtdIdx = curBefore.columnNames?.indexOf('qtd') ?? -1;
    const dlg = e.target.closest('.detail-panel-content, .nested-relation-dialog');
    const qtdEl =
      qtdIdx >= 0
        ? dlg?.querySelector(`input[data-col="${qtdIdx}"], select[data-col="${qtdIdx}"], textarea[data-col="${qtdIdx}"]`)
        : null;
    const attempt = {
      keyboard: !!td && keyboardCell === td,
      undo: e.ctrlKey || e.metaKey,
      value: e.target.value,
      col: Number(e.target.closest('th')?.dataset.col),
      command: e.target.closest('.mp-save-all') ? 'mp-save-all' : 'ge-save-all',
      records: e.target.id === 'restore',
      qtdInput: qtdEl ? qtdEl.value : '',
      structureTab: !!e.target.closest('.view-tab[data-view="structure"]'),
    };
    const token = ++generation;
    // Capture precedes the grid's commit. Check only the latest attempt after redraw.
    setTimeout(() => {
      if (generation !== token || demo || !root.isConnected) return;
      const curAfter = liveSt();
      if (m.result === 'manual' && attempt.col === 2 && observe(curAfter).order[0]?.direction === 'desc') return;
      tagRows();
      const verdict = evaluateStep(m.result, curAfter, before, attempt, session);
      if (!verdict.ok) {
        const prefix = verdict.observed ? `Lido: ${verdict.observed}. ` : '';
        send(`${prefix}${verdict.hint || hints[m.result]} Pode corrigir ou reiniciar a aula.`, false, verdict.observed || '');
        return;
      }
      if (m.result === 'predict') {
        query('#predict').disabled = true;
        query('#remove').disabled = false;
      }
      send('', true);
      index++;
      ready();
    }, 0);
  }
  const events = ['click', 'dblclick', 'keydown', 'input', 'change'];
  events.forEach((type) => document.addEventListener(type, detect, true));
  document.addEventListener('keydown', onEscape);
  ready();
  return {
    st,
    getState: liveSt,
    restoreInitialCopy,
    showDemo,
    dispose() {
      generation++;
      events.forEach((type) => document.removeEventListener(type, detect, true));
      document.removeEventListener('keydown', onEscape);
    },
  };
}
