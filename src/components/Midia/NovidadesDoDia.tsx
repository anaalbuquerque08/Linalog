import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listar } from '../../data/armazem';
import { marcarEpisodios, novidadesDe, ondeVer, type Estreia, type Serie } from '../../data/seriesModelo';
import { biblioteca, faixaDoJogo, noticiasDosJogos, ordenarJogos } from '../../data/steam';
import { imagemTmdb } from '../../data/tmdb';
import { Carrossel } from '../Carrossel/Carrossel';
import { mudar } from '../Series/FichaSerie';
import { quando } from '../Series/Novidades';
import '../Series/Series.css';

export interface Novidade {
  chave: string;
  selo: string;
  titulo: string;
  linha: string;
  imagem?: string;
  serie?: string;
  link?: string;
  /** Episódio que já saiu, para marcar como visto */
  episodio?: Estreia;
}

/** Notícias dos cinco jogos abertos por último, das duas últimas semanas. */
async function doJogos(): Promise<Novidade[]> {
  const b = await biblioteca();
  if (!b) return [];
  const jogos = ordenarJogos(b.jogos).slice(0, 5);
  const desde = Date.now() / 1000 - 14 * 86_400;
  return (await noticiasDosJogos(jogos.map((j) => j.appid))).filter((n) => n.data >= desde).slice(0, 5).map((n) => ({
    chave: n.link, selo: 'Jogos', titulo: n.titulo, link: n.link, imagem: faixaDoJogo(n.appid),
    linha: [jogos.find((j) => j.appid === n.appid)?.nome, quando(new Date(n.data * 1000).toLocaleDateString('sv'))].filter(Boolean).join(' · '),
  }));
}

/** O que saiu e o que vem aí, das séries e dos jogos, numa lista só. */
export function useNovidadesDoDia(): Novidade[] {
  const [jogos, setJogos] = useState<Novidade[]>([]);
  useEffect(() => {
    let vale = true;
    // Sem a Steam, ou com a ponte antiga, o widget segue só com as séries.
    doJogos().then((n) => vale && setJogos(n)).catch(() => {});
    return () => void (vale = false);
  }, []);

  const { sairam, vemAi } = novidadesDe(listar<Serie>('series'), new Date().toLocaleDateString('sv'));
  const daSerie = (selo: string) => ({ id, serie, episodio }: (typeof sairam)[number]): Novidade => ({
    chave: `${selo}-${id}`, episodio: selo === 'Já saiu' ? episodio : undefined, selo, titulo: serie.nome, serie: id, imagem: imagemTmdb(serie.fundo ?? serie.capa, 780),
    linha: [`T${episodio.temporada} E${episodio.numero}`, quando(episodio.data), ondeVer(serie)].filter(Boolean).join(' · '),
  });
  return [
    // Episódio que saiu: só das que a pessoa está assistindo.
    ...sairam.filter((n) => n.serie.situacao === 'assistindo').slice(0, 5).map(daSerie('Já saiu')),
    ...vemAi.slice(0, 5).map(daSerie('Vem aí')),
    ...jogos,
  ];
}

export function NovidadesDoDia({ itens, abrirSerie }: { itens: Novidade[]; abrirSerie: (id: string) => void }) {
  return (
    <section className="novidades-dia" aria-label="Novidades">
      <Carrossel total={itens.length} porVez={1} className="cartazes" passa>
        {itens.map((n) => {
          const dentro = (
            <>
              {n.imagem && <img src={n.imagem} alt="" loading="lazy" />}
              <b>{n.selo}</b>
              <span><strong>{n.titulo}</strong><small>{n.linha}</small></span>
            </>
          );
          return (
            <li key={n.chave} className="cartaz">
              {n.link ? <a className="cartaz__abrir" href={n.link} target="_blank" rel="noreferrer">{dentro}</a>
                : <button type="button" className="cartaz__abrir" onClick={() => abrirSerie(n.serie!)}>{dentro}</button>}
              {n.episodio && (
                <button type="button" className="cartaz__ok" aria-label={`Já assisti ${n.titulo}, T${n.episodio.temporada} E${n.episodio.numero}`} title="Já assisti"
                  onClick={() => mudar(n.serie!, (s) => marcarEpisodios(s, n.episodio!.temporada, [n.episodio!.numero], true))}>
                  <Check size={20} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </Carrossel>
    </section>
  );
}
