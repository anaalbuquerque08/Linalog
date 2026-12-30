import type { NomeIcone } from '../components/Icone/catalogo';
import type { IdSecao } from '../app/secoes';

export const FONTES = {
  nunito: { rotulo: 'Nunito', familia: "'Nunito Variable'" },
  quicksand: { rotulo: 'Quicksand', familia: "'Quicksand Variable'" },
  lora: { rotulo: 'Lora', familia: "'Lora Variable'" },
  inter: { rotulo: 'Inter', familia: "'Inter Variable'" },
  fraunces: { rotulo: 'Fraunces', familia: "'Fraunces Variable'" },
  cormorant: { rotulo: 'Cormorant', familia: "'Cormorant Garamond Variable'" },
  raleway: { rotulo: 'Raleway', familia: "'Raleway Variable'" },
  josefin: { rotulo: 'Josefin', familia: "'Josefin Sans Variable'" },
  outfit: { rotulo: 'Outfit', familia: "'Outfit Variable'" },
  exo: { rotulo: 'Exo', familia: "'Exo 2 Variable'" },
  playfair: { rotulo: 'Playfair', familia: "'Playfair Display Variable'" },
  merriweather: { rotulo: 'Merriweather', familia: "'Merriweather Variable'" },
  montserrat: { rotulo: 'Montserrat', familia: "'Montserrat Variable'" },
  dancing: { rotulo: 'Dancing', familia: "'Dancing Script Variable'" },
  cinzel: { rotulo: 'Cinzel', familia: "'Cinzel Variable'" },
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
  estrelado: 'Estrelado',
  boreal: 'Boreal',
  crepusculo: 'Pôr do sol',
  cafe: 'Café',
  praia: 'Praia',
  sakura: 'Sakura',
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

export const ESTILOS_DE_MOLDURA = {
  nenhuma: { rotulo: 'Sem moldura' }, lisa: { rotulo: 'Lisa' }, degrade: { rotulo: 'Degradê' },
  dupla: { rotulo: 'Dupla' }, tracejada: { rotulo: 'Tracejada' }, imagem: { rotulo: 'Imagem minha' },
};
export const ACABAMENTOS = { opaca: { rotulo: 'Opaca' }, brilhante: { rotulo: 'Brilhante' } };

export interface Preferencias {
  /** Moldura da foto de perfil. */
  molduraEstilo: keyof typeof ESTILOS_DE_MOLDURA;
  molduraAcabamento: keyof typeof ACABAMENTOS;
  molduraCor: string;
  molduraCor2: string;
  /** px */
  molduraGrossura: number;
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
  /** Cor de todos os ícones e, por seção, de um só; vazio = a do tema. */
  corIcones: string;
  coresIcones: Partial<Record<IdSecao, string>>;
  /** Cor do fundo dos cartões; vazio = a do tema. */
  corCartao: string;
  /** Fundo de uma cor só, no lugar do degradê e da imagem; vazio = desligado. */
  corFundo: string;
  /** Tamanho da letra: 1 é o normal. */
  escalaLetra: number;
  /** Imagens ('banner', 'mural') que mostram o desenho do tema pronto. */
  artes: string[];
  /** Arte de uma série, filme ou jogo no fundo, no banner e no mural; vazio = nenhuma. */
  temaArte: string;
  /** Qual tema pronto está em uso (nome ou endereço da arte), para salvar os ajustes nele. */
  temaAtual: string;
  /** Outra arte só para o mural; vazio = a mesma do tema. */
  muralArte: string;
  /** Imagens escolhidas para o fundo e o banner do tema; vazio = a arte dele. */
  fundoArte: string;
  bannerArte: string;
  /** Foto de perfil só deste tema (vale com 'foto' em artes); vazio = a foto da pessoa. */
  fotoArte: string;
  /** px */
  raio: number;
  densidade: keyof typeof DENSIDADES;
  fonte: keyof typeof FONTES;
  icones: Partial<Record<IdSecao, NomeIcone>>;
  /** Conjunto de ícones do tema (ver estilos.ts), por cima dos escolhidos; vazio = os da pessoa. */
  estiloIcones: string;
  /** Nome que a pessoa deu a cada seção; vazio = o original. */
  nomes: Partial<Record<IdSecao, string>>;
}

export const PREFERENCIAS_PADRAO: Preferencias = {
  molduraEstilo: 'nenhuma',
  molduraAcabamento: 'opaca',
  molduraCor: '#c9a227',
  molduraCor2: '#f472b6',
  molduraGrossura: 5,
  visual: 'vidro',
  tituloApp: 'Linalog',
  mensagem: '',
  corBarra: '#3a3632',
  corTexto: '',
  corTextoLateral: '',
  corTextoBanner: '',
  cartoesOrdem: [],
  cartoesOcultos: [],
  tema: 'auto',
  // De fábrica é neutro; as cores ficam para os temas que a pessoa escolher.
  corDestaque: '#6d645b',
  ...ESTILOS.vidro.valores,
  opacidadeVeu: 0.2,
  desfoqueFundo: 0,
  moldura: 10,
  fundo: 'grafite',
  cantinho: true,
  companheiro: 'gato',
  nomeCompanheiro: '',
  iconesColoridos: false,
  corIcones: '',
  coresIcones: {},
  corCartao: '',
  corFundo: '',
  escalaLetra: 1,
  artes: [],
  temaArte: '',
  temaAtual: '',
  muralArte: '',
  fundoArte: '',
  bannerArte: '',
  fotoArte: '',
  raio: 14,
  densidade: 'confortavel',
  fonte: 'inter',
  icones: {},
  estiloIcones: '',
  nomes: {},
};
