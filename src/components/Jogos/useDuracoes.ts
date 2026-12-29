import { useEffect, useState } from 'react';
import { obter, salvar } from '../../data/armazem';
import type { Item, Marca } from '../../data/jogosModelo';
import { duracoesDosJogos, steamId } from '../../data/steam';

/** Jogos já perguntados desde que o app abriu. */
const perguntados = new Set<number>();

/** Preenche a duração que falta, sem mexer na que a pessoa escreveu. Devolve um aviso se não der. */
export function useDuracoes(itens: Item[]): string {
  const [aviso, setAviso] = useState('');
  const faltam = itens.flatMap((i) => (i.appid && !i.duracao && !perguntados.has(i.appid) ? [i.appid] : [])).slice(0, 100);
  const chave = faltam.join();

  useEffect(() => {
    if (!steamId() || faltam.length === 0) return;
    faltam.forEach((a) => perguntados.add(a));
    duracoesDosJogos(faltam)
      .then(async (achadas) => {
        for (const [appid, duracao] of Object.entries(achadas)) {
          const marca = obter<Marca>('jogos', appid);
          if (!marca?.duracao) await salvar('jogos', appid, { ...marca, duracao });
        }
      })
      .catch((e: Error) => {
        faltam.forEach((a) => perguntados.delete(a));
        setAviso(e.message === 'Pedido desconhecido.' ? 'Para a duração vir sozinha, publique o código novo da ponte no Supabase.' : e.message);
      });
  }, [chave]);

  return aviso;
}
