import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diaNoMes, fixosPagos, juntar, lancamentosDoMes, lerComSinal, lerValor, parcelaNoMes, fixarPassado, valorNoMes, saldo, guardadoNoMes, porMes, receitasDoMes, somar, somarMeses, valeNoMes, type Gasto, type Recorrente, type Reserva } from '../src/data/financasModelo.ts';

test('o valor digitado vira centavos', () => {
  assert.equal(lerValor('12,50'), 1250);
  assert.equal(lerValor('1.234,5'), 123450);
  assert.equal(lerValor('12.5'), 1250);
  assert.equal(lerValor('1.200'), 120000);
  assert.equal(lerValor('R$ 7'), 700);
  assert.equal(lerValor(''), 0);
});

test('parcelas caem nos meses seguintes sem perder centavo', () => {
  const g: Gasto = { valor: 10000, data: '2026-11-20', forma: 'credito', parcelas: 3 };
  assert.deepEqual(parcelaNoMes(g, '2026-11'), { valor: 3334, numero: 1, de: 3 });
  assert.deepEqual(parcelaNoMes(g, '2027-01'), { valor: 3333, numero: 3, de: 3 });
  assert.equal(parcelaNoMes(g, '2027-02'), undefined);
  assert.equal(parcelaNoMes(g, '2026-10'), undefined);
  const meses = ['2026-11', '2026-12', '2027-01'].map((m) => somar(lancamentosDoMes([{ id: '1', dados: g }], m)));
  assert.equal(meses.reduce((a, b) => a + b), 10000);
});

test('só o crédito parcela, e o mês vira o ano', () => {
  assert.equal(parcelaNoMes({ valor: 500, data: '2026-05-01', forma: 'pix', parcelas: 4 }, '2026-06'), undefined);
  assert.equal(somarMeses('2026-12', 1), '2027-01');
  assert.equal(somarMeses('2026-01', -1), '2025-12');
});

test('invoice só entra no mês em que o dinheiro chega', () => {
  const entradas = [
    { id: 'i', dados: { tipo: 'invoice' as const, data: '2026-11-30', recebidoEm: '2026-12-05', valor: 500000 } },
    { id: 'p', dados: { tipo: 'invoice' as const, data: '2026-12-28' } },
    { id: 'd', dados: { tipo: 'diaria' as const, data: '2026-12-02', valor: 8000 } },
  ];
  assert.deepEqual(receitasDoMes(entradas, [], '2026-11', '2026-12-30'), []);
  assert.deepEqual(receitasDoMes(entradas, [], '2026-12', '2026-12-30').map((r) => r.id), ['i', 'd']);
  assert.equal(lerComSinal('-20,50'), -2050);
});

test('o que é fixo só conta no mês marcado', () => {
  const aluguel: Recorrente = { tipo: 'fixo', nome: 'Aluguel', valor: 100000, dia: 31, desde: '2026-10', ate: '2027-02', pagos: { '2027-02': 101000 } };
  const lista = [{ id: 'a', dados: aluguel }];
  assert.equal(valeNoMes(aluguel, '2026-09'), false);
  assert.equal(valeNoMes(aluguel, '2027-03'), false);
  assert.equal(diaNoMes('2027-02', 31), '2027-02-28');
  assert.equal(somar(fixosPagos(lista, '2027-02')), 101000);
  assert.deepEqual(fixosPagos(lista, '2027-01'), []);
  assert.deepEqual(receitasDoMes([], lista, '2027-02', '2026-12-30'), []);
});

test('cartões e áreas do questionário ganham cor e não duplicam os de fábrica', () => {
  const padrao = [{ id: 'bb', nome: 'Banco do Brasil', cor: '#d9a900' }];
  const salvos = [{ id: 'x', dados: { nome: 'Nubank', ordem: 1 } }, { id: 'y', dados: { nome: 'banco do brasil', ordem: 0 } }];
  assert.deepEqual(juntar(padrao, salvos, false).map((c) => [c.id, c.dados.cor]), [['y', '#d9a900'], ['x', '#8a05be']]);
  assert.deepEqual(juntar(padrao, [], false).map((c) => c.id), ['bb']);
  assert.equal(juntar([], [{ id: 'z', dados: { nome: 'Extra', ordem: 0 } }], true)[0].dados.icone, 'estrela');
});

test('o salário fixo entra sozinho no dia, sem digitar de novo', () => {
  const salario: Recorrente = { tipo: 'entrada', nome: 'Salário', valor: 200000, dia: 5, desde: '2026-10' };
  assert.equal(valorNoMes(salario, '2026-12', '2026-12-30'), 200000);
  assert.equal(valorNoMes(salario, '2027-01', '2027-01-04'), 0);
  assert.equal(valorNoMes({ ...salario, pagos: { '2026-12': 0 } }, '2026-12', '2026-12-30'), 0);
  assert.equal(valorNoMes(salario, '2026-09', '2026-12-30'), 0);
  assert.deepEqual(fixarPassado(salario, '2026-12-30'), { '2026-10': 200000, '2026-11': 200000 });
});

test('caixinha soma o que entrou e diz quanto guardar por mês', () => {
  const viagem: Reserva = { tipo: 'caixinha', nome: 'Viagem', cor: '#000000', meta: 100000, prazo: '2027-03-10', movimentos: [{ data: '2026-12-01', valor: 30000 }, { data: '2026-11-01', valor: 20000 }, { data: '2026-12-20', valor: -10000 }] };
  assert.equal(saldo(viagem), 40000);
  assert.equal(guardadoNoMes([viagem], '2026-12'), 20000);
  assert.equal(porMes(viagem, '2026-12-30'), 15000);
  assert.equal(porMes({ ...viagem, prazo: '2026-01-01' }, '2026-12-30'), 60000);
});

test('antecipar leva a parcela para o mês escolhido, sem mudar o total', async () => {
  const { lancamentosDoMes, ehMeu } = await import('../src/data/financasModelo.ts');
  const g = { valor: 30000, data: '2026-01-10', forma: 'credito' as const, parcelas: 3, antecipadas: { 1: '2026-01' } };
  const janeiro = lancamentosDoMes([{ id: 'a', dados: g }], '2026-01');
  assert.deepEqual(janeiro.map((l) => [l.numero, l.noMes, !!l.antecipada]), [[1, 10000, false], [2, 10000, true]]);
  assert.equal(lancamentosDoMes([{ id: 'a', dados: g }], '2026-02').length, 0);
  assert.equal(lancamentosDoMes([{ id: 'a', dados: g }], '2026-03')[0].numero, 3);
  assert.equal(ehMeu({ ...g, empresa: 'ba' }), false);
});

test('o nome do gasto sugere a área', async () => {
  const { palpiteDeArea } = await import('../src/data/faturaBB.ts');
  assert.equal(palpiteDeArea('Unha'), 'beleza');
  assert.equal(palpiteDeArea('teclado novo'), 'tecnologia');
  assert.equal(palpiteDeArea('RENNER LOJA 12'), 'roupas');
  assert.equal(palpiteDeArea('MERCADOLIVRE*XYZ'), 'compras');
  assert.equal(palpiteDeArea('Mercado do bairro'), 'mercado');
});

test('o nome do extrato leva à área certa', async () => {
  const { palpiteDeArea } = await import('../src/data/faturaBB.ts');
  assert.equal(palpiteDeArea('DISAL ADMINISTRADORA DE CONSORCIOS'), 'transporte');
  assert.equal(palpiteDeArea('REDE MIX PITUBA'), 'mercado');
  assert.equal(palpiteDeArea('ATACADAO 123'), 'mercado');
  assert.equal(palpiteDeArea('agua mineral'), 'comida');
  assert.equal(palpiteDeArea('conta de agua embasa'), 'casa');
});

test('assinatura conta sozinha, sem repetir o que já veio na fatura, e para no último mês', async () => {
  const { fixosPagos, chaveDeCobranca } = await import('../src/data/financasModelo.ts');
  const r = { id: 'p', dados: { tipo: 'assinatura' as const, nome: 'Paramount', valor: 1990, dia: 5, desde: '2026-01', ate: '2026-03', automatica: true, chave: chaveDeCobranca('Paramount') } };
  assert.equal(fixosPagos([r], '2026-02', [], '2026-12-30').length, 1);
  assert.equal(fixosPagos([r], '2026-04', [], '2026-12-30').length, 0);
  const fatura = [{ dados: { valor: 1990, data: '2026-02-05', forma: 'credito' as const, origem: 'PARAMOUNT+ 123' } }];
  assert.equal(fixosPagos([r], '2026-02', fatura, '2026-12-30').length, 0);
});
