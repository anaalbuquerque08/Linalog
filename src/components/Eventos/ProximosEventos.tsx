import { ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { Link } from 'react-router';
import { useState } from 'react';
import { categoriaDe, especialDe } from '../../data/agendaModelo';
import { googleEmDia } from '../../data/google';
import { Cartao } from '../Cartao/Cartao';
import { Marca } from './Marca';
import { useCategorias } from './useCategorias';
import { useEventos } from './useEventos';
import './ProximosEventos.css';

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const curto = (d: Date, opcoes: Intl.DateTimeFormatOptions) => d.toLocaleDateString('pt-BR', opcoes).replace('.', '');

/** Cartão da tela Hoje: o que vem nas próximas duas semanas, três de cada vez. */
export function ProximosEventos() {
  const [[de, ate]] = useState(() => {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    const fim = new Date(inicio);
    fim.setDate(fim.getDate() + 14);
    return [inicio, fim];
  });
  const { eventos } = useEventos(de, ate);
  const { categorias, visivel } = useCategorias();
  const [tudo, setTudo] = useState(false);
  const proximos = eventos.filter(visivel).filter((e) => e.diaInteiro || Date.parse(e.fim) > Date.now());
  const resto = proximos.length - 3;

  return (
    <Cartao titulo="Próximos compromissos">
      {proximos.length > 0 ? (
        <ul className="proximos">
          {(tudo ? proximos : proximos.slice(0, 3)).map((e) => {
            const categoria = categoriaDe(e, categorias);
            const dia = new Date(`${e.dias[0]}T12:00`);
            return (
              <li key={e.id}>
                <span className="proximos__dia" style={{ color: categoria.cor }}>
                  <strong>{dia.getDate()}</strong>
                  <small>{curto(dia, { month: 'short' })}</small>
                </span>
                <span className="proximos__texto">
                  <strong>{especialDe(e.titulo) && <Marca categoria={categoria} titulo={e.titulo} />} {e.titulo}</strong>
                  <span className="proximos__hora"><Clock size={13} aria-hidden /> {e.diaInteiro ? 'Dia inteiro' : `${hora(e.inicio)} – ${hora(e.fim)}`}</span>
                  <small>{[curto(dia, { weekday: 'long' }), categoria.nome, e.local].filter(Boolean).join(' · ')}</small>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <p className="hoje__vazio">{googleEmDia() ? 'Nada marcado nos próximos dias.' : <Link to="/agenda">Reconecte a Google Agenda para atualizar.</Link>}</p>}
      {resto > 0 && (
        <button type="button" className="proximos__mais" aria-expanded={tudo} onClick={() => setTudo((v) => !v)}>
          {tudo ? <><ChevronUp size={16} aria-hidden /> Ver menos</> : <><ChevronDown size={16} aria-hidden /> Ver mais {resto}</>}
        </button>
      )}
    </Cartao>
  );
}
