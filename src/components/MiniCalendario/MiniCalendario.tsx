import { Cartao } from '../Cartao/Cartao';
import './MiniCalendario.css';

export function MiniCalendario({ hoje }: { hoje: Date }) {
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();
  const vazios = new Date(ano, mes, 1).getDay();
  const dias = new Date(ano, mes + 1, 0).getDate();
  const nome = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <Cartao titulo={nome.charAt(0).toUpperCase() + nome.slice(1)}>
      <div className="mini-calendario">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
          <span key={i} className="mini-calendario__semana" aria-hidden>{d}</span>
        ))}
        {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: dias }, (_, i) => (
          <span key={i} className="mini-calendario__dia" aria-current={i + 1 === hoje.getDate() ? 'date' : undefined}>
            {i + 1}
          </span>
        ))}
      </div>
    </Cartao>
  );
}
