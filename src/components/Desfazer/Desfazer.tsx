import { Undo2 } from 'lucide-react';
import { desfazer, podeDesfazer } from '../../data/desfazer';
import './Desfazer.css';

/** Aparece no rodapé da ficha depois de uma mudança. */
export function Desfazer({ colecao, id }: { colecao: string; id: string }) {
  if (!podeDesfazer(colecao, id)) return null;
  return (
    <button type="button" className="desfazer" onClick={() => desfazer(colecao, id)}>
      <span><Undo2 size={16} aria-hidden /></span> Desfazer
    </button>
  );
}
