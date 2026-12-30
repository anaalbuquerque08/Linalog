import { comEstilo, type EstiloDeTema } from './estilos';
import { ESTILOS, PREFERENCIAS_PADRAO, type Preferencias } from './preferencias';

/** Fundos desenhados que vêm com os temas. Enquanto um deles está em uso, a imagem enviada fica guardada. */
export const FUNDOS_DE_TEMA: Preferencias['fundo'][] = ['estrelado', 'boreal', 'crepusculo', 'cafe', 'praia', 'sakura'];

/** O que um tema troca. Nomes, ícones escolhidos e a ordem dos cartões ficam como estão. */
const base: Partial<Preferencias> = {
  visual: 'vidro', corTexto: '', corTextoLateral: '', corTextoBanner: '', corIcones: '', corCartao: '', corFundo: '',
  ...ESTILOS.vidro.valores, opacidadeVeu: 0, desfoqueFundo: 0, artes: ['banner', 'mural'], temaArte: '', muralArte: '', fundoArte: '', bannerArte: '', fotoArte: '', coresIcones: {}, iconesColoridos: false, estiloIcones: '', fonte: PREFERENCIAS_PADRAO.fonte, raio: PREFERENCIAS_PADRAO.raio, cantinho: true,
};

/** Tema feito da arte de uma série, um filme ou um jogo da própria pessoa. */
export const temaDaArte = (temaArte: string, corDestaque: string, muralArte = '', estilo: EstiloDeTema = 'noite', claridade = 0.5): Partial<Preferencias> => ({
  ...base, ...comEstilo(estilo), tema: 'escuro', fundo: 'grafite', temaArte, muralArte, corDestaque, corIcones: corDestaque, corTextoBanner: '#ffffff', desfoqueFundo: 0,
  // Imagem clara pede véu e cartões mais fechados para a letra continuar legível.
  opacidadeCartao: Math.min(0.85, 0.55 + claridade * 0.35), opacidadeVeu: Math.min(0.75, 0.4 + claridade * 0.45),
});

export const TEMAS_PRONTOS: { nome: string; valores: Partial<Preferencias> }[] = [
  { nome: 'Noite estrelada', valores: { ...base, ...comEstilo('noite'), tema: 'escuro', fundo: 'estrelado', corDestaque: '#8ea2ff', corIcones: '#8ea2ff', opacidadeCartao: 0.55 } },
  { nome: 'Aurora boreal', valores: { ...base, ...comEstilo('natureza'), tema: 'escuro', fundo: 'boreal', corDestaque: '#4fd1a5', corIcones: '#4fd1a5', opacidadeCartao: 0.5 } },
  { nome: 'Pôr do sol', valores: { ...base, ...comEstilo('poente'), tema: 'escuro', fundo: 'crepusculo', corDestaque: '#ff8a5b', corIcones: '#ff8a5b', opacidadeCartao: 0.5 } },
  { nome: 'Café', valores: { ...base, ...comEstilo('cafe'), tema: 'claro', corTextoBanner: '#3b2416', fundo: 'cafe', corDestaque: '#9a6440', corIcones: '#9a6440', opacidadeCartao: 0.72 } },
  { nome: 'Praia', valores: { ...base, ...comEstilo('praia'), tema: 'claro', corTextoBanner: '#0b333c', fundo: 'praia', corDestaque: '#14808f', corIcones: '#14808f', opacidadeCartao: 0.68 } },
  { nome: 'Sakura', valores: { ...base, ...comEstilo('sakura'), tema: 'claro', corTextoBanner: '#5a2438', fundo: 'sakura', corDestaque: '#c4527c', corIcones: '#c4527c', opacidadeCartao: 0.68 } },
  {
    nome: 'Floresta',
    valores: {
      ...base, artes: [], visual: 'floresta', tema: 'auto', fundo: 'aurora', corDestaque: PREFERENCIAS_PADRAO.corDestaque,
      corBarra: PREFERENCIAS_PADRAO.corBarra, opacidadeVeu: PREFERENCIAS_PADRAO.opacidadeVeu,
    },
  },
];
