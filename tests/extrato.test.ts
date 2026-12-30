import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ehExtratoNubank, lerExtratoNubank, palpiteDeClasse } from '../src/data/extratoNubank.ts';

// Extrato inventado, no formato do banco.
const linhas = [
  'Fulana de Tal', 'CPF •••.222.333-•• Agência 0001 Conta', '01 DE DEZEMBRO DE 2026 a 29 DE DEZEMBRO DE 2026 VALORES EM R$', 'Movimentações',
  '01 DEZ 2026 Total de entradas + 1.580,00',
  'Transferência recebida pelo Pix BELTRANO SILVA 12345678901 - 80,00', '12.000.000/0001-00 - BANCO X',
  'Transferência recebida pelo Pix ESTUDIO AZUL LTDA - 11.000.000/0001-00 - 1.500,00',
  'Total de saídas - 600,00', 'Transferência enviada pelo Pix Fulana de Tal - •••. 500,00',
  'Tem alguma dúvida? Fale com a gente', 'Extrato gerado dia 1 de 2', 'Fulana de Tal', '01 DE DEZEMBRO DE 2026 a 29 DE DEZEMBRO DE 2026 VALORES EM R$',
  '222.333-•• - OUTRO BANCO', 'Compra no débito PADARIA DA ESQUINA 20,00', 'Aplicação RDB 80,00',
];

test('lê o extrato e separa o que é próprio, gasto, diária e salário', () => {
  assert.ok(ehExtratoNubank(linhas));
  const m = lerExtratoNubank(linhas);
  assert.deepEqual(m.map((x) => [x.nome, x.valor, x.entrada]), [
    ['BELTRANO SILVA', 8000, true], ['ESTUDIO AZUL LTDA', 150000, true], ['Fulana de Tal', 50000, false], ['PADARIA DA ESQUINA', 2000, false], ['Aplicação RDB', 8000, false],
  ]);
  assert.deepEqual(m.map((x) => palpiteDeClasse(x, m, 8000)), ['diaria', 'salario', 'meu', 'gasto', 'guardar']);
});
