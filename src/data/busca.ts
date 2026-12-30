// A pesquisa do app: ignora acento e pontuação, aceita uma letra errada e põe o mais parecido na frente.
const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** Uma letra trocada, faltando, sobrando ou duas invertidas, no começo da palavra. */
function quase(digitado: string, palavra: string): boolean {
  if (digitado.length < 4) return false;
  return [-1, 0, 1].some((sobra) => {
    const p = palavra.slice(0, digitado.length + sobra);
    let i = 0;
    while (i < p.length && p[i] === digitado[i]) i++;
    const resto = (a: number, b: number) => digitado.slice(i + a) === p.slice(i + b);
    return resto(1, 1) || resto(1, 0) || resto(0, 1) || (digitado[i] === p[i + 1] && digitado[i + 1] === p[i] && resto(2, 2));
  });
}

/** Quanto o nome (e o resto, como o autor) combina com o que foi digitado. Zero é "não combina". */
export function combina(termo: string, nome: string, resto = ''): number {
  const t = simples(termo);
  if (!t) return 1;
  const n = simples(nome);
  if (n === t) return 100;
  if (n.startsWith(t)) return 90;
  if (` ${n}`.includes(` ${t}`)) return 80;
  const pedidas = t.split(' ');
  const tem = (texto: string, serve: (p: string, q: string) => boolean) => {
    const palavras = texto.split(' ');
    return pedidas.every((q) => palavras.some((p) => serve(p, q)));
  };
  const comeca = (p: string, q: string) => p.startsWith(q);
  if (tem(n, comeca)) return 70;
  if (n.includes(t)) return 60;
  const tudo = `${n} ${simples(resto)}`;
  if (tem(tudo, comeca)) return 50;
  return tem(tudo, (p, q) => comeca(p, q) || quase(q, p)) ? 30 : 0;
}

/** Só o que combina, do mais parecido para o menos; no empate, o nome mais curto. */
export function buscar<T>(itens: T[], termo: string, ler: (item: T) => [string, string?]): T[] {
  if (!simples(termo)) return itens;
  return itens
    .map((item) => ({ item, nome: ler(item)[0], nota: combina(termo, ...ler(item)) }))
    .filter((x) => x.nota > 0)
    .sort((a, b) => b.nota - a.nota || a.nome.length - b.nome.length)
    .map((x) => x.item);
}
