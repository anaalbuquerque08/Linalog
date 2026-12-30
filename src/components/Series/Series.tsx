import { Sparkles, Dices, ArrowUpRight, Bookmark, Heart, Check, CheckCheck, ChevronLeft, Library, Pause, Play, Plus, RotateCcw, Search, Tv, X, ArrowUpDown } from 'lucide-react';
import { buscar, combina } from '../../data/busca';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { listar, salvar } from '../../data/armazem';
import { anosVistos, CATEGORIAS_EXTRAS, categoriasDe, recapDoAno, exibidosDe, faltamDe, ondeVer, recencia, vistosDe, revistosDe, acompanhando, ultimoRevisto, type Serie } from '../../data/seriesModelo';
import { buscarSeries, detalhesDaSerie, imagemTmdb, type Achada } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';
import '../Arrumar/Arrumar.css';
import { OrganizarGeneros } from '../Arrumar/OrganizarGeneros';
import { Capa } from '../Capa/Capa';
import { enderecoDaCapa, guardarGeneros, lerGeneros } from '../../data/generos';
import { liberar, naOrdem, nomeDeOrigem } from '../../data/generosModelo';
import { TituloDobravel, useDobra } from '../Jogos/TituloDobravel';
import { Carrossel } from '../Carrossel/Carrossel';
import { Escolher } from './Escolher';
import { SorteioSeries } from './SorteioSeries';
import { Recomendacoes } from '../Recomendacoes/Recomendacoes';
import { pesoDe } from '../../data/sugestoes';
import { FichaSerie, mudar } from './FichaSerie';
import { andamento, Grade } from './Grade';
import { Recap } from './Recap';
import { serieComGente } from '../../data/companhia';
import { SeloCompanhia } from '../Pessoas/Pessoas';
import { ResenhasSeries } from './ResenhasSeries';
import { Cartazes, quando, temNovidades, useAtualizarSeries } from './Novidades';
import '../Jogos/Jogos.css';
import './Series.css';

type Guardada = { id: string; dados: Serie };

/** Põe a série em "Quero ver". */
async function adicionarSerie(id: number) {
  const d = await detalhesDaSerie(id);
  const nova: Serie = { nome: d.nome, ano: d.ano, capa: d.capa, fundo: d.fundo, encerrada: d.encerrada, temporadas: d.temporadas, criada: new Date().toLocaleDateString('sv'), generos: d.generos, temas: d.temas, plataformas: d.plataformas, canal: d.canal, ultimo: d.ultimo, proximo: d.proximo, atualizada: Date.now(), situacao: 'quero', vistos: {}, mexida: Date.now() };
  await salvar('series', String(id), nova);
}

function Busca({ minhas, abrir }: { minhas: Guardada[]; abrir: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const [achadas, setAchadas] = useState<Achada[]>();
  const [aviso, setAviso] = useState('');
  const termo = busca.trim();

  // Espera a pessoa parar de digitar antes de perguntar.
  useEffect(() => {
    setAchadas(undefined);
    setAviso('');
    if (termo.length < 2) return;
    let vale = true;
    const espera = setTimeout(() => {
      buscarSeries(termo).then(
        (lista) => vale && (setAchadas(lista), setAviso(lista.length ? '' : 'Nada encontrado.')),
        (e: Error) => vale && setAviso(e.message),
      );
    }, 400);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [termo]);

  // Os seus aparecem na hora, antes dos da internet.
  const seus = termo.length >= 2 ? buscar(minhas, termo, (m) => [m.dados.nome]).slice(0, 5) : [];
  const deFora = achadas?.filter((a) => !seus.some((m) => m.id === String(a.id)))
    .sort((a, b) => Math.max(combina(termo, b.nome), combina(termo, b.original ?? '')) - Math.max(combina(termo, a.nome), combina(termo, a.original ?? '')));

  const escolher = async (a: Achada) => {
    const id = String(a.id);
    if (!minhas.some((m) => m.id === id)) {
      setAviso('Adicionando…');
      try {
        await adicionarSerie(a.id);
      } catch (e) {
        return setAviso((e as Error).message);
      }
    }
    setBusca('');
    abrir(id);
  };

  return (
    <div className="pesquisa" onKeyDown={(e) => e.key === 'Escape' && setBusca('')}>
      <div className="pesquisa__barra">
        <Search size={19} aria-hidden />
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Qual série você quer adicionar?"
          aria-label="Pesquisar uma série para adicionar" autoComplete="off" />
        {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar a pesquisa"><X size={16} aria-hidden /></button>}
      </div>
      {termo.length >= 2 && (
        <div className="pesquisa__painel">
          {aviso && <p className="pesquisa__aviso" role="status">{aviso}</p>}
          {!achadas && !aviso && <div className="pesquisa__espera" role="status" aria-label="Procurando…"><i /><i /><i /></div>}
          {(seus.length > 0 || Boolean(deFora?.length)) && (
            <ul className="achados">
              {seus.map(({ id, dados }) => (
                <li key={id}>
                  <button type="button" onClick={() => { setBusca(''); abrir(id); }} aria-label={`Abrir ${dados.nome}`}>
                    {dados.capa ? <img src={imagemTmdb(dados.capa, 92)} alt="" loading="lazy" /> : <i className="achados__semcapa"><Tv size={18} aria-hidden /></i>}
                    <span><strong>{dados.nome}</strong><small><Check size={12} aria-hidden /> Na sua lista</small></span>
                    <b aria-hidden>Abrir</b>
                  </button>
                </li>
              ))}
              {deFora?.map((a) => {
                const minha = minhas.some((m) => m.id === String(a.id));
                return (
                  <li key={a.id}>
                    <button type="button" onClick={() => void escolher(a)} aria-label={`${minha ? 'Abrir' : 'Adicionar'} ${a.nome}`}>
                      {a.capa ? <img src={imagemTmdb(a.capa, 92)} alt="" loading="lazy" /> : <i className="achados__semcapa"><Tv size={18} aria-hidden /></i>}
                      <span>
                        <strong>{a.nome}</strong>
                        <small>{minha && <Check size={12} aria-hidden />} {[a.ano, a.original !== a.nome && a.original].filter(Boolean).join(' · ')}</small>
                      </span>
                      <b aria-hidden>{minha ? 'Abrir' : <Plus size={18} />}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Os totais da pessoa. O que ela largou não conta como falta. */
function Numeros({ itens, ir }: { itens: Guardada[]; ir: (lista: string) => void }) {
  const em = (situacao: string) => itens.filter((m) => m.dados.situacao === situacao).length;
  const finalizadas = em('finalizada') + em('emdia');
  const assistindo = itens.filter((m) => acompanhando(m.dados)).length;
  // Reprises têm o cartão delas: aqui cada episódio conta uma vez só.
  const vistos = itens.reduce((n, m) => n + vistosDe(m.dados), 0);
  const revistos = itens.reduce((n, m) => n + revistosDe(m.dados), 0);
  const faltam = itens.reduce((n, m) => n + (m.dados.situacao === 'parei' ? 0 : faltamDe(m.dados)), 0);
  return (
    <ul className="resumo resumo--cinco">
      <li><button type="button" onClick={() => ir('vistos')}><strong>{vistos.toLocaleString('pt-BR')}</strong> {vistos === 1 ? 'episódio visto' : 'episódios vistos'}</button></li>
      <li><button type="button" onClick={() => ir('revistas')}><strong>{revistos.toLocaleString('pt-BR')}</strong> {revistos === 1 ? 'episódio revisto' : 'episódios revistos'}</button></li>
      <li><button type="button" onClick={() => ir('faltam')}><strong>{faltam.toLocaleString('pt-BR')}</strong> {faltam === 1 ? 'episódio' : 'episódios'} para assistir</button></li>
      <li><button type="button" onClick={() => ir('finalizada')}><strong>{finalizadas}</strong> {finalizadas === 1 ? 'série assistida' : 'séries assistidas'}</button></li>
      <li><button type="button" onClick={() => ir('assistindo')}><strong>{assistindo}</strong> {assistindo === 1 ? 'série' : 'séries'} assistindo</button></li>
    </ul>
  );
}

const ICONES = { assistindo: Play, quero: Bookmark, finalizada: CheckCheck, parei: Pause };
/** "Assistidas" junta tudo o que a pessoa já viu inteiro, a série tendo acabado ou não. */
const LISTAS = [
  { valor: 'assistindo', rotulo: 'Assistindo' },
  { valor: 'quero', rotulo: 'Quero ver' },
  { valor: 'finalizada', rotulo: 'Assistidas' },
  { valor: 'parei', rotulo: 'Parei' },
] as const;
const naLista = (s: Serie, lista: string) => (lista === 'finalizada' ? s.situacao === 'finalizada' || s.situacao === 'emdia' : lista === 'assistindo' ? acompanhando(s) : s.situacao === lista);
const quantas = (n: number) => `${n} ${n === 1 ? 'série' : 'séries'}`;

/** Um cartão por ano, com a foto da série que mais marcou. */
function Anos({ minhas, atual, abrir }: { minhas: Guardada[]; atual?: string; abrir: (ano: string) => void }) {
  const anos = anosVistos(minhas);
  const cartoes = anos.map((ano) => {
        const r = recapDoAno(minhas, ano);
        const campea = (r.top[0]?.item ?? r.revistas[0]?.item)?.dados;
        const cartao = (
          <button key={ano} type="button" className="ano" aria-current={ano === atual ? 'page' : undefined} onClick={() => abrir(ano)}>
            {campea && (campea.fundo ?? campea.capa) && <img src={imagemTmdb(campea.fundo ?? campea.capa, 342)} alt="" loading="lazy" decoding="async" />}
            <span>
              <small>Recap</small>
              <strong>{ano}</strong>
              <small>{r.episodios} {r.episodios === 1 ? 'episódio' : 'episódios'} · {quantas(r.series)}</small>
            </span>
            <ArrowUpRight size={18} aria-hidden />
          </button>
        );
        return atual ? cartao : <li key={ano}>{cartao}</li>;
  });
  // Dentro de um recap a fileira é pequena; na página, três grandes que se arrastam.
  return atual
    ? <div className="anos anos--linha" role="group" aria-label="Retrospectivas por ano">{cartoes}</div>
    : <Carrossel total={anos.length} porVez={3} className="anos">{cartoes}</Carrossel>;
}

/** A seção "Meus anos": abre e fecha pela setinha, e começa aberta. */
function MeusAnos({ minhas, abrir }: { minhas: Guardada[]; abrir: (ano: string) => void }) {
  const [aberta, alternar] = useDobra('anos-series', true);
  return (
    <section className="jogos__secao">
      <TituloDobravel aberta={aberta} alternar={alternar}>Meus anos · {anosVistos(minhas).length}</TituloDobravel>
      {aberta && <Anos minhas={minhas} abrir={abrir} />}
    </section>
  );
}

/** Pôsteres para o quadro de cada lista. */
// Quadro de uma imagem só usa o banner, que é largo e sem o nome escrito; a montagem usa os pôsteres.
const montagemDe = (itens: Guardada[], quantos = 4) =>
  itens.filter((m) => m.dados.fundo || m.dados.capa).slice(0, quantos).map((m) => <span key={m.id}><img src={quantos === 1 && m.dados.fundo ? imagemTmdb(m.dados.fundo, 780) : imagemTmdb(m.dados.capa ?? m.dados.fundo, quantos > 1 ? 185 : 342)} alt="" loading="lazy" decoding="async" /></span>);

function Chips({ rotulo, opcoes, valor, escolher }: { rotulo: string; opcoes: [string, string][]; valor: string; escolher: (v: string) => void }) {
  return (
    <div className="ficha__chips series__chips" role="group" aria-label={rotulo}>
      {opcoes.map(([v, nome]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => escolher(v)}>{nome}</button>)}
    </div>
  );
}

const episodios = (n: number, depois: string) => `${n} ${n === 1 ? 'episódio' : 'episódios'} ${depois}`;

/** O que há por trás dos contadores de episódios: cada um abre as suas séries. */
const CONTADORES = {
  vistos: {
    titulo: 'Episódios vistos', vazio: 'Nada visto ainda.', conta: vistosDe, depois: (n: number) => (n === 1 ? 'visto' : 'vistos'),
    partes: [{ nome: 'Assistindo', lista: 'assistindo' }, { nome: 'Assistidas', lista: 'finalizada' }],
  },
  faltam: {
    titulo: 'Para assistir', vazio: 'Nenhuma série em andamento com episódio para ver.', conta: faltamDe, depois: () => 'para ver',
    partes: [{ nome: 'Assistindo', lista: 'assistindo' }],
  },
  revistas: {
    titulo: 'Séries que revi', vazio: 'Nada revisto ainda. Abra uma série e toque em “Revi”.', conta: revistosDe, depois: (n: number) => (n === 1 ? 'revisto' : 'revistos'),
    partes: [{ nome: '', lista: '' }],
  },
};

function Contador({ qual, minhas, abrir }: { qual: keyof typeof CONTADORES; minhas: Guardada[]; abrir: (id: string) => void }) {
  const { titulo, vazio, conta, depois, partes } = CONTADORES[qual];
  // Da que tem mais episódios para a que tem menos; cada série aparece numa parte só.
  const usadas = new Set<string>();
  const grupos = partes.map(({ nome, lista }) => {
    const itens = minhas.filter((m) => !usadas.has(m.id) && conta(m.dados) > 0 && (!lista || naLista(m.dados, lista))).sort((a, b) => conta(b.dados) - conta(a.dados));
    itens.forEach((m) => usadas.add(m.id));
    return { nome, itens };
  }).filter((g) => g.itens.length > 0);
  return (
    <section className="jogos__secao">
      <h2>{titulo}</h2>
      {grupos.length === 0 && <p className="jogos__nota">{vazio}</p>}
      {grupos.map(({ nome, itens }) => (
        <div key={nome} className="series__parte">
          {nome && <h3>{nome} · {quantas(itens.length)}</h3>}
          <Grade itens={itens} abrir={abrir} detalhe={(s) => episodios(conta(s), depois(conta(s)))} />
        </div>
      ))}
    </section>
  );
}

/** Uma lista aberta, com filtro por categoria; em "Todas" também por situação. */
function Lista({ lista, genero, minhas, abrir, ir }: { lista: string; genero: string | null; minhas: Guardada[]; abrir: (id: string) => void; ir: (lista: string, genero?: string) => void }) {
  // Em "Todas" a ordem começa pela primeira vista; nas outras, pela última.
  const [ordem, setOrdem] = useState(lista === 'todas' ? 'primeira' : 'ultima');
  // A situação fica no endereço, para continuar valendo ao abrir um gênero e ao voltar.
  const [busca, setBusca] = useSearchParams();
  const situacao = lista === 'todas' ? busca.get('so') ?? '' : '';
  const setSituacao = (so: string) => setBusca((antes) => {
    const nova = new URLSearchParams(antes);
    if (so) nova.set('so', so); else nova.delete('so');
    return nova;
  }, { replace: true });
  const daLista = lista === 'todas' ? minhas.filter((m) => !situacao || naLista(m.dados, situacao)) : minhas.filter((m) => naLista(m.dados, lista));

  const contagem = new Map<string, number>();
  for (const m of daLista) for (const c of categoriasDe(m.dados)) contagem.set(c, (contagem.get(c) ?? 0) + 1);
  // GL, BL, LGBT e Terror na frente; o resto, do que mais tem para o que menos tem.
  const peso = (c: string) => (CATEGORIAS_EXTRAS.includes(c) ? CATEGORIAS_EXTRAS.indexOf(c) : CATEGORIAS_EXTRAS.length);
  const arrumacao = lerGeneros();
  const categorias = naOrdem([...contagem.keys()].sort((a, b) => peso(a) - peso(b) || contagem.get(b)! - contagem.get(a)!), arrumacao.ordem);
  const [organizando, setOrganizando] = useState(false);
  const escolhida = genero && genero !== 'todos' ? genero : '';
  const filtradas = daLista.filter((m) => !escolhida || categoriasDe(m.dados).includes(escolhida));
  // As que nunca foram vistas ficam sempre no fim.
  const vistas = filtradas.filter((m) => vistosDe(m.dados) > 0).sort((a, b) => recencia(b.dados) - recencia(a.dados));
  if (ordem === 'primeira') vistas.reverse();
  const itens = [...vistas, ...filtradas.filter((m) => vistosDe(m.dados) === 0)];
  // Uma capa diferente em cada quadradinho; os gêneros com menos séries escolhem primeiro.
  const usadas = new Set<string>();
  const capas = new Map<string, Guardada[]>();
  for (const c of [...categorias].sort((x, y) => contagem.get(x)! - contagem.get(y)!)) {
    const doGenero = daLista.filter((m) => !usadas.has(m.id) && categoriasDe(m.dados).includes(c));
    const livre = doGenero.find((m) => m.dados.fundo) ?? doGenero.find((m) => m.dados.capa);
    if (livre) usadas.add(livre.id);
    capas.set(c, livre ? [livre] : []);
  }
  const [escolhendo, setEscolhendo] = useState(false);
  const [aba, setAba] = useState<'minhas' | 'outras'>('minhas');
  const trocarGenero = (id: string) => mudar(id, (s) => {
    const tem = categoriasDe(s).includes(escolhida);
    return { ...s, categorias: tem ? categoriasDe(s).filter((x) => x !== escolhida) : [...categoriasDe(s), escolhida] };
  });
  const novoGenero = () => {
    const nome = prompt('Nome do gênero')?.trim().slice(0, 30);
    if (!nome) return;
    if (nome in arrumacao.trocas) guardarGeneros({ trocas: liberar(arrumacao.trocas, nome) });
    ir(lista, nome);
  };
  const titulo = LISTAS.find((s) => s.valor === (situacao || lista))?.rotulo ?? 'Todas';

  return (
    <section className="jogos__secao">
      <h2>{genero ? `${titulo} · ${escolhida || 'Todos os gêneros'}` : titulo} · {genero ? itens.length : daLista.length}</h2>
      {!genero ? (
        <>
          {lista === 'todas' && (
            <Chips rotulo="Situação" valor={situacao} escolher={setSituacao}
              opcoes={[['', 'Tudo'], ...LISTAS.map((s): [string, string] => [s.valor, s.rotulo])]} />
          )}
          {daLista.length === 0 ? <p className="jogos__nota">Nada aqui ainda. Pesquise uma série para adicionar.</p> : (
            <>
            <div className="generos-acoes">
              <button type="button" onClick={novoGenero}><Plus size={14} aria-hidden /> Novo gênero</button>
              <button type="button" className="generos-acoes__ordem" aria-pressed={organizando} aria-label={organizando ? 'Pronto' : 'Organizar gêneros'} title={organizando ? 'Pronto' : 'Organizar gêneros'} onClick={() => setOrganizando((o) => !o)}>
                {organizando ? <Check size={18} aria-hidden /> : <ArrowUpDown size={18} aria-hidden />}
              </button>
            </div>
            {organizando ? <OrganizarGeneros linhas={categorias.map((c) => ({ nome: c, detalhe: quantas(contagem.get(c)!), imagem: capas.get(c)![0]?.dados.fundo ?? capas.get(c)![0]?.dados.capa }))} /> : (
            <div className="capas" role="group" aria-label="Gênero">
              <Capa titulo="Todos" detalhe={quantas(daLista.length)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir(lista, 'todos')} />
              {categorias.map((c) => (
                <Capa key={c} titulo={c} detalhe={quantas(contagem.get(c)!)} montagem={enderecoDaCapa(arrumacao.capas[c]) ? [<span key="minha"><img src={enderecoDaCapa(arrumacao.capas[c])} alt="" loading="lazy" decoding="async" /></span>] : montagemDe(capas.get(c)!, 1)} icone={<Tv size={28} aria-hidden />} aoAbrir={() => ir(lista, c)} />
              ))}
            </div>
            )}
            </>
          )}
        </>
      ) : (
        <>
          {escolhida && (
            <div className="serie__abas" role="tablist">
              <button type="button" role="tab" aria-selected={aba === 'minhas'} onClick={() => setAba('minhas')}>Minhas · {itens.length}</button>
              <button type="button" role="tab" aria-selected={aba === 'outras'} onClick={() => setAba('outras')}>Outras recomendações</button>
            </div>
          )}
          {aba === 'outras' && escolhida ? (
            <Recomendacoes tipo="serie" genero={nomeDeOrigem(arrumacao.trocas, escolhida, CATEGORIAS_EXTRAS)} de={new Set(filtradas.map((m) => m.id))} querer={adicionarSerie}
              minhas={minhas.map((m) => ({ id: m.id, nome: m.dados.nome, peso: m.dados.situacao === 'quero' ? 0.1 : pesoDe(m.dados) }))} />
          ) : <>
          {escolhida && <button type="button" className="jogos__link" onClick={() => setEscolhendo(true)}>Escolher as séries deste gênero</button>}
          {escolhendo && <Escolher titulo={escolhida} itens={minhas} tem={(s) => categoriasDe(s).includes(escolhida)} alternar={trocarGenero} aoFechar={() => setEscolhendo(false)} />}
          <Chips rotulo="Ordem" valor={ordem} escolher={setOrdem} opcoes={[['primeira', 'Da primeira vista'], ['ultima', 'Da última vista']]} />
          {itens.length === 0 ? <p className="jogos__nota">Nada aqui ainda.</p>
            : lista !== 'finalizada' ? <Grade itens={itens} abrir={abrir} />
            : [
              { titulo: 'Ainda vão lançar episódio', parte: itens.filter((m) => !m.dados.encerrada) },
              { titulo: 'Encerradas ou canceladas', parte: itens.filter((m) => m.dados.encerrada) },
            ].map(({ titulo, parte }) => parte.length > 0 && (
              <div key={titulo} className="series__parte">
                <h3>{titulo} · {parte.length}</h3>
                <Grade itens={parte} abrir={abrir} />
              </div>
            ))}
          </>}
        </>
      )}
    </section>
  );
}

/** O primeiro episódio no ar que ainda não foi visto. */
function proximoAVer(s: Serie) {
  for (const t of s.temporadas) {
    for (let n = 1; n <= t.exibidos; n++) if (!s.vistos[t.numero]?.includes(n)) return `Próximo: T${t.numero} E${n}`;
  }
}

/** O mesmo layout do "Jogando agora": três à vista, o visto por último na frente. */
/** Quanto já foi e quantos episódios faltam; revendo, conta a reprise. */
function Quanto({ serie }: { serie: Serie }) {
  const total = exibidosDe(serie);
  if (!total) return null;
  const revendo = serie.reassistindo;
  const feitos = Math.min(total, revendo ? Object.keys(serie.revisoes ?? {}).length : vistosDe(serie));
  const faltam = total - feitos;
  return (
    <span className="destaque__quanto">
      <progress value={feitos} max={total} aria-label={`${feitos} de ${total} episódios`} />
      <small>{faltam === 0 ? 'Em dia' : `${faltam === 1 ? 'Falta 1 episódio' : `Faltam ${faltam} episódios`}${revendo ? ' para rever' : ''}`}</small>
    </span>
  );
}

function Agora({ itens, abrir }: { itens: Guardada[]; abrir: (id: string) => void }) {
  return (
    <section className="jogos__secao">
      <h2>Assistindo agora · {itens.length}</h2>
      <Carrossel total={itens.length} porVez={3} className="destaques__fila">
        {itens.slice(0, 15).map(({ id, dados }) => (
          <li key={id}>
            <button type="button" className="destaque" onClick={() => abrir(id)}>
              <span className="jogo__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Tv size={28} aria-hidden />}{serieComGente(dados) && <SeloCompanhia />}</span>
              <span>
                <strong>{dados.nome}</strong>
                {dados.reassistindo && <span className="destaque__tag"><RotateCcw size={12} aria-hidden /> Reassistindo</span>}
                <span>{dados.reassistindo ? ultimoRevisto(dados) && `Último revisto: ${ultimoRevisto(dados)}` : proximoAVer(dados) ?? andamento(dados)}</span>
                {ondeVer(dados) && <span>{ondeVer(dados)}</span>}
                {dados.proximo && dados.proximo.data >= new Date().toLocaleDateString('sv') && <span>Próximo estreia {quando(dados.proximo.data)}</span>}
                <Quanto serie={dados} />
              </span>
            </button>
          </li>
        ))}
      </Carrossel>
    </section>
  );
}

/** As que a pessoa marcou com o coração. */
function Favoritas({ minhas, abrir }: { minhas: Guardada[]; abrir: (id: string) => void }) {
  const [escolhendo, setEscolhendo] = useState(false);
  const favoritas = minhas.filter((m) => m.dados.favorita);
  return (
    <section className="jogos__secao">
      <div className="listas__topo">
        <h2>Séries queridinhas{favoritas.length > 0 && ` · ${favoritas.length}`}</h2>
        <button type="button" className="listas__coracao" aria-label="Escolher séries queridinhas" title="Escolher séries queridinhas" onClick={() => setEscolhendo(true)}><Heart size={20} aria-hidden /></button>
      </div>
      {favoritas.length > 0 ? (
        <Carrossel total={favoritas.length} porVez={6} className="favoritas">
          {favoritas.map(({ id, dados }) => (
            <li key={id}>
              <button type="button" onClick={() => abrir(id)} title={dados.nome} aria-label={dados.nome}>
                <span className="series__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Tv size={28} aria-hidden />}</span>
              </button>
            </li>
          ))}
        </Carrossel>
      ) : <p className="jogos__nota">Toque no coração para escolher.</p>}
      {escolhendo && <Escolher titulo="Séries queridinhas" marca={<Heart size={18} fill="currentColor" aria-hidden />} itens={minhas} tem={(s) => Boolean(s.favorita)} alternar={(id) => mudar(id, (s) => ({ ...s, favorita: !s.favorita }))} aoFechar={() => setEscolhendo(false)} />}
    </section>
  );
}

export function Series({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const [busca, setBusca] = useSearchParams();
  // O endereço pode trazer uma série para abrir, vinda do card de novidades.
  const [aberta, setAberta] = useState(busca.get('serie') ?? undefined);
  const lista = busca.get('lista');
  const aviso = useAtualizarSeries();
  const minhas = listar<Serie>('series').sort((a, b) => recencia(b.dados) - recencia(a.dados));
  const assistindo = minhas.filter((m) => acompanhando(m.dados));
  const escolhida = minhas.find((m) => m.id === aberta);
  const genero = busca.get('genero');
  const recap = busca.get('recap');
  const [sorteando, setSorteando] = useState(false);
  const [recomendando, setRecomendando] = useState(false);
  const ir = (l: string, g?: string) => {
    const so = l === 'todas' && lista === 'todas' ? busca.get('so') : null;
    setBusca({ ver: 'series', lista: l, ...(g && { genero: g }), ...(so && { so }) });
  };

  return (
    <div className="series">
      <div className="jogos__barra">
        <button type="button" className="jogos__redondo" onClick={genero && lista ? () => ir(lista) : lista || recap ? () => setBusca({ ver: 'series' }) : voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
      </div>
      <Busca minhas={minhas} abrir={setAberta} />
      {aviso && <p className="jogos__nota" role="status">{aviso}</p>}
      <div className="tela" key={recap ? 'recap' : `${lista}|${genero}`}>
      {recap ? <>
        <Anos minhas={minhas} atual={recap} abrir={(a) => setBusca({ ver: 'series', recap: a }, { replace: true })} />
        <Recap key={recap} ano={recap} minhas={minhas} abrir={setAberta} />
      </> : lista && lista in CONTADORES ? <Contador qual={lista as keyof typeof CONTADORES} minhas={minhas} abrir={setAberta} /> : lista ? <Lista key={lista} lista={lista} genero={genero} minhas={minhas} abrir={setAberta} ir={ir} /> : (
        <>
          {minhas.length > 0 && <Numeros itens={minhas} ir={ir} />}
          {assistindo.length > 0 && <Agora itens={assistindo} abrir={setAberta} />}
          {minhas.length > 0 && (
            <div className="backlog__botoes">
              <button type="button" onClick={() => setSorteando(true)}><Dices size={40} strokeWidth={1.5} aria-hidden />Sortear para assistir</button>
              <button type="button" aria-expanded={recomendando} onClick={() => setRecomendando((v) => !v)}><Sparkles size={40} strokeWidth={1.5} aria-hidden />Ver recomendações</button>
            </div>
          )}
          {recomendando && (
            <Recomendacoes tipo="serie" querer={(id) => adicionarSerie(id)}
              minhas={minhas.map((m) => ({ id: m.id, nome: m.dados.nome, peso: m.dados.situacao === 'quero' ? 0.1 : m.dados.situacao === 'parei' ? 0.2 : pesoDe(m.dados) }))} />
          )}
          {minhas.length > 0 && <Favoritas minhas={minhas} abrir={setAberta} />}
          {anosVistos(minhas).length > 0 && <MeusAnos minhas={minhas} abrir={(ano) => setBusca({ ver: 'series', recap: ano })} />}
          <div className="series__metades">
            <section className="jogos__secao series__todas">
              <h2>Todas as séries</h2>
              <Capa titulo="Todas" detalhe={quantas(minhas.length)} mosaico montagem={montagemDe(minhas, 16)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir('todas')} />
            </section>
            {temNovidades() && <Cartazes abrir={setAberta} />}
          </div>
          <div className="capas">
            {LISTAS.map((s) => {
              const itens = minhas.filter((m) => naLista(m.dados, s.valor));
              const Icone = ICONES[s.valor];
              return <Capa key={s.valor} titulo={s.rotulo} detalhe={quantas(itens.length)} montagem={montagemDe(itens, 1)} icone={<Icone size={28} aria-hidden />} aoAbrir={() => ir(s.valor)} />;
            })}
          </div>
          {minhas.length > 0 && <ResenhasSeries minhas={minhas} abrir={setAberta} />}
        </>
      )}
      </div>
      {sorteando && <SorteioSeries itens={minhas} comecar={mudar} aoFechar={() => setSorteando(false)}
        abrir={(id) => { setSorteando(false); setAberta(id); }} />}
      {escolhida && <FichaSerie key={escolhida.id} id={escolhida.id} serie={escolhida.dados} aoFechar={() => setAberta(undefined)} />}
    </div>
  );
}
