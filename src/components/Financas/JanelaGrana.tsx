// A janela das finanças, montada com as mesmas peças da janela de série: capa, coluna do lado e o meio.
import type { ReactNode } from 'react';
import { dinheiro } from '../../data/financas';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import '../Jogos/Jogos.css';
import '../Series/Series.css';

/** As linhas da capa, como as de uma série: o valor, o que há na conta e a barra de quanto isso pesa. */
export function Resumo({ valor, rotulo, antes, depois }: { valor: number; rotulo: string; antes?: number; depois?: number }) {
  const parte = antes && depois !== undefined ? Math.max(0, Math.min(1, depois / Math.max(antes, depois))) : 0;
  return (
    <>
      <small>{dinheiro(valor)}{antes !== undefined && depois !== undefined && ` · ${rotulo}: ${dinheiro(antes)}${valor ? ` → ${depois < 0 ? '−' : ''}${dinheiro(Math.abs(depois))}` : ''}`}</small>
      {antes !== undefined && <progress value={parte} max={1} aria-label={rotulo} />}
    </>
  );
}

interface Props {
  titulo: string;
  aoFechar: () => void;
  /** A foto da caixinha, no lugar do desenho. */
  imagem?: string;
  /** O que vai na capa, embaixo do título. */
  capa?: ReactNode;
  lado: ReactNode;
  children: ReactNode;
}

export function JanelaGrana({ titulo, aoFechar, imagem, capa, lado, children }: Props) {
  return (
    <Janela titulo={titulo} aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}
      topo={(
        <div className="serie__capa grana__capa">
          {imagem && <img className="grana__foto" src={imagem} alt="" />}
          <div className="serie__titulo">
            <strong aria-hidden>{titulo}</strong>
            {capa}
          </div>
        </div>
      )}>
      <div className="ficha__dados serie grana">
        <aside className="serie__lado">{lado}</aside>
        <div className="serie__meio">{children}</div>
      </div>
    </Janela>
  );
}
