import { useState } from 'react';
import { lerValor } from '../../data/financasModelo';

/** Um valor em reais que se grava ao sair do campo. */
export function CampoValor({ rotulo, valor, vazio, aoMudar }: { rotulo: string; valor?: number; vazio: string; aoMudar: (centavos?: number) => void }) {
  const [texto, setTexto] = useState<string>();
  const salvo = valor ? (valor / 100).toFixed(2).replace('.', ',') : '';
  return (
    <input className="fin__valor" inputMode="decimal" aria-label={rotulo} placeholder={vazio} value={texto ?? salvo}
      onChange={(e) => setTexto(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      onBlur={() => { if (texto !== undefined) aoMudar(lerValor(texto) || undefined); setTexto(undefined); }} />
  );
}
