import { CATEGORIAS_PADRAO, categoriaDe, type Categoria } from '../../data/agendaModelo';
import { obter, salvar } from '../../data/armazem';
import { useEspaco, useEspacos } from '../../data/espaco';
import { useVersaoDados } from '../../data/useDados';

export function useCategorias() {
  useVersaoDados();
  const espaco = useEspaco();
  const salvas = obter<{ categorias: Categoria[] }>('config', 'agenda')?.categorias;
  // Legendas salvas antes dos símbolos ganham o símbolo padrão do grupo.
  const categorias = salvas?.map((c) => ({ ...c, cor: c.id === 'cartoes' && c.cor === '#c94f4f' ? '#c99a1e' : c.cor, simbolo: c.simbolo ?? CATEGORIAS_PADRAO.find((p) => p.id === c.id)?.simbolo })) ?? CATEGORIAS_PADRAO;
  // Legenda salva antes das finanças na agenda ganha o grupo delas.
  const novas = CATEGORIAS_PADRAO.filter((p) => p.id === 'contas' && !categorias.some((c) => c.id === p.id));
  // Todo espaço tem um grupo com o mesmo código, e a cor do espaço vale para ele.
  const { espacos } = useEspacos();
  const faltam: Categoria[] = espacos.filter((e) => !categorias.some((c) => c.id === e.id)).map((e) => ({ id: e.id, nome: e.nome, cor: e.cor, palavras: e.nome.replace(/,/g, ' ') }));
  const todas = [...faltam, ...novas, ...categorias].map((c) => ({ ...c, cor: espacos.find((e) => e.id === c.id)?.cor ?? c.cor }));
  // No espaço pessoal vale o que está visível na legenda; no de trabalho, só o grupo dele.
  const visivel = (e: Parameters<typeof categoriaDe>[0]) => {
    const c = categoriaDe(e, todas);
    return espaco === 'pessoal' ? !c.oculta : c.id === espaco;
  };
  return { categorias: todas, visivel, guardar: (novas: Categoria[]) => void salvar('config', 'agenda', { categorias: novas }) };
}
