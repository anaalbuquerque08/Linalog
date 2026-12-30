import { X } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/** Janela por cima da tela. O <dialog> já cuida do foco e da tecla Esc. */
export function Janela({ titulo, aoFechar, topo, acao, estilo, children }: { titulo: string; aoFechar: () => void; topo?: ReactNode; acao?: ReactNode; estilo?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  // Toca a animação de saída e só então tira a janela da tela.
  const fechar = () => {
    const janela = ref.current;
    if (!janela || matchMedia('(prefers-reduced-motion: reduce)').matches) return aoFechar();
    if (janela.classList.contains('janela--saindo')) return;
    janela.classList.add('janela--saindo');
    setTimeout(aoFechar, 280);
  };

  return (
    <dialog ref={ref} className="janela" style={estilo} onClose={(e) => e.target === ref.current && aoFechar()}
      // Com uma janela dentro da outra, o Esc fecha só a de cima.
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); fechar(); }} onClick={(e) => e.target === ref.current && fechar()}>
      {topo}
      <div className="janela__dentro">
        <header>
          <h2>{titulo}</h2>
          {acao}
          <button type="button" aria-label="Fechar" onClick={fechar}><X size={18} aria-hidden /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
