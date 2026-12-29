// Contas do relatório de músicas, a partir do histórico que o app guardou.
export interface Ouvida {
  em: string;
  titulo: string;
  artista: string;
  duracao: number;
}

export interface Contagem {
  nome: string;
  vezes: number;
}

export function maisRepetidas(nomes: string[], quantas = 5): Contagem[] {
  const contas = new Map<string, number>();
  for (const nome of nomes) contas.set(nome, (contas.get(nome) ?? 0) + 1);
  return [...contas]
    .map(([nome, vezes]) => ({ nome, vezes }))
    .sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, 'pt-BR'))
    .slice(0, quantas);
}

/** Aproximado: o Spotify não diz quanto de cada música foi ouvido. */
export const minutos = (lista: Ouvida[]) => Math.round(lista.reduce((t, m) => t + m.duracao, 0) / 60000);

/** Agrupa por mês no horário do aparelho, do mais recente para o mais antigo. */
export function porMes<T extends Ouvida>(lista: T[]): { mes: string; ouvidas: T[] }[] {
  const meses = new Map<string, T[]>();
  for (const m of lista) {
    const d = new Date(m.em);
    const mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    meses.set(mes, [...(meses.get(mes) ?? []), m]);
  }
  return [...meses].sort(([a], [b]) => b.localeCompare(a)).map(([mes, ouvidas]) => ({ mes, ouvidas }));
}
