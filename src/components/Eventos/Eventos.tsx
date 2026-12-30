import { MapPin, Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { chaveDoEvento, nomeDoEvento, type Ajuste, type Ajustes } from '../../data/agendaAjustes';
import { obter, salvar } from '../../data/armazem';
import { categoriaDe, especialDe } from '../../data/agendaModelo';
import type { Evento } from '../../data/google';
import { Marca } from './Marca';
import { useCategorias } from './useCategorias';
import './Eventos.css';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const lerAjustes = () => obter<Ajustes>('config', 'agendaAjustes') ?? {};
const gravar = (chave: string, m: Ajuste) => {
  const todos = lerAjustes();
  void salvar('config', 'agendaAjustes', { ...todos, [chave]: { ...todos[chave], ...m } });
};

export function Eventos({ itens, comDia = false, editavel = false }: { itens: Evento[]; comDia?: boolean; editavel?: boolean }) {
  const { categorias } = useCategorias();
  const [editando, setEditando] = useState<{ id: string; nome: string; dia: string; categoria: string }>();

  const salvarEdicao = (ev: FormEvent, e: Evento) => {
    ev.preventDefault();
    if (!editando) return;
    const nome = editando.nome.trim();
    gravar(chaveDoEvento(e), {
      ...(nome && nome !== nomeDoEvento(e.titulo) && { titulo: nome }),
      ...(editando.categoria !== categoriaDe(e, categorias).id && { categoria: editando.categoria }),
    });
    if (editando.dia && editando.dia !== e.dias[0]) gravar(e.id, { dia: editando.dia });
    setEditando(undefined);
  };
  const excluir = (e: Evento) => {
    const repete = e.id.startsWith('financas-') ? ' Ele some de todos os meses.' : ' No Google Agenda ele continua.';
    if (confirm(`Excluir "${nomeDoEvento(e.titulo)}" da agenda do Linalog?${repete}`)) gravar(chaveDoEvento(e), { escondido: true });
  };
  return (
    <ul className="eventos">
      {itens.map((e) => (
        <li key={e.id} style={{ borderLeftColor: categoriaDe(e, categorias).cor }}>
          <strong>{especialDe(e.titulo) && <Marca categoria={categoriaDe(e, categorias)} titulo={e.titulo} />} {e.titulo}</strong>
          <span>
            {comDia && `${new Date(`${e.dias[0]}T12:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })} · `}
            {e.diaInteiro ? 'Dia inteiro' : `${hora(e.inicio)} – ${hora(e.fim)}`} · {categoriaDe(e, categorias).nome}
          </span>
          {e.local && <span><MapPin size={12} aria-hidden /> {e.local}</span>}
          {editavel && editando?.id !== e.id && (
            <div className="eventos__acoes">
              <button type="button" onClick={() => setEditando({ id: e.id, nome: nomeDoEvento(e.titulo), dia: e.dias[0], categoria: categoriaDe(e, categorias).id })}><Pencil size={13} aria-hidden /> Editar</button>
              <button type="button" onClick={() => excluir(e)}><Trash2 size={13} aria-hidden /> Excluir</button>
            </div>
          )}
          {editavel && editando?.id === e.id && (
            <form className="novo-evento" onSubmit={(ev) => salvarEdicao(ev, e)}>
              <label>Nome<input type="text" required autoFocus value={editando.nome} onChange={(ev) => setEditando({ ...editando, nome: ev.target.value })} /></label>
              <label>Data<input type="date" required value={editando.dia} onChange={(ev) => setEditando({ ...editando, dia: ev.target.value })} /></label>
              <label>Categoria<select value={editando.categoria} onChange={(ev) => setEditando({ ...editando, categoria: ev.target.value })}>
                {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select></label>
              <div className="eventos__acoes">
                <button type="submit">Salvar</button>
                <button type="button" onClick={() => setEditando(undefined)}>Cancelar</button>
              </div>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
