import { Music } from 'lucide-react';
import type { ReactNode } from 'react';
import './Capa.css';

interface Props {
  titulo: string;
  /** Linha pequena acima do título */
  selo?: string;
  detalhe?: string;
  imagem?: string;
  icone?: ReactNode;
  /** Várias capas numa montagem, no lugar de uma imagem só. */
  montagem?: ReactNode[];
  /** A montagem mostra todas as peças em fileiras, e não só quatro. */
  mosaico?: boolean;
  /** Símbolo no canto, para dizer do que é o quadro mesmo com imagem. */
  marca?: ReactNode;
  /** Sem ação, o quadro só mostra. */
  aoAbrir?: () => void;
  link?: string;
}

/** Quadro visual: a imagem ocupa tudo e o texto fica por cima. */
export function Capa({ titulo, selo, detalhe, imagem, icone, montagem, mosaico, marca, aoAbrir, link }: Props) {
  const pecas = montagem?.slice(0, mosaico ? undefined : 4) ?? [];
  const conteudo = (
    <>
      {pecas.length > 0 ? <span className={mosaico ? 'capa__montagem capa__montagem--mosaico' : 'capa__montagem'} aria-hidden>{pecas}</span>
        : imagem ? <img src={imagem} alt="" loading="lazy" /> : <span className="capa__icone">{icone ?? <Music size={32} aria-hidden />}</span>}
      {imagem && marca && <span className="capa__marca">{marca}</span>}
      <span className="capa__texto">
        {selo && <span className="capa__selo">{selo}</span>}
        <strong>{titulo}</strong>
        {detalhe && <span>{detalhe}</span>}
      </span>
    </>
  );
  if (aoAbrir) return <button type="button" className="capa capa--clicavel" onClick={aoAbrir}>{conteudo}</button>;
  if (link) return <a className="capa capa--clicavel" href={link} target="_blank" rel="noreferrer">{conteudo}</a>;
  return <div className="capa">{conteudo}</div>;
}
