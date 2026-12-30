import { DENSIDADES, FONTES, PREFERENCIAS_PADRAO, type Preferencias } from './preferencias';

/** Preto quente ou branco, o que tiver mais contraste com a cor dada (#rrggbb). */
export function corSobre(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminancia = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminancia > 0.22 ? '#1f1410' : '#ffffff';
}

export function aplicarTema(p: Preferencias, sistemaEscuro: boolean): void {
  const raiz = document.documentElement;
  // Com o fundo de uma cor só, o claro ou escuro segue a cor, para as letras continuarem legíveis.
  const escuro = p.corFundo ? corSobre(p.corFundo) === '#ffffff' : p.tema === 'escuro' || (p.tema === 'auto' && sistemaEscuro);
  raiz.dataset.tema = escuro ? 'escuro' : 'claro';

  raiz.dataset.visual = p.visual;
  // A floresta usa verde enquanto a pessoa não escolher outra cor de destaque.
  const destaque = p.visual === 'floresta' && p.corDestaque === PREFERENCIAS_PADRAO.corDestaque ? '#557a3d' : p.corDestaque;
  const variaveis: Record<string, string> = {
    '--cor-destaque': destaque,
    '--cor-barra': p.corBarra,
    '--cor-texto-barra': corSobre(p.corBarra),
    '--cor-sobre-destaque': corSobre(destaque),
    '--opacidade-cartao': `${Math.round(p.opacidadeCartao * 100)}%`,
    '--opacidade-painel': `${Math.round(p.opacidadePainel * 100)}%`,
    '--desfoque': `${p.desfoqueVidro}px`,
    '--desfoque-fundo': `${p.desfoqueFundo}px`,
    '--moldura': `${p.moldura}px`,
    '--contorno': String(p.contorno),
    '--opacidade-veu': `${Math.round(p.opacidadeVeu * 100)}%`,
    '--raio-base': `${p.raio}px`,
    '--densidade': String(DENSIDADES[p.densidade].valor),
    '--fonte': `${FONTES[p.fonte].familia}, system-ui, sans-serif`,
  };
  raiz.dataset.fundo = p.fundo;
  raiz.dataset.icones = p.iconesColoridos ? 'coloridos' : 'simples';
  // Cores de letra escolhidas pela pessoa; sem escolha, valem as do tema.
  const escuraNoBanner = p.corTextoBanner !== '' && corSobre(p.corTextoBanner) === '#ffffff';
  raiz.style.fontSize = p.escalaLetra === 1 ? '' : `${Math.round(p.escalaLetra * 100)}%`;
  const opcionais: Record<string, string> = {
    '--cor-icones': p.corIcones,
    '--fundo-solido': p.corFundo,
    '--cor-cartao': p.corCartao && `color-mix(in srgb, ${p.corCartao} var(--opacidade-cartao), transparent)`,
    '--cor-texto': p.corTexto,
    '--cor-texto-suave': p.corTexto && `color-mix(in srgb, ${p.corTexto} 80%, transparent)`,
    '--texto-lateral': p.corTextoLateral,
    '--texto-banner': p.corTextoBanner,
    // Letra escura no banner pede um véu claro por trás.
    '--veu-banner': escuraNoBanner ? 'rgb(255 255 255 / 0.65)' : '',
    '--sombra-banner': escuraNoBanner ? 'rgb(255 255 255 / 0.6)' : '',
  };
  for (const [nome, valor] of Object.entries(opcionais)) {
    if (valor) raiz.style.setProperty(nome, valor);
    else raiz.style.removeProperty(nome);
  }
  // Cor sólida não leva o véu por cima, senão sairia diferente da escolhida.
  if (p.corFundo) variaveis['--opacidade-veu'] = '0%';
  for (const [nome, valor] of Object.entries(variaveis)) raiz.style.setProperty(nome, valor);

  const corBarra = getComputedStyle(raiz).getPropertyValue('--cor-fundo').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', corBarra);
}
