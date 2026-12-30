// Procura as capas e os gêneros que faltam; continua mesmo se a pessoa sair da tela.
import { listar, obter, salvar } from '../../data/armazem';
import { buscarCapa } from '../../data/livrosBusca';
import type { Livro } from '../../data/livrosModelo';

let procurando = false;

const falta = (l: Livro) => !l.capa || !l.generos?.length;

/** Sozinha, procura cada livro uma vez só; `tudo` tenta de novo os que ficaram sem. */
export async function buscarCapas(avisar: (t: string) => void, tudo = false) {
  if (procurando) return;
  const tentadas = new Set(obter<{ ids: string[] }>('config', 'livrosBuscados')?.ids);
  const sem = listar<Livro>('livros').filter((m) => falta(m.dados) && (tudo || !tentadas.has(m.id)));
  if (!sem.length) return;
  procurando = true;
  let achados = 0;
  for (const [n, { id, dados }] of sem.entries()) {
    avisar(`Procurando capas e gêneros… ${n + 1} de ${sem.length}`);
    const achado = await buscarCapa(dados).catch(() => undefined);
    const atual = obter<Livro>('livros', id);
    if (achado && atual) {
      await salvar('livros', id, {
        ...atual,
        ...(!atual.capa && achado.capa && { capa: achado.capa }),
        ...(!atual.sinopse && achado.sinopse && { sinopse: achado.sinopse }),
        ...(!atual.generos?.length && achado.generos?.length && { generos: achado.generos }),
      });
      achados++;
    }
    tentadas.add(id);
    await salvar('config', 'livrosBuscados', { ids: [...tentadas] });
    // A busca recusa pedidos muito seguidos.
    await new Promise((ok) => setTimeout(ok, 3100));
  }
  procurando = false;
  avisar(`Achei ${achados} de ${sem.length}. O que faltar dá para completar na ficha do livro.`);
}
