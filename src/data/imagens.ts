// Imagens escolhidas pela pessoa (banner, foto, ícones): comprimidas e sincronizadas junto com os dados.
import { arteDoTema } from '../theme/artesDosTemas';
import { apagar, obter, salvar } from './armazem';
import { resolverArte } from './arteDoSlot';
import { comprimirImagem } from './comprimirImagem';

/** As imagens que, num tema pronto, estão mostrando o desenho do tema. */
const doTema = () => obter<{ artes?: string[]; fundo?: string; temaArte?: string; muralArte?: string; bannerArte?: string; fotoArte?: string }>('config', 'preferencias');

/** A foto da pessoa volta a valer. O que ela enviou antes continua guardado até ser trocado. */
async function sairDaArte(chave: string): Promise<boolean> {
  const p = doTema();
  if (!p?.artes?.includes(chave)) return false;
  await salvar('config', 'preferencias', { ...p, artes: p.artes.filter((c) => c !== chave) });
  return true;
}

export function lerImagem(chave: string): string | undefined {
  const p = doTema();
  // A foto de perfil só troca quando a pessoa escolhe uma para o tema; a arte do tema nunca entra no lugar dela.
  const arte = !p?.artes?.includes(chave) ? undefined
    : chave === 'foto' ? resolverArte(p.fotoArte)
      : resolverArte(chave === 'mural' ? p.muralArte : chave === 'banner' ? p.bannerArte : '') || p.temaArte || arteDoTema(p.fundo ?? '', chave);
  if (arte) return arte;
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
  await sairDaArte(chave);
}

/** Tirar o desenho do tema não apaga a foto que estava por baixo. */
export async function removerImagem(chave: string): Promise<void> {
  if (!(await sairDaArte(chave))) await apagar('config', chave);
}
