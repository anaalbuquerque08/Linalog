// A ordem e as trocas dos gêneros que a pessoa escolheu; valem para séries e filmes.
import { obter, salvar } from './armazem';
import { lerImagem } from './imagens';
import type { Trocas } from './generosModelo';
import { definirTrocas } from './seriesModelo';
import { imagemTmdb } from './tmdb';

export interface ArrumacaoGeneros {
  ordem: string[];
  trocas: Trocas;
  /** Gênero → imagem do TMDB (começa com "/") ou chave de uma imagem enviada. */
  capas: Record<string, string>;
}

export const lerGeneros = (): ArrumacaoGeneros => ({ ordem: [], trocas: {}, capas: {}, ...obter<Partial<ArrumacaoGeneros>>('config', 'generos') });
export const guardarGeneros = (mudanca: Partial<ArrumacaoGeneros>) => void salvar('config', 'generos', { ...lerGeneros(), ...mudanca });

export const enderecoDaCapa = (capa: string | undefined) => (capa?.startsWith('/') ? imagemTmdb(capa, 780) : capa ? lerImagem(capa) : undefined);

definirTrocas(() => lerGeneros().trocas);
