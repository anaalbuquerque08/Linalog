import { useState } from 'react';
import { lerImagem } from '../../data/imagens';
import { capaReserva, faixaDoJogo } from '../../data/steam';
import { useVersaoDados } from '../../data/useDados';
import type { EstiloJanela } from './estiloJanela';

export const chaveDoBanner = (id: string) => `banner-jogo-${id}`;

/** O banner que a pessoa escolheu; sem ele, a faixa larga do jogo ou a imagem da loja. */
export function ArteTopo({ id, appid, arte }: { id: string; appid?: number; arte: EstiloJanela['arte'] }) {
  useVersaoDados();
  const [falhas, setFalhas] = useState(0);
  const proprio = lerImagem(chaveDoBanner(id));
  const fonte = proprio ?? (appid ? [faixaDoJogo(appid), capaReserva(appid)][falhas] : undefined);
  if (arte === 'sem' || !fonte) return null;
  return <img className={`ficha__arte ficha__arte--${arte}`} src={fonte} alt="" onError={() => setFalhas((n) => n + 1)} />;
}
