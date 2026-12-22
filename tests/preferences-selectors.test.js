/**
 * jsdom tests for the remaining Preferences control wiring in
 * client/src/app-init.js: the language selector, decimal-separator input,
 * thousands-separator input, and UTC timezone selector.
 *
 * These controls share the identical
 * "reflect persisted value on startup / persist + update window state on change"
 * wiring but were previously untested. If any of them stopped persisting or
 * stopped loading the saved value, users would silently lose their setting and
 * nothing would catch it — these tests guard against that regression.
 *
 * Each suite asserts:
 *   - on startup the control's displayed value reflects the persisted value
 *     (and the corresponding window.* state is loaded where applicable);
 *   - changing the control writes the expected localStorage key and updates the
 *     corresponding window.* state.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { JSDOM } from 'jsdom';

import {
  wireLangSelector,
  wireDecimalSepInput,
  wireThousandsSepInput,
  syncNumberSeparators,
  wireUtcSelector,
  wireUserInput,
} from '../client/src/app-init.js';

/* ------------------------------------------------------------------ *
 * jsdom + global stubs. The module reads the global `window` and
 * `localStorage`, so both are installed on the test global. A minimal
 * in-memory localStorage stand-in keeps the init read and the change
 * listener write hitting the same store.
 * ------------------------------------------------------------------ */

function installLocalStorage(initial) {
  const store = new Map(Object.entries(initial || {}));
  globalThis.localStorage = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    _store: store,
  };
  return store;
}

function installWindow(props) {
  globalThis.window = Object.assign({}, props || {});
  return globalThis.window;
}

function cleanup() {
  delete globalThis.localStorage;
  delete globalThis.window;
}

function fireChange(dom, el) {
  el.dispatchEvent(new dom.window.Event('change'));
}

/* ============================ language selector ============================ */

function mountLang() {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <select id="lang-selector" data-testid="select-lang">
      <option value="pt">Português</option>
      <option value="en">English</option>
      <option value="fr">Français</option>
    </select>
  </body></html>`);
  return dom;
}

test('lang: on startup the dropdown reflects the persisted language', () => {
  const store = installLocalStorage({ relation_lang: 'fr' });
  installWindow({
    currentLang: 'pt',
    RELATION_TRANSLATIONS: { 'relation.common.close': { fr: 'Fermer' } },
  });
  const dom = mountLang();
  try {
    wireLangSelector(dom.window.document);
    assert.equal(globalThis.window.currentLang, 'fr');
    assert.equal(dom.window.document.getElementById('lang-selector').value, 'fr');
  } finally {
    cleanup();
  }
});

test('lang: a persisted language the translation table lacks is ignored on startup', () => {
  installLocalStorage({ relation_lang: 'zz' });
  installWindow({
    currentLang: 'pt',
    RELATION_TRANSLATIONS: { 'relation.common.close': { en: 'Close', pt: 'Fechar' } },
  });
  const dom = mountLang();
  try {
    wireLangSelector(dom.window.document);
    // Unknown language is not adopted; the prior active language stands.
    assert.equal(globalThis.window.currentLang, 'pt');
  } finally {
    cleanup();
  }
});

test('lang: changing the dropdown persists and updates window.currentLang', () => {
  const store = installLocalStorage({});
  let applied = 0;
  let cbRan = 0;
  installWindow({
    currentLang: 'pt',
    RELATION_TRANSLATIONS: { 'relation.common.close': { en: 'Close' } },
    applyTranslations: () => { applied += 1; },
  });
  const dom = mountLang();
  try {
    wireLangSelector(dom.window.document, () => { cbRan += 1; });
    const select = dom.window.document.getElementById('lang-selector');

    select.value = 'en';
    fireChange(dom, select);

    assert.equal(globalThis.window.currentLang, 'en');
    assert.equal(store.get('relation_lang'), 'en');
    assert.equal(applied, 1);
    assert.equal(cbRan, 1);
  } finally {
    cleanup();
  }
});

/* ========================= decimal separator input ========================= */

function mountDecimal() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <input id="decimal-sep-input" data-testid="input-decimal-sep" />
  </body></html>`);
}

test('decimal: on startup the input reflects window.decimalSeparator', () => {
  installLocalStorage({});
  installWindow({ decimalSeparator: ',' });
  const dom = mountDecimal();
  try {
    wireDecimalSepInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('decimal-sep-input').value, ',');
  } finally {
    cleanup();
  }
});

test('decimal: changing the input persists and updates window.decimalSeparator', () => {
  const store = installLocalStorage({});
  installWindow({ decimalSeparator: '.' });
  const dom = mountDecimal();
  try {
    wireDecimalSepInput(dom.window.document);
    const input = dom.window.document.getElementById('decimal-sep-input');

    input.value = ',';
    fireChange(dom, input);

    assert.equal(globalThis.window.decimalSeparator, ',');
    assert.equal(store.get('relation_decimal_sep'), ',');
  } finally {
    cleanup();
  }
});

test('decimal: an empty input falls back to "."', () => {
  const store = installLocalStorage({});
  installWindow({ decimalSeparator: ',' });
  const dom = mountDecimal();
  try {
    wireDecimalSepInput(dom.window.document);
    const input = dom.window.document.getElementById('decimal-sep-input');

    input.value = '';
    fireChange(dom, input);

    assert.equal(globalThis.window.decimalSeparator, '.');
    assert.equal(store.get('relation_decimal_sep'), '.');
  } finally {
    cleanup();
  }
});

/* ======================== thousands separator input ======================== */

function mountThousands() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <input id="thousands-sep-input" data-testid="input-thousands-sep" />
  </body></html>`);
}

test('thousands: on startup the input reflects window.thousandsSeparator', () => {
  installLocalStorage({});
  installWindow({ thousandsSeparator: '.' });
  const dom = mountThousands();
  try {
    wireThousandsSepInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('thousands-sep-input').value, '.');
  } finally {
    cleanup();
  }
});

test('thousands: changing the input persists and updates window.thousandsSeparator', () => {
  const store = installLocalStorage({});
  installWindow({ thousandsSeparator: ',' });
  const dom = mountThousands();
  try {
    wireThousandsSepInput(dom.window.document);
    const input = dom.window.document.getElementById('thousands-sep-input');

    input.value = '.';
    fireChange(dom, input);

    assert.equal(globalThis.window.thousandsSeparator, '.');
    assert.equal(store.get('relation_thousands_sep'), '.');
  } finally {
    cleanup();
  }
});

test('thousands: an empty input falls back to ","', () => {
  const store = installLocalStorage({});
  installWindow({ thousandsSeparator: '.' });
  const dom = mountThousands();
  try {
    wireThousandsSepInput(dom.window.document);
    const input = dom.window.document.getElementById('thousands-sep-input');

    input.value = '';
    fireChange(dom, input);

    assert.equal(globalThis.window.thousandsSeparator, ',');
    assert.equal(store.get('relation_thousands_sep'), ',');
  } finally {
    cleanup();
  }
});

/* ================= paired decimal + thousands separators ================= */

function mountSeparatorPair() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <input id="decimal-sep-input" data-testid="input-decimal-sep" />
    <input id="thousands-sep-input" data-testid="input-thousands-sep" />
    <div id="separators-error-msg" data-testid="text-separators-error" style="display: none;"></div>
  </body></html>`);
}

test('separator pair: swapping "." and "," succeeds in two steps without getting stuck', () => {
  const store = installLocalStorage({ relation_decimal_sep: '.', relation_thousands_sep: ',' });
  let refreshes = 0;
  installWindow({
    decimalSeparator: '.',
    thousandsSeparator: ',',
    t: (k) => (k === 'relation.preferences.separators_equal_error'
      ? 'Os separadores decimal e de milhares não podem ser iguais.'
      : k),
  });
  const dom = mountSeparatorPair();
  try {
    const doc = dom.window.document;
    const onValid = () => { refreshes += 1; };
    wireDecimalSepInput(doc, onValid);
    wireThousandsSepInput(doc, onValid);

    const decInput = doc.getElementById('decimal-sep-input');
    const thousInput = doc.getElementById('thousands-sep-input');
    const errEl = doc.getElementById('separators-error-msg');

    // Step 1: intermediate equal state (',' and ',') — allowed in the UI, NOT persisted.
    decInput.value = ',';
    fireChange(dom, decInput);

    assert.equal(decInput.value, ',', 'intermediate input is not reverted');
    assert.equal(decInput.getAttribute('aria-invalid'), 'true');
    assert.equal(errEl.style.display, 'block');
    assert.match(errEl.textContent, /não podem ser iguais/i);
    assert.equal(globalThis.window.decimalSeparator, '.', 'prior valid decimalSeparator is preserved');
    assert.equal(globalThis.window.thousandsSeparator, ',', 'prior valid thousandsSeparator is preserved');
    assert.equal(store.get('relation_decimal_sep'), '.');
    assert.equal(store.get('relation_thousands_sep'), ',');
    assert.equal(refreshes, 0);

    // Step 2: complete swap (thousands -> '.') — both persist and error clears.
    thousInput.value = '.';
    fireChange(dom, thousInput);

    assert.equal(globalThis.window.decimalSeparator, ',');
    assert.equal(globalThis.window.thousandsSeparator, '.');
    assert.equal(store.get('relation_decimal_sep'), ',');
    assert.equal(store.get('relation_thousands_sep'), '.');
    assert.equal(decInput.getAttribute('aria-invalid'), null);
    assert.equal(thousInput.getAttribute('aria-invalid'), null);
    assert.equal(errEl.style.display, 'none');
    assert.equal(refreshes, 1);
  } finally {
    cleanup();
  }
});

test('separator pair: syncNumberSeparators rejects equal separators with translated message', () => {
  const store = installLocalStorage({ relation_decimal_sep: '.', relation_thousands_sep: ',' });
  installWindow({
    decimalSeparator: '.',
    thousandsSeparator: ',',
    t: (k) => (k === 'relation.preferences.separators_equal_error'
      ? 'Decimal and thousands separators cannot be the same.'
      : k),
  });
  const dom = mountSeparatorPair();
  try {
    const doc = dom.window.document;
    wireDecimalSepInput(doc);
    wireThousandsSepInput(doc);
    const decInput = doc.getElementById('decimal-sep-input');
    decInput.value = ',';

    const result = syncNumberSeparators(doc);
    assert.equal(result.valid, false);
    assert.equal(result.error, 'Decimal and thousands separators cannot be the same.');
    assert.equal(globalThis.window.decimalSeparator, '.');
    assert.equal(globalThis.window.thousandsSeparator, ',');
    assert.equal(store.get('relation_decimal_sep'), '.');
    assert.equal(store.get('relation_thousands_sep'), ',');
  } finally {
    cleanup();
  }
});

/* ============================= UTC selector ============================= */

function mountUtc() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <select id="utc-selector" data-testid="select-utc"></select>
  </body></html>`);
}

test('utc: on startup the selector populates options and pre-selects window.currentUserUTC', () => {
  installLocalStorage({});
  installWindow({ currentUserUTC: 1 });
  const dom = mountUtc();
  try {
    wireUtcSelector(dom.window.document);
    const select = dom.window.document.getElementById('utc-selector');
    assert.ok(select.options.length > 0, 'options were populated');
    assert.equal(parseFloat(select.value), 1);
  } finally {
    cleanup();
  }
});

test('utc: changing the selector persists and updates window.currentUserUTC', () => {
  const store = installLocalStorage({});
  installWindow({ currentUserUTC: 0 });
  const dom = mountUtc();
  try {
    wireUtcSelector(dom.window.document);
    const select = dom.window.document.getElementById('utc-selector');

    select.value = '-5';
    fireChange(dom, select);

    assert.equal(globalThis.window.currentUserUTC, -5);
    assert.equal(store.get('relation_utc'), '-5');
  } finally {
    cleanup();
  }
});

/* ============================== user input ============================== */

function mountUser() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <input id="user-input" data-testid="input-user" />
  </body></html>`);
}

test('user: on startup the input reflects window.currentUser', () => {
  installLocalStorage({});
  installWindow({ currentUser: 'alice' });
  const dom = mountUser();
  try {
    wireUserInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('user-input').value, 'alice');
  } finally {
    cleanup();
  }
});

test('user: an absent window.currentUser leaves the input empty on startup', () => {
  installLocalStorage({});
  installWindow({});
  const dom = mountUser();
  try {
    wireUserInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('user-input').value, '');
  } finally {
    cleanup();
  }
});

test('user: changing the input persists and updates window.currentUser', () => {
  const store = installLocalStorage({});
  installWindow({ currentUser: 'alice' });
  const dom = mountUser();
  try {
    wireUserInput(dom.window.document);
    const input = dom.window.document.getElementById('user-input');

    input.value = 'bob';
    fireChange(dom, input);

    assert.equal(globalThis.window.currentUser, 'bob');
    assert.equal(store.get('relation_user'), 'bob');
  } finally {
    cleanup();
  }
});

/* ----------------------- user select (dropdown) ----------------------- */

function mountUserSelect() {
  return new JSDOM(`<!DOCTYPE html><html><body>
    <select id="user-input" data-testid="input-current-user">
      <option value="DuarteGouveia">DuarteGouveia</option>
      <option value="PauloBrazao">PauloBrazao</option>
      <option value="AnaNeto">AnaNeto</option>
      <option value="BeatrizPalma">BeatrizPalma</option>
    </select>
  </body></html>`);
}

test('user select: a stored known user is pre-selected on startup', () => {
  installLocalStorage({});
  installWindow({ currentUser: 'AnaNeto' });
  const dom = mountUserSelect();
  try {
    wireUserInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('user-input').value, 'AnaNeto');
    assert.equal(globalThis.window.currentUser, 'AnaNeto');
  } finally {
    cleanup();
  }
});

test('user select: an absent user falls back to DuarteGouveia and persists it', () => {
  const store = installLocalStorage({});
  installWindow({});
  const dom = mountUserSelect();
  try {
    wireUserInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('user-input').value, 'DuarteGouveia');
    assert.equal(globalThis.window.currentUser, 'DuarteGouveia');
    assert.equal(store.get('relation_user'), 'DuarteGouveia');
  } finally {
    cleanup();
  }
});

test('user select: a stored value outside the four options falls back to the default', () => {
  const store = installLocalStorage({});
  installWindow({ currentUser: 'alice' });
  const dom = mountUserSelect();
  try {
    wireUserInput(dom.window.document);
    assert.equal(dom.window.document.getElementById('user-input').value, 'DuarteGouveia');
    assert.equal(globalThis.window.currentUser, 'DuarteGouveia');
    assert.equal(store.get('relation_user'), 'DuarteGouveia');
  } finally {
    cleanup();
  }
});

test('user select: choosing a different user persists and updates window.currentUser', () => {
  const store = installLocalStorage({});
  installWindow({ currentUser: 'DuarteGouveia' });
  const dom = mountUserSelect();
  try {
    wireUserInput(dom.window.document);
    const select = dom.window.document.getElementById('user-input');

    select.value = 'BeatrizPalma';
    fireChange(dom, select);

    assert.equal(globalThis.window.currentUser, 'BeatrizPalma');
    assert.equal(store.get('relation_user'), 'BeatrizPalma');
  } finally {
    cleanup();
  }
});
