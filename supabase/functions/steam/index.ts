// Linalog: ponte com a Steam. A chave fica só aqui, no segredo STEAM_API_KEY do Supabase.
declare const Deno: {
  serve: (f: (pedido: Request) => Promise<Response>) => void;
  env: { get: (nome: string) => string | undefined };
};

const CABECALHOS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const responder = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CABECALHOS, 'Content-Type': 'application/json' } });

/** Só quem tem conta no Linalog usa a ponte. */
async function temConta(pedido: Request): Promise<boolean> {
  const autorizacao = pedido.headers.get('authorization');
  const apikey = pedido.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY');
  if (!autorizacao || !apikey) return false;
  const resposta = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { authorization: autorizacao, apikey } });
  return resposta.ok;
}

async function steam(caminho: string, parametros: Record<string, string>) {
  const endereco = `https://api.steampowered.com/${caminho}/?${new URLSearchParams({ key: Deno.env.get('STEAM_API_KEY')!, format: 'json', ...parametros })}`;
  const resposta = await fetch(endereco);
  // Conquistas de jogo sem conquistas, ou perfil fechado, voltam como erro com corpo JSON.
  return resposta.json().catch(() => ({}));
}

/** Confirma com a própria Steam que o retorno do login é verdadeiro. */
async function verificarLogin(parametros: Record<string, string>): Promise<string | null> {
  const id = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(parametros['openid.claimed_id'] ?? '')?.[1];
  if (!id || !parametros['openid.signed']?.split(',').includes('claimed_id')) return null;
  const resposta = await fetch('https://steamcommunity.com/openid/login', {
    method: 'POST',
    body: new URLSearchParams({ ...parametros, 'openid.mode': 'check_authentication' }),
  });
  return /is_valid\s*:\s*true/.test(await resposta.text()) ? id : null;
}

export async function atender(pedido: Request): Promise<Response> {
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CABECALHOS });
  try {
    if (!(await temConta(pedido))) return responder({ erro: 'Entre na sua conta do Linalog.' }, 401);
    const corpo = await pedido.json();

    if (corpo.acao === 'verificar') {
      const id = await verificarLogin(corpo.parametros ?? {});
      return id ? responder({ steamid: id }) : responder({ erro: 'A Steam não confirmou o login.' }, 400);
    }

    if (!Deno.env.get('STEAM_API_KEY')) return responder({ erro: 'Falta a chave da Steam no Supabase.' }, 500);
    const steamid = String(corpo.steamid ?? '');
    if (!/^\d{17}$/.test(steamid)) return responder({ erro: 'Conta da Steam inválida.' }, 400);

    if (corpo.acao === 'biblioteca') {
      const [perfil, biblioteca] = await Promise.all([
        steam('ISteamUser/GetPlayerSummaries/v2', { steamids: steamid }),
        steam('IPlayerService/GetOwnedGames/v1', { steamid, include_appinfo: '1', include_played_free_games: '1' }),
      ]);
      const pessoa = perfil.response?.players?.[0];
      return responder({
        perfil: { nome: pessoa?.personaname ?? '', foto: pessoa?.avatarfull },
        // Sem a lista, o perfil está com os jogos fechados.
        privado: !biblioteca.response?.games,
        jogos: (biblioteca.response?.games ?? []).map((j: Record<string, number | string>) => ({
          appid: j.appid,
          nome: j.name,
          minutos: j.playtime_forever ?? 0,
          recentes: j.playtime_2weeks ?? 0,
          ultimo: j.rtime_last_played ?? 0,
        })),
      });
    }

    if (corpo.acao === 'conquistas') {
      const appid = Number(corpo.appid);
      if (!Number.isInteger(appid) || appid <= 0) return responder({ erro: 'Jogo inválido.' }, 400);
      const d = await steam('ISteamUserStats/GetPlayerAchievements/v1', { steamid, appid: String(appid) });
      const lista: { achieved: number; unlocktime: number }[] = d.playerstats?.achievements ?? [];
      const feitas = lista.filter((c) => c.achieved);
      return responder({ total: lista.length, feitas: feitas.length, ultima: Math.max(0, ...feitas.map((c) => c.unlocktime)) });
    }

    return responder({ erro: 'Pedido desconhecido.' }, 400);
  } catch {
    // Sem detalhes: o endereço da Steam carrega a chave.
    return responder({ erro: 'A Steam não respondeu.' }, 502);
  }
}

Deno.serve(atender);
