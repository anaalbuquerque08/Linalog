import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import type { Item } from '../../data/jogosModelo';
import { CapaJogo } from './CapaJogo';
import { horas } from './FichaJogo';

/** Três à vista; os outros vêm arrastando. Os jogados há menos tempo ficam na frente. */
export function Destaques({ titulo, itens, abrir }: { titulo: string; itens: Item[]; abrir: (id: string) => void }) {
  const trilho = useRef<HTMLUListElement>(null);
  const toque = useRef({ x: 0, inicio: 0, apertado: false, andou: false });
  const [posicao, setPosicao] = useState(0);
  const pontos = Math.ceil(itens.length / 3);
  const sobra = () => (trilho.current ? trilho.current.scrollWidth - trilho.current.clientWidth : 0);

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
    <section className="jogos__secao">
      <h2>{titulo}</h2>
      <ul className="carrossel" ref={trilho} onPointerDown={apertar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
        onClickCapture={clicar} onDragStart={(e) => e.preventDefault()}
        onScroll={() => setPosicao(sobra() > 0 ? trilho.current!.scrollLeft / sobra() : 0)}>
        {itens.map((i) => (
          <li key={i.id}>
            <button type="button" className="destaque" onClick={() => abrir(i.id)}>
              <CapaJogo item={i} />
              <span><strong>{i.nome}</strong>{i.minutos !== undefined && <span>{horas(i.minutos)} jogadas</span>}{i.manual && <span>{i.manual.plataforma}</span>}</span>
            </button>
          </li>
        ))}
      </ul>
      {pontos > 1 && (
        <div className="carrossel__pontos">
          {Array.from({ length: pontos }, (_, n) => (
            <button key={n} type="button" aria-label={`Ver o grupo ${n + 1} de ${pontos}`} aria-current={n === Math.round(posicao * (pontos - 1)) || undefined}
              onClick={() => trilho.current!.scrollTo({ left: (n / (pontos - 1)) * sobra(), behavior: 'smooth' })} />
          ))}
        </div>
      )}
    </section>
  );
}
