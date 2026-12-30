// Temas montados na hora com a arte das séries, dos filmes e dos jogos da própria pessoa.
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { obter, salvar } from '../../data/armazem';
import { lojaDoJogo, steamDisponivel } from '../../data/steam';
import { useTema } from '../../theme/ContextoTema';
import { analisarArte } from '../../theme/corDaArte';
import { ESTILOS_DE_TEMA, estiloDe } from '../../theme/estilos';
import { FONTES, type Preferencias } from '../../theme/preferencias';
import { temaDaArte } from '../../theme/temasProntos';
import { useOpcoesDeTema, type Grupo, type Opcao } from './useOpcoesDeTema';

const GRUPOS = [['series', 'Séries'], ['filmes', 'Filmes'], ['jogos', 'Jogos']] as const;
const POR_VEZ = 8;
const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function TemasMeus({ usar }: { usar: (id: string, nome: string, valores: Partial<Preferencias>) => void }) {
  const { preferencias: p } = useTema();
  const listas = useOpcoesDeTema();
  const [grupo, setGrupo] = useState<Grupo>('series');
  const [busca, setBusca] = useState('');
  const [quantas, setQuantas] = useState(POR_VEZ);
  const [verEscondidos, setVerEscondidos] = useState(false);

  // Quem foi tirado daqui continua na série, no filme ou no jogo: só não aparece nos temas.
  const escondidos = obter<{ artes: string[] }>('config', 'temasOcultos')?.artes ?? [];
  const esconder = (arte: string) => void salvar('config', 'temasOcultos', { artes: [...new Set([...escondidos, arte])] });
  const mostrar = (arte: string) => void salvar('config', 'temasOcultos', { artes: escondidos.filter((a) => a !== arte) });

  const doGrupo = listas[grupo];
  const fora = doGrupo.filter((o) => escondidos.includes(o.arte));
  const achados = (verEscondidos ? fora : doGrupo.filter((o) => !escondidos.includes(o.arte))).filter((o) => simples(o.nome).includes(simples(busca.trim())));
  // Cor e contraste vêm da imagem; letra e ícones, do gênero (o dos jogos é perguntado à loja na hora).
  const aplicar = async ({ nome, arte, extras, appid, generos }: Opcao) => {
    const daLoja = appid && steamDisponivel ? (await lojaDoJogo(appid).catch(() => undefined))?.generos : undefined;
    const { cor, claridade } = await analisarArte(arte);
    usar(arte, nome, temaDaArte(arte, cor, extras[0], estiloDe(nome, ...(generos ?? daLoja ?? [])), claridade));
  };

  const trocarGrupo = (g: Grupo) => {
    setGrupo(g);
    setBusca('');
    setQuantas(POR_VEZ);
    setVerEscondidos(false);
  };

  return (
    <>
      <h3 className="temas-prontos__meus">Das suas séries, filmes e jogos</h3>
      <div className="temas-prontos__grupos" role="tablist">
        {GRUPOS.map(([g, nome]) => <button key={g} type="button" role="tab" aria-selected={grupo === g} onClick={() => trocarGrupo(g)}>{nome}</button>)}
      </div>
      {doGrupo.length === 0 ? <p className="temas-prontos__dica">Ainda não há imagens aqui. Adicione {grupo === 'series' ? 'séries' : grupo} e os temas aparecem.</p> : (
        <>
          <input type="search" className="temas-prontos__busca" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Gerar o tema de qual?" aria-label="Procurar para gerar um tema" />
          <ul className="temas-prontos">
            {achados.slice(0, quantas).map((o) => (
              <li key={o.arte}>
                <button type="button" aria-pressed={p.temaArte === o.arte} onClick={() => (verEscondidos ? mostrar(o.arte) : void aplicar(o))}>
                  <span className="temas-prontos__amostra"><img src={o.arte} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} /></span>
                  <strong style={{ fontFamily: FONTES[ESTILOS_DE_TEMA[estiloDe(o.nome, ...(o.generos ?? []))].fonte].familia }}>{p.temaArte === o.arte && <Check size={14} strokeWidth={3} aria-hidden />}{o.nome}</strong>
                </button>
                {!verEscondidos && <button type="button" className="temas-prontos__tirar" onClick={() => esconder(o.arte)} aria-label={`Tirar ${o.nome} dos temas`} title="Tirar daqui"><X size={14} aria-hidden /></button>}
              </li>
            ))}
          </ul>
          {achados.length === 0 && <p className="temas-prontos__dica">Nada encontrado.</p>}
          {achados.length > quantas && <button type="button" className="temas-prontos__link" onClick={() => setQuantas(quantas + POR_VEZ)}>Ver mais</button>}
          {(fora.length > 0 || verEscondidos) && (
            <button type="button" className="temas-prontos__link" onClick={() => setVerEscondidos(!verEscondidos)}>
              {verEscondidos ? 'Voltar aos temas' : `Ver os que tirei (${fora.length})`}
            </button>
          )}
          {verEscondidos && <p className="temas-prontos__dica">Toque em um para trazer de volta.</p>}
        </>
      )}
    </>
  );
}
