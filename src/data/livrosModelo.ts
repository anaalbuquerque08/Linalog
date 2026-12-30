// Livros: o modelo, as contas e a leitura do arquivo exportado do Skoob (CSV no formato do Goodreads).

export const SITUACOES_LIVRO = { lendo: 'Lendo', quero: 'Quero ler', lido: 'Lidos', relendo: 'Relendo', abandonado: 'Abandonados', nenhum: 'Sem marcar' } as const;
export type SituacaoLivro = keyof typeof SITUACOES_LIVRO;

export const FORMATOS = ['Físico', 'Kindle', 'E-book', 'PDF', 'Online', 'Audiobook', 'Emprestado'] as const;
export const HUMORES = ['😍', '😄', '🙂', '😐', '🤯', '😢', '😡', '😴'] as const;

/** Um "onde estou" no meio da leitura; a resenha é outra coisa. */
export interface Atualizacao {
  id: string;
  /** 'AAAA-MM-DD' */
  data: string;
  pagina?: number;
  porcento: number;
  humor?: string;
  texto?: string;
}

export const ORIGENS = ['Comprei', 'Ganhei de presente', 'Achei'] as const;

/** Onde fica o que não está em casa nem no Kindle. */
export const FORA = { foi: 'Não tenho mais', outro: 'Li de outra pessoa' } as const;
export type Fora = keyof typeof FORA;

export interface Livro {
  titulo: string;
  autor?: string;
  isbn?: string;
  /** Endereço da internet ou imagem enviada (data:). */
  capa?: string;
  editora?: string;
  ano?: string;
  paginas?: number;
  paginaAtual?: number;
  /** 'AAAA-MM-DD' em que parou na página atual. */
  paradoEm?: string;
  atualizacoes?: Atualizacao[];
  /** Preenchido quando a pessoa anotou onde parou em % (e não em página). */
  porcento?: number;
  /** Para quem está emprestado (id de uma pessoa; vazio enquanto não escolheu) e desde quando. */
  emprestimo?: { para: string; desde?: string };
  generos?: string[];
  /** Quer comprar; está na meta de leitura. */
  desejado?: boolean;
  meta?: string;
  /** Como o livro chegou: ver ORIGENS. Se foi presente, de quem (id de uma pessoa). */
  origem?: string;
  presenteDe?: string;
  /** Lugar na ordem arrumada à mão. */
  ordem?: number;
  /** Etiquetas criadas pela própria pessoa. */
  tags?: string[];
  /** Como tem ou leu: ver FORMATOS. */
  formatos?: string[];
  /** Prateleira da estante de casa e o lugar nela. */
  estante?: string;
  posicao?: number;
  /** Cor da lombada escolhida à mão; sem ela, vale o estilo da estante. */
  lombada?: string;
  situacao: SituacaoLivro;
  /** Uma por vez que terminou: 'AAAA-MM-DD' ou '' sem data. */
  lidas: string[];
  nota?: number;
  resenha?: string;
  resenhaTitulo?: string;
  /** 'AAAA-MM-DD' em que a resenha foi escrita. */
  resenhaEm?: string;
  inicioEm?: string;
  sinopse?: string;
  favorito?: boolean;
  /** Tem o livro em casa. */
  tenho?: boolean;
  /** Sem o exemplar: ver FORA. */
  fora?: Fora;
  criada: string;
  mexida: number;
}

/** Linhas e campos de um CSV, com aspas, quebras de linha dentro do campo e "," ou ";". */
export function lerCsv(texto: string): string[][] {
  const limpo = texto.replace(/^\uFEFF/, '');
  const cabeca = limpo.slice(0, limpo.indexOf('\n') + 1 || limpo.length);
  const separador = cabeca.split(';').length > cabeca.split(',').length ? ';' : ',';
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = '';
  let aspas = false;
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i];
    if (aspas) {
      if (c !== '"') campo += c;
      else if (limpo[i + 1] === '"') { campo += '"'; i++; }
      else aspas = false;
    } else if (c === '"') aspas = true;
    else if (c === separador) { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || linha.length) linhas.push([...linha, campo]);
  return linhas.filter((l) => l.some((v) => v.trim()));
}

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const COLUNAS = {
  titulo: ['title', 'titulo'],
  autor: ['author', 'autor'],
  isbn: ['isbn13', 'isbn'],
  nota: ['my rating', 'nota', 'avaliacao', 'minha nota'],
  editora: ['publisher', 'editora'],
  paginas: ['number of pages', 'paginas'],
  ano: ['original publication year', 'year published', 'ano'],
  lidoEm: ['date read', 'data de leitura', 'lido em'],
  entrou: ['date added', 'adicionado em'],
  estante: ['exclusive shelf', 'status', 'situacao', 'estante'],
  estantes: ['bookshelves', 'estantes'],
  resenha: ['my review', 'resenha', 'minha resenha'],
};

function situacaoDe(estante: string, outras: string, temData: boolean): SituacaoLivro {
  const e = simples(estante || (/abandon/.test(outras) ? 'abandonado' : /desejad/.test(outras) ? 'quero' : ''));
  if (/abandon|did-not-finish|dnf/.test(e)) return 'abandonado';
  if (/relendo|re-?reading/.test(e)) return 'relendo';
  if (/current|^lendo|reading$/.test(e)) return 'lendo';
  if (/to-read|quero|vou ler|desejado/.test(e)) return 'quero';
  if (/^read$|^lido/.test(e)) return 'lido';
  return temData ? 'lido' : 'nenhum';
}

/** 'AAAA/MM/DD' ou 'DD/MM/AAAA' → 'AAAA-MM-DD'. */
function dataDe(t: string): string {
  const iso = /(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(t);
  const br = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t);
  const [ano, mes, dia] = iso ? [iso[1], iso[2], iso[3]] : br ? [br[3], br[2], br[1]] : [];
  return ano ? `${ano}-${mes!.padStart(2, '0')}-${dia!.padStart(2, '0')}` : '';
}

export function livrosDoCsv(texto: string, hoje: string): Livro[] {
  const [cabeca, ...linhas] = lerCsv(texto);
  const nomes = (cabeca ?? []).map(simples);
  const onde = (campo: keyof typeof COLUNAS) => COLUNAS[campo].map((n) => nomes.indexOf(n)).filter((i) => i >= 0);
  if (!onde('titulo').length) throw new Error('Não achei a coluna de título. O arquivo precisa ser o CSV exportado.');

  return linhas.flatMap((l) => {
    // A primeira coluna preenchida entre as possíveis.
    const ler = (campo: keyof typeof COLUNAS) => onde(campo).map((i) => (l[i] ?? '').trim()).find(Boolean) ?? '';
    // A extensão deixa alguns sinais como "\u0026" escritos no texto.
    const titulo = ler('titulo').replace(/\\u([0-9a-f]{4})/gi, (_, c) => String.fromCharCode(parseInt(c, 16)));
    if (!titulo) return [];
    const lidoEm = dataDe(ler('lidoEm'));
    const outras = simples(ler('estantes'));
    const situacao = situacaoDe(ler('estante'), outras, Boolean(lidoEm));
    const isbn = onde('isbn').map((i) => (l[i] ?? '').replace(/[^0-9Xx]/g, '')).find((n) => n.length === 10 || n.length === 13);
    let resenha = ler('resenha').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim();
    let nota = Number(ler('nota').replace(',', '.'));
    // A meia estrela vem escrita no lugar da resenha.
    const meia = /Nota original no Skoob:\s*([\d,.]+)\s*\/\s*5\.?/i.exec(resenha);
    if (meia) {
      nota = Number(meia[1]!.replace(',', '.'));
      resenha = resenha.replace(meia[0], '').trim();
    }
    // Livro não lido vem com 3 estrelas por padrão: não é uma nota de verdade.
    if (situacao !== 'lido' && nota === 3) nota = 0;
    const livro: Livro = {
      titulo, situacao,
      lidas: situacao === 'lido' ? [lidoEm] : [],
      criada: dataDe(ler('entrou')) || hoje,
      mexida: 0,
      ...(ler('autor') && { autor: ler('autor') }),
      ...(isbn && { isbn }),
      ...(ler('editora') && { editora: ler('editora') }),
      ...(ler('ano') && { ano: ler('ano') }),
      ...(Number(ler('paginas')) > 0 && { paginas: Number(ler('paginas')) }),
      ...(nota > 0 && { nota: Math.min(5, nota) }),
      ...(resenha && { resenha }),
      ...(/favorit/.test(outras) && { favorito: true }),
      ...(/tenho/.test(outras) && { tenho: true }),
      ...(/desejad/.test(outras) && { desejado: true }),
    };
    return [livro];
  });
}

export const chaveDoLivro = (l: Pick<Livro, 'titulo' | 'autor'>) => `${simples(l.titulo)}|${simples(l.autor ?? '')}`;

/** Junta o importado ao que já existe: nada escrito no app é trocado, só se completa o que falta. */
export function juntarLivros(atuais: { id: string; dados: Livro }[], novos: Livro[]) {
  const porIsbn = new Map(atuais.filter((a) => a.dados.isbn).map((a) => [a.dados.isbn!, a]));
  const porNome = new Map(atuais.map((a) => [chaveDoLivro(a.dados), a]));
  const criar: Livro[] = [];
  const completar: { id: string; dados: Livro }[] = [];
  for (const novo of novos) {
    const doNome = porNome.get(chaveDoLivro(novo));
    const achado = (novo.isbn ? porIsbn.get(novo.isbn) : undefined) ?? (doNome && (!novo.isbn || !doNome.dados.isbn) ? doNome : undefined);
    if (!achado) {
      criar.push(novo);
      porNome.set(chaveDoLivro(novo), { id: '', dados: novo });
      if (novo.isbn) porIsbn.set(novo.isbn, { id: '', dados: novo });
      continue;
    }
    const junto = { ...novo, ...achado.dados, lidas: achado.dados.lidas.length ? achado.dados.lidas : novo.lidas };
    if (achado.id && JSON.stringify(junto) !== JSON.stringify(achado.dados)) completar.push({ id: achado.id, dados: junto });
  }
  return { criar, completar };
}

/** A capa pelo ISBN, quando o livro não tem uma escolhida. */
export const capaDoLivro = (l: Pick<Livro, 'capa' | 'isbn'>) => l.capa ?? (l.isbn ? `https://covers.openlibrary.org/b/isbn/${l.isbn}-M.jpg?default=false` : undefined);

type Item = { dados: Livro };

/** As contas de um ano: os livros (da maior nota para a menor), páginas, autores, meses e pontas. */
export function recapDeLivros<T extends Item>(livros: T[], ano: string) {
  const meses = Array<number>(12).fill(0);
  const autores = new Map<string, number>();
  const datados: { item: T; dia: string }[] = [];
  let paginas = 0;
  const doAno = livros.filter((m) => {
    const datas = m.dados.lidas.filter((d) => d.startsWith(ano));
    if (!datas.length) return false;
    for (const d of datas) {
      if (d.length >= 7) meses[Number(d.slice(5, 7)) - 1]!++;
      if (d.length >= 10) datados.push({ item: m, dia: d });
    }
    paginas += datas.length * (m.dados.paginas ?? 0);
    const autor = m.dados.autor?.split(',')[0]?.trim();
    if (autor) autores.set(autor, (autores.get(autor) ?? 0) + 1);
    return true;
  }).sort((a, b) => (b.dados.nota ?? 0) - (a.dados.nota ?? 0) || Number(Boolean(b.dados.favorito)) - Number(Boolean(a.dados.favorito)));
  datados.sort((a, b) => a.dia.localeCompare(b.dia));
  return {
    doAno, meses, paginas,
    autores: [...autores].sort((a, b) => b[1] - a[1]),
    primeiro: datados[0],
    ultimo: datados.at(-1),
  };
}

/** O que aparece na tela Hoje: o que está sendo lido e foi mexido por último; sem nenhum, o último terminado. */
export function ultimaLeitura<T extends Item>(livros: T[]): T | undefined {
  const lendo = livros.filter((m) => estaLendo(m.dados)).sort((a, b) => b.dados.mexida - a.dados.mexida);
  const fim = (l: Livro) => [...l.lidas].sort().at(-1) ?? '';
  return lendo[0] ?? livros.filter((m) => fim(m.dados)).sort((a, b) => fim(b.dados).localeCompare(fim(a.dados)))[0];
}

/** Quanto do livro já foi, de 0 a 100. */
export function porcentoDe(l: Livro): number {
  if (l.situacao === 'lido') return 100;
  if (l.porcento !== undefined) return l.porcento;
  if (l.paginas && l.paginaAtual) return Math.min(100, Math.round((l.paginaAtual / l.paginas) * 100));
  return l.atualizacoes?.[0]?.porcento ?? 0;
}

/** Guarda as atualizações (mais nova primeiro) e põe o livro onde a mais nova diz. */
export function comAtualizacoes(l: Livro, lista: Atualizacao[]): Partial<Livro> {
  // No mesmo dia vale a que foi postada por último, que está antes na lista.
  const atualizacoes = [...lista].sort((a, b) => b.data.localeCompare(a.data));
  const ultima = atualizacoes[0];
  if (!ultima) return { atualizacoes };
  const pagina = ultima.pagina ?? (l.paginas ? Math.round((ultima.porcento / 100) * l.paginas) : undefined);
  // Anotada em %, continua em %.
  return { atualizacoes, paginaAtual: pagina, porcento: ultima.pagina === undefined ? ultima.porcento : undefined, paradoEm: ultima.data };
}

/** O lugar de quem não está em casa; o formato "Emprestado" conta como lido de outra pessoa. */
export function lugarFora(l: Livro): Fora | undefined {
  if (l.tenho) return undefined;
  return l.fora ?? (l.formatos?.includes('Emprestado') ? 'outro' : undefined);
}

/** O que muda no livro ao mandar para o Kindle ou para um dos lugares de FORA. */
export function irPara(l: Livro, destino: 'kindle' | Fora): Partial<Livro> {
  const saiDaEstante = { tenho: false, estante: undefined, posicao: undefined };
  const formatos = (l.formatos ?? []).filter((f) => f !== 'Kindle');
  // A versão digital não mexe no livro físico: quem tem os dois fica nos dois lugares.
  if (destino === 'kindle') return { fora: undefined, formatos: [...formatos, 'Kindle'] };
  // Lido de outra pessoa fica marcado como lido, sem data.
  const lido = destino === 'outro' && l.situacao === 'nenhum' ? { situacao: 'lido' as const, lidas: l.lidas.length ? l.lidas : [''] } : {};
  return { ...saiDaEstante, fora: destino, formatos, emprestimo: undefined, ...lido };
}

/** O que ainda dá para colocar: nem em estante, nem só no Kindle, nem fora de casa. */
export function paraColocar<T extends Item>(livros: T[], prateleiras: string[]): T[] {
  return livros.filter(({ dados }) => (dados.tenho ? !prateleiras.includes(dados.estante ?? '') : !dados.formatos?.includes('Kindle') && !lugarFora(dados)));
}

/** Os livros de uma prateleira, na ordem dela. Sem `id`: os da estante que ainda não têm lugar. */
export function naPrateleira<T extends Item & { id: string }>(livros: T[], prateleiras: string[], id?: string): T[] {
  return livros
    .filter((m) => m.dados.tenho && (id ? m.dados.estante === id : !prateleiras.includes(m.dados.estante ?? '')))
    .sort((a, b) => (a.dados.posicao ?? 1e9) - (b.dados.posicao ?? 1e9) || a.dados.titulo.localeCompare(b.dados.titulo, 'pt-BR'));
}

/** A nova ordem de uma prateleira ao soltar `movido` em cima de `alvo` (sem alvo: no fim). */
export function moverNaEstante(ids: string[], movido: string, alvo?: string): string[] {
  const de = ids.indexOf(movido);
  const para = alvo ? ids.indexOf(alvo) : -1;
  const nova = ids.filter((x) => x !== movido);
  // Vindo de antes, entra depois do alvo; senão, antes.
  nova.splice(para < 0 ? nova.length : de >= 0 && de < para ? nova.indexOf(alvo!) + 1 : nova.indexOf(alvo!), 0, movido);
  return nova;
}

export const estaLendo = (l: Pick<Livro, 'situacao'>) => l.situacao === 'lendo' || l.situacao === 'relendo';
export const foiRelido = (l: Pick<Livro, 'situacao' | 'lidas'>) => l.situacao === 'relendo' || l.lidas.length > 1;

/** O dia em que começou: o anotado ou, nos livros de antes, o da primeira atualização. */
export const comecouEm = (l: Pick<Livro, 'inicioEm' | 'atualizacoes'>): string | undefined =>
  l.inicioEm ?? l.atualizacoes?.map((a) => a.data).sort()[0];

/** O que muda ao escolher uma situação. */
export function mudarSituacaoLivro(l: Livro, situacao: SituacaoLivro, hoje: string): Partial<Livro> {
  // Reler começa do zero, sem perder a leitura que já aconteceu.
  if (situacao === 'relendo') return l.situacao === 'relendo' ? {} : { situacao, inicioEm: hoje, lidas: l.lidas.length ? l.lidas : [''], paginaAtual: undefined, porcento: 0 };
  // Terminar uma releitura soma uma vez; marcar como lido pela primeira vez anota o dia.
  if (situacao === 'lido' && (l.situacao === 'relendo' || !l.lidas.length)) return { situacao, lidas: [...l.lidas, hoje] };
  // Começar a ler anota o dia, sem passar por cima do que já estiver anotado.
  if (situacao === 'lendo' && l.situacao !== 'lendo' && !comecouEm(l)) return { situacao, inicioEm: hoje };
  return { situacao };
}

/** Troca uma tag por outra (ou tira), sem deixar repetida. */
export const trocarTag = (tags: string[], de: string, para?: string) => [...new Set(tags.flatMap((t) => (t !== de ? [t] : para ? [para] : [])))];

/** A lista curta de gêneros. Formato (quadrinho, e-book…) não é gênero. */
export const GENEROS_LIVRO = ['Romance', 'LGBT', 'Suspense', 'Fantasia', 'Terror', 'Drama', 'Poesia', 'Ficção científica', 'Clássicos', 'Não ficção', 'Infantil'] as const;

const PISTAS: [RegExp, (typeof GENEROS_LIVRO)[number]][] = [
  [/romance/, 'Romance'], [/lgbt|gay|lesbi/, 'LGBT'], [/misterio|suspense|thriller|polici|crime/, 'Suspense'], [/fantasia/, 'Fantasia'],
  [/terror|horror/, 'Terror'], [/drama/, 'Drama'], [/poesia/, 'Poesia'], [/ficcao cientifica/, 'Ficção científica'], [/classico/, 'Clássicos'],
  [/nao ficcao|biografia|memorias|historia$|filosofia|politica|ciencias|autoajuda|desenvolvimento pessoal/, 'Não ficção'], [/infantil|crianca/, 'Infantil'],
];

/** Traduz os nomes soltos da loja para a lista curta; o que não se encaixa fica de fora. */
export function generosSimples(nomes: string[]): string[] {
  const limpos = nomes.map(simples);
  return [...new Set(limpos.flatMap((n) => PISTAS.filter(([p]) => p.test(n)).map(([, g]) => g)))];
}

/** Em dezembro já se planeja o ano que vem. */
export const anoDaMeta = (hoje: string) => (hoje.slice(5, 7) === '12' ? String(Number(hoje.slice(0, 4)) + 1) : hoje.slice(0, 4));

/** O que a pessoa pode ajustar no ano; a quantidade de livros é a da lista. */
export interface Meta {
  paginas?: number;
}

/**
 * O máximo de páginas lidas num mesmo dia do ano: em cada livro, a diferença entre a menor e a maior
 * atualização daquele dia (uma atualização só não conta), somando os livros.
 */
export function maiorDia<T extends Item>(livros: T[], ano: string) {
  const dias = new Map<string, number>();
  for (const { dados } of livros) {
    const faixas = new Map<string, [number, number]>();
    for (const u of dados.atualizacoes ?? []) {
      if (!u.data.startsWith(ano)) continue;
      const pagina = u.pagina ?? Math.round((u.porcento / 100) * (dados.paginas ?? 0));
      const [menor, maior] = faixas.get(u.data) ?? [pagina, pagina];
      faixas.set(u.data, [Math.min(menor, pagina), Math.max(maior, pagina)]);
    }
    for (const [dia, [menor, maior]] of faixas) dias.set(dia, (dias.get(dia) ?? 0) + maior - menor);
  }
  return Math.max(0, ...dias.values());
}

export function andamentoDaMeta<T extends Item>(todos: T[], ano: string, meta: Meta) {
  const lista = todos.filter((m) => m.dados.meta === ano);
  const lidos = todos.filter((m) => m.dados.lidas.some((d) => d.startsWith(ano)));
  const vezes = (l: Livro) => l.lidas.filter((d) => d.startsWith(ano)).length;
  // Quem está no meio de um livro da meta já conta as páginas que passou.
  const andando = lista.filter((m) => estaLendo(m.dados) && !vezes(m.dados)).reduce((n, m) => n + (m.dados.paginaAtual ?? 0), 0);
  const paginasLidas = lidos.reduce((n, m) => n + vezes(m.dados) * (m.dados.paginas ?? 0), andando);
  const alvoLivros = lista.length;
  const alvoPaginas = meta.paginas || lista.reduce((n, m) => n + (m.dados.paginas ?? 0), 0);
  const meses = new Set(lidos.flatMap((m) => m.dados.lidas.filter((d) => d.startsWith(ano) && d.length >= 7).map((d) => d.slice(5, 7)))).size;
  return {
    lista, lidos, paginasLidas, alvoLivros, alvoPaginas, meses,
    maiorDia: maiorDia(todos, ano),
    releituras: lidos.filter((m) => m.dados.lidas.length > 1).length,
    cincoEstrelas: lidos.filter((m) => m.dados.nota === 5).length,
    resenhas: lidos.filter((m) => m.dados.resenha).length,
    faltamLivros: Math.max(0, alvoLivros - lidos.length),
    faltamPaginas: Math.max(0, alvoPaginas - paginasLidas),
    semPaginas: lista.filter((m) => !m.dados.paginas).length,
    calhamacos: lidos.filter((m) => (m.dados.paginas ?? 0) >= 500).length,
    generos: new Set(lidos.flatMap((m) => m.dados.generos ?? [])).size,
  };
}

const semSubtitulo = (t: string) => simples(t).replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** "Sobrenome, Nome" vira "Nome Sobrenome". */
const autorDireito = (a: string) => a.trim().replace(/^([^,;]+),\s*([^,;]+)$/, '$2 $1');

/**
 * Lê o que veio do Kindle: o arquivo "My Clippings.txt", um CSV com coluna de título (o catálogo do Calibre serve),
 * ou uma lista colada, um livro por linha ("Título - Autor").
 */
export function livrosDoKindle(texto: string, hoje: string): Livro[] {
  const limpo = texto.replace(/\uFEFF/g, '').replace(/\r/g, '');
  let pares: [string, string, Partial<Livro>?][];
  if (limpo.includes('==========')) {
    pares = limpo.split(/^=+$/m).flatMap((trecho): [string, string][] => {
      const linha = trecho.split('\n').find((l) => l.trim());
      if (!linha) return [];
      const m = /^(.*)\(([^()]*)\)\s*$/.exec(linha.trim());
      return [m ? [m[1]!, m[2]!] : [linha, '']];
    });
  } else {
    const [cabeca, ...linhas] = lerCsv(limpo);
    const nomes = (cabeca ?? []).map(simples);
    const coluna = (opcoes: string[]) => opcoes.map((o) => nomes.indexOf(o)).find((i) => i >= 0);
    const titulo = coluna(['title', 'titulo', 'product name', 'productname']);
    const autor = coluna(['author', 'authors', 'autor']);
    const isbn = coluna(['isbn']);
    const editora = coluna(['publisher', 'editora']);
    pares = titulo !== undefined
      ? linhas.map((l): [string, string, Partial<Livro>] => {
        const numero = (l[isbn ?? -1] ?? '').replace(/[^0-9Xx]/g, '');
        // O Calibre junta os autores com "&": fica o primeiro.
        return [l[titulo] ?? '', (autor === undefined ? '' : l[autor] ?? '').split(' & ')[0]!, {
          ...((numero.length === 10 || numero.length === 13) && { isbn: numero }),
          ...(l[editora ?? -1]?.trim() && { editora: l[editora!]!.trim() }),
        }];
      })
      : limpo.split('\n').map((l): [string, string] => {
        const [t = '', a = ''] = l.split(/\t|;| [-–—] /);
        return [t, a];
      });
  }
  const vistos = new Set<string>();
  return pares.flatMap(([t, a, extra]) => {
    const titulo = t.trim().slice(0, 200);
    const chave = semSubtitulo(titulo);
    if (!chave || vistos.has(chave)) return [];
    vistos.add(chave);
    // O Calibre escreve isto quando não sabe quem é.
    const autor = /^\s*(unknown|desconhecido)\s*$/i.test(a) ? '' : autorDireito(a);
    return [{ titulo, ...(autor && { autor }), ...extra, situacao: 'nenhum' as const, lidas: [], formatos: ['Kindle'], criada: hoje, mexida: 0 }];
  });
}

/**
 * A data digitada: "12/03/2024", "03/2024" ou só "2024". Vazio apaga; o que não for data volta undefined.
 */
export function lerDataDigitada(texto: string, hoje: string): string | undefined {
  const t = texto.trim();
  if (!t) return '';
  const m = /^(?:(?:(\d{1,2})[/.-])?(\d{1,2})[/.-])?(\d{4})$/.exec(t) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(t);
  if (!m) return undefined;
  const [, dia, mes, ano] = m;
  const data = [ano, mes?.padStart(2, '0'), dia?.padStart(2, '0')].filter(Boolean).join('-');
  if (Number(ano) < 1900 || data > hoje.slice(0, data.length)) return undefined;
  if (mes && (Number(mes) < 1 || Number(mes) > 12)) return undefined;
  if (dia && (Number(dia) < 1 || Number(dia) > new Date(Number(ano), Number(mes), 0).getDate())) return undefined;
  return data;
}

/** Cada leitura terminada vale o livro inteiro; a que está no meio (ou parou) vale até onde foi. */
export function paginasLidas(l: Livro): number {
  const noMeio = ['lendo', 'relendo', 'abandonado'].includes(l.situacao)
    ? l.paginaAtual ?? Math.round(((l.porcento ?? 0) / 100) * (l.paginas ?? 0))
    : 0;
  return l.lidas.length * (l.paginas ?? 0) + noMeio;
}

/** Põe lado a lado o que é parecido: por autor, ou por gênero e, dentro dele, por autor. Sem informação, no fim. */
export function juntarParecidos<T extends Item>(livros: T[], por: 'autor' | 'genero'): T[] {
  const chaves = ({ dados: l }: T) => [...(por === 'genero' ? [l.generos?.[0] ?? ''] : []), l.autor ?? '', l.titulo].map(simples);
  return [...livros].sort((a, b) => {
    const [x, y] = [chaves(a), chaves(b)];
    for (const [n, v] of x.entries()) {
      const d = Number(!v) - Number(!y[n]) || v.localeCompare(y[n]!, 'pt-BR');
      if (d) return d;
    }
    return 0;
  });
}

/** Troca "&amp;" e afins pelos sinais de verdade. */
function semCodigos(t: string): string {
  const sinais: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  return t
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (tudo, s: string) => (s[0] === '#' ? String.fromCodePoint(Number(`0${s.slice(1)}`.replace(/^0(?!x)/i, ''))) : sinais[s] ?? tudo))
    .trim();
}

/** O título escrito no "metadata.opf" que o Calibre guarda junto de cada capa. */
export function tituloDoOpf(opf: string): string | undefined {
  const titulo = /<dc:title[^>]*>([^<]+)<\/dc:title>/.exec(opf)?.[1];
  return titulo && semCodigos(titulo);
}

/** As etiquetas que a pessoa pôs no Calibre viram gêneros, na frente dos que já havia; GL vem primeiro. */
export function generosComCalibre(atuais: string[] | undefined, opf: string): string[] {
  const etiquetas = [...opf.matchAll(/<dc:subject>([^<]+)<\/dc:subject>/g)].map((m) => semCodigos(m[1]!)).filter((t) => t !== 'Catálogo');
  const ehGl = (t: string) => Number(/^gl\b/i.test(t));
  return [...new Set([...etiquetas.sort((a, b) => ehGl(b) - ehGl(a)), ...(atuais ?? [])])];
}

/** O número de páginas guardado na coluna "#páginas" do Calibre. */
export function paginasDoCalibre(opf: string): number | undefined {
  const coluna = /name="calibre:user_metadata:#p[^"]*ginas" content="([^"]*)"/.exec(opf)?.[1];
  const n = Number(coluna && /"#value#": (\d+)/.exec(semCodigos(coluna))?.[1]);
  return n > 0 ? n : undefined;
}

export const acharPorTitulo = <T extends Item>(livros: T[], titulo: string) => livros.find((m) => semSubtitulo(m.dados.titulo) === semSubtitulo(titulo));

/** Qual livro do app recebe a capa de um título do Calibre. A escolhida à mão para um livro de papel fica. */
export function quemRecebeCapa(atuais: { id: string; dados: Livro }[], titulo: string) {
  const chave = semSubtitulo(titulo);
  return atuais.find(({ dados }) => semSubtitulo(dados.titulo) === chave && (!dados.capa || (!dados.tenho && !dados.capa.startsWith('data:'))));
}

/** Marca como "no Kindle" o que já está na estante e separa o que é novo. */
export function juntarKindle(atuais: { id: string; dados: Livro }[], novos: Livro[]) {
  const porTitulo = new Map(atuais.map((a) => [semSubtitulo(a.dados.titulo), a]));
  const criar: Livro[] = [];
  const marcar: { id: string; dados: Livro }[] = [];
  for (const novo of novos) {
    const achado = porTitulo.get(semSubtitulo(novo.titulo));
    if (!achado) criar.push(novo);
    else if (!achado.dados.formatos?.includes('Kindle')) marcar.push({ id: achado.id, dados: { ...achado.dados, formatos: [...(achado.dados.formatos ?? []), 'Kindle'] } });
  }
  return { criar, marcar };
}
