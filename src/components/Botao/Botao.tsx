import type { ButtonHTMLAttributes } from 'react';
import './Botao.css';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'principal' | 'suave';
}

export function Botao({ variante = 'principal', className = '', type = 'button', ...resto }: Props) {
  return <button type={type} className={`botao botao--${variante} ${className}`} {...resto} />;
}
