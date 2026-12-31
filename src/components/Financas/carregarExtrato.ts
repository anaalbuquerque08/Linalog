// Só no computador dela: um extrato já lido, num arquivo local, entra no app uma vez.
import { ajustar, ajustes, apagarRecorrente, cartoes, fatura, informarSaldo, recorrentes, reservas, salvarCartao, salvarFatura, salvarRecorrente, salvarReserva, saldoNaConta } from '../../data/financas';
import { chaveDeCobranca, diaNoMes, guardado, somarMeses, type Forma } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import type { Movimento } from '../../data/extratoNubank';
import type { NomeIcone } from '../Icone/catalogo';
import { montar, salvarExtrato } from './importarExtrato';

interface Arquivo {
  saldos: { inicial: number; final: number; data: string };
  movimentos: Movimento[];
}

/** Buscado, e não importado, para nunca entrar no pacote publicado. */
async function ler(): Promise<Arquivo | undefined> {
  if (!import.meta.env.DEV) return;
  try {
    const resposta = await fetch('/faturas/extrato-nubank.json');
    return (await resposta.json()) as Arquivo;
  } catch {
    // Sem o arquivo, o servidor devolve a própria página: não há o que carregar.
  }
}

export async function carregarExtratoLocal() {
  const arquivo = await ler();
  if (!arquivo || ajustes().extratoCarregado === arquivo.saldos.data) return;
  // Marcado antes de gravar, para não entrar duas vezes.
  void ajustar({ extratoCarregado: arquivo.saldos.data });
  const nubank = cartoes().find((c) => c.dados.nome.toLowerCase().includes('nubank'));
  const id = nubank?.id ?? 'nubank';
  if (!nubank) void salvarCartao(id, { nome: 'Nubank', cor: '#8a05be', soDebito: true });

  const { saldos, movimentos } = arquivo;
  const soma = (entrada: boolean) => movimentos.filter((m) => m.entrada === entrada).reduce((t, m) => t + m.valor, 0);
  const dados = cartoes().find((c) => c.id === id)?.dados;
  if (dados) void salvarCartao(id, { ...dados, soDebito: true, extratos: { ...dados.extratos, [saldos.data.slice(0, 7)]: { ...saldos, entrou: soma(true), saiu: soma(false) } } });
  salvarExtrato(id, montar(movimentos));
}

/**
 * Só no computador dela: a sobra de um mês e o dinheiro em conta, escritos num arquivo local.
 * Cada versão do arquivo vale uma vez; se o valor mudar, o lançamento do mês é trocado.
 */
export async function lancarSobraLocal() {
  if (!import.meta.env.DEV) return;
  let sobra: { mes: string; valor: number; conta?: number; reserva?: number; vez?: number };
  try {
    sobra = await (await fetch('/faturas/sobra-do-mes.json')).json();
  } catch {
    return;
  }
  const { mes, valor, conta, reserva, vez } = sobra;
  lancar(mes, valor, conta, vez);
  if (reserva !== undefined) acertarReserva(reserva);
}

/** `vez` sobe quando é preciso voltar o dinheiro em conta ao mesmo valor. */
function lancar(mes: string, valor: number, conta?: number, vez?: number) {
  const versao = `${mes}:${valor}:${conta ?? ''}${vez ? `:${vez}` : ''}`;
  const caixinhas = reservas();
  const destino = caixinhas.find((r) => r.dados.movimentos.some((m) => m.fechamento === mes)) ?? caixinhas.find((r) => /^reserva/i.test(r.dados.nome));
  if (!destino || ajustes().sobraLancada === versao) return;
  void ajustar({ sobraLancada: versao, ...(conta !== undefined && { sobrasDoMes: { ...ajustes().sobrasDoMes, [mes]: valor + conta } }) });
  const fim = diaNoMes(mes, 31);
  const hoje = dataLocal();
  const { dados } = destino;
  const antigo = dados.movimentos.filter((m) => m.fechamento === mes).reduce((t, m) => t + m.valor, 0);
  const movimentos = [...dados.movimentos.filter((m) => m.fechamento !== mes), { data: fim < hoje ? fim : hoje, valor, fechamento: mes }];
  void salvarReserva(destino.id, { ...dados, movimentos, ...(dados.atual !== undefined && { atual: dados.atual - antigo + valor }) });
  if (conta !== undefined) informarSaldo(conta);
}

/** Só o total que há na reserva: não conta como guardado no mês nem mexe na conta. */
function acertarReserva(total: number) {
  const destino = reservas().find((r) => /^reserva/i.test(r.dados.nome));
  if (!destino || ajustes().reservaAcertada === total) return;
  void ajustar({ reservaAcertada: total });
  const { dados } = destino;
  const diferenca = total - guardado(dados);
  if (diferenca) void salvarReserva(destino.id, { ...dados, movimentos: [...dados.movimentos, { data: dataLocal(), valor: diferenca, inicial: true }], ...(dados.atual !== undefined && { atual: total }) });
}

/** Só no computador dela: o que tirar dos prontos, num arquivo local. */
export async function ocultarProntosLocal() {
  if (!import.meta.env.DEV) return;
  try {
    const pedidos: string[] = await (await fetch('/faturas/prontos.json')).json();
    const atuais = ajustes().prontosOcultos ?? [];
    const novos = pedidos.filter((p) => !atuais.includes(p));
    if (novos.length) void ajustar({ prontosOcultos: [...atuais, ...novos] });
  } catch {
    // Sem o arquivo, não há o que tirar.
  }
}

interface Pedida { tipo?: 'fixo'; nome: string; valor: number; metade?: boolean; dia?: number; forma?: Forma; cartao?: string; icone?: NomeIcone; /** AAAA-MM que já foi pago, e um que ainda não foi. */ pago?: string; naoPago?: string }

/** Só no computador dela: assinaturas e contas ditadas, num arquivo local. Vale uma vez a cada versão. */
export async function lancarAssinaturasLocal() {
  if (!import.meta.env.DEV) return;
  let pedidas: Pedida[];
  try {
    pedidas = await (await fetch('/faturas/assinaturas.json')).json();
  } catch {
    return;
  }
  const versao = JSON.stringify(pedidas);
  if (ajustes().assinaturasLancadas === versao) return;
  void ajustar({ assinaturasLancadas: versao });
  const hoje = dataLocal();
  const mes = hoje.slice(0, 7);
  // Acertar um cadastro não muda o dinheiro que ela informou ter na conta.
  const naConta = saldoNaConta();
  for (const { tipo = 'assinatura', nome, valor, metade, dia, forma, cartao, icone, pago, naoPago } of pedidas) {
    const chave = chaveDeCobranca(nome);
    // A mesma cobrança pode já estar cadastrada com o nome que veio na fatura.
    const [antiga, ...repetidas] = recorrentes().filter((r) => r.dados.tipo !== 'entrada' && !r.dados.ate && chaveDeCobranca(r.dados.nome).split(' ').includes(chave));
    for (const r of repetidas) void apagarRecorrente(r.id);
    const antes = antiga?.dados;
    const vence = dia ?? antes?.dia ?? 5;
    // O que foi marcado como pago pelo valor cheio vira a parte dela.
    const anteriores = metade && antes?.pagos ? Object.fromEntries(Object.entries(antes.pagos).map(([m, v]) => [m, v === valor ? Math.round(valor / 2) : v])) : antes?.pagos;
    const pagos = pago ? { ...anteriores, [pago]: metade ? Math.round(valor / 2) : valor } : anteriores;
    if (naoPago) delete pagos?.[naoPago];
    void salvarRecorrente(antiga?.id ?? `${tipo}-${chave}`, {
      ...antes, tipo, nome: antes && tipo === 'fixo' ? antes.nome : nome, chave: antes?.chave ?? (tipo === 'assinatura' ? chave : undefined), valor, metade, pagos,
      dia: vence, forma: forma ?? antes?.forma, icone: icone ?? antes?.icone,
      automatica: tipo === 'assinatura' || antes?.automatica,
      cartao: cartao ? cartoes().find((c) => c.dados.nome.toLowerCase() === cartao.toLowerCase())?.id : antes?.cartao,
      // A cobrança deste mês que já passou não é inventada.
      desde: pago && !(antes && antes.desde <= pago) ? pago : antes && antes.desde <= mes ? antes.desde : diaNoMes(mes, vence) < hoje ? somarMeses(mes, 1) : mes,
    });
  }
  if (naConta !== undefined) informarSaldo(naConta);
}

/** Só no computador dela: o valor de faturas no banco e o que foi adiantado. Não mexe no saldo. */
export async function marcarFaturasLocal() {
  if (!import.meta.env.DEV) return;
  // `total` é a fatura inteira; sem `valor` e `em`, o mês não tem adiantamento.
  let lidas: { cartao: string; mes?: string; total: number; valor?: number; em?: string; /** Dia em que o cartão vence. */ vence?: number }[];
  try {
    lidas = await (await fetch('/faturas/faturas-pagas.json')).json();
  } catch {
    return;
  }
  for (const { cartao, mes, total, valor, em, vence } of lidas) {
    const achado = cartoes().find((c) => c.dados.nome.toLowerCase().includes(cartao.toLowerCase()));
    if (!achado) continue;
    const { id, dados } = achado;
    if (vence && dados.vence !== vence) void salvarCartao(id, { ...dados, vence });
    if (!mes) continue;
    const atual = fatura(id, mes);
    if (atual.valor === total && atual.adiantado?.valor === valor) continue;
    void salvarFatura(id, mes, { ...atual, valor: total, adiantado: valor && em ? { valor, data: em } : undefined });
  }
}
