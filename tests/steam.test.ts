import assert from 'node:assert/strict';
import { test } from 'node:test';

const ambiente: Record<string, string> = { SUPABASE_URL: 'https://projeto.test', STEAM_API_KEY: 'chave-de-teste' };
Object.assign(globalThis, { Deno: { serve: () => {}, env: { get: (n: string) => ambiente[n] } } });
const { atender, lerResenhas, lerRecentes } = await import('../supabase/functions/steam/index.ts');

let pedidos: string[] = [];
globalThis.fetch = (async (url: string | URL | Request) => {
  const u = String(url);
  pedidos.push(u);
  if (u.includes('/auth/v1/user')) return new Response('{}', { status: 200 });
  if (u.includes('openid/login')) return new Response('ns:x\nis_valid:true\n');
  if (u.includes('GetPlayerSummaries')) return Response.json({ response: { players: [{ personaname: 'Lina' }] } });
  if (u.includes('oauth2/token')) return Response.json({ access_token: 't', expires_in: 3600 });
  if (u.includes('external_game_sources')) return Response.json([{ id: 1 }]);
  if (u.includes('external_games')) return Response.json([{ uid: '10', game: 5 }, { uid: '20', game: 6 }]);
  if (u.includes('game_time_to_beats')) return Response.json([{ game_id: 5, normally: 45000 }]);
  if (u.includes('storesearch')) return Response.json({ items: [{ type: 'app', id: 1245620, name: 'ELDEN RING' }, { type: 'sub', id: 1, name: 'Pacote' }] });
  if (u.includes('appdetails')) return Response.json({ 10: { success: true, data: { developers: ['Estúdio'] } } });
  if (u.includes('GetRecentlyPlayedGames')) return Response.json({ response: { games: [{ appid: 7, name: 'Emprestado', playtime_forever: 90 }] } });
  if (u.includes('GetOwnedGames')) return Response.json({ response: {} });
  return Response.json({ playerstats: { achievements: [{ achieved: 1, unlocktime: 10 }, { achieved: 0, unlocktime: 0 }] } });
}) as typeof fetch;

const chamar = async (corpo: unknown, autorizado = true) => {
  pedidos = [];
  const r = await atender(new Request('https://f.test', {
    method: 'POST',
    headers: autorizado ? { authorization: 'Bearer x', apikey: 'y' } : {},
    body: JSON.stringify(corpo),
  }));
  return { status: r.status, corpo: await r.json() };
};

const steamid = '76561198000000000';

test('sem conta não chega à Steam', async () => {
  assert.equal((await chamar({ acao: 'biblioteca', steamid }, false)).status, 401);
  assert.equal(pedidos.length, 0);
});

test('login só vale com identificador da própria Steam', async () => {
  const bom = { 'openid.claimed_id': `https://steamcommunity.com/openid/id/${steamid}`, 'openid.signed': 'signed,claimed_id' };
  assert.equal((await chamar({ acao: 'verificar', parametros: bom })).corpo.steamid, steamid);
  const falso = { ...bom, 'openid.claimed_id': `https://exemplo.test/openid/id/${steamid}` };
  assert.equal((await chamar({ acao: 'verificar', parametros: falso })).status, 400);
});

test('perfil com jogos fechados é avisado', async () => {
  assert.equal((await chamar({ acao: 'biblioteca', steamid })).corpo.privado, true);
});

test('a ficha da loja vem sem usar a chave', async () => {
  const r = await chamar({ acao: 'loja', appid: 10 });
  assert.equal(r.corpo.desenvolvedora, 'Estúdio');
  assert.ok(pedidos.filter((u) => u.includes('appdetails')).every((u) => !u.includes('chave-de-teste')));
});

test('jogos recentes que não são da conta vêm como da família', async () => {
  assert.deepEqual((await chamar({ acao: 'biblioteca', steamid })).corpo.familia, [{ appid: 7, nome: 'Emprestado', minutos: 90 }]);
});

test('conta as conquistas sem devolver a chave', async () => {
  const r = await chamar({ acao: 'conquistas', steamid, appid: 10 });
  assert.deepEqual(r.corpo, { total: 2, feitas: 1, ultima: 10 });
  assert.ok(!JSON.stringify(r.corpo).includes('chave-de-teste'));
});

test('a busca por nome vem sem usar a chave', async () => {
  const r = await chamar({ acao: 'buscar', termo: 'elden ring' });
  assert.deepEqual(r.corpo.jogos, [{ appid: 1245620, nome: 'ELDEN RING' }]);
  assert.ok(pedidos.filter((u) => u.includes('storesearch')).every((u) => !u.includes('chave-de-teste')));
});

test('lê as resenhas da página pública do perfil', async () => {
  const bloco = (appid: number, dedo: string) => `<div class="review_box_content"><a href="https://steamcommunity.com/app/${appid}"><img class="game_capsule"src="https://img.test/a.jpg"></a><img src="icon_${dedo}.png"><div class="hours">
    12,5 horas registradas </div><div class="content ">Muito bom &amp; bonito<br>demais</div>
    <div class="posted">
    Publicada em 2 de novembro. </div></div>`;
  assert.deepEqual(lerResenhas(bloco(10, 'thumbsUp') + bloco(20, 'thumbsDown')).map((r) => [r.appid, r.recomenda, r.horas, r.texto, r.data]), [
    [10, true, '12,5', 'Muito bom & bonito\ndemais', 'Publicada em 2 de novembro.'],
    [20, false, '12,5', 'Muito bom & bonito\ndemais', 'Publicada em 2 de novembro.'],
  ]);
});

test('lê do perfil quando cada jogo foi aberto', () => {
  const bloco = (appid: number, detalhe: string) => `<div class="recent_game_content"><a href="https://steamcommunity.com/app/${appid}"></a><div class="game_info_details">
    12 horas registradas<br>
    ${detalhe} </div></div>`;
  const agora = new Date('2027-01-02T15:00:00Z');
  const pagina = bloco(1, 'Em jogo') + bloco(2, 'jogado pela última vez em 28 de dez.') + bloco(3, 'jogado pela última vez em 1 de jan.');
  assert.deepEqual(lerRecentes(pagina, agora).map((r) => [r.appid, new Date(r.ultimo * 1000).toISOString().slice(0, 10)]),
    [[1, '2027-01-02'], [2, '2026-12-28'], [3, '2027-01-01']]);
});

test('a duração vem do IGDB em horas, e só com as chaves no servidor', async () => {
  assert.equal((await chamar({ acao: 'duracoes', appids: [10, 20] })).status, 500);
  Object.assign(ambiente, { TWITCH_CLIENT_ID: 'id', TWITCH_CLIENT_SECRET: 'segredo-de-teste' });
  const r = await chamar({ acao: 'duracoes', appids: [10, 20] });
  assert.deepEqual(r.corpo, { duracoes: { '10': 12.5 } });
  assert.ok(!JSON.stringify(r.corpo).includes('segredo-de-teste'));
});
