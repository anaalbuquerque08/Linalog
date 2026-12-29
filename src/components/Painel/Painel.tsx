import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useColetaMusicas } from '../../data/musicas';
import './Painel.css';

/** Área do conteúdo: no computador é um painel de vidro flutuante, com rolagem própria. */
export function Painel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useColetaMusicas();

  useLayoutEffect(() => {
    ref.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <main ref={ref} className="painel">
      <div className="painel__conteudo">{children}</div>
    </main>
  );
}
