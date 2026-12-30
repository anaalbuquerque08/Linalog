// Tira o texto de um PDF no próprio aparelho, linha por linha. Nada é enviado para fora.

interface Pedaco {
  str: string;
  transform: number[];
}

/** Junta os pedaços que estão na mesma altura, da esquerda para a direita. */
export function montarLinhas(pedacos: Pedaco[]): string[] {
  const linhas: { y: number; itens: Pedaco[] }[] = [];
  for (const p of pedacos) {
    if (!p.str.trim()) continue;
    const linha = linhas.find((l) => Math.abs(l.y - p.transform[5]) < 3);
    if (linha) linha.itens.push(p);
    else linhas.push({ y: p.transform[5], itens: [p] });
  }
  return linhas.sort((a, b) => b.y - a.y).map((l) => l.itens.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str.trim()).join(' '));
}

/** `senha` só vale para abrir este arquivo; não é guardada. */
export async function linhasDoPdf(arquivo: File, senha?: string): Promise<string[]> {
  const pdf = await import('pdfjs-dist');
  pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const tarefa = pdf.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), password: senha });
  const documento = await tarefa.promise;
  const linhas: string[] = [];
  for (let n = 1; n <= documento.numPages; n++) {
    const texto = await (await documento.getPage(n)).getTextContent();
    linhas.push(...montarLinhas(texto.items as Pedaco[]));
  }
  await tarefa.destroy();
  return linhas;
}
