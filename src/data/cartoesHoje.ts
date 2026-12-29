// Quais cartões a tela Hoje tem e em que ordem a pessoa quer vê-los.
import type { Preferencias } from '../theme/preferencias';
import type { Perfil } from './modelos';

export function cartoesDoPerfil(perfil: Perfil | undefined) {
  const quer = (id: 'agenda' | 'trabalho') => perfil?.acompanhar.includes(id);
  return [
    { id: 'tarefas', rotulo: 'Tarefas de hoje' },
    ...(quer('trabalho') ? [{ id: 'trabalho', rotulo: 'Tarefas do trabalho' }] : []),
    { id: 'agua', rotulo: 'Água' },
    { id: 'lendo', rotulo: 'Leitura' },
    { id: 'jogando', rotulo: 'Jogo' },
    { id: 'recado', rotulo: 'Anotações' },
    { id: 'mural', rotulo: 'Minha foto' },
    ...(quer('agenda') ? [{ id: 'agenda', rotulo: 'Agenda do dia' }] : []),
    { id: 'calendario', rotulo: 'Calendário' },
  ];
}

export function ordenarCartoes<T extends { id: string }>(cartoes: T[], p: Preferencias) {
  const posicao = (c: T) => {
    const i = p.cartoesOrdem.indexOf(c.id);
    return i < 0 ? p.cartoesOrdem.length + cartoes.indexOf(c) : i;
  };
  const ordenados = [...cartoes].sort((a, b) => posicao(a) - posicao(b));
  return {
    visiveis: ordenados.filter((c) => !p.cartoesOcultos.includes(c.id)),
    ocultos: ordenados.filter((c) => p.cartoesOcultos.includes(c.id)),
  };
}
