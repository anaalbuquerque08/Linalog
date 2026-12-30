import type { IdSecao } from '../app/secoes';
import { apagar, listar, obter, salvar } from './armazem';

export interface Perfil {
  concluido: boolean;
  nome: string;
  acompanhar: IdSecao[];
  empresas: [string, string];
  /** Integrações que a pessoa quer conectar quando a etapa de cada uma chegar. */
  integracoes: string[];
}

export interface Item {
  nome: string;
  ordem: number;
}

export type ColecaoLista = 'cartoes' | 'areas' | 'habitos';

export const lerPerfil = () => obter<Perfil>('config', 'perfil');

export const listarItens = (colecao: ColecaoLista) =>
  listar<Item & { oculto?: boolean }>(colecao)
    .filter((r) => !r.dados.oculto)
    .sort((a, b) => a.dados.ordem - b.dados.ordem)
    .map((r) => ({ id: r.id, nome: r.dados.nome }));

/** Deixa a coleção igual à lista dada, gravando só o que mudou. */
export async function salvarItens(colecao: ColecaoLista, itens: { id: string; nome: string }[]) {
  // Os escondidos nas Finanças não aparecem na lista, então não podem ser apagados por ela.
  const antes = new Map(listar<Item & { oculto?: boolean }>(colecao).filter((r) => !r.dados.oculto).map((r) => [r.id, r.dados]));
  const gravacoes = itens.map((item, ordem) => {
    const atual = antes.get(item.id);
    antes.delete(item.id);
    return atual?.nome === item.nome && atual.ordem === ordem
      ? undefined
      : salvar(colecao, item.id, { ...atual, nome: item.nome, ordem });
  });
  await Promise.all([...gravacoes, ...[...antes.keys()].map((id) => apagar(colecao, id))]);
}

// ---------- água ----------
export const META_GARRAFAS = 5;
export const ML_POR_GARRAFA = 500;

/** Data local no formato AAAA-MM-DD. */
export function dataLocal(d = new Date()): string {
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

// Cada garrafa é um registro: somas feitas em aparelhos diferentes não se sobrescrevem.
export const garrafasDoDia = (dia: string) =>
  listar<{ dia: string }>('agua')
    .filter((r) => r.dados.dia === dia)
    .sort((a, b) => a.atualizado_em.localeCompare(b.atualizado_em));

export const somarGarrafa = (dia: string) => salvar('agua', crypto.randomUUID(), { dia });

export function desfazerGarrafa(dia: string) {
  const ultima = garrafasDoDia(dia).at(-1);
  if (ultima) void apagar('agua', ultima.id);
}
