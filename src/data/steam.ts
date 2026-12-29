// Steam: o login é feito no site da Steam e as consultas passam pela função "steam" do Supabase.
import { listar, obter, salvar } from './armazem';
import { juntar, type Marca } from './jogosModelo';
import { obterSupabase, temNuvem } from './supabase';

const RETORNO = 'linalog:steam:retorno';
const CACHE = 'linalog:steam:biblioteca:2';
const VALIDADE = 30 * 60 * 1000;

export interface Jogo {
  appid: number;
  nome: string;
  minutos: number;
  /** Minutos nas últimas duas semanas */
  recentes: number;
  /** Segundos desde 1970; zero quando a Steam não informa */
  ultimo: number;
}

export interface Biblioteca {
  perfil: { nome: string; foto?: string };
  privado: boolean;
  jogos: Jogo[];
  familia?: { appid: number; nome: string; minutos: number }[];
  /** Quando os últimos jogos foram abertos, segundo o perfil público */
  vistos?: { appid: number; ultimo: number }[];
}

export interface Conquistas {
  total: number;
  feitas: number;
  ultima: number;
}

export const steamDisponivel = temNuvem;
export const steamId = () => obter<{ id?: string }>('config', 'steam')?.id;

/** Capa em pé e, se o jogo não tiver, a deitada. */
export const capaDoJogo = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_600x900.jpg`;
/** Faixa larga da biblioteca (1920×620), para o topo das janelas. */
export const faixaDoJogo = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/library_hero.jpg`;
export const capaReserva = (appid: number) => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;

export function conectarSteam(): void {
  const escolha = 'http://specs.openid.net/auth/2.0/identifier_select';
  location.assign(`https://steamcommunity.com/openid/login?${new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': `${location.origin}/`,
    'openid.realm': `${location.origin}/`,
    'openid.identity': escolha,
    'openid.claimed_id': escolha,
  })}`);
}

/** Na volta da Steam, guarda a resposta e abre a tela de jogos. Chamado antes de desenhar o app. */
export function receberRetornoSteam(): void {
  const parametros = new URLSearchParams(location.search);
  if (parametros.get('openid.mode') !== 'id_res') return;
  sessionStorage.setItem(RETORNO, JSON.stringify(Object.fromEntries(parametros)));
  history.replaceState(null, '', '/midia?ver=jogos');
}

async function chamar<T>(corpo: Record<string, unknown>): Promise<T> {
  const supabase = await obterSupabase();
  const { data, error } = await supabase.functions.invoke('steam', { body: corpo });
  if (!error) return data as T;
  const resposta = (error as { context?: unknown }).context;
  if (resposta instanceof Response) {
    if (resposta.status === 404) throw new Error('A ponte com a Steam ainda não foi criada no Supabase.');
    const detalhe = await resposta.json().catch(() => null);
    if (detalhe?.erro) throw new Error(detalhe.erro);
  }
  throw new Error('Não consegui falar com a ponte da Steam no Supabase.');
}

/** Se há um login esperando confirmação, confirma e guarda a conta. */
export async function concluirSteam(): Promise<void> {
  const salvo = sessionStorage.getItem(RETORNO);
  if (!salvo) return;
  sessionStorage.removeItem(RETORNO);
  const { steamid } = await chamar<{ steamid: string }>({ acao: 'verificar', parametros: JSON.parse(salvo) });
  localStorage.removeItem(CACHE);
  await salvar('config', 'steam', { id: steamid });
}

export async function desconectarSteam(): Promise<void> {
  localStorage.removeItem(CACHE);
  await salvar('config', 'steam', {});
}

/** Os jogados há menos tempo primeiro. */
export const ordenarJogos = (jogos: Jogo[]) =>
  [...jogos].sort((a, b) => b.ultimo - a.ultimo || b.recentes - a.recentes || b.minutos - a.minutos);

/** O cartão "Jogo" da tela Hoje usa o último jogado. */
export async function guardarUltimo(id: string, jogos: Jogo[]): Promise<void> {
  const marcas = new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados]));
  const ultimo = juntar(jogos, marcas).find((j) => j.appid && j.minutos && !j.oculto);
  const atual = obter<{ ultimo?: { appid: number; minutos: number } }>('config', 'steam');
  if (ultimo && (atual?.ultimo?.appid !== ultimo.appid || atual?.ultimo?.minutos !== ultimo.minutos)) {
    await salvar('config', 'steam', { id, ultimo: { appid: ultimo.appid, nome: ultimo.nome, minutos: ultimo.minutos } });
  }
}

/** A Steam só lista os emprestados por duas semanas; aqui eles ficam guardados. */
async function guardarEmprestados(jogos: NonNullable<Biblioteca['familia']>): Promise<void> {
  for (const j of jogos) {
    const marca = obter<Marca>('jogos', String(j.appid));
    if (marca?.emprestado && marca.emprestado.minutos === j.minutos) continue;
    // A data só vale quando o app vê o tempo de jogo mudar; na primeira vez não se sabe quando foi.
    await salvar('jogos', String(j.appid), { ...marca, emprestado: { nome: j.nome, minutos: j.minutos, visto: marca?.emprestado ? Math.floor(Date.now() / 1000) : 0 } });
  }
}

/** A data do perfil vale quando é mais nova: os jogos da família não têm outra. */
async function guardarVistos(dados: Biblioteca): Promise<void> {
  for (const { appid, ultimo } of dados.vistos ?? []) {
    const meu = dados.jogos.find((j) => j.appid === appid);
    if (meu) meu.ultimo = Math.max(meu.ultimo, ultimo);
    const marca = obter<Marca>('jogos', String(appid));
    if (marca?.emprestado && marca.emprestado.visto < ultimo) {
      await salvar('jogos', String(appid), { ...marca, emprestado: { ...marca.emprestado, visto: ultimo } });
    }
  }
}

export async function biblioteca(forcar = false): Promise<Biblioteca | null> {
  const id = steamId();
  if (!id) return null;
  const guardada = JSON.parse(localStorage.getItem(CACHE) ?? 'null');
  if (!forcar && guardada?.id === id && Date.now() - guardada.em < VALIDADE) {
    await guardarUltimo(id, guardada.dados.jogos);
    return guardada.dados;
  }
  const dados = await chamar<Biblioteca>({ acao: 'biblioteca', steamid: id });
  if (dados.privado) return dados;
  await guardarEmprestados(dados.familia ?? []);
  await guardarVistos(dados);
  localStorage.setItem(CACHE, JSON.stringify({ id, em: Date.now(), dados }));
  await guardarUltimo(id, dados.jogos);
  return dados;
}

export interface Loja {
  nome?: string;
  descricao?: string;
  generos?: string[];
  categorias?: number[];
  desenvolvedora?: string;
  publicadora?: string;
  lancamento?: string;
  metacritic?: number;
}

const lojaVista = new Map<number, Promise<Loja>>();

/** Informações da loja da Steam sobre o jogo. */
export function lojaDoJogo(appid: number): Promise<Loja> {
  let pedido = lojaVista.get(appid);
  if (!pedido) {
    pedido = chamar<Loja>({ acao: 'loja', appid, steamid: steamId() });
    lojaVista.set(appid, pedido);
    pedido.catch(() => lojaVista.delete(appid));
  }
  return pedido;
}

const conquistasVistas = new Map<string, Promise<Conquistas>>();

export function conquistas(appid: number): Promise<Conquistas> {
  const chave = `${steamId()}/${appid}`;
  let pedido = conquistasVistas.get(chave);
  if (!pedido) {
    pedido = chamar<Conquistas>({ acao: 'conquistas', steamid: steamId(), appid });
    conquistasVistas.set(chave, pedido);
    pedido.catch(() => conquistasVistas.delete(chave));
  }
  return pedido;
}

export interface Achado {
  appid: number;
  nome: string;
  imagem?: string;
}

/** Procura jogos na loja da Steam pelo nome. */
export const buscarJogos = async (termo: string) =>
  (await chamar<{ jogos: Achado[] }>({ acao: 'buscar', termo, steamid: steamId() })).jogos;

export interface Resenha {
  appid: number;
  recomenda: boolean;
  horas?: string;
  texto: string;
  data?: string;
  imagem?: string;
}

interface Guardadas {
  conta: string;
  em: number;
  lista: Resenha[];
}

export function resenhasGuardadas(): Resenha[] {
  const guardadas = obter<Guardadas>('config', 'steam-resenhas');
  return guardadas && guardadas.conta === steamId() ? guardadas.lista : [];
}

/** As resenhas publicadas na Steam, guardadas por um dia. */
export async function resenhasDaSteam(forcar = false): Promise<Resenha[]> {
  const conta = steamId();
  if (!conta) return [];
  const guardadas = obter<Guardadas>('config', 'steam-resenhas');
  if (!forcar && guardadas?.conta === conta && Date.now() - guardadas.em < 24 * 60 * 60 * 1000) return guardadas.lista;
  const { resenhas } = await chamar<{ resenhas: Resenha[] }>({ acao: 'resenhas', steamid: conta });
  await salvar('config', 'steam-resenhas', { conta, em: Date.now(), lista: resenhas });
  return resenhas;
}

/** Horas para terminar, segundo o IGDB. Jogo que ele não conhece fica de fora. */
export const duracoesDosJogos = async (appids: number[]) =>
  (await chamar<{ duracoes: Record<string, number> }>({ acao: 'duracoes', appids, steamid: steamId() })).duracoes;
