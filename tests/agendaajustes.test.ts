import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ajustarEventos, chaveDoEvento } from '../src/data/agendaAjustes.ts';

const e = (id: string, titulo: string) => ({ id, titulo, dias: ['2026-01-05'], inicio: '2026-01-05', fim: '2026-01-05', diaInteiro: true, agenda: 'x' });

test('ajustes da agenda: nome mantém ✓ e valor, data e exclusão', () => {
  const a = e('financas-abc-2026-01-05', '✓ Fatura Banco · R$ 10,00');
  assert.equal(chaveDoEvento(a), 'financas-abc');
  assert.equal(ajustarEventos([a], { 'financas-abc': { titulo: 'Cartão' } })[0]!.titulo, '✓ Cartão · R$ 10,00');
  assert.deepEqual(ajustarEventos([a], { [a.id]: { dia: '2026-01-07' } })[0]!.dias, ['2026-01-07']);
  assert.equal(ajustarEventos([a, e('g1', 'y')], { 'financas-abc': { escondido: true } }).length, 1);
});
