// Como a estante da pessoa é desenhada.
import { obter, salvar } from '../../data/armazem';
import type { Livro } from '../../data/livrosModelo';

export const MOVEIS = { vidro: 'Do app', madeira: 'Madeira', clara: 'Madeira clara', escura: 'Madeira escura', branca: 'Branca', preta: 'Preta' } as const;
export const PALETAS = { capa: 'Da capa', neutras: 'Do app', variadas: 'Coloridas', pastel: 'Pastel', uma: 'Uma cor só' } as const;
export const LETRAS = { reta: 'Reta', serifa: 'Com serifa', manuscrita: 'Manuscrita' } as const;
export const TAMANHOS = { p: 'Pequenos', m: 'Médios', g: 'Grandes' } as const;

export interface EstanteVisual {
  movel: keyof typeof MOVEIS;
  paleta: keyof typeof PALETAS;
  cor: string;
  letra: keyof typeof LETRAS;
  tamanho: keyof typeof TAMANHOS;
  autor: boolean;
}

const PADRAO: EstanteVisual = { movel: 'vidro', paleta: 'capa', cor: '#7c2d12', letra: 'reta', tamanho: 'm', autor: false };
export const lerVisual = (): EstanteVisual => ({ ...PADRAO, ...obter<Partial<EstanteVisual>>('config', 'estanteVisual') });
export const mudarVisual = (m: Partial<EstanteVisual>) => void salvar('config', 'estanteVisual', { ...lerVisual(), ...m });

/** A cor da lombada: a do livro, se escolhida; senão, a do estilo (o mesmo livro tem sempre a mesma). */
export function corDaLombada(livro: Livro, v: EstanteVisual, n: number, daCapa?: string): string {
  if (livro.lombada) return livro.lombada;
  if (v.paleta === 'capa' && daCapa) return daCapa;
  if (v.paleta === 'uma') return v.cor;
  if (v.paleta === 'pastel') return `hsl(${n % 360} 55% 76%)`;
  // Tons da própria cor de destaque do app, para a estante acompanhar o tema.
  if (v.paleta === 'neutras' || v.paleta === 'capa') return `color-mix(in srgb, var(--cor-destaque) ${18 + (n % 4) * 12}%, var(--cor-superficie))`;
  return `hsl(${n % 360} 42% ${28 + (n % 4) * 4}%)`;
}

/** Em cor clara, a letra da lombada é escura. */
export function letraSobre(cor: string, paleta: EstanteVisual['paleta']): string {
  if (cor.startsWith('#')) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
    return r! * 0.3 + g! * 0.6 + b! * 0.1 > 160 ? '#1c1917' : '#ffffff';
  }
  return paleta === 'pastel' ? '#1c1917' : paleta === 'neutras' || paleta === 'capa' ? 'var(--cor-texto)' : '#ffffff';
}
