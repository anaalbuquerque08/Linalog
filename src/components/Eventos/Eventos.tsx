import { MapPin } from 'lucide-react';
import { categoriaDe, especialDe } from '../../data/agendaModelo';
import type { Evento } from '../../data/google';
import { Marca } from './Marca';
import { useCategorias } from './useCategorias';
import './Eventos.css';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function Eventos({ itens, comDia = false }: { itens: Evento[]; comDia?: boolean }) {
  const { categorias } = useCategorias();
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
        </li>
      ))}
    </ul>
  );
}
