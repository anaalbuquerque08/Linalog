import { Music, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useEffect } from 'react';
import { conectarSpotify, esperaDoSpotify, spotifyConectado, spotifyControla } from '../../data/spotify';
import { enviarComando, useTocando } from '../../data/tocando';
import { Aviso } from '../Aviso/Aviso';
import { Botao } from '../Botao/Botao';
import { AcoesMusica } from '../Musicas/AcoesMusica';
import './TocandoAgora.css';

const tempo = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** Tocador do Spotify. Consulta só enquanto a tela está visível; a barra de espaço pausa e continua. */
export function TocandoAgora() {
  const { faixa, aviso } = useTocando();
  const conectado = spotifyConectado();
  const controla = spotifyControla();
  const enviar = enviarComando;
  const castigo = esperaDoSpotify();

  const alternar = faixa?.tocando ? 'pause' : 'play';

  useEffect(() => {
    if (!controla || !faixa) return;
    const aoTeclar = (e: KeyboardEvent) => {
      // Em campos e botões, o espaço continua fazendo o de sempre.
      const emControle = e.target instanceof Element && e.target.closest('input, textarea, select, button, a, label');
      if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || emControle) return;
      e.preventDefault();
      void enviar(alternar);
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [controla, faixa, alternar, enviar]);

  return (
    <section className={`tocando ${faixa?.tocando ? 'tocando--ativo' : ''}`} aria-label="Spotify">
      <div className={`tocando__disco ${faixa ? '' : 'tocando__disco--vazio'}`} aria-hidden>
        {faixa && (
          <div className="tocando__vinil">
            {faixa.capa && <img src={faixa.capa} alt="" />}
          </div>
        )}
        <div className="tocando__capa">{faixa?.capa ? <img src={faixa.capa} alt="" /> : <Music size={20} />}</div>
      </div>

      <div className="tocando__painel">
        {faixa ? (
          <>
            <a className="tocando__titulo" href={faixa.link} target="_blank" rel="noreferrer">{faixa.titulo}</a>
            <span className="tocando__artista">{[faixa.artista, faixa.album].filter(Boolean).join(' · ')}</span>
          </>
        ) : (
          <span className="tocando__artista">
            {castigo && conectado ? `O Spotify bloqueou os pedidos por um tempo. Libera em ${castigo}.` : conectado ? 'Nada tocando no Spotify.' : 'Spotify ainda não conectado. Dá para conectar em Personalizar.'}
          </span>
        )}
        {faixa?.posicao !== undefined && (
          <div className="tocando__tempo">
            <span>{tempo(faixa.posicao)}</span>
            <progress value={faixa.posicao} max={faixa.duracao} aria-label="Andamento da música" />
            <span>{tempo(faixa.duracao)}</span>
          </div>
        )}
        <Aviso texto={aviso} />
      </div>

      {faixa && <AcoesMusica key={faixa.uri} uri={faixa.uri} />}

      {faixa && controla && (
        <div className="tocando__controles">
          <button type="button" aria-label="Música anterior" onClick={() => void enviar('previous')}>
            <SkipBack size={17} fill="currentColor" aria-hidden />
          </button>
          <button type="button" className="tocando__principal" aria-label={faixa.tocando ? 'Pausar' : 'Tocar'}
            title="Barra de espaço" onClick={() => void enviar(alternar)}>
            {faixa.tocando ? <Pause size={17} fill="currentColor" aria-hidden /> : <Play size={17} fill="currentColor" aria-hidden />}
          </button>
          <button type="button" aria-label="Próxima música" onClick={() => void enviar('next')}>
            <SkipForward size={17} fill="currentColor" aria-hidden />
          </button>
        </div>
      )}
      {conectado && !controla && <Botao onClick={() => void conectarSpotify()}>Liberar botões</Botao>}
    </section>
  );
}
