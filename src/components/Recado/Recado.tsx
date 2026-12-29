import { obter, salvar } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import './Recado.css';

export function Recado() {
  useVersaoDados();
  const texto = obter<{ texto: string }>('config', 'recado')?.texto ?? '';
  return (
    <Cartao titulo="Anotações">
      <textarea className="recado" aria-label="Anotações" placeholder="Ideias, lembretes, um recado pra você…" maxLength={2000}
        value={texto} onChange={(e) => void salvar('config', 'recado', { texto: e.target.value })} />
    </Cartao>
  );
}
