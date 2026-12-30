import { ArrowDown, ArrowUp, ArrowUpDown, Check, HandHelping, Minus, Paintbrush, Pencil, Plus, Ruler, Trash2, X } from 'lucide-react';
import { buscar } from '../../data/busca';
import { useState, type FormEvent, type PointerEvent } from 'react';
import { obter, salvar } from '../../data/armazem';
import { capaDoLivro, FORA, irPara, juntarParecidos, lugarFora, moverNaEstante, naPrateleira, paraColocar, type Fora, type Livro } from '../../data/livrosModelo';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { CapaLivro } from './CapaLivro';
import { useCorDaCapa } from './corDaCapa';
import type { Pessoa } from '../Pessoas/Pessoas';
import { SeletorCor } from '../SeletorCor/SeletorCor';
import { ImportarKindle } from './ImportarKindle';
import { corDaLombada, letraSobre, lerVisual, LETRAS, MOVEIS, mudarVisual, PALETAS, TAMANHOS, type EstanteVisual } from './estanteVisual';

type Guardado = { id: string; dados: Livro };
/** Uma estante de casa: quantos andares tem e quantos livros cabem em cada um. */
export interface Prateleira { id: string; nome: string; andares?: number; porAndar?: number }

export const lerPrateleiras = () => obter<{ lista: Prateleira[] }>('config', 'estantes')?.lista ?? [];
const guardar = (lista: Prateleira[]) => void salvar('config', 'estantes', { lista });
const mudarLivro = (id: string, m: Partial<Livro>) => {
  const atual = obter<Livro>('livros', id);
  if (atual) void salvar('livros', id, { ...atual, ...m });
};

const tamanhoDe = (p: Prateleira) => ({ andares: p.andares ?? 3, porAndar: p.porAndar ?? 15 });
const limitar = (n: number, max: number) => Math.min(max, Math.max(1, Math.round(n) || 1));

/** A lombada: a grossura vem das páginas; a cor, do livro ou do estilo da estante. */
function Lombada({ livro, visual }: { livro: Livro; visual: EstanteVisual }) {
  const n = [...livro.titulo].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
  const escala = { p: 0.82, m: 1, g: 1.18 }[visual.tamanho];
  const grossura = Math.min(2.4, Math.max(1.8, (livro.paginas ?? 320) / 200)) * escala;
  const daCapa = useCorDaCapa(visual.paleta === 'capa' ? capaDoLivro(livro) : undefined);
  const cor = corDaLombada(livro, visual, n, daCapa);
  return (
    <span className="lombada" style={{ backgroundColor: cor, color: letraSobre(cor, visual.paleta), width: `${grossura}rem`, height: `${10.5 * escala}rem` }}>
      <span>{livro.titulo.replace(/\s*\(.*\)\s*$/, '')}{visual.autor && livro.autor && <small> · {livro.autor.split(' ').at(-1)}</small>}</span>
    </span>
  );
}

/** Uma fileira de opções do "Personalizar". */
function Escolha<T extends string>({ nome, opcoes, valor, mudar }: { nome: string; opcoes: Record<T, string>; valor: T; mudar: (v: T) => void }) {
  return (
    <div className="estante__escolha" role="group" aria-label={nome}>
      <span>{nome}</span>
      {(Object.keys(opcoes) as T[]).map((id) => <button key={id} type="button" aria-pressed={valor === id} onClick={() => mudar(id)}>{opcoes[id]}</button>)}
    </div>
  );
}

function Medida({ nome, valor, max, mudar }: { nome: string; valor: number; max: number; mudar: (n: number) => void }) {
  return (
    <label className="estante__medida">{nome}
      <span>
        <button type="button" aria-label={`Menos ${nome.toLowerCase()}`} onClick={() => mudar(limitar(valor - 1, max))}><Minus size={14} aria-hidden /></button>
        <input type="number" min={1} max={max} value={valor} onChange={(e) => mudar(limitar(Number(e.target.value), max))} />
        <button type="button" aria-label={`Mais ${nome.toLowerCase()}`} onClick={() => mudar(limitar(valor + 1, max))}><Plus size={14} aria-hidden /></button>
      </span>
    </label>
  );
}

/** As estantes de casa: o que está em cada uma e em que ordem. */
export function Estante({ livros, abrir, inicial = 'estante' }: { livros: Guardado[]; abrir: (id: string) => void; inicial?: 'estante' | 'kindle' | 'fora' }) {
  const [aba, setAba] = useState<'estante' | 'kindle' | 'fora'>(inicial);
  const naEstante = aba === 'estante';
  const [arrumando, setArrumando] = useState(false);
  const [capas, setCapas] = useState(true);
  const [levado, setLevado] = useState<string>();
  /** A janela de escolher livros: de onde foi aberta e o que já está marcado, na ordem. */
  const [enchendo, setEnchendo] = useState<{ destino: string; marcados: string[]; comKindle?: boolean }>();
  const [medindo, setMedindo] = useState<string>();
  const [nova, setNova] = useState<{ nome: string; andares: number; porAndar: number }>();
  const [busca, setBusca] = useState('');
  const [ajustando, setAjustando] = useState(false);
  const visual = lerVisual();
  const prateleiras = lerPrateleiras();
  const ids = prateleiras.map((p) => p.id);
  const total = livros.filter((m) => m.dados.tenho).length;

  /** Põe o livro na estante (vazio: sem lugar), em cima de `alvo` ou no fim, e renumera. */
  const colocar = (livro: string, prateleira: string, alvo?: string) => {
    const frescos = livros.map((m) => ({ id: m.id, dados: obter<Livro>('livros', m.id) ?? m.dados }));
    const ordem = moverNaEstante(naPrateleira(frescos, ids, prateleira || undefined).map((m) => m.id), livro, alvo);
    ordem.forEach((id, posicao) => mudarLivro(id, { posicao, ...(id === livro && { estante: prateleira || undefined, tenho: true, fora: undefined }) }));
  };

  // No Kindle, o mesmo gênero (GL, suspense…) fica junto e, dentro dele, o mesmo autor.
  const noKindle = juntarParecidos(livros.filter((m) => m.dados.formatos?.includes('Kindle') && !lugarFora(m.dados)), 'genero');
  const juntar = (p: Prateleira, por: 'autor' | 'genero') => {
    if (!confirm(`Juntar os livros de "${p.nome}" por ${por === 'autor' ? 'autor' : 'gênero'}? A ordem atual desta estante será trocada.`)) return;
    juntarParecidos(naPrateleira(livros, ids, p.id), por).forEach((m, posicao) => mudarLivro(m.id, { posicao }));
  };
  const lugaresFora = Object.keys(FORA) as Fora[];
  const abrirEscolha = (destino: string) => { setBusca(''); setEnchendo({ destino, marcados: [] }); };
  /** Manda os marcados para uma estante, para o Kindle ou para um lugar de FORA. */
  const mandar = (destino: string) => {
    for (const id of enchendo?.marcados ?? []) {
      const atual = obter<Livro>('livros', id);
      if (destino !== 'kindle' && !(destino in FORA)) colocar(id, destino);
      else if (atual) mudarLivro(id, irPara(atual, destino as 'kindle' | Fora));
    }
    setEnchendo(undefined);
  };
  const tirarDoKindle = (id: string) => mudarLivro(id, { formatos: obter<Livro>('livros', id)?.formatos?.filter((f) => f !== 'Kindle') });

  /** Devolve à lista: sai de "Não tenho mais" ou de "Li de outra pessoa". */
  const tirarDeFora = (id: string) => mudarLivro(id, { fora: undefined, formatos: obter<Livro>('livros', id)?.formatos?.filter((f) => f !== 'Emprestado') });

  const arrastar = (id: string) => (e: PointerEvent) => {
    if (!arrumando) return;
    e.preventDefault();
    setLevado(id);
    const rolagem = e.currentTarget.closest('dialog') ?? window;
    let ultimo = '';
    const aoMover = (ev: globalThis.PointerEvent) => {
      // Perto da borda, a janela rola junto.
      if (ev.clientY < 110) rolagem.scrollBy(0, -12);
      if (ev.clientY > window.innerHeight - 90) rolagem.scrollBy(0, 12);
      const onde = document.elementFromPoint(ev.clientX, ev.clientY);
      const prateleira = onde?.closest<HTMLElement>('[data-prateleira]')?.dataset.prateleira;
      const alvo = onde?.closest<HTMLElement>('[data-livro]')?.dataset.livro;
      if (prateleira === undefined || alvo === id || `${prateleira}|${alvo}` === ultimo) return;
      ultimo = `${prateleira}|${alvo}`;
      // Sobre o espaço vazio da mesma estante não muda nada.
      if (!alvo && obter<Livro>('livros', id)?.estante === (prateleira || undefined)) return;
      colocar(id, prateleira, alvo);
    };
    const soltar = () => {
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      setLevado(undefined);
    };
    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const criar = (e: FormEvent) => {
    e.preventDefault();
    if (!nova?.nome.trim()) return;
    guardar([...prateleiras, { id: crypto.randomUUID(), nome: nova.nome.trim(), andares: nova.andares, porAndar: nova.porAndar }]);
    setNova(undefined);
  };
  const mudarEstante = (id: string, m: Partial<Prateleira>) => guardar(prateleiras.map((p) => (p.id === id ? { ...p, ...m } : p)));
  const subir = (n: number, passo: number) => {
    const lista = [...prateleiras];
    [lista[n], lista[n + passo]] = [lista[n + passo]!, lista[n]!];
    guardar(lista);
  };

  const livro = ({ id, dados }: Guardado, prateleira: string) => {
    // Emprestado continua no lugar, apagado, para mostrar a falta.
    const com = dados.emprestimo?.para ? obter<Pessoa>('pessoas', dados.emprestimo.para) : undefined;
    const fora = dados.emprestimo ? (com ? `Emprestado para ${com.nome}` : 'Emprestado') : '';
    const classes = [id === levado && 'estante__levado', fora && 'estante__emprestado'].filter(Boolean).join(' ');
    return (
      <li key={id} data-livro={id} className={classes || undefined}>
        <button type="button" title={fora ? undefined : `${dados.titulo}${dados.autor ? ` · ${dados.autor}` : ''}`} aria-label={fora ? `${dados.titulo}. ${fora}` : dados.titulo} onPointerDown={arrastar(id)} onClick={() => !arrumando && abrir(id)}>
          {capas ? <CapaLivro livro={dados} /> : <Lombada livro={dados} visual={visual} />}
        </button>
        {arrumando && prateleira && <button type="button" className="estante__tirar" aria-label={`Tirar ${dados.titulo} da estante`} onClick={() => mudarLivro(id, { estante: undefined, posicao: undefined })}><X size={12} aria-hidden /></button>}
        {fora && (
          <>
            <span className="estante__selo" aria-hidden><HandHelping size={12} /></span>
            <span className="estante__bolha" role="tooltip"><strong>{dados.titulo}</strong>{fora}</span>
          </>
        )}
      </li>
    );
  };

  /** O móvel: um andar por linha, na ordem; o que não couber fica no último. */
  const movel = (prateleira: string, meus: Guardado[], andares: number, porAndar: number, vazia: string) => (
    <div className={capas ? 'movel movel--capas' : 'movel'} data-prateleira={prateleira}>
      {Array.from({ length: andares }, (_, a) => {
        const daqui = meus.slice(a * porAndar, a === andares - 1 ? undefined : (a + 1) * porAndar);
        return (
          <ul key={a} className="movel__andar" aria-label={andares > 1 ? `Andar ${a + 1}` : undefined}>
            {daqui.map((m) => livro(m, prateleira))}
            {a === 0 && !meus.length && <li className="movel__vazio">{vazia}</li>}
          </ul>
        );
      })}
    </div>
  );

  const semLugar = naPrateleira(livros, ids);

  return (
    <section className={arrumando ? 'estante estante--arrumando' : 'estante'} data-movel={visual.movel} data-letra={visual.letra} data-tamanho={visual.tamanho}>
      <div className="serie__abas livros__abas estante__abas" role="tablist">
        {([['estante', 'Minha estante'], ['kindle', 'Meu Kindle'], ['fora', 'Não tenho mais']] as const).map(([v, nome]) => <button key={v} type="button" role="tab" aria-selected={aba === v} onClick={() => setAba(v)}>{nome}</button>)}
      </div>
      <div className="estante__topo">
        {naEstante && <button type="button" className="estante__principal" onClick={() => setNova(nova ? undefined : { nome: '', andares: 3, porAndar: 15 })}><Plus size={16} aria-hidden /> Nova estante</button>}
        {total + noKindle.length + livros.filter((m) => lugarFora(m.dados)).length > 0 && <button type="button" aria-pressed={arrumando} onClick={() => setArrumando(!arrumando)}>{arrumando ? <><Check size={16} aria-hidden /> Pronto</> : <><ArrowUpDown size={16} aria-hidden /> Arrumar</>}</button>}
        {naEstante && (
          <>
            <button type="button" aria-pressed={ajustando} onClick={() => setAjustando(!ajustando)}><Paintbrush size={16} aria-hidden /> Personalizar</button>
            <span className="estante__vista" role="group" aria-label="Como mostrar">
              <button type="button" aria-pressed={capas} onClick={() => setCapas(true)}>Capas</button>
              <button type="button" aria-pressed={!capas} onClick={() => setCapas(false)}>Lombadas</button>
            </span>
          </>
        )}
      </div>

      {!naEstante ? null : ajustando && (
        <div className="estante__ajustes">
          <Escolha nome="Móvel" opcoes={MOVEIS} valor={visual.movel} mudar={(movel) => mudarVisual({ movel })} />
          <Escolha nome="Cores das lombadas" opcoes={PALETAS} valor={visual.paleta} mudar={(paleta) => mudarVisual({ paleta })} />
          {visual.paleta === 'uma' && <SeletorCor rotulo="Cor das lombadas" valor={visual.cor} aoMudar={(cor) => mudarVisual({ cor })} />}
          <Escolha nome="Letra" opcoes={LETRAS} valor={visual.letra} mudar={(letra) => mudarVisual({ letra })} />
          <Escolha nome="Tamanho dos livros e capas" opcoes={TAMANHOS} valor={visual.tamanho} mudar={(tamanho) => mudarVisual({ tamanho })} />
          <label className="estante__caixinha"><input type="checkbox" checked={visual.autor} onChange={(e) => mudarVisual({ autor: e.target.checked })} /> Mostrar o autor na lombada</label>
          <small>Para mudar a cor de um livro específico, abra o livro e vá em “Na minha estante”.</small>
        </div>
      )}

      {naEstante && nova && (
        <form className="estante__nova" onSubmit={criar}>
          <label>Nome<input type="text" required autoFocus maxLength={40} placeholder="Ex.: Estante do quarto" value={nova.nome} onChange={(e) => setNova({ ...nova, nome: e.target.value })} /></label>
          <Medida nome="Andares" valor={nova.andares} max={12} mudar={(andares) => setNova({ ...nova, andares })} />
          <Medida nome="Livros por andar" valor={nova.porAndar} max={60} mudar={(porAndar) => setNova({ ...nova, porAndar })} />
          <button type="submit" className="estante__principal">Criar estante</button>
        </form>
      )}

      {naEstante && !prateleiras.length && !nova && <p className="jogos__nota">Comece em “Nova estante”: dê o nome, diga quantos andares tem e quantos livros cabem em cada um. Depois toque em “Colocar livros”.</p>}
      {naEstante && arrumando && <p className="jogos__nota">Arraste um livro para mudar de lugar, de andar ou de estante. Deixe na mesma ordem da sua casa.</p>}

      {naEstante && prateleiras.map((p, n) => {
        const meus = naPrateleira(livros, ids, p.id);
        const { andares, porAndar } = tamanhoDe(p);
        const sobra = meus.length - andares * porAndar;
        return (
          <article key={p.id}>
            <div className="estante__cabeca">
              <div>
                <h3>{p.nome}</h3>
                <small>{meus.length} de {andares * porAndar} lugares · {andares} {andares === 1 ? 'andar' : 'andares'}{sobra > 0 && ` · ${sobra} a mais do que cabe`}</small>
              </div>
              <button type="button" className="estante__principal" onClick={() => abrirEscolha(p.id)}><Plus size={14} aria-hidden /> Colocar livros</button>
              <button type="button" aria-expanded={medindo === p.id} onClick={() => setMedindo(medindo === p.id ? undefined : p.id)}><Ruler size={14} aria-hidden /> Tamanho</button>
              {arrumando && (
                <>
                  <button type="button" onClick={() => juntar(p, 'autor')}>Juntar por autor</button>
                  <button type="button" onClick={() => juntar(p, 'genero')}>Juntar por gênero</button>
                  {n > 0 && <button type="button" aria-label={`Subir ${p.nome}`} onClick={() => subir(n, -1)}><ArrowUp size={14} aria-hidden /></button>}
                  {n < prateleiras.length - 1 && <button type="button" aria-label={`Descer ${p.nome}`} onClick={() => subir(n, 1)}><ArrowDown size={14} aria-hidden /></button>}
                </>
              )}
            </div>
            {medindo === p.id && (
              <div className="estante__nova">
                <Medida nome="Andares" valor={andares} max={12} mudar={(v) => mudarEstante(p.id, { andares: v })} />
                <Medida nome="Livros por andar" valor={porAndar} max={60} mudar={(v) => mudarEstante(p.id, { porAndar: v })} />
                <button type="button" onClick={() => {
                  const nome = prompt('Nome da estante', p.nome)?.trim().slice(0, 40);
                  if (nome) mudarEstante(p.id, { nome });
                }}><Pencil size={14} aria-hidden /> Renomear</button>
                <button type="button" onClick={() => confirm(`Apagar a estante "${p.nome}"? Os livros continuam guardados.`) && guardar(prateleiras.filter((x) => x.id !== p.id))}><Trash2 size={14} aria-hidden /> Apagar estante</button>
              </div>
            )}
            {movel(p.id, meus, andares, porAndar, 'Estante vazia. Toque em “Colocar livros”.')}
          </article>
        );
      })}

      {aba === 'kindle' && (
        <>
          <article>
            <div className="estante__cabeca">
              <div>
                <h3>No Kindle</h3>
                <small>{noKindle.length} {noKindle.length === 1 ? 'livro' : 'livros'}</small>
              </div>
              <button type="button" className="estante__principal" onClick={() => abrirEscolha('kindle')}><Plus size={14} aria-hidden /> Colocar livros</button>
            </div>
            <div className="ereader">
              <div className="ereader__tela">
                {noKindle.length ? (
                  <ul>
                    {noKindle.map(({ id, dados }) => (
                      <li key={id}>
                        <button type="button" title={dados.titulo} aria-label={dados.titulo} onClick={() => !arrumando && abrir(id)}><CapaLivro livro={dados} /></button>
                        {arrumando && <button type="button" className="estante__tirar" aria-label={`Tirar ${dados.titulo} do Kindle`} onClick={() => tirarDoKindle(id)}><X size={12} aria-hidden /></button>}
                      </li>
                    ))}
                  </ul>
                ) : <p>Nada no Kindle ainda.</p>}
              </div>
              <span aria-hidden>kindle</span>
            </div>
          </article>
          <ImportarKindle />
        </>
      )}

      {naEstante && (
        <>

          <article>
            <header>
              <div>
                <h3>{prateleiras.length ? 'Sem lugar ainda' : 'Meus livros em casa'}</h3>
                <small>{semLugar.length} {semLugar.length === 1 ? 'livro' : 'livros'}</small>
              </div>
            </header>
            {movel('', semLugar, 1, semLugar.length || 1, total ? 'Todos já têm lugar.' : 'Nenhum ainda: ligue “Na minha estante” na janela de um livro.')}
          </article>
        </>
      )}

      {aba === 'fora' && (
        <>
      {lugaresFora.map((lugar) => {
        const meus = livros.filter((m) => lugarFora(m.dados) === lugar);
                return (
          <article key={lugar}>
            <header>
              <div>
                <h3>{FORA[lugar]}</h3>
                <small>{meus.length} {meus.length === 1 ? 'livro' : 'livros'}</small>
              </div>
            </header>
            {!meus.length && <p className="jogos__nota">{lugar === 'foi' ? 'Os que você doou, vendeu ou perdeu.' : 'Os que você leu emprestados de alguém.'}</p>}
            <ul className="estante__fora">
              {meus.map(({ id, dados }) => (
                <li key={id}>
                  <button type="button" className="estante__capinha" title={dados.titulo} aria-label={dados.titulo} onClick={() => !arrumando && abrir(id)}><CapaLivro livro={dados} /></button>
                  {arrumando && <button type="button" className="estante__tirar" aria-label={`Tirar ${dados.titulo} desta lista`} onClick={() => tirarDeFora(id)}><X size={12} aria-hidden /></button>}
                </li>
              ))}
            </ul>
            <button type="button" className="estante__principal" onClick={() => abrirEscolha(lugar)}><Plus size={14} aria-hidden /> Colocar livros</button>
          </article>
        );
      })}
        </>
      )}

      {enchendo && (() => {
        const { marcados, comKindle } = enchendo;
        // Para o Kindle vale qualquer um que ainda não esteja nele, mesmo o que já está na estante.
        const soKindle = (m: Guardado) => !m.dados.tenho && m.dados.formatos?.includes('Kindle') && !lugarFora(m.dados);
        const faltam = enchendo.destino === 'kindle' ? livros.filter((m) => !m.dados.formatos?.includes('Kindle'))
          : comKindle ? [...paraColocar(livros, ids), ...livros.filter(soKindle)] : paraColocar(livros, ids);
        const marcar = (id: string) => setEnchendo({ ...enchendo, marcados: marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id] });
        // Quem só está no Kindle só pode ganhar um lugar na estante.
        const destinos = [...prateleiras.map((p) => ({ id: p.id, nome: p.nome })), ...(livros.some((m) => marcados.includes(m.id) && soKindle(m)) ? [] : [{ id: 'kindle', nome: 'Kindle' }, ...lugaresFora.map((id) => ({ id: id as string, nome: FORA[id] }))])];
        return (
          <Janela titulo="Colocar livros" aoFechar={() => setEnchendo(undefined)} estilo={variaveisDaJanela(lerEstilo())}>
            <div className="ficha__dados livro__ficha">
              <p className="jogos__nota">Toque na ordem em que quer deixar e depois escolha para onde vão.</p>
              <input type="text" placeholder="Procurar um livro…" aria-label="Procurar um livro" value={busca} onChange={(e) => setBusca(e.target.value)} />
              {enchendo.destino !== 'kindle' && livros.some(soKindle) && (
                <label className="estante__caixinha"><input type="checkbox" checked={Boolean(comKindle)} onChange={(e) => setEnchendo({ ...enchendo, marcados: [], comKindle: e.target.checked })} /> Mostrar os do Kindle (para o que você também tem em papel)</label>
              )}
              {!faltam.length && <p className="jogos__nota">Todos os seus livros já têm lugar.</p>}
              <ul className="estante__escolher">
                {buscar([...faltam].sort((a, b) => a.dados.titulo.localeCompare(b.dados.titulo, 'pt-BR')), busca, (m) => [m.dados.titulo, m.dados.autor])
                  .map(({ id, dados }) => (
                    <li key={id}>
                      <button type="button" aria-pressed={marcados.includes(id)} title={dados.titulo} onClick={() => marcar(id)}>
                        <CapaLivro livro={dados} />
                        {marcados.includes(id) && <b className="estante__ordem">{marcados.indexOf(id) + 1}</b>}
                        <small>{dados.titulo}</small>
                      </button>
                    </li>
                  ))}
              </ul>
              {marcados.length > 0 && (
                <div className="estante__destinos" role="group" aria-label="Para onde vão">
                  <span>{marcados.length} {marcados.length === 1 ? 'marcado' : 'marcados'}. Colocar em:</span>
                  {destinos.map((d) => <button key={d.id} type="button" className={d.id === enchendo.destino ? 'estante__principal' : undefined} onClick={() => mandar(d.id)}>{d.nome}</button>)}
                </div>
              )}
            </div>
          </Janela>
        );
      })()}
    </section>
  );
}
