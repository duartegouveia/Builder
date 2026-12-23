import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { snapshotGlobals, restoreGlobalsAfter } from './helpers/test-isolation.js';
import {
  setClusteringDeps,
  runClustering,
  addClustersAsColumn,
  undoLastClusterSave,
  proposeClusterColumnNames,
  validateClusterColumnNames,
  validateClusteringSaveTargets
} from '../client/src/views/clustering.js';
import {
  getSortedIndices,
  setSortedIndices,
  getFilteredIndices,
  setFilteredIndices,
  getDiagramNodes,
  setDiagramNodes,
  getColumnsVisible,
  setColumnsVisible
} from '../client/src/core/state.js';
import { resolveColumnKind } from '../client/src/core/column-introspection.js';
import { logOperation } from '../client/src/core/utils.js';
import { showToast } from '../client/src/ui/dialogs.js';

const snapshot = snapshotGlobals();
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.org/' });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Event = dom.window.Event;
globalThis.KeyboardEvent = dom.window.KeyboardEvent;
globalThis.requestAnimationFrame = () => 0;

await import('../client/src/relation-translations.js');
window.currentLang = 'en';

function resolveAttColumnsSimple(columns) {
  const names = Object.keys(columns || {});
  const types = names.map(name => resolveColumnKind(columns[name]));
  const atts = names.map(name => columns[name]);
  return { names, types, atts };
}

function createCanvasStub(doc) {
  const canvas = doc.createElement('canvas');
  canvas.className = 'diagram-canvas';
  canvas.width = 400;
  canvas.height = 300;
  canvas.getContext = () => ({
    clearRect() {},
    fillRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    stroke() {},
    fillText() {},
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: ''
  });
  return canvas;
}

function createTestHarness(columns, items, opts = {}) {
  document.body.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'relation-root';
  container.innerHTML = `
    <div class="relation-table-container"></div>
    <div class="spreadsheet-table-container"></div>
    <textarea class="json-output-textarea"></textarea>
    <div class="view-analysis">
      <div class="analysis-clustering">
        <input class="tsne-clusters" value="${opts.clusters || 3}" />
        <input class="tsne-perplexity" value="${opts.perplexity || 3}" />
        <input class="tsne-iterations" value="${opts.iterations || 25}" />
        <div class="tsne-progress" style="display:none"></div>
        <button class="btn-clusters-as-column" disabled></button>
        <div class="diagram-result"></div>
      </div>
    </div>
  `;
  const diagramResult = container.querySelector('.diagram-result');
  diagramResult.appendChild(createCanvasStub(document));
  document.body.appendChild(container);

  const resolved = resolveAttColumnsSimple(columns);
  const st = {
    uid: 'rel-test-' + Math.random().toString(36).slice(2, 8),
    container,
    relation: {
      pot: 'relation',
      name: opts.name || 'rbtest_clusters',
      columns: { ...columns },
      items: items.map(r => [...r]),
      log: []
    },
    columnNames: [...resolved.names],
    columnTypes: [...resolved.types],
    columnAtts: [...resolved.atts],
    rel_options: opts.rel_options ? { ...opts.rel_options } : {}
  };

  const indices = opts.filteredIndices ? [...opts.filteredIndices] : items.map((_, i) => i);
  setFilteredIndices(st, [...indices]);
  setSortedIndices(st, [...indices]);
  if (opts.columnsVisible !== undefined) {
    setColumnsVisible(st, { ...opts.columnsVisible });
  }

  const events = {
    toasts: [],
    tableRenders: 0,
    spreadsheetRenders: 0,
    jsonUpdates: 0,
    depsRebuilt: 0,
    derivedCleared: 0
  };

  const renderSimpleGrid = (targetSel, currentSt) => {
    const host = currentSt.container.querySelector(targetSel);
    if (!host) return;
    const cv = getColumnsVisible(currentSt);
    const visNames = (cv && Object.keys(cv).length > 0)
      ? Object.keys(cv).filter(name => currentSt.columnNames.includes(name))
      : [...currentSt.columnNames];
    const header = visNames.map(n => `<th>${n}</th>`).join('');
    const body = currentSt.relation.items.map(row => {
      const cells = visNames.map(n => {
        const idx = currentSt.columnNames.indexOf(n);
        return `<td data-col="${n}">${row[idx] ?? ''}</td>`;
      }).join('');
      return `<tr>${cells}</tr>`;
    }).join('');
    host.innerHTML = `<table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`;
  };

  const updateJson = (currentSt) => {
    events.jsonUpdates += 1;
    const ta = currentSt.container.querySelector('.json-output-textarea');
    if (ta) {
      ta.value = JSON.stringify({
        columns: currentSt.relation.columns,
        items: currentSt.relation.items,
        columns_visible: getColumnsVisible(currentSt)
      });
    }
  };

  setClusteringDeps({
    state: st,
    el: (sel, s) => (s?.container || container).querySelector(sel),
    showToast: (msg, type, dur, options) => {
      events.toasts.push({ msg, type, dur, options });
      showToast(msg, type, dur, options);
    },
    logOperation,
    resolveColumnKind,
    resolveAttColumns: resolveAttColumnsSimple,
    buildColumnDependencies: () => { events.depsRebuilt += 1; },
    clearDerivedCache: () => { events.derivedCleared += 1; },
    notifyRelationMutated: (currentSt) => {
      events.derivedCleared += 1;
      updateJson(currentSt);
    },
    updateJsonOutput: updateJson,
    outputRelationState: updateJson,
    renderTable: (currentSt) => {
      events.tableRenders += 1;
      renderSimpleGrid('.relation-table-container', currentSt);
    },
    renderSpreadsheet: (currentSt) => {
      events.spreadsheetRenders += 1;
      renderSimpleGrid('.spreadsheet-table-container', currentSt);
    },
    getCurrentView: () => 'analysis',
    getSortedIndices,
    getFilteredIndices,
    setFilteredIndices,
    setSortedIndices,
    getDiagramNodes,
    setDiagramNodes,
    getColumnsVisible,
    setColumnsVisible
  });

  // Initial render of views and JSON so we can compare before/after.
  renderSimpleGrid('.relation-table-container', st);
  renderSimpleGrid('.spreadsheet-table-container', st);
  updateJson(st);

  return { st, events };
}

async function runClusteringAndWait(st) {
  runClustering(st);
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    const nodes = getDiagramNodes(st);
    if (Array.isArray(nodes) && nodes.length > 0) return nodes;
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  throw new Error('Timed out waiting for runClustering to finish');
}

function make11RowSetorData() {
  const columns = { id: 'id', x: 'int', y: 'int', cluster: 'string' };
  const items = [];
  for (let i = 0; i < 11; i++) {
    const x = i + 1;
    items.push([i + 1, x, 2 * x, `RBTEST setor ${i}`]);
  }
  return { columns, items };
}

function rowMapById(st) {
  const idIdx = st.columnTypes.indexOf('id');
  const map = new Map();
  for (const row of st.relation.items) {
    const rec = {};
    st.columnNames.forEach((name, idx) => { rec[name] = row[idx]; });
    map.set(row[idIdx], rec);
  }
  return map;
}

describe('Cluster save column protection (ANALYSIS-04/05)', () => {
  test('11-row RBTEST setor 0..10 reproduction preserves string cluster column and writes new suffixed columns + syncs all views', async () => {
    const { columns, items } = make11RowSetorData();
    const { st, events } = createTestHarness(columns, items, {
      columnsVisible: { id: 0, x: 0, y: 0, cluster: 0 }
    });

    const nodes = await runClusteringAndWait(st);
    assert.equal(nodes.length, 11);

    // Expected values keyed by row ID from the clustering nodes.
    const expectedById = new Map();
    for (const node of nodes) {
      const id = st.relation.items[node.idx][0];
      expectedById.set(id, {
        cluster: node.cluster + 1,
        x: Math.round((node.tsneX ?? node.x) * 1000) / 1000,
        y: Math.round((node.tsneY ?? node.y) * 1000) / 1000
      });
    }

    const res = addClustersAsColumn(st);
    assert.equal(res.ok, true);

    const dialog = document.querySelector('.cluster-save-dialog-overlay');
    assert.ok(dialog, 'confirmation dialog should open');
    assert.match(dialog.querySelector('.cluster-save-stat-affected').textContent, /11/);
    assert.match(dialog.querySelector('.cluster-save-stat-outside').textContent, /0/);
    assert.ok(dialog.querySelector('.cluster-save-conflict-notice'), 'conflict notice should be shown');
    assert.match(dialog.querySelector('.cluster-save-conflict-notice').textContent, /cluster/);

    const inputs = [...dialog.querySelectorAll('.cluster-col-name-input')];
    assert.deepEqual(inputs.map(i => i.value), ['cluster_2', 'cluster_x_2', 'cluster_y_2']);

    const types = [...dialog.querySelectorAll('.cluster-col-type-badge')].map(el => el.textContent);
    assert.deepEqual(types, ['int', 'float', 'float']);

    const confirmBtn = dialog.querySelector('.btn-cluster-save-confirm');
    assert.equal(confirmBtn.disabled, false);
    confirmBtn.click();

    // Dialog should close.
    assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);

    // Schema & types preserved and new columns added with correct types.
    assert.equal(st.relation.columns.cluster, 'string');
    assert.equal(st.relation.columns.cluster_2, 'int');
    assert.equal(st.relation.columns.cluster_x_2, 'float');
    assert.equal(st.relation.columns.cluster_y_2, 'float');
    assert.deepEqual(st.columnNames, ['id', 'x', 'y', 'cluster', 'cluster_2', 'cluster_x_2', 'cluster_y_2']);
    assert.deepEqual(st.columnTypes, ['id', 'int', 'int', 'string', 'int', 'float', 'float']);

    // Compare original texts and all 3 new cluster values by row ID.
    const byId = rowMapById(st);
    for (let i = 0; i < 11; i++) {
      const id = i + 1;
      const rec = byId.get(id);
      assert.equal(rec.cluster, `RBTEST setor ${i}`, `row ${id} original string must remain intact`);
      const exp = expectedById.get(id);
      assert.equal(rec.cluster_2, exp.cluster);
      assert.equal(rec.cluster_x_2, exp.x);
      assert.equal(rec.cluster_y_2, exp.y);
    }

    // Visibility updated.
    assert.deepEqual(getColumnsVisible(st), {
      id: 0, x: 0, y: 0, cluster: 0, cluster_2: 0, cluster_x_2: 0, cluster_y_2: 0
    });

    // Table, Spreadsheet, JSON, and operation log all updated together.
    assert.ok(events.tableRenders >= 1);
    assert.ok(events.spreadsheetRenders >= 1);
    assert.ok(events.depsRebuilt >= 1);
    const tableHeaders = [...st.container.querySelectorAll('.relation-table-container th')].map(th => th.textContent);
    const sheetHeaders = [...st.container.querySelectorAll('.spreadsheet-table-container th')].map(th => th.textContent);
    assert.deepEqual(tableHeaders, ['id', 'x', 'y', 'cluster', 'cluster_2', 'cluster_x_2', 'cluster_y_2']);
    assert.deepEqual(sheetHeaders, ['id', 'x', 'y', 'cluster', 'cluster_2', 'cluster_x_2', 'cluster_y_2']);

    const jsonState = JSON.parse(st.container.querySelector('.json-output-textarea').value);
    assert.equal(jsonState.columns.cluster, 'string');
    assert.equal(jsonState.columns.cluster_2, 'int');
    assert.equal(jsonState.items[0][3], 'RBTEST setor 0');

    const logEntry = st.relation.log.find(e => e.op === 'clusters_as_column');
    assert.ok(logEntry, 'operation log should record clusters_as_column');
    assert.deepEqual(logEntry.columns, ['cluster_2', 'cluster_x_2', 'cluster_y_2']);
    assert.equal(logEntry.affected_rows, 11);
    assert.equal(logEntry.outside_filter_rows, 0);
  });

  test('proposes common free suffix for separate collisions on cluster, cluster_x, cluster_y, and skips occupied suffixes', () => {
    assert.deepEqual(proposeClusterColumnNames(['id', 'x', 'y']), {
      names: ['cluster', 'cluster_x', 'cluster_y'],
      suffix: null,
      defaultCollisions: []
    });

    assert.deepEqual(proposeClusterColumnNames(['id', 'cluster']), {
      names: ['cluster_2', 'cluster_x_2', 'cluster_y_2'],
      suffix: 2,
      defaultCollisions: ['cluster']
    });

    assert.deepEqual(proposeClusterColumnNames(['id', 'cluster_x']), {
      names: ['cluster_2', 'cluster_x_2', 'cluster_y_2'],
      suffix: 2,
      defaultCollisions: ['cluster_x']
    });

    assert.deepEqual(proposeClusterColumnNames(['id', 'cluster_y']), {
      names: ['cluster_2', 'cluster_x_2', 'cluster_y_2'],
      suffix: 2,
      defaultCollisions: ['cluster_y']
    });

    assert.deepEqual(proposeClusterColumnNames(['id', 'cluster', 'cluster_x_2']), {
      names: ['cluster_3', 'cluster_x_3', 'cluster_y_3'],
      suffix: 3,
      defaultCollisions: ['cluster']
    });
  });

  test('separate collisions on cluster_x and cluster_y preserve existing columns via dialog', async () => {
    for (const collidingCol of ['cluster_x', 'cluster_y']) {
      const columns = { id: 'id', x: 'int', y: 'int', [collidingCol]: 'string' };
      const items = [1, 2, 3, 4, 5, 6].map(i => [i, i, i * 3, `keep_${collidingCol}_${i}`]);
      const { st } = createTestHarness(columns, items);
      await runClusteringAndWait(st);

      const res = addClustersAsColumn(st);
      assert.equal(res.ok, true);
      const dialog = document.querySelector('.cluster-save-dialog-overlay');
      const inputs = [...dialog.querySelectorAll('.cluster-col-name-input')];
      assert.deepEqual(inputs.map(i => i.value), ['cluster_2', 'cluster_x_2', 'cluster_y_2']);
      assert.match(dialog.querySelector('.cluster-save-conflict-notice').textContent, new RegExp(collidingCol));

      dialog.querySelector('.btn-cluster-save-confirm').click();

      assert.equal(st.relation.columns[collidingCol], 'string');
      assert.equal(st.relation.columns.cluster_2, 'int');
      assert.equal(st.relation.columns.cluster_x_2, 'float');
      assert.equal(st.relation.columns.cluster_y_2, 'float');
      const byId = rowMapById(st);
      for (let i = 1; i <= 6; i++) {
        assert.equal(byId.get(i)[collidingCol], `keep_${collidingCol}_${i}`);
        assert.equal(typeof byId.get(i).cluster_2, 'number');
      }
    }
  });

  test('no-collision path proposes default names with no conflict notice and writes cleanly', async () => {
    const columns = { id: 'id', x: 'int', y: 'int' };
    const items = [1, 2, 3, 4, 5, 6].map(i => [i, i, i * 2]);
    const { st } = createTestHarness(columns, items);
    await runClusteringAndWait(st);

    const res = addClustersAsColumn(st);
    assert.equal(res.ok, true);
    const dialog = document.querySelector('.cluster-save-dialog-overlay');
    assert.equal(dialog.querySelector('.cluster-save-conflict-notice'), null);
    const inputs = [...dialog.querySelectorAll('.cluster-col-name-input')];
    assert.deepEqual(inputs.map(i => i.value), ['cluster', 'cluster_x', 'cluster_y']);

    dialog.querySelector('.btn-cluster-save-confirm').click();
    assert.deepEqual(st.columnNames, ['id', 'x', 'y', 'cluster', 'cluster_x', 'cluster_y']);
    assert.deepEqual(st.columnTypes, ['id', 'int', 'int', 'int', 'float', 'float']);
  });

  test('dialog live validation blocks empty names, existing-column collisions, and inter-destination duplicates', async () => {
    const { columns, items } = make11RowSetorData();
    const { st } = createTestHarness(columns, items);
    await runClusteringAndWait(st);

    addClustersAsColumn(st);
    const dialog = document.querySelector('.cluster-save-dialog-overlay');
    const inputs = [...dialog.querySelectorAll('.cluster-col-name-input')];
    const confirmBtn = dialog.querySelector('.btn-cluster-save-confirm');

    const setInput = (idx, val) => {
      inputs[idx].value = val;
      inputs[idx].dispatchEvent(new Event('input', { bubbles: true }));
    };

    // Empty name blocks confirm.
    setInput(0, '   ');
    assert.equal(confirmBtn.disabled, true);

    // Collision with existing column blocks confirm.
    setInput(0, 'cluster');
    assert.equal(confirmBtn.disabled, true);

    // Inter-destination duplicate blocks confirm.
    setInput(0, 'my_grp');
    setInput(1, 'my_grp');
    assert.equal(confirmBtn.disabled, true);

    // Valid custom names re-enable confirm and commit under those custom names.
    setInput(1, 'my_grp_x');
    setInput(2, 'my_grp_y');
    assert.equal(confirmBtn.disabled, false);

    confirmBtn.click();
    assert.deepEqual(st.columnNames.slice(-3), ['my_grp', 'my_grp_x', 'my_grp_y']);
    assert.equal(st.relation.columns.cluster, 'string');
  });

  test('row reordering after clustering writes each node to the right row by stable key (persistent ID and ID-less)', async () => {
    // 1. With persistent ID column
    const { columns, items } = make11RowSetorData();
    const { st } = createTestHarness(columns, items);
    const nodes = await runClusteringAndWait(st);

    const expectedById = new Map();
    for (const node of nodes) {
      const id = st.relation.items[node.idx][0];
      expectedById.set(id, {
        cluster: node.cluster + 1,
        x: Math.round((node.tsneX ?? node.x) * 1000) / 1000,
        y: Math.round((node.tsneY ?? node.y) * 1000) / 1000
      });
    }

    // Reverse the items array after clustering!
    st.relation.items.reverse();

    const res = addClustersAsColumn(st);
    assert.equal(res.ok, true);
    document.querySelector('.btn-cluster-save-confirm').click();

    const byId = rowMapById(st);
    for (let i = 0; i < 11; i++) {
      const id = i + 1;
      const rec = byId.get(id);
      assert.equal(rec.cluster, `RBTEST setor ${i}`);
      assert.equal(rec.cluster_2, expectedById.get(id).cluster);
      assert.equal(rec.cluster_x_2, expectedById.get(id).x);
      assert.equal(rec.cluster_y_2, expectedById.get(id).y);
    }

    // 2. Without an ID column (WeakMap session identity)
    const idLessCols = { x: 'int', y: 'int', cluster: 'string' };
    const idLessItems = [1, 2, 3, 4, 5, 6].map(i => [i, i * 2, `setor_${i}`]);
    const { st: st2 } = createTestHarness(idLessCols, idLessItems);
    const nodes2 = await runClusteringAndWait(st2);

    const expectedByLabel = new Map();
    for (const node of nodes2) {
      const label = st2.relation.items[node.idx][2];
      expectedByLabel.set(label, {
        cluster: node.cluster + 1,
        x: Math.round((node.tsneX ?? node.x) * 1000) / 1000,
        y: Math.round((node.tsneY ?? node.y) * 1000) / 1000
      });
    }

    // Reorder ID-less rows in place.
    st2.relation.items.reverse();

    const res2 = addClustersAsColumn(st2);
    assert.equal(res2.ok, true);
    document.querySelector('.btn-cluster-save-confirm').click();

    for (const row of st2.relation.items) {
      const label = row[2];
      const exp = expectedByLabel.get(label);
      assert.equal(row[3], exp.cluster);
      assert.equal(row[4], exp.x);
      assert.equal(row[5], exp.y);
    }
  });

  test('partial filter reports affected and outside-filter counts and writes null to rows outside filter', async () => {
    const { columns, items } = make11RowSetorData();
    const { st } = createTestHarness(columns, items, {
      filteredIndices: [0, 1, 2, 3, 4, 5, 6]
    });
    await runClusteringAndWait(st);

    const res = addClustersAsColumn(st);
    assert.equal(res.ok, true);
    const dialog = document.querySelector('.cluster-save-dialog-overlay');
    assert.match(dialog.querySelector('.cluster-save-stat-affected').textContent, /7/);
    assert.match(dialog.querySelector('.cluster-save-stat-outside').textContent, /4/);

    dialog.querySelector('.btn-cluster-save-confirm').click();

    const byId = rowMapById(st);
    for (let id = 1; id <= 7; id++) {
      assert.equal(typeof byId.get(id).cluster_2, 'number');
    }
    for (let id = 8; id <= 11; id++) {
      assert.equal(byId.get(id).cluster_2, null);
      assert.equal(byId.get(id).cluster_x_2, null);
      assert.equal(byId.get(id).cluster_y_2, null);
    }
  });

  test('stale input, missing key, and duplicate key reject save without mutating state', async () => {
    // 1. Stale input value
    {
      const { columns, items } = make11RowSetorData();
      const { st, events } = createTestHarness(columns, items);
      await runClusteringAndWait(st);
      const beforeCols = { ...st.relation.columns };

      // Edit an input value after clustering.
      st.relation.items[0][1] = 999;

      const res = addClustersAsColumn(st);
      assert.equal(res.ok, false);
      assert.equal(res.reason, 'stale_input');
      assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);
      assert.deepEqual(st.relation.columns, beforeCols);
      assert.equal(st.relation.log.length, 0);
      assert.ok(events.toasts.some(toast => toast.type === 'warning'));
    }

    // 2. Missing key (row deleted)
    {
      const { columns, items } = make11RowSetorData();
      const { st, events } = createTestHarness(columns, items);
      await runClusteringAndWait(st);
      const beforeCols = { ...st.relation.columns };

      st.relation.items.pop();

      const res = addClustersAsColumn(st);
      assert.equal(res.ok, false);
      assert.equal(res.reason, 'missing_key');
      assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);
      assert.deepEqual(st.relation.columns, beforeCols);
      assert.equal(st.relation.log.length, 0);
      assert.ok(events.toasts.some(toast => toast.type === 'warning'));
    }

    // 3. Duplicate key
    {
      const { columns, items } = make11RowSetorData();
      const { st, events } = createTestHarness(columns, items);
      await runClusteringAndWait(st);
      const beforeCols = { ...st.relation.columns };

      // Duplicate row with ID 1.
      st.relation.items.push([1, 99, 198, 'duplicate']);

      const res = addClustersAsColumn(st);
      assert.equal(res.ok, false);
      assert.equal(res.reason, 'duplicate_key');
      assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);
      assert.deepEqual(st.relation.columns, beforeCols);
      assert.equal(st.relation.log.length, 0);
      assert.ok(events.toasts.some(toast => toast.type === 'warning'));
    }
  });

  test('Cancel button and Escape key dismiss dialog with zero mutations', async () => {
    const { columns, items } = make11RowSetorData();
    const { st } = createTestHarness(columns, items, {
      columnsVisible: { id: 0, x: 0, y: 0, cluster: 0 }
    });
    await runClusteringAndWait(st);

    const snapCols = { ...st.relation.columns };
    const snapCv = { ...getColumnsVisible(st) };
    const snapItems = st.relation.items.map(r => [...r]);

    // 1. Cancel button
    addClustersAsColumn(st);
    assert.ok(document.querySelector('.cluster-save-dialog-overlay'));
    document.querySelector('.btn-cluster-save-cancel').click();
    assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);
    assert.deepEqual(st.relation.columns, snapCols);
    assert.deepEqual(getColumnsVisible(st), snapCv);
    assert.deepEqual(st.relation.items, snapItems);
    assert.equal(st.relation.log.length, 0);

    // 2. Escape key
    addClustersAsColumn(st);
    assert.ok(document.querySelector('.cluster-save-dialog-overlay'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(document.querySelector('.cluster-save-dialog-overlay'), null);
    assert.deepEqual(st.relation.columns, snapCols);
    assert.deepEqual(getColumnsVisible(st), snapCv);
    assert.deepEqual(st.relation.items, snapItems);
    assert.equal(st.relation.log.length, 0);
  });

  test('Undo restores columns, visibility, row data, Table, Spreadsheet, JSON, and logs clusters_as_column_undo', async () => {
    const { columns, items } = make11RowSetorData();
    const { st, events } = createTestHarness(columns, items, {
      columnsVisible: { id: 0, x: 0, y: 0, cluster: 0 }
    });
    await runClusteringAndWait(st);

    const snapCols = { ...st.relation.columns };
    const snapCv = { ...getColumnsVisible(st) };
    const snapItems = st.relation.items.map(r => [...r]);

    addClustersAsColumn(st);
    document.querySelector('.btn-cluster-save-confirm').click();

    assert.equal(st.columnNames.length, 7);
    const toastActionBtn = document.querySelector('.toast-action');
    assert.ok(toastActionBtn, 'Undo action button should appear on toast');

    const rendersBeforeUndo = {
      table: events.tableRenders,
      sheet: events.spreadsheetRenders,
      json: events.jsonUpdates
    };

    // Trigger Undo via the toast button.
    toastActionBtn.click();

    assert.deepEqual(st.relation.columns, snapCols);
    assert.deepEqual(st.columnNames, ['id', 'x', 'y', 'cluster']);
    assert.deepEqual(st.columnTypes, ['id', 'int', 'int', 'string']);
    assert.deepEqual(getColumnsVisible(st), snapCv);
    assert.deepEqual(st.relation.items, snapItems);

    assert.ok(events.tableRenders > rendersBeforeUndo.table);
    assert.ok(events.spreadsheetRenders > rendersBeforeUndo.sheet);
    assert.ok(events.jsonUpdates > rendersBeforeUndo.json);

    const tableHeaders = [...st.container.querySelectorAll('.relation-table-container th')].map(th => th.textContent);
    const sheetHeaders = [...st.container.querySelectorAll('.spreadsheet-table-container th')].map(th => th.textContent);
    assert.deepEqual(tableHeaders, ['id', 'x', 'y', 'cluster']);
    assert.deepEqual(sheetHeaders, ['id', 'x', 'y', 'cluster']);

    const jsonState = JSON.parse(st.container.querySelector('.json-output-textarea').value);
    assert.deepEqual(jsonState.columns, snapCols);
    assert.deepEqual(jsonState.items, snapItems);

    const undoLog = st.relation.log.find(e => e.op === 'clusters_as_column_undo');
    assert.ok(undoLog, 'operation log should record clusters_as_column_undo');
    assert.deepEqual(undoLog.columns, ['cluster_2', 'cluster_x_2', 'cluster_y_2']);

    // Second undo is a safe no-op.
    assert.equal(undoLastClusterSave(st), false);
  });

  test('validateClusterColumnNames helper catches empty, existing, and duplicate names', () => {
    const res = validateClusterColumnNames(['', 'cluster', 'dup'], ['cluster']);
    assert.equal(res.valid, false);
    assert.equal(res.perColumn[0].reason, 'empty');
    assert.equal(res.perColumn[1].reason, 'exists');
    assert.equal(res.perColumn[2].ok, true);

    const dup = validateClusterColumnNames(['a', 'a', 'b'], []);
    assert.equal(dup.valid, false);
    assert.equal(dup.perColumn[0].reason, 'duplicate');
    assert.equal(dup.perColumn[1].reason, 'duplicate');
  });
});

restoreGlobalsAfter(snapshot);
