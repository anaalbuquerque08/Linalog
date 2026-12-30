import assert from 'node:assert/strict';
import { test } from 'node:test';
import { viASerieToda, type Serie } from '../src/data/seriesModelo.ts';

test('série toda: marca as temporadas com quem estava junto, sem apagar datas', () => {
  const serie: Serie = {
    nome: 'x', temporadas: [{ numero: 1, episodios: 2, exibidos: 2 }, { numero: 2, episodios: 3, exibidos: 1 }],
    situacao: 'quero', vistos: { 1: [1] }, datas: { '1:1': '2020' }, mexida: 0,
  };
  const s = viASerieToda(serie, ['mae'], '');
  assert.deepEqual(s.vistos, { 1: [1, 2], 2: [1] });
  assert.deepEqual(s.datas, { '1:1': '2020' });
  assert.deepEqual(s.comEps, { '1:1': [['mae']], '1:2': [['mae']], '2:1': [['mae']] });
  assert.equal(viASerieToda(serie, [], '2019').datas!['1:1'], '2019');
});
