import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { curiosidadesDoAno, descobertaEm, lugaresDe, recapDoAno, type Serie } from '../../data/seriesModelo';
import { Carrossel } from '../Carrossel/Carrossel';
import { detalhesDaSerie, imagemTmdb, type Detalhes } from '../../data/tmdb';
import { Icone, logosDe } from './Servicos';
import { juntosNasSeries } from '../../data/companhia';
import { RecapCompanhia } from '../Companhia/RecapCompanhia';
import './Recap.css';

type Item = { id: string; dados: Serie };

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const Poster = ({ item, abrir, estilo }: { item: Item; abrir: (id: string) => void; estilo?: CSSProperties }) => (
  <button type="button" className="recap__poster" style={estilo} onClick={() => abrir(item.id)} title={item.dados.nome} aria-label={item.dados.nome}>
    {item.dados.capa ? <img src={imagemTmdb(item.dados.capa, 342)} alt="" loading="lazy" /> : <span>{item.dados.nome}</span>}
  </button>
);

/** Marca cada quadro quando ele aparece na tela, para as animações começarem na hora certa. */
function useAoAparecer(raiz: RefObject<HTMLElement | null>, chave: string) {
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
  }, [raiz, chave]);
}

/** O número sobe de zero até o total. */
function Contador({ ate }: { ate: number }) {
  const [n, setN] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? ate : 0));
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setN(ate);
    const inicio = performance.now();
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = Math.min(1, (agora - inicio) / 1400);
      setN(Math.round(ate * (1 - (1 - t) ** 3)));
      if (t < 1) quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [ate]);
  return <strong>{n.toLocaleString('pt-BR')}</strong>;
}

const vezesEm = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;
const mesDe = (data: string) => (data.length > 4 ? `${MESES[Number(data.slice(5, 7)) - 1]} de ${data.slice(0, 4)}` : data);

const ordem = (n: number) => ({ '--n': n }) as CSSProperties;

const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const diaEMes = (data: string) => `${Number(data.slice(8, 10))} de ${MESES[Number(data.slice(5, 7)) - 1]}`;

/** Uma fileira que se arrasta; "Ver todas" abre tudo. */
function Fileira({ children }: { children: ReactNode[] }) {
  const [aberta, setAberta] = useState(false);
  const total = children.length;
  return (
    <>
      {aberta ? <ul className="recap__trilho recap__trilho--aberto">{children}</ul>
        : <Carrossel total={total} porVez={8} className="recap__trilho">{children}</Carrossel>}
      {total > 6 && <button type="button" className="recap__mais" aria-expanded={aberta} onClick={() => setAberta((v) => !v)}>{aberta ? 'Mostrar menos' : `Ver todas · ${total}`}</button>}
    </>
  );
}

/** Cada serviço com o seu logo e quantas séries do ano passam nele. */
function Lugares({ series }: { series: Item[] }) {
  const porNome = new Map<string, Item[]>();
  for (const m of series) for (const nome of lugaresDe(m.dados)) porNome.set(nome, [...(porNome.get(nome) ?? []), m]);
  const lugares = [...porNome].sort((a, b) => b[1].length - a[1].length).slice(0, 6);
  const [detalhes, setDetalhes] = useState<Detalhes[]>([]);
  const logos = logosDe(detalhes);
  const chave = lugares.map(([nome, s]) => `${nome}:${s[0].id}`).join('|');

  // Uma série de cada serviço basta para saber o logo dele.
  useEffect(() => {
    let vale = true;
    for (const id of new Set(lugares.map(([, s]) => s[0].id))) {
      detalhesDaSerie(Number(id)).then((d) => vale && setDetalhes((antes) => [...antes, d])).catch(() => {});
    }
    return () => void (vale = false);
  }, [chave]);

  if (!lugares.length) return null;
  return (
    <section className="recap__quadro recap__quadro--metade">
      <h3>Onde estão as suas séries</h3>
      <ul className="recap__lugares">
        {lugares.map(([nome, s], n) => (
          <li key={nome} style={ordem(n)}>
            <Icone nome={nome} logo={logos[nome]} />
            <strong>{nome}</strong>
            <small>{s.length} {s.length === 1 ? 'série' : 'séries'}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A retrospectiva de um ano, em quadros coloridos. */
export function Recap({ ano, minhas, abrir }: { ano: string; minhas: Item[]; abrir: (id: string) => void }) {
  const r = recapDoAno(minhas, ano);
  const maiorMes = Math.max(1, ...r.meses);
  const auge = r.meses.indexOf(maiorMes);
  const maiorGenero = r.generos[0]?.[1] ?? 1;
  const [campea, ...outras] = r.top;
  const total = r.finalizadas.length + r.semTerminar.length;
  const terminadas = total ? Math.round((r.finalizadas.length / total) * 100) : 0;
  const raiz = useRef<HTMLDivElement>(null);
  useAoAparecer(raiz, `${ano}-${r.series}`);

  // O que a pessoa respondeu sobre as séries que passaram por este ano.
  const doAno = [...new Map([...r.finalizadas, ...r.semTerminar, ...r.revistas.map((x) => x.item)].map((m) => [m.id, m])).values()];
  const personagens = doAno.filter((m) => m.dados.opiniao?.personagem?.trim());
  const indico = doAno.filter((m) => m.dados.opiniao?.recomenda === 'sim');
  const palavras = doAno.filter((m) => m.dados.resenha?.trim()).slice(0, 4);
  // Os destaques e sentimentos mais marcados no ano.
  const marcas = doAno.flatMap((m) => [...(m.dados.opiniao?.destaques ?? []), ...(m.dados.opiniao?.sentimentos ?? [])]);
  const ganharam = [...new Set(marcas)].map((nome) => [nome, marcas.filter((x) => x === nome).length] as const).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const c = curiosidadesDoAno(minhas, ano);
  const diaFavorito = c.semana.indexOf(Math.max(...c.semana));
  const descobertas = minhas.filter((m) => descobertaEm(m.dados)?.startsWith(ano));
  const casais = doAno.filter((m) => m.dados.opiniao?.casal?.trim());
  const notas = doAno.filter((m) => m.dados.nota).sort((a, b) => b.dados.nota! - a.dados.nota!).slice(0, 6);

  if (!campea && !r.revistas.length) return <p className="jogos__nota">Nada com data em {ano}.</p>;

  return (
    <div className="recap" ref={raiz}>
      <section className="recap__quadro recap__quadro--abre">
        <p>Sua retrospectiva</p>
        <h2>{ano}</h2>
        <p><Contador ate={r.episodios} /> {r.episodios === 1 ? 'episódio' : 'episódios'} de <strong>{r.series}</strong> {r.series === 1 ? 'série' : 'séries'}</p>
        {r.revistos > 0 && <p>e mais <strong>{r.revistos.toLocaleString('pt-BR')}</strong> revendo</p>}
      </section>

      {campea && <button type="button" className="recap__quadro recap__campea" onClick={() => abrir(campea.item.id)}>
        {(campea.item.dados.fundo ?? campea.item.dados.capa) && <img src={imagemTmdb(campea.item.dados.fundo ?? campea.item.dados.capa, 780)} alt="" />}
        <span>
          <small>A série do seu ano</small>
          <strong>{campea.item.dados.nome}</strong>
          <small>{campea.episodios} {campea.episodios === 1 ? 'episódio' : 'episódios'}</small>
        </span>
      </button>}

      {outras.length > 0 && (
        <section className="recap__quadro recap__quadro--top">
          <h3>Seu top {r.top.length}</h3>
          <ol>
            {r.top.map(({ item, episodios }, n) => (
              <li key={item.id} style={ordem(n)}>
                <b aria-hidden>{n + 1}</b>
                <Poster item={item} abrir={abrir} />
                <small>{episodios} ep.</small>
              </li>
            ))}
          </ol>
        </section>
      )}

      {c.dias > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Seu ano em dias</h3>
          <ul className="recap__numeros">
            <li><Contador ate={c.dias} /> <small>{c.dias === 1 ? 'dia com série' : 'dias com série'}</small></li>
            <li><Contador ate={c.maratona} /> <small>{c.maratona === 1 ? 'dia seguido' : 'dias seguidos'} na maior maratona</small></li>
            <li><Contador ate={c.recorde!.episodios} /> <small>{c.recorde!.episodios === 1 ? 'episódio' : 'episódios'} no recorde, em {diaEMes(c.recorde!.dia)}</small></li>
          </ul>
          <div className="recap__recorde">{c.recorde!.series.slice(0, 6).map((m, n) => <Poster key={m.id} item={m} abrir={abrir} estilo={ordem(n)} />)}</div>
        </section>
      )}

      {c.dias > 0 && (
        <section className="recap__quadro">
          <h3>Seu dia de maratonar</h3>
          <p>Você assiste mais em <strong>{SEMANA[diaFavorito]}</strong></p>
          <ol className="recap__colunas">
            {c.semana.map((n, d) => (
              <li key={SEMANA[d]} title={`${SEMANA[d]}: ${n} episódios`} aria-label={`${SEMANA[d]}: ${n} episódios`}>
                <span><i style={{ height: `${(n / c.semana[diaFavorito]) * 100}%`, ...ordem(d) }}>{d === diaFavorito && <b>{n}</b>}</i></span>
                <small aria-hidden>{SEMANA[d].slice(0, 3)}</small>
              </li>
            ))}
          </ol>
        </section>
      )}

      {c.primeira && (
        <section className="recap__quadro">
          <h3>Como começou e terminou</h3>
          <ul className="recap__pontas">
            {[['A primeira do ano', c.primeira], ['A última do ano', c.ultima!]].map(([rotulo, m], n) => {
              const { item, dia } = m as NonNullable<typeof c.primeira>;
              return (
                <li key={rotulo as string}>
                  <Poster item={item} abrir={abrir} estilo={ordem(n)} />
                  <small>{rotulo as string}</small>
                  <strong>{item.dados.nome}</strong>
                  <small>{diaEMes(dia)}</small>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="recap__quadro recap__quadro--meses">
        <h3>Seu ritmo</h3>
        <p>Auge em <strong>{MESES[auge]}</strong>, com {maiorMes} {maiorMes === 1 ? 'episódio' : 'episódios'}</p>
        <ol className="recap__colunas">
          {r.meses.map((n, m) => (
            <li key={MESES[m]} title={`${MESES[m]}: ${n} episódios`} aria-label={`${MESES[m]}: ${n} episódios`}>
              <span><i style={{ height: `${(n / maiorMes) * 100}%`, ...ordem(m) }}>{m === auge && <b>{n}</b>}</i></span>
              <small aria-hidden>{MESES[m].slice(0, 3)}</small>
            </li>
          ))}
        </ol>
      </section>

      {r.generos.length > 0 && (
        <section className="recap__quadro recap__quadro--generos">
          <div className="recap__genero">
            <div>
              <h3>Seu gênero favorito foi</h3>
              <p className="recap__grande">{r.generos[0][0]}</p>
              {r.doGenero && <p>e <strong>{r.doGenero.dados.nome}</strong> puxou a fila</p>}
            </div>
            {r.doGenero && <Poster item={r.doGenero} abrir={abrir} />}
          </div>
          <ul className="recap__barras">
            {r.generos.slice(0, 5).map(([genero, n], i) => (
              <li key={genero}>
                <span>{genero}</span>
                <i><i style={{ width: `${(n / maiorGenero) * 100}%`, ...ordem(i) }} /></i>
                <small>{n}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.queridinhas.length > 0 && (
        <section className="recap__quadro recap__quadro--queridinhas">
          <h3>Suas séries queridinhas</h3>
          <Carrossel total={r.queridinhas.length} porVez={3} className="recap__queridinhas">
            {r.queridinhas.map(({ item, desde, episodios, vezes }) => (
              <li key={item.id}>
                <button type="button" onClick={() => abrir(item.id)}>
                  {(item.dados.fundo ?? item.dados.capa) && <img src={imagemTmdb(item.dados.fundo ?? item.dados.capa, 780)} alt="" loading="lazy" />}
                  <span>
                    <strong>{item.dados.nome}</strong>
                    {desde && <small>Você descobriu em {mesDe(desde)}</small>}
                    <small>{episodios} episódios vistos</small>
                    {vezes > 0 && <b>{vezes === 1 ? `Reviu em ${ano}` : `Reviu ${vezesEm(vezes)} em ${ano}`}</b>}
                  </span>
                </button>
              </li>
            ))}
          </Carrossel>
        </section>
      )}

      {descobertas.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Descobertas de {ano} · {descobertas.length}</h3>
          <Fileira>{descobertas.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} estilo={ordem(n)} /></li>)}</Fileira>
        </section>
      )}

      {notas.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Suas notas mais altas</h3>
          <Fileira>
            {notas.map((m, n) => (
              <li key={m.id} style={ordem(n)}>
                <Poster item={m} abrir={abrir} estilo={ordem(n)} />
                <strong aria-label={`${m.dados.nota} de 5`}>{'★'.repeat(m.dados.nota!)}</strong>
                <small>{m.dados.nome}</small>
              </li>
            ))}
          </Fileira>
        </section>
      )}

      {r.revistas.length > 0 && (
        <section className="recap__quadro recap__quadro--revistas">
          <h3>Você não cansa de rever</h3>
          <Fileira>
            {r.revistas.map(({ item, episodios, vezes }, n) => (
              <li key={item.id} style={ordem(n)}>
                <Poster item={item} abrir={abrir} estilo={ordem(n)} />
                <b>{vezes}×</b>
                <small>{episodios} ep. em {ano}</small>
              </li>
            ))}
          </Fileira>
        </section>
      )}

      {personagens.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Seus personagens favoritos</h3>
          <Fileira>
            {personagens.map((m, n) => (
              <li key={m.id} style={ordem(n)}>
                <Poster item={m} abrir={abrir} estilo={ordem(n)} />
                <strong>{m.dados.opiniao!.personagem}</strong>
                <small>{m.dados.nome}</small>
              </li>
            ))}
          </Fileira>
        </section>
      )}

      {casais.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Os casais do seu ano</h3>
          <Fileira>
            {casais.map((m, n) => (
              <li key={m.id} style={ordem(n)}>
                <Poster item={m} abrir={abrir} estilo={ordem(n)} />
                <strong>{m.dados.opiniao!.casal}</strong>
                <small>{m.dados.nome}</small>
              </li>
            ))}
          </Fileira>
        </section>
      )}

      <RecapCompanhia juntos={juntosNasSeries(minhas, ano)} um="episódio" varios="episódios" abrir={abrir}
        titulos={new Map(minhas.map((m) => [m.id, m.dados]))} />

      <Lugares series={doAno} />

      {indico.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Você recomenda · {indico.length}</h3>
          <Fileira>{indico.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} estilo={ordem(n)} /></li>)}</Fileira>
        </section>
      )}

      {ganharam.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>O que mais te ganhou</h3>
          <ul className="recap__ganharam">
            {ganharam.map(([nome, n]) => <li key={nome}>{nome} <b>{n}</b></li>)}
          </ul>
        </section>
      )}

      {palavras.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Nas suas palavras</h3>
          <ul className="recap__palavras">
            {palavras.map((m) => (
              <li key={m.id}>
                <blockquote>{m.dados.resenha!.trim()}</blockquote>
                <small>{m.dados.nome}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="recap__quadro recap__quadro--fechou">
        <h3>Você foi até o fim?</h3>
        <div className="recap__rosca" style={{ '--parte': `${terminadas}%` } as CSSProperties} role="img"
          aria-label={`${r.finalizadas.length} finalizadas e ${r.semTerminar.length} não terminadas`}>
        </div>
        <p className="recap__rosca-numero" aria-hidden>{terminadas}%</p>
        <ul className="recap__legenda">
          <li><i /> {r.finalizadas.length} {r.finalizadas.length === 1 ? 'finalizada' : 'finalizadas'}</li>
          <li><i /> {r.semTerminar.length} pela metade</li>
        </ul>
      </section>

      {r.finalizadas.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Finalizadas em {ano} · {r.finalizadas.length}</h3>
          <Fileira>{r.finalizadas.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} estilo={ordem(n)} /></li>)}</Fileira>
        </section>
      )}

      {r.semTerminar.length > 0 && (
        <section className="recap__quadro recap__quadro--metade">
          <h3>Assisti, mas não terminei · {r.semTerminar.length}</h3>
          <Fileira>{r.semTerminar.map((m, n) => <li key={m.id}><Poster item={m} abrir={abrir} estilo={ordem(n)} /></li>)}</Fileira>
        </section>
      )}
    </div>
  );
}
