import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { recapDeFilmes } from '../../data/filmesModelo';
import { imagemTmdb } from '../../data/tmdb';
import { Carrossel } from '../Carrossel/Carrossel';
import { juntosNosFilmes } from '../../data/companhia';
import { RecapCompanhia } from '../Companhia/RecapCompanhia';
import '../Series/Recap.css';
import { quantosFilmes, type Guardado } from './guardar';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ordem = (n: number) => ({ '--n': n }) as CSSProperties;
const diaEMes = (d: string) => `${Number(d.slice(8, 10))} de ${MESES[Number(d.slice(5, 7)) - 1]}`;

const Poster = ({ item, abrir, n = 0 }: { item: Guardado; abrir: (id: string) => void; n?: number }) => (
  <button type="button" className="recap__poster" style={ordem(n)} onClick={() => abrir(item.id)} title={item.dados.nome} aria-label={item.dados.nome}>
    {item.dados.capa ? <img src={imagemTmdb(item.dados.capa, 342)} alt="" loading="lazy" /> : <span>{item.dados.nome}</span>}
  </button>
);

/** Uma fileira que se arrasta; "Ver todos" abre tudo. */
function Fileira({ titulo, itens, abrir, legenda }: { titulo: string; itens: Guardado[]; abrir: (id: string) => void; legenda?: (m: Guardado) => ReactNode }) {
  const [aberta, setAberta] = useState(false);
  if (!itens.length) return null;
  const filhos = itens.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} n={n} />{legenda?.(m)}</li>);
  return (
    <section className="recap__quadro recap__quadro--metade">
      <h3>{titulo}</h3>
      {aberta ? <ul className="recap__trilho recap__trilho--aberto">{filhos}</ul> : <Carrossel total={itens.length} porVez={8} className="recap__trilho">{filhos}</Carrossel>}
      {itens.length > 6 && <button type="button" className="recap__mais" aria-expanded={aberta} onClick={() => setAberta((v) => !v)}>{aberta ? 'Mostrar menos' : `Ver todos · ${itens.length}`}</button>}
    </section>
  );
}

function Colunas({ valores, nomes }: { valores: number[]; nomes: string[] }) {
  const maior = Math.max(1, ...valores);
  return (
    <ol className="recap__colunas">
      {valores.map((n, i) => (
        <li key={nomes[i]} title={`${nomes[i]}: ${quantosFilmes(n)}`} aria-label={`${nomes[i]}: ${quantosFilmes(n)}`}>
          <span><i style={{ height: `${(n / maior) * 100}%`, ...ordem(i) }}>{n === maior && <b>{n}</b>}</i></span>
          <small aria-hidden>{nomes[i].slice(0, 3)}</small>
        </li>
      ))}
    </ol>
  );
}

/** A retrospectiva de um ano em filmes. */
export function RecapFilmes({ ano, filmes, abrir }: { ano: string; filmes: Guardado[]; abrir: (id: string) => void }) {
  const r = recapDeFilmes(filmes, ano);
  const raiz = useRef<HTMLDivElement>(null);
  const todos = r.doAno.map((x) => x.item);
  const campeao = todos[0];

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
  }, [ano, todos.length]);

  if (!campeao) return <p className="jogos__nota">Nada com data em {ano}.</p>;

  const reviu = r.doAno.filter((x) => x.item.dados.vistas.some((d, n) => n > 0 && d.startsWith(ano)));
  const horas = Math.round(r.minutos / 60);
  const notas = todos.filter((m) => m.dados.nota).sort((a, b) => b.dados.nota! - a.dados.nota!);
  const comPersonagem = todos.filter((m) => m.dados.opiniao?.personagem?.trim());
  const resenhas = todos.filter((m) => m.dados.resenha?.trim()).slice(0, 4);
  const noCinema = todos.filter((m) => m.dados.opiniao?.ritmo === 'No cinema');

  return (
    <div className="recap" ref={raiz}>
      <section className="recap__quadro recap__quadro--abre">
        <p>Sua retrospectiva de filmes</p>
        <h2>{ano}</h2>
        <p><strong>{todos.length}</strong> {todos.length === 1 ? 'filme' : 'filmes'}{horas > 0 && <> em <strong>{horas}</strong> {horas === 1 ? 'hora' : 'horas'}</>}</p>
        {r.revistos > 0 && <p><strong>{r.revistos}</strong> {r.revistos === 1 ? 'vez revendo' : 'vezes revendo'}</p>}
      </section>

      <button type="button" className="recap__quadro recap__campea" onClick={() => abrir(campeao.id)}>
        {(campeao.dados.fundo ?? campeao.dados.capa) && <img src={imagemTmdb(campeao.dados.fundo ?? campeao.dados.capa, 780)} alt="" />}
        <span><small>O filme do seu ano</small><strong>{campeao.dados.nome}</strong></span>
      </button>

      {r.generos.length > 0 && (
        <section className="recap__quadro">
          <h3>Seu gênero favorito foi</h3>
          <p className="recap__grande">{r.generos[0][0]}</p>
          <ul className="recap__barras">
            {r.generos.slice(0, 5).map(([genero, n], i) => (
              <li key={genero}><span>{genero}</span><i><i style={{ width: `${(n / r.generos[0][1]) * 100}%`, ...ordem(i) }} /></i><small>{n}</small></li>
            ))}
          </ul>
        </section>
      )}

      {r.meses.some(Boolean) && <section className="recap__quadro"><h3>Seu ritmo</h3><Colunas valores={r.meses} nomes={MESES} /></section>}

      {r.primeira && (
        <>
          <section className="recap__quadro">
            <h3>Seu dia de cinema</h3>
            <p>Você vê mais filmes em <strong>{SEMANA[r.semana.indexOf(Math.max(...r.semana))]}</strong></p>
            <Colunas valores={r.semana} nomes={SEMANA} />
          </section>
          <section className="recap__quadro">
            <h3>Como começou e terminou</h3>
            <ul className="recap__pontas">
              {[['O primeiro do ano', r.primeira], ['O último do ano', r.ultima!]].map(([rotulo, m], n) => {
                const { item, dia } = m as NonNullable<typeof r.primeira>;
                return (
                  <li key={rotulo as string}>
                    <Poster item={item} abrir={abrir} n={n} />
                    <small>{rotulo as string}</small><strong>{item.dados.nome}</strong><small>{diaEMes(dia)}</small>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}

      <RecapCompanhia juntos={juntosNosFilmes(filmes, ano)} um="sessão" varios="sessões" abrir={abrir}
        titulos={new Map(filmes.map((m) => [m.id, m.dados]))} />

      <Fileira titulo="Seus queridinhos" itens={todos.filter((m) => m.dados.favorito)} abrir={abrir} />
      <Fileira titulo="Você não cansa de rever" itens={reviu.map((x) => x.item)} abrir={abrir} />
      <Fileira titulo={`Vistos pela primeira vez em ${ano}`} itens={r.estreias} abrir={abrir} />
      <Fileira titulo="Suas notas mais altas" itens={notas} abrir={abrir} legenda={(m) => <strong aria-label={`${m.dados.nota} de 5`}>{'★'.repeat(m.dados.nota!)}</strong>} />
      <Fileira titulo="Seus personagens favoritos" itens={comPersonagem} abrir={abrir} legenda={(m) => <strong>{m.dados.opiniao!.personagem}</strong>} />
      <Fileira titulo="Sessões no cinema" itens={noCinema} abrir={abrir} />
      <Fileira titulo="Você recomenda" itens={todos.filter((m) => m.dados.opiniao?.recomenda === 'sim')} abrir={abrir} />

      {resenhas.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Nas suas palavras</h3>
          <ul className="recap__palavras">
            {resenhas.map((m) => <li key={m.id}><blockquote>{m.dados.resenha!.trim()}</blockquote><small>{m.dados.nome}</small></li>)}
          </ul>
        </section>
      )}

      <Fileira titulo={`Tudo o que você viu em ${ano}`} itens={todos} abrir={abrir} />
    </div>
  );
}
