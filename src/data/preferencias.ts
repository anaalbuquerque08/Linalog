import { ESTILOS_DE_TEMA } from '../theme/estilos.ts';
import { PREFERENCIAS_PADRAO, DENSIDADES, FONTES, TEMAS, FUNDOS, COMPANHEIROS, ACABAMENTOS, ESTILOS_DE_MOLDURA, VISUAIS, type Preferencias } from '../theme/preferencias';

// Cópia das preferências no aparelho, lida de forma síncrona antes da primeira pintura.
const CHAVE = 'linalog:local:preferencias';

const entre = (v: unknown, min: number, max: number, padrao: number) =>
  typeof v === 'number' && v >= min && v <= max ? v : padrao;

const texto = (v: unknown, max: number, padrao: string) => (typeof v === 'string' ? v.slice(0, max) : padrao);
const cor = (v: unknown, padrao: string) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : padrao);
// Só endereços das duas fontes de arte: o valor vai parar dentro de um url() do CSS.
const arteDeFora = (v: unknown) => (typeof v === 'string' && /^https:\/\/(image\.tmdb\.org|shared\.akamai\.steamstatic\.com)\/[\w./-]+$/.test(v) ? v : '');
/** Também vale uma imagem enviada, guardada como 'img:<id>'. */
const arteDoSlot = (v: unknown) => (typeof v === 'string' && /^img:[0-9a-f-]{36}$/.test(v) ? v : arteDeFora(v));
const lista = (v: unknown) => (Array.isArray(v) ? v.filter((i): i is string => typeof i === 'string') : []);

const opcao = <T extends object>(v: unknown, opcoes: T, padrao: keyof T): keyof T =>
  typeof v === 'string' && Object.hasOwn(opcoes, v) ? (v as keyof T) : padrao;

/** Descarta valores inválidos para que um dado corrompido não quebre o app. */
export function validar(dado: unknown): Preferencias {
  const p = (dado ?? {}) as Partial<Preferencias>;
  const d = PREFERENCIAS_PADRAO;
  return {
    molduraEstilo: opcao(p.molduraEstilo, ESTILOS_DE_MOLDURA, d.molduraEstilo),
    molduraAcabamento: opcao(p.molduraAcabamento, ACABAMENTOS, d.molduraAcabamento),
    molduraCor: cor(p.molduraCor, d.molduraCor) || d.molduraCor,
    molduraCor2: cor(p.molduraCor2, d.molduraCor2) || d.molduraCor2,
    molduraGrossura: entre(p.molduraGrossura, 2, 14, d.molduraGrossura),
    visual: opcao(p.visual, VISUAIS, d.visual),
    tituloApp: texto(p.tituloApp, 20, d.tituloApp),
    mensagem: texto(p.mensagem, 60, d.mensagem),
    corBarra: cor(p.corBarra, d.corBarra),
    corTexto: cor(p.corTexto, ''),
    corTextoLateral: cor(p.corTextoLateral, ''),
    corTextoBanner: cor(p.corTextoBanner, ''),
    cartoesOrdem: lista(p.cartoesOrdem),
    cartoesOcultos: lista(p.cartoesOcultos),
    tema: opcao(p.tema, TEMAS, d.tema),
    corDestaque: /^#[0-9a-f]{6}$/i.test(p.corDestaque ?? '') ? p.corDestaque! : d.corDestaque,
    opacidadeCartao: entre(p.opacidadeCartao, 0, 1, d.opacidadeCartao),
    opacidadePainel: entre(p.opacidadePainel, 0, 1, d.opacidadePainel),
    opacidadeVeu: entre(p.opacidadeVeu, 0, 0.95, d.opacidadeVeu),
    desfoqueVidro: entre(p.desfoqueVidro, 0, 60, d.desfoqueVidro),
    desfoqueFundo: entre(p.desfoqueFundo, 0, 60, d.desfoqueFundo),
    moldura: entre(p.moldura, 0, 32, d.moldura),
    contorno: entre(p.contorno, 0, 1, d.contorno),
    fundo: opcao(p.fundo, FUNDOS, d.fundo),
    cantinho: typeof p.cantinho === 'boolean' ? p.cantinho : d.cantinho,
    companheiro: opcao(p.companheiro, COMPANHEIROS, d.companheiro),
    nomeCompanheiro: typeof p.nomeCompanheiro === 'string' ? p.nomeCompanheiro.slice(0, 20) : d.nomeCompanheiro,
    iconesColoridos: typeof p.iconesColoridos === 'boolean' ? p.iconesColoridos : d.iconesColoridos,
    raio: entre(p.raio, 0, 32, d.raio),
    densidade: opcao(p.densidade, DENSIDADES, d.densidade),
    fonte: opcao(p.fonte, FONTES, d.fonte),
    corIcones: cor(p.corIcones, ''),
    coresIcones: Object.fromEntries(Object.entries(p.coresIcones ?? {}).filter(([, v]) => cor(v, '') !== '')),
    corCartao: cor(p.corCartao, ''),
    corFundo: cor(p.corFundo, ''),
    escalaLetra: entre(p.escalaLetra, 0.85, 1.25, d.escalaLetra),
    artes: lista(p.artes),
    temaArte: arteDeFora(p.temaArte),
    temaAtual: texto(p.temaAtual, 300, ''),
    muralArte: arteDoSlot(p.muralArte),
    fundoArte: arteDoSlot(p.fundoArte),
    bannerArte: arteDoSlot(p.bannerArte),
    fotoArte: arteDoSlot(p.fotoArte),
    estiloIcones: opcao(p.estiloIcones, ESTILOS_DE_TEMA, '' as never),
    icones: typeof p.icones === 'object' && p.icones ? p.icones : {},
    nomes: typeof p.nomes === 'object' && p.nomes ? p.nomes : {},
  };
}

export function lerCache(): Preferencias {
  try {
    return validar(JSON.parse(localStorage.getItem(CHAVE) ?? 'null'));
  } catch {
    return PREFERENCIAS_PADRAO;
  }
}

export function salvarCache(p: Preferencias): void {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(p));
  } catch (erro) {
    console.error('Não foi possível salvar as preferências', erro);
  }
}
