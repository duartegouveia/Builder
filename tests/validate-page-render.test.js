/**
 * DOM tests for the in-app validation page (client/src/validate.js).
 *
 * Task #243 added HTTP-level coverage for the validation *endpoints*
 * (tests/validate-router-endpoint.test.js). This file covers the *client* that
 * turns those JSON reports into what a user actually sees: the válido/inválido
 * badge, the per-severity counts (🔴 erros / 🟡 avisos / 🔵 informacoes), the
 * per-relation cards with their issue lists and "caminho" paths, the empty
 * ("no relation found") state, the server-error state, and the "Carregar
 * exemplo" flow that pulls GET /api/validate/exemplo into the textarea.
 *
 * validate.js has no exports — it wires DOM listeners at import time — so each
 * scenario builds the real page markup in a fresh jsdom, installs the browser
 * globals the module touches (document, fetch, …), then imports the module with
 * a cache-busting query so its top-level wiring runs against that DOM. The
 * module is then driven through its public surface (clicking the real buttons),
 * exactly as a user would, and the resulting #results DOM is asserted. innerHTML
 * is parsed by jsdom, so the assertions read genuine nodes, not HTML strings.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

/** Minimal page markup carrying every id/selector validate.js binds at load. */
const PAGE_HTML = `<!DOCTYPE html><html><body>
  <textarea id="json-input"></textarea>
  <input type="file" id="file-input">
  <button id="btn-validate" data-testid="button-validate"><span data-i18n="relation.validate.btn_validate">Validar</span></button>
  <button id="btn-example" data-testid="button-example"><span data-i18n="relation.validate.btn_example">Carregar exemplo</span></button>
  <button id="btn-clear" data-testid="button-clear"><span data-i18n="relation.validate.btn_clear">Limpar</span></button>
  <p id="input-error" hidden></p>
  <div id="results"></div>
</body></html>`;

let importCounter = 0;

/**
 * Spins up a fresh jsdom page, installs the globals validate.js reads at import
 * time, stubs fetch with the caller-supplied handler, then imports the module
 * (cache-busted) so its listener wiring binds to this DOM.
 *
 * @param {(url:string, opts?:object)=>Promise<object>} fetchImpl
 * @returns {Promise<{document, dom, fetchCalls, restore}>}
 */
async function mountPage(fetchImpl, { lang } = {}) {
  const dom = new JSDOM(PAGE_HTML, { url: 'http://localhost/validate.html' });
  const { window } = dom;

  // Persist the author's chosen language exactly as the app does (localStorage
  // `relation_lang`) *before* validate.js reads it at import time. With no value
  // set, currentLang stays at the 'pt' default the existing tests rely on.
  if (lang !== undefined) {
    try {
      window.localStorage.setItem('relation_lang', lang);
    } catch (_) {
      /* localStorage may be unavailable */
    }
  }

  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
    fetch: globalThis.fetch,
    FileReader: globalThis.FileReader,
    Blob: globalThis.Blob,
    URL: globalThis.URL,
  };

  const fetchCalls = [];
  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.navigator = window.navigator;
  // jsdom's real FileReader fires onload only after several macrotask turns, and
  // how many turns depends on CPU load — so a fixed flush() can read the target
  // before onload runs (flaky). Install a deterministic stub that resolves via
  // file.text() (microtask-only), so a single flush() always observes the result.
  globalThis.FileReader = DeterministicFileReader;
  globalThis.fetch = (url, opts) => {
    fetchCalls.push({ url: String(url), opts });
    return Promise.resolve(fetchImpl(String(url), opts));
  };

  // --- Report-action plumbing the module touches but jsdom/node don't provide. ---
  // navigator.clipboard.writeText → capture every copied string.
  const clipboardWrites = [];
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: (text) => {
        clipboardWrites.push(String(text));
        return Promise.resolve();
      },
    },
  });

  // URL.createObjectURL/revokeObjectURL + anchor.click → capture downloaded blobs.
  // validate.js reads `URL`/`Blob` as globals, so stub them on globalThis.
  const urlToBlob = new Map();
  const downloads = [];
  let urlCounter = 0;
  const prevCreate = globalThis.URL.createObjectURL;
  const prevRevoke = globalThis.URL.revokeObjectURL;
  globalThis.URL.createObjectURL = (blob) => {
    const url = `blob:mock/${++urlCounter}`;
    urlToBlob.set(url, blob);
    return url;
  };
  globalThis.URL.revokeObjectURL = (url) => urlToBlob.delete(url);

  const origAnchorClick = window.HTMLAnchorElement.prototype.click;
  window.HTMLAnchorElement.prototype.click = function click() {
    if (this.download) {
      downloads.push({ filename: this.download, blob: urlToBlob.get(this.href) });
      return undefined;
    }
    return origAnchorClick.apply(this, arguments);
  };

  // window.print → jsdom doesn't implement it; count invocations instead.
  const printCalls = [];
  window.print = () => {
    printCalls.push(true);
  };

  // The real page loads the i18n engine via a <script> tag before validate.js.
  // Mirror that here (cache-busted) so window.t/tf/applyTranslations bind to
  // *this* fresh window, just like in the browser. Without a saved
  // `relation_lang`, currentLang defaults to 'pt'.
  const caseId = ++importCounter;
  await import(`../client/src/relation-translations.js?case=${caseId}`);
  await import(`../client/src/validate.js?case=${caseId}`);

  return {
    document: window.document,
    window,
    dom,
    fetchCalls,
    clipboardWrites,
    downloads,
    printCalls,
    restore() {
      window.HTMLAnchorElement.prototype.click = origAnchorClick;
      if (prevCreate) globalThis.URL.createObjectURL = prevCreate;
      else delete globalThis.URL.createObjectURL;
      if (prevRevoke) globalThis.URL.revokeObjectURL = prevRevoke;
      else delete globalThis.URL.revokeObjectURL;
      globalThis.window = prev.window;
      globalThis.document = prev.document;
      globalThis.navigator = prev.navigator;
      globalThis.fetch = prev.fetch;
      globalThis.FileReader = prev.FileReader;
      globalThis.Blob = prev.Blob;
      globalThis.URL = prev.URL;
    },
  };
}

/** Renders a result via the validate button so the report toolbar is on screen. */
async function renderReport(page) {
  const { document } = page;
  document.querySelector('#json-input').value = '{"relation":{}}';
  document.querySelector('#btn-validate').click();
  await flush();
}

/** A fake successful JSON response. */
function jsonResponse(body, ok = true, status = 200) {
  return { ok, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) };
}

/** Lets all pending microtasks/timers settle (validate() is async). */
function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * A deterministic FileReader stub used in place of jsdom's real one.
 *
 * jsdom's FileReader settles `onload` over several macrotask turns, and the
 * number of turns scales with CPU load, so tests that wait a fixed amount can
 * read the textarea before `onload` fires (the source of the flakiness). This
 * stub reads through `Blob.text()`, which resolves on the microtask queue only,
 * so the whole read completes before the next macrotask — a single `flush()`
 * (one `setTimeout(0)`) reliably observes the result regardless of CPU load.
 */
class DeterministicFileReader {
  constructor() {
    this.result = null;
    this.error = null;
    this.onload = null;
    this.onerror = null;
  }

  readAsText(file) {
    Promise.resolve()
      .then(() => file.text())
      .then(
        (text) => {
          this.result = text;
          if (this.onload) this.onload({ target: this });
        },
        (err) => {
          this.error = err;
          if (this.onerror) this.onerror({ target: this });
        },
      );
  }
}

/* ------------------------------------------------------------------ */
/* renderResult — valido: true with zero issues                        */
/* ------------------------------------------------------------------ */

test('valid model renders a green badge, zero counts, and an "ok" relation card', async () => {
  const result = {
    valido: true,
    resumo: { relacoes: 1, erros: 0, avisos: 0, informacoes: 0 },
    relacoes: [{ nome: 'Pessoa', valido: true, erros: [], avisos: [], informacoes: [] }],
  };
  const page = await mountPage(() => jsonResponse(result));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relations":[]}';
    document.querySelector('#btn-validate').click();
    await flush();

    const status = document.querySelector('[data-testid="text-overall-status"]');
    assert.ok(status, 'overall status element rendered');
    assert.match(status.textContent, /Modelo válido/);
    assert.ok(status.classList.contains('is-valid'));

    assert.equal(document.querySelector('[data-testid="chip-erros"]').textContent.trim(), '🔴 0 erro(s)');
    assert.equal(document.querySelector('[data-testid="chip-avisos"]').textContent.trim(), '🟡 0 aviso(s)');
    assert.equal(document.querySelector('[data-testid="chip-informacoes"]').textContent.trim(), '🔵 0 info');

    const cards = document.querySelectorAll('[data-testid="card-relation"]');
    assert.equal(cards.length, 1);
    assert.match(cards[0].textContent, /Pessoa/);
    assert.match(cards[0].textContent, /Válida/);
    assert.ok(cards[0].querySelector('.validate-relation-ok'), 'shows the no-problems message');
    assert.ok(cards[0].querySelector('.validate-relation-status').classList.contains('is-valid'));
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* renderResult — valido: false with every severity bucket            */
/* ------------------------------------------------------------------ */

test('invalid model renders a red badge, per-severity counts and each issue bucket', async () => {
  const result = {
    valido: false,
    resumo: { relacoes: 1, erros: 1, avisos: 2, informacoes: 1 },
    relacoes: [{
      nome: 'Conta',
      valido: false,
      erros: [{ mensagem: 'Atributo obrigatório em falta', caminho: 'Conta.email' }],
      avisos: [
        { mensagem: 'Nome pouco descritivo', caminho: 'Conta.x' },
        { mensagem: 'Sem rótulo i18n' },
      ],
      informacoes: [{ mensagem: 'Sugestão de índice', caminho: 'Conta.id' }],
    }],
  };
  const page = await mountPage(() => jsonResponse(result));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    await flush();

    const status = document.querySelector('[data-testid="text-overall-status"]');
    assert.match(status.textContent, /Modelo inválido/);
    assert.ok(status.classList.contains('is-invalid'));

    assert.equal(document.querySelector('[data-testid="chip-erros"]').textContent.trim(), '🔴 1 erro(s)');
    assert.equal(document.querySelector('[data-testid="chip-avisos"]').textContent.trim(), '🟡 2 aviso(s)');
    assert.equal(document.querySelector('[data-testid="chip-informacoes"]').textContent.trim(), '🔵 1 info');

    const card = document.querySelector('[data-testid="card-relation"]');
    assert.match(card.textContent, /Conta/);
    assert.match(card.querySelector('.validate-relation-status').textContent, /Inválida/);

    const issues = card.querySelectorAll('.validate-issue');
    assert.equal(issues.length, 4, 'one li per issue across all three buckets');

    const icons = [...issues].map((li) => li.querySelector('.validate-issue-icon').textContent);
    assert.deepEqual(icons, ['🔴', '🟡', '🟡', '🔵'], 'icons appear errors → warnings → info, in order');

    const messages = [...issues].map((li) => li.querySelector('.validate-issue-msg').textContent);
    assert.ok(messages.includes('Atributo obrigatório em falta'));
    assert.ok(messages.includes('Nome pouco descritivo'));
    assert.ok(messages.includes('Sem rótulo i18n'));
    assert.ok(messages.includes('Sugestão de índice'));

    const paths = [...card.querySelectorAll('.validate-issue-path')].map((s) => s.textContent);
    assert.deepEqual(paths, ['Conta.email', 'Conta.x', 'Conta.id'],
      'caminho rendered only for issues that carry one');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* renderResult — escaping (no HTML injection from messages)           */
/* ------------------------------------------------------------------ */

test('issue messages are escaped, not interpreted as HTML', async () => {
  const result = {
    valido: false,
    resumo: { relacoes: 1, erros: 1, avisos: 0, informacoes: 0 },
    relacoes: [{
      nome: '<b>x</b>',
      valido: false,
      erros: [{ mensagem: '<img src=x onerror=alert(1)>', caminho: '<i>p</i>' }],
      avisos: [], informacoes: [],
    }],
  };
  const page = await mountPage(() => jsonResponse(result));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    await flush();

    const msg = document.querySelector('.validate-issue-msg');
    assert.equal(msg.textContent, '<img src=x onerror=alert(1)>');
    assert.equal(msg.querySelector('img'), null, 'no real <img> node was injected');
    assert.equal(document.querySelector('#results').querySelector('b'), null,
      'the relation name was escaped, not parsed as markup');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* renderResult — empty (mensagem, no relations)                       */
/* ------------------------------------------------------------------ */

test('a result with a mensagem and no relations renders the empty state', async () => {
  const result = { valido: false, mensagem: 'Nenhuma relation encontrada.', resumo: { relacoes: 0 }, relacoes: [] };
  const page = await mountPage(() => jsonResponse(result));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{}';
    document.querySelector('#btn-validate').click();
    await flush();

    const empty = document.querySelector('[data-testid="text-empty"]');
    assert.ok(empty, 'empty-state node rendered');
    assert.match(empty.textContent, /Nenhuma relation encontrada\./);
    assert.equal(document.querySelector('[data-testid="card-relation"]'), null, 'no relation cards');
    assert.equal(document.querySelector('[data-testid="summary-result"]'), null, 'no summary badge');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* server error path                                                    */
/* ------------------------------------------------------------------ */

test('an HTTP-500 / erro payload renders the server-error state', async () => {
  const result = { erro: 'Falha ao validar o modelo.', detalhe: 'boom' };
  const page = await mountPage(() => jsonResponse(result, false, 500));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    await flush();

    const results = document.querySelector('#results');
    assert.match(results.textContent, /Falha ao validar o modelo\./);
    assert.match(results.textContent, /boom/);
    assert.equal(document.querySelector('[data-testid="card-relation"]'), null);
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* input guards (no fetch when textarea is empty / invalid JSON)       */
/* ------------------------------------------------------------------ */

test('validating an empty textarea shows an input error and never calls fetch', async () => {
  const page = await mountPage(() => jsonResponse({}));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '   ';
    document.querySelector('#btn-validate').click();
    await flush();

    const err = document.querySelector('#input-error');
    assert.equal(err.hidden, false);
    assert.match(err.textContent, /Cole ou carregue um JSON/);
    assert.equal(page.fetchCalls.length, 0, 'no request is made for empty input');
  } finally {
    page.restore();
  }
});

test('validating malformed JSON shows a parse error and never calls fetch', async () => {
  const page = await mountPage(() => jsonResponse({}));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{ not json ';
    document.querySelector('#btn-validate').click();
    await flush();

    const err = document.querySelector('#input-error');
    assert.equal(err.hidden, false);
    assert.match(err.textContent, /JSON inválido/);
    assert.equal(page.fetchCalls.length, 0, 'malformed JSON is rejected client-side');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* "Carregar exemplo" flow                                             */
/* ------------------------------------------------------------------ */

test('"Carregar exemplo" fetches the bundled example and pretty-prints it into the textarea', async () => {
  const examplePath = path.join(process.cwd(), 'docs', 'exemplo-modelo-completo.json');
  const exampleText = fs.readFileSync(examplePath, 'utf8');

  const page = await mountPage((url) => {
    assert.equal(url, '/api/validate/exemplo', 'example button hits the example endpoint');
    return { ok: true, status: 200, text: () => Promise.resolve(exampleText) };
  });
  try {
    const { document } = page;
    document.querySelector('#btn-example').click();
    await flush();

    const value = document.querySelector('#json-input').value;
    assert.ok(value.length > 0, 'textarea populated');
    const parsed = JSON.parse(value);
    assert.ok(Array.isArray(parsed.relations) && parsed.relations.length > 0, 'valid example JSON loaded');
    assert.ok(value.includes('\n  '), 'JSON was pretty-printed (2-space indent)');
    assert.equal(page.fetchCalls.length, 1);
  } finally {
    page.restore();
  }
});

test('"Carregar exemplo" surfaces an input error when the endpoint fails', async () => {
  const page = await mountPage(() => ({ ok: false, status: 500, text: () => Promise.resolve('') }));
  try {
    const { document } = page;
    document.querySelector('#btn-example').click();
    await flush();

    const err = document.querySelector('#input-error');
    assert.equal(err.hidden, false);
    assert.match(err.textContent, /Não foi possível carregar o exemplo/);
    assert.equal(document.querySelector('#json-input').value, '', 'textarea left untouched on failure');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* "Limpar" resets input, results and errors                           */
/* ------------------------------------------------------------------ */

test('"Limpar" wipes the textarea, results and any input error', async () => {
  const result = {
    valido: true, resumo: { relacoes: 1, erros: 0, avisos: 0, informacoes: 0 },
    relacoes: [{ nome: 'X', valido: true, erros: [], avisos: [], informacoes: [] }],
  };
  const page = await mountPage(() => jsonResponse(result));
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relations":[]}';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.ok(document.querySelector('[data-testid="card-relation"]'), 'card present before clear');

    document.querySelector('#btn-clear').click();
    assert.equal(document.querySelector('#json-input').value, '');
    assert.equal(document.querySelector('#results').innerHTML, '');
    assert.equal(document.querySelector('#input-error').hidden, true);
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* Report toolbar — copy text / copy JSON / download .txt / .json     */
/* ------------------------------------------------------------------ */

/** A result with one issue per severity, used to drive the report builders. */
const REPORT_RESULT = {
  valido: false,
  resumo: { relacoes: 1, erros: 1, avisos: 1, informacoes: 1 },
  relacoes: [{
    nome: 'Conta',
    valido: false,
    erros: [{ mensagem: 'Atributo obrigatório em falta', caminho: 'Conta.email' }],
    avisos: [{ mensagem: 'Nome pouco descritivo' }],
    informacoes: [{ mensagem: 'Sugestão de índice', caminho: 'Conta.id' }],
  }],
};

test('"Copiar texto" writes the plain-text report to the clipboard and shows feedback', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    await renderReport(page);

    document.querySelector('[data-testid="button-copy-text"]').click();
    await flush();

    assert.equal(page.clipboardWrites.length, 1, 'exactly one clipboard write');
    const text = page.clipboardWrites[0];
    assert.match(text, /Validador de Modelo — Relatório/);
    assert.match(text, /Estado: Modelo inválido/);
    assert.match(text, /Relations: 1 \| Erros: 1 \| Avisos: 1 \| Info: 1/);
    assert.match(text, /\[Conta\] — Inválida/);
    assert.match(text, /ERRO: Atributo obrigatório em falta \(Conta\.email\)/);
    assert.match(text, /AVISO: Nome pouco descritivo/);
    assert.match(text, /INFO: Sugestão de índice \(Conta\.id\)/);

    const feedback = document.querySelector('[data-testid="text-report-feedback"]');
    assert.equal(feedback.hidden, false);
    assert.match(feedback.textContent, /Texto copiado/);
  } finally {
    page.restore();
  }
});

test('"Copiar JSON" writes the pretty-printed JSON report to the clipboard', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    await renderReport(page);

    document.querySelector('[data-testid="button-copy-json"]').click();
    await flush();

    assert.equal(page.clipboardWrites.length, 1);
    const json = page.clipboardWrites[0];
    assert.ok(json.includes('\n  '), 'JSON is pretty-printed (2-space indent)');
    assert.deepEqual(JSON.parse(json), REPORT_RESULT, 'JSON round-trips to the full result');

    const feedback = document.querySelector('[data-testid="text-report-feedback"]');
    assert.match(feedback.textContent, /JSON copiado/);
  } finally {
    page.restore();
  }
});

test('"Descarregar .txt" downloads the plain-text report as a .txt blob', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    await renderReport(page);

    document.querySelector('[data-testid="button-download-txt"]').click();
    await flush();

    assert.equal(page.downloads.length, 1, 'one download triggered');
    const dl = page.downloads[0];
    assert.equal(dl.filename, 'relatorio-validacao.txt');
    assert.equal(dl.blob.type, 'text/plain;charset=utf-8');
    const content = await dl.blob.text();
    assert.match(content, /Validador de Modelo — Relatório/);
    assert.match(content, /ERRO: Atributo obrigatório em falta \(Conta\.email\)/);

    const feedback = document.querySelector('[data-testid="text-report-feedback"]');
    assert.match(feedback.textContent, /\.txt descarregado/);
  } finally {
    page.restore();
  }
});

test('"Descarregar .json" downloads the JSON report as a .json blob', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    await renderReport(page);

    document.querySelector('[data-testid="button-download-json"]').click();
    await flush();

    assert.equal(page.downloads.length, 1);
    const dl = page.downloads[0];
    assert.equal(dl.filename, 'relatorio-validacao.json');
    assert.equal(dl.blob.type, 'application/json;charset=utf-8');
    const content = await dl.blob.text();
    assert.deepEqual(JSON.parse(content), REPORT_RESULT);

    const feedback = document.querySelector('[data-testid="text-report-feedback"]');
    assert.match(feedback.textContent, /\.json descarregado/);
  } finally {
    page.restore();
  }
});

test('report actions are inert before any result exists (no result, no copy)', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    // Inject a stray button without ever rendering a result; lastResult is null.
    document.querySelector('#results').innerHTML =
      '<button data-report-action="copy-text" data-testid="button-copy-text">Copiar</button>';
    document.querySelector('[data-testid="button-copy-text"]').click();
    await flush();

    assert.equal(page.clipboardWrites.length, 0, 'nothing copied without a result');
  } finally {
    page.restore();
  }
});

test('"Imprimir / Guardar PDF" invokes window.print and renders the print-only header', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    await renderReport(page);

    // The print-only header is rendered with the results, ready for print output.
    const header = document.querySelector('[data-testid="print-header"]');
    assert.ok(header, 'print-only header is present in the rendered results');

    assert.equal(page.printCalls.length, 0, 'window.print not called before clicking');
    document.querySelector('[data-testid="button-print"]').click();
    await flush();

    assert.equal(page.printCalls.length, 1, 'clicking print invokes window.print exactly once');
  } finally {
    page.restore();
  }
});

test('a failing report action shows the failure feedback (clipboard denied)', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document, window } = page;
    await renderReport(page);

    // Simulate the browser denying clipboard access: writeText rejects.
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error('clipboard denied')),
      },
    });

    document.querySelector('[data-testid="button-copy-text"]').click();
    await flush();

    assert.equal(page.clipboardWrites.length, 0, 'nothing was copied when the write rejects');
    const feedback = document.querySelector('[data-testid="text-report-feedback"]');
    assert.equal(feedback.hidden, false, 'failure feedback is shown');
    assert.match(feedback.textContent, /Não foi possível copiar\./);
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* "Carregar ficheiro" — handleFile reads a file into the textarea     */
/* ------------------------------------------------------------------ */

/** Sets a fake file on the file input and fires the change event. */
function uploadFile(page, file) {
  const input = page.document.querySelector('#file-input');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new page.window.Event('change'));
}

test('"Carregar ficheiro" reads a JSON file and pretty-prints it into the textarea', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document, window } = page;
    const file = new window.File(['{"relations":[{"name":"Pessoa"}]}'], 'modelo.json', { type: 'application/json' });
    uploadFile(page, file);
    await flush();

    const value = document.querySelector('#json-input').value;
    assert.ok(value.includes('\n  '), 'JSON was pretty-printed (2-space indent)');
    assert.deepEqual(JSON.parse(value), { relations: [{ name: 'Pessoa' }] });
    assert.equal(document.querySelector('#input-error').hidden, true, 'no input error on success');
  } finally {
    page.restore();
  }
});

test('"Carregar ficheiro" keeps non-JSON file content verbatim', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document, window } = page;
    const file = new window.File(['not really json'], 'notes.txt', { type: 'text/plain' });
    uploadFile(page, file);
    await flush();

    assert.equal(document.querySelector('#json-input').value, 'not really json');
    assert.equal(document.querySelector('#input-error').hidden, true);
  } finally {
    page.restore();
  }
});

test('"Carregar ficheiro" shows an input error when the file cannot be read', async () => {
  const page = await mountPage(() => jsonResponse(REPORT_RESULT));
  try {
    const { document } = page;
    // Stub FileReader to simulate a read failure (onerror fires, onload never does).
    globalThis.FileReader = class {
      readAsText() {
        queueMicrotask(() => { if (this.onerror) this.onerror(new Error('boom')); });
      }
    };
    uploadFile(page, { name: 'broken.json' });
    await flush();

    const err = document.querySelector('#input-error');
    assert.equal(err.hidden, false);
    assert.match(err.textContent, /Não foi possível ler o ficheiro/);
    assert.equal(document.querySelector('#json-input').value, '', 'textarea untouched on read error');
  } finally {
    page.restore();
  }
});

/* ------------------------------------------------------------------ */
/* i18n — the page renders in the author's chosen language            */
/* ------------------------------------------------------------------ */

/**
 * The validation page reads the author's saved `relation_lang` and renders its
 * own chrome (buttons, busy state, input errors, server/network errors and the
 * report status/chip labels) in that language. The tests below mount the page
 * with a non-Portuguese `relation_lang` and assert the visible strings, then
 * confirm the i18n fallback chain (unknown language → English).
 *
 * Expected strings are taken verbatim from `relation.validate.*` in
 * client/src/relation-translations.js.
 */

test('with relation_lang="en" the chrome, busy state, errors and report labels render in English', async () => {
  const valid = {
    valido: true,
    resumo: { relacoes: 2, erros: 0, avisos: 0, informacoes: 0 },
    relacoes: [{ nome: 'Pessoa', valido: true, erros: [], avisos: [], informacoes: [] }],
  };
  const page = await mountPage(() => jsonResponse(valid), { lang: 'en' });
  try {
    const { document, window } = page;

    // currentLang picked up from the saved relation_lang.
    assert.equal(window.currentLang, 'en');
    assert.equal(document.documentElement.lang, 'en');

    // Button labels translated via applyTranslations() over data-i18n spans.
    assert.equal(document.querySelector('#btn-validate span').textContent, 'Validate');
    assert.equal(document.querySelector('#btn-example span').textContent, 'Load example');
    assert.equal(document.querySelector('#btn-clear span').textContent, 'Clear');

    // Busy/"validating" state: the synchronous part of validate() runs before the
    // first await, so the button text is set the moment we click.
    document.querySelector('#json-input').value = '{"relations":[]}';
    document.querySelector('#btn-validate').click();
    assert.equal(document.querySelector('#btn-validate').textContent, 'Validating…');
    await flush();

    // Report status + chip labels.
    const status = document.querySelector('[data-testid="text-overall-status"]');
    assert.match(status.textContent, /Valid model/);
    assert.equal(document.querySelector('[data-testid="chip-erros"]').textContent.trim(), '🔴 0 error(s)');
    assert.equal(document.querySelector('[data-testid="chip-avisos"]').textContent.trim(), '🟡 0 warning(s)');
    assert.equal(document.querySelector('[data-testid="chip-informacoes"]').textContent.trim(), '🔵 0 info');
    assert.match(document.querySelector('[data-testid="card-relation"]').textContent, /Valid/);

    // Empty-input error.
    document.querySelector('#json-input').value = '   ';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.equal(document.querySelector('#input-error').textContent, 'Paste or upload a JSON before validating.');

    // Invalid-JSON error.
    document.querySelector('#json-input').value = '{ not json ';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.match(document.querySelector('#input-error').textContent, /^Invalid JSON: /);
  } finally {
    page.restore();
  }
});

test('with relation_lang="en" a fetch failure renders the English network error', async () => {
  const page = await mountPage(() => { throw new Error('offline'); }, { lang: 'en' });
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    await flush();

    const results = document.querySelector('#results');
    assert.match(results.textContent, /Could not reach the server\./);
    assert.match(results.textContent, /offline/);
  } finally {
    page.restore();
  }
});

test('with relation_lang="fr" the chrome, busy state, errors and report labels render in French', async () => {
  const invalid = {
    valido: false,
    resumo: { relacoes: 1, erros: 1, avisos: 0, informacoes: 0 },
    relacoes: [{
      nome: 'Compte',
      valido: false,
      erros: [{ mensagem: 'Attribut requis manquant', caminho: 'Compte.email' }],
      avisos: [], informacoes: [],
    }],
  };
  const page = await mountPage(() => jsonResponse(invalid), { lang: 'fr' });
  try {
    const { document, window } = page;

    assert.equal(window.currentLang, 'fr');
    assert.equal(document.documentElement.lang, 'fr');

    assert.equal(document.querySelector('#btn-validate span').textContent, 'Valider');
    assert.equal(document.querySelector('#btn-example span').textContent, "Charger l'exemple");
    assert.equal(document.querySelector('#btn-clear span').textContent, 'Effacer');

    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    assert.equal(document.querySelector('#btn-validate').textContent, 'Validation…');
    await flush();

    const status = document.querySelector('[data-testid="text-overall-status"]');
    assert.match(status.textContent, /Modèle invalide/);
    assert.equal(document.querySelector('[data-testid="chip-erros"]').textContent.trim(), '🔴 1 erreur(s)');
    assert.equal(document.querySelector('[data-testid="chip-avisos"]').textContent.trim(), '🟡 0 avertissement(s)');
    assert.match(document.querySelector('[data-testid="card-relation"]').textContent, /Invalide/);

    document.querySelector('#json-input').value = '   ';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.equal(document.querySelector('#input-error').textContent, 'Collez ou chargez un JSON avant de valider.');

    document.querySelector('#json-input').value = '{ not json ';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.match(document.querySelector('#input-error').textContent, /^JSON invalide : /);
  } finally {
    page.restore();
  }
});

test('with relation_lang="fr" a fetch failure renders the French network error', async () => {
  const page = await mountPage(() => { throw new Error('hors ligne'); }, { lang: 'fr' });
  try {
    const { document } = page;
    document.querySelector('#json-input').value = '{"relation":{}}';
    document.querySelector('#btn-validate').click();
    await flush();

    assert.match(document.querySelector('#results').textContent, /Impossible de contacter le serveur\./);
  } finally {
    page.restore();
  }
});

test('an unknown relation_lang falls back to English (currentLang → en → pt chain)', async () => {
  const valid = {
    valido: true,
    resumo: { relacoes: 1, erros: 0, avisos: 0, informacoes: 0 },
    relacoes: [{ nome: 'Pessoa', valido: true, erros: [], avisos: [], informacoes: [] }],
  };
  const page = await mountPage(() => jsonResponse(valid), { lang: 'zz' });
  try {
    const { document, window } = page;

    // The unknown code is stored as-is, but every lookup resolves via the
    // fallback chain (zz → en → pt), so the user sees English, never raw keys
    // or the Portuguese ultimate fallback (since the validate keys all carry en).
    assert.equal(window.currentLang, 'zz');

    assert.equal(document.querySelector('#btn-validate span').textContent, 'Validate');
    assert.equal(document.querySelector('#btn-example span').textContent, 'Load example');
    assert.equal(document.querySelector('#btn-clear span').textContent, 'Clear');

    document.querySelector('#json-input').value = '{"relations":[]}';
    document.querySelector('#btn-validate').click();
    assert.equal(document.querySelector('#btn-validate').textContent, 'Validating…');
    await flush();

    assert.match(document.querySelector('[data-testid="text-overall-status"]').textContent, /Valid model/);
    assert.equal(document.querySelector('[data-testid="chip-erros"]').textContent.trim(), '🔴 0 error(s)');

    document.querySelector('#json-input').value = '   ';
    document.querySelector('#btn-validate').click();
    await flush();
    assert.equal(document.querySelector('#input-error').textContent, 'Paste or upload a JSON before validating.');
  } finally {
    page.restore();
  }
});

test('the Portuguese fallback is the last link in the chain (t() with no en entry)', async () => {
  // Verifies the documented currentLang → en → pt tail directly on the engine:
  // an unknown language with a key that lacks an English entry still degrades to
  // Portuguese rather than the raw key.
  const page = await mountPage(() => jsonResponse({}), { lang: 'zz' });
  try {
    const { window } = page;
    window.RELATION_TRANSLATIONS['relation.validate.__pt_only__'] = { pt: 'Só português' };
    assert.equal(window.t('relation.validate.__pt_only__'), 'Só português');
    // And a key missing everything degrades to the raw key, not a crash.
    assert.equal(window.t('relation.validate.__totally_missing__'), 'relation.validate.__totally_missing__');
  } finally {
    page.restore();
  }
});
