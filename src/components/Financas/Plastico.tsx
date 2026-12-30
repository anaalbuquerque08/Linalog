import { Wifi } from 'lucide-react';
import type { CartaoBanco } from '../../data/financasModelo';

/** O desenho de um cartão: a imagem enviada ou um feito com a cor dele. */
export function Plastico({ cartao, valor }: { cartao: CartaoBanco; valor?: string }) {
  return (
    <span className="plastico__face" style={{ '--plastico': cartao.cor } as React.CSSProperties}>
      {cartao.imagem ? <img src={cartao.imagem} alt="" /> : (
        <>
          <i className="plastico__chip" aria-hidden />
          <Wifi className="plastico__onda" size={20} aria-hidden />
          <span className="plastico__nome">{cartao.nome}</span>
        </>
      )}
      {valor && <b className="plastico__valor">{valor}</b>}
    </span>
  );
}
