// O que as telas de filmes dividem: guardar, adicionar e trazer do TV Time.
import { listar, obter, salvar } from '../../data/armazem';
import { lembrar } from '../../data/desfazer';
import type { Filme } from '../../data/filmesModelo';
import { buscarFilmes, detalhesDoFilme, type DetalhesFilme } from '../../data/tmdb';

export type Guardado = { id: string; dados: Filme };

/** Parte sempre do que está guardado, para dois toques seguidos não se atropelarem. */
export function mudarFilme(id: string, como: (f: Filme) => Filme) {
  const atual = obter<Filme>('filmes', id);
  if (!atual) return;
  const novo = como(atual);
  lembrar('filmes', id, atual, novo);
  void salvar('filmes', id, { ...novo, mexida: Date.now() });
}

const doTmdb = (d: DetalhesFilme) => ({
  nome: d.nome, ano: d.ano, lancamento: d.lancamento, capa: d.capa, fundo: d.fundo, minutos: d.minutos, generos: d.generos, temas: d.temas, plataformas: d.plataformas,
});

/** Põe o filme em "Quero ver"; se já está nas listas, não mexe. */
export async function adicionarFilme(id: number): Promise<void> {
  if (obter('filmes', String(id))) return;
  const novo: Filme = { ...doTmdb(await detalhesDoFilme(id)), situacao: 'quero', vistas: [], criada: new Date().toLocaleDateString('sv'), mexida: Date.now() };
  await salvar('filmes', String(id), novo);
}

interface DoTvTime {
  nome: string;
  ano: string;
  seguido: string;
  minutos?: number;
  vistas: string[];
}

// O arquivo pessoal fica fora do Git; sem ele, nada acontece.
const carregar = import.meta.glob<{ default: DoTvTime[] }>('../../data/*.local.json')['../../data/tvtime-filmes.local.json'];

let importando = false;

/** Traz os filmes do TV Time uma vez só. Devolve o que a pessoa precisa saber, se algo faltou. */
export async function trazerFilmes(contar: (texto: string) => void): Promise<string> {
  if (!carregar || importando || obter('config', 'tvtime-filmes')) return '';
  importando = true;
  try {
    const lista = (await carregar()).default;
    const perdidos: string[] = [];
    for (let de = 0; de < lista.length; de++) {
      const f = lista[de];
      contar(`Trazendo seus filmes do TV Time: ${de + 1} de ${lista.length}…`);
      const achados = await buscarFilmes(f.nome);
      // O ano de estreia desempata filmes de mesmo nome.
      const achado = achados.find((a) => a.ano === f.ano) ?? achados[0];
      if (!achado) {
        perdidos.push(f.nome);
        continue;
      }
      const id = String(achado.id);
      if (obter('filmes', id)) continue;
      const d = await detalhesDoFilme(achado.id);
      await salvar('filmes', id, {
        ...doTmdb(d), minutos: d.minutos ?? f.minutos, situacao: f.vistas.length ? 'visto' : 'quero', vistas: f.vistas, criada: f.seguido, mexida: Date.parse(f.seguido),
      } satisfies Filme);
    }
    await salvar('config', 'tvtime-filmes', { feito: true, perdidos });
    return perdidos.length ? `Não achei no TMDB: ${perdidos.join(', ')}. Adicione pela pesquisa.` : '';
  } catch (e) {
    const texto = (e as Error).message;
    return texto === 'Pedido desconhecido.' ? 'Para os filmes, publique o código novo da ponte "tmdb" no Supabase.' : texto;
  } finally {
    importando = false;
  }
}

export const quantosFilmes = (n: number) => `${n} ${n === 1 ? 'filme' : 'filmes'}`;
export const duracao = (minutos?: number) => (minutos ? `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}` : undefined);
export const todosFilmes = () => listar<Filme>('filmes');
