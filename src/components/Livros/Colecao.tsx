import { Hash, ArrowUpDown, BookMarked, BookOpen, Bookmark, Check, CircleCheck, Gift, HandHelping, Headphones, Heart, Library, PenLine, RotateCcw, Search, Star, Tablet, Target, X, type LucideIcon } from 'lucide-react';
import { buscar } from '../../data/busca';
import { useState, type PointerEvent } from 'react';
import { obter, salvar } from '../../data/armazem';
import { estaLendo, juntarParecidos, lugarFora, moverNaEstante, porcentoDe, type Livro } from '../../data/livrosModelo';
import { CapaLivro } from './CapaLivro';
import { Rosto, type Pessoa } from '../Pessoas/Pessoas';
import { CapasGeneros } from './CapasGeneros';
import { Estrelas } from './Estrelas';
import { lerTags, mudarTag } from './Tags';

type Guardado = { id: string; dados: Livro };

/** Os filtros da coluna, na ordem em que aparecem. */
export const FILTROS: Record<string, { grupo?: string; titulo: string; icone: LucideIcon; cor?: string; entra: (l: Livro) => boolean }> = {
  todos: { grupo: 'Leitura', titulo: 'Todos', icone: Library, entra: () => true },
  lido: { titulo: 'Lidos', icone: CircleCheck, cor: 'lido', entra: (l) => l.situacao === 'lido' || l.situacao === 'relendo' },
  lendo: { titulo: 'Lendo', icone: BookOpen, cor: 'lendo', entra: estaLendo },
  sempaginas: { titulo: 'Li sem páginas', icone: Hash, entra: (l) => (l.lidas.length > 0 || l.situacao === 'lido') && !l.paginas },
  quero: { titulo: 'Quero ler', icone: Bookmark, cor: 'quero', entra: (l) => l.situacao === 'quero' },
  relido: { titulo: 'Relidos', icone: RotateCcw, cor: 'relendo', entra: (l) => l.situacao === 'relendo' || l.lidas.length > 1 },
  abandonado: { titulo: 'Abandonei', icone: X, cor: 'abandonado', entra: (l) => l.situacao === 'abandonado' },
  nenhum: { titulo: 'Sem marcar', icone: Bookmark, cor: 'nenhum', entra: (l) => l.situacao === 'nenhum' },
  favoritos: { grupo: 'Minhas marcas', titulo: 'Favoritos', icone: Heart, entra: (l) => Boolean(l.favorito) },
  desejado: { titulo: 'Desejados', icone: Gift, entra: (l) => Boolean(l.desejado) },
  avaliado: { titulo: 'Avaliados', icone: Star, entra: (l) => Boolean(l.nota) },
  resenhas: { titulo: 'Resenhados', icone: PenLine, entra: (l) => Boolean(l.resenha) },
  meta: { titulo: 'Meta de leitura', icone: Target, entra: (l) => Boolean(l.meta) },
  tenho: { grupo: 'Meu exemplar', titulo: 'Na minha estante', icone: BookMarked, entra: (l) => Boolean(l.tenho) },
  kindle: { titulo: 'No meu Kindle', icone: Tablet, entra: (l) => Boolean(l.formatos?.includes('Kindle')) },
  foi: { titulo: 'Não tenho mais', icone: X, entra: (l) => lugarFora(l) === 'foi' },
  outro: { titulo: 'Li de outra pessoa', icone: HandHelping, entra: (l) => lugarFora(l) === 'outro' },
  emprestado: { titulo: 'Emprestei', icone: HandHelping, entra: (l) => Boolean(l.emprestimo) },
  ebook: { grupo: 'Formato', titulo: 'E-book', icone: Tablet, entra: (l) => Boolean(l.formatos?.includes('E-book')) },
  audiobook: { titulo: 'Audiobook', icone: Headphones, entra: (l) => Boolean(l.formatos?.includes('Audiobook')) },
};

const SECOES = [['lido', 'Lidos'], ['lendo', 'Lendo'], ['relendo', 'Relendo'], ['quero', 'Quero ler'], ['abandonado', 'Abandonados'], ['nenhum', 'Sem marcar']] as const;
const ORDENS = [['minha', 'Minha ordem'], ['leitura', 'Lidos por último'], ['nome', 'Por nome'], ['nota', 'Por nota']] as const;

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const terminou = (l: Livro) => [...l.lidas].sort().at(-1) ?? '';
const quantos = (n: number) => `${n} ${n === 1 ? 'livro' : 'livros'}`;
const generosDe = (l: Livro) => (l.generos?.length ? l.generos : ['Sem gênero']);
const porOrdem = (a: Guardado, b: Guardado) => (a.dados.ordem ?? 1e9) - (b.dados.ordem ?? 1e9) || a.dados.titulo.localeCompare(b.dados.titulo, 'pt-BR');

/** A estante toda, filtrando: coluna de listas e tags, anos em cima, busca e organizar. */
export function Colecao({ filtro, livros, ir, abrir }: { filtro: string; livros: Guardado[]; ir: (filtro: string) => void; abrir: (id: string) => void }) {
  const [busca, setBusca] = useState('');
  const [ordem, setOrdem] = useState<(typeof ORDENS)[number][0]>('minha');
  const [ano, setAno] = useState('');
  const [aba, setAba] = useState<'todos' | 'generos' | 'autores'>('todos');
  const [genero, setGenero] = useState('');
  const [organizando, setOrganizando] = useState(false);
  /** Enquanto arrasta, a ordem fica só na tela; grava ao soltar. */
  const [arrastada, setArrastada] = useState<{ id: string; ids: string[] }>();

  const tag = filtro.startsWith('tag:') ? filtro.slice(4) : '';
  const escolhido = FILTROS[filtro] ?? FILTROS.todos!;
  const titulo = tag ? `# ${tag}` : escolhido.titulo;
  const daLista = livros.filter((m) => (tag ? m.dados.tags?.includes(tag) : escolhido.entra(m.dados)));
  const anos = [...new Set(daLista.flatMap((m) => m.dados.lidas.map((d) => d.slice(0, 4))).filter(Boolean))].sort().reverse();
  const doAno = daLista.filter((m) => !ano || m.dados.lidas.some((d) => d.startsWith(ano)));
  const generos = [...new Set(doAno.flatMap((m) => generosDe(m.dados)))]
    .map((nome) => ({ nome, itens: doAno.filter((m) => generosDe(m.dados).includes(nome)) }))
    .sort((a, b) => Number(a.nome === 'Sem gênero') - Number(b.nome === 'Sem gênero') || b.itens.length - a.itens.length);
  const comparar = organizando || ordem === 'minha' ? porOrdem
    : (a: Guardado, b: Guardado) => (ordem === 'nota' ? (b.dados.nota ?? 0) - (a.dados.nota ?? 0) : ordem === 'leitura' ? terminou(b.dados).localeCompare(terminou(a.dados)) : 0)
      || a.dados.titulo.localeCompare(b.dados.titulo, 'pt-BR');
  // Pesquisando, vale o mais parecido primeiro.
  let vistos = buscar(doAno.filter((m) => !genero || generosDe(m.dados).includes(genero)).sort(comparar), busca, (m) => [m.dados.titulo, m.dados.autor]);
  if (arrastada) vistos = [...vistos].sort((a, b) => arrastada.ids.indexOf(a.id) - arrastada.ids.indexOf(b.id));
  const lidosDaMeta = filtro === 'meta' ? daLista.filter((m) => m.dados.lidas.length).length : 0;

  // A ordem é uma só para a estante toda: mexer numa lista filtrada move dentro dela.
  const arrastar = (id: string) => (e: PointerEvent) => {
    if (!organizando) return;
    e.preventDefault();
    const area = e.currentTarget.closest<HTMLElement>('.colecao__livros');
    // No computador só os livros rolam; no celular, a janela toda.
    const rolagem = area && area.scrollHeight > area.clientHeight ? area : e.currentTarget.closest('.modal-livros') ?? window;
    let ids = [...livros].sort(porOrdem).map((m) => m.id);
    setArrastada({ id, ids });
    const aoMover = (ev: globalThis.PointerEvent) => {
      // Perto da borda, a página rola junto.
      if (ev.clientY < 110) rolagem.scrollBy(0, -12);
      if (ev.clientY > window.innerHeight - 90) rolagem.scrollBy(0, 12);
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-livro]')?.dataset.livro;
      if (!alvo || alvo === id) return;
      ids = moverNaEstante(ids, id, alvo);
      setArrastada({ id, ids });
    };
    const soltar = () => {
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      ids.forEach((livro, posicao) => {
        const atual = obter<Livro>('livros', livro);
        if (atual && atual.ordem !== posicao) void salvar('livros', livro, { ...atual, ordem: posicao });
      });
      setArrastada(undefined);
    };
    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const grade = (itens: Guardado[]) => (
    <ul className="series__grade">
      {itens.map(({ id, dados }) => {
        // Na lista dos emprestados, a bolinha mostra com quem o livro está.
        const emprestimo = filtro === 'emprestado' ? dados.emprestimo : undefined;
        const com = emprestimo?.para ? obter<Pessoa>('pessoas', emprestimo.para) : undefined;
        return (
        <li key={id} data-livro={id} className={id === arrastada?.id ? 'colecao__levado' : undefined}>
          <button type="button" title={dados.titulo} onPointerDown={arrastar(id)} onClick={() => !organizando && abrir(id)}>
            <span className="colecao__capa">
              <CapaLivro livro={dados} />
              {emprestimo && <span className="colecao__com">{com ? <Rosto pessoa={com} /> : <span className="rosto" title="Escolha com quem está">?</span>}</span>}
            </span>
            {estaLendo(dados) && <span className="colecao__quanto"><progress value={porcentoDe(dados)} max={100} aria-label={`${porcentoDe(dados)}% lido`} /><b>{porcentoDe(dados)}%</b></span>}
            {dados.situacao === 'lido' && <Estrelas nota={dados.nota} />}
            <strong>{dados.titulo}</strong>
            <small>{emprestimo ? (com ? `Com ${com.nome}` : 'Com quem?') : dados.autor}</small>
          </button>
        </li>
        );
      })}
    </ul>
  );

  // Com a ordem arrumada à mão, ou filtrando por uma situação, não separa em seções.
  const secoes = SECOES.map(([s, nome]) => ({ nome, itens: vistos.filter((m) => m.dados.situacao === s) })).filter((p) => p.itens.length);

  /** Quem tem dois livros ou mais ganha uma parte; os demais vão juntos no fim, em ordem de autor. */
  const porAutor = () => {
    const grupos = new Map<string, Guardado[]>();
    for (const m of juntarParecidos(vistos, 'autor')) {
      const nome = m.dados.autor?.trim() ?? '';
      grupos.set(simples(nome), [...(grupos.get(simples(nome)) ?? []), m]);
    }
    const partes = [...grupos].filter(([chave, itens]) => chave && itens.length > 1).map(([, itens]) => ({ nome: itens[0]!.dados.autor!, itens }));
    const resto = [...grupos].filter(([chave, itens]) => !chave || itens.length < 2).flatMap(([, itens]) => itens);
    return [...partes, ...(resto.length ? [{ nome: 'Outros autores', itens: resto }] : [])];
  };

  const item = (chave: string, nome: string, n: number, Icone?: LucideIcon, cor?: string) => (
    <li key={chave}>
      <button type="button" className={n ? undefined : 'colecao__zerado'} aria-pressed={filtro === chave} onClick={() => ir(chave)}>
        {cor ? <i className={`livro__cor livro__tag--${cor}`} aria-hidden /> : Icone ? <Icone size={16} aria-hidden /> : <b aria-hidden>#</b>}
        <span>{nome}</span><small>{n}</small>
      </button>
    </li>
  );

  const grupos: { nome: string; filtros: [string, (typeof FILTROS)[string]][] }[] = [];
  for (const par of Object.entries(FILTROS)) {
    if (par[1].grupo) grupos.push({ nome: par[1].grupo, filtros: [] });
    grupos.at(-1)!.filtros.push(par);
  }

  return (
    <div className="colecao">
      <nav className="colecao__filtros" aria-label="Filtros da estante">
        {grupos.map(({ nome, filtros }) => (
          <div key={nome}>
            <h3>{nome}</h3>
            <ul>{filtros.map(([chave, f]) => item(chave, f.titulo, livros.filter((m) => f.entra(m.dados)).length, f.icone, f.cor))}</ul>
          </div>
        ))}
        {lerTags().length > 0 && (
          <div className="colecao__tags">
            <h3>Minhas tags</h3>
            <ul>{lerTags().map((t) => item(`tag:${t}`, t, livros.filter((m) => m.dados.tags?.includes(t)).length))}</ul>
          </div>
        )}
      </nav>

      <section className="colecao__meio">
        <label className="livros__procurar colecao__procurar">
          <Search size={20} aria-hidden />
          <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={`Pesquisar em ${titulo}…`} aria-label={`Pesquisar em ${titulo}`} />
          <small>{quantos(vistos.length)}</small>
        </label>

        {anos.length > 0 && (
          <div className="colecao__anos" role="group" aria-label="Ano de leitura">
            {[['', 'Todos', daLista.length] as const, ...anos.map((a) => [a, a, daLista.filter((m) => m.dados.lidas.some((d) => d.startsWith(a))).length] as const)].map(([v, nome, n]) => (
              <button key={v} type="button" aria-pressed={ano === v} onClick={() => setAno(v)}>
                <strong>{nome}</strong>
                <small>{quantos(n)}</small>
              </button>
            ))}
          </div>
        )}

        <div className="colecao__barra">
        {!organizando && (
          <div className="colecao__vistas" role="tablist">
            {([['todos', 'Todos'], ['generos', 'Por gênero'], ['autores', 'Por autor']] as const).map(([v, nome]) => <button key={v} type="button" role="tab" aria-selected={aba === v} onClick={() => { setAba(v); setGenero(''); }}>{nome}</button>)}
          </div>
        )}
          <div className="ficha__chips" role="group" aria-label="Ordem">
            {ORDENS.map(([v, nome]) => <button key={v} type="button" aria-pressed={ordem === v} disabled={organizando} onClick={() => setOrdem(v)}>{nome}</button>)}
          </div>
          <button type="button" className="colecao__organizar" aria-pressed={organizando} onClick={() => { setOrganizando(!organizando); setOrdem('minha'); setAba('todos'); setGenero(''); }}>
            {organizando ? <><Check size={16} aria-hidden /> Pronto</> : <><ArrowUpDown size={16} aria-hidden /> Organizar</>}
          </button>
        </div>
        {organizando && <p className="jogos__nota">Arraste as capas para deixar na ordem que quiser.</p>}

        {tag && (
          <div className="ficha__chips">
            <button type="button" onClick={() => {
              const nome = prompt('Novo nome da tag', tag)?.trim().slice(0, 30);
              if (nome && nome !== tag) { mudarTag(tag, nome); ir(`tag:${nome}`); }
            }}>Renomear tag</button>
            <button type="button" onClick={() => {
              if (confirm(`Apagar a tag "${tag}"? Os livros continuam guardados.`)) { mudarTag(tag); ir('todos'); }
            }}>Apagar tag</button>
          </div>
        )}

        {filtro === 'meta' && daLista.length > 0 && (
          <div className="colecao__meta">
            <span>{lidosDaMeta} de {daLista.length} lidos</span>
            <progress value={lidosDaMeta} max={daLista.length} />
          </div>
        )}

        <div className="colecao__livros">
        {genero && <button type="button" className="jogos__link" onClick={() => setGenero('')}>‹ Todos os gêneros · vendo {genero}</button>}

        {filtro === 'sempaginas' && vistos.length > 0 ? (
          <ul className="colecao__paginas">
            {vistos.map(({ id, dados }) => (
              <li key={id}>
                <button type="button" onClick={() => abrir(id)}><strong>{dados.titulo}</strong>{dados.autor && <small>{dados.autor}</small>}</button>
                <input type="number" min={1} max={9999} placeholder="páginas" aria-label={`Páginas de ${dados.titulo}`}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  onBlur={(e) => {
                    const paginas = Math.round(Number(e.currentTarget.value));
                    const atual = obter<Livro>('livros', id);
                    if (paginas > 0 && atual) void salvar('livros', id, { ...atual, paginas });
                  }} />
              </li>
            ))}
          </ul>
        ) : busca.trim() && vistos.length > 0 ? grade(vistos) : aba === 'generos' && !genero ? (
          <CapasGeneros abrir={setGenero} generos={generos.map((g) => ({ nome: g.nome, detalhe: quantos(g.itens.length), livros: g.itens.map((m) => m.dados) }))} />
        ) : vistos.length === 0 ? (
          <p className="jogos__nota">{filtro === 'meta' ? 'Abra um livro, em “Meu exemplar”, e ligue “Na meta de leitura”.' : filtro === 'desejado' ? 'Abra um livro, em “Meu exemplar”, e ligue “Desejado”.' : 'Nada aqui ainda.'}</p>
        ) : aba === 'autores' && !organizando ? (
          porAutor().map((p) => (
            <div key={p.nome} className="series__parte">
              <h3>{p.nome} · {p.itens.length}</h3>
              {grade(p.itens)}
            </div>
          ))
        ) : !organizando && ordem !== 'minha' || organizando || secoes.length < 2 ? grade(vistos) : (
          secoes.map((p) => (
            <div key={p.nome} className="series__parte">
              <h3>{p.nome} · {p.itens.length}</h3>
              {grade(p.itens)}
            </div>
          ))
        )}
        </div>
      </section>
    </div>
  );
}
