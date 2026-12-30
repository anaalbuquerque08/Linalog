// O trecho de 30 segundos de uma música, pelo catálogo aberto da Apple (sem chave e sem login).
export interface Achado {
  trackName?: string;
  artistName?: string;
  previewUrl?: string;
}

// "Música (feat. Fulano) - Remastered" e "Musica" são a mesma.
const simples = (t: string) =>
  t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\(.*?\)|\[.*?\]| - .*$/g, '').replace(/[^\p{L}\p{N}]/gu, '');

/** Só serve o que for a mesma música do mesmo artista: melhor ficar em silêncio do que tocar outra. */
export function escolherPrevia(achados: Achado[], titulo: string, artista: string): string | undefined {
  const nome = simples(titulo);
  const quem = simples(artista.split(',')[0]!);
  return achados.find((a) => a.previewUrl && simples(a.trackName ?? '') === nome && simples(a.artistName ?? '').includes(quem))?.previewUrl;
}

export async function previaDaMusica(titulo: string, artista: string): Promise<string | undefined> {
  const termo = encodeURIComponent(`${titulo} ${artista.split(',')[0]}`);
  const r = await fetch(`https://itunes.apple.com/search?media=music&entity=song&country=br&limit=15&term=${termo}`);
  return r.ok ? escolherPrevia((await r.json()).results ?? [], titulo, artista) : undefined;
}
