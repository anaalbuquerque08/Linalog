// Uma soma escrita linha a linha, e listas separadas por dia.
import { Fragment, type ReactNode } from 'react';

export function Conta({ linhas, total }: { linhas: { rotulo: string; valor: string; abrir?: () => void }[]; total: { rotulo: string; valor: string; falta?: boolean } }) {
  return (
    <div className="conta">
      {linhas.map((l) => {
        const dentro = <><span>{l.rotulo}</span><span>{l.valor}</span></>;
        return l.abrir ? <button key={l.rotulo} type="button" onClick={l.abrir}>{dentro}</button> : <p key={l.rotulo}>{dentro}</p>;
      })}
      <p className={`conta__total ${total.falta ? 'balanco--faltou' : ''}`}><span>{total.rotulo}</span><span>{total.valor}</span></p>
    </div>
  );
}

const nomeDoDia = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Os itens já vêm ordenados por data; cada dia ganha um cabeçalho. */
export function PorDia<T extends { data: string }>({ itens, chave, children }: { itens: T[]; chave: (item: T) => string; children: (item: T) => ReactNode }) {
  return (
    <ul className="gastos">
      {itens.map((item, i) => (
        <Fragment key={chave(item)}>
          {item.data !== itens[i - 1]?.data && <li className="gastos__dia">{nomeDoDia(item.data)}</li>}
          <li>{children(item)}</li>
        </Fragment>
      ))}
    </ul>
  );
}
