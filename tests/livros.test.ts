import { andamentoDaMeta, anoDaMeta, maiorDia, paraColocar, irPara, lugarFora } from '../src/data/livrosModelo.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { juntarLivros, livrosDoCsv , recapDeLivros, ultimaLeitura, comAtualizacoes, porcentoDe, naPrateleira, moverNaEstante, mudarSituacaoLivro, comecouEm, foiRelido, trocarTag, generosSimples } from '../src/data/livrosModelo.ts';

const CSV = `Title,Author,ISBN13,My Rating,Number of Pages,Date Read,Bookshelves,Exclusive Shelf,My Review
"Livro, com vírgula",Autora Um,="9780000000001",4,320,2026/03/05,favorites,read,"Amei.<br/>Muito ""bom""."
Outro Livro,Autor Dois,,0,,,,to-read,
Terceiro,Autor Três,,0,200,,,currently-reading,
`;

test('lê o CSV exportado, com situação, data, nota e resenha', () => {
  const [a, b, c] = livrosDoCsv(CSV, '2026-12-30');
  assert.equal(a!.titulo, 'Livro, com vírgula');
  assert.deepEqual([a!.situacao, a!.lidas, a!.nota, a!.paginas, a!.isbn, a!.favorito], ['lido', ['2026-03-05'], 4, 320, '9780000000001', true]);
  assert.equal(a!.resenha, 'Amei.\nMuito "bom".');
  assert.deepEqual([b!.situacao, b!.lidas, b!.nota], ['quero', [], undefined]);
  assert.equal(c!.situacao, 'lendo');
  assert.throws(() => livrosDoCsv('a,b\n1,2', '2026-12-30'));
});

test('o que a extensão do Skoob faz de estranho', () => {
  const l = livrosDoCsv(`Title,Author,ISBN13,My Rating,Date Read,Bookshelves,Exclusive Shelf,My Review
Serie,A,"=""9781111111111""",5,2022/01/01,,read,"Nota original no Skoob: 4,5/5."
Serie,A,"=""9782222222222""",3,,,to-read,
Jones \\u0026 Six,B,,3,,skoob-tenho,,
Desejo,C,,0,,skoob-desejados,,
`, '2026-12-30');
  assert.deepEqual(l.map((x) => [x.situacao, x.nota, x.resenha]), [['lido', 4.5, undefined], ['quero', undefined, undefined], ['nenhum', undefined, undefined], ['quero', undefined, undefined]]);
  assert.deepEqual([l[2]!.titulo, l[2]!.tenho], ['Jones & Six', true]);
  assert.equal(juntarLivros([], l).criar.length, 4);
});

test('importar de novo não repete nem troca o que foi escrito no app', () => {
  const lidos = livrosDoCsv(CSV, '2026-12-30');
  const atuais = lidos.map((dados, i) => ({ id: String(i), dados }));
  assert.deepEqual(juntarLivros(atuais, lidos), { criar: [], completar: [] });
  const editado = [{ id: '0', dados: { ...lidos[0]!, resenha: 'Minha', nota: undefined } }];
  delete editado[0]!.dados.nota;
  const r = juntarLivros(editado, [lidos[0]!]);
  assert.deepEqual([r.criar.length, r.completar[0]!.dados.resenha, r.completar[0]!.dados.nota], [0, 'Minha', 4]);
});

test('retrospectiva do ano: conta leituras, páginas, meses e pontas', () => {
  const livro = (titulo: string, lidas: string[], extra = {}) => ({ dados: { titulo, autor: 'Autora', situacao: 'lido' as const, lidas, paginas: 100, criada: '2025-01-01', mexida: 0, ...extra } });
  const r = recapDeLivros([livro('A', ['2025-03-10'], { nota: 3 }), livro('B', ['2025-01-02', '2025-05-01'], { nota: 5 }), livro('C', ['2024-02-02']), livro('D', [''])], '2025');
  assert.deepEqual(r.doAno.map((m) => m.dados.titulo), ['B', 'A']);
  assert.equal(r.paginas, 300);
  assert.deepEqual([r.meses[0], r.meses[2], r.meses[4]], [1, 1, 1]);
  assert.equal(r.primeiro!.dia, '2025-01-02');
  assert.equal(r.ultimo!.dia, '2025-05-01');
  assert.deepEqual(r.autores, [['Autora', 2]]);
});

test('tela Hoje: mostra o que está lendo e foi mexido por último; sem nenhum, o último lido', () => {
  const l = (titulo: string, situacao: 'lendo' | 'lido', mexida: number, lidas: string[] = []) => ({ dados: { titulo, situacao, lidas, criada: '2025-01-01', mexida } });
  assert.equal(ultimaLeitura([l('A', 'lendo', 1), l('B', 'lendo', 2), l('C', 'lido', 9, ['2025-01-01'])])!.dados.titulo, 'B');
  assert.equal(ultimaLeitura([l('A', 'lido', 9, ['2024-01-01']), l('B', 'lido', 1, ['2025-01-01'])])!.dados.titulo, 'B');
  assert.equal(ultimaLeitura([l('A', 'lido', 9, [''])]), undefined);
});

test('atualizações: a mais nova manda na página e na porcentagem', () => {
  const base = { titulo: 'A', situacao: 'lendo' as const, lidas: [], criada: '2025-01-01', mexida: 0, paginas: 200 };
  const com = { ...base, ...comAtualizacoes(base, [{ id: '1', data: '2025-02-01', porcento: 10, pagina: 20 }, { id: '2', data: '2025-03-01', porcento: 25 }]) };
  assert.equal(com.paginaAtual, 50);
  assert.equal(com.paradoEm, '2025-03-01');
  assert.equal(porcentoDe(com), 25);
  assert.equal(porcentoDe({ ...base, paginas: undefined, atualizacoes: com.atualizacoes }), 25);
});

test('estante: cada prateleira na sua ordem, o resto fica sem lugar', () => {
  const l = (id: string, extra = {}) => ({ id, dados: { titulo: id, situacao: 'lido' as const, lidas: [], criada: '2025-01-01', mexida: 0, tenho: true, ...extra } });
  const todos = [l('a', { estante: 'p', posicao: 1 }), l('b', { estante: 'p', posicao: 0 }), l('c'), l('d', { estante: 'apagada' }), l('e', { tenho: false })];
  assert.deepEqual(naPrateleira(todos, ['p'], 'p').map((m) => m.id), ['b', 'a']);
  assert.deepEqual(naPrateleira(todos, ['p']).map((m) => m.id), ['c', 'd']);
  assert.deepEqual(moverNaEstante(['a', 'b', 'c'], 'a', 'c'), ['b', 'c', 'a']);
  assert.deepEqual(moverNaEstante(['a', 'b', 'c'], 'c', 'a'), ['c', 'a', 'b']);
  assert.deepEqual(moverNaEstante(['a', 'b'], 'x'), ['a', 'b', 'x']);
});

test('reler: começa do zero sem perder a leitura, e terminar soma uma vez', () => {
  const l = { titulo: 'A', situacao: 'lido' as const, lidas: ['2024-01-01'], criada: '2024-01-01', mexida: 0, paginaAtual: 200, paginas: 200 };
  const r = { ...l, ...mudarSituacaoLivro(l, 'relendo', '2025-01-01') };
  assert.equal(porcentoDe(r), 0);
  assert.deepEqual(r.lidas, ['2024-01-01']);
  assert.equal(foiRelido(r), true);
  assert.deepEqual(mudarSituacaoLivro(r, 'lido', '2025-02-01').lidas, ['2024-01-01', '2025-02-01']);
});

test('tags: renomear e apagar não deixam repetida', () => {
  assert.deepEqual(trocarTag(['a', 'b'], 'a', 'b'), ['b']);
  assert.deepEqual(trocarTag(['a', 'b'], 'a'), ['b']);
});

test('gêneros: os nomes da loja viram a lista curta, sem formato', () => {
  assert.deepEqual(generosSimples(['Quadrinhos', 'Ficção e literatura', 'Romance LGBT', 'Mistérios e thrillers']), ['Romance', 'LGBT', 'Suspense']);
  assert.deepEqual(generosSimples(['Ficção científica', 'Clássicos', 'Drama', 'Poesia']), ['Ficção científica', 'Clássicos', 'Drama', 'Poesia']);
});

test('meta do ano: em dezembro planeja o seguinte e conta só o que terminou no ano', () => {
  assert.equal(anoDaMeta('2026-12-30'), '2027');
  assert.equal(anoDaMeta('2027-03-01'), '2027');
  const livro = (dados: object) => ({ id: 'x', dados: { titulo: 't', situacao: 'quero', lidas: [], criada: '', mexida: 0, ...dados } as never });
  const a = andamentoDaMeta([
    livro({ meta: '2027', paginas: 300, situacao: 'lido', lidas: ['2027-02-01'], generos: ['Romance'] }),
    livro({ meta: '2027', paginas: 600, situacao: 'lendo', paginaAtual: 100 }),
    livro({ paginas: 500, situacao: 'lido', lidas: ['2026-05-01'] }),
  ], '2027', {});
  assert.equal(a.lidos.length, 1);
  assert.equal(a.faltamLivros, 1);
  assert.equal(a.paginasLidas, 400);
  assert.equal(a.alvoPaginas, 900);
  assert.equal(a.faltamPaginas, 500);
});

test('páginas num dia: só a diferença entre atualizações da mesma data, somando os livros', () => {
  const com = (...u: [string, number][]) => ({ id: 'x', dados: { paginas: 400, atualizacoes: u.map(([data, pagina], n) => ({ id: String(n), data, pagina, porcento: 0 })) } as never });
  assert.equal(maiorDia([com(['2027-01-02', 220], ['2027-01-02', 320])], '2027'), 100);
  assert.equal(maiorDia([com(['2027-01-02', 220], ['2027-01-02', 320]), com(['2027-01-02', 10], ['2027-01-02', 60])], '2027'), 150);
  assert.equal(maiorDia([com(['2027-01-01', 220], ['2027-01-02', 320])], '2027'), 0);
  assert.equal(maiorDia([com(['2026-12-31', 10], ['2026-12-31', 300])], '2027'), 0);
});

test('começar a ler anota o dia, sem trocar um que já existe', () => {
  const base = { titulo: 'X', situacao: 'quero' as const, lidas: [], criada: '2026-01-01', mexida: 1 };
  assert.equal(mudarSituacaoLivro(base, 'lendo', '2026-03-02').inicioEm, '2026-03-02');
  assert.equal(mudarSituacaoLivro({ ...base, inicioEm: '2026-01-05' }, 'lendo', '2026-03-02').inicioEm, undefined);
  assert.equal(comecouEm({ atualizacoes: [{ id: 'b', data: '2026-02-09', porcento: 20 }, { id: 'a', data: '2026-02-01', porcento: 5 }] }), '2026-02-01');
});

test('o que vem do Kindle entra uma vez e marca o que já estava na estante', async () => {
  const { livrosDoKindle, juntarKindle } = await import('../src/data/livrosModelo.ts');
  const recortes = 'Verity (Hoover, Colleen)\n- destaque\n\ntrecho\n==========\nVerity (Hoover, Colleen)\n- outro\n==========\n';
  assert.deepEqual(livrosDoKindle(recortes, '2026-12-30').map((l) => [l.titulo, l.autor]), [['Verity', 'Colleen Hoover']]);
  const lista = livrosDoKindle('Verity - Colleen Hoover\nOutro livro', '2026-12-30');
  assert.equal(lista.length, 2);
  const { criar, marcar } = juntarKindle([{ id: 'a', dados: { titulo: 'Verity', situacao: 'lido', lidas: [''], criada: '', mexida: 1 } }], lista);
  assert.deepEqual([criar.length, marcar[0].dados.formatos], [1, ['Kindle']]);
});

test('para colocar: só o que não está em estante nem só no Kindle', () => {
  const l = (dados: object) => ({ dados: { titulo: 'x', situacao: 'nenhum' as const, lidas: [], criada: '', mexida: 0, ...dados } });
  const todos = [l({ tenho: true, estante: 'a' }), l({ formatos: ['Kindle'] }), l({ tenho: true }), l({}), l({ tenho: true, estante: 'apagada' })];
  assert.deepEqual(paraColocar(todos, ['a']), [todos[2], todos[3], todos[4]]);
});

test('lido de outra pessoa fica como lido, fora da estante', () => {
  const l = { titulo: 'x', situacao: 'nenhum' as const, lidas: [], criada: '', mexida: 0, tenho: true, estante: 'a', formatos: ['Kindle'] };
  const m = { ...l, ...irPara(l, 'outro') };
  assert.deepEqual([m.situacao, m.lidas, m.tenho, m.estante, m.formatos, lugarFora(m)], ['lido', [''], false, undefined, [], 'outro']);
  assert.equal(paraColocar([{ dados: m }], ['a']).length, 0);
});

test('Kindle: catálogo CSV do Calibre', async () => {
  const { livrosDoKindle } = await import('../src/data/livrosModelo.ts');
  const csv = '\uFEFF"author_sort","authors","isbn","publisher","title"\n"Um, Autor","Autor Um & Autora Dois","978-85-0000-000-0","Editora X","Livro Inventado"\n';
  const [l] = livrosDoKindle(csv, '2026-01-01');
  assert.deepEqual([l!.titulo, l!.autor, l!.isbn, l!.editora, l!.formatos], ['Livro Inventado', 'Autor Um', '9788500000000', 'Editora X', ['Kindle']]);
  assert.equal(livrosDoKindle('authors,title\nDesconhecido,Outro Inventado\n', '2026-01-01')[0]!.autor, undefined);
});

test('mandar para o Kindle não tira o livro da estante', () => {
  const l = { titulo: 'x', situacao: 'lido' as const, lidas: [''], criada: '', mexida: 0, tenho: true, estante: 'a' };
  const m = { ...l, ...irPara(l, 'kindle') };
  assert.deepEqual([m.tenho, m.estante, m.formatos], [true, 'a', ['Kindle']]);
});

test('capas do Calibre: título do opf e quem recebe', async () => {
  const { tituloDoOpf, quemRecebeCapa } = await import('../src/data/livrosModelo.ts');
  assert.equal(tituloDoOpf('<dc:title>Um &amp; Outro &#233;</dc:title>'), 'Um & Outro é');
  const l = (id: string, dados: object) => ({ id, dados: { titulo: 'Livro Inventado', situacao: 'nenhum' as const, lidas: [], criada: '', mexida: 0, ...dados } });
  assert.equal(quemRecebeCapa([l('1', { capa: 'https://x/y.jpg' })], 'livro inventado')?.id, '1');
  assert.equal(quemRecebeCapa([l('2', { capa: 'https://x/y.jpg', tenho: true })], 'Livro Inventado'), undefined);
});

test('juntar parecidos: por autor e por gênero, sem informação no fim', async () => {
  const { juntarParecidos } = await import('../src/data/livrosModelo.ts');
  const l = (titulo: string, autor?: string, genero?: string) => ({ dados: { titulo, ...(autor && { autor }), ...(genero && { generos: [genero] }), situacao: 'nenhum' as const, lidas: [], criada: '', mexida: 0 } });
  const todos = [l('C'), l('B', 'Zeca', 'Drama'), l('A', 'Ana', 'Romance'), l('D', 'Zeca', 'Drama')];
  assert.deepEqual(juntarParecidos(todos, 'autor').map((m) => m.dados.titulo), ['A', 'B', 'D', 'C']);
  assert.deepEqual(juntarParecidos(todos, 'genero').map((m) => m.dados.titulo), ['B', 'D', 'A', 'C']);
});

test('etiquetas do Calibre viram gêneros, com GL na frente', async () => {
  const { generosComCalibre } = await import('../src/data/livrosModelo.ts');
  const opf = '<dc:subject>Romance</dc:subject><dc:subject>GL Novel</dc:subject><dc:subject>Catálogo</dc:subject>';
  assert.deepEqual(generosComCalibre(['Ficção', 'Romance'], opf), ['GL Novel', 'Romance', 'Ficção']);
});

test('data digitada: dia, mês ou só o ano', async () => {
  const { lerDataDigitada } = await import('../src/data/livrosModelo.ts');
  const ler = (t: string) => lerDataDigitada(t, '2026-12-30');
  assert.deepEqual(['12/03/2024', '3/2024', '2012', '12032024', ''].map(ler), ['2024-03-12', '2024-03', '2012', '2024-03-12', '']);
  assert.deepEqual(['31/02/2024', '13/2024', '2030', 'ontem'].map(ler), [undefined, undefined, undefined, undefined]);
});

test('páginas lidas contam a leitura em andamento', async () => {
  const { paginasLidas } = await import('../src/data/livrosModelo.ts');
  const l = { titulo: 'x', criada: '', mexida: 0, paginas: 200 };
  assert.equal(paginasLidas({ ...l, situacao: 'lendo', lidas: [], paginaAtual: 50 }), 50);
  assert.equal(paginasLidas({ ...l, situacao: 'relendo', lidas: [''], porcento: 10 }), 220);
  assert.equal(paginasLidas({ ...l, situacao: 'lido', lidas: [''], paginaAtual: 150 }), 200);
});

test('páginas vindas da coluna do Calibre', async () => {
  const { paginasDoCalibre } = await import('../src/data/livrosModelo.ts');
  const opf = '<meta name="calibre:user_metadata:#páginas" content="{&quot;datatype&quot;: &quot;int&quot;, &quot;#value#&quot;: 321}"/>';
  assert.equal(paginasDoCalibre(opf), 321);
  assert.equal(paginasDoCalibre('<dc:title>x</dc:title>'), undefined);
});
