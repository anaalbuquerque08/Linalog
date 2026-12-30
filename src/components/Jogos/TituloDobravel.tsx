import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { obter, salvar } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';

/** Seção que abre e fecha pela setinha. Começa fechada, e a escolha fica guardada. */
export function useDobra(nome: string, inicial = false) {
  useVersaoDados();
  const aberta = obter<{ aberta: boolean }>('config', nome)?.aberta ?? inicial;
  return [aberta, () => void salvar('config', nome, { aberta: !aberta })] as const;
}

export function TituloDobravel({ aberta, alternar, children }: { aberta: boolean; alternar: () => void; children: ReactNode }) {
  return (
    <h2>
      <button type="button" className="dobra" aria-expanded={aberta} onClick={alternar}>
        {children}
        <ChevronDown size={18} aria-hidden />
      </button>
    </h2>
  );
}
