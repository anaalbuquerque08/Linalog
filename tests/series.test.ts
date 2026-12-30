import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faltamDe, atualizarSerie, categoriasDe, recapDoAno, marcadosEm, redatar, datarEpisodio, rever, desfazerRevisao, revistosDe, vezesRevista, dataDaVez, datarVez, apagarVez, anosVistos, novidadesDe, marcarEpisodios, mudarSituacao, recencia, curiosidadesDoAno, lugaresDe, logosPorServico, type Serie } from '../src/data/seriesModelo.ts';

const ambiente: Record<string, string> = { SUPABASE_URL: 'https://projeto.test', TMDB_TOKEN: 'token-de-teste' };
Object.assign(globalThis, { Deno: { serve: () => {}, env: { get: (n: string) => ambiente[n] } } });
const { atender } = await import('../supabase/functions/tmdb/index.ts');

const serie = (encerrada = false): Serie => ({
  nome: 'S', encerrada, situacao: 'quero', vistos: {}, mexida: 0,
  temporadas: [{ numero: 1, episodios: 2, exibidos: 2 }, { numero: 2, episodios: 3, exibidos: 1 }],
});

test('a situação acompanha os episódios marcados', () => {
  let s = marcarEpisodios(serie(), 1, [1], true);
  assert.equal(s.situacao, 'assistindo');
  s = marcarEpisodios(marcarEpisodios(s, 1, [2], true), 2, [1], true);
  assert.equal(s.situacao, 'emdia');
  assert.equal(marcarEpisodios(s, 2, [1], false).situacao, 'assistindo');
});

test('finalizar marca só o que já foi ao ar', () => {
  const s = mudarSituacao(serie(true), 'finalizada');
  assert.deepEqual(s.vistos, { 1: [1, 2], 2: [1] });
  assert.equal(faltamDe(s), 0);
});

test('a ponte calcula os exibidos e não devolve a chave', async () => {
  globalThis.fetch = (async (url: string | URL) => String(url).includes('/auth/v1/user') ? new Response('{}') : Response.json({
    id: 1, name: 'S', status: 'Returning Series', last_episode_to_air: { season_number: 2, episode_number: 1 },
    seasons: [{ season_number: 0, episode_count: 9 }, { season_number: 1, episode_count: 2 }, { season_number: 2, episode_count: 3 }, { season_number: 3, episode_count: 8 }],
  })) as typeof fetch;
  const r = await atender(new Request('https://f.test', { method: 'POST', headers: { authorization: 'Bearer x', apikey: 'y' }, body: JSON.stringify({ acao: 'serie', id: 1 }) }));
  const corpo = await r.json();
  assert.deepEqual(corpo.temporadas.map((t: { exibidos: number }) => t.exibidos), [2, 1, 0]);
  assert.ok(!JSON.stringify(corpo).includes('token-de-teste'));
});

test('categorias saem das etiquetas, e a escolha da pessoa vale mais', () => {
  const s = { ...serie(), generos: ['Drama', 'Sci-Fi & Fantasy'], temas: ["girls' love (gl)", 'psychological horror'] };
  assert.deepEqual(categoriasDe(s), ['GL', 'LGBT', 'Terror', 'Drama', 'Ficção e fantasia']);
  assert.deepEqual(categoriasDe({ ...s, categorias: ['BL'] }), ['BL']);
});

test('episódio novo tira a série de "em dia", e aparece nas novidades', () => {
  const antes = { ...serie(), situacao: 'emdia' as const, vistos: { 1: [1, 2] }, temporadas: [{ numero: 1, episodios: 4, exibidos: 2 }] };
  const depois = atualizarSerie(antes, { temporadas: [{ numero: 1, episodios: 4, exibidos: 3 }], ultimo: { temporada: 1, numero: 3, data: '2026-12-28' }, proximo: { temporada: 1, numero: 4, data: '2027-01-04' } }, 1);
  assert.equal(depois.situacao, 'assistindo');
  const n = novidadesDe([{ id: '1', dados: depois }], '2026-12-29');
  assert.deepEqual([n.sairam[0].episodio.numero, n.vemAi[0].episodio.numero], [3, 4]);
});

test('o recap conta por ano só o que segue marcado, e a marcação guarda a data', () => {
  const vista = marcarEpisodios({ ...serie(true), generos: ['Drama'] }, 1, [1, 2], true, '2026-03-05');
  const r = recapDoAno([{ dados: vista }], '2026');
  assert.deepEqual([r.episodios, r.series, r.meses[2], r.semTerminar.length], [2, 1, 2, 1]);
  assert.deepEqual(r.generos, [['Drama', 2]]);
  assert.equal(r.top[0].episodios, 2);
  assert.equal(recapDoAno([{ dados: marcarEpisodios(vista, 1, [2], false) }], '2026').episodios, 1);
});

test('reprises: conta, desfaz e entra no Recap do ano', () => {
  const vista: Serie = { nome: 'A', temporadas: [{ numero: 1, episodios: 2, exibidos: 2 }], situacao: 'finalizada', vistos: { 1: [1, 2] }, favorita: true, generos: ['Comédia'], criada: '2022-03-01', mexida: 0 };
  const duas = rever(rever(vista, 1, [1, 2], '2026-05-01'), 1, [1, 2], '2026');
  assert.equal(vezesRevista(duas), 2);
  assert.equal(revistosDe(duas), 4);
  const r = recapDoAno([{ dados: duas }], '2026');
  assert.equal(r.revistos, 4);
  assert.equal(r.queridinhas[0].vezes, 2);
  assert.deepEqual(anosVistos([{ dados: duas }]), ['2026']);
  assert.equal(revistosDe(desfazerRevisao(duas, 1, 1)), 3);
  assert.equal(revistosDe(marcarEpisodios(duas, 1, [1], false)), 2);
});

test('datas: marcar sem data e corrigir o que ficou com o dia de hoje', () => {
  const base: Serie = { nome: 'A', temporadas: [{ numero: 1, episodios: 3, exibidos: 3 }], situacao: 'assistindo', vistos: {}, mexida: 0 };
  assert.deepEqual(marcarEpisodios(base, 1, [1], true, '').datas, {});
  const hoje = marcarEpisodios(base, 1, [1, 2], true, '2026-12-29');
  assert.equal(marcadosEm(hoje, '2026-12-29'), 2);
  assert.deepEqual(redatar(hoje, '2026-12-29', '').datas, {});
  const antiga = redatar(hoje, '2026-12-29', '2025');
  const r = recapDoAno([{ dados: antiga }], '2025');
  assert.equal(r.episodios, 2);
  assert.equal(r.meses.reduce((a, b) => a + b, 0), 0);
  assert.equal(datarEpisodio(antiga, 1, 1, '2024-02-03').datas!['1:1'], '2024-02-03');
});

test('a última assistida é pela data do episódio, não pela hora em que foi marcada', () => {
  const antiga = rever(marcarEpisodios(serie(), 1, [1], true, '2023-05-01'), 1, [1], '2025');
  const recente = marcarEpisodios(serie(), 1, [1], true, '2026-03-10');
  assert.ok(recencia({ ...recente, vistoEm: 1 }) > recencia({ ...antiga, vistoEm: Date.now() }));
});

test('curiosidades do ano: recorde, maratona e pontas', () => {
  const datas = { '1:1': '2025-03-01', '1:2': '2025-03-02', '2:1': '2025-03-02', '2:2': '2025' };
  const c = curiosidadesDoAno([{ dados: { ...serie(), datas, revisoes: { '1:1': ['2025-05-10'] } } }], '2025');
  assert.equal(c.dias, 3);
  assert.equal(c.maratona, 2);
  assert.equal(c.recorde?.dia, '2025-03-02');
  assert.equal(c.recorde?.episodios, 2);
  assert.equal(c.primeira.dia, '2025-03-01');
  assert.equal(c.ultima?.dia, '2025-05-10');
});

test('o mesmo serviço em planos e revendas vira um só', () => {
  const plataformas = ['Netflix', 'Netflix Standard with Ads', 'HBO Max', 'HBO Max Amazon Channel', 'Disney Plus', 'Amazon Prime Video with Ads', 'Paramount+ Amazon Channel'];
  assert.deepEqual(lugaresDe({ ...serie(), plataformas }), ['Netflix', 'HBO Max', 'Disney+', 'Prime Video', 'Paramount+']);
  assert.equal(logosPorServico({ 'HBO Max Amazon Channel': '/b.png', 'HBO Max': '/a.png' })['HBO Max'], '/a.png');
});

test('cada vez assistida tem a própria data, que dá para mudar e apagar', () => {
  let s = marcarEpisodios(serie(), 1, [1, 2], true, '2024-01-01');
  s = rever(rever(s, 1, [1, 2], ''), 1, [1], '2025');
  s = datarVez(s, 1, [1, 2], 1, '2024-06');
  assert.equal(dataDaVez(s, 1, 2, 1), '2024-06');
  assert.equal(dataDaVez(s, 1, 2, 2), undefined);
  s = apagarVez(s, 1, [1, 2], 1);
  assert.equal(dataDaVez(s, 1, 1, 1), '2025');
  assert.equal(dataDaVez(s, 1, 2, 1), undefined);
  assert.equal(dataDaVez(s, 1, 1, 0), '2024-01-01');
});
