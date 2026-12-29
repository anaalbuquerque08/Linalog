import { Music, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  comandar, conectarSpotify, faixaAtual, spotifyConectado, spotifyControla, type Comando, type Faixa,
} from '../../data/spotify';
import { Botao } from '../Botao/Botao';
import { AcoesMusica } from '../Musicas/AcoesMusica';
import './TocandoAgora.css';

const INTERVALO_MS = 10_000;

const tempo = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

/** Tocador do Spotify. Consulta só enquanto a tela está visível; a barra de espaço pausa e continua. */
export function TocandoAgora() {
  const [faixa, setFaixa] = useState<Faixa | null>(null);
  const [aviso, setAviso] = useState('');
  const conectado = spotifyConectado();
  const controla = spotifyControla();
  const espera = useRef(0);

  const buscar = useCallback(() => {
    if (!conectado || document.visibilityState !== 'visible' || !navigator.onLine) return;
    faixaAtual().then(setFaixa, () => setAviso('Não consegui falar com o Spotify agora.'));
  }, [conectado]);

  useEffect(() => {
    buscar();
    const relogio = setInterval(buscar, INTERVALO_MS);
    document.addEventListener('visibilitychange', buscar);
    // Quando outra parte do app manda tocar, atualiza sem esperar o relógio.
    const aoMudar = () => void (espera.current = window.setTimeout(buscar, 700));
    window.addEventListener('spotify:mudou', aoMudar);
    return () => {
      window.removeEventListener('spotify:mudou', aoMudar);
      clearInterval(relogio);
      clearTimeout(espera.current);
      document.removeEventListener('visibilitychange', buscar);
    };
  }, [buscar]);

  // Entre uma consulta e outra, o tempo anda sozinho.
  useEffect(() => {
    if (!faixa?.tocando) return;
    const relogio = setInterval(
      () => setFaixa((f) => f && { ...f, posicao: Math.min((f.posicao ?? 0) + 1000, f.duracao) }), 1000);
    return () => clearInterval(relogio);
  }, [faixa?.tocando]);

  const enviar = useCallback(async (comando: Comando) => {
    setAviso('');
    // Responde na hora; a consulta seguinte confirma o estado real.
    if (comando === 'play' || comando === 'pause') setFaixa((f) => f && { ...f, tocando: comando === 'play' });
    try {
      await comandar(comando);
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : 'Não consegui enviar o comando.');
    }
    clearTimeout(espera.current);
    espera.current = window.setTimeout(buscar, 700);
  }, [buscar]);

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
            {conectado ? 'Nada tocando no Spotify.' : 'Spotify ainda não conectado. Dá para conectar em Personalizar.'}
          </span>
        )}
        {faixa?.posicao !== undefined && (
          <div className="tocando__tempo">
            <span>{tempo(faixa.posicao)}</span>
            <progress value={faixa.posicao} max={faixa.duracao} aria-label="Andamento da música" />
            <span>{tempo(faixa.duracao)}</span>
          </div>
        )}
        {aviso && <span className="tocando__artista" role="alert">{aviso}</span>}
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
