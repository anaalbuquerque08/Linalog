import { ChevronLeft, ChevronRight, Pause, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTrilha } from './useTrilha';

export interface Tela {
  id: string;
  /** As duas cores do fundo. */
  cores: [string, string];
  /** Banner do favorito do assunto, em ordem de preferência: se um não carregar, vai o próximo. */
  fundos?: (string | undefined)[];
  /** A música que toca nesta tela */
  som?: string;
  conteudo: ReactNode;
}

const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** O número sobe até o valor quando a tela aparece. */
export function Contando({ ate }: { ate: number }) {
  const [n, setN] = useState(() => (parado() ? ate : 0));
  useEffect(() => {
    if (parado()) return setN(ate);
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / 1400);
      setN(Math.round(ate * (1 - (1 - t) ** 3)));
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [ate]);
  return <>{n.toLocaleString('pt-BR')}</>;
}

/** Stories: avança sozinho, toque na esquerda volta, segurar pausa. */
/** A primeira imagem que carregar; sem nenhuma, nada. */
export function Banner({ fontes, classe }: { fontes?: (string | undefined)[]; classe: string }) {
  const [falhas, setFalhas] = useState<string[]>([]);
  const src = fontes?.find((f) => f && !falhas.includes(f));
  return src ? <img className={classe} src={src} alt="" onError={() => setFalhas((l) => [...l, src])} /> : null;
}

export function Stories({ telas, aoFechar }: { telas: Tela[]; aoFechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [mudo, setMudo] = useState(false);
  const desde = useRef(0);
  const n = Math.min(atual, telas.length - 1);
  const tela = telas[n]!;

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  // A música acompanha os stories: segurar pausa as duas coisas.
  useTrilha(tela.som, mudo || pausado, () => setMudo(true));

  const andar = (passo: number) => setAtual(Math.max(0, Math.min(telas.length - 1, n + passo)));

  return (
    <dialog ref={ref} className="stories" aria-label="Recap do ano" onClose={aoFechar}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') andar(1);
        if (e.key === 'ArrowLeft') andar(-1);
      }}>
      {/* Em tela grande, o mesmo banner desfocado preenche o que fica em volta do cartão. */}
      <Banner key={`atras-${tela.id}`} classe="stories__atras" fontes={tela.fundos} />
      <div className={pausado ? 'stories__cartao stories__cartao--pausado' : 'stories__cartao'} style={{ '--de': tela.cores[0], '--ate': tela.cores[1] } as CSSProperties}>
        <Banner key={`fundo-${tela.id}`} classe="stories__fundo" fontes={tela.fundos} />
        <ol className="stories__barras" aria-hidden>
          {telas.map((t, i) => (
            <li key={t.id} className={i < n ? 'stories__passou' : i === n ? 'stories__agora' : undefined}>
              <i onAnimationEnd={() => i === n && andar(1)} />
            </li>
          ))}
        </ol>
        <div className="stories__topo">
          <span>{pausado && <Pause size={14} aria-hidden />} {n + 1} de {telas.length}</span>
          <span className="stories__botoes">
            {telas.some((x) => x.som) && (
              <button type="button" onClick={() => setMudo(!mudo)} aria-label={mudo ? 'Ligar a música' : 'Desligar a música'}>
                {mudo ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
              </button>
            )}
            <button type="button" onClick={aoFechar} aria-label="Fechar o recap"><X size={20} aria-hidden /></button>
          </span>
        </div>
        <div className="stories__tela" key={tela.id} data-tela={tela.id}
          onPointerDown={() => { desde.current = Date.now(); setPausado(true); }}
          onPointerUp={(e) => {
            setPausado(false);
            // Segurar só pausa; um toque rápido troca de tela.
            if (Date.now() - desde.current > 300 || (e.target as HTMLElement).closest('button, a')) return;
            const caixa = e.currentTarget.getBoundingClientRect();
            andar(e.clientX - caixa.left < caixa.width / 3 ? -1 : 1);
          }}
          onPointerCancel={() => setPausado(false)}>
          {tela.conteudo}
        </div>
        <div className="stories__setas">
          <button type="button" onClick={() => andar(-1)} disabled={n === 0} aria-label="Anterior"><ChevronLeft size={20} aria-hidden /></button>
          <button type="button" onClick={() => andar(1)} disabled={n === telas.length - 1} aria-label="Próxima"><ChevronRight size={20} aria-hidden /></button>
        </div>
      </div>
    </dialog>
  );
}
