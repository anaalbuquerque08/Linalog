import { ArrowDown, ArrowUp, ArrowUpDown, Check, Minus, Pencil, Plus, Ruler, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type PointerEvent } from 'react';
import { obter, salvar } from '../../data/armazem';
import { moverNaEstante, naPrateleira, type Livro } from '../../data/livrosModelo';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { CapaLivro } from './CapaLivro';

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

/** A lombada: a cor vem do título (sempre a mesma) e a grossura, das páginas. */
function Lombada({ livro }: { livro: Livro }) {
  const n = [...livro.titulo].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
  const grossura = Math.min(2.8, Math.max(1.5, (livro.paginas ?? 320) / 190));
  return (
    <span className="lombada" style={{ background: `hsl(${n % 360} 42% ${28 + (n % 4) * 4}%)`, width: `${grossura}rem`, height: `${8.5 + (n % 5) * 0.45}rem` }}>
      <span>{livro.titulo.replace(/\s*\(.*\)\s*$/, '')}</span>
    </span>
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
export function Estante({ livros, abrir }: { livros: Guardado[]; abrir: (id: string) => void }) {
  const [arrumando, setArrumando] = useState(false);
  const [capas, setCapas] = useState(false);
  const [levado, setLevado] = useState<string>();
  const [enchendo, setEnchendo] = useState<Prateleira>();
  const [medindo, setMedindo] = useState<string>();
  const [nova, setNova] = useState<{ nome: string; andares: number; porAndar: number }>();
  const [busca, setBusca] = useState('');
  const prateleiras = lerPrateleiras();
  const ids = prateleiras.map((p) => p.id);
  const total = livros.filter((m) => m.dados.tenho).length;

  /** Põe o livro na estante (vazio: sem lugar), em cima de `alvo` ou no fim, e renumera. */
  const colocar = (livro: string, prateleira: string, alvo?: string) => {
    const frescos = livros.map((m) => ({ id: m.id, dados: obter<Livro>('livros', m.id) ?? m.dados }));
    const ordem = moverNaEstante(naPrateleira(frescos, ids, prateleira || undefined).map((m) => m.id), livro, alvo);
    ordem.forEach((id, posicao) => mudarLivro(id, { posicao, ...(id === livro && { estante: prateleira || undefined, tenho: true }) }));
  };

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

  const livro = ({ id, dados }: Guardado) => (
    <li key={id} data-livro={id} className={id === levado ? 'estante__levado' : undefined}>
      <button type="button" title={`${dados.titulo}${dados.autor ? ` · ${dados.autor}` : ''}`} aria-label={dados.titulo} onPointerDown={arrastar(id)} onClick={() => !arrumando && abrir(id)}>
        {capas ? <CapaLivro livro={dados} /> : <Lombada livro={dados} />}
      </button>
    </li>
  );

  /** O móvel: um andar por linha, na ordem; o que não couber fica no último. */
  const movel = (prateleira: string, meus: Guardado[], andares: number, porAndar: number, vazia: string) => (
    <div className={capas ? 'movel movel--capas' : 'movel'} data-prateleira={prateleira}>
      {Array.from({ length: andares }, (_, a) => {
        const daqui = meus.slice(a * porAndar, a === andares - 1 ? undefined : (a + 1) * porAndar);
        return (
          <ul key={a} className="movel__andar" aria-label={andares > 1 ? `Andar ${a + 1}` : undefined}>
            {daqui.map(livro)}
            {a === 0 && !meus.length && <li className="movel__vazio">{vazia}</li>}
          </ul>
        );
      })}
    </div>
  );

  const semLugar = naPrateleira(livros, ids);
  const achar = busca.trim().toLowerCase();

  return (
    <section className={arrumando ? 'estante estante--arrumando' : 'estante'}>
      <div className="estante__topo">
        <button type="button" className="estante__principal" onClick={() => setNova(nova ? undefined : { nome: '', andares: 3, porAndar: 15 })}><Plus size={16} aria-hidden /> Nova estante</button>
        {total > 0 && <button type="button" aria-pressed={arrumando} onClick={() => setArrumando(!arrumando)}>{arrumando ? <><Check size={16} aria-hidden /> Pronto</> : <><ArrowUpDown size={16} aria-hidden /> Arrumar</>}</button>}
        <span className="estante__vista" role="group" aria-label="Como mostrar">
          <button type="button" aria-pressed={!capas} onClick={() => setCapas(false)}>Lombadas</button>
          <button type="button" aria-pressed={capas} onClick={() => setCapas(true)}>Capas</button>
        </span>
      </div>

      {nova && (
        <form className="estante__nova" onSubmit={criar}>
          <label>Nome<input type="text" required autoFocus maxLength={40} placeholder="Ex.: Estante do quarto" value={nova.nome} onChange={(e) => setNova({ ...nova, nome: e.target.value })} /></label>
          <Medida nome="Andares" valor={nova.andares} max={12} mudar={(andares) => setNova({ ...nova, andares })} />
          <Medida nome="Livros por andar" valor={nova.porAndar} max={60} mudar={(porAndar) => setNova({ ...nova, porAndar })} />
          <button type="submit" className="estante__principal">Criar estante</button>
        </form>
      )}

      {!prateleiras.length && !nova && <p className="jogos__nota">Comece em “Nova estante”: dê o nome, diga quantos andares tem e quantos livros cabem em cada um. Depois toque em “Colocar livros”.</p>}
      {arrumando && <p className="jogos__nota">Arraste um livro para mudar de lugar, de andar ou de estante. Deixe na mesma ordem da sua casa.</p>}

      {prateleiras.map((p, n) => {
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
              <button type="button" className="estante__principal" onClick={() => { setBusca(''); setEnchendo(p); }}><Plus size={14} aria-hidden /> Colocar livros</button>
              <button type="button" aria-expanded={medindo === p.id} onClick={() => setMedindo(medindo === p.id ? undefined : p.id)}><Ruler size={14} aria-hidden /> Tamanho</button>
              {arrumando && (
                <>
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

      <article>
        <header>
          <div>
            <h3>{prateleiras.length ? 'Sem lugar ainda' : 'Meus livros em casa'}</h3>
            <small>{semLugar.length} {semLugar.length === 1 ? 'livro' : 'livros'}</small>
          </div>
        </header>
        {movel('', semLugar, 1, semLugar.length || 1, total ? 'Todos já têm lugar.' : 'Nenhum ainda: ligue “Na minha estante” na janela de um livro.')}
      </article>

      {enchendo && (
        <Janela titulo={`Livros em ${enchendo.nome}`} aoFechar={() => setEnchendo(undefined)} estilo={variaveisDaJanela(lerEstilo())}>
          <div className="ficha__dados livro__ficha">
            <p className="jogos__nota">Toque na ordem em que eles aparecem na estante.</p>
            <input type="text" placeholder="Procurar um livro…" aria-label="Procurar um livro" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <ul className="estante__escolher">
              {livros.filter((m) => `${m.dados.titulo} ${m.dados.autor ?? ''}`.toLowerCase().includes(achar))
                .sort((a, b) => Number(Boolean(b.dados.tenho)) - Number(Boolean(a.dados.tenho)) || a.dados.titulo.localeCompare(b.dados.titulo, 'pt-BR'))
                .map(({ id, dados }) => {
                  const aqui = dados.tenho && dados.estante === enchendo.id;
                  return (
                    <li key={id}>
                      <button type="button" aria-pressed={Boolean(aqui)} title={dados.titulo} onClick={() => (aqui ? mudarLivro(id, { estante: undefined, posicao: undefined }) : colocar(id, enchendo.id))}>
                        <CapaLivro livro={dados} />
                        <small>{dados.titulo}</small>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        </Janela>
      )}
    </section>
  );
}
