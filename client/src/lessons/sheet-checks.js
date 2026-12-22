import {
  getCurrentPage,
  getQuickSearchText,
  getSelectedRows,
  getSortCriteria,
  getSortedIndices,
  getUiState,
} from '../core/state.js';
import { getDerivedRecordOverride, resolveDerivedCell } from '../core/derived.js';
import { getNumberConfig, parseNumberInput, validateNumberValue } from '../core/validation.js';
import { getActiveKind } from '../core/column-introspection.js';
import exemploData from './exemplo.json' with { type: 'json' };

export function initialExemploCopy() {
  return structuredClone(exemploData);
}

export function trainingRelation(id) {
  if (String(id) === '69') return initialExemploCopy();
  const columns = { id: 'id', Produto: 'string', Preço: 'float', Taxa: 'int', Moeda: 'string', Código: 'string' };
  const items = [...'ABCDEF'].map((name, i) => [
    i + 1,
    name,
    (i + 1) * 10,
    [6, 23, 6, 23, 23, 23][i],
    i === 2 || i === 3 ? 'USD' : 'EUR',
    '',
  ]);
  if (['63', '67'].includes(id)) items[0][2] = 12.5;
  if (id === '68') {
    // Pairwise analysis consumes stored scalars, not derived placeholders.
    columns.Dobro = 'float';
    for (const row of items) row.push(2 * row[2]);
  }
  return {
    name: 'Treino',
    pot: 'relation',
    guid: '',
    columns,
    items,
    log: [],
    options: {},
    rel_options: {
      editable: true,
      show_natural_order: true,
      show_id: true,
      show_multicheck: true,
      single_item_mode: 'dialog',
      show_stats: false,
      general_view_options: [id === '67' ? 'Pivot' : id === '68' ? 'Analysis' : 'Spreadsheet'],
      general_always_visible_options: [],
      show_templates: false,
      uiState: {
        sortCriteria: [],
        pageSize: id === '64' ? 5 : 10,
        pivotConfig: { values: [{ column: null, aggregation: 'count' }] },
      },
    },
  };
}

function getOpenStructureAttribute(st) {
  const panel = st?.container?.querySelector('.view-structure');
  if (!panel || !panel.querySelector('.structure-att-editor')) return null;
  const openBtn = panel.querySelector('.structure-row-detail.open');
  const tr = openBtn?.closest('tr');
  if (tr?.dataset.attName) return tr.dataset.attName;
  const nameCell = tr?.querySelector('.struct-col-name');
  if (nameCell) {
    const input = nameCell.querySelector('input');
    return (input ? input.value : nameCell.textContent || '').trim() || null;
  }
  return null;
}

function numericCellValue(raw) {
  if (raw == null || raw === '') return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw === 'object' && 'value' in raw) return typeof raw.value === 'number' && Number.isFinite(raw.value) ? raw.value : null;
  const n = Number(String(raw).trim().replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function observe(st) {
  const rows = st.relation.items;
  const ids = (indices) => Array.from(indices, (i) => rows[i]?.[0]);
  const qtdCol = st.relation.columns?.qtd;
  return {
    rows: rows.map((row) => row.slice()),
    columns: structuredClone(st.relation.columns || {}),
    sorted: ids(getSortedIndices(st)),
    selected: ids(getSelectedRows(st)).sort(),
    search: getQuickSearchText(st),
    page: getCurrentPage(st),
    order: getSortCriteria(st).map((c) => ({ ...c })),
    visible: [...st.container.querySelectorAll('.spreadsheet-table tbody tr[data-row-idx]')].map(
      (tr) => rows[+tr.dataset.rowIdx]?.[0],
    ),
    pivot: st._lastPivotData,
    correlation: getUiState(st).analysisResult,
    log: st.relation.log.length,
    undo: st._ssUndoStack?.at(-1),
    formula: st.relation.columns.Dobro?.derived?.formula,
    qtdKind: qtdCol ? getActiveKind(qtdCol) : null,
    qtdMax: qtdCol?.number?.max ?? null,
    openAtt: getOpenStructureAttribute(st),
    hasEditor: !!st.container?.querySelector('.structure-att-editor'),
  };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const close = (value, n) => Number.isFinite(value) && Math.abs(value - n) < 1e-9;
const byId = (rows, id) => rows.find((r) => r[0] === id);
const matches = (rows, expected) =>
  rows.length === expected.length && expected.every((row) => same(byId(rows, row[0]), row));
const usd = (state) => state.search === 'USD' && same(state.sorted, [3, 4]) && same(state.visible, [3, 4]);
const scoped = (state) => usd(state) && same(state.selected, [3]);
const manual = (state, x) =>
  !state.order.length && same(state.sorted, [1, 2, x, 3, 4, 5, 6]) && same(state.visible, state.sorted);

const prodLabel = (rows, id) => {
  const row = byId(rows, id);
  return row ? String(row[1] ?? id) : String(id);
};
const prodList = (rows, ids) => ids.map((id) => prodLabel(rows, id)).join(', ') || 'nenhum';
const fmtVal = (v) => {
  if (v == null || v === '') return 'vazio';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v).replace('.', ',') : String(v);
  return JSON.stringify(v);
};
const colLabel = (st, idx) => (idx == null ? 'nenhuma' : st.columnNames?.[idx] ?? `col ${idx}`);
const orderLabel = (st, order) =>
  !order?.length
    ? 'manual (sem ordenação)'
    : order.map((c) => `${colLabel(st, c.column)} ${c.direction}`).join(', ');
const fail = (observed, hint) => ({ ok: false, observed, hint });
const pass = () => ({ ok: true });

export function evaluateStep(result, st, before, attempt, session) {
  const after = observe(st);
  const expected = trainingRelation(session.id).items;
  const op = st.relation.log.slice(before.log).at(-1);

  const x = byId(after.rows, session.x);
  switch (result) {
    case 'price':
    case 'code': {
      const code = result === 'code';
      const col = code ? 'Código' : 'Preço';
      const colIdx = code ? 5 : 2;
      expected[0][2] = 12.5;
      if (code) expected[0][5] = '0012';
      if (
        matches(after.rows, expected) &&
        attempt.keyboard &&
        op?.op === 'inline_edit' &&
        op.id === 1 &&
        op.column === col &&
        after.visible.includes(1)
      )
        return pass();
      const rowA = byId(after.rows, 1) || [];
      const editedOther = op?.op === 'inline_edit' && (op.id !== 1 || op.column !== col);
      const observed = editedOther
        ? `${op.column} de ${prodLabel(after.rows, op.id)} = ${fmtVal(op.new_value ?? byId(after.rows, op.id)?.[st.columnNames.indexOf(op.column)])}`
        : `${col} de A = ${fmtVal(rowA[colIdx])}`;
      if (!attempt.keyboard) {
        return fail(observed, `Edite diretamente na célula ${col} de A com F2 e teclado, sem usar a barra de fórmulas.`);
      }
      if (editedOther) {
        return fail(observed, `Edite a célula ${col} da linha A.`);
      }
      if (code) {
        if (rowA[2] !== 12.5) return fail(`Preço de A = ${fmtVal(rowA[2])}, Código de A = ${fmtVal(rowA[5])}`, 'Conserve o preço de A em 12,50.');
        if (String(rowA[5]) === '12') return fail(observed, 'Faltam os dois zeros iniciais: guarde 0012 com quatro caracteres.');
        if (rowA[5] !== '0012') return fail(observed, 'O código de A deve ficar exatamente em 0012.');
      } else if (rowA[2] !== 12.5) {
        return fail(observed, 'O preço de A deve ficar em 12,50 (use vírgula nos decimais).');
      }
      return fail(observed, `Altere apenas ${col} de A; os restantes registos têm de se manter intactos.`);
    }
    case 'insert': {
      const added = after.rows.find((row) => !byId(before.rows, row[0]));
      if (
        added &&
        added[0] != null &&
        added[1] === 'X' &&
        added[2] === 15 &&
        matches(before.rows, expected) &&
        after.undo &&
        after.undo !== before.undo &&
        manual(after, added[0])
      ) {
        session.x = added[0];
        return pass();
      }
      if (!added) {
        return fail(`registos = ${after.rows.length}`, 'Nenhum novo registo foi criado; selecione B e use +↓.');
      }
      const observed = `Produto = ${fmtVal(added[1])}, Preço = ${fmtVal(added[2])}, ordem = [${prodList(after.rows, after.visible)}]`;
      if (added[1] !== 'X' && added[2] === 15) {
        return fail(observed, 'O preço 15 está certo, mas falta o nome X em Produto.');
      }
      if (added[1] === 'X' && added[2] !== 15) {
        return fail(observed, 'O nome X está certo, mas falta definir Preço = 15.');
      }
      if (added[1] !== 'X' && added[2] !== 15) {
        return fail(observed, 'Defina Produto = X e Preço = 15 no novo registo.');
      }
      if (!manual(after, added[0])) {
        return fail(observed, 'O novo registo não ficou entre B e C; selecione B antes de usar +↓.');
      }
      return fail(observed, 'Os registos originais A–F foram alterados; reinicie e insira apenas X abaixo de B.');
    }
    case 'sort': {
      if (
        x &&
        attempt.col === 2 &&
        after.order.length === 1 &&
        after.order[0].column === 2 &&
        after.order[0].direction === 'asc' &&
        !same(before.order, after.order) &&
        same(after.visible, [1, session.x, 2, 3, 4, 5, 6]) &&
        same(after.sorted, after.visible)
      )
        return pass();
      const observed = `ordenação = ${orderLabel(st, after.order)}, ordem = [${prodList(after.rows, after.visible)}]`;
      if (attempt.col !== 2) {
        return fail(`coluna clicada = ${colLabel(st, attempt.col)}, ${observed}`, 'Clique no cabeçalho Preço, não noutra coluna.');
      }
      if (after.order[0]?.direction === 'desc') {
        return fail(observed, 'A ordenação está decrescente; clique até ficar crescente (A, X, B…).');
      }
      return fail(observed, 'Ordene Preço por valor crescente até X ficar entre A e B.');
    }
    case 'manual': {
      if (x && attempt.col === 2 && before.order[0]?.column === 2 && manual(after, session.x)) return pass();
      const observed = `ordenação = ${orderLabel(st, after.order)}, ordem = [${prodList(after.rows, after.visible)}]`;
      if (attempt.col !== 2) {
        return fail(`coluna clicada = ${colLabel(st, attempt.col)}, ${observed}`, 'Clique no cabeçalho Preço para retirar a ordenação.');
      }
      if (after.order.length > 0) {
        return fail(observed, 'A ordenação continua ativa; clique de novo em Preço até a seta desaparecer.');
      }
      return fail(observed, 'A ordem manual esperada é A, B, X, C, D, E, F.');
    }
    case 'undo': {
      if (
        attempt.undo &&
        manual(before, session.x) &&
        op?.op === 'undo_anchored_insert' &&
        op.id === session.x &&
        matches(after.rows, expected) &&
        same(after.visible, [1, 2, 3, 4, 5, 6])
      )
        return pass();
      const observed = `ordem = [${prodList(after.rows, after.visible)}], operação = ${op?.op || 'nenhuma'}`;
      if (!attempt.undo) {
        return fail(observed, 'Dê foco à grelha e use Ctrl+Z para anular a criação de X.');
      }
      if (!manual(before, session.x)) {
        return fail(observed, 'Regresse primeiro à ordem manual antes de premir Ctrl+Z.');
      }
      return fail(observed, 'Dê foco a uma célula da grelha e prima Ctrl+Z; apagar a linha não anula a criação.');
    }
    case 'double':
    case 'override': {
      const override = result === 'override';
      const cfg = st.relation.columns.Dobro?.derived;
      const dobroIdx = st.columnNames.indexOf('Dobro');
      const valAt = (id) => {
        const idx = after.rows.findIndex((r) => r[0] === id);
        if (idx < 0 || dobroIdx < 0) return null;
        return resolveDerivedCell(st, idx, dobroIdx);
      };
      const cellA = valAt(1);
      const cellB = valAt(2);
      const baseOk =
        !!cfg?.formula &&
        cfg.mode === 'spreadsheet' &&
        matches(
          after.rows.map((r) => r.slice(0, 6)),
          expected,
        );
      const opOk = override
        ? op?.op === 'spreadsheet_edit_formula_override' &&
          String(op.record_id) === '2' &&
          cfg?.formula === session.formula
        : !before.formula && op?.op === 'spreadsheet_add_formula_column';
      if (baseOk && opOk) {
        const ok = after.rows.every(([id, , price], i) => {
          const special = override && id === 2;
          const cell = resolveDerivedCell(st, i, dobroIdx);
          return (
            !!getDerivedRecordOverride(cfg, id, 'Dobro') === special &&
            !cell?.error &&
            close(cell?.value, special ? 60 : 2 * price)
          );
        });
        if (ok) {
          session.formula = cfg.formula;
          return pass();
        }
      }
      if (!override) {
        const observed = cfg
          ? `fórmula = ${fmtVal(cfg.formula)}, A = ${fmtVal(cellA?.value)}, B = ${fmtVal(cellB?.value)}`
          : 'coluna Dobro ausente';
        if (!cfg) return fail(observed, 'Use Dobro como nome técnico do campo calculado.');
        if (!cfg.formula) return fail(observed, 'Indique a fórmula =C1*2 para o campo Dobro.');
        if (close(cellA?.value, 25) && !close(cellB?.value, 40)) {
          return fail(observed, 'A deu 25, mas B não deu 40; multiplique o preço de cada linha por dois (=C1*2), não um valor fixo.');
        }
        if (!close(cellA?.value, 25)) {
          return fail(observed, 'O valor de A não ficou em 25; use a fórmula =C1*2.');
        }
        return fail(observed, 'Confirme que Dobro multiplica o preço de cada linha por 2 sem alterar os dados originais.');
      }
      const hasOverrideB = !!getDerivedRecordOverride(cfg, 2, 'Dobro');
      const observed = `Dobro(A) = ${fmtVal(cellA?.value)}, Dobro(B) = ${fmtVal(cellB?.value)}, exceção em B = ${hasOverrideB ? 'sim' : 'não'}`;
      if (op?.op !== 'spreadsheet_edit_formula_override') {
        return fail(observed, 'Escolha o âmbito «Só este registo» antes de confirmar na barra de fórmulas.');
      }
      if (String(op.record_id) !== '2') {
        return fail(observed, `A exceção foi aplicada em ${prodLabel(after.rows, Number(op.record_id))}; selecione a célula Dobro de B.`);
      }
      if (cfg?.formula !== session.formula) {
        return fail(observed, 'A fórmula geral da coluna mudou; conserve a fórmula geral e altere apenas B.');
      }
      if (!close(cellB?.value, 60)) {
        return fail(observed, 'O âmbito de registo está certo em B, mas o resultado deve ser 60 (=60).');
      }
      return fail(observed, 'Os outros cinco valores de Dobro têm de continuar iguais ao dobro do Preço.');
    }
    case 'first': {
      if (after.page === 1 && after.visible.includes(1) && !before.selected.includes(1) && same(after.selected, [1]))
        return pass();
      const observed = `página = ${after.page}, selecionados = [${prodList(after.rows, after.selected)}]`;
      if (after.page !== 1) return fail(observed, 'Volte à página 1 para selecionar A.');
      if (after.selected.includes(1) && after.selected.length > 1) {
        return fail(observed, 'A já está marcado; desmarque os outros produtos.');
      }
      return fail(observed, 'Desmarque os outros produtos e marque apenas A na página 1.');
    }
    case 'page': {
      if (
        before.page === 1 &&
        after.page === 2 &&
        same(before.selected, [1]) &&
        same(after.selected, [1]) &&
        same(after.visible, [6])
      )
        return pass();
      const observed = `página = ${after.page}, selecionados = [${prodList(after.rows, after.selected)}]`;
      if (after.page !== 2) return fail(observed, 'Avance para a página 2 com o botão ›.');
      return fail(observed, 'Mantenha apenas A marcado ao avançar para a página 2.');
    }
    case 'both': {
      if (after.page === 2 && same(after.visible, [6]) && same(before.selected, [1]) && same(after.selected, [1, 6]))
        return pass();
      const observed = `página = ${after.page}, selecionados = [${prodList(after.rows, after.selected)}]`;
      if (after.page !== 2) return fail(observed, 'Avance para a página 2 onde se encontra F.');
      if (after.selected.includes(6) && !after.selected.includes(1)) {
        return fail(observed, 'F está marcado, mas A perdeu a seleção; volte à página 1 e mantenha A marcado.');
      }
      if (after.selected.includes(1) && !after.selected.includes(6)) {
        return fail(observed, 'A continua marcado; falta marcar F na página 2.');
      }
      return fail(observed, 'Mantenha apenas A e F marcados.');
    }
    case 'parallel':
    case 'common': {
      const common = result === 'common';
      expected[0][2] = 11;
      expected[5][2] = 61;
      if (common) expected[0][3] = expected[5][3] = 13;
      const cmdOk = attempt.command === (common ? 'ge-save-all' : 'mp-save-all');
      const selOk = same(before.selected, [1, 6]) && same(after.selected, [1, 6]);
      const prePricesOk = !common || (byId(before.rows, 1)?.[2] === 11 && byId(before.rows, 6)?.[2] === 61);
      const changed = [1, 6].some((id) => byId(before.rows, id)?.[common ? 3 : 2] !== byId(expected, id)[common ? 3 : 2]);
      if (cmdOk && selOk && prePricesOk && changed && matches(after.rows, expected)) return pass();
      const aRow = byId(after.rows, 1) || [];
      const fRow = byId(after.rows, 6) || [];
      const cmdLabel = attempt.command === 'mp-save-all' ? 'Edição paralela' : 'Alteração comum';
      if (!common) {
        const observed = `comando = ${cmdLabel}, Preço(A) = ${fmtVal(aRow[2])}, Preço(F) = ${fmtVal(fRow[2])}`;
        if (!cmdOk) return fail(observed, 'Usou Alteração comum; neste passo abra Edição paralela.');
        if (!selOk) return fail(observed, 'Mantenha apenas A e F selecionados.');
        if (aRow[2] === 11 && fRow[2] !== 61) return fail(observed, 'O preço de A (11) está certo; falta definir 61 para F.');
        if (fRow[2] === 61 && aRow[2] !== 11) return fail(observed, 'O preço de F (61) está certo; falta definir 11 para A.');
        if (aRow[2] === fRow[2]) return fail(observed, 'Não aplique o mesmo preço aos dois; defina 11 para A e 61 para F.');
        return fail(observed, 'Defina apenas Preço = 11 para A e Preço = 61 para F, sem alterar outros campos.');
      }
      const observed = `comando = ${cmdLabel}, Taxa(A) = ${fmtVal(aRow[3])}, Taxa(F) = ${fmtVal(fRow[3])}, Preço(A) = ${fmtVal(aRow[2])}, Preço(F) = ${fmtVal(fRow[2])}`;
      if (!cmdOk) return fail(observed, 'Usou Edição paralela; neste passo abra Alteração comum.');
      if (!selOk) return fail(observed, 'Mantenha apenas A e F selecionados.');
      if (aRow[2] !== 11 || fRow[2] !== 61) return fail(observed, 'Conserve os preços individuais (A = 11 e F = 61) e altere apenas a Taxa.');
      if (aRow[3] !== 13 || fRow[3] !== 13) return fail(observed, 'Escolha definir em Taxa e guarde 13 para ambos.');
      return fail(observed, 'Altere apenas Taxa = 13 para A e F, mantendo os restantes campos intactos.');
    }
    case 'search': {
      if (before.search !== 'USD' && usd(after)) return pass();
      const observed = `pesquisa = ${fmtVal(after.search)}, visíveis = [${prodList(after.rows, after.visible)}]`;
      if (!after.search) return fail(observed, 'A pesquisa está vazia; escreva USD.');
      if (after.search !== 'USD') return fail(observed, 'Escreva exatamente USD na pesquisa rápida.');
      return fail(observed, 'Remova filtros adicionais para mostrar apenas C e D.');
    }
    case 'select': {
      if (!before.selected.includes(3) && scoped(after)) return pass();
      const observed = `pesquisa = ${fmtVal(after.search)}, selecionados = [${prodList(after.rows, after.selected)}]`;
      if (!usd(after)) return fail(observed, 'Mantenha USD na pesquisa rápida antes de selecionar C.');
      if (after.selected.includes(4) && !after.selected.includes(3)) {
        return fail(observed, 'Marcou D em vez de C; desmarque D e marque apenas C.');
      }
      if (after.selected.includes(3) && after.selected.length > 1) {
        return fail(observed, 'C já está marcado; desmarque os outros resultados.');
      }
      return fail(observed, 'Marque apenas C nos resultados USD.');
    }
    case 'predict': {
      if (attempt.value === 'D' && scoped(after)) return pass();
      const observed = `previsão = ${fmtVal(attempt.value)}`;
      if (!scoped(after)) return fail(observed, 'Mantenha USD na pesquisa e apenas C marcado.');
      if (attempt.value === 'C') return fail(observed, 'C está marcado, logo fica protegido; escolha o resultado visível desmarcado.');
      if (attempt.value === 'C + D') return fail(observed, 'C está marcado e não desaparece; apenas o resultado desmarcado será removido.');
      return fail(observed, 'Os produtos fora da pesquisa estão protegidos; escolha apenas o resultado visível desmarcado.');
    }
    case 'remove': {
      if (
        scoped(before) &&
        matches(before.rows, expected) &&
        op?.op === 'remove_unselected' &&
        same(op.removed_ids, [4]) &&
        matches(
          after.rows,
          expected.filter((row) => row[0] !== 4),
        ) &&
        same(after.visible, [3])
      )
        return pass();
      const observed = `removidos = [${prodList(before.rows, op?.removed_ids || [])}], visíveis = [${prodList(after.rows, after.visible)}]`;
      if (!scoped(before)) return fail(observed, 'Mantenha USD na pesquisa e apenas C marcado antes de remover.');
      return fail(observed, 'Confirme a remoção com apenas C marcado e D visível na pesquisa USD.');
    }
    case 'restore': {
      if (
        attempt.records &&
        !matches(before.rows, expected) &&
        matches(after.rows, expected) &&
        same(after.visible, [1, 2, 3, 4, 5, 6])
      )
        return pass();
      const observed = `ação = ${attempt.records ? 'Restaurar fotografia A–F' : 'Restaurar só o formato'}, registos = ${after.rows.length}, Preço(A) = ${fmtVal(byId(after.rows, 1)?.[2])}`;
      if (!attempt.records) {
        return fail(observed, 'Restaurar só o formato não repõe os dados; clique em «Restaurar fotografia A–F».');
      }
      return fail(observed, 'A fotografia de registos deve repor os seis produtos A–F e o preço original de A (10).');
    }
    case 'pivot': {
      const p = after.pivot;
      if (
        p &&
        p !== before.pivot &&
        matches(after.rows, expected) &&
        p.rowIdx === 4 &&
        p.colIdx === null &&
        p.aggregations.length === 1 &&
        p.aggregations[0].column === 2 &&
        p.aggregations[0].aggregation === 'sum' &&
        same(p.rowValuesArr, ['EUR', 'USD']) &&
        close(p.rowTotals[0].EUR, 142.5) &&
        close(p.rowTotals[0].USD, 70) &&
        st.container.querySelector('.pivot-table-container tbody')
      )
        return pass();
      const agg = p?.aggregations?.[0];
      const totals = p?.rowTotals?.[0]
        ? Object.entries(p.rowTotals[0])
            .map(([k, v]) => `${k}=${fmtVal(v)}`)
            .join(', ')
        : 'sem totais';
      const observed = `linhas = ${colLabel(st, p?.rowIdx)}, colunas = ${colLabel(st, p?.colIdx)}, valor = ${colLabel(st, agg?.column)}, agregação = ${agg?.aggregation || 'nenhuma'} (${totals})`;
      const missing = [];
      if (p?.rowIdx !== 4) missing.push('selecione Moeda em linhas');
      if (p?.colIdx !== null) missing.push('deixe colunas vazio');
      if (p?.aggregations?.length !== 1 || agg?.column !== 2) missing.push('escolha Preço nos valores');
      if (agg?.aggregation !== 'sum') missing.push('mude a agregação para soma');
      return fail(
        observed,
        missing.length ? `Falta ajustar na Pivot: ${missing.join('; ')}.` : 'Gere a tabela Pivot para confirmar EUR 142,50 e USD 70,00.',
      );
    }
    case 'pearson': {
      const r = after.correlation;
      if (
        r &&
        r !== before.correlation &&
        matches(after.rows, expected) &&
        same(after.sorted, [1, 2, 3, 4, 5, 6]) &&
        r.method === 'pearson' &&
        same([...r.columns].sort(), ['Dobro', 'Preço']) &&
        close(r.value, 1) &&
        st.container.querySelector('.correlation-result .correlation-value')
      )
        return pass();
      const observed = `método = ${r?.method || 'nenhum'}, par = ${r?.columns?.length ? r.columns.join(' / ') : 'nenhum'}${r?.value != null ? `, r = ${Number(r.value).toFixed(4)}` : ''}`;
      const missing = [];
      if (r?.method !== 'pearson') missing.push('escolha explicitamente o método Pearson');
      if (!same([...(r?.columns || [])].sort(), ['Dobro', 'Preço'])) missing.push('selecione o par Preço e Dobro');
      return fail(
        observed,
        missing.length ? `Falta ajustar na correlação: ${missing.join('; ')}.` : 'Calcule a correlação de Pearson para confirmar r = 1.',
      );
    }
    case 'open_qtd': {
      if (after.hasEditor && after.openAtt === 'qtd' && after.qtdKind === 'number') return pass();
      const observed = `atributo aberto = ${after.openAtt || 'nenhum'}`;
      if (after.openAtt && after.openAtt !== 'qtd') {
        return fail(observed, `Abriu o atributo ${after.openAtt}; abra o detalhe do atributo qtd na vista Estrutura.`);
      }
      return fail(observed, 'Abrir apenas o painel de Estrutura não chega; abra o detalhe do atributo qtd com ▶ ou duplo-clique.');
    }
    case 'identify_kind': {
      const realKind = after.qtdKind;
      if (realKind === 'number' && attempt.value === realKind) return pass();
      const observed = `tipo escolhido = ${fmtVal(attempt.value)} (tipo real = ${fmtVal(realKind)})`;
      if (attempt.value === 'int') {
        return fail(observed, 'Os valores 4, 8 e 6 são inteiros, mas o tipo real de qtd em Estrutura é number (que suporta min/max).');
      }
      return fail(observed, 'Inspecione o tipo real de qtd na vista Estrutura e selecione number.');
    }
    case 'set_max_10': {
      if (after.qtdKind === 'number' && before.qtdMax !== 10 && after.qtdMax === 10) return pass();
      const observed = `number.max = ${fmtVal(after.qtdMax)}`;
      if (attempt.structureTab || after.qtdMax === before.qtdMax) {
        return fail(observed, 'Nenhuma alteração efetiva foi aplicada no modelo; altere Max de qtd para 10 e clique em Guardar/Aplicar.');
      }
      return fail(observed, `O máximo no modelo ficou em ${fmtVal(after.qtdMax)}; defina number.max = 10 em qtd e aplique.`);
    }
    case 'reject_11': {
      const qtdCol = st.relation.columns?.qtd;
      const cfg = getNumberConfig(qtdCol);
      const errors11 = validateNumberValue(parseNumberInput('11', cfg), cfg);
      const triedVal = numericCellValue(attempt.qtdInput);
      const qtdIdx = st.columnNames.indexOf('qtd');
      const rowsUnchanged = same(after.rows, before.rows);
      const anyElevenSaved = qtdIdx >= 0 && after.rows.some((row) => numericCellValue(row[qtdIdx]) === 11);
      if (
        after.qtdMax === 10 &&
        triedVal === 11 &&
        errors11.includes('value_above_max') &&
        rowsUnchanged &&
        !anyElevenSaved
      ) {
        return pass();
      }
      if (anyElevenSaved || !errors11.includes('value_above_max')) {
        return fail(
          `valor 11 aceite (number.max = ${fmtVal(after.qtdMax)})`,
          'O valor 11 foi aceite pela validação em vez de recusado; confirme que number.max = 10 está aplicado no modelo.',
        );
      }
      if (triedVal !== 11) {
        return fail(
          `valor testado = ${fmtVal(attempt.qtdInput)}`,
          'Introduza exatamente 11 no campo qtd e tente guardar para confirmar a recusa acima do máximo 10.',
        );
      }
      return fail(
        `valor = ${fmtVal(attempt.qtdInput)}, number.max = ${fmtVal(after.qtdMax)}`,
        'A validação deve recusar 11 sem gravar o registo no modelo.',
      );
    }
    case 'accept_10': {
      const qtdCol = st.relation.columns?.qtd;
      const cfg = getNumberConfig(qtdCol);
      const errors10 = validateNumberValue(parseNumberInput('10', cfg), cfg);
      const triedVal = numericCellValue(attempt.qtdInput);
      const qtdIdx = st.columnNames.indexOf('qtd');
      const savedTenRow =
        qtdIdx >= 0 &&
        after.rows.some(
          (row, i) => numericCellValue(row[qtdIdx]) === 10 && numericCellValue(before.rows[i]?.[qtdIdx]) !== 10,
        );
      if (after.qtdMax === 10 && triedVal === 10 && errors10.length === 0 && savedTenRow) {
        return pass();
      }
      if (triedVal !== 10) {
        return fail(
          `valor tentado = ${fmtVal(attempt.qtdInput)}`,
          'Introduza exatamente 10 em qtd e guarde para confirmar que o valor limite é aceite.',
        );
      }
      return fail(
        `qtd = ${fmtVal(qtdIdx >= 0 ? numericCellValue(after.rows[0]?.[qtdIdx]) : null)}, number.max = ${fmtVal(after.qtdMax)}`,
        'O valor 10 não ficou gravado no modelo; confirme a gravação com qtd = 10.',
      );
    }
    case 'restore_copy': {
      const initial = session.initialCopy || initialExemploCopy();
      const structureRestored = same(after.columns, initial.columns);
      const itemsRestored = same(after.rows, initial.items);
      const hadChangesBefore = !same(before.columns, initial.columns) || !same(before.rows, initial.items);
      if (hadChangesBefore && structureRestored && itemsRestored) return pass();
      if (!structureRestored && !itemsRestored) {
        return fail(
          `number.max = ${fmtVal(after.qtdMax)}, registos = não repostos`,
          'A reposição não restaurou nem a estrutura nem os registos; use «Repor cópia inicial».',
        );
      }
      if (!structureRestored) {
        return fail(
          `number.max = ${fmtVal(after.qtdMax)}, registos = repostos`,
          'A reposição ficou incompleta: a estrutura inicial de qtd (number.max = 100) não foi restaurada.',
        );
      }
      if (!itemsRestored) {
        return fail(
          `number.max = ${fmtVal(after.qtdMax)}, registos = não repostos`,
          'A reposição ficou incompleta: os registos originais de exemplo.json não foram restaurados.',
        );
      }
      return fail(
        'estado já igual à cópia inicial',
        'Altere primeiro a estrutura e os dados antes de confirmar a reposição da cópia inicial.',
      );
    }
    default:
      return fail('passo desconhecido', 'Reinicie a aula.');
  }
}

export function checkStep(result, st, before, attempt, session) {
  return evaluateStep(result, st, before, attempt, session).ok;
}
