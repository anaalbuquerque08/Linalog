/** O clique do app: um som curto e, no botão, um anel na cor de destaque. */
const CHAVE = 'linalog-som';
export const somLigado = () => localStorage.getItem(CHAVE) !== 'nao';
/** Vale para este aparelho: som depende de onde a pessoa está. */
export const ligarSom = (ligado: boolean) => localStorage.setItem(CHAVE, ligado ? 'sim' : 'nao');

let audio: AudioContext | undefined;

/** Um "tup" macio, feito na hora: uma nota grave que cai depressa, como um toque no veludo. */
export function tocarClique(): void {
  if (!somLigado() || typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
  const agora = audio.currentTime;
  const onda = audio.createOscillator();
  const ganho = audio.createGain();
  onda.type = 'sine';
  onda.frequency.setValueAtTime(320, agora);
  onda.frequency.exponentialRampToValueAtTime(130, agora + 0.05);
  // Sobe em 3 ms para não estalar.
  ganho.gain.setValueAtTime(0.0001, agora);
  ganho.gain.exponentialRampToValueAtTime(0.11, agora + 0.003);
  ganho.gain.exponentialRampToValueAtTime(0.0001, agora + 0.06);
  onda.connect(ganho).connect(audio.destination);
  onda.start(agora);
  onda.stop(agora + 0.07);
}

/** Uma imagem do TMDB que falhou ganha mais uma chance, num endereço que não está em cache nenhum. */
export function religarImagens(): void {
  addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || img.dataset.tentou || !img.src.startsWith('https://image.tmdb.org/')) return;
    img.dataset.tentou = 'sim';
    img.removeAttribute('srcset');
    img.src = `${img.src.split('?')[0]}?de-novo`;
  }, true);
}

export function ligarToque(): void {
  // Nada de levantar um link ou uma imagem com o dedo e arrastar para fora.
  addEventListener('dragstart', (e) => e.preventDefault());
  // Como num aplicativo, sem zoom de pinça. O Safari ignora o viewport, então é preciso barrar o gesto
  // em cada etapa e também o arrasto com dois dedos.
  for (const gesto of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(gesto, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => e.touches.length > 1 && e.preventDefault(), { passive: false });
  document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
  const parado = matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const botao = e.target.closest<HTMLElement>('button:not(:disabled), a.botao, summary');
    if (!botao) return;
    tocarClique();
    if (parado.matches || !botao.animate) return;
    // composite "add" soma o anel à sombra que o botão já tem, sem apagá-la.
    botao.animate(
      [
        { boxShadow: '0 0 0 0 color-mix(in srgb, var(--cor-destaque) 75%, transparent)', filter: 'brightness(1.2)' },
        { boxShadow: '0 0 0 12px transparent', filter: 'brightness(1)' },
      ],
      { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', composite: 'add' },
    );
  }, true);
}
