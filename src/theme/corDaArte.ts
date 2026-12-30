/**
 * A cor de destaque tirada da imagem (as mais vivas pesam mais, e o tom é clareado para aparecer no escuro)
 * e a claridade dela, de 0 a 1, para escurecer mais o fundo quando a imagem é clara.
 */
export async function analisarArte(endereco: string): Promise<{ cor: string; claridade: number }> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  // O ?cor=1 evita reaproveitar do cache a cópia baixada sem permissão de leitura.
  img.src = `${endereco}?cor=1`;
  try {
    await img.decode();
    const tela = document.createElement('canvas');
    tela.width = 32;
    tela.height = 18;
    const c = tela.getContext('2d')!;
    c.drawImage(img, 0, 0, tela.width, tela.height);
    const d = c.getImageData(0, 0, tela.width, tela.height).data;
    let r = 0, g = 0, b = 0, peso = 0, luz = 0;
    for (let i = 0; i < d.length; i += 4) {
      const [vr, vg, vb] = [d[i]!, d[i + 1]!, d[i + 2]!];
      const viva = (Math.max(vr, vg, vb) - Math.min(vr, vg, vb)) ** 2 + 1;
      r += vr * viva;
      g += vg * viva;
      b += vb * viva;
      peso += viva;
      luz += (0.2126 * vr + 0.7152 * vg + 0.0722 * vb) / 255;
    }
    return { cor: clarear(r / peso, g / peso, b / peso), claridade: luz / (d.length / 4) };
  } catch {
    // Sem ler a imagem, um azul e um meio-termo de claridade.
    return { cor: '#8ea2ff', claridade: 0.5 };
  }
}

function clarear(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), dif = max - min;
  const tom = !dif ? 220 : 60 * (max === r ? ((g - b) / dif + 6) % 6 : max === g ? (b - r) / dif + 2 : (r - g) / dif + 4);
  const canal = (n: number) => {
    const k = (n + tom / 30) % 12;
    // Saturação 60% e luz 62%.
    return Math.round(255 * (0.62 - 0.228 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`;
}
