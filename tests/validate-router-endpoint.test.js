/**
 * HTTP-level tests for the model validation router (server/validate/router.js).
 *
 * The validation engine itself is covered elsewhere (validate-builtin-entities,
 * server-side integrity reuse). These tests guard the *endpoints* — the wiring
 * that the in-app validation page depends on — which had no automated coverage:
 *
 *  - GET /api/validate/exemplo serves the bundled sample model byte-for-byte
 *    (docs/exemplo-modelo-completo.json) with a JSON content type;
 *  - POSTing that very example back to /api/validate reports valido: true
 *    (the shipped example must always pass its own validator);
 *  - the empty-payload branch returns valido: false with a `mensagem`;
 *  - a malformed-JSON body is rejected (error path) without crashing the server;
 *  - GET /exemplo returns 404 with { erro } when the example file is absent
 *    (injected via a non-existent examplePath);
 *  - GET /exemplo returns 500 with { erro, detalhe } when the file exists but
 *    can't be read (injected via an examplePath pointing at a directory, so
 *    readFileSync throws EISDIR rather than hitting the 404 branch);
 *  - POST / returns 500 with { valido:false, erro, detalhe } when the underlying
 *    validateModel throws (injected via a throwing validate dependency).
 *
 * A real Express app (mirroring server/index.ts's json middleware) is mounted on
 * an ephemeral port and driven with the global fetch, so the actual route
 * handlers, body parsing and file read all run.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

import { createValidateRouter } from '../server/validate/router.js';

const EXAMPLE_PATH = path.join(process.cwd(), 'docs', 'exemplo-modelo-completo.json');

/**
 * Looks up the localized text the router should return for a translation key.
 *
 * Importing the router (above) loads the canonical translation dictionary onto
 * `globalThis.window.RELATION_TRANSLATIONS` (via the validate harness), so we
 * read the very same source the route handlers render from. Unknown languages
 * fall back to Portuguese, mirroring the router's own behavior.
 *
 * @param {string} key - A `relation.*` dictionary key.
 * @param {string} [lang] - Requested language code (defaults to/falls back to pt).
 * @returns {string} The expected localized message.
 */
function expectedMessage(key, lang) {
  const dict = globalThis.window.RELATION_TRANSLATIONS;
  assert.ok(dict && typeof dict === 'object', 'RELATION_TRANSLATIONS dictionary should load');
  const entry = dict[key];
  assert.ok(entry && typeof entry === 'object', `dictionary should define ${key}`);
  const text = entry[lang] || entry.pt;
  assert.ok(typeof text === 'string' && text.length > 0, `${key} should have text for ${lang || 'pt'}`);
  return text;
}

/** Starts a throwaway server with the validate router mounted at /api/validate. */
function startServer(deps) {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/validate', createValidateRouter(deps));
  const server = createServer(app);
  return new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

function stopServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

test('GET /api/validate/exemplo serves the bundled sample model as JSON', async () => {
  const { server, base } = await startServer();
  try {
    const res = await fetch(`${base}/api/validate/exemplo`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /application\/json/);

    const bodyText = await res.text();
    const expectedText = fs.readFileSync(EXAMPLE_PATH, 'utf8');
    assert.equal(bodyText, expectedText, 'should return the file bytes unchanged');

    const parsed = JSON.parse(bodyText);
    assert.ok(Array.isArray(parsed.relations) && parsed.relations.length > 0);
  } finally {
    await stopServer(server);
  }
});

test('POSTing the bundled example back to /api/validate yields valido: true', async () => {
  const { server, base } = await startServer();
  try {
    const example = JSON.parse(fs.readFileSync(EXAMPLE_PATH, 'utf8'));
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(example),
    });
    assert.equal(res.status, 200);

    const result = await res.json();
    assert.equal(result.valido, true, `example should validate; errors: ${JSON.stringify(result.resumo)}`);
    assert.equal(result.resumo.erros, 0);
    assert.equal(result.resumo.relacoes, example.relations.length);
    for (const rel of result.relacoes) {
      assert.equal(rel.valido, true, `relation "${rel.nome}" should be valid`);
    }
  } finally {
    await stopServer(server);
  }
});

test('GET example then POST it back round-trips to a valid model', async () => {
  const { server, base } = await startServer();
  try {
    const exampleText = await (await fetch(`${base}/api/validate/exemplo`)).text();
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: exampleText,
    });
    assert.equal(res.status, 200);
    const result = await res.json();
    assert.equal(result.valido, true, 'the served example must pass its own validator');
  } finally {
    await stopServer(server);
  }
});

test('POST with an empty payload returns valido:false and a mensagem', async () => {
  const { server, base } = await startServer();
  try {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 200);

    const result = await res.json();
    assert.equal(result.valido, false);
    assert.ok(typeof result.mensagem === 'string' && result.mensagem.length > 0,
      'empty payload should explain that no relation was found');
    assert.equal(result.resumo.relacoes, 0);
    assert.deepEqual(result.relacoes, []);
  } finally {
    await stopServer(server);
  }
});

test('POST with a malformed JSON body is rejected without crashing', async () => {
  const { server, base } = await startServer();
  try {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ this is not valid json ',
    });
    assert.equal(res.status, 400, 'the json body parser should reject malformed input');

    // The server stays up and still serves subsequent valid requests.
    const ok = await fetch(`${base}/api/validate/exemplo`);
    assert.equal(ok.status, 200);
  } finally {
    await stopServer(server);
  }
});

test('GET /api/validate/exemplo returns 404 with { erro } when the example file is missing', async () => {
  const missingPath = path.join(process.cwd(), 'docs', `__no-such-exemplo-${Date.now()}.json`);
  assert.equal(fs.existsSync(missingPath), false, 'the injected path must not exist');

  const { server, base } = await startServer({ examplePath: missingPath });
  try {
    const res = await fetch(`${base}/api/validate/exemplo`);
    assert.equal(res.status, 404);

    const result = await res.json();
    assert.ok(typeof result.erro === 'string' && result.erro.length > 0,
      'missing example should report an `erro` message');
  } finally {
    await stopServer(server);
  }
});

test('GET /api/validate/exemplo returns 500 with { erro, detalhe } when reading the file fails', async () => {
  // Point examplePath at a directory: fs.existsSync() passes (it exists), but
  // fs.readFileSync() throws EISDIR, exercising the catch block rather than the
  // 404 (missing file) branch.
  const dirPath = path.join(process.cwd(), 'docs');
  assert.equal(fs.existsSync(dirPath), true, 'the injected path must exist');
  assert.equal(fs.statSync(dirPath).isDirectory(), true, 'the injected path must be a directory so readFileSync throws');

  const { server, base } = await startServer({ examplePath: dirPath });
  try {
    const res = await fetch(`${base}/api/validate/exemplo`);
    assert.equal(res.status, 500);

    const result = await res.json();
    assert.ok(typeof result.erro === 'string' && result.erro.length > 0,
      'a read failure should report a top-level `erro` message');
    assert.ok(typeof result.detalhe === 'string' && result.detalhe.length > 0,
      'a read failure should surface the underlying error as `detalhe`');
  } finally {
    await stopServer(server);
  }
});

test('GET /api/validate/exemplo localizes the read-failure `erro` to the author\'s language (?lang=en)', async () => {
  // Same EISDIR injection as above, but asserting the localized message text:
  // pointing examplePath at a directory makes readFileSync throw, so the catch
  // block renders relation.validate.error_example_load_failed in ?lang=en.
  const dirPath = path.join(process.cwd(), 'docs');
  assert.equal(fs.statSync(dirPath).isDirectory(), true, 'the injected path must be a directory so readFileSync throws');

  const { server, base } = await startServer({ examplePath: dirPath });
  try {
    const res = await fetch(`${base}/api/validate/exemplo?lang=en`);
    assert.equal(res.status, 500);

    const result = await res.json();
    assert.equal(
      result.erro,
      expectedMessage('relation.validate.error_example_load_failed', 'en'),
      'the read-failure message should be the English text',
    );
  } finally {
    await stopServer(server);
  }
});

test('GET /api/validate/exemplo falls back to Portuguese for the read-failure `erro` when the language is unknown', async () => {
  const dirPath = path.join(process.cwd(), 'docs');
  assert.equal(fs.statSync(dirPath).isDirectory(), true, 'the injected path must be a directory so readFileSync throws');

  const { server, base } = await startServer({ examplePath: dirPath });
  try {
    const res = await fetch(`${base}/api/validate/exemplo?lang=xx-unknown`);
    assert.equal(res.status, 500);

    const result = await res.json();
    assert.equal(
      result.erro,
      expectedMessage('relation.validate.error_example_load_failed', 'pt'),
      'an unknown language should fall back to the Portuguese text',
    );
  } finally {
    await stopServer(server);
  }
});

test('POST /api/validate returns 500 with { valido:false, erro, detalhe } when validateModel throws', async () => {
  const boom = 'validateModel exploded on purpose';
  const { server, base } = await startServer({
    validate: () => { throw new Error(boom); },
  });
  try {
    const res = await fetch(`${base}/api/validate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ relations: [] }),
    });
    assert.equal(res.status, 500);

    const result = await res.json();
    assert.equal(result.valido, false);
    assert.ok(typeof result.erro === 'string' && result.erro.length > 0,
      'a crash should report a top-level `erro` message');
    assert.equal(result.detalhe, boom, 'the thrown message should surface as `detalhe`');
  } finally {
    await stopServer(server);
  }
});
