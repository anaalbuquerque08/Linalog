// Spotify com PKCE: não usa segredo. O Client ID vem do .env.local e os tokens ficam só neste aparelho.
const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const CHAVE = 'linalog:spotify';
const VERIFICADOR = 'linalog:spotify:verificador';
const ESCOPOS = 'user-read-currently-playing user-read-recently-played user-modify-playback-state user-top-read';

interface Tokens {
  acesso: string;
  renovacao: string;
  expira: number;
  escopo?: string;
}

export interface Faixa {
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
export const desconectarSpotify = () => localStorage.removeItem(CHAVE);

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

async function chamar(caminho: string, metodo = 'GET') {
  let tokens = ler();
  if (!tokens) return null;
  if (Date.now() >= tokens.expira) tokens = await pedirTokens({ grant_type: 'refresh_token', refresh_token: tokens.renovacao }, tokens);
  return fetch(`https://api.spotify.com/v1/me/${caminho}`, { method: metodo, headers: { Authorization: `Bearer ${tokens.acesso}` } });
}

export type Comando = 'play' | 'pause' | 'next' | 'previous';

export async function comandar(comando: Comando): Promise<void> {
  const resposta = await chamar(`player/${comando}`, comando === 'next' || comando === 'previous' ? 'POST' : 'PUT');
  if (!resposta || resposta.ok) return;
  if (resposta.status === 404) throw new Error('Abra o Spotify e dê play em algum aparelho primeiro.');
  if (resposta.status === 403) throw new Error('O Spotify não permitiu esse comando agora.');
  throw new Error('Não consegui enviar o comando ao Spotify.');
}

async function consultar(caminho: string) {
  const resposta = await chamar(caminho);
  if (!resposta || resposta.status === 204) return null;
  if (!resposta.ok) throw new Error(`Spotify respondeu ${resposta.status}`);
  return resposta.json();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const paraFaixa = (item: any, extra: Pick<Faixa, 'tocando' | 'posicao'>): Faixa => ({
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
  const atual = await consultar('player/currently-playing');
  if (atual?.item) return paraFaixa(atual.item, { tocando: atual.is_playing, posicao: atual.progress_ms });
  const recentes = await consultar('player/recently-played?limit=1');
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
  const d = await consultar('player/recently-played?limit=50');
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
  const d = await consultar(`top/${tipo}?time_range=${periodo}&limit=10`);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (d?.items ?? []).map((i: any) => ({
    nome: i.name,
    detalhe: i.artists?.map((a: { name: string }) => a.name).join(', '),
    imagem: miniatura(i.album?.images ?? i.images),
    imagemGrande: (i.album?.images ?? i.images)?.[0]?.url,
    link: i.external_urls?.spotify,
  }));
}
