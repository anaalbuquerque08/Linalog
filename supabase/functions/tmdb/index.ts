// Linalog: ponte com o TMDB (séries). A chave fica só aqui, no segredo TMDB_TOKEN do Supabase.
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

/** Aceita o token comprido ou a chave curta: é fácil copiar um no lugar do outro. */
async function tmdb(caminho: string, parametros: Record<string, string> = {}) {
  const chave = Deno.env.get('TMDB_TOKEN')!.trim();
  const curta = /^[0-9a-f]{32}$/i.test(chave);
  const consulta = new URLSearchParams({ language: 'pt-BR', ...parametros, ...(curta && { api_key: chave }) });
  const resposta = await fetch(`https://api.themoviedb.org/3/${caminho}?${consulta}`,
    { headers: curta ? {} : { Authorization: `Bearer ${chave}` } });
  if (!resposta.ok) throw new Error(String(resposta.status));
  return resposta.json();
}

const ano = (data?: string) => data?.slice(0, 4) || undefined;

/** Os temas do TMDB que fazem cada gênero especial do app. */
const TEMAS: Record<string, string[]> = {
  GL: ["girls' love (gl)", 'lesbian relationship', 'yuri'],
  BL: ["boys' love (bl)", 'gay relationship', 'yaoi'],
  LGBT: ['lgbt', 'lesbian relationship', 'gay relationship', "girls' love (gl)", "boys' love (bl)"],
  Terror: ['horror'],
};

export async function atender(pedido: Request): Promise<Response> {
  if (pedido.method === 'OPTIONS') return new Response('ok', { headers: CABECALHOS });
  try {
    if (!(await temConta(pedido))) return responder({ erro: 'Entre na sua conta do Linalog.' }, 401);
    if (!Deno.env.get('TMDB_TOKEN')) return responder({ erro: 'Falta o TMDB_TOKEN nos segredos do Supabase.' }, 500);
    const corpo = await pedido.json();
    const id = Number(corpo.id);
    const idValido = Number.isInteger(id) && id > 0;

    if (corpo.acao === 'buscar') {
      const termo = String(corpo.termo ?? '').trim().slice(0, 100);
      if (!termo) return responder({ series: [] });
      const d = await tmdb('search/tv', { query: termo });
      return responder({
        series: (d.results ?? []).slice(0, 8).map((s: any) => ({
          id: s.id, nome: s.name, original: s.original_name, ano: ano(s.first_air_date), capa: s.poster_path ?? undefined,
        })),
      });
    }

    // O TV Time usava os códigos do TheTVDB: é por eles que as datas dele chegam à série certa.
    if (corpo.acao === 'tvdb' && idValido) {
      const s = (await tmdb(`find/${id}`, { external_source: 'tvdb_id' })).tv_results?.[0];
      return responder({ id: s?.id ?? null });
    }

    if (corpo.acao === 'serie' && idValido) {
      const s = await tmdb(`tv/${id}`, { append_to_response: 'keywords,watch/providers' });
      const ultimo = s.last_episode_to_air;
      const episodio = (e: any) => (e?.air_date ? { temporada: e.season_number, numero: e.episode_number, data: e.air_date } : undefined);
      return responder({
        id: s.id,
        nome: s.name,
        ano: ano(s.first_air_date),
        capa: s.poster_path ?? undefined,
        fundo: s.backdrop_path ?? undefined,
        sinopse: s.overview,
        generos: (s.genres ?? []).map((g: any) => g.name),
        // Etiquetas do TMDB, em inglês: é delas que saem GL, BL, LGBT e terror.
        temas: (s.keywords?.results ?? []).map((k: any) => k.name),
        // Onde passa no Brasil (dados do JustWatch) e, na falta, o canal de origem.
        plataformas: (s['watch/providers']?.results?.BR?.flatrate ?? []).map((p: any) => p.provider_name),
        canal: s.networks?.[0]?.name,
        // O ícone de cada serviço, pelo nome. O do canal vai à parte: é a marca por extenso, não o ícone.
        logos: Object.fromEntries((s['watch/providers']?.results?.BR?.flatrate ?? []).filter((p: any) => p.logo_path).map((p: any) => [p.provider_name, p.logo_path])),
        logoDoCanal: s.networks?.[0]?.logo_path ?? null,
        ultimo: episodio(ultimo),
        proximo: episodio(s.next_episode_to_air),
        encerrada: s.status === 'Ended' || s.status === 'Canceled',
        // Sem os especiais (temporada 0). "Exibidos" deixa de fora o que ainda não foi ao ar.
        temporadas: (s.seasons ?? []).filter((t: any) => t.season_number > 0).map((t: any) => ({
          numero: t.season_number,
          episodios: t.episode_count,
          exibidos: !ultimo || t.season_number > ultimo.season_number ? 0
            : t.season_number < ultimo.season_number ? t.episode_count
            : Math.min(t.episode_count, ultimo.episode_number),
        })),
      });
    }

    if (corpo.acao === 'buscarFilmes') {
      const termo = String(corpo.termo ?? '').trim().slice(0, 100);
      if (!termo) return responder({ filmes: [] });
      const d = await tmdb('search/movie', { query: termo });
      return responder({
        filmes: (d.results ?? []).slice(0, 8).map((f: any) => ({
          id: f.id, nome: f.title, original: f.original_title, ano: ano(f.release_date), capa: f.poster_path ?? undefined,
        })),
      });
    }

    if (corpo.acao === 'filme' && idValido) {
      const f = await tmdb(`movie/${id}`, { append_to_response: 'keywords,watch/providers' });
      const servicos = f['watch/providers']?.results?.BR?.flatrate ?? [];
      return responder({
        id: f.id,
        nome: f.title,
        ano: ano(f.release_date),
        lancamento: f.release_date || undefined,
        capa: f.poster_path ?? undefined,
        fundo: f.backdrop_path ?? undefined,
        sinopse: f.overview,
        minutos: f.runtime || undefined,
        generos: (f.genres ?? []).map((g: any) => g.name),
        temas: (f.keywords?.keywords ?? []).map((k: any) => k.name),
        plataformas: servicos.map((p: any) => p.provider_name),
        logos: Object.fromEntries(servicos.filter((p: any) => p.logo_path).map((p: any) => [p.provider_name, p.logo_path])),
        logoDoCanal: null,
      });
    }

    // Títulos que o TMDB considera próximos; quem escolhe entre eles é o app.
    if (corpo.acao === 'recomendacoes' && idValido) {
      const d = await tmdb(`${corpo.tipo === 'filme' ? 'movie' : 'tv'}/${id}/recommendations`);
      return responder({
        titulos: (d.results ?? []).slice(0, 20).map((t: any) => ({
          id: t.id, nome: t.title ?? t.name, ano: ano(t.release_date ?? t.first_air_date), capa: t.poster_path ?? undefined,
        })),
      });
    }

    // Títulos de um tema, para as recomendações de um gênero.
    if (corpo.acao === 'descobrir' && Object.hasOwn(TEMAS, corpo.genero)) {
      const achados = await Promise.all(TEMAS[corpo.genero].map(async (nome) => {
        const lista = (await tmdb('search/keyword', { query: nome })).results ?? [];
        return (lista.find((k: any) => k.name.toLowerCase() === nome) ?? lista[0])?.id;
      }));
      const temas = [...new Set(achados.filter(Boolean))].join('|');
      if (!temas) return responder({ titulos: [] });
      const caminho = corpo.tipo === 'filme' ? 'discover/movie' : 'discover/tv';
      const paginas = await Promise.all([1, 2, 3].map((page) => tmdb(caminho, { with_keywords: temas, sort_by: 'popularity.desc', page: String(page) })));
      return responder({
        titulos: paginas.flatMap((d) => d.results ?? []).map((t: any) => ({
          id: t.id, nome: t.title ?? t.name, ano: ano(t.release_date ?? t.first_air_date), capa: t.poster_path ?? undefined,
        })),
      });
    }

    const numero = Number(corpo.numero);
    if (corpo.acao === 'temporada' && idValido && Number.isInteger(numero) && numero > 0) {
      const t = await tmdb(`tv/${id}/season/${numero}`);
      return responder({
        episodios: (t.episodes ?? []).map((e: any) => ({ numero: e.episode_number, nome: e.name, data: e.air_date || undefined, imagem: e.still_path || undefined, minutos: e.runtime || undefined })),
      });
    }

    return responder({ erro: 'Pedido desconhecido.' }, 400);
  } catch (e) {
    // Sem detalhes: o endereço pode carregar a chave.
    return responder({ erro: (e as Error).message === '401' ? 'O TMDB recusou a chave. Confira o TMDB_TOKEN no Supabase.' : 'O TMDB não respondeu.' }, 502);
  }
}

Deno.serve(atender);
