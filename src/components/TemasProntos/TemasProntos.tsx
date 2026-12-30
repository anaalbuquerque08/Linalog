import { Check, X } from 'lucide-react';
import { obter, salvar } from '../../data/armazem';
import { resolverArte } from '../../data/arteDoSlot';
import { validar } from '../../data/preferencias';
import { useVersaoDados } from '../../data/useDados';
import { arteDoTema } from '../../theme/artesDosTemas';
import { useTema } from '../../theme/ContextoTema';
import type { Preferencias } from '../../theme/preferencias';
import { TEMAS_PRONTOS } from '../../theme/temasProntos';
import { aparencia, mesmaAparencia } from '../../theme/temasSalvos';
import { Cartao } from '../Cartao/Cartao';
import { EditorDoTema } from './EditorDoTema';
import { TemasMeus } from './TemasMeus';
import './TemasProntos.css';

/** O tema aplicado por último: como veio e como ficou salvo, para saber se houve ajuste. */
type Aplicado = { id: string; nome: string; original: Partial<Preferencias>; salvo: Partial<Preferencias> };
type Salvo = { nome: string; original: Partial<Preferencias>; ajustes: Partial<Preferencias> };
type Salvos = Record<string, Salvo>;

const salvos = () => obter<{ temas: Salvos }>('config', 'temasSalvos')?.temas ?? {};
/** A imagem do quadrinho: a escolhida para o fundo, a arte do tema ou o desenho. */
const amostra = (v: Partial<Preferencias>) => {
  const imagem = resolverArte(v.fundoArte) || v.temaArte || (v.visual === 'floresta' ? '' : arteDoTema(v.fundo ?? '', 'banner'));
  return imagem ? `url("${imagem}") center / cover` : 'linear-gradient(120deg, #f1ead5, #8fae6a)';
};
const guardar = (temas: Salvos) => salvar('config', 'temasSalvos', { temas });

export function TemasProntos() {
  useVersaoDados();
  const { preferencias: p, alterar } = useTema();
  const aplicado = obter<Aplicado>('config', 'temaAplicado');
  const atual = aplicado && aplicado.id === p.temaAtual ? aplicado : undefined;
  const mexido = Boolean(atual) && !mesmaAparencia(aparencia(p), atual!.salvo);

  const aplicar = (id: string, nome: string, original: Partial<Preferencias>, ajustes: Partial<Preferencias> = {}) => {
    const novas = validar({ ...p, ...original, ...ajustes, temaAtual: id });
    alterar(novas);
    void salvar('config', 'temaAplicado', { id, nome, original, salvo: aparencia(novas) } satisfies Aplicado);
  };

  const usar = (id: string, nome: string, original: Partial<Preferencias>) => {
    if (mexido && !window.confirm(`Os ajustes em “${atual!.nome}” não foram salvos. Trocar mesmo assim?`)) return;
    if (!atual && !window.confirm(`Aplicar “${nome}”? As cores de agora serão trocadas; para não perder, salve antes em “Meus visuais”.`)) return;
    aplicar(id, nome, original, salvos()[id]?.ajustes);
  };

  const salvarNele = () => {
    void guardar({ ...salvos(), [atual!.id]: { nome: atual!.nome, original: atual!.original, ajustes: aparencia(p) } });
    void salvar('config', 'temaAplicado', { ...atual!, salvo: aparencia(p) });
  };

  const tirarSalvo = (id: string, nome: string) => {
    if (!window.confirm(`Tirar “${nome}” dos seus temas ajustados? O que você salvou nele será apagado.`)) return;
    const resto = { ...salvos() };
    delete resto[id];
    void guardar(resto);
  };

  const voltarAoOriginal = () => {
    if (!window.confirm(`Voltar “${atual!.nome}” ao original? O que você salvou nele será apagado.`)) return;
    const resto = { ...salvos() };
    delete resto[atual!.id];
    void guardar(resto);
    aplicar(atual!.id, atual!.nome, atual!.original);
  };

  return (
    <Cartao titulo="Temas prontos">
      {atual && (
        <EditorDoTema nome={atual.nome} mexido={mexido} temSalvo={Boolean(salvos()[atual.id])}
          salvar={salvarNele} desfazer={() => aplicar(atual.id, atual.nome, atual.original, atual.salvo)} original={voltarAoOriginal} />
      )}
      {Object.keys(salvos()).length > 0 && (
        <>
          <h3 className="temas-prontos__meus">Meus temas ajustados</h3>
          <ul className="temas-prontos">
            {Object.entries(salvos()).filter(([, t]) => t.ajustes).map(([id, t]) => (
              <li key={id}>
                <button type="button" aria-pressed={p.temaAtual === id} onClick={() => usar(id, t.nome, t.original)}>
                  <span className="temas-prontos__amostra" style={{ background: amostra(t.ajustes) }}><i style={{ background: t.ajustes.corDestaque }} /></span>
                  <strong>{p.temaAtual === id && <Check size={14} strokeWidth={3} aria-hidden />}{t.nome}</strong>
                </button>
                <button type="button" className="temas-prontos__tirar" onClick={() => tirarSalvo(id, t.nome)} aria-label={`Tirar ${t.nome} dos temas ajustados`} title="Tirar daqui"><X size={14} aria-hidden /></button>
              </li>
            ))}
          </ul>
          <h3 className="temas-prontos__meus">Desenhados</h3>
        </>
      )}
      <ul className="temas-prontos">
        {TEMAS_PRONTOS.map(({ nome, valores }) => {
          const emUso = p.temaAtual === nome;
          return (
            <li key={nome}>
              <button type="button" aria-pressed={emUso} onClick={() => usar(nome, nome, valores)}>
                <span className="temas-prontos__amostra" style={{ background: valores.visual === 'floresta' ? 'linear-gradient(120deg, #f1ead5, #8fae6a)' : `url("${arteDoTema(valores.fundo ?? '', 'banner')}") center / cover` }}>
                  <i style={{ background: valores.visual === 'floresta' ? '#3f5a34' : valores.corDestaque }} />
                </span>
                <strong>{emUso && <Check size={14} strokeWidth={3} aria-hidden />}{nome}</strong>
              </button>
            </li>
          );
        })}
      </ul>
      <TemasMeus usar={usar} />
    </Cartao>
  );
}
