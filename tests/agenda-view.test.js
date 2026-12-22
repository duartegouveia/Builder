import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import { setCellRendererDeps } from '../client/src/ui/cell-renderers.js';
import {
  setAgendaDeps,
  extractAgendaDates,
  parseAgendaCellDate,
  formatAgendaCellSummary,
  renderAgendaView
} from '../client/src/views/agenda.js';

const transCtx = {
  window: {},
  document: { querySelectorAll: () => [], addEventListener: () => {} },
  localStorage: { getItem: () => null, setItem: () => {} }
};
vm.runInNewContext(
  fs.readFileSync(new URL('../client/src/relation-translations.js', import.meta.url), 'utf8'),
  transCtx
);
const RELATION_TRANSLATIONS = transCtx.window.RELATION_TRANSLATIONS;

const agendaWidgetSrc = fs.readFileSync(new URL('../client/src/relation-agenda.js', import.meta.url), 'utf8');

function translate(key) {
  const entry = RELATION_TRANSLATIONS[key];
  if (!entry) return key;
  return entry.pt || entry.en || key;
}

function translateFmt(key, params = {}) {
  let out = translate(key);
  for (const [k, v] of Object.entries(params)) {
    out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
  }
  return out;
}

function buildProjectState(itemsOverride) {
  const ownerAtt = {
    attribute_kind: ['association'],
    name: { pt: 'Dono', en: 'Owner' },
    association: {
      counterparts: [{ counterpart_entity: 'person', counterpart_display_atts: ['name'] }]
    }
  };
  const startAtt = { attribute_kind: ['date'], name: { pt: 'Data de Início', en: 'Start Date' } };
  const endAtt = { attribute_kind: ['date'], name: { pt: 'Data de Fim', en: 'End Date' } };
  const codeAtt = { attribute_kind: ['string'], name: { pt: 'Código', en: 'Code' } };
  const nameAtt = { attribute_kind: ['string'], name: { pt: 'Nome', en: 'Name' } };
  const idAtt = { attribute_kind: ['id'], name: { pt: 'ID', en: 'ID' } };

  const defaultItems = [
    [
      '1',
      'PRJ-A',
      'Projeto A',
      '2026-12-21',
      '2026-12-22',
      { items: [['a1', 'person', '10']] }
    ],
    [
      '2',
      'PRJ-B',
      'Projeto B',
      '2026-12-22',
      '2026-12-23',
      { items: [['a2', 'person', '20']] }
    ]
  ];

  return {
    relation: {
      name: 'project',
      columns: {
        id: idAtt,
        code: codeAtt,
        name: nameAtt,
        start_date: startAtt,
        end_date: endAtt,
        owner: ownerAtt
      },
      items: itemsOverride !== undefined ? itemsOverride : defaultItems
    },
    columnNames: ['id', 'code', 'name', 'start_date', 'end_date', 'owner'],
    columnTypes: ['id', 'string', 'string', 'date', 'date', 'relation'],
    columnAtts: [idAtt, codeAtt, nameAtt, startAtt, endAtt, ownerAtt],
    rel_options: {
      editable: true,
      agenda_config: { viewMode: 'month', year: 2026, month: 11, day: 22 }
    }
  };
}

describe('Agenda view — civil dates, event list, legend sync, scales & empty states', () => {
  let dom;
  let origWindow, origDocument, origHTMLElement, origLocalStorage;
  let switchedViews;
  let rowOps;

  beforeEach(() => {
    dom = new JSDOM('<!doctype html><html><body><div class="view-agenda"></div></body></html>', {
      url: 'http://localhost/'
    });
    origWindow = globalThis.window;
    origDocument = globalThis.document;
    origHTMLElement = globalThis.HTMLElement;
    origLocalStorage = globalThis.localStorage;

    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.localStorage = dom.window.localStorage;

    dom.window.currentLang = 'pt';
    dom.window.t = translate;
    dom.window.tf = translateFmt;

    // Load the relation-agenda.js widget into jsdom window
    // Strip dynamic import('./calendar-engine.js') rejection noise by letting ensureEngine fail softly
    const widgetFn = new dom.window.Function('window', 'document', 'localStorage', agendaWidgetSrc);
    widgetFn(dom.window, dom.window.document, dom.window.localStorage);

    setCellRendererDeps({
      all_entities: {
        person: {
          name: 'person',
          columns: {
            id: { attribute_kind: ['id'] },
            name: { attribute_kind: ['string'] }
          },
          items: [
            ['10', 'João Costa'],
            ['20', 'Maria Silva']
          ]
        }
      }
    });

    switchedViews = [];
    rowOps = [];

    setAgendaDeps({
      elMain: (sel) => document.querySelector(sel),
      t: translate,
      tf: translateFmt,
      switchView: (v) => switchedViews.push(v),
      handleRowOperation: (st, idx, action) => rowOps.push({ idx, action })
    });
  });

  afterEach(() => {
    const viewAgenda = document.querySelector('.view-agenda');
    if (viewAgenda && typeof viewAgenda._agendaCleanup === 'function') {
      viewAgenda._agendaCleanup();
    }
    globalThis.window = origWindow;
    globalThis.document = origDocument;
    globalThis.HTMLElement = origHTMLElement;
    globalThis.localStorage = origLocalStorage;
    dom.window.close();
  });

  it('parses civil date-only strings without UTC day shift and extracts time when datetime has time', () => {
    assert.deepEqual(parseAgendaCellDate('2026-12-22', 'date'), { date: '2026-12-22', time: null });
    assert.deepEqual(parseAgendaCellDate('2026-12-22T00:00:00Z', 'date'), { date: '2026-12-22', time: null });
    assert.deepEqual(parseAgendaCellDate('2026-12-22T09:30', 'datetime'), { date: '2026-12-22', time: '09:30' });
  });

  it('shows End of A and Start of B on Dec 22 with Owner association summary (never [object Object]), updates open detail on legend toggle, and closes on Escape', () => {
    const st = buildProjectState();
    const dateSets = extractAgendaDates(st);
    assert.equal(dateSets.length, 2);
    assert.equal(dateSets[0].role, 'start');
    assert.equal(dateSets[1].role, 'end');

    renderAgendaView(st);

    // Day 22 cell must show count 2 and accessible aria-label
    const cell22 = document.querySelector('[data-testid="agenda-cell-2026-12-22"]');
    assert.ok(cell22, 'Dec 22 cell should render');
    assert.equal(cell22.querySelector('[data-testid="agenda-day-count"]')?.textContent, '2');
    assert.match(cell22.getAttribute('aria-label') || '', /2 eventos/);

    // Click Dec 22 -> shows 2 events: Start of B and End of A, with Owner names (NOT [object Object])
    cell22.click();
    const detailItems = Array.from(document.querySelectorAll('[data-testid="agenda-event-item"]'));
    assert.equal(detailItems.length, 2);

    const parsedEvents = detailItems.map((li) => ({
      role: li.querySelector('[data-testid="agenda-event-role"]')?.textContent,
      code: li.querySelector('[data-testid="agenda-event-code"]')?.textContent,
      name: li.querySelector('[data-testid="agenda-event-name"]')?.textContent,
      meta: li.querySelector('[data-testid="agenda-event-meta"]')?.textContent
    }));

    const evA = parsedEvents.find((e) => e.code === 'PRJ-A');
    const evB = parsedEvents.find((e) => e.code === 'PRJ-B');
    assert.ok(evA, 'Event for A should be listed on Dec 22');
    assert.equal(evA.role, 'Fim');
    assert.equal(evA.name, 'Projeto A');
    assert.match(evA.meta, /Dono: João Costa/);
    assert.ok(!evA.meta.includes('[object Object]'));

    assert.ok(evB, 'Event for B should be listed on Dec 22');
    assert.equal(evB.role, 'Início');
    assert.equal(evB.name, 'Projeto B');
    assert.match(evB.meta, /Dono: Maria Silva/);
    assert.ok(!evB.meta.includes('[object Object]'));

    // Toggle off End Date (legend-toggle-1) -> calendar count drops to 1 AND open detail leaves ONLY B
    const endToggle = document.querySelector('[data-testid="legend-toggle-1"]');
    assert.ok(endToggle);
    endToggle.checked = false;
    endToggle.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

    const refreshedCell22 = document.querySelector('[data-testid="agenda-cell-2026-12-22"]');
    assert.equal(refreshedCell22.querySelector('[data-testid="agenda-day-count"]')?.textContent, '1');

    const remainingItems = Array.from(document.querySelectorAll('[data-testid="agenda-event-item"]'));
    assert.equal(remainingItems.length, 1);
    assert.equal(remainingItems[0].querySelector('[data-testid="agenda-event-code"]')?.textContent, 'PRJ-B');
    assert.equal(remainingItems[0].querySelector('[data-testid="agenda-event-role"]')?.textContent, 'Início');

    // Escape closes the open detail
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    assert.equal(document.querySelectorAll('[data-testid="agenda-event-item"]').length, 0);
    assert.equal(document.querySelector('[data-testid="agenda-detail-date"]'), null);
  });

  it('navigates December -> January, shows empty-period action, supports all 5 scales, and Hoje preserves the active scale', () => {
    const st = buildProjectState();
    renderAgendaView(st);

    const view = document.querySelector('.view-agenda')._agendaView;
    assert.equal(view.getState().year, 2026);
    assert.equal(view.getState().month, 11); // December (0-based)

    // Navigate Dec 2026 -> Jan 2027
    document.querySelector('[data-testid="agenda-next"]').click();
    assert.equal(view.getState().year, 2027);
    assert.equal(view.getState().month, 0); // January (0-based)

    // Empty period notice appears with "Ir para evento" action
    const notice = document.querySelector('[data-testid="agenda-empty-period"]');
    assert.notEqual(notice.style.display, 'none');
    const goEventBtn = notice.querySelector('[data-testid="agenda-action-go-event"]');
    assert.ok(goEventBtn);

    // Test all 5 scales
    const scales = ['year_grid', 'year_rows', 'month', 'week', 'day'];
    for (const scale of scales) {
      document.querySelector(`[data-testid="agenda-mode-${scale}"]`).click();
      assert.equal(view.getState().viewMode, scale);
    }

    // Switch to 'week' scale, navigate away, then click Hoje -> returns to today while PRESERVING 'week' scale
    document.querySelector('[data-testid="agenda-mode-week"]').click();
    assert.equal(view.getState().viewMode, 'week');
    document.querySelector('[data-testid="agenda-today"]').click();
    const today = new Date();
    const afterToday = view.getState();
    assert.equal(afterToday.viewMode, 'week', 'Hoje must preserve active scale');
    assert.equal(afterToday.year, today.getFullYear());
    assert.equal(afterToday.month, today.getMonth());
    assert.equal(afterToday.day, today.getDate());
  });

  it('distinguishes model without date columns from relation without records and wires appropriate actions', () => {
    // 1. Model with NO date columns
    const noDateSt = {
      relation: { name: 'category', columns: { id: { attribute_kind: ['id'] }, name: { attribute_kind: ['string'] } }, items: [['1', 'Cat']] },
      columnNames: ['id', 'name'],
      columnTypes: ['id', 'string'],
      columnAtts: [{ attribute_kind: ['id'] }, { attribute_kind: ['string'] }],
      rel_options: { editable: true }
    };
    renderAgendaView(noDateSt);
    const noDateEl = document.querySelector('[data-testid="agenda-empty-no-date-columns"]');
    assert.ok(noDateEl, 'Should show no-date-columns empty state');
    noDateEl.querySelector('[data-testid="agenda-action-structure"]').click();
    assert.deepEqual(switchedViews, ['structure']);

    // 2. Model WITH date columns but 0 records
    const emptyRecordsSt = buildProjectState([]);
    renderAgendaView(emptyRecordsSt);
    const noRecEl = document.querySelector('[data-testid="agenda-empty-no-records"]');
    assert.ok(noRecEl, 'Should show no-records empty state');
    noRecEl.querySelector('[data-testid="agenda-action-new-record"]').click();
    assert.deepEqual(rowOps, [{ idx: -1, action: 'new-row' }]);
  });

  it('formatAgendaCellSummary never produces [object Object] for objects', () => {
    const st = {
      columnNames: ['num', 'i18n', 'bundle'],
      columnTypes: ['number', 'string', 'string'],
      columnAtts: [null, null, null]
    };
    const row = [{ input: '42.50', value: 42.5 }, { pt: 'Ativo', en: 'Active' }, { a: 1, b: 'x' }];
    assert.equal(formatAgendaCellSummary(st, row, 0), '42.50');
    assert.equal(formatAgendaCellSummary(st, row, 1), 'Ativo');
    assert.ok(!formatAgendaCellSummary(st, row, 2).includes('[object Object]'));
  });
});
