/**
 * Tests for built-in entity resolution in the model validator
 * (server/validate/validator.js + server/validate/builtin-entities.js).
 *
 * The validator builds its "universe" of known entities from the relations sent
 * in the request AND the shipped built-in catalog (CDM applicationCommon, demo
 * seeds, schema.org). These guard that:
 *  - a reference to a built-in entity NOT sent in the payload resolves (no
 *    spurious "entidade não encontrada" warning) and is still checked for att
 *    existence / bidirectionality;
 *  - opting out (`incluirEntidadesBuiltin: false`) restores the old
 *    submit-everything behavior;
 *  - a submitted relation overrides a built-in of the same name.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { validateModel } from '../server/validate/validator.js';

/** A relation that associates to the built-in CDM `account` entity. */
function ordersReferencing(counterpartAtt) {
  return {
    pot: 'relation',
    name: 'my_orders',
    columns: {
      id: 'id',
      the_account: {
        name: 'the_account',
        attribute_kind: ['association'],
        association: {
          counterparts: [
            { counterpart_entity: 'account', counterpart_association_att: counterpartAtt },
          ],
        },
      },
    },
    items: [],
  };
}

test('built-in entity reference resolves without a not-found warning', () => {
  const result = validateModel({ relations: [ordersReferencing('owner')] });
  const rel = result.relacoes[0];
  const notFound = rel.avisos.find((a) => /entidade não encontrada/i.test(a.mensagem));
  assert.equal(notFound, undefined, 'should not warn that the built-in entity is missing');
});

test('opting out restores the "entity not found" warning', () => {
  const result = validateModel({
    incluirEntidadesBuiltin: false,
    relations: [ordersReferencing('owner')],
  });
  const rel = result.relacoes[0];
  const notFound = rel.avisos.find((a) => /entidade não encontrada/i.test(a.mensagem));
  assert.ok(notFound, 'with built-ins disabled the reference is unknown again');
});

test('english alias includeBuiltins:false also opts out', () => {
  const result = validateModel({
    includeBuiltins: false,
    relations: [ordersReferencing('owner')],
  });
  const notFound = result.relacoes[0].avisos.find((a) => /entidade não encontrada/i.test(a.mensagem));
  assert.ok(notFound, 'english alias should disable the built-in catalog');
});

test('a nonexistent att on a built-in still produces a precise error (not just not-found)', () => {
  const result = validateModel({ relations: [ordersReferencing('definitely_not_a_real_att')] });
  const rel = result.relacoes[0];
  const attError = rel.erros.find((e) => /não existe na entidade/i.test(e.mensagem));
  assert.ok(attError, 'the entity resolved so its attributes are inspected');
});

test('a submitted relation overrides a built-in of the same name', () => {
  const customAccount = {
    pot: 'relation',
    name: 'account',
    columns: { id: 'id', my_custom_col: 'string' },
    items: [],
  };
  const result = validateModel({ relations: [ordersReferencing('my_custom_col'), customAccount] });
  const orders = result.relacoes.find((r) => r.nome === 'my_orders');
  const attError = orders.erros.find((e) => /não existe na entidade/i.test(e.mensagem));
  assert.equal(attError, undefined, 'my_custom_col exists on the overriding account, so no att error');
});

test('resolving against a built-in adds an info note naming the entity', () => {
  const result = validateModel({ relations: [ordersReferencing('owner')] });
  const rel = result.relacoes[0];
  const note = rel.informacoes.find((i) => /"account"/.test(i.mensagem) && /built-in/i.test(i.mensagem));
  assert.ok(note, 'should add an info note that "account" came from the built-in catalog');
});

test('the info note names the specific catalog (CDM) the match came from', () => {
  const result = validateModel({ relations: [ordersReferencing('owner')] });
  const rel = result.relacoes[0];
  const note = rel.informacoes.find((i) => /"account"/.test(i.mensagem));
  assert.ok(note, 'an info note for "account" should exist');
  assert.match(note.mensagem, /CDM applicationCommon/, 'names the CDM catalog specifically');
  assert.doesNotMatch(
    note.mensagem,
    /CDM, exemplos ou schema\.org/,
    'should no longer lump all catalogs together',
  );
});

/** A relation that associates to the built-in schema.org `Person` entity. */
function teamReferencingPerson() {
  return {
    pot: 'relation',
    name: 'my_team',
    columns: {
      id: 'id',
      lead: {
        name: 'lead',
        attribute_kind: ['association'],
        association: {
          counterparts: [
            { counterpart_entity: 'Person', counterpart_association_att: 'does_not_exist' },
          ],
        },
      },
    },
    items: [],
  };
}

test('a schema.org match is labeled schema.org, not CDM', () => {
  const result = validateModel({ relations: [teamReferencingPerson()] });
  const rel = result.relacoes[0];
  const note = rel.informacoes.find((i) => /"Person"/.test(i.mensagem));
  assert.ok(note, 'an info note for "Person" should exist');
  assert.match(note.mensagem, /schema\.org/, 'names the schema.org catalog specifically');
  assert.doesNotMatch(note.mensagem, /CDM applicationCommon/, 'not attributed to CDM');
});

test('the built-in info note adds no errors/warnings', () => {
  const result = validateModel({ relations: [ordersReferencing('owner')] });
  const rel = result.relacoes[0];
  const builtinErr = rel.erros.find((e) => /built-in|incorporadas/i.test(e.mensagem));
  const builtinWarn = rel.avisos.find((a) => /built-in|incorporadas/i.test(a.mensagem));
  assert.equal(builtinErr, undefined, 'no error from the info note');
  assert.equal(builtinWarn, undefined, 'no warning from the info note');
});

test('no built-in info note when the reference is a submitted relation', () => {
  const customAccount = {
    pot: 'relation',
    name: 'account',
    columns: {
      id: 'id',
      back: {
        name: 'back',
        attribute_kind: ['association'],
        association: {
          counterparts: [
            { counterpart_entity: 'my_orders', counterpart_association_att: 'the_account' },
          ],
        },
      },
    },
    items: [],
  };
  const result = validateModel({ relations: [ordersReferencing('back'), customAccount] });
  const orders = result.relacoes.find((r) => r.nome === 'my_orders');
  const note = orders.informacoes.find((i) => /built-in|incorporadas/i.test(i.mensagem));
  assert.equal(note, undefined, 'submitted "account" overrides the built-in, so no note');
});

test('opting out of built-ins produces no built-in info note', () => {
  const result = validateModel({
    incluirEntidadesBuiltin: false,
    relations: [ordersReferencing('owner')],
  });
  const rel = result.relacoes[0];
  const note = rel.informacoes.find((i) => /built-in|incorporadas/i.test(i.mensagem));
  assert.equal(note, undefined, 'no catalog merged means no resolution note');
});
