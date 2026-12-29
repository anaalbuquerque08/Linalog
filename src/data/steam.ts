// Steam: o login é feito no site da Steam e as consultas passam pela função "steam" do Supabase.
import { obter, salvar } from './armazem';
import { obterSupabase, temNuvem } from './supabase';

const RETORNO = 'linalog:steam:retorno';
const CACHE = 'linalog:steam:biblioteca';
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

export async function biblioteca(): Promise<Biblioteca | null> {
  const id = steamId();
  if (!id) return null;
  const guardada = JSON.parse(localStorage.getItem(CACHE) ?? 'null');
  if (guardada?.id === id && Date.now() - guardada.em < VALIDADE) return guardada.dados;
  const dados = await chamar<Biblioteca>({ acao: 'biblioteca', steamid: id });
  if (dados.privado) return dados;
  localStorage.setItem(CACHE, JSON.stringify({ id, em: Date.now(), dados }));
  // O cartão "Jogo" da tela Hoje usa o último jogado.
  const ultimo = ordenarJogos(dados.jogos).find((j) => j.minutos > 0);
  const atual = obter<{ id: string; ultimo?: { appid: number; minutos: number } }>('config', 'steam');
  if (ultimo && (atual?.ultimo?.appid !== ultimo.appid || atual.ultimo.minutos !== ultimo.minutos)) {
    await salvar('config', 'steam', { id, ultimo: { appid: ultimo.appid, nome: ultimo.nome, minutos: ultimo.minutos } });
  }
  return dados;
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
