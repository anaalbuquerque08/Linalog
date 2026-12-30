// Marcas de um lançamento: parcela antecipada e gasto da empresa.
import { Briefcase, FastForward } from 'lucide-react';
import { EMPRESAS, type Lancamento } from '../../data/financasModelo';

export function Selos({ l }: { l: Lancamento }) {
  if (!l.antecipada && !l.empresa) return null;
  return (
    <span className="selos">
      {l.antecipada && <span className="selo"><FastForward size={11} aria-hidden /> Antecipada</span>}
      {l.empresa && <span className="selo"><Briefcase size={11} aria-hidden /> {EMPRESAS[l.empresa]} · {l.reembolsado ? 'reembolsado' : 'a receber'}</span>}
    </span>
  );
}
