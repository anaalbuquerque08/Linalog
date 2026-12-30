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

const ARTES = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps';

/**
 * Jogos novos guardam as imagens numa pasta com código, que não dá para adivinhar pelo número.
 * Para incluir outro: os nomes vêm de IStoreBrowseService/GetItems (include_assets).
 */
const PASTAS: Record<number, { capa: string; faixa: string; larga: string }> = {
  // PEAK
  3527290: {
    capa: '480bd879ac737921bfa2529a6fea15961267ad21/library_600x900.jpg',
    faixa: 'd75184257596a3d2b402c58db0ef28844804e952/library_hero.jpg',
    larga: '31bac6b2eccf09b368f5e95ce510bae2baf3cfcd/header.jpg',
  },
};

const arte = (appid: number, tipo: 'capa' | 'faixa' | 'larga', padrao: string) => `${ARTES}/${appid}/${PASTAS[appid]?.[tipo] ?? padrao}`;

/** Capa em pé e, se o jogo não tiver, a deitada. */
export const capaDoJogo = (appid: number) => arte(appid, 'capa', 'library_600x900.jpg');
/** Faixa larga da biblioteca (1920×620), para o topo das janelas. */
export const faixaDoJogo = (appid: number) => arte(appid, 'faixa', 'library_hero.jpg');
export const capaReserva = (appid: number) => arte(appid, 'larga', 'header.jpg');
/** As outras artes do jogo, para quem quer uma imagem diferente no mural. */
export const outrasArtes = (appid: number) => [`${ARTES}/${appid}/capsule_616x353.jpg`, capaDoJogo(appid), capaReserva(appid), faixaDoJogo(appid)];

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

/** Na primeira visita do ano, anota o total de cada jogo: é o ponto de partida das horas do ano. */
async function guardarBaseDoAno(jogos: Jogo[]): Promise<void> {
  const em = new Date().toLocaleDateString('sv');
  const chave = `jogosBase-${em.slice(0, 4)}`;
  // Só vale se for guardado em janeiro: mais tarde, faltaria um pedaço grande do ano.
  if (em.slice(5, 7) !== '01' || obter('config', chave)) return;
  await salvar('config', chave, { em, minutos: Object.fromEntries(jogos.map((j) => [String(j.appid), j.minutos])) });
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
  await guardarBaseDoAno(dados.jogos);
  await guardarUltimo(id, dados.jogos);
  return dados;
}

export interface Loja {
  /** Endereços das capturas de tela da loja. */
  imagens?: string[];
  nome?: string;
  descricao?: string;
  generos?: string[];
  categorias?: number[];
  desenvolvedora?: string;
  publicadora?: string;
  lancamento?: string;
  metacritic?: number;
}

/** As capturas de tela do jogo, no mesmo endereço das outras artes. */
export const capturasDaLoja = (loja: Loja) => (loja.imagens ?? []).flatMap((u) => {
  const caminho = u.match(/\/steam\/apps\/([\w./-]+)/)?.[1];
  return caminho ? [`${ARTES}/${caminho}`] : [];
});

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

export interface DoAno {
  /** Minutos jogados no ano, por appid (só quando a Steam entrega a retrospectiva) */
  minutos: Record<string, number>;
  /** Conquistas desbloqueadas no ano, por appid */
  conquistas: Record<string, number>;
}

/** Fica guardado por um dia: são muitos pedidos à Steam. */
export async function steamDoAno(ano: string, appids: number[]): Promise<DoAno | undefined> {
  const id = steamId();
  if (!id || !appids.length) return undefined;
  const chave = `linalog:steam:ano:${id}:${ano}`;
  const guardado = JSON.parse(localStorage.getItem(chave) ?? 'null') as { em: number; dados: DoAno } | null;
  if (guardado && Date.now() - guardado.em < 86_400_000) return guardado.dados;
  const dados = await chamar<DoAno>({ acao: 'doAno', steamid: id, ano: Number(ano), appids });
  localStorage.setItem(chave, JSON.stringify({ em: Date.now(), dados }));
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

export interface Noticia {
  appid: number;
  titulo: string;
  link: string;
  /** Segundos desde 1970 */
  data: number;
}

const NOTICIAS = 'linalog:steam:noticias';

/** Notícias oficiais dos jogos, guardadas por seis horas. */
export async function noticiasDosJogos(appids: number[]): Promise<Noticia[]> {
  const chave = appids.join();
  const guardada = JSON.parse(localStorage.getItem(NOTICIAS) ?? 'null');
  if (guardada?.chave === chave && Date.now() - guardada.em < 6 * 60 * 60 * 1000) return guardada.lista;
  const { noticias } = await chamar<{ noticias: Noticia[] }>({ acao: 'noticias', appids, steamid: steamId() });
  localStorage.setItem(NOTICIAS, JSON.stringify({ chave, em: Date.now(), lista: noticias }));
  return noticias;
}
