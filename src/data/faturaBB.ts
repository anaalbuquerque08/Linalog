// Entende as linhas de uma fatura do Banco do Brasil (Ourocard).
import { lerComSinal } from './financasModelo.ts';

export interface ItemDaFatura {
  /** AAAA-MM-DD da compra */
  data: string;
  /** Como o banco escreveu; serve para lembrar o que a pessoa escolheu da outra vez. */
  origem: string;
  /** Sem a marca de parcela. */
  nome: string;
  valor: number;
  parcela?: { numero: number; de: number };
  /** Compra devolvida na mesma fatura: se anula. */
  estornada?: boolean;
}

export interface FaturaLida {
  /** AAAA-MM-DD */
  vence?: string;
  fechada?: string;
  /** Dia em que fecha a próxima. */
  proximoFechamento?: number;
  total?: number;
  itens: ItemDaFatura[];
}

const iso = (br: string) => br.split('/').reverse().join('-');
// Palavras que sozinhas não dizem qual é a loja, e siglas de maquininha.
const COMUNS = new Set(['loja', 'lojas', 'super', 'supermercado', 'mercado', 'posto', 'drogaria', 'farmacia', 'restaurante', 'padaria', 'google', 'mp', 'ebn', 'dl', 'pag', 'pg']);
const MAQUININHA = /^(mp|ebn|dl|pag|pg)\s*\*/i;

/**
 * O que identifica a loja entre uma fatura e outra: a primeira palavra que diz algo,
 * sem parcela, cidade ou número de terminal.
 */
export function chaveDaLoja(origem: string): string {
  const palavras = origem
    .replace(/\b(parc|antec)\s*\d+\/\d+-?/gi, ' ')
    .replace(MAQUININHA, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p, i, todas) => p && !/^\d{4,}$/.test(p) && p !== todas[i - 1]);
  const fim = palavras.findIndex((p) => !COMUNS.has(p) && p.length >= 4);
  return palavras.slice(0, fim < 0 ? 2 : fim + 1).join(' ');
}

// data · descrição · país (às vezes não vem) · valor
const LINHA = /^(\d{2})\/(\d{2})\s+(.+?)(?:\s+[A-Z]{2})?\s+R\$\s*(-?[\d.]+,\d{2})$/;

export function lerFaturaBB(linhas: string[]): FaturaLida {
  const achar = (re: RegExp) => linhas.map((l) => re.exec(l)).find(Boolean)?.[1];
  const fechada = achar(/Fatura fechada em\s+(\d{2}\/\d{2}\/\d{4})/);
  const depois = linhas.findIndex((l) => /^Vencimento\b/.test(l));
  const vence = depois < 0 ? undefined : linhas.slice(depois).map((l) => /(\d{2}\/\d{2}\/\d{4})/.exec(l)?.[1]).find(Boolean);
  const proximo = achar(/Fechamento da pr[óo]xima fatura\s+(\d{2})\/\d{2}\/\d{4}/);
  const total = achar(/Total da Fatura\s+R\$\s*([\d.]+,\d{2})/);
  const base = iso(fechada ?? vence ?? '01/01/2000');

  const itens: ItemDaFatura[] = [];
  const estornos: { loja: string; valor: number }[] = [];
  for (const linha of linhas) {
    const m = LINHA.exec(linha.trim());
    if (!m) continue;
    const [, dia, mes, texto, bruto] = m;
    const origem = texto.replace(/\s+/g, ' ').trim();
    const valor = lerComSinal(bruto);
    if (/^(PGTO|PAGAMENTO)/i.test(origem)) continue;
    if (valor < 0) {
      estornos.push({ loja: chaveDaLoja(origem), valor: -valor });
      continue;
    }
    // Compra de um mês depois do fechamento é do ano anterior.
    const ano = Number(base.slice(0, 4)) - (mes > base.slice(5, 7) ? 1 : 0);
    const p = /\bPARC\s*(\d{2})\/(\d{2})/.exec(origem);
    itens.push({
      data: `${ano}-${mes}-${dia}`,
      origem,
      nome: origem.replace(/\bPARC\s*\d{2}\/\d{2}/, '').replace(/\s+/g, ' ').trim(),
      valor,
      parcela: p ? { numero: Number(p[1]), de: Number(p[2]) } : undefined,
    });
  }
  for (const e of estornos) {
    const par = itens.find((i) => !i.estornada && i.valor === e.valor && chaveDaLoja(i.origem) === e.loja);
    if (par) par.estornada = true;
  }

  return { vence: vence && iso(vence), fechada: fechada && iso(fechada), proximoFechamento: proximo ? Number(proximo) : undefined, total: total ? lerComSinal(total) : undefined, itens };
}

/** A área que costuma combinar com o nome da loja. */
export function palpiteDeArea(origem: string): string | undefined {
  // Do mais específico para o mais geral: a primeira que bate vale.
  const pistas: [RegExp, string][] = [
    [/\biof\b/, 'juros'], [/consorcio|\bdisal\b/, 'transporte'], [/rede ?mix/, 'mercado'],
    [/99\*|uber|posto|combust|\bestac|\bmetro\b|onibus/, 'transporte'], [/atakad|atacad|supermerc|mercadinho|hortifr|\bmercado\b(?! ?(livre|pago))/, 'mercado'],
    [/odonto|farma|drogaria|drogasil|ultrapopular|clinica|medic|dentista|academia|smart ?fit|wellhub/, 'saude'],
    [/google|anthropic|claude|chat ?gpt|netflix|spotify|amazon ?prime|prime ?video|disney|hbo|\bmax\b|paramount|globoplay|icloud|youtube|assinatura/, 'assinaturas'],
    [/kabum|pichau|terabyte|logitech|redragon|gamer|eletronic|informatica|teclado|\bmouse\b|monitor|headset|\bfone\b|\bssd\b|notebook|celular|carregador|\bsetup\b|apple store|samsung/, 'tecnologia'],
    [/\bunhas?\b|manicure|esmalt|cabelo|cabeleireir|\bsalao\b|barbear|boticario|natura\b|sephora|maquiagem|cosmet|sobrancelha|estetica|perfum|skin ?care/, 'beleza'],
    [/renner|riachuelo|youcom|\bc&a\b|\bzara\b|hering|marisa|shein|roupa|vestido|blusa|calca|\btenis\b|sapato|arezzo|centauro|\bnike\b|adidas/, 'roupas'],
    [/petshop|pet ?shop|petz|cobasi|veterin|\bracao\b/, 'pet'], [/latam|airbnb|booking|\bhotel\b|pousada|decolar|passagem/, 'viagem'],
    [/\bcurso\b|faculdade|udemy|alura|escola|livraria|papelaria/, 'estudo'], [/cinema|cinemark|ingresso|steam|playstation|xbox|nintendo|\bshow\b|teatro/, 'lazer'],
    [/aluguel|condominio|energia|\bluz\b|\benel\b|saneamento|embasa|conta de agua|internet|leroy|tok ?stok|moveis/, 'casa'],
    [/restaur|lanch|pizza|burger|ifood|subway|acai|empada|brigadeiro|padaria|cafeteria|sorvete|\bagua\b|\bsuco\b|refri|bebida|cerveja|chopp|vinho/, 'comida'],
    [/mercado ?livre|shopee|tiktok|amazon|aliexpress|temu|lojas/, 'compras'],
  ];
  const limpa = simplificar(origem);
  return pistas.find(([re]) => re.test(limpa))?.[1];
}

const simplificar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Como a área pode se chamar na lista de cada pessoa. */
const APELIDOS: Record<string, string[]> = { comida: ['comida', 'alimenta'], roupas: ['roupa', 'vestu'], tecnologia: ['setup', 'tecnolog', 'eletron'] };

/** A área cadastrada que corresponde ao palpite, pelo código ou pelo começo do nome. */
export function areaDaLoja(origem: string, areas: { id: string; dados: { nome: string } }[]): string | undefined {
  const palpite = palpiteDeArea(origem);
  if (!palpite) return;
  const nomes = APELIDOS[palpite] ?? [palpite.slice(0, 6)];
  return areas.find((a) => a.id === palpite || nomes.some((n) => simplificar(a.dados.nome).startsWith(n)))?.id;
}

/** O nome do extrato sem os códigos da maquininha. */
export function nomeBonito(origem: string): string {
  if (/uber/i.test(origem)) return 'Uber';
  if (/\bestac/i.test(origem)) return 'Estacionamento';
  const limpo = origem
    .replace(MAQUININHA, '')
    .replace(/^\d+\s*-\s*/, '')
    .replace(/\s+-\s+[A-Z]{2,4}$/, '')
    .trim();
  // Só mexe nas maiúsculas quando o nome veio todo gritado.
  return limpo === limpo.toUpperCase() ? limpo.toLowerCase().replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase()) : limpo || origem;
}

/** Em que mês a compra no crédito é cobrada, pelo dia em que o cartão fecha e vence. */
export function mesDaCobranca(data: string, fecha: number, vence: number): string {
  const d = new Date(Number(data.slice(0, 4)), Number(data.slice(5, 7)) - 1 + (Number(data.slice(8)) > fecha ? 1 : 0) + (vence <= fecha ? 1 : 0), 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
