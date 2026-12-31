// Monta os grupos de um extrato e grava o que cada um representa.
import { salvar, obter } from '../../data/armazem';
import { areas, cartoes, entradas, gastos, lembrarLoja, lojaLembrada, recorrentes, reservas, salvarCartao, salvarEntrada, salvarGasto, salvarRecorrente, salvarRepasse, salvarReserva, valorDaDiaria } from '../../data/financas';
import { nomeSimples, palpiteDeClasse, type Classe, type Movimento } from '../../data/extratoNubank';
import { areaDaLoja, chaveDaLoja, nomeBonito } from '../../data/faturaBB';
import type { Recorrente } from '../../data/financasModelo';
import type { NomeIcone } from '../Icone/catalogo';
import { sugerirIcone } from '../Icone/catalogo';
import { todasPessoas } from '../Pessoas/Pessoas';

export interface Regra {
  classe: Classe;
  nome?: string;
  area?: string;
  pessoa?: string;
  icone?: NomeIcone;
}

export interface Grupo extends Regra {
  chave: string;
  regra: string;
  entrada: boolean;
  nome: string;
  incluir: boolean;
  lembrada: boolean;
  itens: (Movimento & { id: string })[];
  /** Quantos já estavam no app. */
  repetidos: number;
}

const semAcento = (t: string) => nomeSimples(t).split(' ')[0];
const importados = () => obter<{ chaves: string[] }>('config', 'importados')?.chaves ?? [];
/** A conta fixa que este pagamento parece ser: valor próximo ou mesmo nome. */
const combina = (r: Recorrente, nome: string, valor: number) => nomeSimples(r.nome) === nomeSimples(nome) || Math.abs(r.valor - valor) <= r.valor * 0.05;

export function montar(movimentos: Movimento[]): Grupo[] {
  const diaria = valorDaDiaria();
  const feitos = new Set(importados());
  const vezes = new Map<string, number>();
  const anotados = gastos();
  const dias = new Set(entradas().filter((e) => e.dados.tipo === 'diaria').map((e) => e.dados.data));
  const fixos = recorrentes();
  const usados = new Set<string>();
  const pessoas = todasPessoas();
  const listaAreas = areas();
  const grupos = new Map<string, Grupo>();
  // O que já está em alguma caixinha, para não guardar duas vezes.
  const guardados = reservas().flatMap((r) => r.dados.movimentos.map((v) => `${v.data}|${v.valor}`));

  for (const m of movimentos) {
    const simples = m.tipo === 'Compra no débito' ? chaveDaLoja(m.nome) : nomeSimples(m.nome);
    const base = `${m.data}|${m.entrada ? '+' : '-'}${m.valor}|${simples}`;
    vezes.set(base, (vezes.get(base) ?? 0) + 1);
    const id = `${base}|${vezes.get(base)}`;
    const regraId = `${m.entrada ? 'e' : 's'}:${simples}${m.entrada && m.valor === diaria ? ':diaria' : ''}${/RDB/.test(m.tipo) ? ':rdb' : ''}`;
    const regra = obter<Regra>('contatos', regraId);
    const loja = !m.entrada && m.tipo === 'Compra no débito' ? lojaLembrada(m.nome) : undefined;
    const classe = regra?.classe ?? palpiteDeClasse(m, movimentos, diaria);

    // Já anotado: importado antes, ou digitado à mão com o mesmo dia e valor.
    let repetido = classe !== 'guardar' && feitos.has(id);
    if (classe === 'guardar') {
      const i = guardados.indexOf(`${m.data}|${m.entrada ? -m.valor : m.valor}`);
      if (i >= 0) {
        guardados.splice(i, 1);
        repetido = true;
      }
    }
    if (!repetido && (classe === 'gasto' || classe === 'fixo')) {
      const igual = anotados.find((g) => !usados.has(g.id) && g.dados.data === m.data && g.dados.valor === m.valor && g.dados.forma !== 'credito');
      const pago = fixos.find((r) => r.dados.tipo !== 'entrada' && r.dados.pagos?.[m.data.slice(0, 7)] === m.valor);
      if (igual) usados.add(igual.id);
      repetido = Boolean(igual ?? pago);
    }
    if (!repetido && (classe === 'invoice' || classe === 'extra')) {
      repetido = entradas().some((e) => e.dados.tipo === classe && e.dados.valor === m.valor && (e.dados.recebidoEm ?? e.dados.data) === m.data);
    }
    if (!repetido && classe === 'diaria' && dias.has(m.data)) {
      repetido = true;
      dias.delete(m.data);
    }

    const chave = `${regraId}|${classe}`;
    let grupo = grupos.get(chave);
    if (!grupo) {
      grupo = {
        chave, regra: regraId, entrada: m.entrada, classe,
        nome: regra?.nome ?? loja?.nome ?? (m.tipo === 'Compra no débito' ? nomeBonito(m.nome) : m.nome),
        area: regra?.area ?? loja?.area ?? (m.entrada ? undefined : areaDaLoja(m.nome, listaAreas)),
        icone: regra?.icone ?? loja?.icone ?? sugerirIcone(m.nome),
        pessoa: regra?.pessoa ?? loja?.pessoa ?? (classe === 'repasse' ? pessoas.find((p) => semAcento(p.dados.nome) === semAcento(m.nome))?.id : undefined),
        incluir: true, lembrada: Boolean(regra ?? loja), itens: [], repetidos: 0,
      };
      grupos.set(chave, grupo);
    }
    if (repetido) grupo.repetidos++;
    else grupo.itens.push({ ...m, id });
  }

  const ordem: Classe[] = ['diaria', 'salario', 'invoice', 'extra', 'guardar', 'fixo', 'gasto', 'repasse', 'meu'];
const total = (g: Grupo) => g.itens.reduce((t, i) => t + i.valor, 0);
  return [...grupos.values()].sort((a, b) => ordem.indexOf(a.classe) - ordem.indexOf(b.classe) || total(b) - total(a));
}

const dia = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export function salvarExtrato(cartao: string, grupos: Grupo[]) {
  const novos = grupos.filter((g) => g.itens.length);
  const recorrentesMudados = new Map<string, Recorrente>();
  const fixos = recorrentes();
  const invoicesAbertas = entradas().filter((e) => e.dados.tipo === 'invoice' && !e.dados.valor).sort((a, b) => a.dados.data.localeCompare(b.dados.data));
  const diasMarcados = new Set(entradas().filter((e) => e.dados.tipo === 'diaria').map((e) => e.dados.data));
  const chaves = importados();
  const naCaixinha: { data: string; valor: number }[] = [];

  for (const g of novos) {
    const nome = g.nome.trim() || g.itens[0].nome;
    void salvar('contatos', g.regra, { classe: g.classe, nome: g.nome === g.itens[0].nome ? undefined : nome, area: g.area, pessoa: g.pessoa, icone: g.icone } satisfies Regra);
    if (!g.incluir) continue;
    for (const m of g.itens) {
      chaves.push(m.id);
      const mes = m.data.slice(0, 7);
      if (g.classe === 'gasto') {
        const compra = m.tipo === 'Compra no débito';
        void salvarGasto(crypto.randomUUID(), { valor: m.valor, data: m.data, forma: compra || m.tipo === 'Débito em conta' ? 'debito' : 'pix', cartao, area: g.area, pessoa: g.pessoa, descricao: nome, icone: g.icone, origem: m.nome });
        if (compra) void lembrarLoja(m.nome, { nome, icone: g.icone, area: g.area, pessoa: g.pessoa });
      } else if (g.classe === 'fixo' || g.classe === 'salario') {
        const entrada = g.classe === 'salario';
        const achado = [...recorrentesMudados].find(([, r]) => (r.tipo === 'entrada') === entrada && combina(r, nome, m.valor))
          ?? fixos.filter((r) => (r.dados.tipo === 'entrada') === entrada && combina(r.dados, nome, m.valor)).map((r) => [r.id, r.dados] as [string, Recorrente])[0];
        const [id, r] = achado ?? [crypto.randomUUID(), { tipo: entrada ? 'entrada' : 'fixo', nome, valor: m.valor, dia: Number(m.data.slice(8)), desde: mes, ...(!entrada && { forma: 'pix', cartao, area: g.area }), icone: g.icone } as Recorrente];
        recorrentesMudados.set(id, { ...r, desde: r.desde < mes ? r.desde : mes, pagos: { ...r.pagos, [mes]: m.valor } });
      } else if (g.classe === 'diaria') {
        void salvarEntrada(diasMarcados.has(m.data) ? crypto.randomUUID() : `diaria-${m.data}`, { tipo: 'diaria', data: m.data, valor: m.valor });
        diasMarcados.add(m.data);
      } else if (g.classe === 'invoice') {
        const aberta = invoicesAbertas.shift();
        void salvarEntrada(aberta?.id ?? crypto.randomUUID(), { ...(aberta?.dados ?? { tipo: 'invoice', data: m.data, nome: `Salário recebido em ${dia(m.data)}` }), valor: m.valor, recebidoEm: m.data });
      } else if (g.classe === 'extra') {
        void salvarEntrada(crypto.randomUUID(), { tipo: 'extra', nome, valor: m.valor, data: m.data });
      } else if (g.classe === 'guardar') {
        naCaixinha.push({ data: m.data, valor: m.entrada ? -m.valor : m.valor });
      } else if (g.classe === 'repasse') {
        void salvarRepasse(crypto.randomUUID(), { data: m.data, valor: m.entrada ? m.valor : -m.valor, nome, pessoa: g.pessoa });
      }
    }
  }
  if (naCaixinha.length) {
    const atual = reservas().find((r) => r.dados.tipo === 'caixinha' && /^reserva/i.test(r.dados.nome));
    const caixinha = atual?.dados ?? { tipo: 'caixinha' as const, nome: 'Reserva', cor: '#00b894', onde: 'No Nubank', movimentos: [] };
    void salvarReserva(atual?.id ?? 'reserva', { ...caixinha, movimentos: [...caixinha.movimentos, ...naCaixinha] });
  }
  for (const [id, r] of recorrentesMudados) void salvarRecorrente(id, r);
  void salvar('config', 'importados', { chaves });
  const dados = cartoes().find((c) => c.id === cartao)?.dados;
  if (dados) void salvarCartao(cartao, { ...dados, soDebito: true });
}
