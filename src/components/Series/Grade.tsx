import { Tv } from 'lucide-react';
import { exibidosDe, faltamDe, vistosDe, type Serie } from '../../data/seriesModelo';
import { serieComGente } from '../../data/companhia';
import { SeloCompanhia } from '../Pessoas/Pessoas';
import { imagemTmdb } from '../../data/tmdb';

export function andamento(s: Serie) {
  const faltam = faltamDe(s);
  if (s.situacao === 'emdia' && faltam > 0) return `${faltam} ${faltam === 1 ? 'novo' : 'novos'}`;
  if (s.situacao === 'finalizada' || s.situacao === 'quero') return s.ano;
  return `${vistosDe(s)} de ${exibidosDe(s)}`;
}

/** Quanto da série já foi visto, do que foi ao ar. */
const porcento = (s: Serie) => (exibidosDe(s) ? Math.floor((vistosDe(s) / exibidosDe(s)) * 100) : 0);

export function Grade({ itens, abrir, detalhe = andamento }: { itens: { id: string; dados: Serie }[]; abrir: (id: string) => void; detalhe?: (s: Serie) => string | undefined }) {
  return (
    <ul className="series__grade">
      {itens.map(({ id, dados }) => (
        <li key={id}>
          <button type="button" onClick={() => abrir(id)} title={dados.nome}>
            <span className="series__capa">{dados.capa ? <img src={imagemTmdb(dados.capa, 342)} alt="" loading="lazy" /> : <Tv size={28} aria-hidden />}{serieComGente(dados) && <SeloCompanhia />}</span>
            <strong>{dados.nome}</strong>
            <span className="series__barra">
              <progress value={porcento(dados)} max={100} aria-label="Quanto já viu" />
              <small>{porcento(dados)}%</small>
            </span>
            <small>{detalhe(dados)}</small>
          </button>
        </li>
      ))}
    </ul>
  );
}
