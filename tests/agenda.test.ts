import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORIAS_PADRAO, categoriaDe, especialDe } from '../src/data/agendaModelo.ts';

const de = (titulo: string, agenda = 'Pessoal', categoria?: string) => categoriaDe({ titulo, agenda, categoria }, CATEGORIAS_PADRAO).id;

test('agrupa pelo título ou pelo nome da agenda, sem ligar para acento', () => {
  assert.equal(de('Fatura Nubank'), 'cartoes');
  assert.equal(de('Salario'), 'pagamentos');
  assert.equal(de('Cartao Inter'), 'cartoes');
  assert.equal(de('Natal', 'Feriados no Brasil'), 'feriados');
  assert.equal(de('Winter'), 'outros');
});

test('o grupo escolhido à mão vale mais que as palavras', () => {
  assert.equal(de('Fatura Nubank', 'Pessoal', 'trabalho'), 'trabalho');
});

test('datas especiais ganham desenho próprio pelo nome', () => {
  assert.equal(especialDe('Véspera de Natal')?.id, 'natal');
  assert.equal(especialDe('Ano-Novo')?.id, 'anonovo');
  assert.equal(especialDe('Dia das Bruxas')?.id, 'halloween');
  assert.equal(especialDe('Aniversário da Natália'), undefined);
});

test('sigla curta só vale como palavra inteira', () => {
  assert.equal(de('Reunião BA'), 'ba');
  assert.equal(de('Call', 'Mandinga'), 'mandinga');
  assert.notEqual(de('Banco'), 'ba');
});
