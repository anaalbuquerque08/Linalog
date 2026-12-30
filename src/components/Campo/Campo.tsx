import type { ChangeEvent, InputHTMLAttributes } from 'react';
import { SeletorCor } from '../SeletorCor/SeletorCor';
import './Campo.css';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
}

export function Campo({ rotulo, ...entrada }: Props) {
  // Cor usa o seletor do app, que segue o visual do site.
  if (entrada.type === 'color') {
    return (
      <div className="campo campo--cor">
        <span className="campo__rotulo">{rotulo}</span>
        <SeletorCor rotulo={rotulo} valor={String(entrada.value ?? '')} aoMudar={(cor) => entrada.onChange?.({ target: { value: cor } } as ChangeEvent<HTMLInputElement>)} />
      </div>
    );
  }

  return (
    <label className="campo">
      <span className="campo__rotulo">{rotulo}</span>
      <input className={`campo__entrada campo__entrada--${entrada.type ?? 'text'}`} {...entrada} />
    </label>
  );
}
