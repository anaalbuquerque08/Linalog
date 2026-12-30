import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { spotifyControla } from '../../data/spotify';
import { enviarComando, useTocando } from '../../data/tocando';
import './MiniTocador.css';

// Só existe onde há barra lateral; no celular nem consulta.
const tela = window.matchMedia('(min-width: 52rem)');
const useTelaLarga = () => useSyncExternalStore((f) => (tela.addEventListener('change', f), () => tela.removeEventListener('change', f)), () => tela.matches);

function Conteudo() {
  const { faixa, aviso, jaTocou } = useTocando();
  if (!faixa || !jaTocou) return null;

  return (
    <section className="mini-tocador" aria-label="Tocando no Spotify">
      <div className="mini-tocador__texto">
        <a href={faixa.link} target="_blank" rel="noreferrer" title={`${faixa.titulo} · ${faixa.artista}`}>{faixa.titulo}</a>
        <span>{aviso || faixa.artista}</span>
      </div>
      <span className={`mini-tocador__barras${faixa.tocando ? ' mini-tocador__barras--tocando' : ''}`} aria-hidden><i /><i /><i /><i /></span>
      {spotifyControla() && (
        <div className="mini-tocador__botoes">
          <button type="button" aria-label="Música anterior" onClick={() => void enviarComando('previous')}><SkipBack size={17} fill="currentColor" aria-hidden /></button>
          <button type="button" className="mini-tocador__principal" aria-label={faixa.tocando ? 'Pausar' : 'Tocar'} onClick={() => void enviarComando(faixa.tocando ? 'pause' : 'play')}>
            {faixa.tocando ? <Pause size={15} fill="currentColor" aria-hidden /> : <Play size={15} fill="currentColor" aria-hidden />}
          </button>
          <button type="button" aria-label="Próxima música" onClick={() => void enviarComando('next')}><SkipForward size={17} fill="currentColor" aria-hidden /></button>
        </div>
      )}
    </section>
  );
}

export function MiniTocador() {
  return useTelaLarga() ? <Conteudo /> : null;
}
