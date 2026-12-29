import { useEffect } from 'react';
import { obter } from '../../data/armazem';
import { aoPlatinarNaSteam, type Item, type Marca } from '../../data/jogosModelo';
import { conquistas, steamId } from '../../data/steam';
import { marcar } from './FichaJogo';

const CONFERIDOS = 'linalog:steam:platinas';

function ler(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CONFERIDOS) ?? '{}');
  } catch {
    return {};
  }
}

/** Muda quando o jogo é jogado de novo, e aí vale conferir as conquistas outra vez. */
const retrato = (i: Item) => `${i.minutos ?? 0}-${i.ultimo ?? 0}`;

/** Marca como platinado e finalizado o que está com 100% das conquistas na Steam. */
export function usePlatinas(itens: Item[]) {
  const conta = steamId();
  const conferidos = ler();
  const faltam = conta
    ? itens.filter((i) => i.appid && (i.minutos || i.familia) && !i.platinaSteam && conferidos[`${conta}/${i.appid}`] !== retrato(i))
    : [];
  const chave = faltam.map((i) => `${i.appid}:${retrato(i)}`).join();

  useEffect(() => {
    if (faltam.length === 0) return;
    let vale = true;
    const fila = [...faltam];
    const proximo = async (): Promise<void> => {
      const item = fila.shift();
      if (!item || !vale) return;
      try {
        const c = await conquistas(item.appid!);
        if (c.total > 0 && c.feitas === c.total && c.ultima > 0) {
          const mudanca = aoPlatinarNaSteam(obter<Marca>('jogos', item.id) ?? {}, c.ultima);
          if (mudanca) marcar(item.id, mudanca);
        }
        localStorage.setItem(CONFERIDOS, JSON.stringify({ ...ler(), [`${conta}/${item.appid}`]: retrato(item) }));
      } catch { /* tenta de novo na próxima vez que a tela abrir */ }
      return proximo();
    };
    // Poucos por vez, para não estourar o limite da Steam.
    for (let n = 0; n < 4; n++) void proximo();
    return () => void (vale = false);
  }, [chave]);
}
