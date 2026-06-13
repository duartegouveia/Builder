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
  <button id="btn-validate">Validar</button>
  <button id="btn-example">Carregar exemplo</button>
  <button id="btn-clear">Limpar</button>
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
async function mountPage(fetchImpl) {
  const dom = new JSDOM(PAGE_HTML, { url: 'http://localhost/validate.html' });
  const { window } = dom;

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
  globalThis.FileReader = window.FileReader;
  globalThis.fetch = (url, opts) => {
    fetchCalls.push({ url: String(url), opts });
    return Promise.resolve(fetchImpl(String(url), opts));
  };

  await import(`../client/src/validate.js?case=${++importCounter}`);

  return {
    document: window.document,
    dom,
    fetchCalls,
    restore() {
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

/** A fake successful JSON response. */
function jsonResponse(body, ok = true, status = 200) {
  return { ok, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) };
}

/** Lets all pending microtasks/timers settle (validate() is async). */
function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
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
