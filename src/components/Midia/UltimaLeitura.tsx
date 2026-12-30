import { BookOpen } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { capaDoLivro, estaLendo, porcentoDe, type Livro } from '../../data/livrosModelo';
import './UltimoJogo.css';

/** Igual a jogo e série no texto e na barra; só a arte muda, porque capa de livro é em pé. */
export function UltimaLeitura({ id, dados }: { id: string; dados: Livro }) {
  const capa = capaDoLivro(dados);
  const lendo = estaLendo(dados);
  const porcento = lendo ? porcentoDe(dados) : 100;
  const pagina = dados.paginaAtual;
  const onde = lendo && pagina ? (dados.paginas ? `Página ${pagina} de ${dados.paginas}` : `Página ${pagina}`) : '';
  return (
    <Link className="cartao ultimo-jogo ultima-leitura" to={`/midia?ver=livros&livro=${id}`}>
      <div className="ultima-leitura__arte" style={capa ? ({ '--capa': `url("${capa}")` } as CSSProperties) : undefined}>
        {capa ? <img src={capa} alt="" /> : <BookOpen size={48} aria-hidden />}
      </div>
      <div className="ultimo-jogo__texto">
        <span className="ultimo-jogo__selo"><BookOpen size={18} aria-hidden /> {lendo ? 'Lendo agora' : 'Lido por último'}</span>
        <h2>{dados.titulo}</h2>
        <p>{[onde, dados.autor].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</p>
        <progress value={porcento} max={100} aria-label={`${porcento}% lido`} />
      </div>
    </Link>
  );
}
