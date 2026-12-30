import { Tv } from 'lucide-react';
import { Link } from 'react-router';
import { exibidosDe, ondeVer, recencia, vistosDe, type Serie } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import './UltimoJogo.css';

export type Vista = { id: string; dados: Serie };

/** A série em que a pessoa marcou um episódio por último. */
export const ultimaVista = (series: Vista[]) =>
  series.filter((m) => vistosDe(m.dados) > 0).sort((a, b) => recencia(b.dados) - recencia(a.dados))[0];

/** O episódio mais adiantado que já foi marcado. */
function ate(s: Serie) {
  const temporada = Math.max(...Object.keys(s.vistos).filter((t) => s.vistos[t].length > 0).map(Number));
  return `Até T${temporada} E${Math.max(...s.vistos[temporada])}`;
}

export function UltimaSerie({ id, dados }: Vista) {
  const arte = imagemTmdb(dados.fundo, 780) ?? imagemTmdb(dados.capa, 342);
  return (
    <Link className="cartao ultimo-jogo" to={`/midia?ver=series&serie=${id}`}>
      {arte ? <img src={arte} alt="" /> : <Tv className="ultimo-jogo__icone" size={48} aria-hidden />}
      <div className="ultimo-jogo__texto">
        <span className="ultimo-jogo__selo"><Tv size={18} aria-hidden /> Assistido por último</span>
        <h2>{dados.nome}</h2>
        <p>{[ate(dados), ondeVer(dados)].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</p>
        <progress value={vistosDe(dados)} max={exibidosDe(dados) || 1} aria-label="Episódios vistos" />
      </div>
    </Link>
  );
}
