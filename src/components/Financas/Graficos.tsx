// Os desenhos dos relatórios: pizza para as partes de um total, colunas para comparar.
import { dinheiro } from '../../data/financas';

export interface Fatia {
  nome: string;
  valor: number;
  cor?: string;
  /** Nas colunas: a parte que pesa mais fica cheia e o resto, apagado. */
  forte?: number;
}

const CORES = ['#3b7a8c', '#c4704f', '#7a5aa8', '#6f8f4a', '#c99a3b'];
const RESTO = '#8a8a80';

/** Até cinco fatias com nome; o que passar disso vira "Outros". A legenda diz tudo sem depender da cor. */
export function Pizza({ itens }: { itens: Fatia[] }) {
  const ordem = [...itens].sort((a, b) => b.valor - a.valor);
  const fatias = ordem.slice(0, 5).map((f, i) => ({ ...f, cor: f.cor ?? CORES[i] }));
  const resto = ordem.slice(5).reduce((t, f) => t + f.valor, 0);
  if (resto) fatias.push({ nome: 'Outros', valor: resto, cor: RESTO });
  const total = fatias.reduce((t, f) => t + f.valor, 0);
  if (!total) return null;
  let antes = 0;
  const partes = fatias.map((f) => {
    const de = (antes / total) * 360;
    antes += f.valor;
    const ate = (antes / total) * 360;
    // Um fio vazio separa as fatias.
    return `${f.cor} ${de}deg ${Math.max(de, ate - 1.5)}deg, transparent 0 ${ate}deg`;
  });

  return (
    <div className="pizza">
      <div className="pizza__roda" style={{ background: `conic-gradient(${partes.join(', ')})` }} aria-hidden />
      <ul>
        {fatias.map((f) => (
          <li key={f.nome}>
            <i style={{ background: f.cor }} aria-hidden />
            <span>{f.nome} <small>{Math.round((f.valor / total) * 100)}%</small></span>
            <b>{dinheiro(f.valor)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Com `escolher`, cada coluna vira um botão: passar o mouse ou tocar mostra o que há nela. */
export function Colunas({ itens, atual, escolher }: { itens: Fatia[]; atual?: string; escolher?: (nome: string) => void }) {
  const maior = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <ul className="colunas">
      {itens.map((i) => {
        const dentro = (
          <>
            <b>{dinheiro(i.valor)}</b>
            <span>
              {i.forte !== undefined && i.valor > i.forte && <i className="colunas__fraco" style={{ height: `${((i.valor - i.forte) / maior) * 100}%` }} />}
              <i style={{ height: `${((i.forte ?? i.valor) / maior) * 100}%` }} />
            </span>
            <small>{i.nome}</small>
          </>
        );
        return (
          <li key={i.nome}>
            {escolher ? <button type="button" aria-pressed={atual === i.nome} onClick={() => escolher(i.nome)} onPointerEnter={(e) => e.pointerType === 'mouse' && escolher(i.nome)} onFocus={() => escolher(i.nome)}>{dentro}</button> : dentro}
          </li>
        );
      })}
    </ul>
  );
}
