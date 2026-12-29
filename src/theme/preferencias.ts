import type { NomeIcone } from '../components/Icone/catalogo';
import type { IdSecao } from '../app/secoes';

export const FONTES = {
  nunito: { rotulo: 'Nunito', familia: "'Nunito Variable'" },
  quicksand: { rotulo: 'Quicksand', familia: "'Quicksand Variable'" },
  lora: { rotulo: 'Lora', familia: "'Lora Variable'" },
  inter: { rotulo: 'Inter', familia: "'Inter Variable'" },
} as const;

export const DENSIDADES = {
  compacta: { rotulo: 'Compacta', valor: 0.8 },
  confortavel: { rotulo: 'Confortável', valor: 1 },
  espacosa: { rotulo: 'Espaçosa', valor: 1.2 },
} as const;

export const TEMAS = {
  auto: 'Automático',
  claro: 'Claro',
  escuro: 'Escuro',
} as const;

export const FUNDOS = {
  aurora: 'Aurora',
  poente: 'Poente',
  oceano: 'Oceano',
  floresta: 'Floresta',
  grafite: 'Grafite',
  liso: 'Liso',
} as const;

/** Combinações prontas de vidro; depois dá para ajustar cada controle. */
export const ESTILOS = {
  vidro: { rotulo: 'Vidro', valores: { opacidadePainel: 0.5, opacidadeCartao: 0.6, desfoqueVidro: 28, contorno: 0.5 } },
  cristal: { rotulo: 'Cristal', valores: { opacidadePainel: 0, opacidadeCartao: 0, desfoqueVidro: 12, contorno: 0.7 } },
  solido: { rotulo: 'Sólido', valores: { opacidadePainel: 1, opacidadeCartao: 1, desfoqueVidro: 0, contorno: 0.3 } },
} as const;

export const COMPANHEIROS = {
  gato: 'Dormindo',
  tricolor: 'Tricolor',
  foto: 'Minha imagem',
  nenhum: 'Nenhum',
} as const;

export const VISUAIS = {
  floresta: 'Floresta',
  vidro: 'Vidro',
} as const;

export interface Preferencias {
  visual: keyof typeof VISUAIS;
  /** Nome escrito na plaquinha do menu */
  tituloApp: string;
  /** Substitui o "Bom dia" quando preenchida */
  mensagem: string;
  corBarra: string;
  /** Cores de letra; vazio = automática */
  corTexto: string;
  corTextoLateral: string;
  corTextoBanner: string;
  cartoesOrdem: string[];
  cartoesOcultos: string[];
  tema: keyof typeof TEMAS;
  corDestaque: string;
  /** 0 (totalmente transparente) a 1 */
  opacidadeCartao: number;
  /** 0 a 1: painel que envolve o conteúdo no computador */
  opacidadePainel: number;
  /** 0 a 0.95: quanto o véu cobre o fundo */
  opacidadeVeu: number;
  /** px de desfoque atrás do vidro */
  desfoqueVidro: number;
  /** px de desfoque no próprio fundo */
  desfoqueFundo: number;
  /** px em volta do painel no computador */
  moldura: number;
  /** 0 a 1: força da linha em volta de painéis e cartões */
  contorno: number;
  fundo: keyof typeof FUNDOS;
  cantinho: boolean;
  companheiro: keyof typeof COMPANHEIROS;
  nomeCompanheiro: string;
  iconesColoridos: boolean;
  /** px */
  raio: number;
  densidade: keyof typeof DENSIDADES;
  fonte: keyof typeof FONTES;
  icones: Partial<Record<IdSecao, NomeIcone>>;
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  visual: 'floresta',
  tituloApp: 'Linalog',
  mensagem: '',
  corBarra: '#3f5a34',
  corTexto: '',
  corTextoLateral: '',
  corTextoBanner: '',
  cartoesOrdem: [],
  cartoesOcultos: [],
  tema: 'auto',
  corDestaque: '#c4704f',
  ...ESTILOS.vidro.valores,
  opacidadeVeu: 0.2,
  desfoqueFundo: 0,
  moldura: 10,
  fundo: 'aurora',
  cantinho: true,
  companheiro: 'gato',
  nomeCompanheiro: '',
  iconesColoridos: false,
  raio: 14,
  densidade: 'confortavel',
  fonte: 'inter',
  icones: {},
};
