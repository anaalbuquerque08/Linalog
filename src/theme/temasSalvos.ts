// O que um tema guarda quando a pessoa salva os ajustes "nele mesmo". Nomes, frases e ordem dos cartões ficam de fora.
import type { Preferencias } from './preferencias';

const CHAVES = [
  'visual', 'tema', 'fundo', 'corDestaque', 'corBarra', 'corTexto', 'corTextoLateral', 'corTextoBanner', 'corIcones', 'coresIcones',
  'corCartao', 'corFundo', 'opacidadeCartao', 'opacidadePainel', 'opacidadeVeu', 'desfoqueVidro', 'desfoqueFundo', 'contorno',
  'moldura', 'raio', 'densidade', 'fonte', 'escalaLetra', 'iconesColoridos', 'estiloIcones', 'icones', 'artes', 'temaArte',
  'muralArte', 'fundoArte', 'bannerArte', 'fotoArte', 'cantinho',
] as const satisfies readonly (keyof Preferencias)[];

export const aparencia = (p: Preferencias): Partial<Preferencias> => Object.fromEntries(CHAVES.map((c) => [c, p[c]]));
export const mesmaAparencia = (a: Partial<Preferencias>, b: Partial<Preferencias>) => CHAVES.every((c) => JSON.stringify(a[c] ?? '') === JSON.stringify(b[c] ?? ''));
