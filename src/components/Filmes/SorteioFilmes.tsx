import { Dices } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { categoriasDe } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import type { Filme } from '../../data/filmesModelo';
import { Botao } from '../Botao/Botao';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { tocarSorteio } from '../Jogos/somDoSorteio';
import { Confete, Montagem, montarRoleta, PARADA, sortearUm } from '../Jogos/Sorteio';
import '../Jogos/Jogos.css';
import '../Series/Series.css';
import { duracao, type Guardado } from './guardar';

/** Duração máxima em minutos; 0 é tanto faz e -1, mais de 2h. */
const TEMPOS = [[0, 'Tanto faz'], [90, 'Até 1h30'], [120, 'Até 2h'], [-1, 'Mais de 2h']] as const;

function Poster({ filme }: { filme: Filme }) {
  return <span className="jogo__capa">{filme.capa && <img src={imagemTmdb(filme.capa, 185)} alt="" decoding="async" />}</span>;
}

export function SorteioFilmes({ itens, abrir, aoFechar }: { itens: Guardado[]; abrir: (id: string) => void; aoFechar: () => void }) {
  const [maximo, setMaximo] = useState(0);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [roleta, setRoleta] = useState<Guardado[]>();
  const [girando, setGirando] = useState(false);
  const calar = useRef<() => void>(undefined);
  useEffect(() => () => calar.current?.(), []);

  const quero = itens.filter((m) => m.dados.situacao === 'quero');
  const generos = [...new Set(quero.flatMap((m) => categoriasDe(m.dados)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const candidatos = quero.filter((m) => {
    const t = m.dados.minutos ?? 0;
    if (maximo > 0 ? !t || t > maximo : maximo < 0 && t <= 120) return false;
    return !marcados.length || categoriasDe(m.dados).some((g) => marcados.includes(g));
  });
  const escolhido = roleta?.[PARADA];
  const comArte = itens.filter((m) => m.dados.capa);

  const sortear = () => {
    const outros = candidatos.filter((m) => m.id !== escolhido?.id);
    const sai = sortearUm(outros.length > 0 ? outros : candidatos);
    setRoleta(montarRoleta(candidatos, sai));
    setGirando(true);
    calar.current?.();
    calar.current = tocarSorteio(PARADA);
  };

  return (
    <Janela titulo={!escolhido ? 'Que filme vamos ver?' : girando ? 'Sorteando…' : 'Filme escolhido'} aoFechar={aoFechar}
      estilo={{ ...variaveisDaJanela(lerEstilo()), '--janela-largura': '32rem' } as CSSProperties}
      topo={!escolhido && comArte.length > 0 ? <Montagem itens={comArte.slice(0, 36)} capa={(m, n) => <Poster key={n} filme={m.dados} />} /> : undefined}>
      {!escolhido ? (
        <div className="sorteio sorteio--series">
          <h3>Quanto tempo?</h3>
          <div className="sorteio__generos">
            {TEMPOS.map(([valor, rotulo]) => <button key={valor} type="button" aria-pressed={maximo === valor} onClick={() => setMaximo(valor)}>{rotulo}</button>)}
          </div>
          {generos.length > 0 && (
            <>
              <h3>Que gênero?</h3>
              <div className="sorteio__generos">
                {generos.map((g) => (
                  <button key={g} type="button" aria-pressed={marcados.includes(g)} onClick={() => setMarcados((m) => (m.includes(g) ? m.filter((x) => x !== g) : [...m, g]))}>{g}</button>
                ))}
              </div>
            </>
          )}
          {quero.length === 0 && <p className="jogos__nota">O sorteio sai do seu “Quero ver”. Pesquise um filme ou use as recomendações.</p>}
          <button type="button" className="sorteio__vai" onClick={sortear} disabled={candidatos.length === 0}>
            <Dices size={22} aria-hidden />
            {candidatos.length === 0 ? 'Nenhum filme assim' : `Sortear entre ${candidatos.length}`}
          </button>
        </div>
      ) : girando ? (
        <div className="roleta" aria-hidden>
          <div onAnimationEnd={() => setGirando(false)} style={{ '--parada': PARADA } as CSSProperties}>
            {roleta!.map((m, n) => <Poster key={n} filme={m.dados} />)}
          </div>
        </div>
      ) : (
        <div className="saiu" role="status">
          <div className="saiu__palco">
            <span className="saiu__raios" aria-hidden />
            <div className="saiu__capa"><Poster filme={escolhido.dados} /></div>
            <Confete />
          </div>
          <strong>{escolhido.dados.nome}</strong>
          <small>{[duracao(escolhido.dados.minutos), categoriasDe(escolhido.dados).slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</small>
          <Botao onClick={() => abrir(escolhido.id)}>Ver o filme</Botao>
          <div className="ficha__chips">
            <button type="button" onClick={sortear}>Sortear outro</button>
            <button type="button" onClick={() => setRoleta(undefined)}>Mudar escolhas</button>
          </div>
        </div>
      )}
    </Janela>
  );
}
