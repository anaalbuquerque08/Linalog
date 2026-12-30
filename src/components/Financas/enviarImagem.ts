import type { ChangeEvent } from 'react';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';

/** Lê a imagem escolhida já reduzida, pronta para guardar junto do registro. */
export async function enviarImagem(e: ChangeEvent<HTMLInputElement>, guardar: (imagem: string) => void) {
  const arquivo = e.target.files?.[0];
  e.target.value = '';
  if (!arquivo) return;
  try {
    guardar(await paraDataUrl(await comprimirImagem(arquivo, 480)));
  } catch {
    window.alert('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
  }
}
