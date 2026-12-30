import { ArrowUpRight, Bookmark, Check, ChevronLeft, CircleCheck, Dices, Film, Heart, Library, Plus, RotateCcw, Search, Sparkles, X, ArrowUpDown } from 'lucide-react';
import { buscar, combina } from '../../data/busca';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { anosDosFilmes, dataDoFilme, recapDeFilmes, revistoVezes, ultimaVez } from '../../data/filmesModelo';
import { CATEGORIAS_EXTRAS, categoriasDe, lugaresDe } from '../../data/seriesModelo';
import { pesoDe } from '../../data/sugestoes';
import { buscarFilmes, imagemTmdb, type Achada } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';
import '../Arrumar/Arrumar.css';
import { OrganizarGeneros } from '../Arrumar/OrganizarGeneros';
import { Capa } from '../Capa/Capa';
import { enderecoDaCapa, guardarGeneros, lerGeneros } from '../../data/generos';
import { liberar, naOrdem, nomeDeOrigem } from '../../data/generosModelo';
import { Carrossel } from '../Carrossel/Carrossel';
import { TituloDobravel, useDobra } from '../Jogos/TituloDobravel';
import { filmeComGente } from '../../data/companhia';
import { SeloCompanhia } from '../Pessoas/Pessoas';
import { Recomendacoes } from '../Recomendacoes/Recomendacoes';
import { Escolher } from '../Series/Escolher';
import { ResenhasSeries } from '../Series/ResenhasSeries';
import '../Jogos/Jogos.css';
import '../Series/Series.css';
import './Filmes.css';
import { FichaFilme } from './FichaFilme';
import { adicionarFilme, duracao, mudarFilme, quantosFilmes, todosFilmes, trazerFilmes, type Guardado } from './guardar';
import { RecapFilmes } from './RecapFilmes';
import { SorteioFilmes } from './SorteioFilmes';

function Busca({ meus, abrir }: { meus: Guardado[]; abrir: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const [achados, setAchados] = useState<Achada[]>();
  const [aviso, setAviso] = useState('');
  const termo = busca.trim();

  // Espera a pessoa parar de digitar antes de perguntar.
  useEffect(() => {
    setAchados(undefined);
    setAviso('');
    if (termo.length < 2) return;
    let vale = true;
    const espera = setTimeout(() => {
      buscarFilmes(termo).then(
        (lista) => vale && (setAchados(lista), setAviso(lista.length ? '' : 'Nada encontrado.')),
        (e: Error) => vale && setAviso(e.message === 'Pedido desconhecido.' ? 'Publique o código novo da ponte "tmdb" no Supabase.' : e.message),
      );
    }, 400);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [termo]);

  // Os seus aparecem na hora, antes dos da internet.
  const seus = termo.length >= 2 ? buscar(meus, termo, (m) => [m.dados.nome]).slice(0, 5) : [];
  const deFora = achados?.filter((a) => !seus.some((m) => m.id === String(a.id)))
    .sort((a, b) => Math.max(combina(termo, b.nome), combina(termo, b.original ?? '')) - Math.max(combina(termo, a.nome), combina(termo, a.original ?? '')));

  const escolher = async (a: Achada) => {
    setAviso('Adicionando…');
    try {
      await adicionarFilme(a.id);
      setBusca('');
      abrir(String(a.id));
    } catch (e) {
      setAviso((e as Error).message);
    }
  };

  return (
    <div className="pesquisa" onKeyDown={(e) => e.key === 'Escape' && setBusca('')}>
      <div className="pesquisa__barra">
        <Search size={19} aria-hidden />
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Qual filme você quer adicionar?" aria-label="Pesquisar um filme para adicionar" autoComplete="off" />
        {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar a pesquisa"><X size={16} aria-hidden /></button>}
      </div>
      {termo.length >= 2 && (
        <div className="pesquisa__painel">
          {aviso && <p className="pesquisa__aviso" role="status">{aviso}</p>}
          {!achados && !aviso && <div className="pesquisa__espera" role="status" aria-label="Procurando…"><i /><i /><i /></div>}
          {(seus.length > 0 || Boolean(deFora?.length)) && (
            <ul className="achados">
              {seus.map(({ id, dados }) => (
                <li key={id}>
                  <button type="button" onClick={() => { setBusca(''); abrir(id); }} aria-label={`Abrir ${dados.nome}`}>
                    {dados.capa ? <img src={imagemTmdb(dados.capa, 92)} alt="" loading="lazy" /> : <i className="achados__semcapa"><Film size={18} aria-hidden /></i>}
                    <span><strong>{dados.nome}</strong><small><Check size={12} aria-hidden /> Na sua lista</small></span>
                    <b aria-hidden>Abrir</b>
                  </button>
                </li>
              ))}
              {deFora?.map((a) => {
                const meu = meus.some((m) => m.id === String(a.id));
                return (
                  <li key={a.id}>
                    <button type="button" onClick={() => void escolher(a)} aria-label={`${meu ? 'Abrir' : 'Adicionar'} ${a.nome}`}>
                      {a.capa ? <img src={imagemTmdb(a.capa, 92)} alt="" loading="lazy" /> : <i className="achados__semcapa"><Film size={18} aria-hidden /></i>}
                      <span><strong>{a.nome}</strong><small>{meu && <Check size={12} aria-hidden />} {[a.ano, a.original !== a.nome && a.original].filter(Boolean).join(' · ')}</small></span>
                      <b aria-hidden>{meu ? 'Abrir' : <Plus size={18} />}</b>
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

function Grade({ itens, abrir, detalhe }: { itens: Guardado[]; abrir: (id: string) => void; detalhe: (m: Guardado) => string | undefined }) {
  return (
    <ul className="series__grade">
      {itens.map((m) => (
        <li key={m.id}>
          <button type="button" onClick={() => abrir(m.id)} title={m.dados.nome}>
            <span className="series__capa">{m.dados.capa ? <img src={imagemTmdb(m.dados.capa, 342)} alt="" loading="lazy" /> : <Film size={28} aria-hidden />}{filmeComGente(m.dados) && <SeloCompanhia />}</span>
            <strong>{m.dados.nome}</strong>
            <small>{detalhe(m)}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** As listas abertas pelos contadores e pelos quadros. */
const LISTAS = {
  todos: { titulo: 'Todos os filmes', entra: () => true },
  vistos: { titulo: 'Filmes vistos', entra: (m: Guardado) => m.dados.situacao === 'visto' },
  revistos: { titulo: 'Filmes que revi', entra: (m: Guardado) => revistoVezes(m.dados) > 0 },
  assistindo: { titulo: 'Assistindo', entra: (m: Guardado) => m.dados.situacao === 'assistindo' },
  quero: { titulo: 'Quero ver', entra: (m: Guardado) => m.dados.situacao === 'quero' },
};

// Quadro de uma imagem só usa o banner, que é largo e sem o nome escrito; a montagem usa os pôsteres.
const montagemDe = (itens: Guardado[], quantos = 1) =>
  itens.filter((m) => m.dados.fundo || m.dados.capa).slice(0, quantos).map((m) => <span key={m.id}><img src={quantos === 1 && m.dados.fundo ? imagemTmdb(m.dados.fundo, 780) : imagemTmdb(m.dados.capa ?? m.dados.fundo, quantos > 1 ? 185 : 342)} alt="" loading="lazy" decoding="async" /></span>);

/** Uma lista aberta: primeiro os gêneros em quadros, depois os filmes do gênero. */
function Lista({ qual, genero, meus, abrir, ir }: { qual: keyof typeof LISTAS; genero: string | null; meus: Guardado[]; abrir: (id: string) => void; ir: (lista: string, genero?: string) => void }) {
  const [ordem, setOrdem] = useState(qual === 'todos' ? 'primeira' : 'ultima');
  const [escolhendo, setEscolhendo] = useState(false);
  const [aba, setAba] = useState<'meus' | 'outros'>('meus');
  const daLista = meus.filter(LISTAS[qual].entra);
  const contagem = new Map<string, number>();
  for (const m of daLista) for (const c of categoriasDe(m.dados)) contagem.set(c, (contagem.get(c) ?? 0) + 1);
  // GL, BL, LGBT e Terror na frente; o resto, do que mais tem para o que menos tem.
  const peso = (c: string) => (CATEGORIAS_EXTRAS.includes(c) ? CATEGORIAS_EXTRAS.indexOf(c) : CATEGORIAS_EXTRAS.length);
  const arrumacao = lerGeneros();
  const categorias = naOrdem([...contagem.keys()].sort((a, b) => peso(a) - peso(b) || contagem.get(b)! - contagem.get(a)!), arrumacao.ordem);
  const [organizando, setOrganizando] = useState(false);
  // Uma capa diferente em cada quadro; os gêneros com menos filmes escolhem primeiro.
  const usadas = new Set<string>();
  const capas = new Map<string, Guardado[]>();
  for (const c of [...categorias].sort((x, y) => contagem.get(x)! - contagem.get(y)!)) {
    const doGenero = daLista.filter((m) => !usadas.has(m.id) && categoriasDe(m.dados).includes(c));
    const livre = doGenero.find((m) => m.dados.fundo) ?? doGenero.find((m) => m.dados.capa);
    if (livre) usadas.add(livre.id);
    capas.set(c, livre ? [livre] : []);
  }
  const escolhido = genero && genero !== 'todos' ? genero : '';
  const filtrados = daLista.filter((m) => !escolhido || categoriasDe(m.dados).includes(escolhido));
  const vistos = filtrados.filter((m) => m.dados.vistas.length > 0).sort((a, b) => ultimaVez(b.dados) - ultimaVez(a.dados));
  if (ordem === 'primeira') vistos.reverse();
  const itens = [...vistos, ...filtrados.filter((m) => m.dados.vistas.length === 0)];
  if (qual === 'revistos') itens.sort((a, b) => revistoVezes(b.dados) - revistoVezes(a.dados));
  const trocarGenero = (id: string) => mudarFilme(id, (f) => {
    const atuais = categoriasDe(f);
    return { ...f, categorias: atuais.includes(escolhido) ? atuais.filter((x) => x !== escolhido) : [...atuais, escolhido] };
  });
  const novoGenero = () => {
    const nome = prompt('Nome do gênero')?.trim().slice(0, 30);
    if (!nome) return;
    if (nome in arrumacao.trocas) guardarGeneros({ trocas: liberar(arrumacao.trocas, nome) });
    ir(qual, nome);
  };
  const { titulo } = LISTAS[qual];

  return (
    <section className="jogos__secao">
      <h2>{genero ? `${titulo} · ${escolhido || 'Todos os gêneros'}` : titulo} · {genero ? itens.length : daLista.length}</h2>
      {!genero ? (
        daLista.length === 0 ? <p className="jogos__nota">Nada aqui ainda. Pesquise um filme para adicionar.</p> : (
          <>
            <div className="generos-acoes">
              <button type="button" onClick={novoGenero}><Plus size={14} aria-hidden /> Novo gênero</button>
              <button type="button" className="generos-acoes__ordem" aria-pressed={organizando} aria-label={organizando ? 'Pronto' : 'Organizar gêneros'} title={organizando ? 'Pronto' : 'Organizar gêneros'} onClick={() => setOrganizando((o) => !o)}>
                {organizando ? <Check size={18} aria-hidden /> : <ArrowUpDown size={18} aria-hidden />}
              </button>
            </div>
            {organizando ? <OrganizarGeneros linhas={categorias.map((c) => ({ nome: c, detalhe: quantosFilmes(contagem.get(c)!), imagem: capas.get(c)![0]?.dados.fundo ?? capas.get(c)![0]?.dados.capa }))} /> : (
          <div className="capas" role="group" aria-label="Gênero">
            <Capa titulo="Todos" detalhe={quantosFilmes(daLista.length)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir(qual, 'todos')} />
            {categorias.map((c) => (
              <Capa key={c} titulo={c} detalhe={quantosFilmes(contagem.get(c)!)} montagem={enderecoDaCapa(arrumacao.capas[c]) ? [<span key="minha"><img src={enderecoDaCapa(arrumacao.capas[c])} alt="" loading="lazy" decoding="async" /></span>] : montagemDe(capas.get(c)!)} icone={<Film size={28} aria-hidden />} aoAbrir={() => ir(qual, c)} />
            ))}
          </div>
            )}
            </>
        )
      ) : (
        <>
          {escolhido && (
            <div className="serie__abas" role="tablist">
              <button type="button" role="tab" aria-selected={aba === 'meus'} onClick={() => setAba('meus')}>Meus · {itens.length}</button>
              <button type="button" role="tab" aria-selected={aba === 'outros'} onClick={() => setAba('outros')}>Outras recomendações</button>
            </div>
          )}
          {aba === 'outros' && escolhido ? (
            <Recomendacoes tipo="filme" genero={nomeDeOrigem(arrumacao.trocas, escolhido, CATEGORIAS_EXTRAS)} de={new Set(filtrados.map((m) => m.id))} querer={adicionarFilme}
              minhas={meus.map((m) => ({ id: m.id, nome: m.dados.nome, peso: m.dados.situacao === 'visto' ? pesoDe(m.dados) : 0.1 }))} />
          ) : <>
          {escolhido && <button type="button" className="jogos__link" onClick={() => setEscolhendo(true)}>Escolher os filmes deste gênero</button>}
          {escolhendo && <Escolher titulo={escolhido} itens={meus} tem={(f) => categoriasDe(f).includes(escolhido)} alternar={trocarGenero} aoFechar={() => setEscolhendo(false)} />}
          <div className="ficha__chips series__chips" role="group" aria-label="Ordem">
            {[['primeira', 'Da primeira vista'], ['ultima', 'Da última vista']].map(([v, nome]) => <button key={v} type="button" aria-pressed={ordem === v} onClick={() => setOrdem(v)}>{nome}</button>)}
          </div>
          {itens.length === 0 ? <p className="jogos__nota">Nada aqui ainda.</p> : (
            <Grade itens={itens} abrir={abrir} detalhe={(m) => (qual === 'revistos' ? `revi ${revistoVezes(m.dados)}×` : m.dados.ano)} />
          )}
          </>}
        </>
      )}
    </section>
  );
}

/** Os vistos por último, nos mesmos cartões grandes do "Assistindo agora". */
function Ultimos({ itens, abrir }: { itens: Guardado[]; abrir: (id: string) => void }) {
  return (
    <section className="jogos__secao">
      <h2>Vistos por último</h2>
      <Carrossel total={itens.length} porVez={3} className="destaques__fila">
        {itens.map(({ id, dados }) => {
          const data = dados.vistas.filter((d) => d.length >= 7).sort().at(-1);
          return (
            <li key={id}>
              <button type="button" className="destaque" onClick={() => abrir(id)}>
                <span className="jogo__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Film size={28} aria-hidden />}{filmeComGente(dados) && <SeloCompanhia />}</span>
                <span>
                  <strong>{dados.nome}</strong>
                  {revistoVezes(dados) > 0 && <span className="destaque__tag"><RotateCcw size={12} aria-hidden /> Visto {dados.vistas.length}×</span>}
                  {data && <span>Visto em {dataDoFilme(data)}</span>}
                  <span>{[duracao(dados.minutos), categoriasDe(dados)[0]].filter(Boolean).join(' · ')}</span>
                  {lugaresDe(dados)[0] && <span>{lugaresDe(dados)[0]}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </Carrossel>
    </section>
  );
}

function Anos({ meus, atual, abrir }: { meus: Guardado[]; atual?: string; abrir: (ano: string) => void }) {
  const anos = anosDosFilmes(meus);
  const cartoes = anos.map((ano) => {
    const r = recapDeFilmes(meus, ano);
    const campeao = r.doAno[0]?.item.dados;
    const cartao = (
      <button key={ano} type="button" className="ano" aria-current={ano === atual ? 'page' : undefined} onClick={() => abrir(ano)}>
        {campeao && (campeao.fundo ?? campeao.capa) && <img src={imagemTmdb(campeao.fundo ?? campeao.capa, 342)} alt="" loading="lazy" decoding="async" />}
        <span><small>Recap</small><strong>{ano}</strong><small>{quantosFilmes(r.doAno.length)}</small></span>
        <ArrowUpRight size={18} aria-hidden />
      </button>
    );
    return atual ? cartao : <li key={ano}>{cartao}</li>;
  });
  return atual
    ? <div className="anos anos--linha" role="group" aria-label="Retrospectivas por ano">{cartoes}</div>
    : <Carrossel total={anos.length} porVez={3} className="anos">{cartoes}</Carrossel>;
}

export function Filmes({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const [busca, setBusca] = useSearchParams();
  const [aberto, setAberto] = useState<string>();
  const [sorteando, setSorteando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [anosAbertos, alternarAnos] = useDobra('anos-filmes', true);
  const [recomendando, setRecomendando] = useState(false);
  const lista = busca.get('lista') as keyof typeof LISTAS | null;
  const genero = busca.get('genero');
  const recap = busca.get('recap');
  const meus = todosFilmes().sort((a, b) => ultimaVez(b.dados) - ultimaVez(a.dados));
  const escolhido = meus.find((m) => m.id === aberto);
  const vistos = meus.filter((m) => m.dados.situacao === 'visto');
  const favoritos = meus.filter((m) => m.dados.favorito);
  const reprises = meus.reduce((n, m) => n + revistoVezes(m.dados), 0);
  const horas = Math.round(meus.reduce((n, m) => n + m.dados.vistas.length * (m.dados.minutos ?? 0), 0) / 60);
  const ir = (l: string, g?: string) => setBusca(g ? { ver: 'filmes', lista: l, genero: g } : { ver: 'filmes', lista: l });
  const abrirAno = (ano: string, trocar = false) => setBusca({ ver: 'filmes', recap: ano }, { replace: trocar });

  useEffect(() => {
    void trazerFilmes(setAviso).then(setAviso);
  }, []);

  const contador = (n: number, um: string, varios: string, l: string) => (
    <li><button type="button" onClick={() => ir(l)}><strong>{n.toLocaleString('pt-BR')}</strong> {n === 1 ? um : varios}</button></li>
  );

  return (
    <div className="series">
      <div className="jogos__barra">
        <button type="button" className="jogos__redondo" onClick={genero && lista ? () => ir(lista) : lista || recap ? () => setBusca({ ver: 'filmes' }) : voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
      </div>
      <Busca meus={meus} abrir={setAberto} />
      {aviso && <p className="jogos__nota" role="status">{aviso}</p>}
      <div className="tela" key={recap ? 'recap' : `${lista}|${genero}`}>
        {recap ? <>
          <Anos meus={meus} atual={recap} abrir={(a) => abrirAno(a, true)} />
          <RecapFilmes key={recap} ano={recap} filmes={meus} abrir={setAberto} />
        </> : lista && lista in LISTAS ? <Lista key={lista} qual={lista} genero={genero} meus={meus} abrir={setAberto} ir={ir} /> : (
          <>
            {meus.length > 0 && (
              <ul className="resumo resumo--cinco">
                {contador(vistos.length, 'filme visto', 'filmes vistos', 'vistos')}
                {contador(reprises, 'reprise', 'reprises', 'revistos')}
                {contador(horas, 'hora assistida', 'horas assistidas', 'vistos')}
                {contador(meus.filter(LISTAS.quero.entra).length, 'para ver', 'para ver', 'quero')}
                {contador(favoritos.length, 'queridinho', 'queridinhos', 'todos')}
              </ul>
            )}
            {meus.some(LISTAS.assistindo.entra) && (
              <section className="jogos__secao">
                <h2>Assistindo · {meus.filter(LISTAS.assistindo.entra).length}</h2>
                <Carrossel total={meus.filter(LISTAS.assistindo.entra).length} porVez={6} className="favoritas">
                  {meus.filter(LISTAS.assistindo.entra).map(({ id, dados }) => (
                    <li key={id}>
                      <button type="button" onClick={() => setAberto(id)} title={dados.nome} aria-label={dados.nome}>
                        <span className="series__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Film size={28} aria-hidden />}</span>
                      </button>
                    </li>
                  ))}
                </Carrossel>
              </section>
            )}
            {vistos.length > 0 && <Ultimos itens={vistos.slice(0, 15)} abrir={setAberto} />}
            {meus.length > 0 && (
              <div className="backlog__botoes">
                <button type="button" onClick={() => setSorteando(true)}><Dices size={40} strokeWidth={1.5} aria-hidden />Sortear para assistir</button>
                <button type="button" aria-expanded={recomendando} onClick={() => setRecomendando((v) => !v)}><Sparkles size={40} strokeWidth={1.5} aria-hidden />Ver recomendações</button>
              </div>
            )}
            {recomendando && (
              <Recomendacoes tipo="filme" querer={adicionarFilme}
                minhas={meus.map((m) => ({ id: m.id, nome: m.dados.nome, peso: m.dados.situacao === 'visto' ? pesoDe(m.dados) : 0.1 }))} />
            )}
            {meus.length > 0 && (
              <section className="jogos__secao">
                <div className="listas__topo">
                  <h2>Filmes queridinhos{favoritos.length > 0 && ` · ${favoritos.length}`}</h2>
                  <button type="button" className="listas__coracao" aria-label="Escolher filmes queridinhos" title="Escolher filmes queridinhos" onClick={() => setEscolhendo(true)}><Heart size={20} aria-hidden /></button>
                </div>
                {favoritos.length > 0 ? (
                  <Carrossel total={favoritos.length} porVez={6} className="favoritas">
                    {favoritos.map(({ id, dados }) => (
                      <li key={id}>
                        <button type="button" onClick={() => setAberto(id)} title={dados.nome} aria-label={dados.nome}>
                          <span className="series__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Film size={28} aria-hidden />}{filmeComGente(dados) && <SeloCompanhia />}</span>
                        </button>
                      </li>
                    ))}
                  </Carrossel>
                ) : <p className="jogos__nota">Toque no coração para escolher.</p>}
              </section>
            )}
            {anosDosFilmes(meus).length > 0 && (
              <section className="jogos__secao">
                <TituloDobravel aberta={anosAbertos} alternar={alternarAnos}>Meus anos · {anosDosFilmes(meus).length}</TituloDobravel>
                {anosAbertos && <Anos meus={meus} abrir={abrirAno} />}
              </section>
            )}
            <div className="series__metades">
              <section className="jogos__secao series__todas">
                <h2>Todos os filmes</h2>
                <Capa titulo="Todos" detalhe={quantosFilmes(meus.length)} mosaico montagem={montagemDe(meus, 16)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir('todos')} />
              </section>
            </div>
            <div className="capas">
              {([['vistos', CircleCheck], ['revistos', RotateCcw], ['quero', Bookmark]] as const).map(([l, Icone]) => {
                const nela = meus.filter(LISTAS[l].entra);
                return <Capa key={l} titulo={LISTAS[l].titulo} detalhe={quantosFilmes(nela.length)} montagem={montagemDe(nela)} icone={<Icone size={28} aria-hidden />} aoAbrir={() => ir(l)} />;
              })}
            </div>
            {meus.length > 0 && <ResenhasSeries minhas={meus} abrir={setAberto} dobra="resenhas-filmes" vazio="Abra um filme e toque em “Minha opinião”." />}
          </>
        )}
      </div>
      {escolhendo && <Escolher titulo="Filmes queridinhos" marca={<Heart size={18} fill="currentColor" aria-hidden />} itens={meus} tem={(f) => Boolean(f.favorito)}
        alternar={(id) => mudarFilme(id, (f) => ({ ...f, favorito: !f.favorito }))} aoFechar={() => setEscolhendo(false)} />}
      {sorteando && <SorteioFilmes itens={meus} aoFechar={() => setSorteando(false)} abrir={(id) => { setSorteando(false); setAberto(id); }} />}
      {escolhido && <FichaFilme key={escolhido.id} id={escolhido.id} filme={escolhido.dados} aoFechar={() => setAberto(undefined)} />}
    </div>
  );
}
