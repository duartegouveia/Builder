import {
  getCurrentPage,
  getQuickSearchText,
  getSelectedRows,
  getSortCriteria,
  getSortedIndices,
  getUiState,
} from '../core/state.js';
import { getDerivedRecordOverride, resolveDerivedCell } from '../core/derived.js';

export function trainingRelation(id) {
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

export function observe(st) {
  const rows = st.relation.items;
  const ids = (indices) => Array.from(indices, (i) => rows[i]?.[0]);
  return {
    rows: rows.map((row) => row.slice()),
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

export function checkStep(result, st, before, attempt, session) {
  const after = observe(st);
  const expected = trainingRelation(session.id).items;
  const op = st.relation.log.slice(before.log).at(-1);

  const x = byId(after.rows, session.x);
  switch (result) {
    case 'price':
    case 'code': {
      const code = result === 'code';
      const col = code ? 'Código' : 'Preço';
      expected[0][2] = 12.5;
      if (code) expected[0][5] = '0012';
      return (
        matches(after.rows, expected) &&
        attempt.keyboard &&
        op?.op === 'inline_edit' &&
        op.id === 1 &&
        op.column === col &&
        after.visible.includes(1)
      );
    }
    case 'insert': {
      const added = after.rows.find((row) => !byId(before.rows, row[0]));
      if (
        !added ||
        added[0] == null ||
        added[1] !== 'X' ||
        added[2] !== 15 ||
        !matches(before.rows, expected) ||
        !after.undo ||
        after.undo === before.undo ||
        !manual(after, added[0])
      )
        return false;
      session.x = added[0];
      return true;
    }
    case 'sort':
      return (
        !!x &&
        attempt.col === 2 &&
        after.order.length === 1 &&
        after.order[0].column === 2 &&
        after.order[0].direction === 'asc' &&
        !same(before.order, after.order) &&
        same(after.visible, [1, session.x, 2, 3, 4, 5, 6]) &&
        same(after.sorted, after.visible)
      );
    case 'manual':
      return !!x && attempt.col === 2 && before.order[0]?.column === 2 && manual(after, session.x);
    case 'undo':
      return (
        attempt.undo &&
        manual(before, session.x) &&
        op?.op === 'undo_anchored_insert' &&
        op.id === session.x &&
        matches(after.rows, expected) &&
        same(after.visible, [1, 2, 3, 4, 5, 6])
      );
    case 'double':
    case 'override': {
      const override = result === 'override';
      const cfg = st.relation.columns.Dobro?.derived;
      if (
        !cfg?.formula ||
        cfg.mode !== 'spreadsheet' ||
        !matches(
          after.rows.map((r) => r.slice(0, 6)),
          expected,
        )
      )
        return false;
      if (
        override
          ? op?.op !== 'spreadsheet_edit_formula_override' ||
            String(op.record_id) !== '2' ||
            cfg.formula !== session.formula
          : before.formula || op?.op !== 'spreadsheet_add_formula_column'
      )
        return false;
      const ok = after.rows.every(([id, , price], i) => {
        const special = override && id === 2;
        const cell = resolveDerivedCell(st, i, st.columnNames.indexOf('Dobro'));
        return (
          !!getDerivedRecordOverride(cfg, id, 'Dobro') === special &&
          !cell?.error &&
          close(cell?.value, special ? 60 : 2 * price)
        );
      });
      if (ok) session.formula = cfg.formula;
      return ok;
    }
    case 'first':
      return (
        after.page === 1 && after.visible.includes(1) && !before.selected.includes(1) && same(after.selected, [1])
      );
    case 'page':
      return (
        before.page === 1 &&
        after.page === 2 &&
        same(before.selected, [1]) &&
        same(after.selected, [1]) &&
        same(after.visible, [6])
      );
    case 'both':
      return (
        after.page === 2 && same(after.visible, [6]) && same(before.selected, [1]) && same(after.selected, [1, 6])
      );
    case 'parallel':
    case 'common': {
      const common = result === 'common';
      if (
        attempt.command !== (common ? 'ge-save-all' : 'mp-save-all') ||
        !same(before.selected, [1, 6]) ||
        !same(after.selected, [1, 6])
      )
        return false;
      expected[0][2] = 11;
      expected[5][2] = 61;
      if (common) {
        if (byId(before.rows, 1)?.[2] !== 11 || byId(before.rows, 6)?.[2] !== 61) return false;
        expected[0][3] = expected[5][3] = 13;
      }
      return (
        [1, 6].some((id) => byId(before.rows, id)?.[common ? 3 : 2] !== byId(expected, id)[common ? 3 : 2]) &&
        matches(after.rows, expected)
      );
    }
    case 'search':
      return before.search !== 'USD' && usd(after);
    case 'select':
      return !before.selected.includes(3) && scoped(after);
    case 'predict':
      return attempt.value === 'D' && scoped(after);
    case 'remove':
      return (
        scoped(before) &&
        matches(before.rows, expected) &&
        op?.op === 'remove_unselected' &&
        same(op.removed_ids, [4]) &&
        matches(
          after.rows,
          expected.filter((row) => row[0] !== 4),
        ) &&
        same(after.visible, [3])
      );
    case 'restore':
      return (
        attempt.records &&
        !matches(before.rows, expected) &&
        matches(after.rows, expected) &&
        same(after.visible, [1, 2, 3, 4, 5, 6])
      );
    case 'pivot': {
      const p = after.pivot;
      return (
        !!p &&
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
        !!st.container.querySelector('.pivot-table-container tbody')
      );
    }
    case 'pearson': {
      const r = after.correlation;
      return (
        !!r &&
        r !== before.correlation &&
        matches(after.rows, expected) &&
        same(after.sorted, [1, 2, 3, 4, 5, 6]) &&
        r.method === 'pearson' &&
        same([...r.columns].sort(), ['Dobro', 'Preço']) &&
        close(r.value, 1) &&
        !!st.container.querySelector('.correlation-result .correlation-value')
      );
    }
    default:
      return false;
  }
}
