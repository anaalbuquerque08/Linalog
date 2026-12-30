import { Check, Heart, ListMusic, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Aviso } from '../Aviso/Aviso';
import { obter } from '../../data/armazem';
import { adicionarNaPlaylist, curtir, estaoCurtidas, playlistsQueAceitam, spotifyPodeSalvar, type Playlist } from '../../data/spotify';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import '../Jogos/Jogos.css';
import './AcoesMusica.css';

/** O que já se sabe de cada música, para o coração concordar em todas as telas. */
const sabidas = new Map<string, boolean>();
let fila: string[] = [];
const AVISO = 'linalog:curtida';

/** Junta os pedidos da mesma tela: o Spotify responde até 40 músicas de uma vez. */
function perguntar(uri: string) {
  if (sabidas.has(uri) || fila.includes(uri)) return;
  if (fila.push(uri) > 1) return;
  setTimeout(async () => {
    const todas = fila;
    fila = [];
    for (let de = 0; de < todas.length; de += 40) {
      const parte = todas.slice(de, de + 40);
      const sim = await estaoCurtidas(parte).catch(() => []);
      parte.forEach((u, n) => sim[n] !== undefined && sabidas.set(u, sim[n]));
    }
    window.dispatchEvent(new Event(AVISO));
  });
}

function EscolherPlaylist({ uri, aoFechar }: { uri: string; aoFechar: () => void }) {
  const [listas, setListas] = useState<Playlist[]>();
  const [aviso, setAviso] = useState('');
  const [postas, setPostas] = useState<string[]>([]);

  useEffect(() => {
    playlistsQueAceitam().then((todas) => {
      const a = obter<{ ordem: string[]; ocultas: string[] }>('config', 'playlists');
      const lugar = (p: Playlist) => a?.ordem.indexOf(p.id) ?? 0;
      setListas(todas.filter((p) => !a?.ocultas.includes(p.id)).sort((x, y) => lugar(x) - lugar(y)));
    }, (e: Error) => setAviso(`Não consegui buscar as playlists. ${e.message}`));
  }, []);

  const por = (p: Playlist) => {
    setAviso('');
    setPostas((l) => [...l, p.id]);
    adicionarNaPlaylist(p.id, uri).catch((e: Error) => {
      setPostas((l) => l.filter((id) => id !== p.id));
      setAviso(e.message);
    });
  };

  return (
    <Janela titulo="Adicionar à playlist" aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <Aviso texto={aviso} />
      {!listas && !aviso && <p>Carregando…</p>}
      {listas?.length === 0 && <p>Você não tem playlists que aceitem músicas.</p>}
      <ul className="escolher">
        {listas?.map((p) => {
          const posta = postas.includes(p.id);
          return (
            <li key={p.id}>
              <button type="button" onClick={() => por(p)} disabled={posta}>
                {p.imagem ? <img src={p.imagem} alt="" loading="lazy" /> : <i><ListMusic size={18} aria-hidden /></i>}
                <strong>{p.nome}</strong>
                {posta && <Check size={18} aria-label="Adicionada" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Janela>
  );
}

/** Coração e botão + de uma música. */
export function AcoesMusica({ uri }: { uri?: string }) {
  const [, redesenhar] = useState(0);
  const [aberta, setAberta] = useState(false);
  const [aviso, setAviso] = useState('');
  const vale = Boolean(uri?.startsWith('spotify:track:')) && spotifyPodeSalvar();

  useEffect(() => {
    if (!vale) return;
    const aoSaber = () => redesenhar((n) => n + 1);
    window.addEventListener(AVISO, aoSaber);
    perguntar(uri!);
    return () => window.removeEventListener(AVISO, aoSaber);
  }, [uri, vale]);

  if (!vale) return null;
  const curtida = sabidas.get(uri!) ?? false;

  const marcar = (sim: boolean) => {
    sabidas.set(uri!, sim);
    window.dispatchEvent(new Event(AVISO));
  };
  // Muda na hora e desfaz se o Spotify recusar.
  const alternar = () => {
    setAviso('');
    marcar(!curtida);
    curtir(uri!, !curtida).catch((e: Error) => {
      marcar(curtida);
      setAviso(e.message);
    });
  };

  return (
    <span className="acoes">
      <button type="button" className="acoes__botao" onClick={alternar} aria-pressed={curtida}
        aria-label={curtida ? 'Tirar das curtidas' : 'Curtir'} title={curtida ? 'Tirar das curtidas' : 'Curtir'}>
        <Heart size={18} fill={curtida ? 'currentColor' : 'none'} aria-hidden />
      </button>
      <button type="button" className="acoes__botao" onClick={() => setAberta(true)} aria-label="Adicionar à playlist" title="Adicionar à playlist">
        <Plus size={20} aria-hidden />
      </button>
      <Aviso texto={aviso} />
      {aberta && createPortal(<EscolherPlaylist uri={uri!} aoFechar={() => setAberta(false)} />, document.body)}
    </span>
  );
}
