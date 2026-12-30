import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import './Carrossel.css';

interface Props {
  /** Quantos itens há, e quantos cada bolinha avança. */
  total: number;
  porVez: number;
  className?: string;
  /** Passa sozinho para o próximo, menos enquanto a pessoa estiver em cima. */
  passa?: boolean;
  /** Os itens, cada um num <li>. */
  children: ReactNode;
}

/** Fileira que se arrasta, com bolinhas embaixo. */
export function Carrossel({ total, porVez, className = '', passa, children }: Props) {
  const trilho = useRef<HTMLUListElement>(null);
  const toque = useRef({ x: 0, inicio: 0, apertado: false, andou: false });
  const [posicao, setPosicao] = useState(0);
  const pontos = Math.ceil(total / porVez);
  const sobra = () => (trilho.current ? trilho.current.scrollWidth - trilho.current.clientWidth : 0);

  useEffect(() => {
    if (!passa || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const relogio = setInterval(() => {
      const t = trilho.current;
      if (!t || document.hidden || t.matches(':hover, :focus-within')) return;
      const fim = t.scrollLeft >= t.scrollWidth - t.clientWidth - 2;
      t.scrollTo({ left: fim ? 0 : t.scrollLeft + t.clientWidth, behavior: 'smooth' });
    }, 6000);
    return () => clearInterval(relogio);
  }, [passa]);

  // No dedo o navegador já arrasta; com o mouse é preciso fazer à mão.
  const apertar = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    toque.current = { x: e.clientX, inicio: trilho.current!.scrollLeft, apertado: true, andou: false };
  };
  const mover = (e: PointerEvent) => {
    const t = toque.current;
    if (!t.apertado) return;
    const distancia = e.clientX - t.x;
    if (!t.andou && Math.abs(distancia) < 6) return;
    t.andou = true;
    trilho.current!.setPointerCapture(e.pointerId);
    trilho.current!.classList.add('carrossel--arrastando');
    trilho.current!.scrollLeft = t.inicio - distancia;
  };
  const soltar = () => {
    toque.current.apertado = false;
    trilho.current?.classList.remove('carrossel--arrastando');
  };
  /** Quem arrastou não queria abrir o jogo. */
  const clicar = (e: MouseEvent) => {
    if (!toque.current.andou) return;
    toque.current.andou = false;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      <ul className={`carrossel ${className}`} ref={trilho} onPointerDown={apertar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
        onClickCapture={clicar} onDragStart={(e) => e.preventDefault()}
        onScroll={() => setPosicao(sobra() > 0 ? trilho.current!.scrollLeft / sobra() : 0)}>
        {children}
      </ul>
      {pontos > 1 && (
        <div className="carrossel__pontos">
          {Array.from({ length: pontos }, (_, n) => (
            <button key={n} type="button" aria-label={`Ver o grupo ${n + 1} de ${pontos}`} aria-current={n === Math.round(posicao * (pontos - 1)) || undefined}
              onClick={() => trilho.current!.scrollTo({ left: (n / (pontos - 1)) * sobra(), behavior: 'smooth' })} />
          ))}
        </div>
      )}
    </>
  );
}
