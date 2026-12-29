import assert from 'node:assert/strict';
import { test } from 'node:test';

const ambiente: Record<string, string> = { SUPABASE_URL: 'https://projeto.test', STEAM_API_KEY: 'chave-de-teste' };
Object.assign(globalThis, { Deno: { serve: () => {}, env: { get: (n: string) => ambiente[n] } } });
const { atender } = await import('../supabase/functions/steam/index.ts');

let pedidos: string[] = [];
globalThis.fetch = (async (url: string | URL | Request) => {
  const u = String(url);
  pedidos.push(u);
  if (u.includes('/auth/v1/user')) return new Response('{}', { status: 200 });
  if (u.includes('openid/login')) return new Response('ns:x\nis_valid:true\n');
  if (u.includes('GetPlayerSummaries')) return Response.json({ response: { players: [{ personaname: 'Lina' }] } });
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

test('conta as conquistas sem devolver a chave', async () => {
  const r = await chamar({ acao: 'conquistas', steamid, appid: 10 });
  assert.deepEqual(r.corpo, { total: 2, feitas: 1, ultima: 10 });
  assert.ok(!JSON.stringify(r.corpo).includes('chave-de-teste'));
});
