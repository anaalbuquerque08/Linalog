import { SeletorCor } from '../SeletorCor/SeletorCor';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { OUTROS, type Simbolo } from '../../data/agendaModelo';
import { useEspacos } from '../../data/espaco';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import { Marca, SIMBOLOS } from './Marca';
import { useCategorias } from './useCategorias';

export function Legenda() {
  const { categorias, guardar } = useCategorias();
  const { espacos } = useEspacos();
  const [editando, setEditando] = useState(false);
  const mudar = (id: string, m: object) => guardar(categorias.map((c) => (c.id === id ? { ...c, ...m } : c)));
  // "Outros" fica sempre por último, porque recebe o que não combina com nada.
  const novo = () => guardar([
    ...categorias.filter((c) => c.id !== OUTROS),
    { id: crypto.randomUUID(), nome: 'Novo grupo', cor: '#c99a2e', palavras: '' },
    ...categorias.filter((c) => c.id === OUTROS),
  ]);

  return (
    <Cartao titulo="Legenda">
      <ul className="legenda">
        {categorias.map((c) => (
          <li key={c.id}>
            {editando ? (
              <>
                <SeletorCor rotulo={`Cor de ${c.nome}`} valor={c.cor} aoMudar={(cor) => mudar(c.id, { cor })} />
                <input type="text" value={c.nome} onChange={(e) => mudar(c.id, { nome: e.target.value })} aria-label="Nome do grupo" />
                <select value={c.simbolo ?? ''} onChange={(e) => mudar(c.id, { simbolo: e.target.value as Simbolo })} aria-label={`Símbolo de ${c.nome}`}>
                  {SIMBOLOS.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
                </select>
                {c.id !== OUTROS && (
                  <>
                    {!espacos.some((e) => e.id === c.id) && (
                    <button type="button" onClick={() => guardar(categorias.filter((x) => x.id !== c.id))} aria-label={`Apagar ${c.nome}`}><Trash2 size={16} aria-hidden /></button>
                    )}
                    <input type="text" className="legenda__palavras" value={c.palavras} onChange={(e) => mudar(c.id, { palavras: e.target.value })}
                      placeholder="palavras, separadas por vírgula" aria-label={`Palavras de ${c.nome}`} />
                  </>
                )}
              </>
            ) : (
              <button type="button" className="legenda__item" aria-pressed={!c.oculta} onClick={() => mudar(c.id, { oculta: !c.oculta })}
                title={c.oculta ? 'Mostrar' : 'Ocultar'}>
                <Marca categoria={c} />
                <span>{c.nome}</span>
                {c.oculta ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              </button>
            )}
          </li>
        ))}
      </ul>
      {editando && <p className="agenda__nota">Um compromisso entra no grupo quando o título tem uma das palavras.</p>}
      <div className="legenda__botoes">
        {editando && <Botao variante="suave" onClick={novo}><Plus size={16} aria-hidden /> Grupo</Botao>}
        <Botao variante="suave" onClick={() => setEditando((v) => !v)}>{editando ? 'Pronto' : <><Pencil size={14} aria-hidden /> Editar</>}</Botao>
      </div>
    </Cartao>
  );
}
