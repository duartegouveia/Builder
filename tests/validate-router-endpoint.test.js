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
 *  - a malformed-JSON body is rejected (error path) without crashing the server.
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

/** Starts a throwaway server with the validate router mounted at /api/validate. */
function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/validate', createValidateRouter());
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
