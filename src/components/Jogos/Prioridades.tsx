import { Star } from 'lucide-react';
import type { Item } from '../../data/jogosModelo';
import { Botao } from '../Botao/Botao';
import { CapaJogo } from './CapaJogo';
import { lerEstilo, variaveisDaJanela } from './estiloJanela';
import { marcar } from './FichaJogo';
import { Janela } from './Janela';

/** Escolhe, dentro do backlog, o que a pessoa quer jogar primeiro. */
export function Prioridades({ itens, aoFechar }: { itens: Item[]; aoFechar: () => void }) {
  const quantas = itens.filter((i) => i.prioridade).length;

  return (
    <Janela titulo="Prioridades" aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <div className="ficha__dados">
        <p className="ficha__resumo">Toque no que você quer jogar primeiro.</p>
        <ul className="prioridades">
          {itens.map((i) => (
            <li key={i.id}>
              <button type="button" aria-pressed={Boolean(i.prioridade)} title={i.nome} onClick={() => marcar(i.id, { prioridade: !i.prioridade })}>
                <CapaJogo item={i} />
                <span>{i.nome}</span>
                {i.prioridade && <Star size={16} fill="currentColor" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
        <Botao onClick={aoFechar}>{quantas === 0 ? 'Pronto' : `Pronto · ${quantas} ${quantas === 1 ? 'prioridade' : 'prioridades'}`}</Botao>
      </div>
    </Janela>
  );
}
