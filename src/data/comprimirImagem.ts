const paraBlob = (tela: HTMLCanvasElement, tipo: string) =>
  new Promise<Blob | null>((ok) => tela.toBlob(ok, tipo, 0.8));

/** Reduz a imagem e converte para WebP (ou JPEG, onde o navegador não gera WebP). */
export async function comprimirImagem(arquivo: File, ladoMaximo = 1920): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, ladoMaximo / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext('2d')!.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();

  let blob = await paraBlob(tela, 'image/webp');
  if (blob?.type !== 'image/webp') blob = await paraBlob(tela, 'image/jpeg');
  if (!blob) throw new Error('Falha ao comprimir a imagem');
  return blob;
}

/** Para guardar a imagem junto do registro. */
export const paraDataUrl = (blob: Blob) =>
  new Promise<string>((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result as string);
    leitor.onerror = () => falha(leitor.error);
    leitor.readAsDataURL(blob);
  });
