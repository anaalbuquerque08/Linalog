import { SeletorCor } from '../SeletorCor/SeletorCor';
import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { OUTROS } from '../../data/agendaModelo';
import { idDoEspaco, ITENS, PESSOAL, useEspacos, type Item } from '../../data/espaco';
import { Aviso } from '../Aviso/Aviso';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import './Espacos.css';

/** Em Personalizar: criar espaços e escolher a cor e o que cada um mostra. */
export function Espacos() {
  const { espacos, guardar } = useEspacos();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const mudar = (id: string, m: object) => guardar(espacos.map((e) => (e.id === id ? { ...e, ...m } : e)));

  const adicionar = (ev: FormEvent) => {
    ev.preventDefault();
    const limpo = nome.trim();
    const id = idDoEspaco(limpo);
    if (!id || id === PESSOAL || id === OUTROS || espacos.some((e) => e.id === id)) return setErro('Escolha outro nome para o espaço.');
    guardar([...espacos, { id, nome: limpo, cor: '#3b4cb8', itens: ITENS.map((i) => i.id) }]);
    setErro('');
    setNome('');
  };

  const marcar = (id: string, itens: Item[], item: Item, sim: boolean) =>
    mudar(id, { itens: sim ? [...itens, item] : itens.filter((i) => i !== item) });

  return (
    <Cartao titulo="Espaços">
      <p className="espacos__nota">O Pessoal já existe. Crie outros para separar, por exemplo, um trabalho. Os compromissos entram no espaço quando o título ou a agenda têm o nome dele.</p>
      {espacos.map((e) => (
        <fieldset key={e.id} className="espacos__item">
          <legend>{e.nome}</legend>
          <div className="espacos__linha">
            <SeletorCor rotulo={`Cor de ${e.nome}`} valor={e.cor} aoMudar={(cor) => mudar(e.id, { cor })} />
            <input type="text" value={e.nome} maxLength={20} onChange={(x) => mudar(e.id, { nome: x.target.value })} aria-label="Nome do espaço" />
            <button type="button" aria-label={`Remover ${e.nome}`} title="Remover (o que foi anotado continua guardado)"
              onClick={() => guardar(espacos.filter((x) => x.id !== e.id))}><Trash2 size={16} aria-hidden /></button>
          </div>
          {ITENS.map((i) => (
            <label key={i.id}>
              <input type="checkbox" checked={e.itens.includes(i.id)} onChange={(x) => marcar(e.id, e.itens, i.id, x.target.checked)} /> {i.nome}
            </label>
          ))}
        </fieldset>
      ))}
      <form className="espacos__linha" onSubmit={adicionar}>
        <input type="text" value={nome} maxLength={20} onChange={(x) => setNome(x.target.value)} placeholder="Nome do novo espaço" aria-label="Nome do novo espaço" />
        <Botao type="submit" disabled={!nome.trim()}><Plus size={16} aria-hidden /> Adicionar espaço</Botao>
      </form>
      <Aviso texto={erro} />
    </Cartao>
  );
}
