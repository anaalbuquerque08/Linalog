import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { recapDeLivros, type Livro } from '../../data/livrosModelo';
import { Carrossel } from '../Carrossel/Carrossel';
import '../Series/Recap.css';
import { CapaLivro } from './CapaLivro';

type Guardado = { id: string; dados: Livro };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ordem = (n: number) => ({ '--n': n }) as CSSProperties;
const quantos = (n: number) => `${n} ${n === 1 ? 'livro' : 'livros'}`;
const diaEMes = (d: string) => `${Number(d.slice(8, 10))} de ${MESES[Number(d.slice(5, 7)) - 1]}`;

const Poster = ({ item, abrir, n = 0 }: { item: Guardado; abrir: (id: string) => void; n?: number }) => (
  <button type="button" className="recap__poster" style={ordem(n)} onClick={() => abrir(item.id)} title={item.dados.titulo} aria-label={item.dados.titulo}>
    <CapaLivro livro={item.dados} />
  </button>
);

function Fileira({ titulo, itens, abrir, legenda }: { titulo: string; itens: Guardado[]; abrir: (id: string) => void; legenda?: (m: Guardado) => ReactNode }) {
  if (!itens.length) return null;
  return (
    <section className="recap__quadro recap__quadro--metade">
      <h3>{titulo}</h3>
      <Carrossel total={itens.length} porVez={8} className="recap__trilho">
        {itens.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} n={n} />{legenda?.(m)}</li>)}
      </Carrossel>
    </section>
  );
}

/** A retrospectiva de um ano em livros. */
export function RecapLivros({ ano, livros, abrir }: { ano: string; livros: Guardado[]; abrir: (id: string) => void }) {
  const r = recapDeLivros(livros, ano);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const olho = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('visivel');
        olho.unobserve(e.target);
      }
    }, { threshold: 0.15 });
    raiz.current?.querySelectorAll('.recap__quadro').forEach((q) => olho.observe(q));
    return () => olho.disconnect();
  }, [ano, r.doAno.length]);

  const campeao = r.doAno[0];
  if (!campeao) return <p className="jogos__nota">Nada com data em {ano}.</p>;
  const maiorMes = Math.max(1, ...r.meses);
  const resenhas = r.doAno.filter((m) => m.dados.resenha?.trim()).slice(0, 4);

  return (
    <div className="recap" ref={raiz}>
      <section className="recap__quadro recap__quadro--abre">
        <p>Sua retrospectiva de livros</p>
        <h2>{ano}</h2>
        <p><strong>{r.doAno.length}</strong> {r.doAno.length === 1 ? 'livro' : 'livros'}{r.paginas > 0 && <> em <strong>{r.paginas.toLocaleString('pt-BR')}</strong> páginas</>}</p>
      </section>

      <button type="button" className="recap__quadro recap__campea" onClick={() => abrir(campeao.id)}>
        {campeao.dados.capa && <img src={campeao.dados.capa} alt="" />}
        <span><small>O livro do seu ano</small><strong>{campeao.dados.titulo}</strong></span>
      </button>

      {r.autores.length > 0 && (
        <section className="recap__quadro">
          <h3>Quem você mais leu</h3>
          <p className="recap__grande">{r.autores[0]![0]}</p>
          <ul className="recap__barras">
            {r.autores.slice(0, 5).map(([autor, n], i) => (
              <li key={autor}><span>{autor}</span><i><i style={{ width: `${(n / r.autores[0]![1]) * 100}%`, ...ordem(i) }} /></i><small>{n}</small></li>
            ))}
          </ul>
        </section>
      )}

      {r.meses.some(Boolean) && (
        <section className="recap__quadro">
          <h3>Seu ritmo</h3>
          <ol className="recap__colunas">
            {r.meses.map((n, i) => (
              <li key={MESES[i]} title={`${MESES[i]}: ${quantos(n)}`} aria-label={`${MESES[i]}: ${quantos(n)}`}>
                <span><i style={{ height: `${(n / maiorMes) * 100}%`, ...ordem(i) }}>{n === maiorMes && <b>{n}</b>}</i></span>
                <small aria-hidden>{MESES[i]!.slice(0, 3)}</small>
              </li>
            ))}
          </ol>
        </section>
      )}

      {r.primeiro && (
        <section className="recap__quadro">
          <h3>Como começou e terminou</h3>
          <ul className="recap__pontas">
            {[['O primeiro do ano', r.primeiro], ['O último do ano', r.ultimo!]].map(([rotulo, x], n) => {
              const { item, dia } = x as NonNullable<typeof r.primeiro>;
              return (
                <li key={rotulo as string}>
                  <Poster item={item} abrir={abrir} n={n} />
                  <small>{rotulo as string}</small><strong>{item.dados.titulo}</strong><small>{diaEMes(dia)}</small>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Fileira titulo="Seus queridinhos" itens={r.doAno.filter((m) => m.dados.favorito)} abrir={abrir} />
      <Fileira titulo="Suas notas mais altas" itens={r.doAno.filter((m) => m.dados.nota)} abrir={abrir}
        legenda={(m) => <strong>★ {m.dados.nota!.toLocaleString('pt-BR')}</strong>} />

      {resenhas.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Nas suas palavras</h3>
          <ul className="recap__palavras">
            {resenhas.map((m) => <li key={m.id}>{m.dados.resenhaTitulo && <strong>{m.dados.resenhaTitulo}</strong>}<blockquote>{m.dados.resenha!.trim()}</blockquote><small>{m.dados.titulo}</small></li>)}
          </ul>
        </section>
      )}

      <Fileira titulo={`Tudo o que você leu em ${ano}`} itens={r.doAno} abrir={abrir} />
    </div>
  );
}
