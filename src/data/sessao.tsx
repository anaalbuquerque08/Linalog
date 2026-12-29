import { createContext, useContext } from 'react';

export interface Sessao {
  /** null no modo "só neste aparelho" */
  email: string | null;
  sincronizando: boolean;
  erroSincronizacao: string;
  sincronizarAgora: () => Promise<unknown>;
  sair: () => Promise<void>;
  refazerQuestionario: () => void;
}

export const ContextoSessao = createContext<Sessao | null>(null);

export function useSessao(): Sessao {
  const sessao = useContext(ContextoSessao);
  if (!sessao) throw new Error('useSessao precisa estar dentro do Portao');
  return sessao;
}
