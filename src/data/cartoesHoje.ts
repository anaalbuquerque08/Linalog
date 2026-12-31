// Quais cartões a tela Hoje tem e em que ordem a pessoa quer vê-los.
import type { Preferencias } from '../theme/preferencias';
import type { Perfil } from './modelos';

export function cartoesDoPerfil(perfil: Perfil | undefined) {
  const quer = (id: 'agenda' | 'trabalho') => perfil?.acompanhar.includes(id);
  return [
    { id: 'tarefas', rotulo: 'Tarefas de hoje' },
    ...(quer('trabalho') ? [{ id: 'trabalho', rotulo: 'Tarefas do trabalho' }] : []),
    { id: 'contas', rotulo: 'Contas a pagar' },
    { id: 'agua', rotulo: 'Água' },
    { id: 'jogando', rotulo: 'Jogo' },
    { id: 'assistindo', rotulo: 'Série' },
    { id: 'lendo', rotulo: 'Livro' },
    { id: 'novidades', rotulo: 'Novidades' },
    { id: 'destaque', rotulo: 'Destaque' },
    { id: 'recado', rotulo: 'Anotações' },
    { id: 'mural', rotulo: 'Minha foto' },
    ...(quer('agenda') ? [{ id: 'agenda', rotulo: 'Agenda do dia' }] : []),
    { id: 'calendario', rotulo: 'Calendário' },
  ];
}

export function ordenarCartoes<T extends { id: string }>(cartoes: T[], p: Preferencias) {
  // Cartões novos entram ao lado do jogo, mesmo em quem já arrumou a tela.
  const depoisDoJogo: Record<string, number> = { assistindo: 0.1, lendo: 0.15, novidades: 0.2, destaque: 0.25 };
  const posicao = (c: T) => {
    const i = p.cartoesOrdem.indexOf(c.id);
    const jogo = p.cartoesOrdem.indexOf('jogando');
    if (i < 0 && jogo >= 0 && depoisDoJogo[c.id]) return jogo + depoisDoJogo[c.id];
    return i < 0 ? p.cartoesOrdem.length + cartoes.indexOf(c) : i;
  };
  const ordenados = [...cartoes].sort((a, b) => posicao(a) - posicao(b));
  return {
    visiveis: ordenados.filter((c) => !p.cartoesOcultos.includes(c.id)),
    ocultos: ordenados.filter((c) => p.cartoesOcultos.includes(c.id)),
  };
}
