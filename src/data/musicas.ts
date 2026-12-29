// Guarda no banco o que foi ouvido, porque o Spotify só lembra das últimas 50 músicas.
import { useEffect } from 'react';
import { listar, obter, salvar } from './armazem';
import { biblioteca } from './steam';
import { spotifyConectado, ultimasTocadas, type Tocada } from './spotify';

const INTERVALO = 15 * 60 * 1000;

export async function guardarTocadas(): Promise<void> {
  if (!spotifyConectado()) return;
  for (const tocada of await ultimasTocadas()) {
    if (!obter('tocadas', tocada.em)) await salvar('tocadas', tocada.em, tocada);
  }
}

export const historico = (): Tocada[] =>
  listar<Tocada>('tocadas')
    .map((r) => r.dados)
    .sort((a, b) => b.em.localeCompare(a.em));

/** Coleta ao abrir o app, ao voltar para ele e de tempos em tempos. */
export function useColetaMusicas(): void {
  useEffect(() => {
    let ultima = 0;
    const coletar = () => {
      if (Date.now() - ultima < 60_000) return;
      ultima = Date.now();
      void guardarTocadas().catch(() => {});
      // Aproveita para atualizar o último jogo da Steam (a consulta tem cache de 30 min).
      void biblioteca().catch(() => {});
    };
    const aoVoltar = () => void (document.visibilityState === 'visible' && coletar());
    coletar();
    const relogio = setInterval(coletar, INTERVALO);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);
}
