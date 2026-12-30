// Leva para o app as datas em que cada episódio foi visto, da exportação do TV Time. Roda uma vez só.
import { listar, obter, salvar } from '../../data/armazem';
import { redatar, type Serie } from '../../data/seriesModelo';
import { idDoTvdb } from '../../data/tmdb';

interface DoTvTime {
  tvdb: number;
  seguida?: string;
  datas: Record<string, string>;
}

// O arquivo pessoal fica fora do Git; sem ele, nada acontece.
const carregar = import.meta.glob<{ default: DoTvTime[] }>('../../data/*.local.json')['../../data/tvtime-datas.local.json'];

interface Ajuste {
  dia: string;
  para: string;
  nomes: string[];
}

const carregarAjuste = import.meta.glob<{ default: Ajuste }>('../../data/*.local.json')['../../data/ajuste-datas.local.json'];

/** Correção pedida uma vez: o dia marcado por engano vira só o ano, nas séries do arquivo. */
export async function ajustarDatas(): Promise<void> {
  if (!carregarAjuste) return;
  const { dia, para, nomes } = (await carregarAjuste()).default;
  const chave = `ajuste-datas-${dia}-${para}`;
  if (obter('config', chave)) return;
  // A primeira versão deste ajuste apagava o dia; onde ela já rodou, o que ficou sem data recebe o ano.
  const apagou = Boolean(obter('config', `ajuste-datas-${dia}`));
  const achadas = listar<Serie>('series').filter((m) => nomes.includes(m.dados.nome.toLowerCase().replace(/\W/g, '')));
  for (const m of achadas) {
    let serie = redatar(m.dados, dia, para);
    if (apagou) {
      serie = redatar(serie, '', para);
      const datas = { ...serie.datas };
      for (const [t, numeros] of Object.entries(serie.vistos)) for (const n of numeros) datas[`${t}:${n}`] ??= para;
      serie = { ...serie, datas };
    }
    await salvar('series', m.id, serie);
  }
  // Se alguma ainda não chegou neste aparelho, tenta de novo na próxima vez.
  if (achadas.length >= nomes.length) await salvar('config', chave, { feito: true });
}

interface Revisto {
  tvdb: number;
  revisoes: Record<string, string[]>;
}

const carregarRevisoes = import.meta.glob<{ default: Revisto[] }>('../../data/*.local.json')['../../data/tvtime-reprises.local.json'];

/** As reprises marcadas no TV Time. Também roda uma vez só. */
export async function trazerReprises(): Promise<void> {
  if (!carregarRevisoes || obter('config', 'tvtime-revisoes')) return;
  let falhas = 0;
  for (const r of (await carregarRevisoes()).default) {
    try {
      const id = await idDoTvdb(r.tvdb);
      const atual = id ? obter<Serie>('series', String(id)) : undefined;
      if (!atual) continue;
      const revisoes = { ...atual.revisoes };
      // Fica a lista mais comprida: rodar de novo não anota duas vezes.
      for (const [chave, datas] of Object.entries(r.revisoes)) if (datas.length > (revisoes[chave]?.length ?? 0)) revisoes[chave] = datas;
      await salvar('series', String(id), { ...atual, revisoes });
    } catch {
      falhas++;
    }
  }
  if (!falhas) await salvar('config', 'tvtime-revisoes', { feito: true });
}

/** Devolve o que a pessoa precisa fazer, se faltar alguma coisa. */
export async function trazerDatas(contar: (texto: string) => void): Promise<string | undefined> {
  if (!carregar || obter('config', 'tvtime-datas')) return;
  const lista = (await carregar()).default;
  let falhas = 0;
  for (let de = 0; de < lista.length; de += 4) {
    contar(`Trazendo as datas do TV Time: ${de} de ${lista.length}…`);
    const grupo = await Promise.all(lista.slice(de, de + 4).map(async (s) => {
      try {
        const id = await idDoTvdb(s.tvdb);
        const atual = id ? obter<Serie>('series', String(id)) : undefined;
        // O que foi marcado no app vale mais que o arquivo.
        if (atual) await salvar('series', String(id), { ...atual, datas: { ...s.datas, ...atual.datas }, criada: atual.criada ?? s.seguida });
      } catch (e) {
        falhas++;
        return (e as Error).message;
      }
    }));
    if (grupo.includes('Pedido desconhecido.')) return 'Para o Recap por ano, publique o código novo da ponte "tmdb" no Supabase.';
  }
  contar('');
  // Só dá por feito se tudo passou, e se havia séries para receber as datas.
  if (!falhas) await salvar('config', 'tvtime-datas', { feito: true });
}
