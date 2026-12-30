import type { Item } from '../../data/jogosModelo';
import { Carrossel } from '../Carrossel/Carrossel';
import { CapaJogo } from './CapaJogo';
import { horas } from './FichaJogo';

/** Três à vista; os outros vêm arrastando. Os jogados há menos tempo ficam na frente. */
export function Destaques({ titulo, itens, abrir }: { titulo: string; itens: Item[]; abrir: (id: string) => void }) {
  return (
    <section className="jogos__secao">
      <h2>{titulo}</h2>
      <Carrossel total={itens.length} porVez={3} className="destaques__fila">
        {itens.map((i) => (
          <li key={i.id}>
            <button type="button" className="destaque" onClick={() => abrir(i.id)}>
              <CapaJogo item={i} />
              <span><strong>{i.nome}</strong>{i.minutos !== undefined && <span>{horas(i.minutos)} jogadas</span>}{i.manual && <span>{i.manual.plataforma}</span>}</span>
            </button>
          </li>
        ))}
      </Carrossel>
    </section>
  );
}
