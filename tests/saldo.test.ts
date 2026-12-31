import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixosPagos, minhaParte, movimentado } from '../src/data/financasModelo.ts';

test('um gasto anotado depois sai do saldo; o de outra pessoa e o de mês anterior não', () => {
  const g = (valor: number, data: string, pessoa?: string) => ({ dados: { valor, data, forma: 'pix' as const, pessoa } });
  const antes = movimentado([], [], [g(1000, '2026-12-10')], '2026-12-30', '2026-12-30');
  const depois = movimentado([], [], [g(1000, '2026-12-10'), g(3000, '2026-12-30'), g(500, '2026-12-30', 'mae'), g(900, '2026-11-02')], '2026-12-30', '2026-12-30');
  assert.equal(10000 + depois - antes, 7000);
});

test('guardar na caixinha tira da carteira', () => {
  const r = [{ dados: { tipo: 'caixinha' as const, nome: 'R', cor: '#000', movimentos: [{ data: '2026-12-30', valor: 2000 }] } }];
  assert.equal(movimentado([], [], [], '2026-12-30', '2026-12-30', r), -2000);
});

test('conta dividida desconta só a metade', () => {
  const [l] = fixosPagos([{ id: 'c', dados: { tipo: 'fixo', nome: 'Carro', valor: 40000, dia: 10, desde: '2026-12', metade: true, pagos: { '2026-12': minhaParte({ tipo: 'fixo', nome: 'Carro', valor: 40000, dia: 10, desde: '2026-12', metade: true }) } } }], '2026-12', [], '2026-12-30');
  assert.equal(l!.valor, 20000);
});

test('cobrança automática não desce o saldo sozinha', () => {
  const r = [{ id: 'a', dados: { tipo: 'assinatura' as const, nome: 'S', valor: 2000, dia: 1, desde: '2026-12', automatica: true } }];
  assert.equal(movimentado([], r, [], '2026-12-30', '2026-12-30') + 0, 0);
});

test('a sobra do mês mandada para a caixinha não mexe na conta', () => {
  const r = [{ dados: { tipo: 'caixinha' as const, nome: 'R', cor: '#000', movimentos: [{ data: '2026-12-30', valor: 2000, fechamento: '2026-12' }] } }];
  assert.equal(movimentado([], [], [], '2026-12-30', '2026-12-30', r) + 0, 0);
});
