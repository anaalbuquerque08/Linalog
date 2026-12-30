import { useTema } from '../../theme/ContextoTema';
import { Companheiro } from '../Companheiro/Companheiro';
import './DicaDoDia.css';

/** O companheiro no rodapé da barra lateral do visual Floresta. */
export function DicaDoDia() {
  const { preferencias: p } = useTema();
  if (p.visual !== 'floresta' || p.companheiro === 'nenhum') return null;

  return (
    <aside className="dica">
      <div className="dica__amigo">
        <Companheiro tipo={p.companheiro} />
      </div>
    </aside>
  );
}
