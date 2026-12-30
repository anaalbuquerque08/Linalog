import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { categoriaDe } from '../../data/agendaModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { useBalao } from '../Eventos/Balao';
import { useCategorias } from '../Eventos/useCategorias';
import { useEventos } from '../Eventos/useEventos';
import './MiniCalendario.css';

/** Anel em volta do dia; com mais de um grupo, o anel é dividido entre as cores. */
const anel = (cores: string[]) =>
  `conic-gradient(${cores.map((c, i) => `${c} ${(i * 100) / cores.length}% ${((i + 1) * 100) / cores.length}%`).join(', ')})`;

export function MiniCalendario({ hoje }: { hoje: Date }) {
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();
  const vazios = new Date(ano, mes, 1).getDay();
  const dias = new Date(ano, mes + 1, 0).getDate();
  const nome = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const { eventos } = useEventos(new Date(ano, mes, 1), new Date(ano, mes + 1, 1));
  const { categorias, visivel } = useCategorias();
  const { aoPassar, balao } = useBalao();

  return (
    <Link to="/agenda" className="mini-calendario__link" aria-label="Abrir a agenda">
      <Cartao titulo={nome.charAt(0).toUpperCase() + nome.slice(1)}>
        <div className="mini-calendario">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
            <span key={i} className="mini-calendario__semana" aria-hidden>{d}</span>
          ))}
          {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
          {Array.from({ length: dias }, (_, i) => {
            const chave = dataLocal(new Date(ano, mes, i + 1));
            const itens = eventos.filter((e) => e.dias.includes(chave) && visivel(e));
            const cores = [...new Set(itens.map((e) => categoriaDe(e, categorias).cor))];
            return (
              <span key={i} className={`mini-calendario__dia${cores.length ? ' mini-calendario__dia--marcado' : ''}`}
                style={cores.length ? { '--anel': anel(cores) } as CSSProperties : undefined}
                aria-current={i + 1 === hoje.getDate() ? 'date' : undefined} {...aoPassar(itens)}>
                {i + 1}
              </span>
            );
          })}
        </div>
      </Cartao>
      {balao}
    </Link>
  );
}
