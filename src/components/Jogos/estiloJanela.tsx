import type { CSSProperties, ReactNode } from 'react';
import { obter, salvar } from '../../data/armazem';

export interface EstiloJanela {
  /** em rem */
  largura: number;
  /** 0 é sólida; quanto maior, mais aparece o que está atrás (%) */
  transparencia: number;
  /** em px */
  desfoque: number;
  /** em rem */
  cantos: number;
  arte: 'grande' | 'pequena' | 'sem';
  /** Vazio: segue o tema */
  cor?: string;
}

const PADRAO: EstiloJanela = { largura: 46, transparencia: 28, desfoque: 28, cantos: 1.5, arte: 'grande' };

export const lerEstilo = (): EstiloJanela => ({ ...PADRAO, ...obter<Partial<EstiloJanela>>('config', 'janela-jogo') });

export function variaveisDaJanela(e: EstiloJanela): CSSProperties {
  return {
    '--janela-largura': `${e.largura}rem`,
    '--janela-solidez': `${100 - e.transparencia}%`,
    '--janela-desfoque': `${e.desfoque}px`,
    '--janela-cantos': `${e.cantos}rem`,
    ...(e.cor && { '--janela-cor': e.cor }),
  } as CSSProperties;
}

const CONTROLES = [
  { campo: 'largura', rotulo: 'Largura', min: 30, max: 64, passo: 1 },
  { campo: 'transparencia', rotulo: 'Transparência', min: 0, max: 70, passo: 2 },
  { campo: 'desfoque', rotulo: 'Desfoque', min: 0, max: 50, passo: 2 },
  { campo: 'cantos', rotulo: 'Cantos', min: 0, max: 2.5, passo: 0.25 },
] as const;

const ARTES = [['grande', 'Grande'], ['pequena', 'Pequena'], ['sem', 'Sem arte']] as const;
const CORES = ['#fdf8ea', '#f3d9d9', '#d9e6d4', '#d6e0f0', '#2a2730'];

export function EditorJanela({ estilo, capa }: { estilo: EstiloJanela; capa: ReactNode }) {
  const mudar = (m: Partial<EstiloJanela>) => void salvar('config', 'janela-jogo', { ...estilo, ...m });
  const quanto = (c: (typeof CONTROLES)[number]) => Math.round(((estilo[c.campo] - c.min) / (c.max - c.min)) * 100);

  return (
    <div className="editor" role="group" aria-label="Personalizar a janela">
      <section>
        <h3>Janela</h3>
        <div className="editor__controles">
          {CONTROLES.map((c) => (
            <label key={c.campo}>
              <span>{c.rotulo}</span>
              <small>{quanto(c)}%</small>
              <input type="range" min={c.min} max={c.max} step={c.passo} value={estilo[c.campo]} onChange={(e) => mudar({ [c.campo]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3>Arte do topo</h3>
        <div className="editor__opcoes">
          {ARTES.map(([valor, rotulo]) => (
            <button key={valor} type="button" aria-pressed={estilo.arte === valor} onClick={() => mudar({ arte: valor })}>{rotulo}</button>
          ))}
        </div>
      </section>

      <section>
        <h3>Cor</h3>
        <div className="editor__cores">
          <button type="button" className="editor__tema" aria-pressed={!estilo.cor} onClick={() => mudar({ cor: undefined })}>Do tema</button>
          {CORES.map((cor) => (
            <button key={cor} type="button" style={{ background: cor }} aria-label={`Cor ${cor}`} aria-pressed={estilo.cor === cor} onClick={() => mudar({ cor })} />
          ))}
          <label className="editor__outra" title="Escolher outra cor">
            <input type="color" aria-label="Escolher outra cor" value={estilo.cor ?? CORES[0]} onChange={(e) => mudar({ cor: e.target.value })} />
          </label>
        </div>
      </section>

      <section>
        <h3>Imagens do jogo</h3>
        {capa}
      </section>

      <button type="button" className="editor__padrao" onClick={() => void salvar('config', 'janela-jogo', PADRAO)}>Voltar ao padrão</button>
    </div>
  );
}
