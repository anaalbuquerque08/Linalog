// Gêneros renomeados ou apagados: uma tabela de trocas, sem mexer nas séries e filmes guardados.

/** Nome de origem → nome novo; null = apagado. */
export type Trocas = Record<string, string | null>;

export const aplicarTrocas = (nomes: string[], trocas: Trocas): string[] =>
  [...new Set(nomes.map((n) => (n in trocas ? trocas[n] : n)).filter((n): n is string => Boolean(n)))];

/** O nome volta a valer por ele mesmo. */
export function liberar(trocas: Trocas, nome: string): Trocas {
  const { [nome]: _, ...resto } = trocas;
  return resto;
}

export function renomear(trocas: Trocas, de: string, para: string): Trocas {
  if (de === para) return trocas;
  // Quem já apontava para o nome antigo passa a apontar para o novo.
  const nova: Trocas = Object.fromEntries(Object.entries(liberar(trocas, para)).map(([k, v]) => [k, v === de ? para : v]));
  nova[de] = para;
  return nova;
}

export const apagarGenero = (trocas: Trocas, nome: string): Trocas =>
  ({ ...Object.fromEntries(Object.entries(trocas).map(([k, v]) => [k, v === nome ? null : v])), [nome]: null });

/** O nome com que o gênero nasceu, para quando ele foi renomeado. */
export const nomeDeOrigem = (trocas: Trocas, nome: string, conhecidos: string[]) =>
  conhecidos.find((c) => trocas[c] === nome) ?? nome;

/** Os escolhidos pela pessoa primeiro, na ordem dela; o resto continua como estava. */
export const naOrdem = (nomes: string[], ordem: string[]) => {
  const lugar = (n: string) => (ordem.includes(n) ? ordem.indexOf(n) : ordem.length);
  return [...nomes].sort((a, b) => lugar(a) - lugar(b));
};
