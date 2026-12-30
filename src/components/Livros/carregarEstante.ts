// Só no computador de desenvolvimento: traz a estante da pasta Skoob/ (fora do Git) uma única vez.
import { listar, obter, salvar } from '../../data/armazem';
import { anoDaMeta, generosSimples, juntarLivros, livrosDoCsv, type Livro, type SituacaoLivro } from '../../data/livrosModelo';

const nomeBase = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

let feito: Promise<void> | undefined;

/** Põe os livros na lista curta de gêneros, uma vez. */
async function arrumarGeneros() {
  if (obter('config', 'generosArrumados3')) return;
  const certos = (await fetch('/Skoob/generos.json').then((r) => r.json())) as Record<string, string[]>;
  const porNome = new Map(Object.entries(certos).map(([titulo, g]) => [nomeBase(titulo), g]));
  for (const { id, dados } of listar<Livro>('livros')) {
    const generos = generosSimples(porNome.get(nomeBase(dados.titulo)) ?? dados.generos ?? []);
    await salvar('livros', id, { ...dados, generos });
  }
  await salvar('config', 'generosArrumados3', { quando: new Date().toLocaleDateString('sv') });
}

/** Os "desejados" do arquivo, para quem já tinha importado antes de existir essa lista. */
async function marcarDesejados() {
  if (obter('config', 'desejadosMarcados')) return;
  const csv = await fetch('/Skoob/estante.csv').then((r) => r.text());
  if (!csv.startsWith('Book Id')) return;
  const nomes = new Set(livrosDoCsv(csv, '').filter((l) => l.desejado).map((l) => nomeBase(l.titulo)));
  for (const { id, dados } of listar<Livro>('livros')) if (nomes.has(nomeBase(dados.titulo))) await salvar('livros', id, { ...dados, desejado: true });
  await salvar('config', 'desejadosMarcados', { quando: new Date().toLocaleDateString('sv') });
}

/** Teste pedido por quem usa: os "Quero ler" entram na meta, para ver como a tela fica. Uma vez só. */
async function encherMeta() {
  if (obter('config', 'metaDeTeste')) return;
  const hoje = new Date().toLocaleDateString('sv');
  const quero = listar<Livro>('livros').filter((m) => m.dados.situacao === 'quero' && !m.dados.meta);
  if (!quero.length) return;
  for (const { id, dados } of quero) await salvar('livros', id, { ...dados, meta: anoDaMeta(hoje) });
  await salvar('config', 'metaDeTeste', { quando: hoje });
}

async function trazer() {
  if (obter('config', 'estante')) return;
  const csv = await fetch('/Skoob/estante.csv').then((r) => r.text());
  if (!csv.startsWith('Book Id')) return;
  const hoje = new Date().toLocaleDateString('sv');
  const { criar, completar } = juntarLivros(listar<Livro>('livros'), livrosDoCsv(csv, hoje));
  for (const l of criar) await salvar('livros', crypto.randomUUID(), { ...l, mexida: Date.now() });
  for (const { id, dados } of completar) await salvar('livros', id, dados);

  // Os que só apareciam no print da estante.
  const extras = (await fetch('/Skoob/extras.json').then((r) => r.json()).catch(() => [])) as { titulo: string; autor: string; situacao: SituacaoLivro }[];
  const tem = new Set(listar<Livro>('livros').map((m) => nomeBase(m.dados.titulo)));
  for (const e of extras.filter((x) => !tem.has(nomeBase(x.titulo)))) {
    await salvar('livros', crypto.randomUUID(), { ...e, lidas: e.situacao === 'lido' ? [''] : [], criada: hoje, mexida: Date.now() } satisfies Livro);
  }
  await salvar('config', 'estante', { quando: hoje });
}

export const carregarEstante = () => (feito ??= import.meta.env.DEV ? trazer().then(arrumarGeneros).then(marcarDesejados).then(encherMeta).catch(console.error) : Promise.resolve());
