import type { CSSProperties } from 'react';
import type { Preferencias } from '../../theme/preferencias';

const FUNDO = 'color-mix(in srgb, var(--cor-destaque) 25%, var(--cor-superficie))';

/** O estilo da borda em volta da foto. Sem moldura desenhada, fica a borda de sempre. */
export function estiloDaMoldura(p: Preferencias): CSSProperties | undefined {
  const { molduraEstilo: estilo, molduraCor: cor, molduraCor2: cor2, molduraGrossura: g } = p;
  if (estilo === 'nenhuma' || estilo === 'imagem') return undefined;
  const brilha = p.molduraAcabamento === 'brilhante';
  const outra = estilo === 'degrade' ? cor2 : cor;
  const tinta = brilha
    ? `conic-gradient(from 210deg, ${cor}, #fff 9%, ${cor} 22%, ${outra} 45%, #fff 59%, ${outra} 72%, ${cor})`
    : `linear-gradient(135deg, ${cor}, ${outra})`;
  const sombras = [
    estilo === 'dupla' && `0 0 0 2px var(--cor-superficie), 0 0 0 ${2 + Math.max(2, Math.round(g / 2))}px ${cor2}`,
    brilha && `0 0 ${g * 3}px ${cor}aa`,
  ].filter(Boolean);
  return {
    border: estilo === 'tracejada' ? `${g}px dashed ${cor}` : `${g}px solid transparent`,
    background: estilo === 'tracejada' ? FUNDO : `linear-gradient(${FUNDO}, ${FUNDO}) padding-box, ${tinta} border-box`,
    boxShadow: sombras.join(', ') || 'none',
  };
}
