import { Botao } from '../Botao/Botao';
import { Campo } from '../Campo/Campo';
import './CorOpcional.css';

interface Props {
  rotulo: string;
  /** Vazio significa automática */
  valor: string;
  sugestao: string;
  aoMudar: (cor: string) => void;
}

export function CorOpcional({ rotulo, valor, sugestao, aoMudar }: Props) {
  return (
    <div className="cor-opcional">
      <Campo rotulo={rotulo} type="color" value={valor || sugestao} onChange={(e) => aoMudar(e.target.value)} />
      <Botao variante="suave" aria-pressed={!valor} onClick={() => aoMudar('')}>
        {valor ? 'Voltar ao automático' : 'Automática'}
      </Botao>
    </div>
  );
}
