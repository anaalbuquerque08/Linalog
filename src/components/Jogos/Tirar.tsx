import { X } from 'lucide-react';

/** O "×" no canto da capa: tira o jogo daquela lista, sem apagar o jogo. */
export function Tirar({ nome, aoTirar }: { nome: string; aoTirar: () => void }) {
  return (
    <button type="button" className="jogo-item__tirar" aria-label={`Tirar ${nome} daqui`} title="Tirar daqui"
      onClick={() => confirm(`Tirar “${nome}” daqui? O jogo continua na biblioteca.`) && aoTirar()}>
      <X size={14} aria-hidden />
    </button>
  );
}
