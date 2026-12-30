import { Dices, Shuffle, User, Users, UsersRound } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { aoMarcar, DURACOES, filtrar, type Item, type Modo } from '../../data/jogosModelo';
import { Botao } from '../Botao/Botao';
import { CapaJogo } from './CapaJogo';
import { lerEstilo, variaveisDaJanela } from './estiloJanela';
import { marcar } from './FichaJogo';
import { Janela } from './Janela';
import { tocarSorteio } from './somDoSorteio';
import { useFichas } from './useFichas';

const MODOS = [
  { valor: '', rotulo: 'Tanto faz', Icone: Shuffle },
  { valor: 'sozinha', rotulo: 'Sozinha', Icone: User },
  { valor: 'dupla', rotulo: 'Em dupla', Icone: Users },
  { valor: 'amigos', rotulo: 'Com amigos', Icone: UsersRound },
] as const;

/** Quantas capas passam na roleta, e em qual delas ela para. */
const VOLTAS = 30;
export const PARADA = 26;

export const sortearUm = <T,>(lista: T[]) => lista[Math.floor(Math.random() * lista.length)];

function embaralhar<T>(lista: T[]): T[] {
  const nova = [...lista];
  for (let i = nova.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [nova[i], nova[j]] = [nova[j], nova[i]];
  }
  return nova;
}

/** Os candidatos em fila, todos uma vez antes de qualquer um voltar, parando no que saiu. */
export function montarRoleta<T>(candidatos: T[], sai: T): T[] {
  const ordem = embaralhar(candidatos);
  const onde = ordem.indexOf(sai) - PARADA;
  const total = ordem.length;
  return Array.from({ length: VOLTAS }, (_, n) => ordem[(((n + onde) % total) + total) % total]);
}

const CORES = ['#f4c55c', '#e2725b', '#7fb685', '#6fa8dc', '#c38bd9', '#fff3d6'];

/** Uma explosão de papel picado saindo do meio da capa. */
export function Confete() {
  return (
    <span className="confete" aria-hidden>
      {Array.from({ length: 48 }, (_, n) => {
        const angulo = (n / 48) * 2 * Math.PI;
        const longe = 7 + ((n * 37) % 9);
        const estilo = {
          '--x': `${(Math.cos(angulo) * longe).toFixed(1)}rem`,
          '--y': `${(Math.sin(angulo) * longe).toFixed(1)}rem`,
          '--giro': `${(n * 97) % 720}deg`,
          background: CORES[n % CORES.length],
          animationDelay: `${(n % 4) * 40}ms`,
        } as CSSProperties;
        return <i key={n} style={estilo} />;
      })}
    </span>
  );
}

/** Fileiras de capas do backlog passando, cada uma para um lado. */
export function Montagem<T>({ itens, capa }: { itens: T[]; capa: (item: T, chave: number) => ReactNode }) {
  return (
    <div className="montagem" aria-hidden>
      <div className="montagem__palco">
        {[0, 1, 2].map((fileira) => {
          // Cada fileira começa num ponto diferente, e repete até dar para encher a largura.
          const inicio = Math.floor((fileira * itens.length) / 3);
          const volta = Array.from({ length: Math.max(12, itens.length) }, (_, n) => itens[(inicio + n) % itens.length]);
          return (
            <div key={fileira} style={{ animationDuration: `${volta.length * 9}s` }}>
              {/* Duas voltas seguidas, para emendar sem pulo. */}
              {[...volta, ...volta].map(capa)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Sorteio({ itens, abrir, aoFechar }: { itens: Item[]; abrir: (id: string) => void; aoFechar: () => void }) {
  const [modo, setModo] = useState<Modo>('');
  const [duracao, setDuracao] = useState(0);
  const [generosMarcados, setGenerosMarcados] = useState<string[]>([]);
  const [roleta, setRoleta] = useState<Item[]>();
  const [girando, setGirando] = useState(false);
  const { fichas, antiga, buscando } = useFichas(itens);
  const estilo = lerEstilo();
  const generos = [...new Set(itens.flatMap((i) => fichas[i.id]?.generos ?? []))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const candidatos = filtrar(itens, { modos: modo ? [modo] : [], duracao, generos: generosMarcados }, fichas);
  const escolhido = roleta?.[PARADA];
  const calar = useRef<() => void>(undefined);
  // Fechar a janela no meio do sorteio também cala o som.
  useEffect(() => () => calar.current?.(), []);

  const sortear = () => {
    // Evita repetir o mesmo quando há outro para sair.
    const outros = candidatos.filter((i) => i.id !== escolhido?.id);
    const sai = sortearUm(outros.length > 0 ? outros : candidatos);
    setRoleta(montarRoleta(candidatos, sai));
    setGirando(true);
    calar.current?.();
    calar.current = tocarSorteio(PARADA);
  };

  return (
    <Janela titulo={!escolhido ? 'O que vamos jogar?' : girando ? 'Sorteando…' : 'Jogo escolhido'} aoFechar={aoFechar}
      estilo={{ ...variaveisDaJanela(estilo), '--janela-largura': '32rem' } as CSSProperties}
      topo={!escolhido && estilo.arte !== 'sem' ? <Montagem itens={itens} capa={(i, n) => <CapaJogo key={n} item={i} />} /> : undefined}>
      {!escolhido ? (
        <div className="sorteio">
          <h3>Com quem?</h3>
          <div className="sorteio__modos">
            {MODOS.map(({ valor, rotulo, Icone }) => (
              <button key={valor} type="button" aria-pressed={modo === valor} onClick={() => setModo(valor)}>
                <Icone size={22} aria-hidden />{rotulo}
              </button>
            ))}
          </div>

          <h3>Quanto tempo?</h3>
          <div className="sorteio__tempo">
            {DURACOES.map((d, n) => (
              <button key={d.rotulo} type="button" aria-pressed={duracao === n} onClick={() => setDuracao(n)}>
                {['Tanto faz', '5 h', '10 h', '20 h', '20 h+'][n]}
              </button>
            ))}
          </div>

          {generos.length > 0 && (
            <>
              <h3>Que tipo?</h3>
              <div className="sorteio__generos">
                {generos.map((g) => (
                  <button key={g} type="button" aria-pressed={generosMarcados.includes(g)}
                    onClick={() => setGenerosMarcados((m) => (m.includes(g) ? m.filter((x) => x !== g) : [...m, g]))}>{g}</button>
                ))}
              </div>
            </>
          )}

          {(antiga || buscando) && (
            <p className="jogos__nota" role="status">
              {antiga ? 'Para filtrar por gênero e modo, publique o código novo da ponte no Supabase.' : 'Buscando informações dos jogos…'}
            </p>
          )}

          <button type="button" className="sorteio__vai" onClick={sortear} disabled={candidatos.length === 0}>
            <Dices size={22} aria-hidden />
            {candidatos.length === 0 ? 'Nenhum jogo assim no backlog' : `Sortear entre ${candidatos.length}`}
          </button>
        </div>
      ) : girando ? (
        <div className="roleta" aria-hidden>
          <div onAnimationEnd={() => setGirando(false)} style={{ '--parada': PARADA } as CSSProperties}>
            {roleta!.map((i, n) => <CapaJogo key={n} item={i} />)}
          </div>
        </div>
      ) : (
        <div className="saiu" role="status">
          <div className="saiu__palco">
            <span className="saiu__raios" aria-hidden />
            <div className="saiu__capa"><CapaJogo item={escolhido} /></div>
            <Confete />
          </div>
          <strong>{escolhido.nome}</strong>
          <small>{[escolhido.duracao && `cerca de ${escolhido.duracao} h`, fichas[escolhido.id]?.generos.slice(0, 2).join(', ')].filter(Boolean).join(' · ')}</small>
          <Botao onClick={() => { marcar(escolhido.id, aoMarcar(escolhido, 'jogando')); aoFechar(); }}>Começar a jogar</Botao>
          <div className="ficha__chips">
            <button type="button" onClick={sortear}>Sortear outro</button>
            <button type="button" onClick={() => setRoleta(undefined)}>Mudar escolhas</button>
            <button type="button" onClick={() => abrir(escolhido.id)}>Ver o jogo</button>
          </div>
        </div>
      )}
    </Janela>
  );
}
