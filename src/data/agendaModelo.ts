/** Grupos da legenda: cada compromisso ganha a cor do primeiro grupo que combina com ele. */
export interface Categoria {
  id: string;
  nome: string;
  cor: string;
  /** Palavras, separadas por vírgula, procuradas no título e no nome da agenda */
  palavras: string;
  oculta?: boolean;
  /** Desenho no lugar da bolinha */
  simbolo?: Simbolo;
}

export type Simbolo = '' | 'cifrao' | 'cartao' | 'bolo' | 'presente' | 'coracao' | 'estrela';

export const OUTROS = 'outros';

export const CATEGORIAS_PADRAO: Categoria[] = [
  { id: 'feriados', nome: 'Feriados', cor: '#8a8a8a', palavras: 'feriado, holiday' },
  { id: 'pagamentos', nome: 'Dia de pagamento', cor: '#3f9b57', palavras: 'pagamento, salário', simbolo: 'cifrao' },
  { id: 'cartoes', nome: 'Cartões', cor: '#c99a1e', palavras: 'cartão, fatura, nubank, inter, itaú, bradesco, santander, c6', simbolo: 'cartao' },
  { id: 'contas', nome: 'Contas e assinaturas', cor: '#b8703f', palavras: '', simbolo: 'cifrao' },
  { id: 'aniversarios', nome: 'Aniversários', cor: '#d0659a', palavras: 'aniversário, niver, birthday', simbolo: 'bolo' },
  { id: 'saude', nome: 'Saúde', cor: '#3f86c9', palavras: 'médico, consulta, dentista, exame, terapia' },
  { id: 'mandinga', nome: 'Mandinga', cor: '#1f9e98', palavras: 'mandinga' },
  { id: 'ba', nome: 'BA', cor: '#3b4cb8', palavras: 'ba, ba global' },
  { id: 'trabalho', nome: 'Trabalho', cor: '#8a63c9', palavras: 'trabalho, reunião' },
  { id: OUTROS, nome: 'Outros', cor: '#c4714d', palavras: '' },
];

// Sem acentos e em minúsculas, para "Cartao" e "cartão" serem a mesma coisa.
const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** A palavra precisa começar um pedaço do texto: "inter" não combina com "winter". */
const tem = (texto: string, palavra: string) =>
  new RegExp(`(^|[^a-z0-9])${palavra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${palavra.length <= 3 ? '(?![a-z0-9])' : ''}`).test(texto);

export function categoriaDe(e: { titulo: string; agenda: string; categoria?: string }, categorias: Categoria[]): Categoria {
  const escolhida = categorias.find((c) => c.id === e.categoria);
  if (escolhida) return escolhida;
  const texto = simples(`${e.titulo} | ${e.agenda}`);
  return categorias.find((c) => c.palavras.split(',').map((p) => simples(p.trim())).some((p) => p && tem(texto, p)))
    ?? categorias.find((c) => c.id === OUTROS)!;
}

export type Especial = 'natal' | 'anonovo' | 'halloween' | 'carnaval' | 'pascoa' | 'junina';

/** Datas do ano com desenho e cor próprios, reconhecidas pelo nome (palavra inteira). */
const ESPECIAIS: { id: Especial; cor: string; nomes: RegExp }[] = [
  { id: 'natal', cor: '#2f8f5b', nomes: /\b(natal|christmas)\b/ },
  { id: 'anonovo', cor: '#c99a1e', nomes: /\b(ano[ -]novo|reveillon|confraternizacao universal)\b/ },
  { id: 'halloween', cor: '#e2711d', nomes: /\b(halloween|dia das bruxas)\b/ },
  { id: 'carnaval', cor: '#8a63c9', nomes: /\bcarnaval\b/ },
  { id: 'pascoa', cor: '#d0659a', nomes: /\bpascoa\b/ },
  { id: 'junina', cor: '#d9622b', nomes: /\b(sao joao|festa junina)\b/ },
];

export function especialDe(titulo: string) {
  const texto = titulo.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  return ESPECIAIS.find((e) => e.nomes.test(texto));
}
