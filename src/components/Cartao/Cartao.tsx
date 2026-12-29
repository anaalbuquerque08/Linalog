import type { ReactNode } from 'react';
import './Cartao.css';

export function Cartao({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <section className="cartao">
      {titulo && <h2 className="cartao__titulo">{titulo}</h2>}
      {children}
    </section>
  );
}
