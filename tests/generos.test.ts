import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apagarGenero, aplicarTrocas, liberar, naOrdem, nomeDeOrigem, renomear } from '../src/data/generosModelo.ts';

test('renomear, voltar ao nome antigo e apagar gêneros', () => {
  let t = renomear({}, 'GL', 'Sáficas');
  assert.deepEqual(aplicarTrocas(['GL', 'Drama'], t), ['Sáficas', 'Drama']);
  assert.equal(nomeDeOrigem(t, 'Sáficas', ['GL', 'BL']), 'GL');
  t = renomear(t, 'Sáficas', 'GL');
  assert.deepEqual(aplicarTrocas(['GL', 'Sáficas'], t), ['GL']);
  t = apagarGenero(renomear(t, 'Drama', 'Novelão'), 'Novelão');
  assert.deepEqual(aplicarTrocas(['Drama', 'Novelão', 'GL'], t), ['GL']);
  assert.deepEqual(aplicarTrocas(['Drama'], liberar(t, 'Drama')), ['Drama']);
});

test('a ordem escolhida vem primeiro e o resto mantém o lugar', () => {
  assert.deepEqual(naOrdem(['a', 'b', 'c', 'd'], ['c', 'a']), ['c', 'a', 'b', 'd']);
});
