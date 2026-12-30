import { Star } from 'lucide-react';
import { RECOMENDA, temOpiniao, type Serie } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import { TituloDobravel, useDobra } from '../Jogos/TituloDobravel';

/** Tudo o que a pessoa escreveu ou respondeu sobre as séries. */
export function ResenhasSeries({ minhas, abrir, dobra = 'resenhas-series', vazio = 'Abra uma série e toque em “Minha opinião”.' }: {
  minhas: { id: string; dados: Pick<Serie, 'nome' | 'capa' | 'nota' | 'opiniao' | 'resenha' | 'mexida'> }[];
  abrir: (id: string) => void;
  dobra?: string;
  vazio?: string;
}) {
  const [aberta, alternar] = useDobra(dobra);
  const escritas = minhas.filter((m) => temOpiniao(m.dados)).sort((a, b) => b.dados.mexida - a.dados.mexida);
  return (
    <section className="jogos__secao">
      <TituloDobravel aberta={aberta} alternar={alternar}>Minhas resenhas · {escritas.length}</TituloDobravel>
      {aberta && (escritas.length === 0 ? <p className="jogos__nota">{vazio}</p> : (
        <ul className="resenhas">
          {escritas.map(({ id, dados: s }) => {
            const o = s.opiniao ?? {};
            const fatos = [RECOMENDA.find((r) => r.valor === o.recomenda)?.rotulo, o.personagem && `Personagem: ${o.personagem}`, o.casal && `Casal: ${o.casal}`, o.final && o.final !== 'Ainda não vi' && `Final: ${o.final.toLowerCase()}`, o.deNovo && `Veria de novo: ${o.deNovo.toLowerCase()}`, ...(o.destaques ?? []), ...(o.sentimentos ?? [])].filter(Boolean);
            return (
              <li key={id} className="resenha">
                <button type="button" className="resenha__capa" onClick={() => abrir(id)} aria-label={`Abrir ${s.nome}`}>
                  {s.capa && <img className="resenha__poster" src={imagemTmdb(s.capa, 342)} alt="" loading="lazy" />}
                </button>
                <div className="resenha__corpo">
                  <h3>{s.nome}</h3>
                  {s.nota && (
                    <span className="resenha__nota" aria-label={`${s.nota} de 5`}>
                      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= s.nota! ? 'currentColor' : 'none'} aria-hidden />)}
                    </span>
                  )}
                  {fatos.length > 0 && <div className="resenha__fatos">{fatos.map((f) => <span key={f as string}>{f}</span>)}</div>}
                  {s.resenha?.trim() && <p>{s.resenha.trim()}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      ))}
    </section>
  );
}
