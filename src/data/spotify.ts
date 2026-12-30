// Spotify com PKCE: não usa segredo. O Client ID vem do .env.local e os tokens ficam só neste aparelho.
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const CHAVE = 'linalog:spotify';
const VERIFICADOR = 'linalog:spotify:verificador';
const ESCOPOS = 'user-read-currently-playing user-read-recently-played user-modify-playback-state user-top-read user-read-playback-state playlist-read-private user-library-read user-library-modify playlist-modify-private playlist-modify-public';

interface Tokens {
  acesso: string;
  renovacao: string;
  expira: number;
  escopo?: string;
}

export interface Faixa {
  uri?: string;
  titulo: string;
  artista: string;
  album?: string;
  ano?: string;
  capa?: string;
  link?: string;
  tocando: boolean;
  /** Posição e duração em ms; a posição só existe quando há reprodução aberta */
  posicao?: number;
  duracao: number;
}

export const spotifyConfigurado = Boolean(CLIENT_ID);
export const redirecionamento = () => `${location.origin}/`;
/** O Spotify não aceita "localhost" como endereço de retorno. */
export const enderecoAceito = () => location.protocol === 'https:' || location.hostname === '127.0.0.1';

const ler = (): Tokens | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
  } catch {
    return null;
  }
};

export const spotifyConectado = () => ler() !== null;
/** Conexões feitas antes dos botões precisam ser refeitas para ganhar a permissão. */
export const spotifyControla = () => ler()?.escopo?.includes('user-modify-playback-state') ?? false;
export const spotifyTemRelatorio = () => ler()?.escopo?.includes('user-top-read') ?? false;
export const spotifyTemPlaylists = () => ler()?.escopo?.includes('user-library-read') ?? false;
export const spotifyPodeSalvar = () => ler()?.escopo?.includes('playlist-modify-private') ?? false;
export const desconectarSpotify = () => {
  localStorage.removeItem(CHAVE);
  localStorage.removeItem(GUARDADO);
  localStorage.removeItem('linalog:spotify:tocando');
};

/** Playlists, curtidas e destaques mudam pouco: ficam no aparelho, para não sumirem quando o Spotify bloqueia. */
const GUARDADO = 'linalog:spotify:guardado';
const GUARDAVEL = /^(me$|me\/(playlists|tracks|top)\b)/;
const VALIDADE_MS = 10 * 60_000;

const guardados = (): Record<string, { em: number; dados: any }> => {
  try {
    return JSON.parse(localStorage.getItem(GUARDADO) ?? '{}');
  } catch {
    return {};
  }
};

function guardar(tudo: Record<string, { em: number; dados: any }>) {
  try {
    localStorage.setItem(GUARDADO, JSON.stringify(tudo));
  } catch {
    // Sem espaço no aparelho: segue sem guardar.
  }
}

/** Depois de curtir ou adicionar, a próxima consulta busca de novo. */
/** Páginas de músicas já abertas, enquanto o app estiver aberto. */
const paginas = new Map<string, { em: number; dados: any }>();

const envelhecer = () => (paginas.clear(), guardar(Object.fromEntries(Object.entries(guardados()).map(([k, v]) => [k, { ...v, em: 0 }]))));

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function conectarSpotify(): Promise<void> {
  const verificador = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const estado = base64url(crypto.getRandomValues(new Uint8Array(12)));
  const desafio = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))));
  sessionStorage.setItem(VERIFICADOR, JSON.stringify({ verificador, estado }));
  location.assign(
    `https://accounts.spotify.com/authorize?${new URLSearchParams({
      client_id: CLIENT_ID!, response_type: 'code', redirect_uri: redirecionamento(), scope: ESCOPOS,
      state: estado, code_challenge_method: 'S256', code_challenge: desafio,
    })}`,
  );
}

async function pedirTokens(corpo: Record<string, string>, anterior?: Tokens): Promise<Tokens> {
  const resposta = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_ID!, ...corpo }),
  });
  if (!resposta.ok) {
    // Autorização revogada ou vencida: volta a pedir a conexão.
    if (resposta.status === 400) desconectarSpotify();
    throw new Error('O Spotify recusou o acesso');
  }
  const d = await resposta.json();
  const tokens = { acesso: d.access_token, renovacao: d.refresh_token ?? anterior?.renovacao, expira: Date.now() + (d.expires_in - 60) * 1000, escopo: d.scope ?? anterior?.escopo };
  localStorage.setItem(CHAVE, JSON.stringify(tokens));
  return tokens;
}

/** Se a página voltou do Spotify, troca o código pelos tokens. */
export async function concluirConexao(): Promise<void> {
  const parametros = new URLSearchParams(location.search);
  const salvo = JSON.parse(sessionStorage.getItem(VERIFICADOR) ?? 'null');
  if (!salvo || parametros.get('state') !== salvo.estado) return;
  sessionStorage.removeItem(VERIFICADOR);
  history.replaceState(null, '', location.pathname);
  const codigo = parametros.get('code');
  if (codigo) await pedirTokens({ grant_type: 'authorization_code', code: codigo, redirect_uri: redirecionamento(), code_verifier: salvo.verificador });
}

let renovando: Promise<Tokens> | undefined;

/** Tokens em dia. Pedidos simultâneos esperam a mesma renovação, porque o token antigo só vale uma vez. */
async function emDia(): Promise<Tokens | null> {
  const tokens = ler();
  if (!tokens || Date.now() < tokens.expira) return tokens;
  renovando ??= pedirTokens({ grant_type: 'refresh_token', refresh_token: tokens.renovacao }, tokens).finally(() => (renovando = undefined));
  return renovando;
}

/** Até quando o Spotify pediu para esperar. Fica guardado para o F5 não recomeçar a insistir. */
const PAUSA = 'linalog:spotify:pausa';

const dormir = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const faltaDaPausa = () => Math.ceil((Number(localStorage.getItem(PAUSA)) - Date.now()) / 1000);

/** Um pedido de cada vez, com um respiro: uma rajada é o que faz o Spotify bloquear. */
let fila: Promise<unknown> = Promise.resolve();
function naVez() {
  const minha = fila;
  fila = fila.then(() => dormir(200));
  return minha;
}

async function chamar(caminho: string, metodo = 'GET', corpo?: unknown): Promise<Response | null> {
  const tokens = await emDia();
  if (!tokens) return null;
  // Espera curta o app aguenta sozinho; nos botões, menos, para nada acontecer muito depois do toque.
  const limite = metodo === 'GET' ? 30 : 10;
  for (let tentativa = 0; ; tentativa++) {
    await naVez();
    // Durante a espera nem pergunta: insistir só aumenta o castigo.
    const falta = faltaDaPausa();
    if (falta > 0) {
      if (falta > limite || tentativa >= 2) return new Response(null, { status: 429, headers: { 'Retry-After': String(falta) } });
      await dormir(falta * 1000 + 500);
      continue;
    }
    const resposta = await fetch(`https://api.spotify.com/v1/${caminho}`, {
      method: metodo, headers: { Authorization: `Bearer ${tokens.acesso}` }, body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (resposta.status !== 429) return resposta;
    // Sem o tempo na resposta, espera um minuto.
    const segundos = Number(resposta.headers.get('Retry-After')) || 60;
    localStorage.setItem(PAUSA, String(Date.now() + segundos * 1000));
  }
}

/** "40 segundos", "3 minutos", "2 horas". */
const espera = (s: number) => (s < 90 ? `${s} segundos` : s < 5400 ? `${Math.ceil(s / 60)} minutos` : `${Math.ceil(s / 3600)} horas`);

/** Quanto falta da espera que o Spotify pediu; vazio se não há. */
export const esperaDoSpotify = () => {
  const falta = Math.ceil((Number(localStorage.getItem(PAUSA)) - Date.now()) / 1000);
  return falta > 0 ? espera(falta) : '';
};

export type Comando = 'play' | 'pause' | 'next' | 'previous';

export async function comandar(comando: Comando): Promise<void> {
  const resposta = await chamar(`me/player/${comando}`, comando === 'next' || comando === 'previous' ? 'POST' : 'PUT');
  if (!resposta || resposta.ok) return;
  if (resposta.status === 404) throw new Error('Abra o Spotify e dê play em algum aparelho primeiro.');
  if (resposta.status === 403) throw new Error('O Spotify não permitiu esse comando agora.');
  throw new Error('Não consegui enviar o comando ao Spotify.');
}

/** Texto do aviso com o que o Spotify respondeu, para dar para saber o que houve. */
async function motivo(resposta: Response | null, texto: string): Promise<string> {
  if (!resposta) return `${texto} O Spotify não está conectado.`;
  if (resposta.status === 429) return `${texto} O Spotify pediu um tempo: tente de novo em ${espera(Number(resposta.headers.get('Retry-After')) || 60)}.`;
  const dito = await resposta.json().then((d) => d?.error?.message as string | undefined, () => undefined);
  return `${texto} (${resposta.status}${dito ? `: ${dito}` : ''})`;
}

async function consultar(caminho: string) {
  const guardavel = GUARDAVEL.test(caminho);
  const antes = guardavel ? guardados()[caminho] : undefined;
  if (antes && Date.now() - antes.em < VALIDADE_MS) return antes.dados;
  const resposta = await chamar(caminho);
  if (!resposta || resposta.status === 204) return antes?.dados ?? null;
  if (!resposta.ok) {
    if (antes) return antes.dados;
    throw new Error(await motivo(resposta, 'O Spotify recusou.'));
  }
  const dados = await resposta.json();
  if (guardavel) guardar({ ...guardados(), [caminho]: { em: Date.now(), dados } });
  return dados;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const paraFaixa = (item: any, extra: Pick<Faixa, 'tocando' | 'posicao'>): Faixa => ({
  uri: item.uri,
  duracao: item.duration_ms,
  titulo: item.name,
  artista: item.artists?.map((a: { name: string }) => a.name).join(', ') ?? item.show?.name ?? '',
  album: item.album?.name,
  ano: item.album?.release_date?.slice(0, 4),
  // A primeira imagem é a maior.
  capa: (item.album?.images ?? item.images)?.[0]?.url,
  link: item.external_urls?.spotify,
  ...extra,
});

/** O que está tocando agora ou, se nada estiver, a última música ouvida. */
export async function faixaAtual(): Promise<Faixa | null> {
  const atual = await consultar('me/player/currently-playing');
  if (atual?.item) return paraFaixa(atual.item, { tocando: atual.is_playing, posicao: atual.progress_ms });
  const recentes = await consultar('me/player/recently-played?limit=1');
  const ultima = recentes?.items?.[0]?.track;
  return ultima ? paraFaixa(ultima, { tocando: false }) : null;
}

export interface Tocada {
  /** Quando foi ouvida (ISO) */
  em: string;
  titulo: string;
  artista: string;
  capa?: string;
  capaGrande?: string;
  link?: string;
  duracao: number;
}

export type Periodo = 'short_term' | 'medium_term' | 'long_term';

export interface Destaque {
  nome: string;
  detalhe?: string;
  imagem?: string;
  imagemGrande?: string;
  link?: string;
}

// A menor imagem basta para as miniaturas das listas.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const miniatura = (imagens: any): string | undefined => imagens?.at(-1)?.url;

/** As últimas 50 músicas: é o máximo que o Spotify entrega. */
export async function ultimasTocadas(): Promise<Tocada[]> {
  const d = await consultar('me/player/recently-played?limit=50');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (d?.items ?? []).map(({ track, played_at }: any) => ({
    em: played_at,
    titulo: track.name,
    artista: track.artists.map((a: { name: string }) => a.name).join(', '),
    capa: miniatura(track.album?.images),
    capaGrande: track.album?.images?.[0]?.url,
    link: track.external_urls?.spotify,
    duracao: track.duration_ms,
  }));
}

export async function maisOuvidas(tipo: 'tracks' | 'artists', periodo: Periodo): Promise<Destaque[]> {
  const d = await consultar(`me/top/${tipo}?time_range=${periodo}&limit=10`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (d?.items ?? []).map((i: any) => ({
    nome: i.name,
    detalhe: i.artists?.map((a: { name: string }) => a.name).join(', '),
    imagem: miniatura(i.album?.images ?? i.images),
    imagemGrande: (i.album?.images ?? i.images)?.[0]?.url,
    link: i.external_urls?.spotify,
  }));
}

export interface Playlist {
  id: string;
  uri: string;
  nome: string;
  imagem?: string;
  quantidade?: number;
  dono?: string;
  donoId?: string;
  colaborativa?: boolean;
}

/** Uma música, um álbum ou uma playlist que dá para mandar tocar. */
export interface Tocavel {
  uri: string;
  nome: string;
  detalhe?: string;
  imagem?: string;
  duracao?: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const paraPlaylist = (p: any): Playlist => ({
  id: p.id,
  uri: p.uri,
  nome: p.name,
  imagem: p.images?.[0]?.url,
  // O Spotify trocou o nome do campo de "tracks" para "items"; aceita os dois.
  quantidade: p.items?.total ?? p.tracks?.total,
  dono: p.owner?.display_name,
  donoId: p.owner?.id,
  colaborativa: p.collaborative,
});

export const paraTocavel = (m: any): Tocavel => ({
  uri: m.uri,
  nome: m.name,
  detalhe: m.artists?.map((a: { name: string }) => a.name).join(', ') ?? m.owner?.display_name ?? m.show?.name,
  imagem: miniatura(m.album?.images ?? m.images),
  duracao: m.duration_ms,
});

export async function minhasPlaylists(): Promise<Playlist[]> {
  const todas: Playlist[] = [];
  for (let de = 0; de < 200; de += 50) {
    const d = await consultar(`me/playlists?limit=50&offset=${de}`);
    todas.push(...(d?.items ?? []).filter(Boolean).map(paraPlaylist));
    if (!d?.next) break;
  }
  // O Spotify às vezes repete a mesma playlist entre uma página e outra; fica uma só.
  return [...new Map(todas.map((p) => [p.id, p])).values()];
}

/** 50 músicas por vez. O Spotify só entrega as de playlists suas ou em que você colabora. */
export async function faixasDaPlaylist(id: string, de = 0): Promise<{ faixas: Tocavel[]; mais: boolean }> {
  const caminho = `playlists/${encodeURIComponent(id)}/items?limit=50&offset=${de}`;
  const antes = paginas.get(caminho);
  if (antes && Date.now() - antes.em < VALIDADE_MS) return antes.dados;
  const resposta = await chamar(caminho);
  if (!resposta?.ok) {
    if (antes) return antes.dados;
    throw new Error(resposta?.status === 403 || resposta?.status === 404
      ? 'O Spotify não mostra as músicas desta playlist, mas dá para tocar.'
      : 'Não consegui abrir a playlist agora.');
  }
  const d = await resposta.json();
  const dados = { faixas: (d.items ?? []).map((i: any) => i.item ?? i.track).filter((m: any) => m?.uri).map(paraTocavel), mais: Boolean(d.next) };
  paginas.set(caminho, { em: Date.now(), dados });
  return dados;
}

/** 50 músicas curtidas por vez, das mais novas para as mais antigas. */
export async function musicasCurtidas(de = 0): Promise<{ faixas: Tocavel[]; mais: boolean; total: number }> {
  const d = await consultar(`me/tracks?limit=50&offset=${de}`);
  return { faixas: (d?.items ?? []).map((i: any) => i.track ?? i.item).filter((m: any) => m?.uri).map(paraTocavel), mais: Boolean(d?.next), total: d?.total ?? 0 };
}

/** Só as suas e as colaborativas aceitam músicas novas. */
export async function playlistsQueAceitam(): Promise<Playlist[]> {
  const [eu, todas] = await Promise.all([consultar('me'), minhasPlaylists()]);
  return todas.filter((p) => p.colaborativa || p.donoId === eu?.id);
}

export async function estaoCurtidas(uris: string[]): Promise<boolean[]> {
  return (await consultar(`me/library/contains?${new URLSearchParams({ uris: uris.join(',') })}`)) ?? [];
}

export async function curtir(uri: string, sim: boolean): Promise<void> {
  const resposta = await chamar(`me/library?${new URLSearchParams({ uris: uri })}`, sim ? 'PUT' : 'DELETE');
  if (!resposta?.ok) throw new Error(await motivo(resposta, 'Não consegui mudar as curtidas.'));
  envelhecer();
}

export async function adicionarNaPlaylist(id: string, uri: string): Promise<void> {
  const resposta = await chamar(`playlists/${encodeURIComponent(id)}/items`, 'POST', { uris: [uri] });
  if (!resposta?.ok) throw new Error(await motivo(resposta, 'Não consegui adicionar a música.'));
  envelhecer();
}

export async function procurar(termo: string): Promise<{ musicas: Tocavel[]; albuns: Tocavel[]; playlists: Tocavel[] }> {
  const d = await consultar(`search?${new URLSearchParams({ q: termo, type: 'track,album,playlist', limit: '5' })}`);
  // A busca às vezes devolve buracos no lugar de playlists.
  const lista = (grupo: any) => (grupo?.items ?? []).filter(Boolean).map(paraTocavel);
  return { musicas: lista(d?.tracks), albuns: lista(d?.albums), playlists: lista(d?.playlists) };
}

/** Manda tocar uma música solta, um álbum ou playlist inteiros, ou uma música dentro deles. */
export async function tocar({ uri, contexto, fila }: { uri?: string; contexto?: string; fila?: string[] }): Promise<void> {
  const corpo = contexto ? { context_uri: contexto, ...(uri && { offset: { uri } }) } : { uris: fila ?? [uri] };
  let resposta = await chamar('me/player/play', 'PUT', corpo);
  // Spotify aberto mas parado não conta como ativo: escolhe o primeiro aparelho.
  if (resposta?.status === 404) {
    const aparelho = (await consultar('me/player/devices').catch(() => null))?.devices?.[0]?.id;
    if (aparelho) resposta = await chamar(`me/player/play?device_id=${encodeURIComponent(aparelho)}`, 'PUT', corpo);
  }
  if (!resposta || resposta.ok) {
    window.dispatchEvent(new Event('spotify:mudou'));
    return;
  }
  if (resposta.status === 404) throw new Error('Abra o Spotify em algum aparelho e tente de novo.');
  if (resposta.status === 403) throw new Error('O Spotify só deixa escolher a música com o Premium.');
  throw new Error('Não consegui tocar agora.');
}
