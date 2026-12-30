import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoDoRecap, jogosDoAno, musicaDoAno, recapGeral } from '../src/data/recapGeral.ts';

test('recap: em janeiro mostra o ano que acabou', () => {
  assert.equal(anoDoRecap('2026-12-30'), '2026');
  assert.equal(anoDoRecap('2027-01-05'), '2026');
  assert.equal(anoDoRecap('2027-02-01'), '2027');
});

test('recap: músicas contam minutos e os artistas mais ouvidos', () => {
  const t = (em: string, artista: string) => ({ em, artista, titulo: 'x', duracao: 180_000 });
  const m = musicaDoAno([t('2026-03-10T12:00:00Z', 'A'), t('2026-03-11T12:00:00Z', 'B'), t('2026-05-10T12:00:00Z', 'B'), t('2025-05-10T12:00:00Z', 'C')], '2026');
  assert.equal(m.total, 3);
  assert.equal(m.minutos, 9);
  assert.equal(m.artistas[0]!.nome, 'B');
  assert.equal(m.desde, '2026-03-10');
  assert.equal(m.meses[2], 2);
});

test('recap: jogo sem nada no ano fica de fora, e ano vazio não quebra', () => {
  const j = jogosDoAno([{ id: '1', nome: 'a', fim: '2026-02-01', platinadoEm: '2026-02-02' }, { id: '2', nome: 'b', fim: '2024-01-01' }], '2026');
  assert.deepEqual([j.jogados.length, j.terminados.length, j.platinados.length], [1, 1, 1]);
  assert.equal(recapGeral({ tocadas: [], series: [], filmes: [], livros: [], jogos: [] }, '2026').total, 0);
});
