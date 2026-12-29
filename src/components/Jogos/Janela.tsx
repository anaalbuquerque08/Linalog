import { X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/** Janela por cima da tela. O <dialog> já cuida do foco e da tecla Esc. */
export function Janela({ titulo, aoFechar, topo, acao, estilo, children }: { titulo: string; aoFechar: () => void; topo?: ReactNode; acao?: ReactNode; estilo?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} className="janela" style={estilo} onClose={aoFechar} onClick={(e) => e.target === ref.current && aoFechar()}>
      {topo}
      <div className="janela__dentro">
        <header>
          <h2>{titulo}</h2>
          {acao}
          <button type="button" aria-label="Fechar" onClick={aoFechar}><X size={18} aria-hidden /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
