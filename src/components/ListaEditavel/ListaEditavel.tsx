import { Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import './ListaEditavel.css';

export interface ItemLista {
  id: string;
  nome: string;
}

interface Props {
  rotulo: string;
  itens: ItemLista[];
  sugestoes?: string[];
  aoMudar: (itens: ItemLista[]) => void;
}

export function ListaEditavel({ rotulo, itens, sugestoes = [], aoMudar }: Props) {
  const [texto, setTexto] = useState('');
  const existe = (nome: string) => itens.some((i) => i.nome.toLowerCase() === nome.toLowerCase());

  const adicionar = (nome: string) => {
    const limpo = nome.trim();
    if (limpo && !existe(limpo)) aoMudar([...itens, { id: crypto.randomUUID(), nome: limpo }]);
    setTexto('');
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    adicionar(texto);
  };

  return (
    <div className="lista-editavel">
      <ul className="lista-editavel__itens">
        {itens.map((item) => (
          <li key={item.id} className="lista-editavel__item">
            {item.nome}
            <button type="button" aria-label={`Remover ${item.nome}`} onClick={() => aoMudar(itens.filter((i) => i.id !== item.id))}>
              <X size={16} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form className="lista-editavel__novo" onSubmit={enviar}>
        <input aria-label={rotulo} placeholder={rotulo} value={texto} maxLength={40} onChange={(e) => setTexto(e.target.value)} />
        <button type="submit" aria-label="Adicionar">
          <Plus size={20} aria-hidden />
        </button>
      </form>
      <div className="lista-editavel__sugestoes">
        {sugestoes.filter((s) => !existe(s)).map((s) => (
          <button key={s} type="button" onClick={() => adicionar(s)}>
            + {s}
          </button>
        ))}
      </div>
    </div>
  );
}
