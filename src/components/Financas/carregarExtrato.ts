// Só no computador dela: um extrato já lido, num arquivo local, entra no app uma vez.
import { ajustar, ajustes, cartoes, salvarCartao } from '../../data/financas';
import type { Movimento } from '../../data/extratoNubank';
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
