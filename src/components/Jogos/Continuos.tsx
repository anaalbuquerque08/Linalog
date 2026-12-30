import type { Item } from '../../data/jogosModelo';
import { Carrossel } from '../Carrossel/Carrossel';
import { CapaJogo } from './CapaJogo';
import { TituloDobravel, useDobra } from './TituloDobravel';

/** Jogos sem final (multiplayer e afins): fileira que se arrasta e que a pessoa abre quando quer. */
export function Continuos({ itens, abrir }: { itens: Item[]; abrir: (id: string) => void }) {
  const [aberta, alternar] = useDobra('ongoing');

  return (
    <section className="jogos__secao">
      <TituloDobravel aberta={aberta} alternar={alternar}>Ongoing · {itens.length}</TituloDobravel>
      {aberta && (
        <Carrossel total={itens.length} porVez={6} className="continuos">
          {itens.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => abrir(i.id)} title={i.nome}>
                <CapaJogo item={i} />
                <span>{i.nome}</span>
              </button>
            </li>
          ))}
        </Carrossel>
      )}
    </section>
  );
}
