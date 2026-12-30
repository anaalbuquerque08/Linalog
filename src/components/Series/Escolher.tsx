import { Check, Search, Tv } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { imagemTmdb } from '../../data/tmdb';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';

const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Grade de pôsteres para pôr ou tirar várias séries de uma vez. */
export function Escolher<T extends { nome: string; capa?: string }>({ titulo, itens, tem, alternar, aoFechar, marca = <Check size={18} aria-hidden /> }: {
  titulo: string;
  itens: { id: string; dados: T }[];
  tem: (s: T) => boolean;
  alternar: (id: string) => void;
  aoFechar: () => void;
  /** O desenho do selo nas escolhidas. */
  marca?: ReactNode;
}) {
  const [busca, setBusca] = useState('');
  const achadas = [...itens].sort((a, b) => a.dados.nome.localeCompare(b.dados.nome, 'pt-BR')).filter((m) => simples(m.dados.nome).includes(simples(busca)));
  const escolhidas = itens.filter((m) => tem(m.dados)).length;
  return (
    <Janela titulo={titulo} aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <div className="ficha__dados">
        <div className="escolher__topo">
          <label className="escolher__busca">
            <Search size={18} aria-hidden />
            <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar na minha lista…" aria-label="Procurar na minha lista" />
          </label>
          <span aria-live="polite">{escolhidas} {escolhidas === 1 ? 'escolhida' : 'escolhidas'}</span>
        </div>
        <ul className="grade-escolher">
          {achadas.map(({ id, dados }) => (
            <li key={id}>
              <label>
                <input type="checkbox" checked={tem(dados)} onChange={() => alternar(id)} />
                <span className="escolher__capa">
                  {dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" decoding="async" /> : <Tv size={32} aria-hidden />}
                  <i>{marca}</i>
                </span>
                <span className="escolher__nome">{dados.nome}</span>
              </label>
            </li>
          ))}
        </ul>
        {achadas.length === 0 && <p className="jogos__nota">Nenhuma série com esse nome.</p>}
      </div>
    </Janela>
  );
}
