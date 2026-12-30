import { useState, type FormEvent } from 'react';
import { apagar, listar, salvar } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import './Tarefas.css';

interface Tarefa {
  texto: string;
  criada: number;
  /** Dia em que foi concluída */
  feitaEm?: string;
}

/** As pendentes continuam até serem feitas; as concluídas somem no dia seguinte. */
export function Tarefas({ dia, colecao = 'tarefas' }: { dia: string; colecao?: string }) {
  const [texto, setTexto] = useState('');
  useVersaoDados();
  const tarefas = listar<Tarefa>(colecao)
    .filter((t) => !t.dados.feitaEm || t.dados.feitaEm === dia)
    .sort((a, b) => a.dados.criada - b.dados.criada);

  const adicionar = (e: FormEvent) => {
    e.preventDefault();
    const limpo = texto.trim();
    if (limpo) void salvar(colecao, crypto.randomUUID(), { texto: limpo, criada: Date.now() });
    setTexto('');
  };

  return (
    <Cartao titulo="Tarefas de hoje">
      <ul className="tarefas">
        {tarefas.map(({ id, dados }) => (
          <li key={id}>
            <label>
              <input type="checkbox" checked={Boolean(dados.feitaEm)}
                onChange={(e) => void salvar(colecao, id, { ...dados, feitaEm: e.target.checked ? dia : undefined })} />
              <span>{dados.texto}</span>
            </label>
            <button type="button" aria-label={`Apagar ${dados.texto}`} onClick={() => void apagar(colecao, id)}>×</button>
          </li>
        ))}
      </ul>
      <form onSubmit={adicionar}>
        <input className="tarefas__nova" aria-label="Nova tarefa" placeholder="Nova tarefa e Enter" maxLength={120}
          value={texto} onChange={(e) => setTexto(e.target.value)} />
      </form>
    </Cartao>
  );
}
