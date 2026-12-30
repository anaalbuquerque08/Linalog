// O que a pessoa viu ou jogou com alguém.
import type { Filme } from './filmesModelo';
import type { Serie } from './seriesModelo';

/** Em quantas das vezes do filme a pessoa estava. */
export const vezesNoFilme = (f: Filme, pessoa: string) => (f.com ?? []).filter((ids) => ids?.includes(pessoa)).length;

/** Quantos episódios da série a pessoa viu junto. */
export const episodiosCom = (s: Serie, pessoa: string) => Object.values(s.comEps ?? {}).filter((vezes) => vezes.some((ids) => ids?.includes(pessoa))).length;

/** Uma vez que viu algo com alguém, num dia (ou mês, ou ano). */
export interface Junto {
  pessoa: string;
  id: string;
  data: string;
}

export const juntosNosFilmes = (filmes: { id: string; dados: Filme }[], ano: string): Junto[] =>
  filmes.flatMap(({ id, dados }) => dados.vistas.flatMap((data, n) => (data.startsWith(ano) ? (dados.com?.[n] ?? []).map((pessoa) => ({ pessoa, id, data })) : [])));

export const juntosNasSeries = (series: { id: string; dados: Serie }[], ano: string): Junto[] =>
  series.flatMap(({ id, dados }) => Object.entries(dados.comEps ?? {}).flatMap(([chave, vezes]) => vezes.flatMap((pessoas, v) => {
    // A primeira vez fica em `datas`; as reprises, em `revisoes`.
    const data = (v === 0 ? dados.datas?.[chave] : dados.revisoes?.[chave]?.[v - 1]) ?? '';
    return data.startsWith(ano) ? (pessoas ?? []).map((pessoa) => ({ pessoa, id, data })) : [];
  })));

/** Se alguma vez (ou algum episódio) foi com alguém. */
export const filmeComGente = (f: Filme) => Boolean(f.com?.some((ids) => ids?.length));
export const serieComGente = (s: Serie) => Object.values(s.comEps ?? {}).some((vezes) => vezes.some((ids) => ids?.length));

/** Quantas coisas cada pessoa viu ou jogou junto: cada sessão, cada episódio e cada jogo. */
export function contatos(filmes: Filme[], series: Serie[], jogos: { com?: string[] }[]): Map<string, number> {
  const listas = [
    ...filmes.flatMap((f) => f.com ?? []),
    ...series.flatMap((s) => Object.values(s.comEps ?? {}).flat()),
    ...jogos.map((j) => j.com ?? []),
  ];
  const contas = new Map<string, number>();
  for (const pessoa of listas.flatMap((l) => l ?? [])) contas.set(pessoa, (contas.get(pessoa) ?? 0) + 1);
  return contas;
}

const maisComum = (lista: string[]): [string, number] | undefined => {
  const contas = new Map<string, number>();
  for (const x of lista) contas.set(x, (contas.get(x) ?? 0) + 1);
  return [...contas].sort((a, b) => b[1] - a[1])[0];
};

/** Quem mais esteve junto no ano e em cada mês. */
export function resumoDaCompanhia(juntos: Junto[]) {
  const ranking = [...new Set(juntos.map((j) => j.pessoa))]
    .map((pessoa) => ({ pessoa, vezes: juntos.filter((j) => j.pessoa === pessoa).length }))
    .sort((a, b) => b.vezes - a.vezes);
  const meses = Array.from({ length: 12 }, (_, m) =>
    maisComum(juntos.filter((j) => j.data.length >= 7 && Number(j.data.slice(5, 7)) === m + 1).map((j) => j.pessoa))?.[0]);
  return { ranking, meses };
}

/** Com uma pessoa: o título que mais viram e o dia em que mais viram. */
export function comAPessoa(juntos: Junto[], pessoa: string) {
  const dela = juntos.filter((j) => j.pessoa === pessoa);
  const titulo = maisComum(dela.map((j) => j.id));
  const dia = maisComum(dela.filter((j) => j.data.length === 10).map((j) => j.data));
  return { vezes: dela.length, titulo, maratona: dia && dia[1] > 1 ? dia : undefined };
}
