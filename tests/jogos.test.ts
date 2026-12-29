import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anos, aoDesmarcar, aoMarcar, doMes, entradas, juntar, sugestoesDoMes, type Marca, appidDe, resumo, filtrarBacklog, aoPlatinarNaSteam } from '../src/data/jogosModelo.ts';

const dezembro = Math.floor(new Date(2026, 11, 15).getTime() / 1000);
const steam = [
  { appid: 431960, nome: 'Wallpaper Engine', minutos: 9000, recentes: 0, ultimo: dezembro + 100 },
  { appid: 10, nome: 'A', minutos: 60, recentes: 0, ultimo: dezembro },
];

test('Wallpaper Engine vem escondido, mas pode voltar', () => {
  assert.equal(juntar(steam, new Map())[0].oculto, true);
  assert.equal(juntar(steam, new Map([['431960', { oculto: false }]]))[0].oculto, false);
});

test('jogos à mão entram junto com os da Steam', () => {
  const marcas = new Map<string, Marca>([['m-1', { manual: { nome: 'Zelda', plataforma: 'Switch' }, estado: 'finalizado', mes: '2028-03' }]]);
  const itens = juntar(steam, marcas);
  assert.equal(itens.length, 3);
  assert.deepEqual(doMes(itens, '2028-03').map((i) => i.nome), ['Zelda']);
  assert.deepEqual(anos(itens), ['2024', '2025', '2026', '2027', '2028']);
});

test('emprestado fica na biblioteca e some da lista de emprestados se for comprado', () => {
  const marcas = new Map<string, Marca>([['99', { emprestado: { nome: 'Da irmã', minutos: 30, visto: dezembro } }], ['10', { emprestado: { nome: 'A', minutos: 1, visto: 0 } }]]);
  const itens = juntar(steam.slice(1), marcas);
  assert.deepEqual(itens.map((i) => [i.id, Boolean(i.familia)]).sort(), [['10', false], ['99', true]]);
});

test('sugestões do mês trazem o que ainda não foi marcado', () => {
  assert.deepEqual(sugestoesDoMes(juntar(steam.slice(1), new Map()), '2026-12').map((i) => i.nome), ['A']);
});

test('ao finalizar, mantém o começo e preenche o término com hoje', () => {
  const item = { id: '10', nome: 'A', estado: 'jogando', inicio: '2026-11-02', ultimo: dezembro };
  const depois = { ...item, ...aoMarcar(item, 'finalizado', new Date(2027, 0, 20)) };
  assert.deepEqual([depois.inicio, depois.fim], ['2026-11-02', '2027-01-20']);
});

test('rejogado aparece no mês original e no da nova jogada', () => {
  const marca = { estado: 'rejogado', fim: '2026-12-15', rejogadoEm: '2027-10-03' };
  assert.deepEqual(entradas(marca), [{ mes: '2026-12', grupo: 'finalizado' }, { mes: '2027-10', grupo: 'rejogado' }]);
  assert.deepEqual(entradas({ ...marca, ...aoDesmarcar('rejogado') }), [{ mes: '2026-12', grupo: 'finalizado' }]);
});

test('marcação antiga, só com o mês, continua aparecendo', () => {
  assert.deepEqual(entradas({ estado: 'finalizado', mes: '2026-12' }), [{ mes: '2026-12', grupo: 'finalizado' }]);
});

test('aceita o ID ou o link da Steam', () => {
  assert.equal(appidDe(' 1245620 '), 1245620);
  assert.equal(appidDe('https://store.steampowered.com/app/1245620/ELDEN_RING/'), 1245620);
  assert.equal(appidDe('Elden Ring 2'), undefined);
  assert.equal(appidDe(''), undefined);
});

test('os números da tela contam os finalizados do ano', () => {
  const hoje = new Date(2026, 11, 29);
  const itens = [
    { id: '1', nome: 'A', minutos: 60, fim: '2026-03-01', platinadoEm: '2026-05-01', ultimo: hoje.getTime() / 1000 - 86400 },
    { id: '2', nome: 'B', minutos: 30, fim: '2025-03-01' },
    { id: '3', nome: 'C', estado: 'backlog', mes: '2026-12' },
  ];
  assert.deepEqual(resumo(itens, hoje), { minutos: 90, naSemana: 1, total: 2, finalizados: 1 });
});

test('o sorteio respeita duração, gênero e jeito de jogar', () => {
  const itens = [{ id: '1', nome: 'Curto', duracao: 4 }, { id: '2', nome: 'Longo', duracao: 60 }, { id: '3', nome: 'Sem' }];
  const fichas = { '1': { generos: [], categorias: [2] }, '2': { generos: ['RPG'], categorias: [1, 9] } };
  const tudo = { min: 0, max: Infinity };
  const ids = (l: { id: string }[]) => l.map((i) => i.id);
  assert.deepEqual(ids(filtrarBacklog(itens, tudo, '', '', {})), ['1', '2', '3']);
  assert.deepEqual(ids(filtrarBacklog(itens, { min: 0, max: 5 }, '', '', {})), ['1']);
  assert.deepEqual(ids(filtrarBacklog(itens, { min: 20, max: Infinity }, '', '', {})), ['2']);
  assert.deepEqual(ids(filtrarBacklog(itens, tudo, 'RPG', '', fichas)), ['2']);
  assert.deepEqual(ids(filtrarBacklog(itens, tudo, '', 'sozinha', fichas)), ['1']);
  assert.deepEqual(ids(filtrarBacklog(itens, tudo, '', 'dupla', fichas)), ['2']);
});

test('100% das conquistas vira platina e finalizado, sem pisar no que a pessoa escreveu', () => {
  const ultima = new Date(2026, 2, 5, 12).getTime() / 1000;
  assert.deepEqual(aoPlatinarNaSteam({}, ultima), { platinaSteam: true, platinadoEm: '2026-03-05', fim: '2026-03-05', estado: 'platinado' });
  const minha = aoPlatinarNaSteam({ fim: '2025-12-01', estado: 'jogando' }, ultima)!;
  assert.deepEqual([minha.fim, minha.estado], ['2025-12-01', 'jogando']);
  // Desmarcada pela pessoa, não volta.
  assert.equal(aoPlatinarNaSteam({ platinaSteam: true }, ultima), null);
});

test('jogo com zero minutos não entra em mês nenhum, mesmo com data da Steam', () => {
  const ultimo = new Date(2023, 11, 10).getTime() / 1000;
  const [item] = juntar([{ appid: 5, nome: 'Nunca aberto', minutos: 0, recentes: 0, ultimo }], new Map());
  assert.equal(sugestoesDoMes([item], '2023-12').length, 0);
});
