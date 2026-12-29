/** A mesma curva e o mesmo tempo da roleta no CSS. */
const CURVA = [0.12, 0.7, 0.12, 1] as const;
const DURACAO = 3.2;

const bezier = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;

/** Em que segundos uma capa nova passa pela marca do meio. */
function passagens(capas: number): number[] {
  const tempos: number[] = [];
  let passadas = 0;
  for (let t = 0; t <= 1; t += 0.001) {
    const agora = Math.floor(bezier(t, CURVA[1], CURVA[3]) * capas + 0.5);
    if (agora <= passadas) continue;
    passadas = agora;
    const segundo = bezier(t, CURVA[0], CURVA[2]) * DURACAO;
    // No começo passam capas demais para um estalo cada.
    if (segundo - (tempos.at(-1) ?? -1) >= 0.045) tempos.push(segundo);
  }
  return tempos;
}

/** Estalos que vão freando com a roleta e um toque no fim. Devolve como calar. */
export function tocarSorteio(capas: number): () => void {
  if (typeof AudioContext === 'undefined') return () => {};
  const som = new AudioContext();
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inicio = som.currentTime + 0.02;

  const nota = (quando: number, frequencia: number, duracao: number, volume: number, forma: OscillatorType) => {
    const onda = som.createOscillator();
    const ganho = som.createGain();
    onda.type = forma;
    onda.frequency.value = frequencia;
    ganho.gain.setValueAtTime(volume, inicio + quando);
    ganho.gain.exponentialRampToValueAtTime(0.001, inicio + quando + duracao);
    onda.connect(ganho).connect(som.destination);
    onda.start(inicio + quando);
    onda.stop(inicio + quando + duracao);
  };

  if (!semMovimento) for (const t of passagens(capas)) nota(t, 620, 0.04, 0.07, 'triangle');
  // Três notas subindo: saiu!
  const fim = semMovimento ? 0 : DURACAO;
  [523.25, 659.25, 783.99].forEach((f, i) => nota(fim + i * 0.09, f, 0.45, 0.12, 'sine'));

  return () => void (som.state !== 'closed' && som.close());
}
