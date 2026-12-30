// O ano inteiro em todas as mídias, para os stories do Recap.
import { recapDeFilmes, type Filme } from './filmesModelo.ts';
import type { Item as Jogo } from './jogosModelo.ts';
import { recapDeLivros, type Livro } from './livrosModelo.ts';
import { curiosidadesDoAno, recapDoAno, type Serie } from './seriesModelo.ts';
import type { Tocada } from './spotify.ts';

type Guardado<T> = { id: string; dados: T };

/** Em janeiro ainda se fala do ano que acabou. */
export const anoDoRecap = (hoje: string) => (hoje.slice(5, 7) === '01' ? String(Number(hoje.slice(0, 4)) - 1) : hoje.slice(0, 4));

/** Os mais repetidos, com um exemplo de cada para mostrar a capa. */
function maisDe<T>(lista: T[], chave: (x: T) => string) {
  const contas = new Map<string, { nome: string; vezes: number; exemplo: T }>();
  for (const x of lista) {
    const nome = chave(x);
    const atual = contas.get(nome);
    if (atual) atual.vezes++;
    else contas.set(nome, { nome, vezes: 1, exemplo: x });
  }
  return [...contas.values()].sort((a, b) => b.vezes - a.vezes);
}

export function musicaDoAno(tocadas: Tocada[], ano: string) {
  // A data vem em hora universal: vale o dia de onde a pessoa está.
  const local = (em: string) => new Date(em).toLocaleDateString('sv');
  const doAno = tocadas.filter((t) => local(t.em).startsWith(ano));
  const meses = Array<number>(12).fill(0);
  for (const t of doAno) meses[Number(local(t.em).slice(5, 7)) - 1]!++;
  return {
    total: doAno.length,
    minutos: Math.round(doAno.reduce((n, t) => n + t.duracao, 0) / 60_000),
    artistas: maisDe(doAno, (t) => t.artista).slice(0, 5),
    faixas: maisDe(doAno, (t) => `${t.titulo} · ${t.artista}`).slice(0, 5),
    desde: doAno.map((t) => local(t.em)).sort()[0],
    meses,
  };
}

export interface PesoDosJogos {
  /** Minutos dentro do ano, quando se sabe */
  minutos?: Record<string, number>;
  /** Conquistas desbloqueadas dentro do ano */
  conquistas?: Record<string, number>;
}

/** Jogos com alguma coisa acontecida no ano: jogado, terminado, platinado, rejogado ou aberto na Steam. */
export function jogosDoAno(jogos: Jogo[], ano: string, { minutos, conquistas }: PesoDosJogos = {}) {
  const aberto = (j: Jogo) => (j.ultimo ? new Date(j.ultimo * 1000).toLocaleDateString('sv') : '');
  const no = (d?: string) => Boolean(d?.startsWith(ano));
  const doAno = jogos.filter((j) => !j.oculto && [aberto(j), j.jogadoEm, j.fim, j.platinadoEm, j.rejogadoEm, j.inicio, j.mes].some(no));
  return {
    // O total desde sempre não entra: um jogo antigo passaria na frente dos deste ano.
    jogados: doAno.sort((a, b) => (minutos?.[b.id] ?? 0) - (minutos?.[a.id] ?? 0)
      || (conquistas?.[b.id] ?? 0) - (conquistas?.[a.id] ?? 0)
      || Number(no(b.platinadoEm)) - Number(no(a.platinadoEm))
      || Number(no(b.fim)) - Number(no(a.fim))
      || Number(Boolean(b.favorito)) - Number(Boolean(a.favorito))
      || (b.nota ?? 0) - (a.nota ?? 0)
      || (b.recentes ?? 0) - (a.recentes ?? 0)
      || (b.ultimo ?? 0) - (a.ultimo ?? 0)),
    terminados: doAno.filter((j) => no(j.fim)),
    platinados: doAno.filter((j) => no(j.platinadoEm)),
  };
}

export interface Tudo {
  tocadas: Tocada[];
  series: Guardado<Serie>[];
  filmes: Guardado<Filme>[];
  livros: Guardado<Livro>[];
  jogos: Jogo[];
  peso?: PesoDosJogos;
}

export function recapGeral({ tocadas, series, filmes, livros, jogos, peso }: Tudo, ano: string) {
  const musica = musicaDoAno(tocadas, ano);
  const serie = recapDoAno(series, ano);
  const filme = recapDeFilmes(filmes, ano);
  const livro = recapDeLivros(livros, ano);
  const jogo = jogosDoAno(jogos, ano, peso);
  // Jogo não conta por mês: a Steam só diz a última vez que abriu.
  const meses = Array.from({ length: 12 }, (_, n) => musica.meses[n]! + serie.meses[n]! + filme.meses[n]! + livro.meses[n]!);
  return {
    musica, serie, filme, livro, jogo, meses,
    curiosidades: curiosidadesDoAno(series, ano),
    total: musica.total + serie.episodios + filme.doAno.length + livro.doAno.length + jogo.jogados.length,
  };
}
