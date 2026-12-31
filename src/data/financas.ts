import { iconeGenerico, marcaDe, sugerirIcone, type NomeIcone } from '../components/Icone/catalogo';
// Leitura e gravação das finanças. O que vem de fábrica aparece sem ser gravado; só o que mudar é guardado.
import { apagar, listar, obter, salvar } from './armazem';
import { AREAS_PADRAO, chaveDeCobranca, ehMeu, movimentado, somarMeses, cobrancaAnotada, escreverDolar, escreverValor, juntar, type Area, type CartaoBanco, type Entrada, type Fatura, type Gasto, type Loja, type Recorrente, type Reserva } from './financasModelo';
import { areaDaLoja, chaveDaLoja } from './faturaBB';
import { dataLocal } from './modelos';

/** Cartões e diária de quem usa este aparelho, num arquivo que não vai para o repositório. */
const inicial = Object.values(import.meta.glob<{ default: { cartoes?: (CartaoBanco & { id: string })[]; diaria?: number; apagarFixas?: string[] } }>('./financas-inicial.local.json', { eager: true }))[0]?.default ?? {};

export const cartoes = () => juntar<CartaoBanco>(inicial.cartoes ?? [], listar('cartoes'), false);
export const areas = () => juntar<Area>(AREAS_PADRAO, listar('areas'), true);

/** Para dar nome ao que já foi anotado, mesmo que não apareça mais nas listas. */
export const nomesDasAreas = () => new Map([...AREAS_PADRAO, ...areas().map((a) => ({ id: a.id, ...a.dados }))].map((a) => [a.id, a]));
export const nomesDosCartoes = () => new Map([...(inicial.cartoes ?? []), ...cartoes().map((c) => ({ id: c.id, ...c.dados }))].map((c) => [c.id, c]));
export const gastos = () => listar<Gasto>('gastos');

export const salvarGasto = (id: string, g: Gasto) => salvar('gastos', id, g);
export const apagarGasto = (id: string) => apagar('gastos', id);
export const salvarCartao = (id: string, c: CartaoBanco) => salvar('cartoes', id, c);
export const salvarArea = (id: string, a: Area) => salvar('areas', id, a);

export interface Ajustes {
  tetoCredito?: number;
  /** Débito, Pix e dinheiro juntos. */
  tetoDebito?: number;
  ocultar?: boolean;
  /** A ordem dos blocos da página inicial e os que ficam escondidos. */
  blocos?: string[];
  /** O dinheiro em conta informado pela pessoa; `base` é o que já tinha entrado e saído até ali. */
  saldo?: { valor: number; data: string; base: number; versao?: number };
  caixinhasArrumadas?: boolean | number;
  /** AAAA-MM do primeiro mês com informação completa: os relatórios começam nele. */
  relatoriosDesde?: string;
  /** O último mês cuja sobra já foi lançada a partir do arquivo local. */
  sobraLancada?: string;
  /** Quanto a pessoa disse que sobrou em cada mês já fechado: vale mais que a conta do app. */
  sobrasDoMes?: Record<string, number>;
  /** O último total da reserva informado pelo arquivo local. */
  reservaAcertada?: number;
  /** As últimas assinaturas lidas do arquivo local. */
  assinaturasLancadas?: string;
  /** Gastos já usados que a pessoa tirou dos prontos. */
  prontosOcultos?: string[];
  /** As esfirras anotadas antes de o ícone existir já ganharam o delas. */
  esfirras?: boolean;
  /** Só para desfazer o antigo “fechar mês”. */
  fechados?: Record<string, number>;
  /** As cobranças de assinatura já anotadas viraram cadastro. */
  assinaturasJuntadas?: boolean | number;
  blocosOcultos?: string[];
  /** Valor de uma diária, em centavos. */
  diaria?: number;
  /** Como se chama e que ícone tem o salário que chega em dólar. */
  salarioDolar?: { nome?: string; icone?: NomeIcone };
  /** Os logos já foram postos no que foi anotado antes de existirem. */
  marcas?: boolean;
  /** As áreas novas já foram criadas e os gastos sem área, separados. */
  organizado?: boolean;
  /** Qual versão das regras de reconhecimento já passou pelo que estava salvo. */
  reconhecido?: number;
  limpeza?: boolean;
  repassesAcertados?: boolean;
  extratoCarregado?: string;
}
export const ajustes = () => obter<Ajustes>('config', 'financas') ?? {};
export const ajustar = (mudanca: Partial<Ajustes>) => salvar('config', 'financas', { ...ajustes(), ...mudanca });

export const salarioDolar = () => ({ nome: 'Salário BA', icone: 'dinheiro' as NomeIcone, ...ajustes().salarioDolar });
/** Invoices sem nome próprio, ou com o nome automático, mostram o nome do salário. */
export const nomeDaInvoice = (nome?: string) => (!nome || /^invoice\b/i.test(nome) ? salarioDolar().nome : nome);

/** Troca o ícone comum pelo logo no que já estava anotado. Um ícone escolhido à mão fica. */
export function vestirMarcas() {
  if (ajustes().marcas) return;
  const vestir = <T extends { icone?: NomeIcone }>(colecao: string, nomeDe: (d: T, id: string) => string) => {
    for (const { id, dados } of listar<T>(colecao)) {
      const nome = nomeDe(dados, id);
      const marca = marcaDe(nome);
      if (marca && (!dados.icone || dados.icone === iconeGenerico(nome))) void salvar(colecao, id, { ...dados, icone: marca });
    }
  };
  vestir<Gasto>('gastos', (g) => g.origem ?? g.descricao ?? '');
  vestir<Recorrente>('recorrentes', (r) => r.nome);
  vestir<Loja>('lojas', (l, id) => l.nome ?? id);
  vestir<Loja>('contatos', (l, id) => l.nome ?? id);
  void ajustar({ marcas: true });
}

/**
 * Uma vez só: cria as áreas novas para quem tem lista própria e separa pelo nome o que estava
 * sem área, ou solto em Compras e Outros. O que a pessoa escolheu em outras áreas fica.
 */
export function organizarAreas() {
  // Sem gastos ainda pode ser só o aparelho que não sincronizou.
  if (ajustes().organizado || !gastos().length) return;
  const salvas = listar<Area & { ordem?: number }>('areas');
  if (salvas.some((a) => a.dados.ordem !== undefined)) {
    AREAS_PADRAO.forEach(({ id, ...area }, n) => {
      if (!['assinaturas', 'roupas', 'beleza', 'tecnologia', 'viagem'].includes(id) || salvas.some((a) => a.id === id) || areaDaLoja(area.nome === 'Setup e tecnologia' ? 'setup' : area.nome, areas())) return;
      void salvar('areas', id, { ...area, ordem: 500 + n });
    });
  }
  const lista = areas();
  const soltas = lista.filter((a) => a.id === 'compras' || a.id === 'outros' || /^(compras|outros)$/i.test(a.dados.nome)).map((a) => a.id);
  for (const { id, dados: g } of gastos()) {
    if (g.area && !soltas.includes(g.area)) continue;
    const area = areaDaLoja(`${g.descricao ?? ''} ${g.origem ?? ''}`, lista);
    if (area && area !== g.area) void salvarGasto(id, { ...g, area });
  }
  void ajustar({ organizado: true });
}

const REGRAS = 2;
/**
 * Passa as regras novas pelo que já estava salvo, uma vez: ícone e área do que o nome deixa claro
 * são trocados, mesmo que já houvesse outros. Foto enviada pela pessoa fica.
 */
export function reconhecerGastos() {
  if ((ajustes().reconhecido ?? 0) >= REGRAS || !gastos().length) return;
  const lista = areas();
  const rever = <T extends { icone?: NomeIcone; area?: string }>(colecao: string, id: string, d: T, nome: string, comArea = true) => {
    const icone = d.icone?.startsWith('data:') ? d.icone : (sugerirIcone(nome) ?? d.icone);
    const area = comArea ? (areaDaLoja(nome, lista) ?? d.area) : d.area;
    if (icone !== d.icone || area !== d.area) void salvar(colecao, id, { ...d, icone, area });
  };
  for (const { id, dados: g } of gastos()) rever('gastos', id, g, `${g.descricao ?? ''} ${g.origem ?? ''}`);
  for (const { id, dados: l } of listar<Loja>('lojas')) rever('lojas', id, l, `${l.nome ?? ''} ${id}`);
  for (const { id, dados: r } of recorrentes()) if (!r.imagem) rever('recorrentes', id, r, r.nome, r.tipo !== 'entrada');
  void ajustar({ reconhecido: REGRAS });
}

// Serviços que se pagam todo mês, reconhecidos pelo nome mesmo quando estão em outra área.
const SERVICOS = /paramount|claude|anthropic|google|youtube|netflix|spotify|disney|\bhbo\b|\bmax\b|prime ?video|amazon ?prime|kindle unlimited|globoplay|icloud|apple com|chat ?gpt|openai|canva|crunchyroll|deezer|telecine|discord|dropbox|adobe|microsoft|xbox|playstation plus/i;
const VERSAO = 3;

/** As cobranças de assinatura já anotadas passam para a lista de assinaturas. Roda uma vez a cada versão. */
export function juntarAssinaturas() {
  if (ajustes().assinaturasJuntadas === VERSAO || !gastos().length) return;
  const hoje = dataLocal().slice(0, 7);
  const feitas = new Set(recorrentes().map((r) => r.dados.chave ?? chaveDeCobranca(r.dados.nome)));
  const novas = gastos().filter((g) => (g.dados.area === 'assinaturas' || SERVICOS.test(`${g.dados.descricao ?? ''} ${g.dados.origem ?? ''}`)) && ehMeu(g.dados) && !g.dados.parcelas).sort((a, b) => b.dados.data.localeCompare(a.dados.data));
  for (const { dados: g } of novas) {
    const nome = (g.descricao || g.origem || '').slice(0, 40);
    const chave = chaveDeCobranca(nome);
    if (chave.length < 3 || [...feitas].some((f) => f.includes(chave) || chave.includes(f))) continue;
    feitas.add(chave);
    const mes = g.fatura ?? g.data.slice(0, 7);
    void salvarRecorrente(`assinatura-${chave}`, { tipo: 'assinatura', nome, chave, valor: g.valor, dia: Number(g.data.slice(8)), desde: mes >= hoje ? mes : somarMeses(hoje, 1), forma: g.forma, cartao: g.cartao, area: g.area, icone: g.icone, automatica: true });
  }
  void ajustar({ assinaturasJuntadas: VERSAO });
}

/** Limpeza pedida uma vez, listada no arquivo local. A foto do que sai vira a do salário em dólar. */
export function apagarFixasPedidas() {
  for (const { id, dados } of recorrentes()) {
    if (dados.tipo !== 'entrada' || !inicial.apagarFixas?.includes(dados.nome) || ajustes().limpeza) continue;
    const salario = ajustes().salarioDolar;
    if (dados.imagem && !salario?.icone) void ajustar({ salarioDolar: { ...salario, icone: dados.imagem as NomeIcone } });
    void apagarRecorrente(id);
    void ajustar({ limpeza: true });
  }
}

/** Pix anotado como gasto para quem só manda dinheiro dos outros vira repasse. Roda uma vez. */
export function acertarRepasses() {
  if (ajustes().repassesAcertados) return;
  const quem = new Set(repasses().filter((r) => r.dados.valor > 0).map((r) => r.dados.nome.toLowerCase()));
  if (!quem.size) return;
  for (const { id, dados: g } of gastos()) {
    if (g.forma !== 'pix' || !g.origem || !quem.has(g.origem.toLowerCase())) continue;
    void salvarRepasse(`de-${id}`, { data: g.data, valor: -g.valor, nome: g.origem, pessoa: g.pessoa });
    void apagarGasto(id);
  }
  void ajustar({ repassesAcertados: true });
}

export const valorDaDiaria = () => ajustes().diaria ?? inicial.diaria;

export const entradas = () => listar<Entrada>('entradas');
export const salvarEntrada = (id: string, e: Entrada) => salvar('entradas', id, e);
export const apagarEntrada = (id: string) => apagar('entradas', id);
export const recorrentes = () => listar<Recorrente>('recorrentes');
export const salvarRecorrente = (id: string, r: Recorrente) => salvar('recorrentes', id, r);
export const apagarRecorrente = (id: string) => apagar('recorrentes', id);

/** Com os valores escondidos, ninguém lê por cima do ombro. */
export const dinheiro = (centavos: number) => (ajustes().ocultar ? 'R$ ••••' : escreverValor(centavos));
export const dolar = (centavos: number) => (ajustes().ocultar ? 'US$ ••••' : escreverDolar(centavos));

export const fatura = (cartao: string, mes: string) => obter<Fatura>('faturas', `${cartao}_${mes}`) ?? {};
export const salvarFatura = (cartao: string, mes: string, f: Fatura) => salvar('faturas', `${cartao}_${mes}`, f);
export const reservas = () => listar<Reserva>('reservas');
export const salvarReserva = (id: string, r: Reserva) => salvar('reservas', id, r);
export const apagarReserva = (id: string) => apagar('reservas', id);

/** O escolhido da outra vez para uma loja parecida. */
export function lojaLembrada(origem: string): Loja | undefined {
  const chave = chaveDaLoja(origem);
  const salva = obter<Loja>('lojas', chave);
  if (salva) return salva;
  const antes = gastos().filter((g) => g.dados.origem && chaveDaLoja(g.dados.origem) === chave).at(-1)?.dados;
  return antes && { nome: antes.descricao, icone: antes.icone, area: antes.area, pessoa: antes.pessoa };
}
export const lembrarLoja = (origem: string, loja: Loja) => salvar('lojas', chaveDaLoja(origem), loja);

/** Leva nome, ícone e área para as outras compras da mesma loja. Quem gastou fica como estava. */
export function repetirNasCompras(origem: string, menos: string, { nome, icone, area }: Loja) {
  const chave = chaveDaLoja(origem);
  for (const g of gastos()) {
    if (g.id !== menos && g.dados.origem && chaveDaLoja(g.dados.origem) === chave) void salvarGasto(g.id, { ...g.dados, descricao: nome, icone, area });
  }
}

/** Dinheiro que só passou pela conta: positivo entrou, negativo saiu. */
export interface Repasse {
  data: string;
  valor: number;
  nome: string;
  pessoa?: string;
}
export const repasses = () => listar<Repasse>('repasses');
export const salvarRepasse = (id: string, r: Repasse) => salvar('repasses', id, r);
export const apagarRepasse = (id: string) => apagar('repasses', id);

const VERSAO_SALDO = 2;

/** `antesDe` deixa de fora o que foi anotado depois daquele instante. */
function informar(valor: number, data: string, antesDe?: string) {
  const anotados = gastos().filter((g) => !antesDe || g.atualizado_em <= antesDe);
  void ajustar({ saldo: { versao: VERSAO_SALDO, valor, data, base: movimentado(entradas(), recorrentes(), anotados, data, dataLocal(), reservas()) }, fechados: undefined });
}

export const informarSaldo = (valor: number) => informar(valor, dataLocal());

/** Quanto a pessoa tem agora: o que informou, mais o que entrou e menos o que saiu depois. */
export function saldoNaConta(): number | undefined {
  const { saldo } = ajustes();
  return saldo && saldo.valor + movimentado(entradas(), recorrentes(), gastos(), saldo.data, dataLocal(), reservas()) - saldo.base;
}

/** O valor que tinha ido para a reserva ao fechar o mês volta a ser o dinheiro em conta. */
export function desfazerFechamento() {
  const [mes, valor] = Object.entries(ajustes().fechados ?? {}).at(-1) ?? [];
  if (!mes || valor === undefined) return;
  const reserva = reservas().find((r) => r.dados.movimentos.some((m) => m.fechamento === mes));
  const fechamento = reserva?.dados.movimentos.find((m) => m.fechamento === mes);
  informar(valor, fechamento?.data ?? dataLocal(), reserva?.atualizado_em);
  if (!reserva) return;
  const movimentos = reserva.dados.movimentos.filter((m) => !m.fechamento);
  if (movimentos.length === 0) void apagarReserva(reserva.id);
  else void salvarReserva(reserva.id, { ...reserva.dados, movimentos, ...(reserva.dados.atual !== undefined && { atual: reserva.dados.atual - valor }) });
}

/** Arrumação pedida uma vez: sai a caixinha com o nome do banco e ficam as duas que existem nele. */
export function arrumarCaixinhas() {
  if (ajustes().caixinhasArrumadas === 2 || !gastos().length) return;
  // Tirar a caixinha não pode mudar o dinheiro em conta.
  const antes = ajustes().saldo?.versao === VERSAO_SALDO ? saldoNaConta() : undefined;
  for (const { id, dados } of reservas()) if (/nubank/i.test(dados.nome)) void apagarReserva(id);
  for (const [nome, cor, onde] of [['Reserva', '#00b894', 'No Nubank'], ['Banco do Brasil', '#f2a600', 'No Nubank, para pagar a fatura']] as const) {
    const atual = reservas().find((r) => r.dados.nome.toLowerCase() === nome.toLowerCase());
    void salvarReserva(atual?.id ?? nome.toLowerCase().replace(/ /g, '-'), { ...(atual?.dados ?? { tipo: 'caixinha', nome, cor, movimentos: [] }), onde });
  }
  void ajustar({ caixinhasArrumadas: 2 });
  if (antes !== undefined) informarSaldo(antes);
}

/**
 * Conserto pedido: o saldo volta ao valor que ela informou, e as assinaturas criadas de gastos
 * antigos param de contar neste mês. Roda uma vez.
 */
export function consertarSaldo() {
  const { saldo } = ajustes();
  if (!saldo || saldo.versao === VERSAO_SALDO || !gastos().length) return;
  const hoje = dataLocal().slice(0, 7);
  for (const { id, dados: r } of recorrentes()) {
    if (id.startsWith('assinatura-') && r.desde === hoje && !r.pagos?.[hoje] && cobrancaAnotada(r, hoje, gastos()) === undefined) void salvarRecorrente(id, { ...r, desde: somarMeses(hoje, 1) });
  }
  informar(saldo.valor, saldo.data);
}

/** Dá o ícone de esfirra ao que já estava anotado. Uma foto escolhida à mão fica. */
export function vestirEsfirras() {
  if (ajustes().esfirras || !gastos().length) return;
  for (const { id, dados: g } of gastos()) if (/esfi(r|h)a/i.test(`${g.descricao ?? ''} ${g.origem ?? ''}`) && !g.icone?.startsWith('data:')) void salvarGasto(id, { ...g, icone: 'esfirra' });
  void ajustar({ esfirras: true });
}

/** Guarda em que mês a pessoa começou a anotar, para os relatórios não mostrarem meses vazios. */
export function marcarComeco() {
  if (ajustes().relatoriosDesde || !gastos().length) return;
  void ajustar({ relatoriosDesde: (ajustes().saldo?.data ?? dataLocal()).slice(0, 7) });
}
