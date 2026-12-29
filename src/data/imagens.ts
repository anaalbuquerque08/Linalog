// Imagens escolhidas pela pessoa (banner, foto, ícones): comprimidas e sincronizadas junto com os dados.
import { apagar, obter, salvar } from './armazem';
import { comprimirImagem } from './comprimirImagem';

export function lerImagem(chave: string): string | undefined {
  const url = obter<{ url: string }>('config', chave)?.url;
  return url?.startsWith('data:image/') ? url : undefined;
}

export async function salvarImagem(chave: string, arquivo: File, ladoMaximo: number): Promise<void> {
  const blob = await comprimirImagem(arquivo, ladoMaximo);
  const url = await new Promise<string>((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result as string);
    leitor.onerror = () => falha(leitor.error);
    leitor.readAsDataURL(blob);
  });
  await salvar('config', chave, { url });
}

export const removerImagem = (chave: string) => apagar('config', chave);
