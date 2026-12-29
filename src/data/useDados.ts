import { useSyncExternalStore } from 'react';
import { assinar, lerVersao } from './armazem';

/** Faz o componente atualizar quando qualquer dado mudar. */
export const useVersaoDados = () => useSyncExternalStore(assinar, lerVersao);
