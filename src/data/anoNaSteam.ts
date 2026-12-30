// A Steam só diz o total desde sempre. Guardando o total no começo de cada ano, dá para saber o do ano.
export interface BaseDoAno {
  /** O dia em que o total foi guardado, AAAA-MM-DD */
  em: string;
  minutos: Record<string, number>;
}

/** Minutos jogados dentro do ano. Sem o começo guardado, não se sabe: devolve undefined. */
export function minutosDoAno(jogos: { id: string; minutos?: number }[], comeco?: BaseDoAno, fim?: BaseDoAno): Record<string, number> | undefined {
  if (!comeco) return undefined;
  return Object.fromEntries(jogos.map((j) => [j.id, Math.max(0, (fim?.minutos[j.id] ?? j.minutos ?? 0) - (comeco.minutos[j.id] ?? 0))]));
}
