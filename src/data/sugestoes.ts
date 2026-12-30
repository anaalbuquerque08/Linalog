// O algoritmo das recomendações: sobe o que é próximo de vários títulos de que a pessoa gosta.
import type { Titulo } from './tmdb';

export interface Fonte {
  nome: string;
  /** Quanto a pessoa gosta deste título */
  peso: number;
  parecidos: Titulo[];
}

export interface Sugestao extends Titulo {
  pontos: number;
  /** O título que mais puxou esta sugestão */
  porCausaDe: string;
}

export function juntarSugestoes(fontes: Fonte[], fora: Set<string>, quantas = 20): Sugestao[] {
  const todas = new Map<number, Sugestao & { maior: number }>();
  for (const f of fontes) {
    f.parecidos.forEach((t, posicao) => {
      if (fora.has(String(t.id))) return;
      // Os primeiros da lista do TMDB são os mais próximos.
      const pontos = f.peso * (1 - posicao / 40);
      const s = todas.get(t.id) ?? { ...t, pontos: 0, maior: 0, porCausaDe: f.nome };
      s.pontos += pontos;
      if (pontos > s.maior) Object.assign(s, { maior: pontos, porCausaDe: f.nome });
      todas.set(t.id, s);
    });
  }
  return [...todas.values()].sort((a, b) => b.pontos - a.pontos).slice(0, quantas).map(({ maior: _, ...s }) => s);
}

/** Queridinhas pesam mais, depois as notas altas; nota baixa quase não conta. */
export const pesoDe = (t: { favorita?: boolean; favorito?: boolean; nota?: number }) =>
  (t.favorita || t.favorito ? 3 : 0) + (t.nota ? Math.max(0.2, t.nota - 2) : 1);
