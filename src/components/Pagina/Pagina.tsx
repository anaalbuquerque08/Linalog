import { useEffect, type ReactNode } from 'react';
import './Pagina.css';

interface Props {
  titulo: string;
  subtitulo?: string;
  /** Substitui o topo padrão */
  cabecalho?: (titulo: string) => ReactNode;
  children: ReactNode;
}

export function Pagina({ titulo, subtitulo, cabecalho, children }: Props) {
  useEffect(() => {
    document.title = `${titulo} · Linalog`;
  }, [titulo]);

  return (
    <div className="pagina">
      {cabecalho ? (
        cabecalho(titulo)
      ) : (
        <header>
          <h1 className="pagina__titulo">{titulo}</h1>
          {subtitulo && <p className="pagina__subtitulo">{subtitulo}</p>}
        </header>
      )}
      <div className="pagina__grade">{children}</div>
    </div>
  );
}
