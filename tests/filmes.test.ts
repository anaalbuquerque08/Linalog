import assert from 'node:assert/strict';
import { test } from 'node:test';
import { marcarCompanhia, marcarVisto, recapDeFilmes, revistoVezes, tirarVez, type Filme } from '../src/data/filmesModelo.ts';
import { juntarSugestoes } from '../src/data/sugestoes.ts';

const filme = (): Filme => ({ nome: 'F', situacao: 'quero', vistas: [], criada: '2025-01-01', mexida: 0, minutos: 120, generos: ['Drama'] });

test('cada vez vista conta, e tirar a última devolve para Quero ver', () => {
  const f = marcarVisto(marcarVisto(filme(), '2024-05-01'), '2025-02-02');
  assert.equal(f.situacao, 'visto');
  assert.equal(revistoVezes(f), 1);
  assert.equal(tirarVez(tirarVez(f, 1), 0).situacao, 'quero');
});

test('o recap separa o que foi reprise no ano', () => {
  const f = marcarVisto(marcarVisto(filme(), '2024-05-01'), '2025-02-02');
  const r = recapDeFilmes([{ dados: f }], '2025');
  assert.equal(r.doAno.length, 1);
  assert.equal(r.revistos, 1);
  assert.equal(r.estreias.length, 0);
  assert.equal(r.minutos, 120);
});

test('sobe nas sugestões o que é próximo de mais de um título', () => {
  const t = (id: number) => ({ id, nome: String(id) });
  const lista = juntarSugestoes([
    { nome: 'A', peso: 1, parecidos: [t(1), t(2)] },
    { nome: 'B', peso: 1, parecidos: [t(2), t(3)] },
  ], new Set(['3']));
  assert.deepEqual(lista.map((s) => s.id), [2, 1]);
});

test('a companhia continua na vez certa quando outra é tirada', () => {
  let f = marcarVisto(marcarVisto(marcarVisto(filme(), '2023'), '2024'), '2025');
  f = marcarCompanhia(f, 2, ['ana']);
  assert.deepEqual(tirarVez(f, 0).com, [[], ['ana']]);
});
