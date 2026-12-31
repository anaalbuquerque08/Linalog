// As faturas e contas do mês que vem a vencer; marcadas todas, passa para o mês seguinte.
import { Check } from 'lucide-react';
import { useState } from 'react';
import { cartoes, dinheiro, fatura, gastos, recorrentes, salvarFatura, salvarRecorrente } from '../../data/financas';
import { diaNoMes, fixosPagos, lancamentosDoMes, minhaParte, somar, somarMeses, valeNoMes } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import './ContasAPagar.css';

const diaCurto = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

export function ContasAPagar({ mes, irPara, mini }: { mes: string; irPara: (aba: string, sub?: string) => void; /** Versão pequena, para a página inicial. */ mini?: boolean }) {
  const [reverPago, setReverPago] = useState(false);
    const hoje = dataLocal();
    const todos = gastos();
    const fixos = recorrentes();
    const nomeDe = (m: string) => new Date(`${m}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long' });
    /** Tudo o que vence naquele mês: faturas e contas fixas, na ordem das datas. */
    const contasDe = (m: string) => {
      const faturas = cartoes().filter((c) => !c.dados.soDebito).map((c) => {
        const f = fatura(c.id, m);
        const lancado = somar([...lancamentosDoMes(todos, m), ...fixosPagos(fixos, m, todos)].filter((l) => l.cartao === c.id && l.forma === 'credito'));
        return {
          chave: c.id, nome: c.dados.nome, cor: c.dados.cor, vence: f.vence ?? diaNoMes(m, c.dados.vence ?? 5),
          valor: (f.valor ?? lancado) - (f.adiantado?.valor ?? 0), paga: Boolean(f.paga),
          abrir: () => irPara('saidas', c.id), marcar: () => void salvarFatura(c.id, m, { ...f, paga: !f.paga }),
        };
      });
      const contas = fixos.filter((r) => r.dados.tipo === 'fixo' && !r.dados.automatica && valeNoMes(r.dados, m)).map(({ id, dados }) => {
        const paga = Boolean(dados.pagos?.[m]);
        const pagos = { ...dados.pagos };
        if (paga) delete pagos[m];
        else pagos[m] = minhaParte(dados);
        return {
          chave: id, nome: dados.nome, cor: undefined as string | undefined, vence: diaNoMes(m, dados.dia),
          valor: minhaParte(dados), paga,
          abrir: () => irPara('saidas', 'fixos'), marcar: () => void salvarRecorrente(id, { ...dados, pagos }),
        };
      });
      return [...faturas, ...contas].filter((l) => l.valor > 0).sort((x, y) => x.vence.localeCompare(y.vence));
    };
    // No mês de agora, o que já venceu fica para trás; e um mês todo marcado dá lugar ao seguinte.
    let m = mes === hoje.slice(0, 7) && contasDe(mes).every((l) => l.paga || l.vence < hoje) ? somarMeses(mes, 1) : mes;
    let anterior: string | undefined;
    const tudoPago = (x: string) => contasDe(x).length > 0 && contasDe(x).every((l) => l.paga);
    for (let n = 0; n < 3 && tudoPago(m); n++) [anterior, m] = [m, somarMeses(m, 1)];
    if (reverPago && anterior) m = anterior;
    const linhas = contasDe(m);
    const falta = linhas.filter((l) => !l.paga).reduce((s, l) => s + l.valor, 0);
  if (mini) {
    return (
      <Cartao titulo="Contas a pagar">
        <p className="contas-mini__topo"><span>{nomeDe(m)}</span>{linhas.length > 0 && <small>{falta ? `falta ${dinheiro(falta)}` : 'tudo pago'}</small>}</p>
        {linhas.length === 0 && <p className="contas-mini__rever">Nada anotado para {nomeDe(m)} ainda.</p>}
        <ul className="contas-mini">
          {linhas.map((l) => (
            <li key={l.chave} className={l.paga ? 'contas-mini--paga' : ''}>
              <button type="button" className="contas-mini__conta" onClick={l.abrir}>
                <small>dia {Number(l.vence.slice(8))}</small><span>{l.nome}</span><b>{dinheiro(l.valor)}</b>
              </button>
              <button type="button" className="contas-mini__marca" aria-pressed={l.paga} aria-label={`${l.paga ? 'Desmarcar' : 'Marcar paga'}: ${l.nome}`} onClick={l.marcar}><Check size={14} aria-hidden /></button>
            </li>
          ))}
        </ul>
        {anterior && <button type="button" className="contas-mini__rever" onClick={() => setReverPago(!reverPago)}>{reverPago ? 'Voltar ao próximo mês' : `Rever ${nomeDe(anterior)}`}</button>}
      </Cartao>
    );
  }
  return (
    <Cartao titulo="Contas a pagar">
      <p className="contas__mes">De {nomeDe(m)} de {m.slice(0, 4)}</p>
        {linhas.length === 0 ? <p className="fin__nota">Nada anotado para {nomeDe(m)} ainda.</p> : (
          <>
            <p className="fin__nota">{falta ? `Falta pagar ${dinheiro(falta)}` : 'Tudo pago'}</p>
            <ul className="gastos">
              {linhas.map((l) => (
                <li key={l.chave} className="resumo__cartao">
                  <button type="button" onClick={l.abrir}>
                    <i className="resumo__cor" style={{ background: l.cor ?? 'var(--cor-destaque)' }} aria-hidden />
                    <span className="gastos__texto"><strong>{l.nome}</strong><small>vence {diaCurto(l.vence)}</small></span>
                    <b>{dinheiro(l.valor)}</b>
                  </button>
                  <button type="button" className="resumo__pagar" aria-pressed={l.paga} onClick={l.marcar}>{l.paga ? <><Check size={15} aria-hidden /> Paga</> : 'Marcar paga'}</button>
                </li>
              ))}
            </ul>
          </>
        )}
        {anterior && <button type="button" className="resumo__mais" onClick={() => setReverPago(!reverPago)}>{reverPago ? 'Voltar ao próximo mês' : `Rever ${nomeDe(anterior)}, já pago`}</button>}
        <button type="button" className="resumo__mais" onClick={() => irPara('saidas', 'fixos')}>Ver fixos e assinaturas</button>
      </Cartao>
    );
}
