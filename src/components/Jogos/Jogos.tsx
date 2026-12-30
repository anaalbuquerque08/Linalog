import { ChevronLeft, ChevronRight, Dices, Heart, Library, ListFilter, ListPlus, Pencil, Plus, RefreshCw, Trash2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Aviso } from '../Aviso/Aviso';
import { apagar, listar } from '../../data/armazem';
import { anos, doMes, entradas, filtrar, finalizadosDoAno, foiPlatinado, juntar, mesDe, resumo, SITUACOES, sugestoesDoMes, type Item, type Marca } from '../../data/jogosModelo';
import { biblioteca, concluirSteam, conectarSteam, desconectarSteam, steamDisponivel, steamId, type Biblioteca } from '../../data/steam';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import { Backlog } from './Backlog';
import { BarraBusca } from './BarraBusca';
import { Capa } from '../Capa/Capa';
import { CapaJogo, enderecoDaCapa } from './CapaJogo';
import { Continuos } from './Continuos';
import { Destaques } from './Destaques';
import { EditorLista } from './EditorLista';
import { FichaJogo, horas, marcar } from './FichaJogo';
import { Filtros, quantosFiltros, SEM_FILTRO } from './Filtros';
import { IconeSteam } from './IconeSteam';
import { NovoJogo } from './NovoJogo';
import { Resenhas } from './Resenhas';
import { Tirar } from './Tirar';
import { useDuracoes } from './useDuracoes';
import { useFichas } from './useFichas';
import { usePlatinas } from './usePlatinas';
import './Jogos.css';

const POR_VEZ = 24;
const MESES = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const nomeDoMes = (mes: string) => new Date(`${mes}-15`).toLocaleDateString('pt-BR', { month: 'long' });
const quantos = (n: number) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;
/** As capas dos primeiros jogos que têm uma, para a montagem do quadro. */
const montagemDe = (itens: Item[]) => itens.filter(enderecoDaCapa).slice(0, 4).map((i) => <CapaJogo key={i.id} item={i} />);

function Grade({ itens, abrir, tirar }: { itens: Item[]; abrir: (id: string) => void; tirar?: (item: Item) => void }) {
  return (
    <ul className="jogos__grade">
      {itens.map((i) => (
        <li key={i.id} className="jogo-item">
          <button type="button" className="jogo" onClick={() => abrir(i.id)}>
            <CapaJogo item={i} />
            <span className="jogo__nome">{i.nome}</span>
          </button>
          {tirar && <Tirar nome={i.nome} aoTirar={() => tirar(i)} />}
        </li>
      ))}
    </ul>
  );
}

/** Jogos em linhas: capinha, nome, favorito, platina e horas. */
function Linhas({ itens, abrir }: { itens: Item[]; abrir: (id: string) => void }) {
  return (
    <ul className="finalizados">
      {itens.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => abrir(item.id)}>
            <CapaJogo item={item} />
            <strong>{item.nome}</strong>
            <span className="finalizados__marcas">
              {item.favorito && <Heart size={16} fill="currentColor" className="finalizados__favorito" aria-label="Favorito" />}
              {foiPlatinado(item) && <Trophy size={16} className="finalizados__platina" aria-label="Platinado" />}
              {item.minutos !== undefined && horas(item.minutos)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="jogos__secao">
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

interface Periodo {
  chave: string;
  rotulo: string;
  quantidade: number;
  ativo?: boolean;
  abrir: () => void;
}

/** Botõezinhos com nome e quantidade, para andar entre anos e meses. */
function Periodos({ rotulo, botoes }: { rotulo: string; botoes: Periodo[] }) {
  return (
    <div className="periodos" role="group" aria-label={rotulo}>
      {botoes.map((b) => (
        <button key={b.chave} type="button" aria-current={b.ativo ? 'page' : undefined} onClick={b.abrir}>
          <strong>{b.rotulo}</strong>
          <span>{quantos(b.quantidade)}</span>
        </button>
      ))}
    </div>
  );
}

function Todos({ itens, abrir }: { itens: Item[]; abrir: (id: string) => void }) {
  const [limite, setLimite] = useState(POR_VEZ);
  const [escondidos, setEscondidos] = useState(false);
  const [daFamilia, setDaFamilia] = useState(false);
  // Os escondidos aparecem juntos, sem separar por aba.
  const lista = itens.filter((i) => Boolean(i.oculto) === escondidos && (escondidos || Boolean(i.familia) === daFamilia));
  const contar = (familia: boolean) => itens.filter((i) => !i.oculto && Boolean(i.familia) === familia).length;

  return (
    <section className="jogos__secao">
      <div className="biblioteca__topo">
      <h2>{escondidos ? 'Jogos escondidos' : 'Biblioteca'}</h2>
      {!escondidos && (
        <div className="ficha__tipo jogos__abas" role="group" aria-label="De quem são os jogos">
          {[false, true].map((familia) => (
            <button key={String(familia)} type="button" aria-pressed={daFamilia === familia} onClick={() => { setDaFamilia(familia); setLimite(POR_VEZ); }}>
              {familia ? 'Família Steam' : 'Meus jogos'} · {contar(familia)}
            </button>
          ))}
        </div>
      )}
      </div>
      {lista.length === 0 ? <p className="jogos__nota">Nada por aqui.</p> : <Grade itens={lista.slice(0, limite)} abrir={abrir} />}
      {lista.length > limite && <Botao variante="suave" onClick={() => setLimite((n) => n + POR_VEZ)}>Mostrar mais</Botao>}
      <button type="button" className="jogos__link" onClick={() => setEscondidos((v) => !v)}>
        {escondidos ? 'Ver a biblioteca' : 'Ver jogos escondidos'}
      </button>
    </section>
  );
}

export function Jogos({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const id = steamId();
  const [dados, setDados] = useState<Biblioteca | null>(null);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useSearchParams();
  const [aberto, setAberto] = useState<string>();
  const [adicionando, setAdicionando] = useState<string>();
  const [sincronizando, setSincronizando] = useState(false);
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState('');
  /** 'nova' ou o id da lista em edição */
  const [editandoLista, setEditandoLista] = useState<string>();
  const [filtro, setFiltro] = useState(SEM_FILTRO);
  const [filtrando, setFiltrando] = useState(false);
  const ano = busca.get('ano');
  const mes = busca.get('mes');
  const idLista = busca.get('lista');
  const todos = busca.has('todos');
  const noBacklog = busca.has('backlog');
  const anoFinalizado = busca.get('finalizados');

  useEffect(() => {
    if (!steamDisponivel) return;
    let vale = true;
    setErro('');
    concluirSteam()
      // Primeiro o que já está guardado, depois o que a Steam diz agora.
      .then(() => biblioteca())
      .then((d) => {
        if (vale) setDados(d);
        return biblioteca(true);
      })
      .then((d) => vale && setDados(d))
      .catch((e: Error) => vale && setErro(e.message));
    return () => void (vale = false);
  }, [id]);

  const marcas = new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados]));
  const itens = juntar(id ? (dados?.jogos ?? []) : [], marcas);
  const visiveis = itens.filter((i) => !i.oculto);
  usePlatinas(visiveis);
  const listas = listar<{ nome: string }>('listas').sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR'));
  const lista = listas.find((l) => l.id === idLista);
  const continuos = visiveis.filter((i) => i.continuo);
  const jogando = visiveis.filter((i) => i.estado === 'jogando' && !i.continuo);
  const destaque = jogando.length > 0 ? jogando : visiveis.filter((i) => i.ultimo && !i.continuo).slice(0, 1);

  const ir = (parametros: Record<string, string>) => setBusca({ ver: 'jogos', ...parametros });
  const recuar = () => {
    if (mes) ir({ ano: mes.slice(0, 4) });
    else if (ano || idLista || todos || anoFinalizado || noBacklog) ir({});
    else voltar();
  };

  /** Busca de novo, sem esperar o cache, e conta o que veio. */
  const atualizar = async () => {
    setSincronizando(true);
    setVersao((v) => v + 1);
    setResultado('Sincronizando com a Steam…');
    setErro('');
    try {
      const d = await biblioteca(true);
      setDados(d);
      setResultado(
        !d?.familia
          ? 'A ponte no Supabase ainda é a antiga: publique o código novo para os jogos da família virem.'
          : d.familia.length === 0
            ? 'Sincronizado. A Steam não mostrou jogos da família das últimas 2 semanas; os outros dá para pesquisar na barra.'
            : `Sincronizado. Da família vieram: ${d.familia.map((f) => f.nome).join(', ')}.`,
      );
    } catch (e) {
      setResultado((e as Error).message);
    } finally {
      setSincronizando(false);
    }
  };


  const numeros = resumo(itens);

  /** Os marcados no período e os que a Steam mostra jogados nele. */
  const quantosEm = (periodo: string) => visiveis.filter((i) =>
    entradas(i).some((e) => e.mes.startsWith(periodo)) ||
    (!i.estado && entradas(i).length === 0 && i.ultimo && mesDe(new Date(i.ultimo * 1000)).startsWith(periodo))).length;
  // Dentro de um ano, destaca ele; na entrada, o ano atual.
  const destacado = ano ?? String(new Date().getFullYear());
  const botoesDosAnos = anos(visiveis).map((a) => ({ chave: a, rotulo: a, quantidade: quantosEm(a), ativo: a === destacado, abrir: () => ir({ ano: a }) }));
  const finalizados = anoFinalizado ? finalizadosDoAno(visiveis, anoFinalizado) : [];

  const mesesDoAno = ano ? MESES.map((m) => {
    const chave = `${ano}-${m}`;
    return { chave, jogos: [...doMes(visiveis, chave), ...sugestoesDoMes(visiveis, chave)] };
  }) : [];

  const jogoAberto = itens.find((i) => i.id === aberto);

  // A lista de jogos que está na tela, para o filtro. Fora de uma lista, não há o que filtrar.
  const daTela = mes ? [...doMes(visiveis, mes), ...sugestoesDoMes(visiveis, mes)]
    : ano ? undefined
      : noBacklog ? visiveis.filter((i) => i.estado === 'backlog')
        : anoFinalizado ? finalizados.map((f) => f.item)
          : lista ? visiveis.filter((i) => i.listas?.includes(lista.id))
            : todos ? visiveis
              : undefined;
  const ativos = quantosFiltros(filtro);
  // Só pergunta à Steam e ao IGDB quando o filtro vai ser usado.
  const paraConsultar = filtrando || ativos > 0 ? (daTela ?? []) : [];
  const { fichas, antiga, buscando } = useFichas(paraConsultar);
  const avisoDuracao = useDuracoes(paraConsultar);
  const passam = (grupo: Item[]) => (ativos > 0 ? filtrar(grupo, filtro, fichas) : grupo);
  const generos = [...new Set([...filtro.generos, ...(daTela ?? []).flatMap((i) => fichas[i.id]?.generos ?? [])])]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const botaoFiltro = daTela && (
    <button type="button" className="jogos__filtro" aria-pressed={ativos > 0} onClick={() => setFiltrando(true)}
      aria-label={ativos > 0 ? `Filtrar jogos, ${ativos} ligados` : 'Filtrar jogos'} title="Filtrar jogos">
      <ListFilter size={22} aria-hidden />
    </button>
  );

  return (
    <div className="jogos">
      <div className="jogos__barra">
        <button type="button" className="jogos__redondo" onClick={recuar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
        {id && (
          <button type="button" className="jogos__redondo jogos__sincronizar" onClick={() => void atualizar()} disabled={sincronizando}
            aria-label="Sincronizar com a Steam" title="Sincronizar com a Steam">
            <IconeSteam size={20} />
            <RefreshCw size={12} className={sincronizando ? 'gira' : undefined} aria-hidden />
          </button>
        )}
      </div>
      {daTela && ativos > 0 && (
        <p className="jogos__nota" role="status">
          {passam(daTela).length} de {quantos(daTela.length)} com o filtro{buscando && ', ainda buscando informações…'}{' '}
          <button type="button" className="jogos__link" onClick={() => setFiltro(SEM_FILTRO)}>Limpar</button>
        </p>
      )}
      {resultado && <p className="jogos__nota" role="status">{resultado}</p>}
      <div className="jogos__procura">
        <BarraBusca itens={itens} lista={lista?.id} abrir={setAberto} aMao={setAdicionando} />
        {botaoFiltro}
      </div>

      <Aviso texto={erro} />
      {steamDisponivel && !id && (
        <Cartao titulo="Steam">
          <p>Entre com a sua conta da Steam para trazer seus jogos.</p>
          <Botao onClick={conectarSteam}>Entrar com a Steam</Botao>
        </Cartao>
      )}
      {id && !dados && !erro && <p className="jogos__nota">Carregando seus jogos da Steam…</p>}
      {dados?.privado && (
        <Cartao titulo="Jogos fechados">
          <p>Na Steam, abra Editar perfil → Privacidade e deixe “Detalhes dos jogos” como Público. Depois volte aqui.</p>
        </Cartao>
      )}

      <div className="tela" key={[ano, mes, idLista, todos, noBacklog, anoFinalizado].join('|')}>
      {mes ? (
        <>
          <h2 className="jogos__titulo">{nomeDoMes(mes)} de {mes.slice(0, 4)}</h2>
          {SITUACOES.map((s) => {
            const grupo = passam(visiveis.filter((i) => entradas(i).some((e) => e.mes === mes && e.grupo === s.valor)));
            return grupo.length > 0 && <Secao key={s.valor} titulo={`${s.grupo} (${grupo.length})`}><Grade itens={grupo} abrir={setAberto} /></Secao>;
          })}
          {doMes(visiveis, mes).length === 0 && <p className="jogos__nota">Nenhum jogo marcado neste mês. Toque num jogo e escolha a situação, ou pesquise na barra.</p>}
          {sugestoesDoMes(visiveis, mes).length > 0 && (
            <Secao titulo="Jogados neste mês, ainda sem marcação"><Grade itens={passam(sugestoesDoMes(visiveis, mes))} abrir={setAberto} /></Secao>
          )}
        </>
      ) : ano ? (
        <>
          <Periodos rotulo="Anos" botoes={botoesDosAnos} />
          <h2 className="jogos__titulo">{ano}</h2>
          {mesesDoAno.map(({ chave, jogos }) => jogos.length > 0 && (
            <section key={chave} className="jogos__secao">
              <button type="button" className="mes__titulo" onClick={() => ir({ ano, mes: chave })}>
                <h3>{nomeDoMes(chave)}</h3>
                <span>{quantos(jogos.length)}</span>
                <ChevronRight size={16} aria-hidden />
              </button>
              <Linhas itens={jogos} abrir={setAberto} />
            </section>
          ))}
          {mesesDoAno.some((m) => m.jogos.length === 0) && (
            <div className="mes__vazios" role="group" aria-label="Meses sem jogos">
              <span>Sem jogos:</span>
              {mesesDoAno.filter((m) => m.jogos.length === 0).map(({ chave }) => (
                <button key={chave} type="button" onClick={() => ir({ ano, mes: chave })}>{nomeDoMes(chave)}</button>
              ))}
            </div>
          )}
        </>
      ) : noBacklog ? (
        <Backlog itens={daTela!} mostrados={passam(daTela!)} abrir={setAberto} adicionar={() => setEditandoLista('backlog')} />
      ) : anoFinalizado ? (
        <>
          <h2 className="jogos__titulo">Finalizados em {anoFinalizado}</h2>
          {finalizados.length === 0 && <p className="jogos__nota">Nenhum ainda. Abra um jogo e marque “Finalizado” ou “Platinado”.</p>}
          {MESES.map((m) => {
            const doMesm = finalizados.filter((f) => f.mes === `${anoFinalizado}-${m}` && passam([f.item]).length > 0);
            return doMesm.length > 0 && (
              <Secao key={m} titulo={nomeDoMes(`${anoFinalizado}-${m}`)}>
                <Linhas itens={doMesm.map((f) => f.item)} abrir={setAberto} />
              </Secao>
            );
          })}
        </>
      ) : lista ? (
        <Secao titulo={lista.dados.nome}>
          {visiveis.some((i) => i.listas?.includes(lista.id))
            ? <Grade itens={passam(daTela!)} abrir={setAberto}
                tirar={(i) => marcar(i.id, { listas: i.listas?.filter((x) => x !== lista.id) })} />
            : <p className="jogos__nota">Lista vazia.</p>}
          <button type="button" className="jogos__link" onClick={() => setEditandoLista(lista.id)}>
            <Pencil size={14} aria-hidden /> Escolher os jogos
          </button>
          <button type="button" className="jogos__link" onClick={() => { if (confirm(`Apagar a lista “${lista.dados.nome}”? Os jogos continuam.`)) { void apagar('listas', lista.id); ir({}); } }}>
            <Trash2 size={14} aria-hidden /> Apagar esta lista
          </button>
        </Secao>
      ) : todos ? (
        <Todos itens={passam(itens)} abrir={setAberto} />
      ) : (
        <>
          {numeros.total > 0 && (
            <ul className="resumo">
              <li><strong>{horas(numeros.minutos)}</strong> jogadas no total</li>
              <li><strong>{numeros.naSemana}</strong> {numeros.naSemana === 1 ? 'jogo' : 'jogos'} nesta semana</li>
              <li><button type="button" onClick={() => ir({ todos: '1' })}><strong>{numeros.total}</strong> {numeros.total === 1 ? 'jogo jogado' : 'jogos jogados'}</button></li>
              <li><button type="button" onClick={() => ir({ finalizados: String(new Date().getFullYear()) })}><strong>{numeros.finalizados}</strong> {numeros.finalizados === 1 ? 'finalizado' : 'finalizados'} em {new Date().getFullYear()}</button></li>
            </ul>
          )}
          {destaque.length > 0 && <Destaques titulo={jogando.length > 0 ? `Jogando agora · ${jogando.length}` : 'Jogado por último'} itens={destaque} abrir={setAberto} />}
          {continuos.length > 0 && <Continuos itens={continuos} abrir={setAberto} />}
          <section className="jogos__secao">
            <div className="listas__topo">
              <h2>Minhas listas</h2>
              <button type="button" onClick={() => setEditandoLista('nova')}><Plus size={16} aria-hidden /> Nova lista</button>
            </div>
            <div className="capas">
              <Capa titulo="Biblioteca" detalhe={quantos(visiveis.length)} montagem={montagemDe(visiveis)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir({ todos: '1' })} />
              <Capa titulo="Backlog" detalhe={quantos(visiveis.filter((i) => i.estado === 'backlog').length)} montagem={montagemDe(visiveis.filter((i) => i.estado === 'backlog'))}
                icone={<Dices size={28} aria-hidden />} aoAbrir={() => ir({ backlog: '1' })} />
              {listas.map((l) => {
                const nela = visiveis.filter((i) => i.listas?.includes(l.id));
                return <Capa key={l.id} titulo={l.dados.nome} detalhe={quantos(nela.length)} montagem={montagemDe(nela)} icone={<ListPlus size={28} aria-hidden />} aoAbrir={() => ir({ lista: l.id })} />;
              })}
            </div>
          </section>
          <Secao titulo="Meus anos">
            <Periodos rotulo="Anos" botoes={botoesDosAnos} />
          </Secao>
          <Secao titulo="Favoritos">
            {visiveis.some((i) => i.favorito)
              ? <Grade itens={visiveis.filter((i) => i.favorito)} abrir={setAberto} />
              : <p className="jogos__nota">Abra um jogo e toque no coração.</p>}
          </Secao>
          <Secao titulo="Platinados">
            {visiveis.some(foiPlatinado)
              ? <Grade itens={visiveis.filter(foiPlatinado)} abrir={setAberto} />
              : <p className="jogos__nota">Abra um jogo e escolha a situação “Platinado”.</p>}
          </Secao>
          <Resenhas itens={visiveis} conectada={Boolean(id)} versao={versao} abrir={setAberto} />
          {id && <button type="button" className="jogos__link" onClick={() => void desconectarSteam().then(() => setDados(null))}>Desconectar a Steam</button>}
        </>
      )}
      </div>

      {editandoLista && (
        <EditorLista itens={visiveis} backlog={editandoLista === 'backlog'}
          lista={editandoLista === 'nova' || editandoLista === 'backlog' ? undefined : lista && { id: lista.id, nome: lista.dados.nome }}
          aoFechar={() => setEditandoLista(undefined)} aoSalvar={(novo) => { setEditandoLista(undefined); ir(novo === 'backlog' ? { backlog: '1' } : { lista: novo }); }} />
      )}
      {filtrando && daTela && (
        <Filtros filtro={filtro} aoMudar={setFiltro} generos={generos} quantidade={passam(daTela).length} total={daTela.length} appid={daTela.find((i) => i.appid)?.appid} aoFechar={() => setFiltrando(false)}
          aviso={antiga ? 'Para filtrar por gênero e modo, publique o código novo da ponte no Supabase.' : avisoDuracao || (buscando ? 'Buscando informações dos jogos…' : '')} />
      )}
      {jogoAberto && <FichaJogo key={jogoAberto.id} item={jogoAberto} aoFechar={() => setAberto(undefined)} />}
      {adicionando !== undefined && <NovoJogo nomeInicial={adicionando} mesInicial={mes ?? undefined} listaInicial={lista?.id} aoFechar={() => setAdicionando(undefined)} />}
    </div>
  );
}
