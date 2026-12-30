// Filmes: o modelo e as contas. Cada vez que a pessoa vê um filme vira uma data.
import { categoriasDe, type Opiniao } from './seriesModelo.ts';

export interface Filme {
  nome: string;
  ano?: string;
  lancamento?: string;
  capa?: string;
  fundo?: string;
  minutos?: number;
  generos?: string[];
  temas?: string[];
  categorias?: string[];
  plataformas?: string[];
  /** 'assistindo': parou no meio e pretende terminar. */
  situacao: 'quero' | 'assistindo' | 'visto';
  /** Uma por vez que viu: 'AAAA-MM-DD', 'AAAA-MM', só o ano ou '' sem data. A primeira é ver; as outras, rever. */
  vistas: string[];
  /** Com quem viu, na mesma ordem de `vistas`: ids das pessoas. */
  com?: string[][];
  favorito?: boolean;
  nota?: number;
  resenha?: string;
  opiniao?: Opiniao;
  criada: string;
  mexida: number;
}

type Item = { dados: Filme };

const NOMES_DOS_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** A data do jeito que a pessoa lembra: o dia, só o mês ou só o ano. */
export function dataDoFilme(d: string): string {
  if (d.length === 10) return d.split('-').reverse().join('/');
  if (d.length === 7) return `${NOMES_DOS_MESES[Number(d.slice(5)) - 1]} de ${d.slice(0, 4)}`;
  return d || 'sem data';
}

export const revistoVezes = (f: Filme) => Math.max(0, f.vistas.length - 1);
export const marcarVisto = (f: Filme, data: string): Filme => ({ ...f, situacao: 'visto', vistas: [...f.vistas, data] });
/** Tira uma das vezes; sem nenhuma, o filme volta para "Quero ver". */
export function tirarVez(f: Filme, indice: number): Filme {
  const vistas = f.vistas.filter((_, n) => n !== indice);
  const com = f.com && companhias(f).filter((_, n) => n !== indice);
  return { ...f, vistas, com, situacao: vistas.length ? 'visto' : 'quero' };
}

/** Uma lista por vez que viu, mesmo nas que não têm ninguém marcado. */
const companhias = (f: Filme) => Array.from(f.vistas, (_, n) => f.com?.[n] ?? []);
export const marcarCompanhia = (f: Filme, indice: number, pessoas: string[]): Filme => ({ ...f, com: companhias(f).map((c, n) => (n === indice ? pessoas : c)) });

/** A última vez que viu; sem data nenhuma, vale a hora em que mexeu. */
export function ultimaVez(f: Filme): number {
  const ultima = f.vistas.filter(Boolean).sort().at(-1);
  if (!ultima) return f.mexida;
  return Date.parse(ultima.length === 4 ? `${ultima}-01-01` : ultima);
}

export const anosDosFilmes = (filmes: Item[]) =>
  [...new Set(filmes.flatMap((m) => m.dados.vistas.filter(Boolean).map((d) => d.slice(0, 4))))].sort().reverse();

/** O ano em filmes: o que viu, o que reviu, quando e quanto tempo. */
export function recapDeFilmes<T extends Item>(filmes: T[], ano: string) {
  const meses = Array<number>(12).fill(0);
  const semana = Array<number>(7).fill(0);
  const generos = new Map<string, number>();
  const doAno: { item: T; vezes: number }[] = [];
  const estreias: T[] = [];
  const marcas: { item: T; dia: string }[] = [];
  let sessoes = 0;
  let minutos = 0;
  let revistos = 0;
  const juntos = new Map<string, number>();
  for (const item of filmes) {
    const f = item.dados;
    const vezes = f.vistas.filter((d) => d.startsWith(ano));
    if (!vezes.length) continue;
    doAno.push({ item, vezes: vezes.length });
    f.vistas.forEach((d, n) => {
      if (d.startsWith(ano)) for (const p of f.com?.[n] ?? []) juntos.set(p, (juntos.get(p) ?? 0) + 1);
    });
    sessoes += vezes.length;
    minutos += vezes.length * (f.minutos ?? 0);
    // Só conta como reprise o que não foi a primeira vez de todas.
    revistos += f.vistas.filter((d, n) => n > 0 && d.startsWith(ano)).length;
    if (f.vistas[0]?.startsWith(ano)) estreias.push(item);
    for (const g of categoriasDe(f)) generos.set(g, (generos.get(g) ?? 0) + vezes.length);
    for (const d of vezes.filter((d) => d.length >= 7)) {
      meses[Number(d.slice(5, 7)) - 1]++;
      // Sem o dia, só o mês conta.
      if (d.length < 10) continue;
      semana[new Date(`${d.slice(0, 10)}T12:00:00Z`).getUTCDay()]++;
      marcas.push({ item, dia: d.slice(0, 10) });
    }
  }
  marcas.sort((a, b) => a.dia.localeCompare(b.dia));
  // O filme do ano: o queridinho, depois a nota, depois o que mais viu.
  const valor = (x: (typeof doAno)[number]) => (x.item.dados.favorito ? 100 : 0) + (x.item.dados.nota ?? 0) * 10 + x.vezes;
  doAno.sort((a, b) => valor(b) - valor(a));
  return {
    doAno, sessoes, minutos, revistos, estreias, meses, semana,
    generos: [...generos].sort((a, b) => b[1] - a[1]),
    juntos: [...juntos].sort((a, b) => b[1] - a[1]),
    primeira: marcas[0],
    ultima: marcas.at(-1),
  };
}
