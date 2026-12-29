import { Eye, EyeOff, GripVertical } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { cartoesDoPerfil, ordenarCartoes } from '../../data/cartoesHoje';
import { lerPerfil } from '../../data/modelos';
import { useTema } from '../../theme/ContextoTema';
import { Botao } from '../Botao/Botao';
import './CartoesHoje.css';

const moverPara = (ids: string[], id: string, destino: number) => {
  const nova = ids.filter((i) => i !== id);
  nova.splice(destino, 0, id);
  return nova;
};

/** Os cartões da tela Hoje. No modo de edição, dá para arrastar, esconder e mostrar. */
export function CartoesHoje({ cartoes, editando }: { cartoes: { id: string; conteudo: ReactNode }[]; editando: boolean }) {
  const { preferencias: p, alterar } = useTema();
  const [arrasto, setArrasto] = useState<{ id: string; ids: string[] } | null>(null);
  const encerrar = useRef(() => {});

  const padrao = cartoesDoPerfil(lerPerfil()).flatMap((info) =>
    cartoes.filter((c) => c.id === info.id).map((c) => ({ ...c, rotulo: info.rotulo })),
  );
  const { visiveis, ocultos } = ordenarCartoes(padrao, p);
  const salvos = visiveis.map((c) => c.id);
  const ids = arrasto?.ids ?? salvos;
  const gravar = (ordem: string[]) => alterar({ cartoesOrdem: [...ordem, ...ocultos.map((c) => c.id)] });

  useEffect(() => () => encerrar.current(), []);

  const arrastar = (evento: PointerEvent, id: string) => {
    if (evento.button !== 0) return;
    evento.preventDefault();
    let ordem = salvos;
    let ultimoAlvo = id;
    setArrasto({ id, ids: ordem });

    const mover = (e: globalThis.PointerEvent) => {
      // Perto da borda, rola a tela para alcançar o resto.
      if (e.clientY < 70) document.querySelector('.painel')?.scrollBy(0, -14), window.scrollBy(0, -14);
      if (e.clientY > innerHeight - 90) document.querySelector('.painel')?.scrollBy(0, 14), window.scrollBy(0, 14);
      const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cartao]')?.dataset.cartao;
      if (!alvo || alvo === ultimoAlvo) return;
      ultimoAlvo = alvo;
      if (alvo === id) return;
      ordem = moverPara(ordem, id, ordem.indexOf(alvo));
      setArrasto({ id, ids: ordem });
    };
    const soltar = () => {
      encerrar.current();
      setArrasto(null);
      gravar(ordem);
    };
    encerrar.current = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const teclado = (e: KeyboardEvent, id: string) => {
    const passo = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    const destino = salvos.indexOf(id) + passo;
    if (!passo || destino < 0 || destino >= salvos.length) return;
    e.preventDefault();
    gravar(moverPara(salvos, id, destino));
  };

  return (
    <div className="cartoes-hoje">
      {editando && <p className="cartoes-hoje__dica">Arraste os cartões para mudar de lugar. Depois toque no ✓ lá em cima.</p>}

      <div className="cartoes-hoje__grade">
        {ids.map((id) => {
          const c = visiveis.find((v) => v.id === id);
          if (!c) return null;
          return (
            <div key={id} data-cartao={id}
              className={`cartoes-hoje__item ${editando ? 'cartoes-hoje__item--editando' : ''} ${arrasto?.id === id ? 'cartoes-hoje__item--arrastando' : ''}`}>
              {c.conteudo}
              {editando && (
                // O véu cobre o cartão para o arrasto não acionar botões e campos.
                <div className="cartoes-hoje__veu" onPointerDown={(e) => e.pointerType === 'mouse' && arrastar(e, id)}>
                  <button type="button" className="cartoes-hoje__alca" aria-label={`Arrastar ${c.rotulo} (ou use as setas)`}
                    onPointerDown={(e) => { e.stopPropagation(); arrastar(e, id); }} onKeyDown={(e) => teclado(e, id)}>
                    <GripVertical size={18} aria-hidden /> {c.rotulo}
                  </button>
                  <button type="button" className="cartoes-hoje__esconder" aria-label={`Esconder ${c.rotulo}`}
                    onPointerDown={(e) => e.stopPropagation()} onClick={() => alterar({ cartoesOcultos: [...p.cartoesOcultos, id] })}>
                    <EyeOff size={18} aria-hidden />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editando && ocultos.length > 0 && (
        <div className="cartoes-hoje__ocultos">
          {ocultos.map((c) => (
            <Botao key={c.id} variante="suave" onClick={() => alterar({ cartoesOcultos: p.cartoesOcultos.filter((i) => i !== c.id) })}>
              <Eye size={16} aria-hidden /> Mostrar {c.rotulo}
            </Botao>
          ))}
        </div>
      )}
    </div>
  );
}
