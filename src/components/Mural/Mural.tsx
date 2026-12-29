import { obter } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import './Mural.css';

export function Mural() {
  useVersaoDados();
  const legenda = obter<{ texto: string }>('config', 'legenda')?.texto ?? '';
  return (
    <Cartao>
      <ImagemEditavel chave="mural" rotulo="a foto do mural" className="mural__foto">
        <p className="mural__vazio">Escolha uma foto em Personalizar.</p>
      </ImagemEditavel>
      {legenda && <p className="mural__legenda">{legenda}</p>}
    </Cartao>
  );
}
