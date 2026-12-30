import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acompanharEpisodios, desfazerRevisao, marcarEpisodios, rever, type Serie } from '../src/data/seriesModelo.ts';
import { comAPessoa, contatos, juntosNasSeries, resumoDaCompanhia } from '../src/data/companhia.ts';

const base: Serie = { nome: 'S', temporadas: [{ numero: 1, episodios: 2, exibidos: 2 } as Serie['temporadas'][number]], situacao: 'assistindo', vistos: {}, mexida: 0 };

test('cada vez de um episódio tem a sua companhia', () => {
  let s = marcarEpisodios(base, 1, [1, 2], true, '2026-01-01');
  s = acompanharEpisodios(s, 1, [1], ['ana']);
  s = rever(s, 1, [1], '2026-02-01');
  s = acompanharEpisodios(s, 1, [1], ['bia']);
  assert.deepEqual(s.comEps?.['1:1'], [['ana'], ['bia']]);
  assert.deepEqual(desfazerRevisao(s, 1, 1).comEps?.['1:1'], [['ana']]);
  assert.equal(marcarEpisodios(s, 1, [1], false).comEps?.['1:1'], undefined);
});

test('recap: companhia do ano, do mês e maratona', () => {
  let s = marcarEpisodios(base, 1, [1, 2], true, '2026-03-05');
  s = acompanharEpisodios(s, 1, [1, 2], ['ana']);
  s = rever(s, 1, [1], '2026-04-01');
  s = acompanharEpisodios(s, 1, [1], ['bia']);
  const juntos = juntosNasSeries([{ id: 'x', dados: s }], '2026');
  const r = resumoDaCompanhia(juntos);
  assert.equal(r.ranking[0].pessoa, 'ana');
  assert.equal(r.meses[2], 'ana');
  assert.equal(r.meses[3], 'bia');
  assert.deepEqual(comAPessoa(juntos, 'ana').maratona, ['2026-03-05', 2]);
  assert.equal(comAPessoa(juntos, 'bia').maratona, undefined);
});

test('contatos conta sessões, episódios e jogos', () => {
  let s = marcarEpisodios(base, 1, [1, 2], true, '2026-03-05');
  s = acompanharEpisodios(s, 1, [1, 2], ['ana']);
  const filme = { com: [['bia'], ['ana']] } as never;
  assert.deepEqual([...contatos([filme], [s], [{ com: ['bia'] }])].sort(), [['ana', 3], ['bia', 2]]);
});
