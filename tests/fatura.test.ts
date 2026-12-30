import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areaDaLoja, nomeBonito, chaveDaLoja, lerFaturaBB, mesDaCobranca, palpiteDeArea } from '../src/data/faturaBB.ts';
import { parcelaNoMes } from '../src/data/financasModelo.ts';

// Linhas inventadas, no formato do banco.
const linhas = [
  'Vencimento', '05/01/2027 Pagamentos/Créditos R$ -10,00', 'Fatura fechada em 25/12/2026',
  'Fechamento da próxima fatura 22/01/2027', 'SALDO FATURA ANTERIOR BR R$ 10,00',
  '03/12 PGTO. CASH AG. 1 BR R$ -10,00', '18/12 LOJA AZUL CIDADE BR R$ -50,00', '17/12 LOJA AZUL CIDADE BR R$ 50,00',
  '23/12 IOF - COMPRA NO EXTERIOR R$ 1,00', '07/11 LOJA VERDE PARC 02/03 CIDADE BR R$ 30,00', 'Total da Fatura R$ 31,00',
];

test('lê compras, ignora pagamento e anula o que foi estornado', () => {
  const f = lerFaturaBB(linhas);
  assert.equal(f.vence, '2027-01-05');
  assert.equal(f.total, 3100);
  assert.equal(f.proximoFechamento, 22);
  assert.equal(f.itens.filter((i) => !i.estornada).reduce((t, i) => t + i.valor, 0), 3100);
  assert.equal(f.itens.length, 3);
  assert.deepEqual(f.itens[2].parcela, { numero: 2, de: 3 });
  assert.equal(f.itens[2].nome, 'LOJA VERDE CIDADE');
  assert.equal(f.itens[2].data, '2026-11-07');
});

test('a cobrança cai no mês do vencimento e a parcela continua de onde estava', () => {
  assert.equal(mesDaCobranca('2026-12-10', 22, 5), '2027-01');
  assert.equal(mesDaCobranca('2026-12-23', 22, 5), '2027-02');
  assert.equal(mesDaCobranca('2026-12-10', 5, 15), '2027-01');
  const g = { valor: 6000, data: '2026-11-07', forma: 'credito' as const, fatura: '2027-01', parcelas: 2, parcelaInicial: 2 };
  assert.deepEqual(parcelaNoMes(g, '2027-02'), { valor: 3000, numero: 3, de: 3 });
  assert.equal(parcelaNoMes(g, '2026-11'), undefined);
  assert.equal(palpiteDeArea('99* SAO PAULO'), 'transporte');
});

test('a mesma loja é reconhecida de uma fatura para outra', () => {
  assert.equal(chaveDaLoja('ANTEC 02/03-LOJINHA LAUR'), chaveDaLoja('LOJINHA PARC 01/02 OUTRA CIDADE'));
  assert.equal(chaveDaLoja('MP*SAPATARIA OSASCO'), chaveDaLoja('MP *SAPATARIA SAO PAULO'));
  assert.notEqual(chaveDaLoja('99* SAO PAULO'), chaveDaLoja('LOJAS AZUL SAO PAULO'));
  assert.notEqual(chaveDaLoja('LOJAS AZUL'), chaveDaLoja('LOJAS VERDE'));
  assert.notEqual(chaveDaLoja('Google GOOGLE*ONE 14M SAO PAULO'), chaveDaLoja('DL*GOOGLE Google SAO PAULO'));
});

test('área e nome das compras no débito', () => {
  const areas = [{ id: 'comida', dados: { nome: 'Comida fora' } }, { id: 'x', dados: { nome: 'Transporte' } }];
  assert.equal(areaDaLoja('SUBWAY CENTRO', areas), 'comida');
  assert.equal(areaDaLoja('Uber UBER *TRIP', areas), 'x');
  assert.equal(nomeBonito('DL *UberRides'), 'Uber');
  assert.equal(nomeBonito('12 - LOJA EXEMPLO - SP'), 'Loja Exemplo');
});
