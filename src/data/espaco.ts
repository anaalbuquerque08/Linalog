// Os espaços do app: o pessoal, sempre, e os que a pessoa criar. O escolhido vale só para este aparelho.
import { useSyncExternalStore } from 'react';
import { obter, salvar } from './armazem';
import { useVersaoDados } from './useDados';

/** O que um espaço pode mostrar. */
export const ITENS = [
  { id: 'tarefas', nome: 'Tarefas' },
  { id: 'compromissos', nome: 'Próximos compromissos' },
  { id: 'calendario', nome: 'Calendário do mês' },
  { id: 'agenda', nome: 'Aba Agenda' },
] as const;

export type Item = (typeof ITENS)[number]['id'];

export interface Espaco {
  id: string;
  nome: string;
  cor: string;
  itens: Item[];
}

export const PESSOAL = 'pessoal';

/** "Mandinga" vira "mandinga": o mesmo código liga o espaço ao grupo da agenda. */
export const idDoEspaco = (nome: string) =>
  nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function useEspacos() {
  useVersaoDados();
  const espacos = obter<{ lista: Espaco[] }>('config', 'espacos')?.lista ?? [];
  return { espacos, guardar: (lista: Espaco[]) => void salvar('config', 'espacos', { lista }) };
}

const CHAVE = 'linalog:espaco';
const ouvintes = new Set<() => void>();
let escolhido = localStorage.getItem(CHAVE) ?? PESSOAL;

export function trocarEspaco(novo: string): void {
  escolhido = novo;
  localStorage.setItem(CHAVE, novo);
  ouvintes.forEach((f) => f());
}

/** O espaço aberto; se o escolhido não existir mais, volta ao pessoal. */
export function useEspaco(): string {
  const id = useSyncExternalStore((f) => (ouvintes.add(f), () => void ouvintes.delete(f)), () => escolhido);
  return useEspacos().espacos.some((e) => e.id === id) ? id : PESSOAL;
}
