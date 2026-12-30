// As datas das finanças como compromissos da agenda. São montadas na hora: nada é gravado no Google.
import { cartoes, dinheiro, fatura, gastos, recorrentes } from './financas';
import { cobrancaAnotada, diaNoMes, fixosPagos, lancamentosDoMes, somar, somarMeses, valeNoMes, valorNoMes } from './financasModelo';
import type { Evento } from './google';
import { dataLocal } from './modelos';

const evento = (id: string, dia: string, titulo: string, categoria: string): Evento =>
  ({ id: `financas-${id}-${dia}`, titulo, dias: [dia], inicio: dia, fim: dia, diaInteiro: true, agenda: 'Finanças', categoria });

/** Vencimentos de fatura, contas, assinaturas e entradas fixas entre duas datas (o fim fica de fora). */
export function eventosDasFinancas(de: Date, ate: Date): Evento[] {
  const inicio = dataLocal(de);
  const fim = dataLocal(ate);
  const hoje = dataLocal();
  const anotados = gastos();
  const fixos = recorrentes();
  const lista: Evento[] = [];
  for (let mes = inicio.slice(0, 7); mes <= fim.slice(0, 7); mes = somarMeses(mes, 1)) {
    const doMes = [...lancamentosDoMes(anotados, mes), ...fixosPagos(fixos, mes, anotados)];
    for (const { id, dados: c } of cartoes()) {
      const f = fatura(id, mes);
      const dia = f.vence ?? (c.vence ? diaNoMes(mes, c.vence) : undefined);
      if (c.soDebito || !dia) continue;
      const valor = f.valor ?? somar(doMes.filter((l) => l.cartao === id && l.forma === 'credito'));
      lista.push(evento(id, dia, `${f.paga ? '✓ ' : ''}Fatura ${c.nome}${valor ? ` · ${dinheiro(valor)}` : ''}`, 'cartoes'));
    }
    for (const { id, dados: r } of fixos) {
      if (!valeNoMes(r, mes)) continue;
      const entrada = r.tipo === 'entrada';
      const pago = entrada ? valorNoMes(r, mes, hoje) : cobrancaAnotada(r, mes, anotados) ?? valorNoMes(r, mes, hoje);
      lista.push(evento(id, diaNoMes(mes, r.dia), `${pago ? '✓ ' : ''}${entrada ? 'Receber' : 'Pagar'} ${r.nome} · ${dinheiro(pago || r.valor)}`, entrada ? 'pagamentos' : 'contas'));
    }
  }
  return lista.filter((e) => e.dias[0] >= inicio && e.dias[0] < fim);
}
