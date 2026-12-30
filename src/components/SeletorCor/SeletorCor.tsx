// Escolha de cor no visual do app: a janela do navegador não aceita estilo.
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { deHex, paraHex, type Hsv } from './cores';
import './SeletorCor.css';

// Cartela pronta: neutros na primeira linha, depois cada cor do claro ao escuro (uma por coluna).
const CARTELA = [
  '#ffffff', '#e7e5e4', '#c9c5c1', '#a8a29e', '#78716c', '#57534e', '#3a3632', '#111111',
  '#fbcfe8', '#fecaca', '#fed7aa', '#fde68a', '#d9f99d', '#a7f3d0', '#bfdbfe', '#ddd6fe',
  '#f472b6', '#f87171', '#fb923c', '#facc15', '#84cc16', '#2dd4bf', '#60a5fa', '#a78bfa',
  '#db2777', '#dc2626', '#ea580c', '#ca8a04', '#4d7c0f', '#0f766e', '#2563eb', '#7c3aed',
  '#831843', '#7f1d1d', '#7c2d12', '#713f12', '#365314', '#134e4a', '#1e3a8a', '#4c1d95',
];
const entre = (n: number) => Math.min(1, Math.max(0, n));

export function SeletorCor({ valor: recebido, aoMudar, rotulo }: { valor: string; aoMudar: (cor: string) => void; rotulo: string }) {
  // Um registro antigo pode estar sem cor; o aviso diz qual.
  if (recebido === undefined) console.warn(`Sem cor: ${rotulo}`);
  const valor = recebido ?? '#888888';
  const janela = useRef<HTMLDialogElement>(null);
  const [aberto, setAberto] = useState(false);
  // O matiz fica guardado aqui: num cinza, o código da cor não diz qual era.
  const [hsv, setHsv] = useState<Hsv>(() => deHex(valor) ?? [0, 0, 0]);
  const [texto, setTexto] = useState(valor);
  const [misturando, setMisturando] = useState(false);

  const abrir = () => {
    setHsv(deHex(valor) ?? [0, 0, 0]);
    setTexto(valor);
    setMisturando(false);
    setAberto(true);
    janela.current?.showModal();
  };
  const escolher = (novo: Hsv) => {
    setHsv(novo);
    setTexto(paraHex(novo));
    aoMudar(paraHex(novo));
  };
  const usar = (hex: string) => {
    setTexto(hex);
    const lida = deHex(hex);
    if (!lida) return;
    setHsv(lida);
    aoMudar(paraHex(lida));
  };
  const apontar = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const caixa = e.currentTarget.getBoundingClientRect();
    escolher([hsv[0], entre((e.clientX - caixa.left) / caixa.width), 1 - entre((e.clientY - caixa.top) / caixa.height)]);
  };
  const setas = (e: KeyboardEvent) => {
    const passo = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
    if (!passo) return;
    e.preventDefault();
    escolher([hsv[0], entre(hsv[1] + passo[0]), entre(hsv[2] + passo[1])]);
  };

  return (
    <>
      <button type="button" className="seletor-cor__bola" style={{ background: valor }} aria-label={rotulo} title={rotulo} onClick={abrir} />
      {createPortal(<dialog ref={janela} className="seletor-cor" aria-label={rotulo} onClose={(e) => e.target === e.currentTarget && setAberto(false)}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {aberto && (
          <div className="seletor-cor__corpo">
            <strong>{rotulo}</strong>
            <div className="seletor-cor__sugestoes">
              {CARTELA.map((cor) => (
                <button key={cor} type="button" style={{ background: cor }} aria-label={`Cor ${cor}`} aria-pressed={paraHex(hsv) === cor} onClick={() => usar(cor)} />
              ))}
            </div>
            <button type="button" className="seletor-cor__outra" aria-expanded={misturando} onClick={() => setMisturando(!misturando)}>Outra cor</button>
            {misturando && (
              <>
                <div className="seletor-cor__campo" role="slider" tabIndex={0} aria-label="Intensidade e brilho (use as setas)" aria-valuetext={texto}
                  aria-valuenow={Math.round(hsv[1] * 100)} style={{ '--matiz': paraHex([hsv[0], 1, 1]) } as CSSProperties}
                  onPointerDown={apontar} onPointerMove={apontar} onKeyDown={setas}>
                  <i style={{ left: `${hsv[1] * 100}%`, top: `${(1 - hsv[2]) * 100}%`, background: paraHex(hsv) }} />
                </div>
                <input className="seletor-cor__matiz" type="range" min={0} max={359} value={Math.round(hsv[0])} aria-label="Tom"
                  onChange={(e) => escolher([Number(e.target.value), hsv[1], hsv[2]])} />
                <input className="seletor-cor__codigo" type="text" value={texto} maxLength={7} spellCheck={false} aria-label="Código da cor" onChange={(e) => usar(e.target.value)} />
              </>
            )}
            <div className="seletor-cor__rodape">
              <span style={{ background: paraHex(hsv) }} aria-hidden />
              <button type="button" onClick={() => janela.current?.close()}>Pronto</button>
            </div>
          </div>
        )}
      </dialog>, document.body)}
    </>
  );
}
