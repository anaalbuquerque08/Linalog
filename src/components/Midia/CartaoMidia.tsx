import { Link } from 'react-router';
import { obter } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import './CartaoMidia.css';
import { UltimoJogo } from './UltimoJogo';

/** O cartão "Jogo": sempre o último jogado, sem preencher nada à mão. */
export function CartaoJogo() {
  useVersaoDados();
  const ultimo = obter<{ ultimo?: { appid: number; nome: string; minutos: number } }>('config', 'steam')?.ultimo;

  if (ultimo) return <UltimoJogo {...ultimo} />;

  return (
    <Cartao titulo="Jogo">
      <p>Aparece sozinho quando a Steam está conectada. <Link to="/personalizar?aba=conexoes">Conectar</Link></p>
    </Cartao>
  );
}
