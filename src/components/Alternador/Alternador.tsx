import './Alternador.css';

interface Props<T extends string> {
  rotulo: string;
  valor: T;
  opcoes: { valor: T; rotulo: string }[];
  aoMudar: (valor: T) => void;
}

/** Controle segmentado para escolher uma entre poucas opções. */
export function Alternador<T extends string>({ rotulo, valor, opcoes, aoMudar }: Props<T>) {
  return (
    <fieldset className="alternador">
      <legend className="alternador__rotulo">{rotulo}</legend>
      <div className="alternador__trilho">
        {opcoes.map((o) => (
          <label key={o.valor} className="alternador__opcao">
            <input type="radio" name={rotulo} checked={valor === o.valor} onChange={() => aoMudar(o.valor)} />
            <span>{o.rotulo}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
