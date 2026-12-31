// Desenhos que a biblioteca de ícones não tem, no mesmo traço dela.
import { createElement, type CSSProperties } from 'react';

interface Props {
  className?: string;
  size?: number;
  strokeWidth?: number;
  style?: CSSProperties;
}

function desenho(...tracos: string[]) {
  return ({ size = 22, strokeWidth = 2, ...resto }: Props) =>
    createElement('svg', { ...resto, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      ...tracos.map((d) => createElement('path', { key: d, d })));
}

export const PROPRIOS = {
  // Esfirra fechada: o triângulo gordinho com a emenda no meio.
  esfirra: desenho('M12 3c2 0 10 13 9 15-1 3-17 3-18 0-1-2 7-15 9-15z', 'M12 10v4', 'M12 14l-4 3', 'M12 14l4 3'),
  // Carro com as setas do que se paga todo mês.
  consorcio: desenho('M3 18v-4l2-4h9l2 4v4z', 'M3 14h13', 'M6 18v2', 'M13 18v2', 'M15 5a4 4 0 0 1 6 1', 'M21 3v3h-3', 'M21 9a4 4 0 0 1-4 0'),
  esmalte: desenho('M10 2h4v7h-4z', 'M8 9h8', 'M8 9c-2 1-3 3-3 6v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5c0-3-1-5-3-6', 'M9 15v3'),
  batom: desenho('M9 11V5l6-3v9', 'M8 11h8v4H8z', 'M7 15h10v7H7z'),
  secador: desenho('M3 9a5 5 0 0 1 5-5l10 2v6L8 14a5 5 0 0 1-5-5z', 'M18 7h3', 'M18 11h3', 'M8 14l2 8h3l-1-9'),
  pente: desenho('M3 7h18v5H3z', 'M6 12v6', 'M9 12v6', 'M12 12v6', 'M15 12v6', 'M18 12v6'),
  creme: desenho('M9 2h6', 'M12 2v4', 'M9 6h6v3H9z', 'M7 12a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v10H7z', 'M7 16h10'),
};
