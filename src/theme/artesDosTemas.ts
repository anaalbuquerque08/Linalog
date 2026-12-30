// Banner e imagem de mural de cada tema pronto, desenhados aqui mesmo (nada de terceiros).

/** Sorteio sempre igual, para o desenho não mudar de um desenho para o outro. */
function sorteio(semente: number) {
  return () => (semente = (semente * 48271) % 2147483647) / 2147483647;
}
const n = (v: number) => Math.round(v);
const ceu = (id: string, cores: string[]) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${cores.map((c, i) => `<stop offset="${i / (cores.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const brilho = (id: string, cor: string) =>
  `<radialGradient id="${id}"><stop stop-color="${cor}" stop-opacity=".85"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>`;

function estrelas(w: number, h: number, quantas: number, semente: number) {
  const r = sorteio(semente);
  return Array.from({ length: quantas }, () => `<circle cx="${n(r() * w)}" cy="${n(r() * h)}" r="${(0.6 + r() * 2).toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`).join('');
}
/** Uma linha de morros ondulando até o chão. */
function morro(w: number, h: number, y: number, alto: number, cor: string, semente: number) {
  const r = sorteio(semente);
  let d = `M0 ${h}V${n(y)}`;
  for (let x = 0; x < w; x += w / 4) d += `Q${n(x + w / 8)} ${n(y - alto * r())} ${n(x + w / 4)} ${n(y + (r() - 0.5) * alto * 0.5)}`;
  return `<path d="${d}V${h}Z" fill="${cor}"/>`;
}
function pinheiros(w: number, base: number, cor: string, semente: number) {
  const r = sorteio(semente);
  let d = '';
  for (let x = 0; x < w; x += 28 + r() * 30) {
    const a = 40 + r() * 70;
    d += `M${n(x)} ${n(base)}l${n(a / 4)} ${n(-a)} ${n(a / 4)} ${n(a)}z`;
  }
  return `<path d="${d}" fill="${cor}"/>`;
}
function flores(w: number, h: number, quantas: number, semente: number) {
  const r = sorteio(semente);
  return Array.from({ length: quantas }, () => {
    const petalas = [0, 72, 144, 216, 288].map((g) => `<ellipse cy="-9" rx="6" ry="9" transform="rotate(${g})"/>`).join('');
    return `<g transform="translate(${n(r() * w)} ${n(r() * h)}) scale(${(0.5 + r()).toFixed(2)}) rotate(${n(r() * 90)})" fill="${r() > 0.5 ? '#f7a8c4' : '#fff'}" opacity=".9">${petalas}<circle r="3" fill="#d9648d"/></g>`;
  }).join('');
}

type Cena = (w: number, h: number) => string;

const CENAS: Record<string, Cena> = {
  estrelado: (w, h) => `<defs>${ceu('c', ['#070a1c', '#1b2350', '#3b3a78'])}${brilho('b', '#ffe9a8')}</defs><rect width="${w}" height="${h}" fill="url(#c)"/>
    ${estrelas(w, h * 0.8, 170, 7)}<circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.28}" fill="url(#b)"/><circle cx="${w * 0.72}" cy="${h * 0.3}" r="${h * 0.1}" fill="#fff3c9"/>
    <circle cx="${w * 0.72 + h * 0.045}" cy="${h * 0.3 - h * 0.035}" r="${h * 0.085}" fill="#272c61"/>
    ${morro(w, h, h * 0.78, h * 0.2, '#161c40', 3)}${morro(w, h, h * 0.9, h * 0.14, '#0a0e24', 11)}${pinheiros(w, h, '#05071a', 5)}`,
  boreal: (w, h) => `<defs>${ceu('c', ['#03111a', '#0a2a30'])}<linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4fd1a5" stop-opacity="0"/><stop offset=".6" stop-color="#4fd1a5" stop-opacity=".8"/><stop offset="1" stop-color="#6aa8ff" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#c)"/>${estrelas(w, h * 0.7, 110, 9)}
    <path d="M0 ${h * 0.2}C${w * 0.2} ${h * -0.1} ${w * 0.35} ${h * 0.5} ${w * 0.55} ${h * 0.15}S${w * 0.85} ${h * 0.3} ${w} 0V${h * 0.45}C${w * 0.8} ${h * 0.75} ${w * 0.65} ${h * 0.4} ${w * 0.45} ${h * 0.65}S${w * 0.15} ${h * 0.45} 0 ${h * 0.7}Z" fill="url(#a)"/>
    ${morro(w, h, h * 0.78, h * 0.35, '#0d3138', 4)}${morro(w, h, h * 0.92, h * 0.12, '#051a1e', 8)}${pinheiros(w, h, '#02090b', 12)}`,
  crepusculo: (w, h) => `<defs>${ceu('c', ['#241a4d', '#7a2f68', '#d65a63', '#ffb06a'])}${brilho('b', '#ffd27a')}</defs><rect width="${w}" height="${h}" fill="url(#c)"/>
    ${estrelas(w, h * 0.3, 40, 2)}<circle cx="${w * 0.62}" cy="${h * 0.68}" r="${h * 0.45}" fill="url(#b)"/><circle cx="${w * 0.62}" cy="${h * 0.68}" r="${h * 0.17}" fill="#ffe3a1"/>
    ${morro(w, h, h * 0.72, h * 0.22, '#8d3a62', 6)}${morro(w, h, h * 0.83, h * 0.2, '#57264f', 14)}${morro(w, h, h * 0.94, h * 0.14, '#2a1535', 21)}`,
  cafe: (w, h) => `<defs>${ceu('c', ['#f6ecdd', '#e2c9a8'])}${brilho('b', '#fff6e4')}</defs><rect width="${w}" height="${h}" fill="url(#c)"/><circle cx="${w * 0.75}" cy="${h * 0.2}" r="${h * 0.6}" fill="url(#b)"/>
    <rect y="${h * 0.78}" width="${w}" height="${h * 0.22}" fill="#8a5a38"/><rect y="${h * 0.78}" width="${w}" height="${h * 0.025}" fill="#a9734c"/>
    <g transform="translate(${w * 0.6} ${h * 0.78}) scale(${h / 500})">
      <ellipse cy="4" rx="150" ry="20" fill="#f3e9da"/><path d="M-95 -130H95L78 -28Q72 -4 45 -4H-45Q-72 -4 -78 -28Z" fill="#fffaf1"/><path d="M92 -112C150 -118 150 -36 80 -42" fill="none" stroke="#fffaf1" stroke-width="16"/>
      <ellipse cy="-130" rx="95" ry="17" fill="#6b4028"/><ellipse cy="-130" rx="55" ry="8" fill="#b98a62"/>
      <g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"><path d="M-35 -165q-30 -35 0 -65t0 -65"/><path d="M15 -170q30 -35 0 -65t0 -65"/></g></g>
    <g fill="#5d3720">${[[0.2, 0.86], [0.26, 0.9], [0.17, 0.93], [0.84, 0.88]].map(([x, y]) => `<g transform="translate(${w * x} ${h * y}) rotate(-25)"><ellipse rx="${h * 0.04}" ry="${h * 0.026}"/><path d="M${-h * 0.035} 0q${h * 0.035} ${h * 0.02} ${h * 0.07} 0" fill="none" stroke="#c99a70" stroke-width="3"/></g>`).join('')}</g>`,
  praia: (w, h) => `<defs>${ceu('c', ['#9edcf2', '#e4f7f6'])}${ceu('m', ['#2f9fb8', '#7fd6d8'])}${brilho('b', '#ffe38a')}</defs><rect width="${w}" height="${h}" fill="url(#c)"/>
    <circle cx="${w * 0.72}" cy="${h * 0.24}" r="${h * 0.3}" fill="url(#b)"/><circle cx="${w * 0.72}" cy="${h * 0.24}" r="${h * 0.11}" fill="#ffd45c"/>
    <rect y="${h * 0.5}" width="${w}" height="${h * 0.3}" fill="url(#m)"/>
    <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7">${[[0.15, 0.58], [0.4, 0.65], [0.65, 0.56], [0.85, 0.68]].map(([x, y]) => `<path d="M${w * x} ${h * y}q20 -12 40 0t40 0"/>`).join('')}</g>
    ${morro(w, h, h * 0.77, h * 0.09, '#fff', 17)}${morro(w, h, h * 0.8, h * 0.09, '#f3d9a4', 17)}
    <g transform="translate(${w * 0.2} ${h * 0.86}) scale(${h / 500})"><path d="M0 0C10 -110 -10 -210 -40 -290" fill="none" stroke="#8a5f3c" stroke-width="20" stroke-linecap="round"/>
      <g fill="#2f8f6b" transform="translate(-40 -292)">${[-20, 25, 75, 165, 215, 260].map((g) => `<path transform="rotate(${g})" d="M0 0Q70 -45 150 0Q70 -8 0 0Z"/>`).join('')}</g></g>`,
  sakura: (w, h) => `<defs>${ceu('c', ['#fff1f5', '#f8cfdd'])}${brilho('b', '#fff')}</defs><rect width="${w}" height="${h}" fill="url(#c)"/><circle cx="${w * 0.68}" cy="${h * 0.35}" r="${h * 0.35}" fill="url(#b)"/>
    ${morro(w, h, h * 0.8, h * 0.25, '#e9b4c8', 13)}${morro(w, h, h * 0.9, h * 0.14, '#d993ae', 19)}
    <g fill="none" stroke="#6e4152" stroke-linecap="round"><path d="M${w} ${h * 0.08}C${w * 0.85} ${h * 0.2} ${w * 0.78} ${h * 0.08} ${w * 0.62} ${h * 0.22}" stroke-width="${h * 0.028}"/><path d="M${w * 0.82} ${h * 0.14}q${-w * 0.04} ${h * 0.14} ${-w * 0.09} ${h * 0.2}" stroke-width="${h * 0.014}"/></g>
    <g transform="translate(${w * 0.6} 0)">${flores(w * 0.4, h * 0.36, 42, 23)}</g>${flores(w, h, 26, 31)}`,
};

const feitas = new Map<string, string>();

export function arteDoTema(fundo: string, chave: string): string | undefined {
  const cena = CENAS[fundo];
  if (!cena || (chave !== 'banner' && chave !== 'mural')) return undefined;
  const id = `${fundo}:${chave}`;
  if (!feitas.has(id)) {
    const [w, h] = chave === 'banner' ? [1600, 500] : [900, 900];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${cena(w, h).replace(/\n\s*/g, '')}</svg>`;
    feitas.set(id, `data:image/svg+xml,${encodeURIComponent(svg)}`);
  }
  return feitas.get(id);
}
