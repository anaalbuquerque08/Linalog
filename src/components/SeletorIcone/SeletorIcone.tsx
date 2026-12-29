import { Icone } from '../Icone/Icone';
import { ICONES, type NomeIcone } from '../Icone/catalogo';
import './SeletorIcone.css';

export function SeletorIcone({ valor, aoEscolher }: { valor: NomeIcone; aoEscolher: (nome: NomeIcone) => void }) {
  return (
    <div className="seletor-icone">
      {(Object.keys(ICONES) as NomeIcone[]).map((nome) => (
        <button
          key={nome}
          type="button"
          className="seletor-icone__item"
          aria-label={nome}
          aria-pressed={nome === valor}
          onClick={() => aoEscolher(nome)}
        >
          <Icone nome={nome} />
        </button>
      ))}
    </div>
  );
}
