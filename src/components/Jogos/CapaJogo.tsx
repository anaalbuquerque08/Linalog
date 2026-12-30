import { Gamepad2, Heart, RotateCcw, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { lerImagem } from '../../data/imagens';
import { foiPlatinado, type Item } from '../../data/jogosModelo';
import { capaDoJogo, capaReserva } from '../../data/steam';
import { SeloCompanhia } from '../Pessoas/Pessoas';
import { useVersaoDados } from '../../data/useDados';

export const chaveDaCapa = (id: string) => `capa-jogo-${id}`;

export function enderecoDaCapa(item: Item): string | undefined {
  return lerImagem(chaveDaCapa(item.id)) ?? (item.appid ? capaDoJogo(item.appid) : undefined);
}

export function CapaJogo({ item }: { item: Item }) {
  useVersaoDados();
  const [falhas, setFalhas] = useState(0);
  // A capa escolhida pela pessoa vale mais que a da Steam.
  const endereco = lerImagem(chaveDaCapa(item.id)) ?? (item.appid ? [capaDoJogo(item.appid), capaReserva(item.appid)][falhas] : undefined);

  return (
    <span className="jogo__capa">
      {endereco ? <img src={endereco} alt="" loading="lazy" onError={() => setFalhas((n) => n + 1)} /> : <Gamepad2 size={32} aria-hidden />}
      {Boolean(item.com?.length) && <SeloCompanhia />}
      <span className="jogo__selos">
        {item.familia && <span className="jogo__selo jogo__selo--familia" title="Da família"><Users size={11} aria-hidden /></span>}
        {item.favorito && <span className="jogo__selo jogo__selo--favorito" title="Favorito"><Heart size={13} fill="currentColor" aria-hidden /></span>}
        {item.rejogadoEm && <span className="jogo__selo" title="Rejogado"><RotateCcw size={13} aria-hidden /></span>}
        {foiPlatinado(item) && <span className="jogo__selo jogo__selo--trofeu" title="Platinado"><Trophy size={13} aria-hidden /></span>}
      </span>
    </span>
  );
}
