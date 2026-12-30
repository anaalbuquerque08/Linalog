import { Check } from 'lucide-react';
import { combina } from '../../data/busca';
import { useState, type FormEvent } from 'react';
import { salvar } from '../../data/armazem';
import { aoDesmarcar, aoMarcar, type Item } from '../../data/jogosModelo';
import { Botao } from '../Botao/Botao';
import { CapaJogo } from './CapaJogo';
import { marcar } from './FichaJogo';
import { Janela } from './Janela';

const POR_VEZ = 30;

interface Props {
  itens: Item[];
  /** Sem isto, cria uma lista nova. */
  lista?: { id: string; nome: string };
  /** Escolhe os jogos do backlog, que já tem nome. */
  backlog?: boolean;
  aoSalvar: (id: string) => void;
  aoFechar: () => void;
}

/** Nome da lista e, na mesma janela, os jogos da biblioteca que entram nela. */
export function EditorLista({ itens, lista, backlog, aoSalvar, aoFechar }: Props) {
  const [nome, setNome] = useState(lista?.nome ?? '');
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(POR_VEZ);
  const [escolhidos, setEscolhidos] = useState(() => new Set(itens.filter((i) => (backlog ? i.estado === 'backlog' : lista && i.listas?.includes(lista.id))).map((i) => i.id)));
  const sugestao = `Backlog ${new Date().getFullYear() + 1}`;
  const termo = busca.trim().toLocaleLowerCase('pt-BR');
  // No backlog só entram os que ainda não têm outra situação, para não apagar um “Finalizado”.
  const achados = itens.filter((i) => (!backlog || !i.estado || i.estado === 'backlog') && combina(termo, i.nome) > 0);

  const alternar = (id: string) => setEscolhidos((atual) => {
    const novo = new Set(atual);
    if (!novo.delete(id)) novo.add(id);
    return novo;
  });

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (backlog) {
      for (const i of itens) {
        const estava = i.estado === 'backlog';
        if (estava !== escolhidos.has(i.id)) marcar(i.id, estava ? aoDesmarcar('backlog') : aoMarcar(i, 'backlog'));
      }
      return aoSalvar('backlog');
    }
    if (!nome.trim()) return;
    const id = lista?.id ?? crypto.randomUUID();
    await salvar('listas', id, { nome: nome.trim() });
    for (const i of itens) {
      const estava = i.listas?.includes(id) ?? false;
      if (estava !== escolhidos.has(i.id)) marcar(i.id, { listas: estava ? i.listas!.filter((x) => x !== id) : [...(i.listas ?? []), id] });
    }
    aoSalvar(id);
  };

  return (
    <Janela titulo={backlog ? 'Jogos do backlog' : lista ? 'Editar lista' : 'Nova lista'} aoFechar={aoFechar}>
      <form className="editor-lista" onSubmit={guardar}>
        {!backlog && <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome da lista" aria-label="Nome da lista" maxLength={40} required />}
        {!backlog && !lista && nome !== sugestao && (
          <button type="button" className="editor-lista__sugestao" onClick={() => setNome(sugestao)}>{sugestao}</button>
        )}
        <input type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(POR_VEZ); }}
          placeholder="Procurar na biblioteca" aria-label="Procurar na biblioteca" />
        {achados.length === 0 && <p className="jogos__nota">Nenhum jogo encontrado.</p>}
        <ul className="editor-lista__jogos">
          {achados.slice(0, limite).map((i) => (
            <li key={i.id}>
              <button type="button" aria-pressed={escolhidos.has(i.id)} onClick={() => alternar(i.id)} title={i.nome}>
                <CapaJogo item={i} />
                <span>{i.nome}</span>
                {escolhidos.has(i.id) && <b aria-hidden><Check size={14} /></b>}
              </button>
            </li>
          ))}
        </ul>
        {achados.length > limite && <Botao variante="suave" type="button" onClick={() => setLimite((n) => n + POR_VEZ)}>Mostrar mais</Botao>}
        <div className="editor-lista__pe">
          <Botao type="submit">{backlog || lista ? 'Salvar' : 'Criar lista'}{escolhidos.size > 0 && ` · ${escolhidos.size}`}</Botao>
        </div>
      </form>
    </Janela>
  );
}
