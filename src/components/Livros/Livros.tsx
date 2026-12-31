import { ArrowUpRight, BookMarked, BookOpen, Check, ChevronLeft, Clock, Dices, Heart, Library, PenLine, Plus, Search, Target, X, Tablet, Tag } from 'lucide-react';
import { buscar, combina } from '../../data/busca';
import { useEffect, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { listar, salvar } from '../../data/armazem';
import { buscarLivros, mesmoLivro, type Achado } from '../../data/livrosBusca';
import { anoDaMeta, paginasLidas, porcentoDe, type Livro } from '../../data/livrosModelo';
import { useVersaoDados } from '../../data/useDados';
import { Capa } from '../Capa/Capa';
import { Carrossel } from '../Carrossel/Carrossel';
import '../Jogos/Jogos.css';
import '../Series/Series.css';
import './Livros.css';
import { CapaLivro } from './CapaLivro';
import { Colecao, FILTROS } from './Colecao';
import { Estrelas } from './Estrelas';
import { MetasLeitura } from './MetasLeitura';
import { Postagem, ResenhaLivro } from './Postagem';
import { SorteioLivros } from './SorteioLivros';
import { lerTags } from './Tags';
import { buscarCapas } from './capas';
import { carregarEstante } from './carregarEstante';
import { RecapLivros } from './RecapLivros';
import { Estante } from './Estante';
import { FichaLivro } from './FichaLivro';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';

type Guardado = { id: string; dados: Livro };

const terminou = (l: Livro) => [...l.lidas].sort().at(-1) ?? '';
const quantos = (n: number) => `${n} ${n === 1 ? 'livro' : 'livros'}`;
const hoje = () => new Date().toLocaleDateString('sv');

/** A pesquisa no topo, igual à de séries e filmes. */
function Busca({ meus, abrir }: { meus: Guardado[]; abrir: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const [achados, setAchados] = useState<Achado[]>();
  const [aviso, setAviso] = useState('');
  const termo = busca.trim();

  // Espera a pessoa parar de digitar antes de perguntar.
  useEffect(() => {
    setAchados(undefined);
    setAviso('');
    if (termo.length < 2) return;
    let vale = true;
    const espera = setTimeout(() => {
      buscarLivros(termo).then(
        (lista) => vale && (setAchados(lista), setAviso(lista.length ? '' : 'Nada encontrado.')),
        (e: Error) => vale && setAviso(e.message),
      );
    }, 600);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [termo]);

  const meuIgual = (a: Achado) => meus.find((m) => mesmoLivro(a, m.dados));
  // Os seus aparecem na hora, antes dos da internet.
  const seus = termo.length >= 2 ? buscar(meus, termo, (m) => [m.dados.titulo, m.dados.autor]).slice(0, 5) : [];
  const deFora = achados?.filter((a) => !seus.includes(meuIgual(a)!))
    .sort((a, b) => combina(termo, b.titulo, b.autor) - combina(termo, a.titulo, a.autor));
  const criar = (achado: Achado) => {
    const id = crypto.randomUUID();
    void salvar('livros', id, { ...achado, situacao: 'quero', lidas: [], criada: hoje(), mexida: Date.now() } satisfies Livro);
    setBusca('');
    abrir(id);
  };

  return (
    <div className="pesquisa" onKeyDown={(e) => e.key === 'Escape' && setBusca('')}>
      <div className="pesquisa__barra">
        <Search size={19} aria-hidden />
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Qual livro você quer adicionar?" aria-label="Pesquisar um livro para adicionar" autoComplete="off" />
        {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar a pesquisa"><X size={16} aria-hidden /></button>}
      </div>
      {termo.length >= 2 && (
        <div className="pesquisa__painel">
          {aviso && <p className="pesquisa__aviso" role="status">{aviso}</p>}
          {!achados && !aviso && <div className="pesquisa__espera" role="status" aria-label="Procurando…"><i /><i /><i /></div>}
          <ul className="achados">
            {seus.map(({ id, dados }) => (
              <li key={id}>
                <button type="button" onClick={() => { setBusca(''); abrir(id); }} aria-label={`Abrir ${dados.titulo}`}>
                  <CapaLivro livro={dados} />
                  <span><strong>{dados.titulo}</strong><small><Check size={12} aria-hidden /> {dados.autor}</small></span>
                  <b aria-hidden>Abrir</b>
                </button>
              </li>
            ))}
            {deFora?.map((a, n) => {
              const meu = meuIgual(a);
              return (
                <li key={n}>
                  <button type="button" onClick={() => { if (meu) { setBusca(''); abrir(meu.id); } else criar(a); }} aria-label={`${meu ? 'Abrir' : 'Adicionar'} ${a.titulo}`}>
                    <CapaLivro livro={a} />
                    <span><strong>{a.titulo}</strong><small>{meu && <Check size={12} aria-hidden />} {[a.autor, a.ano].filter(Boolean).join(' · ')}</small></span>
                    <b aria-hidden>{meu ? 'Abrir' : <Plus size={18} />}</b>
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="jogos__link" onClick={() => criar({ titulo: termo })}>Preencher à mão “{termo}”</button>
        </div>
      )}
    </div>
  );
}

/** O cartão do livro que está sendo lido, com uma linha fina mostrando até onde já foi. */
function Lendo({ livro, abrir }: { livro: Livro; abrir: () => void }) {
  const lido = porcentoDe(livro);
  const { paginas, paginaAtual: pagina } = livro;
  return (
    <li>
      <button type="button" className="destaque lendo" onClick={abrir}>
        <span className="lendo__capa"><CapaLivro livro={livro} /></span>
        <span className="lendo__texto">
          <strong>{livro.titulo}</strong>
          {livro.autor && <small>{livro.autor}</small>}
          <span className="lendo__trilho" role="progressbar" aria-valuenow={lido} aria-valuemin={0} aria-valuemax={100} style={{ '--lido': `${lido}%` } as CSSProperties}><i /></span>
          <span className="lendo__pe">
            <small>{pagina ? (paginas ? `${pagina} de ${paginas}` : `Página ${pagina}`) : 'Começando'}</small>
            <small>{lido}%</small>
          </span>
        </span>
      </button>
    </li>
  );
}

/** O fim da tela em três abas: tudo junto, só as atualizações e só as resenhas. */
function Feed({ meus, abrir }: { meus: Guardado[]; abrir: (id: string) => void }) {
  const [aba, setAba] = useState<'recentes' | 'atualizacoes' | 'resenhas'>('recentes');
  const [quantas, setQuantas] = useState(3);
  const atualizacoes = meus.flatMap((m) => (m.dados.atualizacoes ?? []).map((a) => ({
    data: a.data, mexida: m.dados.mexida,
    cartao: <Postagem key={m.id + a.id} livro={m.dados} atualizacao={a} abrir={() => abrir(m.id)} />,
  })));
  const resenhas = meus.filter((m) => m.dados.resenha?.trim()).map((m) => ({
    data: m.dados.resenhaEm ?? '', mexida: m.dados.mexida,
    cartao: <ResenhaLivro key={m.id} livro={m.dados} abrir={() => abrir(m.id)} />,
  }));
  // No mesmo dia, vale o livro mexido por último.
  const listas = { recentes: [...atualizacoes, ...resenhas], atualizacoes, resenhas };
  const vistos = [...listas[aba]].sort((x, y) => y.data.localeCompare(x.data) || y.mexida - x.mexida);
  const botao = (v: typeof aba, Icone: typeof Clock, nome: string) => (
    <button type="button" role="tab" aria-selected={aba === v} onClick={() => { setAba(v); setQuantas(3); }}>
      <Icone size={18} aria-hidden />{nome}<small>{listas[v].length}</small>
    </button>
  );
  return (
    <section className="jogos__secao livros__feed atualizacoes">
      <div className="livros__abas" role="tablist">
        {botao('recentes', Clock, 'Recentes')}
        {botao('atualizacoes', BookOpen, 'Atualizações de leitura')}
        {botao('resenhas', PenLine, 'Resenhas')}
      </div>
      {vistos.length === 0
        ? <p className="jogos__nota">{aba === 'resenhas' ? 'Abra um livro e escreva em “Resenha”.' : 'Anote onde você parou em um livro e aparece aqui.'}</p>
        : <ul className="resenhas">{vistos.slice(0, quantas).map((v) => v.cartao)}</ul>}
      {vistos.length > quantas && <button type="button" className="jogos__link" onClick={() => setQuantas(quantas + 10)}>Ver mais</button>}
    </section>
  );
}

/** Só as capas guardadas entram na montagem, para não aparecer imagem quebrada. */
const montagemDe = (itens: Guardado[], n = 1) =>
  itens.filter((m) => m.dados.capa).slice(0, n).map((m) => <span key={m.id}><img src={m.dados.capa} alt="" loading="lazy" decoding="async" /></span>);

export function Livros({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const [busca, setBusca] = useSearchParams();
  const [aberto, setAberto] = useState(() => busca.get('livro') ?? undefined);
  const [aviso, setAviso] = useState('');
  const [sorteando, setSorteando] = useState(false);

  useEffect(() => {
    void carregarEstante().then(() => buscarCapas(setAviso));
  }, []);
  const lista = busca.get('lista') ?? '';
  const anoAberto = busca.get('ano');
  const ir = (l: string) => setBusca({ ver: 'livros', lista: l });
  const tag = busca.get('tag');

  const meus: Guardado[] = listar<Livro>('livros');
  const nela = (l: string) => meus.filter((m) => FILTROS[l]!.entra(m.dados));
  // Primeiro o que teve a leitura atualizada por último.
  const quando = (l: Livro) => l.paradoEm ?? l.inicioEm ?? '';
  const lendo = nela('lendo').sort((a, b) => quando(b.dados).localeCompare(quando(a.dados)) || b.dados.mexida - a.dados.mexida);
  const favoritos = nela('favoritos');
  const lidosEm = (a: string) => meus.filter((m) => m.dados.lidas.some((d) => d.startsWith(a))).sort((x, y) => terminou(y.dados).localeCompare(terminou(x.dados)));
  const anos = [...new Set(meus.flatMap((m) => m.dados.lidas.map((d) => d.slice(0, 4))).filter(Boolean))].sort().reverse();
  const paginas = meus.reduce((n, m) => n + paginasLidas(m.dados), 0);
  const escolhido = meus.find((m) => m.id === aberto);

  const contador = (n: number, um: string, varios: string, l: string) => (
    <li><button type="button" onClick={() => ir(l)}><strong>{n.toLocaleString('pt-BR')}</strong> {n === 1 ? um : varios}</button></li>
  );

  return (
    <div className="series livros">
      <div className="jogos__barra">
        <button type="button" className="jogos__redondo" onClick={anoAberto ? () => setBusca({ ver: 'livros' }) : voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
      </div>
      <Busca meus={meus} abrir={setAberto} />
      {aviso && <p className="jogos__nota" role="status">{aviso}</p>}
      <div className="tela" key={anoAberto ?? ''}>
        {anoAberto ? <RecapLivros key={anoAberto} ano={anoAberto} livros={meus} abrir={setAberto} />
          : (
            <>
              {meus.length > 0 && (
                <ul className="resumo resumo--cinco">
                  {contador(nela('lido').length, 'livro lido', 'livros lidos', 'lido')}
                  <li><button type="button" onClick={() => ir('favoritos')}><strong>{favoritos.length}</strong> <Heart className="livros__coracao" size={15} aria-hidden /> {favoritos.length === 1 ? 'queridinho' : 'queridinhos'}</button></li>
                  {contador(nela('quero').length, 'para ler', 'para ler', 'quero')}
                  {contador(nela('tenho').length, 'livro na estante', 'livros na estante', 'tenho')}
                  {contador(paginas, 'página lida', 'páginas lidas', 'lido')}
                </ul>
              )}
              {nela('sempaginas').length > 0 && <button type="button" className="jogos__link" onClick={() => ir('sempaginas')}>{quantos(nela('sempaginas').length)} que você leu sem número de páginas</button>}
              {lendo.length > 0 && (
                <section className="jogos__secao">
                  <h2>Lendo agora</h2>
                  <Carrossel total={lendo.length} porVez={2} className="destaques__fila lendo__fila">
                    {lendo.map(({ id, dados }) => <Lendo key={id} livro={dados} abrir={() => setAberto(id)} />)}
                  </Carrossel>
                </section>
              )}

              <div className="backlog__botoes">
                <button type="button" onClick={() => ir('todos')}><BookMarked size={40} strokeWidth={1.5} aria-hidden />Todos e filtros</button>
                <button type="button" onClick={() => ir('estante')}><Library size={40} strokeWidth={1.5} aria-hidden />Minha estante</button>
                <button type="button" onClick={() => ir('meukindle')}><Tablet size={40} strokeWidth={1.5} aria-hidden />Meu Kindle · {nela('kindle').length}</button>
                {meus.length > 0 && <button type="button" onClick={() => setSorteando(true)}><Dices size={40} strokeWidth={1.5} aria-hidden />Sortear para ler</button>}
                <button type="button" onClick={() => ir('metas')}><Target size={40} strokeWidth={1.5} aria-hidden />Metas de leitura · {anoDaMeta(hoje())}</button>
              </div>

              {favoritos.length > 0 && (
                <section className="jogos__secao">
                  <h2>Livros queridinhos · {favoritos.length}</h2>
                  <Carrossel total={favoritos.length} porVez={6} className="favoritas">
                    {favoritos.map(({ id, dados }) => (
                      <li key={id}><button type="button" onClick={() => setAberto(id)} title={dados.titulo} aria-label={dados.titulo}><CapaLivro livro={dados} /></button>{dados.situacao === 'lido' && <Estrelas nota={dados.nota} />}</li>
                    ))}
                  </Carrossel>
                </section>
              )}

              {anos.length > 0 && (
                <section className="jogos__secao">
                  <h2>Meus anos · {anos.length}</h2>
                  <Carrossel total={anos.length} porVez={3} className="anos">
                    {anos.map((a) => {
                      const capa = lidosEm(a).find((m) => m.dados.capa)?.dados.capa;
                      return (
                        <li key={a}>
                          <button type="button" className="ano" onClick={() => setBusca({ ver: 'livros', ano: a })}>
                            {capa && <img src={capa} alt="" loading="lazy" decoding="async" />}
                            <span><small>Retrospectiva</small><strong>{a}</strong><small>{quantos(lidosEm(a).length)}</small></span>
                            <ArrowUpRight size={18} aria-hidden />
                          </button>
                        </li>
                      );
                    })}
                  </Carrossel>
                </section>
              )}

              {meus.length > 0 && (
                <>
                  <section className="jogos__secao series__todas">
                    <h2>Todos os livros</h2>
                    <Capa titulo="Todos" detalhe={quantos(meus.length)} mosaico montagem={montagemDe(meus, 16)} icone={<Library size={28} aria-hidden />} aoAbrir={() => ir('todos')} />
                  </section>
                </>
              )}

              {meus.length > 0 && (
                <div className="capas">
                  {(['lendo', 'quero', 'lido', 'relido', 'abandonado'] as const).map((l) => {
                    const Icone = FILTROS[l]!.icone;
                    return <Capa key={l} titulo={FILTROS[l]!.titulo} detalhe={quantos(nela(l).length)} montagem={montagemDe(nela(l))} icone={<Icone size={28} aria-hidden />} aoAbrir={() => ir(l)} />;
                  })}
                </div>
              )}

              {lerTags().length > 0 && (
                <section className="jogos__secao">
                  <h2>Minhas tags</h2>
                  <div className="capas">
                    {lerTags().map((t) => {
                      const nela = meus.filter((m) => m.dados.tags?.includes(t));
                      return <Capa key={t} titulo={t} detalhe={quantos(nela.length)} montagem={montagemDe(nela)} icone={<Tag size={28} aria-hidden />} aoAbrir={() => setBusca({ ver: 'livros', tag: t })} />;
                    })}
                  </div>
                </section>
              )}

              {meus.length > 0 && <Feed meus={meus} abrir={setAberto} />}
            </>
          )}
      </div>
      {(lista || tag) && (
        <Janela titulo={lista === 'estante' || lista === 'meukindle' ? 'Minha estante' : lista === 'metas' ? `Metas de leitura ${anoDaMeta(hoje())}` : 'Meus livros'} aoFechar={() => setBusca({ ver: 'livros' }, { replace: true })} estilo={variaveisDaJanela(lerEstilo())}>
          <div className="modal-livros">
            {lista === 'estante' || lista === 'meukindle' ? <Estante key={lista} livros={meus} abrir={setAberto} inicial={lista === 'estante' ? 'estante' : 'kindle'} />
              : lista === 'metas' ? <MetasLeitura livros={meus} abrir={setAberto} />
              : <Colecao filtro={tag ? `tag:${tag}` : lista} livros={meus} ir={ir} abrir={setAberto} />}
          </div>
        </Janela>
      )}
      {sorteando && <SorteioLivros itens={meus} aoFechar={() => setSorteando(false)} abrir={(id) => { setSorteando(false); setAberto(id); }} />}
      {escolhido && <FichaLivro key={escolhido.id} id={escolhido.id} livro={escolhido.dados} aoFechar={() => { setAberto(undefined); if (busca.has('livro')) setBusca({ ver: 'livros' }, { replace: true }); }} />}
    </div>
  );
}
