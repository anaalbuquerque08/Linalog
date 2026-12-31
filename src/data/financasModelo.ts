// As contas das finanças, sem nada de tela. Valores sempre em centavos.
import type { NomeIcone } from '../components/Icone/catalogo';

export const FORMAS = { credito: 'Crédito', debito: 'Débito', pix: 'Pix', dinheiro: 'Dinheiro' } as const;
export type Forma = keyof typeof FORMAS;

/** Quem devolve o dinheiro quando a compra foi para o trabalho. */
export const EMPRESAS = { ba: 'BA', mandinga: 'Mandinga' } as const;
export type Empresa = keyof typeof EMPRESAS;

export interface Gasto {
  valor: number;
  /** AAAA-MM-DD da compra */
  data: string;
  forma: Forma;
  cartao?: string;
  area?: string;
  /** Quem gastou, quando não foi a dona do app. */
  pessoa?: string;
  descricao?: string;
  /** O que foi aquela vez: para onde foi a corrida, o que veio no pedido. */
  detalhe?: string;
  /** Só no crédito: em quantas vezes. */
  parcelas?: number;
  /** AAAA-MM em que o banco cobra; sem isso, vale o mês da compra. */
  fatura?: string;
  /** Quando parte das parcelas já tinha passado: o número da primeira guardada e o total. */
  parcelaInicial?: number;
  totalParcelas?: number;
  /** A descrição que veio na fatura. */
  origem?: string;
  /** Sem ele, vale o ícone da área. */
  icone?: NomeIcone;
  /** Parcelas pagas antes da hora: a posição (a partir de 0) e o AAAA-MM em que passaram a cair. */
  antecipadas?: Record<string, string>;
  empresa?: Empresa;
  /** AAAA-MM-DD em que a empresa devolveu. */
  reembolsado?: string;
}

/** O que a pessoa escolheu para uma loja, para repetir nas próximas faturas. */
export interface Loja {
  nome?: string;
  icone?: NomeIcone;
  area?: string;
  pessoa?: string;
}

export interface CartaoBanco {
  nome: string;
  cor: string;
  /** Quem costuma usar, quando não é a dona do app. */
  usadoPor?: string;
  oculto?: boolean;
  /** Foto do cartão, como data URL. */
  imagem?: string;
  /** Dia do mês em que a fatura fecha e em que vence. */
  fecha?: number;
  vence?: number;
  /** Conta usada só no débito: não há fatura para acompanhar. */
  soDebito?: boolean;
  /** Por mês, o que o extrato do banco diz: o saldo de antes, tudo que entrou e saiu e o saldo no fim. */
  extratos?: Record<string, { inicial: number; final: number; entrou: number; saiu: number; data: string }>;
}

export interface Area {
  nome: string;
  cor: string;
  icone: NomeIcone;
  /** Teto por mês, em centavos. */
  teto?: number;
  oculto?: boolean;
}

export const AREAS_PADRAO: (Area & { id: string })[] = [
  { id: 'mercado', nome: 'Mercado', cor: '#6f8f4a', icone: 'maca' },
  { id: 'comida', nome: 'Comida fora', cor: '#c4704f', icone: 'cafe' },
  { id: 'transporte', nome: 'Transporte', cor: '#3b7a8c', icone: 'bicicleta' },
  { id: 'casa', nome: 'Casa', cor: '#8a6b4a', icone: 'casa' },
  { id: 'saude', nome: 'Saúde', cor: '#b84a62', icone: 'saude' },
  { id: 'lazer', nome: 'Lazer', cor: '#7a5aa8', icone: 'jogo' },
  { id: 'assinaturas', nome: 'Assinaturas', cor: '#4a6a8a', icone: 'repetir' },
  { id: 'roupas', nome: 'Roupas', cor: '#a85a8c', icone: 'roupa' },
  { id: 'beleza', nome: 'Beleza', cor: '#c96a7e', icone: 'esmalte' },
  { id: 'tecnologia', nome: 'Setup e tecnologia', cor: '#5a6fb0', icone: 'monitor' },
  { id: 'viagem', nome: 'Viagem', cor: '#3f8f86', icone: 'mala' },
  { id: 'estudo', nome: 'Estudo', cor: '#8a7a3b', icone: 'estudo' },
  { id: 'pet', nome: 'Pet', cor: '#9a7050', icone: 'pet' },
  { id: 'compras', nome: 'Compras', cor: '#c99a3b', icone: 'brilho' },
  { id: 'outros', nome: 'Outros', cor: '#7d7d74', icone: 'estrela' },
];

/** "1.234,5" → 123450. Devolve 0 quando não há um valor. */
export function lerValor(texto: string): number {
  const limpo = texto.replace(/[^\d,.]/g, '');
  // Com vírgula, o ponto é de milhar; sem ela, um ponto seguido de 1 ou 2 algarismos é o decimal.
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : /\.\d{1,2}$/.test(limpo) ? limpo : limpo.replace(/\./g, '');
  return Math.round(Number(normal) * 100) || 0;
}

export const escreverValor = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** AAAA-MM andando tantos meses para a frente ou para trás. */
export function somarMeses(mes: string, passo: number): string {
  const d = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + passo, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const mesesEntre = (de: string, ate: string) => (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7));

export interface Parcela {
  valor: number;
  numero: number;
  de: number;
  /** A posição entre as parcelas guardadas, a partir de 0. */
  posicao: number;
  mes: string;
  antecipada?: boolean;
}

/** Todas as parcelas do gasto, cada uma no mês em que cai. Os centavos que sobram ficam na primeira. */
export function parcelas(g: Gasto): Parcela[] {
  const quantas = g.forma === 'credito' ? Math.max(1, g.parcelas ?? 1) : 1;
  const base = Math.floor(g.valor / quantas);
  const antes = (g.parcelaInicial ?? 1) - 1;
  const inicio = g.fatura ?? g.data.slice(0, 7);
  return Array.from({ length: quantas }, (_, n) => {
    const adiantada = g.antecipadas?.[n];
    return { valor: n === 0 ? g.valor - base * (quantas - 1) : base, numero: n + 1 + antes, de: g.totalParcelas ?? quantas + antes, posicao: n, mes: adiantada ?? somarMeses(inicio, n), ...(adiantada && { antecipada: true }) };
  });
}

/** Quanto deste gasto cai no mês, e qual parcela é (a primeira, se houver mais de uma). */
export function parcelaNoMes(g: Gasto, mes: string): { valor: number; numero: number; de: number } | undefined {
  const p = parcelas(g).find((x) => x.mes === mes);
  return p && { valor: p.valor, numero: p.numero, de: p.de };
}

export interface Lancamento extends Gasto {
  id: string;
  /** O que cai neste mês. */
  noMes: number;
  numero: number;
  de: number;
  antecipada?: boolean;
}

export function lancamentosDoMes(gastos: { id: string; dados: Gasto }[], mes: string): Lancamento[] {
  return gastos
    .flatMap(({ id, dados }) => parcelas(dados).filter((p) => p.mes === mes).map((p) => ({ ...dados, id, noMes: p.valor, numero: p.numero, de: p.de, antecipada: p.antecipada })))
    .sort((a, b) => b.data.localeCompare(a.data));
}

/** O que é gasto da própria pessoa: nem de outra, nem da empresa. */
export const ehMeu = (l: Gasto) => !l.pessoa && !l.empresa;

export const somar = (lista: Lancamento[]) => lista.reduce((t, l) => t + l.noMes, 0);

/** Totais por área, cartão ou pessoa, do maior para o menor. */
export function totaisPor(lista: Lancamento[], chave: (l: Lancamento) => string): [string, number][] {
  const contas = new Map<string, number>();
  for (const l of lista) contas.set(chave(l), (contas.get(chave(l)) ?? 0) + l.noMes);
  return [...contas].sort((a, b) => b[1] - a[1]);
}

export const escreverDolar = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'USD' });

/** Como `lerValor`, mas aceita o sinal de menos (desconto numa invoice). */
export const lerComSinal = (texto: string) => (texto.trim().startsWith('-') ? -lerValor(texto) : lerValor(texto));

export interface Entrada {
  tipo: 'diaria' | 'invoice' | 'extra';
  /** AAAA-MM-DD: o dia trabalhado, o dia em que a invoice foi enviada ou o dia em que o dinheiro entrou. */
  data: string;
  /** Em reais. Numa invoice, só depois de receber. */
  valor?: number;
  nome?: string;
  /** O que compõe a invoice, em centavos de dólar. */
  itens?: { nome: string; dolares: number }[];
  recebidoEm?: string;
  icone?: NomeIcone;
  area?: string;
}

export const dolaresDa = (e: Entrada) => (e.itens ?? []).reduce((t, i) => t + i.dolares, 0);

/** Tudo o que se repete todo mês: salário fixo, contas fixas e assinaturas. */
export interface Recorrente {
  tipo: 'entrada' | 'fixo' | 'assinatura';
  nome: string;
  valor: number;
  dia: number;
  /** AAAA-MM */
  desde: string;
  /** Último mês em que vale; sem ele, continua. */
  ate?: string;
  /** Quanto foi pago (ou recebido) em cada mês marcado. */
  pagos?: Record<string, number>;
  forma?: Forma;
  cartao?: string;
  area?: string;
  /** Logo ou foto, como data URL pequena. */
  imagem?: string;
  /** Usado quando não há imagem. */
  icone?: NomeIcone;
  /** Conta sozinha quando chega o dia, sem precisar marcar. */
  automatica?: boolean;
  /** Como o nome aparece nos gastos, para não contar a mesma cobrança duas vezes. */
  chave?: string;
  /** Conta dividida: `valor` é o total e a pessoa paga metade. */
  metade?: boolean;
}

/** O que sai do bolso dela: o total, ou a metade quando a conta é dividida. */
export const minhaParte = (r: Recorrente) => (r.metade ? Math.round(r.valor / 2) : r.valor);

/** O nome sem acento, número nem pontuação, para comparar cobranças. */
export const chaveDeCobranca = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

/** O gasto anotado que já é a cobrança desta assinatura no mês (veio na fatura, por exemplo). */
export function cobrancaAnotada(r: Recorrente, mes: string, gastos: { dados: Gasto }[]): number | undefined {
  if (!r.chave || r.chave.length < 3) return undefined;
  for (const { dados: g } of gastos) {
    const parcela = parcelas(g).find((p) => p.mes === mes);
    const texto = chaveDeCobranca(`${g.descricao ?? ''} ${g.origem ?? ''}`);
    // Nome curto, como TIM, só vale como palavra inteira: senão “último” contaria.
    if (parcela && (r.chave.length > 4 ? texto : ` ${texto} `).includes(r.chave.length > 4 ? r.chave : ` ${r.chave} `)) return parcela.valor;
  }
  return undefined;
}

export const valeNoMes = (r: Recorrente, mes: string) => mes >= r.desde && (!r.ate || mes <= r.ate);

/** O dia do vencimento dentro do mês, sem passar do último. */
export function diaNoMes(mes: string, dia: number): string {
  const ultimo = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0).getDate();
  return `${mes}-${String(Math.min(Math.max(dia, 1), ultimo)).padStart(2, '0')}`;
}

/**
 * Quanto foi pago ou recebido no mês. A entrada fixa conta sozinha quando chega o dia;
 * marcar zero diz que naquele mês não veio. Conta e assinatura só contam marcadas.
 */
export function valorNoMes(r: Recorrente, mes: string, hoje: string): number {
  const marcado = r.pagos?.[mes];
  if (marcado !== undefined) return marcado;
  return (r.tipo === 'entrada' || r.automatica) && valeNoMes(r, mes) && diaNoMes(mes, r.dia) <= hoje ? minhaParte(r) : 0;
}

/** Antes de mudar o valor de uma entrada fixa, guarda o antigo nos meses que já passaram. */
export function fixarPassado(r: Recorrente, hoje: string): Record<string, number> {
  const pagos = { ...r.pagos };
  for (let m = r.desde; m < hoje.slice(0, 7); m = somarMeses(m, 1)) if (valeNoMes(r, m)) pagos[m] ??= r.valor;
  return pagos;
}

export interface Receita {
  id: string;
  tipo: 'diaria' | 'invoice' | 'mandinga' | 'fixa' | 'extra';
  nome: string;
  data: string;
  valor: number;
  icone?: NomeIcone;
  area?: string;
}

/** O que vem da Mandinga tem aba própria. */
export const ehDaMandinga = (nome: string) => /mandinga/i.test(nome);

/** O que entrou de verdade no mês, do mais novo para o mais antigo. */
export function receitasDoMes(entradas: { id: string; dados: Entrada }[], recorrentes: { id: string; dados: Recorrente }[], mes: string, hoje: string): Receita[] {
  const soltas = entradas.flatMap(({ id, dados: e }): Receita[] => {
    const data = e.tipo === 'invoice' ? e.recebidoEm : e.data;
    if (!e.valor || !data?.startsWith(mes)) return [];
    const nome = e.nome || (e.tipo === 'diaria' ? 'Diária' : e.tipo === 'invoice' ? 'Salário em dólar' : 'Entrada');
    return [{ id, tipo: ehDaMandinga(nome) ? 'mandinga' : e.tipo, nome, data, valor: e.valor, icone: e.icone, area: e.area }];
  });
  const fixas = recorrentes.flatMap(({ id, dados: r }): Receita[] => {
    const valor = valorNoMes(r, mes, hoje);
    return r.tipo === 'entrada' && valor ? [{ id, tipo: ehDaMandinga(r.nome) ? 'mandinga' : 'fixa', nome: r.nome, data: diaNoMes(mes, r.dia), valor, icone: (r.imagem as NomeIcone | undefined) ?? r.icone, area: r.area }] : [];
  });
  return [...soltas, ...fixas].sort((a, b) => b.data.localeCompare(a.data));
}

/** Contas fixas e assinaturas já pagas no mês, no mesmo formato dos gastos. */
export function fixosPagos(recorrentes: { id: string; dados: Recorrente }[], mes: string, gastos: { dados: Gasto }[] = [], hoje = new Date().toLocaleDateString('sv')): Lancamento[] {
  return recorrentes.flatMap(({ id, dados: r }) => {
    if (r.tipo === 'entrada') return [];
    // Se a cobrança já está anotada como gasto, ela não entra de novo.
    const valor = cobrancaAnotada(r, mes, gastos) === undefined ? valorNoMes(r, mes, hoje) : 0;
    if (!valor) return [];
    return [{ id, valor, noMes: valor, numero: 1, de: 1, data: diaNoMes(mes, r.dia), forma: r.forma ?? 'pix', cartao: r.cartao, area: r.area, descricao: r.nome }];
  });
}

const CORES = ['#3b7a8c', '#c4704f', '#7a5aa8', '#6f8f4a', '#c99a3b', '#b84a62', '#4a6a8a', '#8a6b4a'];
/** Cor e ícone de partida para nomes conhecidos que chegam sem eles. */
const CONHECIDOS: Record<string, { cor?: string; icone?: NomeIcone }> = {
  nubank: { cor: '#8a05be' },
  'alimentação': { cor: '#c4704f', icone: 'cafe' },
  assinaturas: { cor: '#4a6a8a', icone: 'repetir' },
};

/** O que veio do questionário só tem nome e ordem. */
export interface Guardado {
  nome?: string;
  ordem?: number;
  cor?: string;
  icone?: NomeIcone;
  oculto?: boolean;
}

/**
 * Junta o que vem de fábrica com o que está gravado. Quem já escolheu a própria lista no
 * questionário fica só com a dela. Completa cor e ícone que faltarem.
 */
export function juntar<T extends Guardado>(padrao: (T & { id: string })[], salvos: { id: string; dados: Guardado }[], comIcone: boolean): { id: string; dados: T }[] {
  const proprios = salvos.some((r) => r.dados.ordem !== undefined);
  const todos = new Map<string, Guardado>(proprios ? [] : padrao.map(({ id, ...dados }) => [id, dados]));
  for (const r of [...salvos].sort((a, b) => (a.dados.ordem ?? 999) - (b.dados.ordem ?? 999))) todos.set(r.id, { ...todos.get(r.id), ...r.dados });
  return [...todos]
    .filter(([, d]) => !d.oculto)
    .map(([id, d], i) => {
      const nome = d.nome ?? 'Sem nome';
      const igual = padrao.find((p) => p.nome?.toLowerCase() === nome.toLowerCase());
      const conhecido = CONHECIDOS[nome.toLowerCase()];
      const icone = comIcone ? { icone: d.icone ?? igual?.icone ?? conhecido?.icone ?? 'estrela' } : {};
      return { id, dados: { ...d, nome, cor: d.cor ?? igual?.cor ?? conhecido?.cor ?? CORES[i % CORES.length], ...icone } as T };
    });
}

export interface Fatura {
  /** O valor que o banco cobrou, em centavos. */
  valor?: number;
  /** AAAA-MM-DD */
  vence?: string;
  paga?: boolean;
  /** Parte paga antes do vencimento. */
  adiantado?: { valor: number; data: string };
  arquivo?: { nome: string; dados: string };
}

/** Uma caixinha (dinheiro separado, com ou sem meta) ou um investimento. */
export interface Reserva {
  tipo: 'caixinha' | 'investimento';
  nome: string;
  cor: string;
  icone?: NomeIcone;
  imagem?: string;
  /** Onde o dinheiro está. */
  onde?: string;
  meta?: number;
  /** AAAA-MM-DD */
  prazo?: string;
  /** Guardar é positivo, tirar é negativo. */
  /** `inicial` é o que já havia ao cadastrar: não conta como guardado no mês. */
  movimentos: { data: string; valor: number; inicial?: boolean; fechamento?: string }[];
  /** Só no investimento: quanto vale agora, informado à mão. */
  atual?: number;
}

export const guardado = (r: Reserva) => r.movimentos.reduce((t, m) => t + m.valor, 0);
/** Quanto a pessoa tem ali hoje. */
export const saldo = (r: Reserva) => r.atual ?? guardado(r);
export const guardadoNoMes = (lista: Reserva[], mes: string) => lista.reduce((t, r) => t + r.movimentos.filter((m) => !m.inicial && m.data.startsWith(mes)).reduce((s, m) => s + m.valor, 0), 0);

/** Quanto guardar por mês para chegar na meta até o prazo, contando o mês atual. */
export function porMes(r: Reserva, hoje: string): number | undefined {
  if (!r.meta || !r.prazo) return undefined;
  const falta = r.meta - saldo(r);
  if (falta <= 0) return undefined;
  return Math.ceil(falta / Math.max(1, mesesEntre(hoje.slice(0, 7), r.prazo.slice(0, 7)) + 1));
}

/** Os blocos da página inicial na ordem escolhida. Um bloco novo entra no fim. */
export function ordenarBlocos(todos: string[], ordem: string[] = [], escondidos: string[] = []): { visiveis: string[]; ocultos: string[] } {
  const lista = [...ordem.filter((id) => todos.includes(id)), ...todos.filter((id) => !ordem.includes(id))];
  return { visiveis: lista.filter((id) => !escondidos.includes(id)), ocultos: lista.filter((id) => escondidos.includes(id)) };
}

/**
 * O que entrou menos o que saiu desde o mês em que o saldo foi informado. O saldo de agora é o
 * informado mais a diferença deste número. Gasto de mês anterior não mexe (fatura antiga importada).
 */
export function movimentado(entradas: { id: string; dados: Entrada }[], recorrentes: { id: string; dados: Recorrente }[], gastos: { dados: Gasto }[], desde: string, hoje: string, reservas: { dados: Reserva }[] = []): number {
  let total = 0;
  for (let mes = desde.slice(0, 7); mes <= hoje.slice(0, 7); mes = somarMeses(mes, 1)) {
    for (const r of receitasDoMes(entradas, recorrentes, mes, hoje)) total += r.valor;
    const marcados = recorrentes.map((r) => ({ id: r.id, dados: { ...r.dados, automatica: false } }));
    total -= somar(fixosPagos(marcados, mes, gastos, hoje));
  }
  const inicio = `${desde.slice(0, 7)}-01`;
  for (const { dados: g } of gastos) if (ehMeu(g) && g.data >= inicio) total -= g.valor;
  // O que vai para a caixinha sai da carteira; o que volta dela, entra.
  for (const { dados: r } of reservas) for (const m of r.movimentos) if (!m.inicial && !m.fechamento && m.data >= inicio) total -= m.valor;
  return total;
}

export interface Pronto {
  descricao: string;
  valor: number;
  /** Veio do que a pessoa já anotou, e dá para tirar da lista. */
  repetido?: boolean;
  /** Conta dividida: o valor já é só a parte dela. */
  metade?: boolean;
  /** Sem ela, fica a que já estava escolhida. */
  forma?: Forma;
  cartao?: string;
  area?: string;
  icone?: NomeIcone;
}

/** O que se repete sempre e já vem pronto para anotar; sem valor, é só digitar. */
const DE_SEMPRE: Pronto[] = [
  { descricao: 'iFood', valor: 0, area: 'comida', icone: 'ifood' },
  { descricao: 'Uber', valor: 0, area: 'transporte', icone: 'uber' },
  { descricao: 'Estacionamento', valor: 1200, area: 'transporte', icone: 'estacionamento' },
  { descricao: 'McDonald’s', valor: 0, area: 'comida', icone: 'mcdonalds' },
  { descricao: 'Steam', valor: 0, area: 'lazer', icone: 'steam' },
  { descricao: 'Renner', valor: 0, area: 'roupas', icone: 'renner' },
  { descricao: 'Mercado Livre', valor: 0, area: 'compras', icone: 'mercadolivre' },
];

/** Gastos para anotar com um toque: as assinaturas, as contas fixas e o que mais se repete. */
export function prontos(recorrentes: { dados: Recorrente }[], gastos: { dados: Gasto }[], limite = 12, ocultos: string[] = []): { assinaturas: Pronto[]; contas: Pronto[]; outros: Pronto[] } {
  const ativos = recorrentes.filter((r) => r.dados.tipo !== 'entrada' && !r.dados.ate);
  const doTipo = (tipo: Recorrente['tipo']): Pronto[] => ativos.filter((r) => r.dados.tipo === tipo).sort((a, b) => a.dados.dia - b.dados.dia)
    .map(({ dados: r }) => ({ descricao: r.nome, valor: minhaParte(r), metade: r.metade, forma: r.forma ?? ('pix' as Forma), cartao: r.cartao, area: r.area, icone: r.icone }));
  const achados = new Map<string, Pronto & { vezes: number; data: string }>();
  for (const { dados: g } of gastos) {
    const chave = chaveDeCobranca(g.descricao ?? '');
    if (!chave || !ehMeu(g) || g.area === 'assinaturas') continue;
    const antes = achados.get(chave);
    const novo = !antes || g.data >= antes.data ? { descricao: g.descricao!, valor: g.valor, forma: g.forma, cartao: g.cartao, area: g.area, icone: g.icone, data: g.data } : antes;
    achados.set(chave, { ...novo, vezes: (antes?.vezes ?? 0) + 1 });
  }
  // Os de sempre ficam com o valor de fábrica e o jeito de pagar da última vez.
  const deSempre = DE_SEMPRE.map((p) => {
    const antes = achados.get(chaveDeCobranca(p.descricao));
    return { ...p, forma: antes?.forma, cartao: antes?.cartao };
  });
  const jaTem = new Set([...ativos.map((r) => chaveDeCobranca(r.dados.nome)), ...DE_SEMPRE.map((p) => chaveDeCobranca(p.descricao))]);
  const repetidos = [...achados].filter(([chave, g]) => g.vezes > 1 && !jaTem.has(chave) && !ocultos.some((o) => chave.includes(chaveDeCobranca(o)))).map(([, g]) => g).sort((a, b) => b.vezes - a.vezes || b.data.localeCompare(a.data));
  return {
    assinaturas: doTipo('assinatura'),
    contas: doTipo('fixo'),
    outros: [...deSempre, ...repetidos.map(({ vezes: _, data: __, ...p }) => ({ ...p, repetido: true }))].slice(0, limite),
  };
}
