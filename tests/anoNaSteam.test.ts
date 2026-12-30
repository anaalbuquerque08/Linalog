import assert from 'node:assert/strict';
import { test } from 'node:test';
import { minutosDoAno } from '../src/data/anoNaSteam.ts';
import type { Item } from '../src/data/jogosModelo.ts';
import { jogosDoAno } from '../src/data/recapGeral.ts';

test('horas do ano: o que passou do total guardado no começo', () => {
  const jogos = [{ id: 'a', minutos: 900 }, { id: 'novo', minutos: 60 }];
  assert.deepEqual(minutosDoAno(jogos, { em: '2027-01-01', minutos: { a: 800 } }), { a: 100, novo: 60 });
  assert.equal(minutosDoAno(jogos), undefined);
});

test('jogos do ano: sem oculto, e o total desde sempre não decide a ordem', () => {
  const jogos: Item[] = [
    { id: 'antigo', nome: 'Antigo', minutos: 90_000, jogadoEm: '2026-02-01' },
    { id: 'novo', nome: 'Novo', minutos: 60, jogadoEm: '2026-03-01', fim: '2026-03-02' },
    { id: 'escondido', nome: 'Escondido', jogadoEm: '2026-03-01', oculto: true },
  ];
  assert.deepEqual(jogosDoAno(jogos, '2026').jogados.map((j) => j.id), ['novo', 'antigo']);
  assert.deepEqual(jogosDoAno(jogos, '2026', { conquistas: { antigo: 3 } }).jogados.map((j) => j.id), ['antigo', 'novo']);
});
