import { useState, type FormEvent } from 'react';
import { OUTROS, type Categoria } from '../../data/agendaModelo';
import { criarEvento, type Repeticao } from '../../data/google';
import { dataLocal } from '../../data/modelos';
import { Aviso } from '../Aviso/Aviso';
import { Botao } from '../Botao/Botao';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { CampoData } from '../CampoData/CampoData';

export function NovoEvento({ dia, categorias, grupoInicial = '', aoCriar, aoFechar }: { grupoInicial?: string; dia: Date; categorias: Categoria[]; aoCriar: () => void; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState('');
  const [data, setData] = useState(dataLocal(dia));
  const [inteiro, setInteiro] = useState(true);
  const [de, setDe] = useState('09:00');
  const [ate, setAte] = useState('10:00');
  const [repete, setRepete] = useState<Repeticao>('');
  const [grupo, setGrupo] = useState(grupoInicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (!inteiro && ate <= de) return setErro('O fim precisa ser depois do começo.');
    setErro('');
    setSalvando(true);
    criarEvento({ titulo: titulo.trim(), data, horas: inteiro ? undefined : [de, ate], repete, categoria: grupo || undefined }).then(
      () => { aoCriar(); aoFechar(); },
      (x: Error) => { setErro(x.message); setSalvando(false); },
    );
  };

  return (
    <Janela titulo="Novo compromisso" aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <form className="novo-evento" onSubmit={enviar}>
        <label>Título<input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} required autoFocus /></label>
        <label>Dia<CampoData value={data} onChange={(d) => d && setData(d)} /></label>
        <label className="novo-evento__marca"><input type="checkbox" checked={inteiro} onChange={(e) => setInteiro(e.target.checked)} /> Dia inteiro</label>
        {!inteiro && (
          <div className="novo-evento__horas">
            <label>Começa<input type="time" value={de} onChange={(e) => setDe(e.target.value)} required /></label>
            <label>Termina<input type="time" value={ate} onChange={(e) => setAte(e.target.value)} required /></label>
          </div>
        )}
        <label>Repete
          <select value={repete} onChange={(e) => setRepete(e.target.value as Repeticao)}>
            <option value="">Não repete</option>
            <option value="WEEKLY">Toda semana</option>
            <option value="MONTHLY">Todo mês</option>
            <option value="YEARLY">Todo ano</option>
          </select>
        </label>
        <label>Grupo da legenda
          <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
            <option value="">Pelo título</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.id === OUTROS ? `${c.nome} (sem grupo)` : c.nome}</option>)}
          </select>
        </label>
        <Aviso texto={erro} />
        <Botao type="submit" disabled={salvando || !titulo.trim()}>{salvando ? 'Salvando…' : 'Adicionar à Google Agenda'}</Botao>
      </form>
    </Janela>
  );
}
