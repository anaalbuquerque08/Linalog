import './Seletor.css';

interface Props<T extends string> {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; rotulo: string }[];
  aoMudar: (valor: T) => void;
}

export function Seletor<T extends string>({ rotulo, valor, opcoes, aoMudar }: Props<T>) {
  return (
    <label className="seletor">
      <span className="seletor__rotulo">{rotulo}</span>
      <select className="seletor__caixa" value={valor} onChange={(e) => aoMudar(e.target.value as T)}>
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}
