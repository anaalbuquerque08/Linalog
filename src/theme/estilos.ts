// Cada estilo junta uma letra e um conjunto de ícones que combinam, para os temas não ficarem iguais.
import type { IdSecao } from '../app/secoes';
import type { NomeIcone } from '../components/Icone/catalogo';
import type { Preferencias } from './preferencias';

// Na ordem das seções do menu.
const ORDEM: IdSecao[] = ['hoje', 'agenda', 'financas', 'habitos', 'trabalho', 'saude', 'midia', 'metas', 'diario', 'personalizar'];
const conjunto = (...icones: NomeIcone[]) => Object.fromEntries(ORDEM.map((s, i) => [s, icones[i]])) as Record<IdSecao, NomeIcone>;

export const ESTILOS_DE_TEMA = {
  noite: { fonte: 'raleway', icones: conjunto('lua', 'agenda', 'cofrinho', 'brilho', 'telescopio', 'saude', 'estrela', 'alvo', 'diario', 'orbita') },
  natureza: { fonte: 'montserrat', icones: conjunto('folha', 'agenda', 'cofrinho', 'flor', 'bussola', 'saude', 'filme', 'montanha', 'pena', 'paleta') },
  poente: { fonte: 'fraunces', icones: conjunto('sol', 'calendario', 'carteira', 'repetir', 'bussola', 'coracao', 'claquete', 'bandeira', 'pena', 'paleta') },
  cafe: { fonte: 'merriweather', icones: conjunto('cafe', 'calendario', 'carteira', 'lista', 'trabalho', 'maca', 'livro', 'alvo', 'pena', 'paleta') },
  praia: { fonte: 'josefin', icones: conjunto('palmeira', 'calendario', 'cofrinho', 'ondas', 'trabalho', 'saude', 'fone', 'ancora', 'concha', 'paleta') },
  sakura: { fonte: 'cormorant', icones: conjunto('flor', 'agenda', 'cofrinho', 'coracao', 'pena', 'saude', 'filme', 'brilho', 'diario', 'cereja') },
  futuro: { fonte: 'exo', icones: conjunto('foguete', 'agenda', 'cartao', 'energia', 'chip', 'saude', 'robo', 'alvo', 'celular', 'orbita') },
  fantasia: { fonte: 'cinzel', icones: conjunto('castelo', 'pergaminho', 'joia', 'espadas', 'coroa', 'saude', 'varinha', 'trofeu', 'pena', 'paleta') },
  sombrio: { fonte: 'merriweather', icones: conjunto('fantasma', 'calendario', 'carteira', 'digital', 'lupa', 'saude', 'claquete', 'alvo', 'caveira', 'lua') },
  fofo: { fonte: 'outfit', icones: conjunto('gato', 'agenda', 'cofrinho', 'doce', 'pet', 'coracao', 'pipoca', 'presente', 'diario', 'paleta') },
  pixel: { fonte: 'outfit', icones: conjunto('controle', 'agenda', 'cofrinho', 'repetir', 'trabalho', 'saude', 'jogo', 'trofeu', 'diario', 'paleta') },
} satisfies Record<string, { fonte: Preferencias['fonte']; icones: Record<IdSecao, NomeIcone> }>;

export type EstiloDeTema = keyof typeof ESTILOS_DE_TEMA;

/** A letra e os ícones de um estilo, do jeito que as preferências guardam. */
export const comEstilo = (estiloIcones: EstiloDeTema): Partial<Preferencias> => ({ fonte: ESTILOS_DE_TEMA[estiloIcones].fonte, estiloIcones });

// A primeira pista que bater vale; do mais marcante para o mais geral.
const PISTAS: [RegExp, EstiloDeTema][] = [
  [/cyberpunk|ficção científica|starfield|mass effect|star wars|star trek|espacial/i, 'futuro'],
  [/terror|horror|crime|mistério|suspense|policial|thriller/i, 'sombrio'],
  [/comédia|comedy|animação|animation|família|family|kids|infantil/i, 'fofo'],
  [/fantas|rpg|aventura|adventure|witcher|hogwarts/i, 'fantasia'],
  [/sci-fi/i, 'futuro'],
  [/indie|casual|plataforma|simulação|stardew/i, 'pixel'],
  [/romance|drama/i, 'poente'],
];

/** O estilo que combina com o nome e os gêneros de uma série, um filme ou um jogo. */
export const estiloDe = (...textos: (string | undefined)[]): EstiloDeTema =>
  PISTAS.find(([pista]) => pista.test(textos.filter(Boolean).join(' ')))?.[1] ?? 'noite';
