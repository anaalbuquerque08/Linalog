// A comemoração de quem guardou, com a conta aberta para ver que bate.
import { Check, PiggyBank } from 'lucide-react';
import { ajustes, dinheiro } from '../../data/financas';

interface Props {
  /** Sem `mes`, fala do período todo. */
  mes?: string;
  guardado: number;
  /** Entrou menos saiu, no mês. */
  sobrou?: number;
  naConta?: number;
}

const comSinal = (v: number) => `${v < 0 ? '−' : ''}${dinheiro(Math.abs(v))}`;

export function Conquista({ mes, guardado, sobrou, naConta }: Props) {
  if (guardado <= 0) return null;
  const quando = mes ? `em ${new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long' })}` : 'até agora';
  // Um mês sem todos os lançamentos não fecha pela soma: vale o que foi informado.
  const total = (mes ? ajustes().sobrasDoMes?.[mes] : undefined) ?? sobrou;
  const livre = total === undefined ? undefined : total - guardado;
  const fora = livre !== undefined && naConta !== undefined ? naConta - livre : undefined;
  return (
    <section className="conquista">
      <p className="conquista__topo">
        <span><PiggyBank size={24} aria-hidden /></span>
        <strong>Parabéns! Você guardou {dinheiro(guardado)} {quando} 🎉</strong>
      </p>
      {livre !== undefined && (
        <dl>
          <div><dt>Sobrou no mês</dt><dd>{comSinal(total!)}</dd></div>
          <div><dt>Foi para a caixinha</dt><dd>− {dinheiro(guardado)}</dd></div>
          <div className="conquista__total"><dt>Fica na conta</dt><dd>{comSinal(livre)}</dd></div>
          {naConta !== undefined && <div><dt>Você tem na conta</dt><dd>{comSinal(naConta)}</dd></div>}
        </dl>
      )}
      {/* Sobrar a mais não é erro: às vezes entra um dinheirinho sem anotar. */}
      {fora !== undefined && (fora >= 0
        ? <p className="conquista__bate"><Check size={16} aria-hidden /> {fora ? `A conta bate, e ainda tem ${dinheiro(fora)} de dinheirinho extra.` : 'A conta bate.'}</p>
        : <p className="fin__nota">Faltam {dinheiro(-fora)}: algo saiu e não foi anotado.</p>)}
    </section>
  );
}
