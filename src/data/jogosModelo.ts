// Junta a biblioteca da Steam com o que a pessoa marcou e separa por ano, mês e lista.
export const SITUACOES = [
  { valor: 'jogando', rotulo: 'Jogando', grupo: 'Jogando' },
  { valor: 'finalizado', rotulo: 'Finalizado', grupo: 'Finalizados' },
  { valor: 'platinado', rotulo: 'Platinado', grupo: 'Platinados' },
  { valor: 'rejogado', rotulo: 'Rejogado', grupo: 'Rejogados' },
  { valor: 'backlog', rotulo: 'Backlog (quero jogar)', grupo: 'Backlog' },
  { valor: 'jogado', rotulo: 'Só joguei', grupo: 'Só joguei' },
] as const;

/** Programas que a Steam conta como jogo. A pessoa pode mostrar de novo. */
const ESCONDIDOS_DE_FABRICA = [431960]; // Wallpaper Engine

export interface Marca {
  estado?: string;
  /** AAAA-MM. Usado pelo backlog, que não tem data. */
  mes?: string;
  /** Datas AAAA-MM-DD; cada uma coloca o jogo no mês correspondente */
  platinadoEm?: string;
  rejogadoEm?: string;
  jogadoEm?: string;
  oculto?: boolean;
  /** Sem final (multiplayer e afins): fica em Ongoing, fora do Jogando agora */
  continuo?: boolean;
  favorito?: boolean;
  /** A platina da Steam já foi anotada: se a pessoa desmarcar, não volta sozinha. */
  platinaSteam?: boolean;
  /** Quer jogar antes do resto do backlog */
  prioridade?: boolean;
  /** De 1 a 5 */
  nota?: number;
  /** A resenha da pessoa */
  comentario?: string;
  /** Quando a resenha foi mexida pela última vez */
  comentarioEm?: number;
  /** Horas para terminar, informadas pela pessoa */
  duracao?: number;
  /** AAAA-MM-DD */
  inicio?: string;
  fim?: string;
  plataforma?: string;
  dificuldade?: string;
  recomenda?: string;
  listas?: string[];
  /** Com quem joga: ids das pessoas. */
  com?: string[];
  /** Jogo da Steam que não é da conta (família ou adicionado pelo link). Guardado para não sumir. */
  emprestado?: { nome: string; minutos: number; visto: number };
  /** Só nos jogos adicionados à mão */
  manual?: { nome: string; plataforma: string };
  /** Digitado pela pessoa, para jogos sem tempo na Steam */
  minutos?: number;
}

export interface JogoSteam {
  appid: number;
  nome: string;
  minutos: number;
  recentes: number;
  ultimo: number;
}

export interface Item extends Marca {
  id: string;
  nome: string;
  appid?: number;
  familia?: boolean;
  minutos?: number;
  /** Minutos nas últimas duas semanas */
  recentes?: number;
  /** Segundos desde 1970 */
  ultimo?: number;
}

/** Aceita o número do jogo ou o link da loja. */
export const appidDe = (texto: string) => Number(/^\s*(\d+)\s*$|\/app\/(\d+)/.exec(texto)?.slice(1).find(Boolean)) || undefined;

export const escondido = (appid: number | undefined, marca?: Marca) =>
  marca?.oculto ?? (appid !== undefined && ESCONDIDOS_DE_FABRICA.includes(appid));

/** Todos os jogos, inclusive os escondidos, os jogados há menos tempo primeiro. */
export function juntar(steam: JogoSteam[], marcas: Map<string, Marca>): Item[] {
  const daSteam: Item[] = steam.map((j) => {
    const marca = marcas.get(String(j.appid));
    return { ...marca, id: String(j.appid), appid: j.appid, nome: j.nome, minutos: j.minutos, recentes: j.recentes,
      // Sem nenhum minuto não foi jogado, mesmo que a Steam mande uma data.
      ultimo: j.minutos > 0 ? j.ultimo : 0, oculto: escondido(j.appid, marca) };
  });
  const aMao: Item[] = [...marcas]
    .filter(([, m]) => m.manual)
    .map(([id, m]) => ({ ...m, id, nome: m.manual!.nome }));
  const meus = new Set(daSteam.map((i) => i.id));
  const emprestados: Item[] = [...marcas]
    .filter(([id, m]) => m.emprestado && !meus.has(id))
    .map(([id, m]) => ({
      ...m, id, appid: Number(id), familia: true, nome: m.emprestado!.nome,
      minutos: m.emprestado!.minutos || m.minutos, ultimo: m.emprestado!.visto || undefined, oculto: escondido(Number(id), m),
    }));
  return [...aMao, ...daSteam, ...emprestados].sort((a, b) => (b.ultimo ?? 0) - (a.ultimo ?? 0) || (b.minutos ?? 0) - (a.minutos ?? 0));
}

export function mesDe(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');
export const diaDe = (data: Date) => `${mesDe(data)}-${doisDigitos(data.getDate())}`;

/** Qual data cada situação preenche. */
export const CAMPO_DA_DATA = { jogando: 'inicio', finalizado: 'fim', platinado: 'platinadoEm', rejogado: 'rejogadoEm', jogado: 'jogadoEm' } as const;

/**
 * O que muda ao escolher uma situação. A data sugerida é a última vez jogada;
 * para quem já estava jogando, ou para o começo de um jogo, é hoje.
 */
export function aoMarcar(item: Item, estado: string, agora = new Date()): Partial<Marca> {
  if (estado === 'backlog') return { estado, mes: item.mes ?? mesDe(agora) };
  const campo = CAMPO_DA_DATA[estado as keyof typeof CAMPO_DA_DATA];
  if (!campo) return { estado };
  const recente = estado !== 'jogando' && item.estado !== 'jogando' && item.ultimo ? new Date(item.ultimo * 1000) : agora;
  const data = item[campo] ?? diaDe(recente);
  return { estado, [campo]: data, ...(estado === 'platinado' && { fim: item.fim ?? data }) };
}

/**
 * 100% das conquistas: entra em platinados e em finalizados, no dia da última conquista.
 * Não passa por cima de datas escritas pela pessoa.
 */
export function aoPlatinarNaSteam(marca: Marca, ultima: number): Partial<Marca> | null {
  if (marca.platinaSteam) return null;
  const platinadoEm = marca.platinadoEm ?? diaDe(new Date(ultima * 1000));
  const emAndamento = marca.estado === 'jogando' || marca.estado === 'rejogado';
  return { platinaSteam: true, platinadoEm, fim: marca.fim ?? platinadoEm, estado: emAndamento ? marca.estado : 'platinado' };
}

/** Desmarcar apaga a data daquela situação, para desfazer um toque errado. */
export function aoDesmarcar(estado: string): Partial<Marca> {
  const campo = CAMPO_DA_DATA[estado as keyof typeof CAMPO_DA_DATA];
  return { estado: undefined, mes: undefined, ...(campo && campo !== 'inicio' && { [campo]: undefined }) };
}

/** Em que meses o jogo aparece, e em qual grupo. Pode ser mais de um. */
export function entradas(item: Marca): { mes: string; grupo: string }[] {
  const lista: { mes: string; grupo: string }[] = [];
  const por = (data: string | undefined, grupo: string) => data && lista.push({ mes: data.slice(0, 7), grupo });
  por(item.fim, 'finalizado');
  por(item.platinadoEm, 'platinado');
  por(item.rejogadoEm, 'rejogado');
  por(item.jogadoEm, 'jogado');
  if (item.estado === 'jogando') por(item.inicio, 'jogando');
  // Backlog, e marcações antigas que só tinham o mês.
  if (item.estado && !lista.some((e) => e.grupo === item.estado)) por(item.mes, item.estado);
  return lista;
}

export const foiPlatinado = (item: Marca) => Boolean(item.platinadoEm) || item.estado === 'platinado';

export const doMes = (itens: Item[], mes: string) => itens.filter((i) => entradas(i).some((e) => e.mes === mes));

/** Jogados no mês pela Steam, mas ainda sem situação marcada. */
export const sugestoesDoMes = (itens: Item[], mes: string) =>
  itens.filter((i) => !i.estado && entradas(i).length === 0 && i.ultimo && mesDe(new Date(i.ultimo * 1000)) === mes);

export function anos(itens: Item[]): string[] {
  const todos = new Set(['2024', '2025', '2026', '2027']);
  for (const i of itens) {
    const marcados = entradas(i);
    for (const e of marcados) todos.add(e.mes.slice(0, 4));
    // Anos anteriores aparecem quando a Steam mostra que houve jogo neles.
    if (marcados.length === 0 && i.ultimo) todos.add(String(new Date(i.ultimo * 1000).getFullYear()));
  }
  return [...todos].sort();
}

/** Finalizados e platinados do ano, cada um no primeiro mês em que terminou. */
export function finalizadosDoAno(itens: Item[], ano: string): { item: Item; mes: string }[] {
  return itens.flatMap((item) => {
    const meses = entradas(item)
      .filter((e) => e.mes.startsWith(ano) && (e.grupo === 'finalizado' || e.grupo === 'platinado'))
      .map((e) => e.mes)
      .sort();
    return meses.length > 0 ? [{ item, mes: meses[0] }] : [];
  });
}

export function resumo(itens: Item[], hoje = new Date()) {
  const visiveis = itens.filter((i) => !i.oculto);
  const limite = hoje.getTime() / 1000 - 7 * 24 * 60 * 60;
  const ano = String(hoje.getFullYear());
  return {
    minutos: visiveis.reduce((soma, i) => soma + (i.minutos ?? 0), 0),
    naSemana: visiveis.filter((i) => (i.ultimo ?? 0) >= limite).length,
    total: visiveis.filter((i) => i.estado !== 'backlog' && (i.minutos || i.estado || i.familia)).length,
    /** Platinar também é terminar; cada jogo conta uma vez. */
    finalizados: finalizadosDoAno(visiveis, ano).length,
  };
}

export type Modo = '' | 'sozinha' | 'dupla' | 'amigos';

export interface Ficha {
  generos: string[];
  /** Categorias da loja da Steam */
  categorias: number[];
}

/** A Steam não diz quantas pessoas: cooperativo conta como dupla, e multijogador como com amigos. */
const CATEGORIAS = { sozinha: [2], dupla: [9, 38, 39, 48], amigos: [1, 36, 37, 49] };

/** Os jogos do backlog que cabem no tempo, no gênero e no jeito de jogar pedidos. */
export function filtrarBacklog(itens: Item[], faixa: { min: number; max: number }, genero: string, modo: Modo, fichas: Record<string, Ficha>): Item[] {
  const qualquer = faixa.min === 0 && faixa.max === Infinity;
  return itens.filter((i) =>
    (qualquer || (i.duracao !== undefined && i.duracao > faixa.min && i.duracao <= faixa.max)) &&
    (!genero || Boolean(fichas[i.id]?.generos.includes(genero))) &&
    (!modo || Boolean(fichas[i.id]?.categorias.some((c) => CATEGORIAS[modo].includes(c)))));
}

export const DURACOES = [
  { rotulo: 'Tanto faz', min: 0, max: Infinity },
  { rotulo: 'Até 5 h', min: 0, max: 5 },
  { rotulo: 'Até 10 h', min: 0, max: 10 },
  { rotulo: 'Até 20 h', min: 0, max: 20 },
  { rotulo: 'Longo (20 h+)', min: 20, max: Infinity },
];

export interface Filtro {
  modos: Modo[];
  /** Posição em DURACOES */
  duracao: number;
  generos: string[];
}

/** Vale qualquer um dos modos e dos gêneros marcados; entre um tipo de filtro e outro, valem todos. */
export function filtrar(itens: Item[], filtro: Filtro, fichas: Record<string, Ficha>): Item[] {
  const modos: Modo[] = filtro.modos.length > 0 ? filtro.modos : [''];
  const generos = filtro.generos.length > 0 ? filtro.generos : [''];
  return itens.filter((i) => modos.some((m) => generos.some((g) => filtrarBacklog([i], DURACOES[filtro.duracao], g, m, fichas).length > 0)));
}
