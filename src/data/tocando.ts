// O que está tocando, num lugar só: o tocador do Hoje e o da lateral dividem a mesma consulta.
import { useSyncExternalStore } from 'react';
import { comandar, esperaDoSpotify, faixaAtual, spotifyConectado, type Comando, type Faixa } from './spotify';

// Poucos pedidos: o Spotify bloqueia por um tempo quem pergunta demais.
const TOCANDO_MS = 30_000;
const PARADO_MS = 120_000;
/** A última resposta fica guardada: atualizar a página não gera pedido novo. */
const GUARDADA = 'linalog:spotify:tocando';

interface Estado {
  faixa: Faixa | null;
  aviso: string;
  /** Algo tocou desde que o app abriu: a lateral continua visível depois do pause. */
  jaTocou: boolean;
}

let estado: Estado = { faixa: null, aviso: '', jaTocou: false };
let buscadaEm = 0;
try {
  const salva = JSON.parse(localStorage.getItem(GUARDADA) ?? 'null') as { em: number; faixa: Faixa } | null;
  if (salva) {
    buscadaEm = salva.em;
    const { faixa } = salva;
    const posicao = faixa.tocando ? Math.min((faixa.posicao ?? 0) + Date.now() - salva.em, faixa.duracao) : faixa.posicao;
    estado = { faixa: { ...faixa, posicao }, aviso: '', jaTocou: faixa.tocando };
  }
} catch {
  // Guardado ilegível: busca de novo.
}
let proxima = 0;
let relogio = 0;
const ouvintes = new Set<() => void>();

function mudar(m: Partial<Estado>) {
  estado = { ...estado, ...m };
  if (estado.faixa?.tocando) estado.jaTocou = true;
  ouvintes.forEach((f) => f());
}

/** Tocando, pergunta de novo logo que a música acabar, se for antes da hora de sempre. */
function proximaEspera() {
  const f = estado.faixa;
  if (!f?.tocando) return PARADO_MS;
  // O piso evita uma rajada de pedidos quando a contagem chega ao fim e o Spotify ainda não virou.
  return Math.min(TOCANDO_MS, Math.max(5_000, f.duracao - (f.posicao ?? 0) + 1_500));
}

function agendar(ms = proximaEspera()) {
  clearTimeout(proxima);
  if (ouvintes.size) proxima = window.setTimeout(buscar, ms);
}

async function buscar() {
  clearTimeout(proxima);
  if (spotifyConectado() && document.visibilityState === 'visible' && navigator.onLine) {
    buscadaEm = Date.now();
    try {
      const faixa = await faixaAtual();
      if (faixa) localStorage.setItem(GUARDADA, JSON.stringify({ em: buscadaEm, faixa }));
      mudar({ faixa, aviso: '' });
    } catch (e) {
      // Bloqueio por excesso de pedidos: só espera, sem encher a tela de aviso.
      if (!esperaDoSpotify()) mudar({ aviso: `Não consegui falar com o Spotify. ${(e as Error).message}` });
    }
  }
  agendar();
}

// Trocar de aba ou de tela não refaz a consulta se a última for recente.
const quandoVencer = () => agendar(Math.max(0, buscadaEm + TOCANDO_MS - Date.now()));
// Quem volta para o app pode ter trocado de música no Spotify: aí a espera é curta.
const aoVoltar = () => void (document.visibilityState === 'visible' && agendar(Math.max(0, buscadaEm + 5_000 - Date.now())));
// Quando outra parte do app manda tocar, atualiza sem esperar o relógio.
const aoMudar = () => agendar(700);

function assinar(f: () => void) {
  ouvintes.add(f);
  if (ouvintes.size === 1) {
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('spotify:mudou', aoMudar);
    // Entre uma consulta e outra, o tempo anda sozinho.
    relogio = window.setInterval(() => {
      const faixa = estado.faixa;
      if (faixa?.tocando) mudar({ faixa: { ...faixa, posicao: Math.min((faixa.posicao ?? 0) + 1000, faixa.duracao) } });
    }, 1000);
    quandoVencer();
  }
  return () => {
    ouvintes.delete(f);
    if (ouvintes.size) return;
    clearTimeout(proxima);
    clearInterval(relogio);
    document.removeEventListener('visibilitychange', aoVoltar);
    window.removeEventListener('spotify:mudou', aoMudar);
  };
}

export const useTocando = () => useSyncExternalStore(assinar, () => estado);

export async function enviarComando(comando: Comando): Promise<void> {
  mudar({ aviso: '' });
  // Responde na hora; a consulta seguinte confirma o estado real.
  if ((comando === 'play' || comando === 'pause') && estado.faixa) mudar({ faixa: { ...estado.faixa, tocando: comando === 'play' } });
  const antes = estado.faixa?.uri;
  try {
    await comandar(comando);
  } catch (e) {
    mudar({ aviso: e instanceof Error ? e.message : 'Não consegui enviar o comando.' });
    return agendar(700);
  }
  clearTimeout(proxima);
  proxima = window.setTimeout(async () => {
    await buscar();
    // Ao pular, o Spotify às vezes ainda responde com a música anterior: confere mais uma vez.
    if ((comando === 'next' || comando === 'previous') && estado.faixa?.uri === antes) agendar(2_500);
  }, 1_000);
}
