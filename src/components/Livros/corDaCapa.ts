// A cor que mais aparece na capa, para pintar a lombada.
import { useEffect, useState } from 'react';

const lidas = new Map<string, string | null>();

/** Junta os pontos em tons parecidos e fica com o mais presente, dando vantagem ao que tem cor. */
export function corPredominante(pontos: Uint8ClampedArray): string | undefined {
  const tons = new Map<number, [number, number, number, number, number]>();
  for (let i = 0; i < pontos.length; i += 4) {
    const [r, g, b, a] = [pontos[i]!, pontos[i + 1]!, pontos[i + 2]!, pontos[i + 3]!];
    if (a < 128) continue;
    const chave = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const t = tons.get(chave) ?? [0, 0, 0, 0, 0];
    const vivo = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    tons.set(chave, [t[0] + r, t[1] + g, t[2] + b, t[3] + 1, t[4] + 0.35 + vivo]);
  }
  const melhor = [...tons.values()].sort((a, b) => b[4] - a[4])[0];
  if (!melhor) return undefined;
  return `#${melhor.slice(0, 3).map((soma) => Math.round(soma / melhor[3]).toString(16).padStart(2, '0')).join('')}`;
}

function ler(url: string): Promise<string | null> {
  return new Promise((ok) => {
    const imagem = new Image();
    // Sem isto o navegador não deixa ler os pontos de uma imagem de outro site.
    imagem.crossOrigin = 'anonymous';
    imagem.onload = () => {
      try {
        const tela = document.createElement('canvas');
        tela.width = 24;
        tela.height = 36;
        const pincel = tela.getContext('2d', { willReadFrequently: true })!;
        pincel.drawImage(imagem, 0, 0, 24, 36);
        ok(corPredominante(pincel.getImageData(0, 0, 24, 36).data) ?? null);
      } catch {
        ok(null);
      }
    };
    imagem.onerror = () => ok(null);
    imagem.src = url;
  });
}

/** A cor da capa, ou nada enquanto carrega e quando o site da imagem não deixa ler. */
export function useCorDaCapa(url: string | undefined): string | undefined {
  const [, redesenhar] = useState(0);
  useEffect(() => {
    if (!url || lidas.has(url)) return;
    let vale = true;
    void ler(url).then((cor) => {
      lidas.set(url, cor);
      if (vale) redesenhar((n) => n + 1);
    });
    return () => void (vale = false);
  }, [url]);
  return (url && lidas.get(url)) || undefined;
}
