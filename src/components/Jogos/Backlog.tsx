import { Dices, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { aoDesmarcar, type Item } from '../../data/jogosModelo';
import { CapaJogo } from './CapaJogo';
import { marcar } from './FichaJogo';
import { Prioridades } from './Prioridades';
import { Sorteio } from './Sorteio';
import { Tirar } from './Tirar';
import { useDuracoes } from './useDuracoes';

export function Backlog({ itens, mostrados, abrir, adicionar }: { itens: Item[]; mostrados: Item[]; abrir: (id: string) => void; adicionar: () => void }) {
  const [janela, setJanela] = useState<'sorteio' | 'prioridades'>();
  const aviso = useDuracoes(itens);
  const prioridades = mostrados.filter((i) => i.prioridade);
  const fila = mostrados.filter((i) => !i.prioridade);

  const grade = (lista: Item[]) => (
    <ul className="jogos__grade">
      {lista.map((i) => (
        <li key={i.id} className="jogo-item">
          <button type="button" className="jogo" onClick={() => abrir(i.id)}>
            <CapaJogo item={i} />
            <span className="jogo__nome">{i.nome}</span>
            {i.duracao && <small className="jogo__tempo">{i.duracao} h</small>}
          </button>
          <Tirar nome={i.nome} aoTirar={() => marcar(i.id, { ...aoDesmarcar('backlog'), prioridade: false })} />
        </li>
      ))}
    </ul>
  );

  return (
    <section className="jogos__secao">
      <div className="listas__topo">
        <h2>Backlog</h2>
        <button type="button" onClick={adicionar}><Plus size={16} aria-hidden /> Adicionar jogos</button>
      </div>

      {aviso && <p className="jogos__nota" role="status">{aviso}</p>}

      {itens.length === 0 ? (
        <p className="jogos__nota">Seu backlog está vazio. Adicione os jogos que você quer jogar.</p>
      ) : (
        <>
          <div className="backlog__botoes">
            <button type="button" onClick={() => setJanela('sorteio')}><Dices size={40} strokeWidth={1.5} aria-hidden />Sortear</button>
            <button type="button" onClick={() => setJanela('prioridades')}><Star size={40} strokeWidth={1.5} aria-hidden />Prioridades</button>
          </div>

          {prioridades.length > 0 ? (
            <>
              <h3 className="backlog__grupo">Prioridades</h3>
              {grade(prioridades)}
              {fila.length > 0 && <h3 className="backlog__grupo">Na fila</h3>}
              {grade(fila)}
            </>
          ) : grade(fila)}
        </>
      )}

      {janela === 'sorteio' && <Sorteio itens={itens} abrir={(id) => { setJanela(undefined); abrir(id); }} aoFechar={() => setJanela(undefined)} />}
      {janela === 'prioridades' && <Prioridades itens={itens} aoFechar={() => setJanela(undefined)} />}
    </section>
  );
}
