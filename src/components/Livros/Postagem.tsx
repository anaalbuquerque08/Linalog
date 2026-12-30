// Uma atualização de leitura, no desenho das resenhas: capa, nome, barrinha no lugar das estrelas e etiquetas.
import { Flame, PenLine } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { capaDoLivro, type Atualizacao, type Livro } from '../../data/livrosModelo';
import { Estrelas } from './Estrelas';

/** 'AAAA-MM-DD' como 'dd/mm/aaaa'. */
const emData = (d: string) => d.split('-').reverse().join('/');

/** A resenha no mesmo cartão: capa, nome, estrelas e o texto. */
export function ResenhaLivro({ livro, abrir }: { livro: Livro; abrir: () => void }) {
  const [inteiro, setInteiro] = useState(false);
  const endereco = capaDoLivro(livro);
  const texto = livro.resenha!.trim();
  return (
    <li className="resenha leitura">
      <button type="button" className="resenha__capa" onClick={abrir} aria-label={`Abrir ${livro.titulo}`}>
        {endereco && <img className="resenha__poster" src={endereco} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />}
      </button>
      <div className="resenha__corpo">
        <div className="leitura__topo">
          <div className="leitura__nome">
            <span className="leitura__tipo"><PenLine size={13} aria-hidden />Resenha</span>
            <h3>{livro.titulo}</h3>
            {livro.autor && <span className="leitura__autor">{livro.autor}</span>}
          </div>
        </div>
        <Estrelas nota={livro.nota} />
        {livro.resenhaTitulo?.trim() && <h4 className="resenha__titulo">{livro.resenhaTitulo}</h4>}
        <blockquote className="leitura__fala"><p className={inteiro ? undefined : 'resenha__curta'}>{texto}</p></blockquote>
        {(texto.length > 240 || texto.split('\n').length > 3) && <button type="button" className="resenha__mais" onClick={() => setInteiro((v) => !v)}>{inteiro ? 'Ver menos' : 'Ler tudo'}</button>}
        {livro.resenhaEm && <time className="leitura__data" dateTime={livro.resenhaEm}>{emData(livro.resenhaEm)}</time>}
      </div>
    </li>
  );
}

/** Quanto andou desde a atualização anterior do mesmo livro, com um incentivo do tamanho do avanço. */
function avanco(livro: Livro, a: Atualizacao) {
  const lista = livro.atualizacoes ?? [];
  const antes = lista[lista.findIndex((x) => x.id === a.id) + 1];
  if (!antes) return undefined;
  const emPaginas = a.pagina !== undefined && antes.pagina !== undefined;
  const n = emPaginas ? a.pagina! - antes.pagina! : a.porcento - antes.porcento;
  if (n <= 0) return undefined;
  // Sem páginas, 1% vale mais ou menos 3 delas.
  const paginas = emPaginas ? n : n * 3;
  const frase = paginas >= 100 ? 'Devorando o livro!' : paginas >= 50 ? 'Que ritmo!' : paginas >= 20 ? 'Mandou bem!' : 'Segue firme!';
  return { quanto: emPaginas ? `+${n} ${n === 1 ? 'página' : 'páginas'}` : `+${n}%`, frase };
}

export function Postagem({ livro, atualizacao: a, acoes, abrir }: { livro: Livro; atualizacao: Atualizacao; acoes?: ReactNode; abrir?: () => void }) {
  const endereco = capaDoLivro(livro);
  const capa = endereco && <img className="resenha__poster" src={endereco} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />;
  const [tipo, rotulo] = a.porcento >= 100 ? ['lido', 'Terminei'] : livro.situacao === 'relendo' ? ['relendo', 'Relendo'] : ['lendo', 'Lendo'];
  const mais = avanco(livro, a);
  return (
    <li className="resenha leitura">
      {abrir
        ? <button type="button" className="resenha__capa" onClick={abrir} aria-label={`Abrir ${livro.titulo}`}>{capa}</button>
        : <span className="resenha__capa">{capa}</span>}
      <div className="resenha__corpo">
        {/* Não usar <header> aqui: dentro da janela ele herda o estilo do título. */}
        <div className="leitura__topo">
          <div className="leitura__nome">
            <span className="leitura__tipo"><i className={`livro__cor livro__tag--${tipo}`} aria-hidden />{rotulo}</span>
            <h3>{livro.titulo}{a.humor && <span className="leitura__humor">{a.humor}</span>}</h3>
            {livro.autor && <span className="leitura__autor">{livro.autor}</span>}
          </div>
          {mais && (
            <div className="leitura__wow">
              <Flame size={16} aria-hidden />
              <strong>{mais.quanto}</strong>
              <small>{mais.frase}</small>
            </div>
          )}
        </div>
        <div className="leitura__quanto">
          <progress value={a.porcento} max={100} aria-label={`${a.porcento}% lido`} />
          <span>{a.pagina !== undefined && (livro.paginas ? `${a.pagina} de ${livro.paginas}` : `Página ${a.pagina}`)}</span>
          <strong>{a.porcento}%</strong>
        </div>
        {a.texto && <blockquote className="leitura__fala"><p>{a.texto}</p></blockquote>}
        <div className="leitura__pe">
          {acoes}
          <time className="leitura__data" dateTime={a.data}>{emData(a.data)}</time>
        </div>
      </div>
    </li>
  );
}
