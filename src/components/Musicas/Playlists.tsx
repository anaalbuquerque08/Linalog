import { Eye, EyeOff, GripVertical, Heart, ListMusic, Play } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import '../Arrumar/Arrumar.css';
import { Aviso } from '../Aviso/Aviso';
import { obter, salvar } from '../../data/armazem';
import { faixasDaPlaylist, minhasPlaylists, musicasCurtidas, tocar, type Playlist, type Tocavel } from '../../data/spotify';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import { Capa } from '../Capa/Capa';
import { Carrossel } from '../Carrossel/Carrossel';
import { Faixas } from './Faixas';

/** Guardadas enquanto o app está aberto, para voltar sem esperar. */
let guardadas: Playlist[] | undefined;
let versaoGuardada = 0;

function usePlaylists(versao = versaoGuardada) {
  const [listas, setListas] = useState(guardadas);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (guardadas && versao === versaoGuardada) return;
    let vale = true;
    minhasPlaylists().then(
      (l) => {
        guardadas = l;
        versaoGuardada = versao;
        if (vale) setListas(l);
      },
      (e: Error) => vale && setErro(`Não consegui buscar as playlists. ${e.message}`),
    );
    return () => void (vale = false);
  }, [versao]);

  return { listas, erro };
}

const quantas = (n?: number) => (n === undefined ? undefined : `${n} ${n === 1 ? 'música' : 'músicas'}`);

/** Id da lista especial das músicas curtidas, que não é uma playlist no Spotify. */
export const CURTIDAS = 'curtidas';

/** Ordem e ocultas escolhidas pela pessoa. */
interface Arrumacao {
  ordem: string[];
  ocultas: string[];
}

/** Na ordem escolhida; playlists novas, que ainda não têm lugar, vêm primeiro. */
const ordenar = (listas: Playlist[], ordem: string[]) => [...listas].sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));

function Curtidas({ versao, abrir }: { versao: number; abrir: () => void }) {
  const [total, setTotal] = useState<number>();
  useEffect(() => void musicasCurtidas().then((r) => setTotal(r.total), () => {}), [versao]);

  return (
    <button type="button" className="curtidas" onClick={abrir}>
      <span className="curtidas__marca"><Heart size={22} aria-hidden /></span>
      <span className="curtidas__texto">
        <strong>Músicas curtidas</strong>
        <small>{quantas(total) ?? 'Seu Spotify'}</small>
      </span>
    </button>
  );
}

/** Arrastar pela alça (ou usar as setas do teclado) muda a ordem; o olho oculta. */
function Organizar({ visiveis, ocultas, guardar }: { visiveis: Playlist[]; ocultas: Playlist[]; guardar: (ordem: string[], ocultas: string[]) => void }) {
  const [ordem, setOrdem] = useState(() => visiveis.map((p) => p.id));
  const linhas = ordenar(visiveis, ordem);
  const escondidas = ocultas.map((p) => p.id);

  const mover = (lista: string[], id: string, para: number) => {
    const nova = lista.filter((x) => x !== id);
    nova.splice(para, 0, id);
    return nova;
  };

  const arrastar = (id: string) => (e: PointerEvent) => {
    e.preventDefault();
    let atual = linhas.map((p) => p.id);
    const aoMover = (ev: globalThis.PointerEvent) => {
      // Perto da borda, a página rola junto.
      if (ev.clientY < 80) window.scrollBy(0, -12);
      if (ev.clientY > window.innerHeight - 80) window.scrollBy(0, 12);
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-playlist]')?.dataset.playlist;
      if (!alvo || alvo === id) return;
      atual = mover(atual, id, atual.indexOf(alvo));
      setOrdem(atual);
    };
    const soltar = () => {
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      guardar(atual, escondidas);
    };
    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const teclar = (id: string, n: number) => (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!passo || n + passo < 0 || n + passo >= linhas.length) return;
    e.preventDefault();
    const nova = mover(linhas.map((p) => p.id), id, n + passo);
    setOrdem(nova);
    guardar(nova, escondidas);
  };

  const capa = (p: Playlist) => (p.imagem ? <img src={p.imagem} alt="" loading="lazy" /> : <i><ListMusic size={18} aria-hidden /></i>);

  return (
    <>
      <p className="musicas__nota">Arraste pela alça para mudar a ordem. O olho oculta a playlist só aqui no app.</p>
      <ul className="arrumar">
        {linhas.map((p, n) => (
          <li key={p.id} data-playlist={p.id}>
            <button type="button" className="arrumar__alca" onPointerDown={arrastar(p.id)} onKeyDown={teclar(p.id, n)} aria-label={`Mover ${p.nome}`}><GripVertical size={18} aria-hidden /></button>
            {capa(p)}
            <strong>{p.nome}</strong>
            <button type="button" onClick={() => guardar(linhas.map((x) => x.id), [...escondidas, p.id])} aria-label={`Ocultar ${p.nome}`} title="Ocultar"><Eye size={18} aria-hidden /></button>
          </li>
        ))}
      </ul>
      {ocultas.length > 0 && <h3>Ocultas</h3>}
      <ul className="arrumar arrumar--ocultas">
        {ocultas.map((p) => (
          <li key={p.id}>
            {capa(p)}
            <strong>{p.nome}</strong>
            <button type="button" onClick={() => { setOrdem((o) => [...o.filter((x) => x !== p.id), p.id]); guardar([...linhas.map((x) => x.id), p.id], escondidas.filter((x) => x !== p.id)); }}
              aria-label={`Mostrar ${p.nome}`} title="Mostrar de novo"><EyeOff size={18} aria-hidden /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function MinhasPlaylists({ versao, abrir }: { versao: number; abrir: (id: string) => void }) {
  useVersaoDados();
  const { listas, erro } = usePlaylists(versao);
  const [organizando, setOrganizando] = useState(false);
  const [verOcultas, setVerOcultas] = useState(false);
  const arrumacao = obter<Arrumacao>('config', 'playlists') ?? { ordem: [], ocultas: [] };
  const todas = ordenar(listas ?? [], arrumacao.ordem);
  const visiveis = todas.filter((p) => !arrumacao.ocultas.includes(p.id));
  const ocultas = todas.filter((p) => arrumacao.ocultas.includes(p.id));

  const cartao = (p: Playlist) => (
    <Capa key={p.id} titulo={p.nome} detalhe={quantas(p.quantidade)} imagem={p.imagem}
      icone={<ListMusic size={28} aria-hidden />} aoAbrir={() => abrir(p.id)} />
  );

  return (
    <section className="musicas__secao">
      <div className="musicas__titulo">
        <h2>Minhas playlists</h2>
        {todas.length > 0 && <Botao variante="suave" onClick={() => setOrganizando((o) => !o)}>{organizando ? 'Pronto' : 'Organizar'}</Botao>}
      </div>
      <Aviso texto={erro} />
      {!listas && !erro && <p className="musicas__nota">Carregando…</p>}
      {organizando ? (
        <Organizar visiveis={visiveis} ocultas={ocultas} guardar={(ordem, escondidas) => void salvar('config', 'playlists', { ordem, ocultas: escondidas })} />
      ) : (
        <>
          <Carrossel total={visiveis.length + 1} porVez={4} className="carrossel--discos">
            <li><Curtidas versao={versao} abrir={() => abrir(CURTIDAS)} /></li>
            {visiveis.map((p) => <li key={p.id}>{cartao(p)}</li>)}
          </Carrossel>
          {ocultas.length > 0 && (
            <>
              <Botao variante="suave" onClick={() => setVerOcultas((v) => !v)} aria-expanded={verOcultas}>
                {verOcultas ? 'Esconder playlists ocultas' : `Ver playlists ocultas (${ocultas.length})`}
              </Botao>
              {verOcultas && <div className="capas">{ocultas.map(cartao)}</div>}
            </>
          )}
        </>
      )}
    </section>
  );
}

export function UmaPlaylist({ id }: { id: string }) {
  const curtidas = id === CURTIDAS;
  const { listas } = usePlaylists();
  const playlist = listas?.find((p) => p.id === id);
  const [total, setTotal] = useState<number>();
  const uri = playlist?.uri ?? `spotify:playlist:${id}`;
  const [faixas, setFaixas] = useState<Tocavel[]>();
  const [mais, setMais] = useState(false);
  const [aviso, setAviso] = useState('');

  const carregar = (de: number) =>
    (curtidas ? musicasCurtidas(de).then((r) => (setTotal(r.total), r)) : faixasDaPlaylist(id, de)).then(
      (r) => {
        setFaixas((antes) => (de === 0 ? r.faixas : [...(antes ?? []), ...r.faixas]));
        setMais(r.mais);
      },
      (e: Error) => {
        setAviso(e.message);
        setFaixas((antes) => antes ?? []);
      },
    );

  useEffect(() => void carregar(0), [id]);

  const mandar = (item?: Tocavel) => {
    setAviso('');
    // As curtidas não são uma playlist: manda a fila, da música escolhida em diante.
    const pedido = curtidas
      ? { fila: (faixas ?? []).slice(item ? faixas!.indexOf(item) : 0).slice(0, 100).map((m) => m.uri) }
      : { contexto: uri, uri: item?.uri };
    tocar(pedido).catch((e: Error) => setAviso(e.message));
  };

  return (
    <section className="musicas__secao">
      <div className="playlist__topo">
        {curtidas && <span className="playlist__coracao"><Heart size={40} aria-hidden /></span>}
        {playlist?.imagem && <img src={playlist.imagem} alt="" />}
        <div>
          <h2>{curtidas ? 'Músicas curtidas' : playlist?.nome ?? 'Playlist'}</h2>
          <p className="musicas__nota">{[quantas(curtidas ? total : playlist?.quantidade), playlist?.dono].filter(Boolean).join(' · ')}</p>
          <Botao onClick={() => mandar()} disabled={curtidas && !faixas?.length}><Play size={16} fill="currentColor" aria-hidden /> {curtidas ? 'Tocar curtidas' : 'Tocar playlist'}</Botao>
        </div>
      </div>
      <Aviso texto={aviso} />
      {!faixas ? <p className="musicas__nota">Carregando…</p> : <Faixas itens={faixas} aoTocar={mandar} />}
      {mais && <Botao variante="suave" onClick={() => void carregar(faixas!.length)}>Mostrar mais</Botao>}
    </section>
  );
}
