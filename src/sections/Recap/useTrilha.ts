import { useEffect, useRef } from 'react';

const VOLUME = 0.6;
const PASSO = 0.03;

/** Toca a música da tela e, quando muda, uma vai sumindo enquanto a outra chega. */
export function useTrilha(som: string | undefined, calado: boolean, aoRecusar: () => void) {
  const tocadores = useRef<[HTMLAudioElement, HTMLAudioElement]>(undefined);
  const atual = useRef(0);

  useEffect(() => () => tocadores.current?.forEach((a) => a.pause()), []);

  useEffect(() => {
    tocadores.current ??= [new Audio(), new Audio()];
    const lista = tocadores.current;
    if (calado) return lista.forEach((a) => a.pause());
    if (som && lista[atual.current]!.src !== som) {
      atual.current = 1 - atual.current;
      const novo = lista[atual.current]!;
      // Voltar para a música de antes não recomeça do zero.
      if (novo.src !== som) Object.assign(novo, { src: som, loop: true, volume: 0 });
    }
    const [entra, sai] = [lista[atual.current]!, lista[1 - atual.current]!];
    if (!entra.src) return;
    // Se o navegador não deixar começar sozinho, o botão de som liga.
    entra.play().catch((e: Error) => e.name === 'NotAllowedError' && aoRecusar());
    const relogio = setInterval(() => {
      entra.volume = Math.min(VOLUME, entra.volume + PASSO);
      sai.volume = Math.max(0, sai.volume - PASSO);
      if (sai.volume === 0) sai.pause();
      if (entra.volume === VOLUME && sai.paused) clearInterval(relogio);
    }, 60);
    return () => clearInterval(relogio);
  }, [som, calado]);
}
