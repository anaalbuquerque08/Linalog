import type { InputHTMLAttributes } from 'react';
import './Campo.css';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
}

export function Campo({ rotulo, ...entrada }: Props) {
  return (
    <label className="campo">
      <span className="campo__rotulo">{rotulo}</span>
      <input className={`campo__entrada campo__entrada--${entrada.type ?? 'text'}`} {...entrada} />
    </label>
  );
}
