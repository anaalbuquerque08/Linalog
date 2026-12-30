// O cartaz do ano, desenhado num canvas para salvar como imagem.
export interface Categoria {
  titulo: string;
  nomes: string[];
  capa?: string;
  /** Capa de disco ou foto é quadrada; o resto é em pé. */
  quadrada?: boolean;
}

export interface Cartaz {
  ano: string;
  categorias: Categoria[];
  numeros: string[];
  /** Banners para o topo, em ordem de preferência */
  destaques?: string[];
}

const L = 1080;
const A = 1920;
const FONTE = '"Inter Variable", system-ui, sans-serif';
const TITULO = '"Playfair Display Variable", Georgia, serif';

const pedir = (src: string) => new Promise<HTMLImageElement | null>((pronto) => {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => pronto(img);
  img.onerror = () => pronto(null);
  img.src = src;
});

/** Imagem sem permissão de outro site fica de fora, para não travar o salvamento. */
async function carregar(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const img = await pedir(src);
  // A tela pode ter guardado a mesma imagem sem a permissão: pede de novo como se fosse outra.
  return img ?? (src.startsWith('http') ? pedir(`${src}${src.includes('?') ? '&' : '?'}cartaz=1`) : null);
}

/** Preenche o espaço cortando as sobras, com cantos redondos. */
function recortar(c: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number, letra: string) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 22);
  c.clip();
  if (img) {
    const escala = Math.max(w / img.width, h / img.height);
    c.drawImage(img, x + (w - img.width * escala) / 2, y + (h - img.height * escala) / 2, img.width * escala, img.height * escala);
  } else {
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#fff';
    c.font = `800 ${Math.round(h * 0.4)}px ${FONTE}`;
    c.textAlign = 'center';
    c.fillText(letra, x + w / 2, y + h * 0.64);
  }
  c.restore();
}

/** Corta com reticências o que não couber. */
function caber(c: CanvasRenderingContext2D, texto: string, largura: number) {
  if (c.measureText(texto).width <= largura) return texto;
  let t = texto;
  while (t && c.measureText(`${t}…`).width > largura) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export async function desenharCartaz({ ano, categorias, numeros, destaques = [] }: Cartaz): Promise<Blob> {
  const tela = document.createElement('canvas');
  tela.width = L;
  tela.height = A;
  const c = tela.getContext('2d')!;
  const capas = await Promise.all(categorias.map((x) => carregar(x.capa)));
  let grande: HTMLImageElement | null = null;
  for (const src of destaques) if ((grande = await carregar(src))) break;
  // O canvas não espera a fonte sozinho.
  await Promise.all([`800 40px ${FONTE}`, `800 190px ${TITULO}`].map((f) => document.fonts.load(f))).catch(() => {});

  const fundo = c.createLinearGradient(0, 0, L, A);
  fundo.addColorStop(0, '#14101f');
  fundo.addColorStop(0.55, '#1c1233');
  fundo.addColorStop(1, '#3a1530');
  c.fillStyle = fundo;
  c.fillRect(0, 0, L, A);
  if (grande) {
    // O favorito aparece de leve no alto e some aos poucos.
    const alto = 700;
    const parte = document.createElement('canvas');
    parte.width = L;
    parte.height = alto;
    const p = parte.getContext('2d')!;
    const escala = Math.max(L / grande.width, alto / grande.height);
    p.drawImage(grande, (L - grande.width * escala) / 2, (alto - grande.height * escala) / 3, grande.width * escala, grande.height * escala);
    p.globalCompositeOperation = 'destination-in';
    const some = p.createLinearGradient(0, 0, 0, alto);
    some.addColorStop(0, 'rgba(0,0,0,0.75)');
    some.addColorStop(0.45, 'rgba(0,0,0,0.4)');
    some.addColorStop(1, 'rgba(0,0,0,0)');
    p.fillStyle = some;
    p.fillRect(0, 0, L, alto);
    c.drawImage(parte, 0, 0);
  }
  for (const [x, y, r, cor] of [[1000, 120, 420, 'rgba(226,189,120,0.16)'], [40, 1800, 520, 'rgba(160,70,190,0.22)']] as const) {
    const bola = c.createRadialGradient(x, y, 0, x, y, r);
    bola.addColorStop(0, cor);
    bola.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = bola;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  c.fillStyle = '#fff';
  c.textAlign = 'left';
  c.font = `700 38px ${FONTE}`;
  c.fillText('✦ MEU RECAP', 64, 100);
  c.font = `800 190px ${TITULO}`;
  c.fillStyle = '#e9cf9a';
  c.fillText(ano, 56, 268);

  const topo = 320;
  const base = 1790;
  const vao = 18;
  const n = Math.max(1, categorias.length);
  const alto = Math.min(280, (base - topo - vao * (n - 1)) / n);
  let y = topo + (base - topo - alto * n - vao * (n - 1)) / 2;
  categorias.forEach((cat, i) => {
    c.fillStyle = 'rgba(255,255,255,0.07)';
    c.beginPath();
    c.roundRect(48, y, L - 96, alto, 34);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.14)';
    c.lineWidth = 2;
    c.stroke();
    const h = alto - 36;
    const w = cat.quadrada ? h : h * (2 / 3);
    recortar(c, capas[i]!, 68, y + 18, w, h, cat.nomes[0]!.charAt(0));
    const x = 68 + w + 30;
    const largura = L - 48 - x - 24;
    c.textAlign = 'left';
    c.fillStyle = '#e9cf9a';
    c.font = `800 27px ${FONTE}`;
    c.fillText(cat.titulo.toUpperCase(), x, y + 46);
    const passo = Math.min(58, (alto - 70) / 3);
    cat.nomes.slice(0, 3).forEach((nome, k) => {
      c.fillStyle = k === 0 ? '#fff' : 'rgba(255,255,255,0.82)';
      c.font = `${k === 0 ? 800 : 500} ${Math.min(k === 0 ? 38 : 31, passo * 0.72)}px ${FONTE}`;
      c.fillText(caber(c, `${k + 1}  ${nome}`, largura), x, y + 54 + passo * (k + 0.8));
    });
    y += alto + vao;
  });

  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = `700 32px ${FONTE}`;
  c.fillText(caber(c, numeros.join('  ·  '), L - 80), L / 2, 1842);
  c.font = `600 26px ${FONTE}`;
  c.fillStyle = 'rgba(255,255,255,0.7)';
  c.fillText('Linalog', L / 2, 1888);

  return new Promise((pronto, erro) => tela.toBlob((b) => (b ? pronto(b) : erro(new Error('Não consegui gerar a imagem.'))), 'image/png'));
}
