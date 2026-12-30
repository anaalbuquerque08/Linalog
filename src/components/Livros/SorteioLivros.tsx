import { Dices, Shuffle, Target } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { obter, salvar } from '../../data/armazem';
import { mudarSituacaoLivro, type Livro } from '../../data/livrosModelo';
import { Botao } from '../Botao/Botao';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { tocarSorteio } from '../Jogos/somDoSorteio';
import { Confete, Montagem, montarRoleta, PARADA, sortearUm } from '../Jogos/Sorteio';
import '../Jogos/Jogos.css';

type Modo = '' | 'meta';
type Item = { id: string; dados: Livro };

const MODOS = [
  { valor: '', rotulo: 'Quero ler', Icone: Shuffle },
  { valor: 'meta', rotulo: 'Da minha meta', Icone: Target },
] as const;

/** Onde a pessoa já tem o livro. Marcando os dois, vale qualquer um deles. */
const ONDE = [
  ['Na prateleira', (l: Livro) => Boolean(l.tenho)],
  ['No Kindle', (l: Livro) => Boolean(l.formatos?.includes('Kindle'))],
] as const;

/** Faixas de tamanho: de quantas a quantas páginas. */
const TAMANHOS = [['Tanto faz', 0, Infinity], ['Até 200', 1, 200], ['201 a 350', 201, 350], ['351 a 500', 351, 500], ['Calhamaço', 501, Infinity]] as const;

/** Só livro que ainda não foi começado nem terminado. */
const porLer = (l: Livro) => l.situacao === 'quero' || (l.situacao === 'nenhum' && !l.lidas.length);
/** Pedindo só o que tem, entra também o que ainda não foi marcado como "quero ler". */
const cabe = (l: Livro, modo: Modo, onde: string[]) => porLer(l)
  && (!onde.length || ONDE.some(([nome, tem]) => onde.includes(nome) && tem(l)))
  && (modo === 'meta' ? Boolean(l.meta) : onde.length > 0 || l.situacao === 'quero');

function Poster({ livro }: { livro: Livro }) {
  return <span className="jogo__capa">{livro.capa ? <img src={livro.capa} alt="" decoding="async" /> : <span className="sorteio__sem-capa">{livro.titulo}</span>}</span>;
}

export function SorteioLivros({ itens, abrir, aoFechar }: { itens: Item[]; abrir: (id: string) => void; aoFechar: () => void }) {
  const [modo, setModo] = useState<Modo>('');
  const [onde, setOnde] = useState<string[]>([]);
  const [tamanho, setTamanho] = useState(0);
  const [marcados, setMarcados] = useState<string[]>([]);
  const [roleta, setRoleta] = useState<Item[]>();
  const [girando, setGirando] = useState(false);
  const calar = useRef<() => void>(undefined);
  // Fechar a janela no meio do sorteio também cala o som.
  useEffect(() => () => calar.current?.(), []);

  const doModo = itens.filter((m) => cabe(m.dados, modo, onde));
  const generos = [...new Set(doModo.flatMap((m) => m.dados.generos ?? []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const valendo = marcados.filter((g) => generos.includes(g));
  const [, de, ate] = TAMANHOS[tamanho]!;
  const candidatos = doModo.filter((m) => (!tamanho || ((m.dados.paginas ?? 0) >= de && (m.dados.paginas ?? 0) <= ate))
    && (!valendo.length || m.dados.generos?.some((g) => valendo.includes(g))));
  const escolhido = roleta?.[PARADA];

  const sortear = () => {
    const outros = candidatos.filter((m) => m.id !== escolhido?.id);
    const sai = sortearUm(outros.length > 0 ? outros : candidatos);
    setRoleta(montarRoleta(candidatos, sai));
    setGirando(true);
    calar.current?.();
    calar.current = tocarSorteio(PARADA);
  };
  const comecar = (id: string) => {
    const atual = obter<Livro>('livros', id);
    if (atual) void salvar('livros', id, { ...atual, ...mudarSituacaoLivro(atual, 'lendo', new Date().toLocaleDateString('sv')), mexida: Date.now() });
    abrir(id);
  };
  const comArte = itens.filter((m) => m.dados.capa);

  return (
    <Janela titulo={!escolhido ? 'O que vamos ler?' : girando ? 'Sorteando…' : 'Livro escolhido'} aoFechar={aoFechar}
      estilo={{ ...variaveisDaJanela(lerEstilo()), '--janela-largura': '32rem' } as CSSProperties}
      topo={!escolhido && comArte.length > 0 ? <Montagem itens={comArte.slice(0, 36)} capa={(m, n) => <Poster key={n} livro={m.dados} />} /> : undefined}>
      {!escolhido ? (
        <div className="sorteio sorteio--series sorteio--livros">
          <h3>De onde sai?</h3>
          <div className="sorteio__modos">
            {MODOS.map(({ valor, rotulo, Icone }) => (
              <button key={valor} type="button" aria-pressed={modo === valor} onClick={() => setModo(valor)}>
                <Icone size={22} aria-hidden />{rotulo}
              </button>
            ))}
          </div>

          <h3>Só o que eu tenho?</h3>
          <div className="sorteio__generos">
            <button type="button" aria-pressed={!onde.length} onClick={() => setOnde([])}>Tanto faz</button>
            {ONDE.map(([nome]) => (
              <button key={nome} type="button" aria-pressed={onde.includes(nome)}
                onClick={() => setOnde((o) => (o.includes(nome) ? o.filter((x) => x !== nome) : [...o, nome]))}>{nome}</button>
            ))}
          </div>

          <h3>Quantas páginas?</h3>
          <div className="sorteio__generos">
            {TAMANHOS.map(([rotulo], n) => <button key={rotulo} type="button" aria-pressed={tamanho === n} onClick={() => setTamanho(n)}>{rotulo}</button>)}
          </div>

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
            {candidatos.length === 0 ? 'Nenhum livro assim' : `Sortear entre ${candidatos.length}`}
          </button>
        </div>
      ) : girando ? (
        <div className="roleta" aria-hidden>
          <div onAnimationEnd={() => setGirando(false)} style={{ '--parada': PARADA } as CSSProperties}>
            {roleta!.map((m, n) => <Poster key={n} livro={m.dados} />)}
          </div>
        </div>
      ) : (
        <div className="saiu" role="status">
          <div className="saiu__palco">
            <span className="saiu__raios" aria-hidden />
            <div className="saiu__capa"><Poster livro={escolhido.dados} /></div>
            <Confete />
          </div>
          <strong>{escolhido.dados.titulo}</strong>
          <small>{[escolhido.dados.autor, escolhido.dados.paginas && `${escolhido.dados.paginas} páginas`, escolhido.dados.generos?.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</small>
          <Botao onClick={() => comecar(escolhido.id)}>Começar a ler</Botao>
          <div className="ficha__chips">
            <button type="button" onClick={sortear}>Sortear outro</button>
            <button type="button" onClick={() => setRoleta(undefined)}>Mudar escolhas</button>
            <button type="button" onClick={() => abrir(escolhido.id)}>Ver o livro</button>
          </div>
        </div>
      )}
    </Janela>
  );
}
