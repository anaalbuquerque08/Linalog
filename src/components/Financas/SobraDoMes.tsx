// No fim do mês, o que sobrou vai para uma caixinha. O dinheiro em conta continua o informado.
import { useState, type FormEvent } from 'react';
import { ajustes, dinheiro, reservas, salvarReserva } from '../../data/financas';
import { diaNoMes, escreverValor, lerValor, type Reserva } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';

const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long' });

export function SobraDoMes({ mes, sobrou }: { mes: string; sobrou: number }) {
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState('');
  const [escolhida, setEscolhida] = useState<string>();
  const caixinhas = reservas().filter((r) => r.dados.tipo === 'caixinha');
  const feita = caixinhas.find((r) => r.dados.movimentos.some((m) => m.fechamento === mes));
  const destino = caixinhas.find((r) => r.id === escolhida) ?? caixinhas.find((r) => /^reserva/i.test(r.dados.nome)) ?? caixinhas[0];
  const hoje = dataLocal();

  if (mes > hoje.slice(0, 7) || mes < (ajustes().relatoriosDesde ?? mes) || !destino) return null;

  const gravar = (id: string, r: Reserva, movimentos: Reserva['movimentos'], diferenca: number) =>
    void salvarReserva(id, { ...r, movimentos, ...(r.atual !== undefined && { atual: r.atual + diferenca }) });

  if (feita) {
    const foi = feita.dados.movimentos.filter((m) => m.fechamento === mes).reduce((t, m) => t + m.valor, 0);
    return (
      <p className="fin__nota">
        A sobra de {nomeDoMes(mes)}, {dinheiro(foi)}, está em {feita.dados.nome}.{' '}
        <button type="button" className="fin__apagar" onClick={() => gravar(feita.id, feita.dados, feita.dados.movimentos.filter((m) => m.fechamento !== mes), -foi)}>Desfazer</button>
      </p>
    );
  }

  if (!aberto) {
    return <button type="button" className="resumo__mais" onClick={() => { setValor(sobrou > 0 ? escreverValor(sobrou).replace(/[^\d,]/g, '') : ''); setAberto(true); }}>Mandar a sobra de {nomeDoMes(mes)} para a caixinha</button>;
  }

  const centavos = lerValor(valor);
  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos) return;
    const fim = diaNoMes(mes, 31);
    gravar(destino.id, destino.dados, [...destino.dados.movimentos, { data: fim < hoje ? fim : hoje, valor: centavos, fechamento: mes }], centavos);
    setAberto(false);
  };

  return (
    <form className="fechar" onSubmit={guardar}>
      <label>Quanto sobrou de {nomeDoMes(mes)}?<input className="gasto__texto" inputMode="decimal" value={valor} placeholder="0,00" autoFocus onChange={(e) => setValor(e.target.value)} /></label>
      <div className="fin__chips" role="group" aria-label="Caixinha">
        {caixinhas.map(({ id, dados }) => <button key={id} type="button" aria-pressed={destino.id === id} onClick={() => setEscolhida(id)}>{dados.nome}</button>)}
      </div>
      <p className="fin__nota">O saldo da sua conta não muda.</p>
      <div className="saidas__botoes">
        <button type="submit" className="resumo__paguei" disabled={!centavos}>Mandar</button>
        <button type="button" className="resumo__mais" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </form>
  );
}
