import { useEffect, useState } from 'react';
import type { Ficha, Item } from '../../data/jogosModelo';
import { lojaDoJogo } from '../../data/steam';

const GUARDADAS = 'linalog:steam:fichas';

function ler(): Record<string, Ficha> {
  try {
    return JSON.parse(localStorage.getItem(GUARDADAS) ?? '{}');
  } catch {
    return {};
  }
}

/** Gêneros e modos de cada jogo, vindos da loja da Steam e guardados no aparelho. */
export function useFichas(itens: Item[]) {
  const [fichas, setFichas] = useState(ler);
  const [antiga, setAntiga] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const faltam = itens.flatMap((i) => (i.appid && !fichas[i.id] ? [i.appid] : []));
  const chave = itens.map((i) => i.appid).join();

  useEffect(() => {
    if (faltam.length === 0) return;
    let vale = true;
    const fila = [...faltam];
    setBuscando(true);
    // Poucos por vez: a loja da Steam recusa muitos pedidos juntos.
    const proximo = async (): Promise<void> => {
      const appid = fila.shift();
      if (appid === undefined || !vale) return;
      try {
        const l = await lojaDoJogo(appid);
        // A ponte antiga não informa como se joga.
        if (l.generos && !l.categorias) setAntiga(true);
        else if (l.generos) {
          const todas = { ...ler(), [appid]: { generos: l.generos, categorias: l.categorias ?? [] } };
          localStorage.setItem(GUARDADAS, JSON.stringify(todas));
          if (vale) setFichas(todas);
        }
      } catch { /* sem ficha, o jogo só fica fora do filtro de gênero e modo */ }
      return proximo();
    };
    void Promise.all(Array.from({ length: 4 }, proximo)).then(() => vale && setBuscando(false));
    return () => void (vale = false);
  }, [chave]);

  return { fichas, antiga, buscando: buscando && faltam.length > 0 };
}
