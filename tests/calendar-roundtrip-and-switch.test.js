import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

import * as calendarEngine from '../client/src/calendar-engine.js';
import {
  CALENDAR_DEFINITIONS,
  CALENDAR_DESCRIPTIONS,
  gregorianToJDN,
  jdnToGregorian,
  chineseDaysInMonth,
  chineseApproxToJDN,
  jdnToChineseApprox,
  calendarToJDN,
  jdnToCalendar,
  validateDateComponents
} from '../client/src/calendar-engine.js';
import {
  buildCalendarDateInput,
  setCellRendererDeps
} from '../client/src/ui/cell-renderers.js';
import {
  setAgendaDeps,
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
const relationAgendaSrc = fs.readFileSync(new URL('../client/src/relation-agenda.js', import.meta.url), 'utf8');

function translate(key, lang = 'pt') {
  const entry = RELATION_TRANSLATIONS[key];
  if (!entry) return key;
  return entry[lang] || entry.en || entry.pt || key;
}

function translateFmt(key, params = {}, lang = 'pt') {
  let out = translate(key, lang);
  for (const [k, v] of Object.entries(params)) {
    out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
  }
  return out;
}

describe('Calendar engine — exhaustive 2023–2025 round-trip & Chinese approximation validation', () => {
  it('round-trips every JDN from 2023-01-01 to 2025-12-31 inclusive across all 12 calendars with 0 divergences (13,152 pairs)', () => {
    const startJdn = gregorianToJDN(2023, 1, 1);
    const endJdn = gregorianToJDN(2025, 12, 31);
    const calKeys = Object.keys(CALENDAR_DEFINITIONS);

    assert.equal(calKeys.length, 12);
    const dayCount = endJdn - startJdn + 1;
    assert.equal(dayCount, 1096);
    assert.equal(dayCount * calKeys.length, 13152);

    const divergences = [];
    for (const calKey of calKeys) {
      for (let jdn = startJdn; jdn <= endJdn; jdn++) {
        const comps = jdnToCalendar(calKey, jdn);
        const roundTripped = calendarToJDN(calKey, comps);
        if (roundTripped !== jdn) {
          divergences.push({ calKey, jdn, comps, roundTripped });
        }
      }
    }

    assert.equal(divergences.length, 0, `Unexpected divergences: ${JSON.stringify(divergences.slice(0, 5))}`);

    // Explicit spot-check for 2024-02-29 in Chinese approximation
    const feb29Jdn = gregorianToJDN(2024, 2, 29);
    const chineseFeb29 = jdnToChineseApprox(feb29Jdn);
    assert.deepEqual(chineseFeb29, { year: 4721, month: 2, day: 29, leap_month: false });
    assert.equal(chineseApproxToJDN(4721, 2, 29), feb29Jdn);
    assert.equal(calendarToJDN('chinese', chineseFeb29), feb29Jdn);
    assert.deepEqual(jdnToGregorian(calendarToJDN('chinese', chineseFeb29)), { year: 2024, month: 2, day: 29 });
  });

  it('computes Chinese approximation days-in-month from the corresponding Gregorian year', () => {
    // 4721 - 2697 = 2024 (leap year) -> Feb has 29 days
    assert.equal(chineseDaysInMonth(4721, 2), 29);
    // 4720 - 2697 = 2023 (non-leap year, even though 4720 % 4 === 0) -> Feb has 28 days
    assert.equal(chineseDaysInMonth(4720, 2), 28);
    assert.equal(chineseDaysInMonth(4721, 4), 30);
    assert.equal(chineseDaysInMonth(4721, 1), 31);
  });

  it('explicitly rejects invalid Chinese approximation inputs and leap months instead of silently clamping', () => {
    const invalidCases = [
      // Month out of 1-12
      { year: 4721, month: 0, day: 10 },
      { year: 4721, month: 13, day: 10 },
      { year: 4721, month: -1, day: 10 },
      // Day out of Gregorian bounds for corresponding year
      { year: 4720, month: 2, day: 29 }, // 2023 is not a leap year
      { year: 4721, month: 2, day: 30 }, // 2024 Feb max is 29
      { year: 4721, month: 4, day: 31 }, // April max is 30
      { year: 4721, month: 1, day: 0 },
      { year: 4721, month: 1, day: 32 },
      // Non-integer values
      { year: 4721.5, month: 2, day: 15 },
      { year: 4721, month: 2.5, day: 15 },
      { year: 4721, month: 2, day: 15.2 },
      { year: NaN, month: 2, day: 15 },
      { year: 4721, month: null, day: 15 },
      // Leap month unsupported
      { year: 4721, month: 2, day: 15, leap_month: true }
    ];

    for (const bad of invalidCases) {
      assert.throws(
        () => chineseApproxToJDN(bad.year, bad.month, bad.day, bad.leap_month),
        RangeError,
        `chineseApproxToJDN should throw RangeError for ${JSON.stringify(bad)}`
      );
      assert.throws(
        () => calendarToJDN('chinese', bad),
        RangeError,
        `calendarToJDN('chinese', ...) should throw RangeError for ${JSON.stringify(bad)}`
      );
      const errs = validateDateComponents('chinese', bad, 'pt');
      assert.ok(errs.length > 0, `validateDateComponents should report errors for ${JSON.stringify(bad)}`);
    }

    // Missing required component also rejected by JDN conversion
    assert.throws(() => chineseApproxToJDN(4721, 2, undefined), RangeError);
    assert.throws(() => calendarToJDN('chinese', { year: 4721, month: 2 }), RangeError);

    // Valid leap-day input passes validation with 0 errors
    assert.deepEqual(
      validateDateComponents('chinese', { year: 4721, month: 2, day: 29, leap_month: false }, 'pt'),
      []
    );
  });

  it('marks Chinese calendar metadata, localized titles, and descriptions as approximation without claiming exact lunisolar support', () => {
    const def = CALENDAR_DEFINITIONS.chinese;
    assert.equal(def.approximate, true);
    assert.equal(def.has_leap_month, false);
    assert.notEqual(def.type, 'lunisolar');
    assert.deepEqual(def.days_per_month_range, [28, 31]);

    const expectedPatterns = {
      pt: /aproximação/i,
      en: /approximation/i,
      es: /aproximación/i,
      fr: /approximation/i,
      it: /approssimazione/i,
      de: /näherung/i
    };
    for (const [lang, pattern] of Object.entries(expectedPatterns)) {
      assert.match(def.title[lang], pattern, `Title for ${lang} should indicate approximation`);
      assert.match(CALENDAR_DESCRIPTIONS.chinese[lang], pattern, `Description for ${lang} should indicate approximation`);
    }
  });
});

describe('Calendar UI — preserves JDN, row ID, stored date, and op log across calendar switches', () => {
  let dom;
  let origWindow, origDocument, origHTMLElement, origLocalStorage;

  beforeEach(() => {
    dom = new JSDOM('<!doctype html><html><body><div id="host"></div><div class="view-agenda"></div></body></html>', {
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
    dom.window.t = (k) => translate(k, dom.window.currentLang);
    dom.window.tf = (k, p) => translateFmt(k, p, dom.window.currentLang);
    dom.window.CalendarEngine = calendarEngine;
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

  it('multi-calendar editor shows localized approximation label, preserves original JDN/ID/row/opLog on Gregorian -> Chinese -> Gregorian switch, and tolerates transient invalid input', () => {
    const feb29Jdn = gregorianToJDN(2024, 2, 29);
    const storedDate = {
      numeric: feb29Jdn,
      calendar: 'gregorian',
      components: { year: 2024, month: 2, day: 29 }
    };
    const row = ['REC-42', structuredClone(storedDate)];
    const opLog = [];

    const dateCfg = {
      calendar_s: [
        { calendar: 'gregorian', min_unit: 'day', max_unit: 'year' },
        { calendar: 'chinese', min_unit: 'day', max_unit: 'year' }
      ]
    };

    const widget = buildCalendarDateInput(row[1], dateCfg, true, (newVal) => {
      row[1] = newVal;
      opLog.push({ op: 'inline_edit', id: row[0], new: newVal });
    });
    document.getElementById('host').appendChild(widget);

    const tabs = Array.from(widget.querySelectorAll('.calendar-tab-btn'));
    assert.equal(tabs.length, 2);
    const gregTab = tabs.find(b => b.dataset.calendar === 'gregorian');
    const chineseTab = tabs.find(b => b.dataset.calendar === 'chinese');
    assert.ok(gregTab && chineseTab);
    assert.match(chineseTab.textContent, /aproximação/i);

    // Switch Gregorian -> Chinese (approximation)
    chineseTab.click();
    let inputs = Array.from(widget.querySelectorAll('.calendar-unit-input')).map(i => i.value);
    assert.deepEqual(inputs, ['4721', '2', '29']);

    // Switch back Chinese (approximation) -> Gregorian
    gregTab.click();
    inputs = Array.from(widget.querySelectorAll('.calendar-unit-input')).map(i => i.value);
    assert.deepEqual(inputs, ['2024', '2', '29']);

    // Row ID, stored date, and operation log must remain untouched
    assert.equal(row[0], 'REC-42');
    assert.deepEqual(row[1], storedDate);
    assert.equal(opLog.length, 0);

    // Transient invalid input while typing in Chinese approximation does not throw or corrupt state
    chineseTab.click();
    const dayInput = widget.querySelectorAll('.calendar-unit-input')[2];
    dayInput.value = '31'; // invalid for Feb 4721
    assert.doesNotThrow(() => {
      dayInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
    assert.equal(opLog.length, 0);
    assert.deepEqual(row[1], storedDate);

    // Switching back to Gregorian still restores from preserved JDN (2024-02-29)
    gregTab.click();
    inputs = Array.from(widget.querySelectorAll('.calendar-unit-input')).map(i => i.value);
    assert.deepEqual(inputs, ['2024', '2', '29']);

    // Real valid edit DOES trigger onChange and log the operation
    const gregDayInput = widget.querySelectorAll('.calendar-unit-input')[2];
    gregDayInput.value = '15';
    gregDayInput.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    assert.equal(opLog.length, 1);
    assert.equal(row[0], 'REC-42');
    assert.equal(Math.floor(row[1].numeric), gregorianToJDN(2024, 2, 15));
  });

  it('Agenda view selector labels Chinese as approximation and preserves JDN, row ID, stored date, and op log across calendar switches', async () => {
    const widgetFn = new dom.window.Function('window', 'document', 'localStorage', relationAgendaSrc);
    widgetFn(dom.window, dom.window.document, dom.window.localStorage);

    setCellRendererDeps({ all_entities: {} });
    setAgendaDeps({
      elMain: (sel) => document.querySelector(sel),
      t: (k) => translate(k, 'pt'),
      tf: (k, p) => translateFmt(k, p, 'pt'),
      switchView: () => {},
      handleRowOperation: () => {}
    });

    const idAtt = { attribute_kind: ['id'], name: { pt: 'ID', en: 'ID' } };
    const dateAtt = { attribute_kind: ['date'], name: { pt: 'Data', en: 'Date' } };
    const opLog = [];
    const st = {
      relation: {
        name: 'events',
        columns: { id: idAtt, event_date: dateAtt },
        items: [['EVT-99', '2024-02-29']]
      },
      columnNames: ['id', 'event_date'],
      columnTypes: ['id', 'date'],
      columnAtts: [idAtt, dateAtt],
      opLog,
      rel_options: {
        editable: true,
        agenda_config: { viewMode: 'month', year: 2024, month: 1, day: 29 }
      }
    };

    renderAgendaView(st);
    await Promise.resolve();

    const view = document.querySelector('.view-agenda')._agendaView;
    const expectedJdn = gregorianToJDN(2024, 2, 29);

    const calSelect = document.querySelector('[data-testid="agenda-calendar-select"]');
    assert.ok(calSelect);
    const chineseOpt = Array.from(calSelect.options).find(o => o.value === 'chinese');
    assert.ok(chineseOpt, 'Chinese option should exist in Agenda selector');
    assert.match(chineseOpt.textContent, /aproximação/i);

    // Switch Gregorian -> Chinese (approximation)
    calSelect.value = 'chinese';
    calSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    const chineseState = view.getState();
    assert.equal(chineseState.calendarType, 'chinese');
    assert.equal(chineseState.year, 4721);
    assert.equal(chineseState.month, 1); // 0-based Feb
    assert.equal(chineseState.day, 29);
    assert.equal(chineseState.jdn, expectedJdn);

    // Month grid in Chinese 4721 Feb must render day 29
    assert.ok(document.querySelector('[data-testid="agenda-cell-4721-2-29"]'), 'Feb 29 of Chinese approx year 4721 must render');

    // Switch back Chinese (approximation) -> Gregorian
    const calSelectAfter = document.querySelector('[data-testid="agenda-calendar-select"]');
    calSelectAfter.value = 'gregorian';
    calSelectAfter.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    const backState = view.getState();
    assert.equal(backState.calendarType, 'gregorian');
    assert.equal(backState.year, 2024);
    assert.equal(backState.month, 1); // 0-based Feb
    assert.equal(backState.day, 29);
    assert.equal(backState.jdn, expectedJdn);

    // Row ID, stored date, and opLog remain unchanged
    assert.equal(st.relation.items[0][0], 'EVT-99');
    assert.equal(st.relation.items[0][1], '2024-02-29');
    assert.equal(st.opLog.length, 0);
  });

  it('clamps Chinese Feb 29 when navigating from 4721 to non-leap 4722 in year view, keeping week/day views and calendar switching valid', async () => {
    const widgetFn = new dom.window.Function('window', 'document', 'localStorage', relationAgendaSrc);
    widgetFn(dom.window, dom.window.document, dom.window.localStorage);

    setCellRendererDeps({ all_entities: {} });
    setAgendaDeps({
      elMain: (sel) => document.querySelector(sel),
      t: (k) => translate(k, 'pt'),
      tf: (k, p) => translateFmt(k, p, 'pt'),
      switchView: () => {},
      handleRowOperation: () => {}
    });

    const idAtt = { attribute_kind: ['id'], name: { pt: 'ID', en: 'ID' } };
    const dateAtt = { attribute_kind: ['date'], name: { pt: 'Data', en: 'Date' } };
    const st = {
      relation: {
        name: 'events',
        columns: { id: idAtt, event_date: dateAtt },
        items: [['EVT-1', '2024-02-29']]
      },
      columnNames: ['id', 'event_date'],
      columnTypes: ['id', 'date'],
      columnAtts: [idAtt, dateAtt],
      rel_options: {
        editable: true,
        agenda_config: { viewMode: 'year_grid', year: 2024, month: 1, day: 29 }
      }
    };

    renderAgendaView(st);
    await Promise.resolve();

    const view = document.querySelector('.view-agenda')._agendaView;
    const calSelect = document.querySelector('[data-testid="agenda-calendar-select"]');
    calSelect.value = 'chinese';
    calSelect.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    assert.equal(view.getState().year, 4721);
    assert.equal(view.getState().month, 1);
    assert.equal(view.getState().day, 29);

    // Navigate forward 1 year: 4721 (2024 leap) -> 4722 (2025 non-leap)
    document.querySelector('[data-testid="agenda-next"]').click();
    const afterNext = view.getState();
    assert.equal(afterNext.year, 4722);
    assert.equal(afterNext.month, 1);
    assert.equal(afterNext.day, 28, 'Day should clamp to 28 in non-leap 4722');
    assert.equal(afterNext.jdn, gregorianToJDN(2025, 2, 28));

    // Switching to week and day views must not throw RangeError
    assert.doesNotThrow(() => {
      document.querySelector('[data-testid="agenda-mode-week"]').click();
      document.querySelector('[data-testid="agenda-mode-day"]').click();
    });

    // Switching back to Gregorian reflects 2025-02-28 (not stale 2024-02-29)
    const calSelect2 = document.querySelector('[data-testid="agenda-calendar-select"]');
    calSelect2.value = 'gregorian';
    calSelect2.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    const gregAfter = view.getState();
    assert.equal(gregAfter.year, 2025);
    assert.equal(gregAfter.month, 1);
    assert.equal(gregAfter.day, 28);
    assert.equal(gregAfter.jdn, gregorianToJDN(2025, 2, 28));
  });
});
