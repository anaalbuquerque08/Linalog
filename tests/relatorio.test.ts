import assert from 'node:assert/strict';
import { test } from 'node:test';
import { maisRepetidas, minutos, porMes } from '../src/data/relatorio.ts';

const ouvida = (em: string, titulo = 'A', duracao = 180000) => ({ em, titulo, artista: 'X', duracao });

test('conta as mais repetidas, da maior para a menor', () => {
  assert.deepEqual(maisRepetidas(['b', 'a', 'b', 'c', 'b', 'a'], 2), [{ nome: 'b', vezes: 3 }, { nome: 'a', vezes: 2 }]);
});

test('soma os minutos', () => {
  assert.equal(minutos([ouvida('2027-01-01T12:00:00Z'), ouvida('2027-01-02T12:00:00Z', 'B', 210000)]), 7);
});

test('separa por mês, o mais recente primeiro', () => {
  const meses = porMes([ouvida('2027-01-15T12:00:00Z'), ouvida('2027-02-15T12:00:00Z'), ouvida('2027-01-16T12:00:00Z')]);
  assert.deepEqual(meses.map((m) => [m.mes, m.ouvidas.length]), [['2027-02', 1], ['2027-01', 2]]);
});
