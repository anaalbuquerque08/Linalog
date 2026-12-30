import { useState, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Evento } from '../../data/google';
import { Eventos } from './Eventos';

/** Balão com os compromissos de um dia, ao passar o mouse sobre ele. */
export function useBalao() {
  const [posicao, setPosicao] = useState<{ itens: Evento[]; x: number; y?: number; base?: number }>();

  const aoPassar = (itens: Evento[]) => ({
    onPointerEnter: (ev: PointerEvent<HTMLElement>) => {
      if (ev.pointerType !== 'mouse' || itens.length === 0) return;
      const r = ev.currentTarget.getBoundingClientRect();
      // Não deixa o balão sair pela direita; na metade de baixo da tela, abre para cima.
      const x = Math.max(8, Math.min(r.left, window.innerWidth - 304));
      setPosicao(r.top > window.innerHeight / 2 ? { itens, x, base: window.innerHeight - r.top + 6 } : { itens, x, y: r.bottom + 6 });
    },
    onPointerLeave: () => setPosicao(undefined),
  });

  // Vai direto no body: dentro de um cartão com vidro, a posição fixa sairia do lugar.
  const balao = posicao && createPortal(
    <div className="balao" style={{ left: posicao.x, top: posicao.y, bottom: posicao.base }}><Eventos itens={posicao.itens} /></div>,
    document.body,
  );

  return { aoPassar, balao };
}
