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

const limpar = (html: string) =>
  html
    .replace(/<br\s*\/?>|<\/(div|li)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** A Steam não tem API de resenhas por pessoa: elas são lidas da página pública do perfil. */
export function lerResenhas(pagina: string) {
  return pagina.split('class="review_box_content"').slice(1).flatMap((bloco) => {
    const appid = Number(/steamcommunity\.com\/app\/(\d+)/.exec(bloco)?.[1]);
    const texto = /class="content ?">([\s\S]*?)<\/div>\s*<div class="(?:reviewer_hardware_container|posted|hr|received)/.exec(bloco)?.[1];
    if (!appid || texto === undefined) return [];
    return [{
      appid,
      recomenda: !bloco.includes('icon_thumbsDown'),
      horas: /class="hours">\s*([\d.,]+)/.exec(bloco)?.[1],
      texto: limpar(texto).slice(0, 4000),
      data: limpar(/class="posted">([\s\S]*?)<\/div>/.exec(bloco)?.[1] ?? ''),
      imagem: /class="game_capsule"\s*src="([^"]+)"/.exec(bloco)?.[1],
    }];
  });
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** O perfil público diz quando cada um dos três últimos jogos foi aberto, inclusive os da família. */
export function lerRecentes(pagina: string, agora = new Date()) {
  return pagina.split('class="recent_game_content"').slice(1).flatMap((bloco) => {
    const appid = Number(/steamcommunity\.com\/app\/(\d+)/.exec(bloco)?.[1]);
    const detalhes = /class="game_info_details">([\s\S]*?)<\/div>/.exec(bloco)?.[1] ?? '';
    if (!appid) return [];
    if (/em jogo/i.test(detalhes)) return [{ appid, ultimo: Math.floor(agora.getTime() / 1000) }];
    const data = /última vez em (\d{1,2}) de ([a-zç]{3})[a-zç]*\.?(?: de (\d{4}))?/i.exec(detalhes);
    const mes = data ? MESES.indexOf(data[2].toLowerCase()) : -1;
    if (!data || mes < 0) return [];
    // Sem ano escrito é este; se cair no futuro, era do ano passado.
    let quando = Date.UTC(Number(data[3] ?? agora.getUTCFullYear()), mes, Number(data[1]), 12);
    if (!data[3] && quando > agora.getTime() + 36 * 60 * 60 * 1000) quando = Date.UTC(agora.getUTCFullYear() - 1, mes, Number(data[1]), 12);
    return [{ appid, ultimo: Math.floor(quando / 1000) }];
  });
}

let acesso: { token: string; ate: number } | undefined;

/** IGDB (da Twitch): o banco de onde vem o tempo para terminar. As chaves ficam só nos segredos do Supabase. */
async function igdb(caminho: string, consulta: string) {
  const id = Deno.env.get('TWITCH_CLIENT_ID')!;
  if (!acesso || Date.now() > acesso.ate) {
    const resposta = await fetch(`https://id.twitch.tv/oauth2/token?${new URLSearchParams({ client_id: id, client_secret: Deno.env.get('TWITCH_CLIENT_SECRET')!, grant_type: 'client_credentials' })}`, { method: 'POST' });
    const d = await resposta.json();
    if (!d.access_token) throw new Error('sem acesso');
    acesso = { token: d.access_token, ate: Date.now() + (d.expires_in - 60) * 1000 };
  }
  const resposta = await fetch(`https://api.igdb.com/v4/${caminho}`, {
    method: 'POST',
    headers: { 'Client-ID': id, Authorization: `Bearer ${acesso.token}`, Accept: 'application/json' },
    body: consulta,
  });
  if (!resposta.ok) throw new Error('igdb');
  return resposta.json();
}

/** Horas para terminar de cada jogo da Steam que o IGDB conhece. */
async function duracoes(appids: number[]): Promise<Record<string, number>> {
  const fontes: { id: number }[] = await igdb('external_game_sources', 'fields name; where name = "Steam";');
  const ligacoes: { uid: string; game: number }[] = await igdb('external_games',
    `fields uid,game; where external_game_source = ${fontes[0]?.id ?? 1} & uid = (${appids.map((a) => `"${a}"`).join()}); limit 500;`);
  if (ligacoes.length === 0) return {};
  const tempos: { game_id: number; hastily?: number; normally?: number; completely?: number }[] = await igdb('game_time_to_beats',
    `fields game_id,hastily,normally,completely; where game_id = (${ligacoes.map((l) => l.game).join()}); limit 500;`);
  return Object.fromEntries(ligacoes.flatMap((l) => {
    const t = tempos.find((x) => x.game_id === l.game);
    const segundos = t?.normally ?? t?.hastily ?? t?.completely;
    return segundos ? [[l.uid, Math.max(0.5, Math.round(segundos / 1800) / 2)]] : [];
  }));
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

    // Busca pública da loja por nome: também não usa a chave.
    if (corpo.acao === 'buscar') {
      const termo = String(corpo.termo ?? '').trim().slice(0, 100);
      if (!termo) return responder({ jogos: [] });
      const resposta = await fetch(`https://store.steampowered.com/api/storesearch/?${new URLSearchParams({ term: termo, l: 'brazilian', cc: 'br' })}`);
      const itens: { type: string; id: number; name: string; tiny_image?: string }[] = (await resposta.json())?.items ?? [];
      return responder({ jogos: itens.filter((i) => i.type === 'app').map((i) => ({ appid: i.id, nome: i.name, imagem: i.tiny_image })) });
    }

    // Notícias oficiais dos jogos: a lista é pública, mas o navegador não pode pedi-la direto.
    if (corpo.acao === 'noticias') {
      const appids = (Array.isArray(corpo.appids) ? corpo.appids : []).map(Number).filter((a: number) => Number.isInteger(a) && a > 0).slice(0, 8);
      const listas = await Promise.all(appids.map(async (appid: number) => {
        const resposta = await fetch(`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appid}&count=2&maxlength=1&feeds=steam_community_announcements`);
        const d = await resposta.json().catch(() => null);
        return (d?.appnews?.newsitems ?? []).map((n: { title: string; url: string; date: number }) => ({ appid, titulo: n.title, link: n.url, data: n.date }));
      }));
      return responder({ noticias: listas.flat().sort((a, b) => b.data - a.data) });
    }

    // Ficha pública da loja: não usa a chave.
    if (corpo.acao === 'loja') {
      const appid = Number(corpo.appid);
      if (!Number.isInteger(appid) || appid <= 0) return responder({ erro: 'Jogo inválido.' }, 400);
      const resposta = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&l=brazilian&cc=br`);
      const d = (await resposta.json())?.[appid]?.data;
      // Jogos retirados da loja não têm ficha.
      if (!d) return responder({});
      return responder({
        nome: d.name,
        descricao: d.short_description,
        generos: (d.genres ?? []).map((g: { description: string }) => g.description),
        categorias: (d.categories ?? []).map((c: { id: number }) => c.id),
        desenvolvedora: d.developers?.join(', '),
        publicadora: d.publishers?.join(', '),
        lancamento: d.release_date?.date,
        metacritic: d.metacritic?.score,
        imagens: (d.screenshots ?? []).slice(0, 8).map((s: { path_full: string }) => s.path_full),
      });
    }

    if (corpo.acao === 'duracoes') {
      if (!Deno.env.get('TWITCH_CLIENT_ID') || !Deno.env.get('TWITCH_CLIENT_SECRET')) return responder({ erro: 'Falta a chave do IGDB no Supabase.' }, 500);
      const appids = (Array.isArray(corpo.appids) ? corpo.appids : []).map(Number).filter((a: number) => Number.isInteger(a) && a > 0).slice(0, 100);
      if (appids.length === 0) return responder({ duracoes: {} });
      try {
        return responder({ duracoes: await duracoes(appids) });
      } catch {
        return responder({ erro: 'O IGDB não respondeu. Confira as chaves no Supabase.' }, 502);
      }
    }

    if (!Deno.env.get('STEAM_API_KEY')) return responder({ erro: 'Falta a chave da Steam no Supabase.' }, 500);
    const steamid = String(corpo.steamid ?? '');
    if (!/^\d{17}$/.test(steamid)) return responder({ erro: 'Conta da Steam inválida.' }, 400);

    if (corpo.acao === 'biblioteca') {
      const [perfil, biblioteca, recentes, vistos] = await Promise.all([
        steam('ISteamUser/GetPlayerSummaries/v2', { steamids: steamid }),
        steam('IPlayerService/GetOwnedGames/v1', { steamid, include_appinfo: '1', include_played_free_games: '1' }),
        steam('IPlayerService/GetRecentlyPlayedGames/v1', { steamid }),
        // Se a página falhar, o resto continua valendo.
        fetch(`https://steamcommunity.com/profiles/${steamid}/?l=brazilian`).then((r) => r.text()).then((t) => lerRecentes(t)).catch(() => []),
      ]);
      const meus = new Set((biblioteca.response?.games ?? []).map((j: { appid: number }) => j.appid));
      const pessoa = perfil.response?.players?.[0];
      return responder({
        perfil: { nome: pessoa?.personaname ?? '', foto: pessoa?.avatarfull },
        // Sem a lista, o perfil está com os jogos fechados.
        privado: !biblioteca.response?.games,
        vistos,
        jogos: (biblioteca.response?.games ?? []).map((j: Record<string, number | string>) => ({
          appid: j.appid,
          nome: j.name,
          minutos: j.playtime_forever ?? 0,
          recentes: j.playtime_2weeks ?? 0,
          ultimo: j.rtime_last_played ?? 0,
        })),
        // Jogados há pouco que não são da conta: em geral, emprestados pela família.
        familia: (recentes.response?.games ?? [])
          .filter((j: { appid: number; name?: string }) => !meus.has(j.appid) && j.name)
          .map((j: Record<string, number | string>) => ({ appid: j.appid, nome: j.name, minutos: j.playtime_forever ?? 0 })),
      });
    }

    if (corpo.acao === 'resenhas') {
      const resenhas: ReturnType<typeof lerResenhas> = [];
      let base = `https://steamcommunity.com/profiles/${steamid}/recommended/`;
      for (let p = 1; p <= 10; p++) {
        const resposta = await fetch(`${base}?l=brazilian&p=${p}`);
        if (!resposta.ok) return responder({ erro: 'A Steam não respondeu.' }, 502);
        // Perfis com apelido são redirecionados; as próximas páginas saem do endereço final.
        if (p === 1 && resposta.url) base = resposta.url.split('?')[0];
        const lidas = lerResenhas(await resposta.text()).filter((r) => !resenhas.some((x) => x.appid === r.appid));
        resenhas.push(...lidas);
        if (lidas.length < 10) break;
      }
      return responder({ resenhas });
    }

    // O que aconteceu dentro de um ano: as horas vêm da retrospectiva da Steam (se ela entregar)
    // e as conquistas, das datas em que foram desbloqueadas.
    if (corpo.acao === 'doAno') {
      const ano = Number(corpo.ano);
      if (!Number.isInteger(ano) || ano < 2003 || ano > 2100) return responder({ erro: 'Ano inválido.' }, 400);
      const appids = (Array.isArray(corpo.appids) ? corpo.appids : []).map(Number).filter((a: number) => Number.isInteger(a) && a > 0).slice(0, 40);
      const [revista, contas] = await Promise.all([
        steam('ISaleFeatureService/GetUserYearInReview/v1', { steamid, year: String(ano) }),
        Promise.all(appids.map(async (appid: number) => {
          const d = await steam('ISteamUserStats/GetPlayerAchievements/v1', { steamid, appid: String(appid) });
          const lista: { achieved: number; unlocktime: number }[] = d.playerstats?.achievements ?? [];
          // Hora de Brasília, para a virada do ano cair no dia certo.
          const n = lista.filter((c) => c.achieved && new Date((c.unlocktime - 3 * 3600) * 1000).getUTCFullYear() === ano).length;
          return [appid, n] as const;
        })),
      ]);
      const jogos: { appid: number; stats?: { total_playtime_seconds?: number } }[] = revista.response?.stats?.playtime_stats?.games ?? [];
      return responder({
        minutos: Object.fromEntries(jogos.flatMap((j) => (j.stats?.total_playtime_seconds ? [[j.appid, Math.round(j.stats.total_playtime_seconds / 60)]] : []))),
        conquistas: Object.fromEntries(contas.filter(([, n]) => n > 0)),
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
