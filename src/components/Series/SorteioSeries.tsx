import { Dices, Flag, Play, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { categoriasDe, exibidosDe, faltamDe, mudarSituacao, vistosDe, type Serie } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import { Botao } from '../Botao/Botao';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { tocarSorteio } from '../Jogos/somDoSorteio';
import { Confete, Montagem, montarRoleta, PARADA, sortearUm } from '../Jogos/Sorteio';
import '../Jogos/Jogos.css';

type ModoSorteio = '' | 'terminar' | 'comecar';
type Item = { id: string; dados: Serie };

const MODOS = [
  { valor: '', rotulo: 'Tanto faz', Icone: Shuffle },
  { valor: 'terminar', rotulo: 'Terminar uma', Icone: Flag },
  { valor: 'comecar', rotulo: 'Começar uma', Icone: Play },
] as const;

/** Quantos episódios faltam, no máximo; 0 é tanto faz e -1, mais de 20. */
const FALTAM = [[0, 'Tanto faz'], [5, 'Até 5'], [10, 'Até 10'], [20, 'Até 20'], [-1, 'Mais de 20']] as const;

const cabe = (s: Serie, modo: ModoSorteio) => faltamDe(s) > 0 && (!modo || (modo === 'comecar') === (vistosDe(s) === 0));

function Poster({ serie }: { serie: Serie }) {
  return <span className="jogo__capa">{serie.capa && <img src={imagemTmdb(serie.capa, 185)} alt="" decoding="async" />}</span>;
}

export function SorteioSeries({ itens, comecar, abrir, aoFechar }: {
  itens: Item[];
  /** Passa a série sorteada para "Assistindo". */
  comecar: (id: string, mudanca: (s: Serie) => Serie) => void;
  abrir: (id: string) => void;
  aoFechar: () => void;
}) {
  const [modo, setModo] = useState<ModoSorteio>('');
  const [maximo, setMaximo] = useState(0);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [roleta, setRoleta] = useState<Item[]>();
  const [girando, setGirando] = useState(false);
  const calar = useRef<() => void>(undefined);
  // Fechar a janela no meio do sorteio também cala o som.
  useEffect(() => () => calar.current?.(), []);

  const doModo = itens.filter((m) => exibidosDe(m.dados) > 0 && cabe(m.dados, modo));
  const generos = [...new Set(doModo.flatMap((m) => categoriasDe(m.dados)))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  // Um gênero que sumiu ao trocar de modo deixa de valer.
  const valendo = marcados.filter((g) => generos.includes(g));
  const candidatos = doModo.filter((m) => {
    const faltam = faltamDe(m.dados);
    if (modo !== 'comecar' && (maximo > 0 ? faltam > maximo : maximo < 0 && faltam <= 20)) return false;
    return !valendo.length || categoriasDe(m.dados).some((g) => valendo.includes(g));
  });
  const escolhida = roleta?.[PARADA];

  const sortear = () => {
    const outras = candidatos.filter((m) => m.id !== escolhida?.id);
    const sai = sortearUm(outras.length > 0 ? outras : candidatos);
    setRoleta(montarRoleta(candidatos, sai));
    setGirando(true);
    calar.current?.();
    calar.current = tocarSorteio(PARADA);
  };
  const comArte = itens.filter((m) => m.dados.capa);

  return (
    <Janela titulo={!escolhida ? 'O que vamos assistir?' : girando ? 'Sorteando…' : 'Série escolhida'} aoFechar={aoFechar}
      estilo={{ ...variaveisDaJanela(lerEstilo()), '--janela-largura': '32rem' } as CSSProperties}
      topo={!escolhida && comArte.length > 0 ? <Montagem itens={comArte.slice(0, 36)} capa={(m, n) => <Poster key={n} serie={m.dados} />} /> : undefined}>
      {!escolhida ? (
        <div className="sorteio sorteio--series">
          <h3>O que você quer?</h3>
          <div className="sorteio__modos">
            {MODOS.map(({ valor, rotulo, Icone }) => (
              <button key={valor} type="button" aria-pressed={modo === valor} onClick={() => setModo(valor)}>
                <Icone size={22} aria-hidden />{rotulo}
              </button>
            ))}
          </div>

          {modo !== 'comecar' && (
            <>
              <h3>Quantos episódios faltando?</h3>
              <div className="sorteio__generos">
                {FALTAM.map(([valor, rotulo]) => <button key={valor} type="button" aria-pressed={maximo === valor} onClick={() => setMaximo(valor)}>{rotulo}</button>)}
              </div>
            </>
          )}

          {generos.length > 0 && (
            <>
              <h3>Que gênero?</h3>
              <div className="sorteio__generos">
                {generos.map((g) => (
                  <button key={g} type="button" aria-pressed={valendo.includes(g)}
                    onClick={() => setMarcados((m) => (m.includes(g) ? m.filter((x) => x !== g) : [...m, g]))}>{g}</button>
                ))}
              </div>
            </>
          )}

          <button type="button" className="sorteio__vai" onClick={sortear} disabled={candidatos.length === 0}>
            <Dices size={22} aria-hidden />
            {candidatos.length === 0 ? 'Nenhuma série assim' : `Sortear entre ${candidatos.length}`}
          </button>
        </div>
      ) : girando ? (
        <div className="roleta" aria-hidden>
          <div onAnimationEnd={() => setGirando(false)} style={{ '--parada': PARADA } as CSSProperties}>
            {roleta!.map((m, n) => <Poster key={n} serie={m.dados} />)}
          </div>
        </div>
      ) : (
        <div className="saiu" role="status">
          <div className="saiu__palco">
            <span className="saiu__raios" aria-hidden />
            <div className="saiu__capa"><Poster serie={escolhida.dados} /></div>
            <Confete />
          </div>
          <strong>{escolhida.dados.nome}</strong>
          <small>{[`${faltamDe(escolhida.dados)} ${faltamDe(escolhida.dados) === 1 ? 'episódio' : 'episódios'} para ver`, categoriasDe(escolhida.dados).slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</small>
          <Botao onClick={() => { comecar(escolhida.id, (s) => mudarSituacao(s, 'assistindo')); abrir(escolhida.id); }}>
            {vistosDe(escolhida.dados) === 0 ? 'Começar a assistir' : 'Voltar a assistir'}
          </Botao>
          <div className="ficha__chips">
            <button type="button" onClick={sortear}>Sortear outra</button>
            <button type="button" onClick={() => setRoleta(undefined)}>Mudar escolhas</button>
            <button type="button" onClick={() => abrir(escolhida.id)}>Ver a série</button>
          </div>
        </div>
      )}
    </Janela>
  );
}
