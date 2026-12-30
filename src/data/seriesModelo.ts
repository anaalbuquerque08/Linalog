// Séries: o que a pessoa marcou em cada uma. Sem dependências, para dar para testar.
import { aplicarTrocas, type Trocas } from './generosModelo.ts';

export const SITUACOES_SERIE = [
  { valor: 'assistindo', rotulo: 'Assistindo' },
  { valor: 'quero', rotulo: 'Quero ver' },
  { valor: 'emdia', rotulo: 'Em dia' },
  { valor: 'finalizada', rotulo: 'Finalizada' },
  { valor: 'parei', rotulo: 'Parei' },
] as const;

export type SituacaoSerie = (typeof SITUACOES_SERIE)[number]['valor'];

export interface Temporada {
  numero: number;
  episodios: number;
  /** Quantos já foram ao ar */
  exibidos: number;
}

export interface Estreia {
  temporada: number;
  numero: number;
  /** AAAA-MM-DD */
  data: string;
}

/** As respostas sobre a série; o Recap aproveita. */
export interface Opiniao {
  personagem?: string;
  casal?: string;
  destaques?: string[];
  final?: string;
  ritmo?: string;
  deNovo?: string;
  sentimentos?: string[];
  recomenda?: 'sim' | 'talvez' | 'nao';
}

export const SENTIMENTOS = ['Chorei', 'Ri muito', 'Me apaixonei', 'Fiquei tensa', 'Me surpreendeu', 'Me confortou', 'Passei raiva', 'Me decepcionou'];

export const DESTAQUES = ['Personagens', 'Romance', 'História', 'Reviravoltas', 'Atuações', 'Humor', 'Trilha sonora', 'Visual'];

/** Perguntas de uma resposta só: é tocar e pronto. */
export const ESCOLHAS = [
  { chave: 'final', pergunta: 'E o final?', opcoes: ['Perfeito', 'Bom', 'Deixou a desejar', 'Odiei', 'Ainda não vi'] },
  { chave: 'ritmo', pergunta: 'Como você assistiu?', opcoes: ['Maratonei', 'Aos poucos', 'Demorei pra engatar'] },
  { chave: 'deNovo', pergunta: 'Veria de novo?', opcoes: ['Com certeza', 'Talvez', 'Nunca'] },
] as const;

export const RECOMENDA = [
  { valor: 'sim', rotulo: 'Recomendo' },
  { valor: 'talvez', rotulo: 'Depende' },
  { valor: 'nao', rotulo: 'Não recomendo' },
] as const;

export const temOpiniao = (s: Pick<Serie, 'opiniao' | 'nota' | 'resenha'>) => Boolean(s.resenha?.trim() || s.nota || Object.values(s.opiniao ?? {}).some((v) => (Array.isArray(v) ? v.length : v?.trim())));

export interface Serie {
  /** Com quem viu cada episódio: "temporada:episódio" → uma lista por vez (a primeira e cada reprise) */
  comEps?: Record<string, string[][]>;
  opiniao?: Opiniao;
  /** Vendo de novo: segue com a situação que tinha e volta para "Assistindo agora" */
  reassistindo?: boolean;
  nome: string;
  ano?: string;
  capa?: string;
  fundo?: string;
  encerrada?: boolean;
  temporadas: Temporada[];
  situacao: SituacaoSerie;
  /** Episódios vistos, por número de temporada */
  vistos: Record<string, number[]>;
  generos?: string[];
  temas?: string[];
  /** Categorias ajustadas pela pessoa */
  categorias?: string[];
  nota?: number;
  resenha?: string;
  plataformas?: string[];
  canal?: string;
  ultimo?: Estreia;
  proximo?: Estreia;
  /** Quando cada episódio foi visto: "temporada:episódio" → AAAA-MM-DD */
  datas?: Record<string, string>;
  /** Cada vez que um episódio foi revisto: "temporada:episódio" → datas (AAAA-MM-DD, só o ano, ou vazio se não lembra) */
  revisoes?: Record<string, string[]>;
  /** Quando a série entrou na lista, AAAA-MM-DD */
  criada?: string;
  favorita?: boolean;
  /** Última consulta ao TMDB, em ms */
  atualizada?: number;
  /** Último episódio marcado, em ms */
  vistoEm?: number;
  /** Última vez que a pessoa mexeu, em ms */
  mexida: number;
}

/** O que a pessoa está vendo, pela primeira vez ou de novo. */
export const acompanhando = (s: Serie) => s.situacao === 'assistindo' || Boolean(s.reassistindo);

/** O episódio da reprise mais recente, para saber onde a pessoa está. */
export function ultimoRevisto(s: Serie) {
  const marcas = Object.entries(s.revisoes ?? {}).flatMap(([chave, datas]) => datas.filter(Boolean).map((data) => ({ chave, data })));
  const ordem = (chave: string) => chave.split(':').reduce((n, x) => n * 1000 + Number(x), 0);
  marcas.sort((a, b) => b.data.localeCompare(a.data) || ordem(b.chave) - ordem(a.chave));
  if (!marcas[0]) return;
  const [t, n] = marcas[0].chave.split(':');
  return `T${t} E${n}`;
}

export const vistosDe = (s: Serie) => s.temporadas.reduce((n, t) => n + (s.vistos[t.numero]?.length ?? 0), 0);
export const exibidosDe = (s: Serie) => s.temporadas.reduce((n, t) => n + t.exibidos, 0);
/** Episódios já no ar que faltam ver. */
export const faltamDe = (s: Serie) => s.temporadas.reduce((n, t) => n + Math.max(0, t.exibidos - (s.vistos[t.numero]?.length ?? 0)), 0);

/** Quantas vezes a pessoa voltou à série: o episódio mais revisto diz. */
export const vezesRevista = (s: Serie) => Math.max(0, ...Object.values(s.revisoes ?? {}).map((d) => d.length));
/** Quantas vezes voltou à série dentro daquele ano. */
const vezesNoAno = (s: Serie, ano: string) => Math.max(0, ...Object.values(s.revisoes ?? {}).map((l) => l.filter((d) => d.startsWith(ano)).length));
export const revistosDe = (s: Serie) => Object.values(s.revisoes ?? {}).reduce((n, d) => n + d.length, 0);
const revistosNoAno = (s: Serie, ano: string) => Object.values(s.revisoes ?? {}).flat().filter((d) => d.startsWith(ano)).length;

/** Anota mais uma vez em cada episódio pedido que já foi visto. */
export function rever(serie: Serie, temporada: number, numeros: number[], quando: string): Serie {
  const revisoes = { ...serie.revisoes };
  for (const n of numeros) {
    const chave = `${temporada}:${n}`;
    if (serie.vistos[temporada]?.includes(n)) revisoes[chave] = [...(revisoes[chave] ?? []), quando];
  }
  return { ...serie, revisoes };
}

/** Tira a última anotação de um episódio. */
export function desfazerRevisao(serie: Serie, temporada: number, numero: number): Serie {
  const chave = `${temporada}:${numero}`;
  const revisoes = { ...serie.revisoes };
  const resto = (revisoes[chave] ?? []).slice(0, -1);
  if (resto.length) revisoes[chave] = resto;
  else delete revisoes[chave];
  // A vez que saiu leva junto quem estava nela.
  const comEps = { ...serie.comEps };
  if (comEps[chave]) comEps[chave] = comEps[chave].slice(0, resto.length + 1);
  return { ...serie, revisoes, comEps };
}

/** A primeira data conhecida da série: quando foi descoberta. */
export const descobertaEm = (s: Serie) => [...Object.values(s.datas ?? {}), ...(s.criada ? [s.criada] : [])].sort()[0]?.slice(0, 10);

/** Marca ou desmarca episódios e ajusta a situação sozinha. */
export function marcarEpisodios(serie: Serie, temporada: number, numeros: number[], visto: boolean, hoje = new Date().toLocaleDateString('sv')): Serie {
  const antes = serie.vistos[temporada] ?? [];
  const depois = visto ? [...new Set([...antes, ...numeros])].sort((a, b) => a - b) : antes.filter((n) => !numeros.includes(n));
  const datas = { ...serie.datas };
  const revisoes = { ...serie.revisoes };
  const comEps = { ...serie.comEps };
  for (const n of numeros) {
    if (!visto) {
      delete datas[`${temporada}:${n}`];
      delete revisoes[`${temporada}:${n}`];
      delete comEps[`${temporada}:${n}`];
    } else if (!antes.includes(n) && hoje) datas[`${temporada}:${n}`] = hoje;
  }
  const nova = { ...serie, datas, revisoes, comEps, vistos: { ...serie.vistos, [temporada]: depois } };
  if (vistosDe(nova) === 0) return nova;
  const emDia = exibidosDe(nova) > 0 && faltamDe(nova) === 0;
  return { ...nova, situacao: emDia ? (nova.encerrada ? 'finalizada' : 'emdia') : 'assistindo' };
}

/** Quem estava junto numa das vezes de cada episódio (0 é a primeira). */
export function acompanharEpisodios(serie: Serie, temporada: number, numeros: number[], ids: string[], vez?: number): Serie {
  const comEps = { ...serie.comEps };
  for (const n of numeros) {
    const chave = `${temporada}:${n}`;
    const qual = vez ?? serie.revisoes?.[chave]?.length ?? 0;
    const lista = Array.from({ length: Math.max(qual + 1, comEps[chave]?.length ?? 0) }, (_, i) => comEps[chave]?.[i] ?? []);
    lista[qual] = ids;
    comEps[chave] = lista;
  }
  return { ...serie, comEps };
}

/**
 * A série inteira de uma vez: marca tudo o que já foi ao ar e põe, na primeira vez, quem estava junto e a data.
 * Sem gente ou sem data, o que já estava anotado continua.
 */
export function viASerieToda(serie: Serie, ids: string[], data: string): Serie {
  let nova = serie;
  for (const t of serie.temporadas) {
    if (t.exibidos) nova = marcarEpisodios(nova, t.numero, Array.from({ length: t.exibidos }, (_, n) => n + 1), true, data);
  }
  for (const [t, numeros] of Object.entries(nova.vistos)) {
    if (data) nova = datarVez(nova, Number(t), numeros, 0, data);
    if (ids.length) nova = acompanharEpisodios(nova, Number(t), numeros, ids, 0);
  }
  return nova;
}

/** Corrige o dia em que um episódio foi visto; vazio deixa sem data. */
export function datarEpisodio(serie: Serie, temporada: number, numero: number, data: string): Serie {
  const datas = { ...serie.datas };
  if (data) datas[`${temporada}:${numero}`] = data;
  else delete datas[`${temporada}:${numero}`];
  return { ...serie, datas };
}

/** A mesma data para vários episódios de uma vez. */
export const datarEpisodios = (serie: Serie, temporada: number, numeros: number[], data: string): Serie =>
  numeros.reduce((s, n) => datarEpisodio(s, temporada, n, data), serie);

/** A data de uma das vezes (0 é a primeira); `undefined` quando o episódio não teve essa vez. */
export function dataDaVez(serie: Serie, temporada: number, numero: number, vez: number): string | undefined {
  const chave = `${temporada}:${numero}`;
  if (vez === 0) return serie.vistos[temporada]?.includes(numero) ? serie.datas?.[chave] ?? '' : undefined;
  return serie.revisoes?.[chave]?.[vez - 1];
}

/** Muda a data de uma das vezes, só nos episódios que tiveram essa vez. */
export function datarVez(serie: Serie, temporada: number, numeros: number[], vez: number, data: string): Serie {
  if (vez === 0) return datarEpisodios(serie, temporada, numeros, data);
  const revisoes = { ...serie.revisoes };
  for (const n of numeros) {
    const chave = `${temporada}:${n}`;
    if (revisoes[chave]?.[vez - 1] !== undefined) revisoes[chave] = revisoes[chave].map((d, i) => (i === vez - 1 ? data : d));
  }
  return { ...serie, revisoes };
}

/** Apaga uma reprise (a 1ª vez só sai desmarcando o episódio), com quem estava nela. */
export function apagarVez(serie: Serie, temporada: number, numeros: number[], vez: number): Serie {
  if (vez === 0) return serie;
  const revisoes = { ...serie.revisoes };
  const comEps = { ...serie.comEps };
  for (const n of numeros) {
    const chave = `${temporada}:${n}`;
    if (revisoes[chave]?.[vez - 1] === undefined) continue;
    const resto = revisoes[chave].filter((_, i) => i !== vez - 1);
    if (resto.length) revisoes[chave] = resto;
    else delete revisoes[chave];
    if (comEps[chave]) comEps[chave] = comEps[chave].filter((_, i) => i !== vez);
  }
  return { ...serie, revisoes, comEps };
}

/** Quantas marcações (vistos e reprises) estão com este dia. */
export const marcadosEm = (s: Serie, dia: string) => [...Object.values(s.datas ?? {}), ...Object.values(s.revisoes ?? {}).flat()].filter((d) => d === dia).length;

/** Para quem marcou coisa antiga e ficou tudo com o dia de hoje. */
export function redatar(serie: Serie, de: string, para: string): Serie {
  const datas = Object.fromEntries(Object.entries(serie.datas ?? {}).flatMap(([k, d]) => (d !== de ? [[k, d]] : para ? [[k, para]] : [])));
  const revisoes = Object.fromEntries(Object.entries(serie.revisoes ?? {}).map(([k, l]) => [k, l.map((d) => (d === de ? para : d))]));
  return { ...serie, datas, revisoes };
}

/** "Finalizada" e "Em dia" marcam de uma vez tudo o que já foi ao ar. */
export function mudarSituacao(serie: Serie, situacao: SituacaoSerie): Serie {
  if (situacao !== 'finalizada' && situacao !== 'emdia') return { ...serie, situacao };
  const vistos = { ...serie.vistos };
  for (const t of serie.temporadas) {
    if ((vistos[t.numero]?.length ?? 0) < t.exibidos) vistos[t.numero] = Array.from({ length: t.exibidos }, (_, n) => n + 1);
  }
  return { ...serie, situacao, vistos };
}

// O TMDB não tem os gêneros GL, BL, LGBT nem terror em séries: saem das etiquetas.
export const CATEGORIAS_EXTRAS = ['GL', 'BL', 'LGBT', 'Terror'];

const TRADUCOES: Record<string, string> = {
  'Action & Adventure': 'Ação e aventura', 'Sci-Fi & Fantasy': 'Ficção e fantasia', 'War & Politics': 'Guerra e política',
  Kids: 'Infantil', Soap: 'Novela', Talk: 'Talk show', News: 'Notícias',
};

let lerTrocas: () => Trocas = () => ({});
/** De onde vêm os gêneros renomeados ou apagados. */
export const definirTrocas = (ler: () => Trocas) => void (lerTrocas = ler);

/** O que a pessoa escolheu vale; sem escolha, o que o TMDB diz. */
export function categoriasDe(s: Pick<Serie, 'categorias' | 'temas' | 'generos'>): string[] {
  if (s.categorias) return aplicarTrocas(s.categorias, lerTrocas());
  const temas = s.temas ?? [];
  const tem = (padrao: RegExp) => temas.some((t) => padrao.test(t.toLowerCase()));
  const gl = tem(/girls'? love|yuri|\(gl\)|^gl$/);
  const bl = tem(/boys'? love|yaoi|\(bl\)|^bl$/);
  const extras = [gl && 'GL', bl && 'BL', (gl || bl || tem(/lgbt|\bgay\b|lesbian|bisexual|transgender|queer|sapphic/)) && 'LGBT', tem(/horror/) && 'Terror'];
  return aplicarTrocas([...extras.filter((e): e is string => Boolean(e)), ...(s.generos ?? []).map((g) => TRADUCOES[g] ?? g)], lerTrocas());
}

/** Para a ordem: o que foi visto por último vem primeiro. */
/**
 * Quando a pessoa assistiu pela última vez: a data anotada nos episódios, e não a hora em que marcou.
 * A hora só desempata séries do mesmo dia, ou vale quando não há data nenhuma.
 */
export function recencia(s: Serie): number {
  const ultimo = [...Object.values(s.datas ?? {}), ...Object.values(s.revisoes ?? {}).flat()].filter(Boolean).sort().at(-1);
  if (!ultimo) return s.vistoEm ?? s.mexida;
  // Só o ano vale como o começo dele.
  const dia = ultimo.length === 4 ? `${ultimo}-01-01` : ultimo.length === 7 ? `${ultimo}-01` : ultimo.slice(0, 10);
  return s.vistoEm && new Date(s.vistoEm).toLocaleDateString('sv') === dia ? s.vistoEm : new Date(`${dia}T00:00:00`).getTime();
}

/** O TMDB separa o mesmo serviço por plano e por revenda: aqui eles viram um só. */
const SERVICOS: [RegExp, string][] = [
  [/^netflix/i, 'Netflix'], [/^(hbo|max\b)/i, 'HBO Max'], [/^disney/i, 'Disney+'], [/prime video/i, 'Prime Video'],
  [/^paramount/i, 'Paramount+'], [/^apple tv(?! store)/i, 'Apple TV+'],
];
export const nomeDoServico = (nome: string) => SERVICOS.find(([padrao]) => padrao.test(nome))?.[1]
  ?? nome.replace(/\s+((standard )?with ads|(amazon|apple tv) channel|premium)$/gi, '').trim();

/** Onde a série passa no Brasil, sem repetir; sem nenhum streaming, o canal de origem. */
export const lugaresDe = (s: Pick<Serie, 'plataformas' | 'canal'>) => [...new Set((s.plataformas?.length ? s.plataformas : s.canal ? [s.canal] : []).map(nomeDoServico))];

/** Os logos pelo nome já juntado; o do serviço "puro" ganha do de um plano ou revenda. */
export function logosPorServico(logos: Record<string, string> = {}) {
  const juntos: Record<string, string> = {};
  for (const [nome, logo] of Object.entries(logos).sort(([a], [b]) => a.length - b.length)) juntos[nomeDoServico(nome)] ??= logo;
  return juntos;
}

export const ondeVer = (s: Serie) => lugaresDe(s).slice(0, 2).join(', ') || undefined;

type DoTmdb = Pick<Serie, 'capa' | 'fundo' | 'encerrada' | 'temporadas' | 'generos' | 'temas' | 'plataformas' | 'canal' | 'ultimo' | 'proximo'>;

/** Junta o que o TMDB diz agora. Série em dia que ganhou episódio volta para "Assistindo". */
export function atualizarSerie(serie: Serie, d: DoTmdb, agora: number): Serie {
  const nova: Serie = {
    ...serie, capa: d.capa, fundo: d.fundo, encerrada: d.encerrada, temporadas: d.temporadas, generos: d.generos,
    temas: d.temas ?? serie.temas, plataformas: d.plataformas, canal: d.canal, ultimo: d.ultimo, proximo: d.proximo, atualizada: agora,
  };
  const acabou = serie.situacao === 'emdia' || serie.situacao === 'finalizada';
  return acabou && faltamDe(nova) > 0 ? { ...nova, situacao: 'assistindo' } : nova;
}

/** Saiu nos últimos 14 dias e não foi visto; ou estreia nos próximos 60. Largadas ficam de fora. */
export function novidadesDe(series: { id: string; dados: Serie }[], hoje: string) {
  const dia = (n: number) => new Date(Date.parse(hoje) + n * 86_400_000).toISOString().slice(0, 10);
  const sairam: { id: string; serie: Serie; episodio: Estreia }[] = [];
  const vemAi: typeof sairam = [];
  for (const { id, dados: serie } of series) {
    if (serie.situacao === 'parei') continue;
    for (const e of [serie.ultimo, serie.proximo]) {
      if (!e) continue;
      if (e.data <= hoje && e.data >= dia(-14) && !serie.vistos[e.temporada]?.includes(e.numero)) sairam.push({ id, serie, episodio: e });
      else if (e.data > hoje && e.data <= dia(60)) vemAi.push({ id, serie, episodio: e });
    }
  }
  // Primeiro as que a pessoa está assistindo, da vista há menos tempo para a mais antiga.
  const assiste = (x: (typeof sairam)[number]) => (x.serie.situacao === 'assistindo' ? 1 : 0);
  sairam.sort((a, b) => assiste(b) - assiste(a) || recencia(b.serie) - recencia(a.serie) || b.episodio.data.localeCompare(a.episodio.data));
  // Uma vez cada série, com o episódio mais novo.
  const unicas = [...new Map(sairam.map((x) => [x.id, x])).values()];
  vemAi.sort((a, b) => a.episodio.data.localeCompare(b.episodio.data));
  return { sairam: unicas, vemAi };
}

/** Os anos em que há episódios com data, do mais novo para o mais antigo. */
/** As datas dos episódios que seguem marcados. */
const datasValidas = (s: Serie) => Object.entries(s.datas ?? {}).filter(([chave]) => {
  const [t, n] = chave.split(':').map(Number);
  return s.vistos[t]?.includes(n);
}).map(([, data]) => data);

export const anosVistos = (series: { dados: Serie }[]) =>
  [...new Set(series.flatMap((m) => [
    ...datasValidas(m.dados).map((d) => d.slice(0, 4)),
    ...Object.values(m.dados.revisoes ?? {}).flat().filter(Boolean).map((d) => d.slice(0, 4)),
  ]))].sort().reverse();

export function recapDoAno<T extends { dados: Serie }>(series: T[], ano: string) {
  const meses = Array<number>(12).fill(0);
  const generos = new Map<string, number>();
  const finalizadas: T[] = [];
  const semTerminar: T[] = [];
  const top: { item: T; episodios: number }[] = [];
  const revistas: { item: T; episodios: number; vezes: number }[] = [];
  const queridinhas: { item: T; desde?: string; episodios: number; vezes: number }[] = [];
  let episodios = 0;
  for (const item of series) {
    const s = item.dados;
    const revisto = revistosNoAno(s, ano);
    if (revisto) revistas.push({ item, episodios: revisto, vezes: vezesNoAno(s, ano) });
    const desde = descobertaEm(s);
    if (s.favorita && !(desde && desde.slice(0, 4) > ano)) queridinhas.push({ item, desde, episodios: vistosDe(s), vezes: vezesNoAno(s, ano) });
    const datas = datasValidas(s);
    const doAno = datas.filter((data) => data.startsWith(ano));
    if (!doAno.length) continue;
    top.push({ item, episodios: doAno.length });
    episodios += doAno.length;
    for (const data of doAno) if (data.length > 4) meses[Number(data.slice(5, 7)) - 1]++;
    for (const g of categoriasDe(s)) generos.set(g, (generos.get(g) ?? 0) + doAno.length);
    // Terminada no ano: viu tudo, e o último episódio marcado é deste ano.
    const ultima = datas.sort().at(-1)!;
    if (faltamDe(s) === 0 && ultima.startsWith(ano)) finalizadas.push(item);
    else if (faltamDe(s) > 0) semTerminar.push(item);
  }
  const ordenadas = [...generos].sort((a, b) => b[1] - a[1]);
  top.sort((a, b) => b.episodios - a.episodios);
  return {
    episodios, series: top.length, meses, finalizadas, semTerminar,
    top: top.slice(0, 5),
    generos: ordenadas,
    /** A série mais vista no ano dentro do gênero favorito */
    doGenero: top.find((x) => categoriasDe(x.item.dados).includes(ordenadas[0]?.[0]))?.item,
    revistas: revistas.sort((a, b) => b.vezes - a.vezes || b.episodios - a.episodios),
    revistos: revistas.reduce((n, x) => n + x.episodios, 0),
    queridinhas: queridinhas.sort((a, b) => b.vezes - a.vezes || b.episodios - a.episodios),
  };
}

/** O que as datas do ano contam: recorde num dia, maratona, dia da semana, primeira e última. */
export function curiosidadesDoAno<T extends { dados: Serie }>(series: T[], ano: string) {
  // Só marcações com o dia inteiro, reprises inclusive.
  const marcas = series
    .flatMap((item) => [...Object.values(item.dados.datas ?? {}), ...Object.values(item.dados.revisoes ?? {}).flat()]
      .filter((d) => d.length >= 10 && d.startsWith(ano))
      .map((d) => ({ item, dia: d.slice(0, 10) })))
    .sort((a, b) => a.dia.localeCompare(b.dia));
  const porDia = new Map<string, typeof marcas>();
  for (const m of marcas) porDia.set(m.dia, [...(porDia.get(m.dia) ?? []), m]);

  const semana = Array<number>(7).fill(0);
  for (const m of marcas) semana[new Date(`${m.dia}T12:00:00Z`).getUTCDay()]++;

  let maratona = 0;
  let seguidos = 0;
  let antes = 0;
  for (const dia of porDia.keys()) {
    const agora = Date.parse(dia);
    seguidos = agora - antes === 86_400_000 ? seguidos + 1 : 1;
    maratona = Math.max(maratona, seguidos);
    antes = agora;
  }

  const [dia, doDia] = [...porDia].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  return {
    dias: porDia.size,
    maratona,
    semana,
    recorde: dia ? { dia, episodios: doDia!.length, series: [...new Set(doDia!.map((m) => m.item))] } : undefined,
    primeira: marcas[0],
    ultima: marcas.at(-1),
  };
}
