import { useState } from 'react';
import { DURACOES, type Filtro, type Modo } from '../../data/jogosModelo';
import { capaReserva } from '../../data/steam';
import { Botao } from '../Botao/Botao';
import { lerEstilo, variaveisDaJanela } from './estiloJanela';
import { Janela } from './Janela';

const MODOS: { valor: Modo; rotulo: string }[] = [
  { valor: 'sozinha', rotulo: 'Single player' },
  { valor: 'amigos', rotulo: 'Multiplayer' },
  { valor: 'dupla', rotulo: 'Cooperativo' },
];

export const SEM_FILTRO: Filtro = { modos: [], duracao: 0, generos: [] };
export const quantosFiltros = (f: Filtro) => f.modos.length + f.generos.length + (f.duracao ? 1 : 0);

const alternar = <T,>(lista: T[], valor: T) => (lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]);
const quantos = (n: number) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;

interface Props {
  filtro: Filtro;
  aoMudar: (f: Filtro) => void;
  generos: string[];
  quantidade: number;
  total: number;
  /** Jogo cuja arte fica no topo */
  appid?: number;
  aviso?: string;
  aoFechar: () => void;
}

/** Mesma cara da janela do jogo, inclusive o que a pessoa personalizou nela. */
export function Filtros({ filtro, aoMudar, generos, quantidade, total, appid, aviso, aoFechar }: Props) {
  const estilo = lerEstilo();
  const [semArte, setSemArte] = useState<number>();
  // A arte escolhida ao abrir fica: não troca a cada toque num filtro.
  const [arte] = useState(appid);

  return (
    <Janela titulo="Filtrar jogos" aoFechar={aoFechar} estilo={variaveisDaJanela(estilo)}
      topo={estilo.arte === 'sem' ? undefined : (arte && semArte !== arte ? <img className={`ficha__arte ficha__arte--${estilo.arte}`} src={capaReserva(arte)} alt="" onError={() => setSemArte(arte)} /> : undefined)}>
      <div className="ficha__dados">
        <p className="ficha__resumo" role="status">
          {quantidade === total ? quantos(total) : `${quantidade} de ${quantos(total)}`}
        </p>

        <div className="ficha__situacao">
          <div>
            <h3>Como se joga</h3>
            <div className="ficha__chips">
              {MODOS.map((m) => (
                <button key={m.valor} type="button" aria-pressed={filtro.modos.includes(m.valor)}
                  onClick={() => aoMudar({ ...filtro, modos: alternar(filtro.modos, m.valor) })}>{m.rotulo}</button>
              ))}
            </div>
          </div>
          <div>
            <h3>Duração</h3>
            <div className="ficha__chips">
              {DURACOES.map((d, n) => (
                <button key={d.rotulo} type="button" aria-pressed={filtro.duracao === n} onClick={() => aoMudar({ ...filtro, duracao: n })}>{d.rotulo}</button>
              ))}
            </div>
          </div>
        </div>

        {generos.length > 0 && (
          <div className="ficha__situacao">
            <div>
              <h3>Gênero</h3>
              <div className="ficha__chips">
                {generos.map((g) => (
                  <button key={g} type="button" aria-pressed={filtro.generos.includes(g)}
                    onClick={() => aoMudar({ ...filtro, generos: alternar(filtro.generos, g) })}>{g}</button>
                ))}
              </div>
            </div>
          </div>
        )}
        {aviso && <p className="ficha__resumo ficha__dica">{aviso}</p>}

        <Botao onClick={aoFechar}>Ver {quantos(quantidade)}</Botao>
        {quantosFiltros(filtro) > 0 && <button type="button" className="jogos__link" onClick={() => aoMudar(SEM_FILTRO)}>Limpar filtros</button>}
      </div>
    </Janela>
  );
}
