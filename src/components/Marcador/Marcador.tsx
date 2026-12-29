import './Marcador.css';

interface Props {
  rotulo: string;
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
}

export function Marcador({ rotulo, marcado, aoMudar }: Props) {
  return (
    <label className="marcador">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} />
      <span>{rotulo}</span>
    </label>
  );
}
