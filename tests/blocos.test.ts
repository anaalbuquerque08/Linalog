import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ordenarBlocos } from '../src/data/financasModelo.ts';

test('mantém a ordem escolhida, esconde os pedidos e põe os novos no fim', () => {
  const r = ordenarBlocos(['a', 'b', 'c', 'd'], ['c', 'a', 'sumiu'], ['a']);
  assert.deepEqual(r, { visiveis: ['c', 'b', 'd'], ocultos: ['a'] });
});
