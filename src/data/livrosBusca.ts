// Busca de livros: a loja de livros da Apple (em português, com capa e sinopse), depois a Open Library. Nenhuma pede chave.
import { generosSimples, type Livro } from './livrosModelo';

export type Achado = Pick<Livro, 'titulo' | 'autor' | 'isbn' | 'capa' | 'editora' | 'ano' | 'paginas' | 'sinopse' | 'generos'>;

interface DaApple { trackName: string; artistName?: string; artworkUrl100?: string; releaseDate?: string; description?: string; genres?: string[] }
interface Edicao { title?: string; isbn?: string[]; cover_i?: number; publisher?: string[] }
interface Doc { title: string; author_name?: string[]; first_publish_year?: number; isbn?: string[]; cover_i?: number; number_of_pages_median?: number; editions?: { docs?: Edicao[] } }

async function naApple(termo: string): Promise<Achado[]> {
  const r = await fetch(`https://itunes.apple.com/search?media=ebook&country=br&limit=12&term=${encodeURIComponent(termo)}`);
  if (!r.ok) throw new Error();
  const { results } = (await r.json()) as { results: DaApple[] };
  return results.map((v) => ({
    titulo: v.trackName,
    autor: v.artistName,
    capa: v.artworkUrl100?.replace('100x100bb', '600x600bb'),
    ano: v.releaseDate?.slice(0, 4),
    generos: generosSimples(v.genres ?? []),
    sinopse: v.description?.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&[#a-z0-9]+;/gi, ' ').trim(),
  }));
}

async function naOpenLibrary(termo: string): Promise<Achado[]> {
  const r = await fetch(`https://openlibrary.org/search.json?limit=12&lang=pt&fields=title,author_name,first_publish_year,isbn,cover_i,number_of_pages_median,editions,editions.title,editions.isbn,editions.cover_i,editions.publisher&q=${encodeURIComponent(termo)}`);
  if (!r.ok) throw new Error('A busca de livros não respondeu. Dá para adicionar pelo nome.');
  const { docs } = (await r.json()) as { docs: Doc[] };
  return docs.map((d) => {
    // A edição em português, quando há, tem o título e a capa daqui.
    const e = d.editions?.docs?.[0];
    const capa = e?.cover_i ?? d.cover_i;
    return {
      titulo: e?.title ?? d.title,
      autor: d.author_name?.join(', '),
      isbn: (e?.isbn ?? d.isbn)?.find((i) => i.length === 13),
      capa: capa ? `https://covers.openlibrary.org/b/id/${capa}-M.jpg` : undefined,
      editora: e?.publisher?.[0],
      ano: d.first_publish_year?.toString(),
      paginas: d.number_of_pages_median,
    };
  });
}

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Só vale o resultado com o mesmo título e o sobrenome do autor, para não pôr a capa de outro livro. */
export function mesmoLivro(a: Pick<Livro, 'titulo' | 'autor'>, l: Pick<Livro, 'titulo' | 'autor'>): boolean {
  const [x, y] = [simples(a.titulo), simples(l.titulo)];
  const sobrenome = simples(l.autor?.split(',')[0] ?? '').split(' ').at(-1)!;
  return (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `)) && simples(a.autor ?? '').includes(sobrenome);
}

/** Capa, sinopse e gêneros para o livro que veio sem: pelo nome e, se não achar, pela capa do ISBN. */
export async function buscarCapa(l: Pick<Livro, 'titulo' | 'autor' | 'isbn'>): Promise<Pick<Livro, 'capa' | 'sinopse' | 'generos'> | undefined> {
  const nome = `${l.titulo.replace(/\s*\(.*\)\s*$/, '')} ${l.autor?.split(',')[0] ?? ''}`;
  const achado = (await naApple(nome)).find((a) => a.capa && mesmoLivro(a, l));
  if (achado) return { capa: achado.capa, sinopse: achado.sinopse, generos: achado.generos };
  if (!l.isbn) return undefined;
  const capa = `https://covers.openlibrary.org/b/isbn/${l.isbn}-L.jpg?default=false`;
  return (await fetch(capa, { method: 'HEAD' })).ok ? { capa } : undefined;
}

/** As duas fontes juntas; se uma falhar, vale a outra. */
export async function buscarLivros(termo: string): Promise<Achado[]> {
  const [apple, aberta] = await Promise.allSettled([naApple(termo), naOpenLibrary(termo)]);
  if (apple.status === 'rejected' && aberta.status === 'rejected') throw new Error('A busca de livros não respondeu. Dá para preencher à mão.');
  return [...(apple.status === 'fulfilled' ? apple.value : []), ...(aberta.status === 'fulfilled' ? aberta.value.slice(0, 6) : [])];
}
