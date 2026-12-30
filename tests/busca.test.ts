import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buscar, combina } from '../src/data/busca.ts';

const nomes = ['O fim de tudo', 'A hora da estrela', 'Estrela', 'A estrela sobe', 'Outro livro'];

test('o que começa com o digitado vem primeiro', () => {
  assert.deepEqual(buscar(nomes, 'estre', (n) => [n]), ['Estrela', 'A estrela sobe', 'A hora da estrela']);
  assert.equal(buscar(nomes, 'a hora', (n) => [n])[0], 'A hora da estrela');
});

test('sem acento, em qualquer ordem, pelo autor e com uma letra errada', () => {
  assert.ok(combina('estrela hora', 'A hora da estrela'));
  assert.ok(combina('coracao', 'Coração'));
  assert.ok(combina('lispector', 'A hora da estrela', 'Clarice Lispector'));
  assert.ok(combina('estrlea', 'Estrela'));
  assert.ok(combina('estela', 'Estrela'));
  assert.equal(combina('banana', 'Estrela'), 0);
});
