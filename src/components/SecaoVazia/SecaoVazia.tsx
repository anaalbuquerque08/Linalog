import type { Secao } from '../../app/secoes';
import { Cartao } from '../Cartao/Cartao';
import { IconeSecao } from '../IconeSecao/IconeSecao';
import { Pagina } from '../Pagina/Pagina';
import './SecaoVazia.css';

export function SecaoVazia({ secao, texto }: { secao: Secao; texto: string }) {
  return (
    <Pagina titulo={secao.rotulo}>
      <Cartao>
        <div className="secao-vazia">
          <span className="secao-vazia__icone">
            <IconeSecao secao={secao} tamanho={32} />
          </span>
          <p>{texto}</p>
        </div>
      </Cartao>
    </Pagina>
  );
}
