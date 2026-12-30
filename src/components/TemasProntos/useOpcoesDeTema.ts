// As séries, os filmes e os jogos da própria pessoa que têm arte para virar tema.
import { useEffect, useState } from 'react';
import { listar } from '../../data/armazem';
import type { Filme } from '../../data/filmesModelo';
import { juntar, type Marca } from '../../data/jogosModelo';
import type { Serie } from '../../data/seriesModelo';
import { biblioteca, faixaDoJogo, outrasArtes, steamDisponivel, steamId, type Biblioteca } from '../../data/steam';
import { imagemTmdb } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';

export type Opcao = { nome: string; arte: string; extras: string[]; appid?: number; generos?: string[] };
export type Grupo = 'series' | 'filmes' | 'jogos';

/** Série e filme: o fundo é a arte do tema, e o pôster entra como outra opção. */
const doTmdb = (nome: string, capa: string | undefined, fundo: string): Opcao => ({
  nome, arte: imagemTmdb(fundo, 1280)!, extras: capa?.startsWith('/') ? [imagemTmdb(capa, 780)!] : [],
});

export function useOpcoesDeTema(): Record<Grupo, Opcao[]> {
  useVersaoDados();
  const [steam, setSteam] = useState<Biblioteca | null>(null);
  useEffect(() => {
    if (steamDisponivel && steamId()) biblioteca().then(setSteam).catch(() => {});
  }, []);

  // Queridinhos primeiro; depois o mais recente (séries e filmes) ou o mais jogado.
  return {
    series: listar<Serie>('series').filter((s) => s.dados.fundo)
      .sort((a, b) => Number(b.dados.favorita ?? false) - Number(a.dados.favorita ?? false) || b.dados.mexida - a.dados.mexida)
      .map((s) => ({ ...doTmdb(s.dados.nome, s.dados.capa, s.dados.fundo!), generos: s.dados.generos })),
    filmes: listar<Filme>('filmes').filter((m) => m.dados.fundo)
      .sort((a, b) => Number(b.dados.favorito ?? false) - Number(a.dados.favorito ?? false) || b.dados.mexida - a.dados.mexida)
      .map((m) => doTmdb(m.dados.nome, m.dados.capa, m.dados.fundo!)),
    jogos: juntar(steam?.jogos ?? [], new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados])))
      .filter((j) => j.appid && !j.oculto)
      .sort((a, b) => Number(b.favorito ?? false) - Number(a.favorito ?? false) || (b.minutos ?? 0) - (a.minutos ?? 0))
      .map((j) => ({ nome: j.nome, arte: faixaDoJogo(j.appid!), extras: outrasArtes(j.appid!).filter((u) => u !== faixaDoJogo(j.appid!)), appid: j.appid })),
  };
}
