// O que foi escolhido para o fundo, o banner ou o mural de um tema: um endereço de arte ou uma imagem enviada.
import { obter, salvar } from './armazem';
import { comprimirImagem } from './comprimirImagem';

const chave = (id: string) => `temaImg-${id}`;

/** 'img:<id>' aponta para uma imagem enviada; o resto já é o endereço. */
export function resolverArte(valor: string | undefined): string {
  if (!valor?.startsWith('img:')) return valor ?? '';
  const url = obter<{ url: string }>('config', chave(valor.slice(4)))?.url;
  return url?.startsWith('data:image/') ? url : '';
}

/** Guarda uma imagem só dos temas, sem trocar as fotos que a pessoa já usa. Devolve o 'img:<id>'. */
export async function enviarArte(arquivo: File): Promise<string> {
  const blob = await comprimirImagem(arquivo, 1920);
  const url = await new Promise<string>((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result as string);
    leitor.onerror = () => falha(leitor.error);
    leitor.readAsDataURL(blob);
  });
  const id = crypto.randomUUID();
  await salvar('config', chave(id), { url });
  const lista = obter<{ ids: string[] }>('config', 'temaImagens')?.ids ?? [];
  await salvar('config', 'temaImagens', { ids: [...lista, id] });
  return `img:${id}`;
}

export const artesEnviadas = () => (obter<{ ids: string[] }>('config', 'temaImagens')?.ids ?? []).map((id) => `img:${id}`).filter(resolverArte);
