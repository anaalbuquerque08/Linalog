// As saídas do mês em seções: o que sai direto da conta, cartões de crédito, contas fixas, assinaturas e o que as empresas devem.
import { ArrowUpRight, Building2, CreditCard, Receipt, Repeat } from 'lucide-react';
import { cartoes, dinheiro, gastos, recorrentes } from '../../data/financas';
import { fixosPagos, lancamentosDoMes, minhaParte, somar } from '../../data/financasModelo';
import { Cartao } from '../Cartao/Cartao';
import { Banco, Bancos } from './Bancos';
import { PorDia } from './Conta';
import { Recorrentes } from './Recorrentes';
import { Reembolsos } from './Reembolsos';

const SECOES = [['debito', 'Débito e Pix', ArrowUpRight], ['cartoes', 'Cartões', CreditCard], ['fixos', 'Contas fixas', Receipt], ['assinaturas', 'Assinaturas', Repeat], ['receber', 'A receber', Building2]] as const;

interface Props {
  mes: string;
  /** A seção ou, na de cartões, o cartão escolhido. */
  aberto: string | undefined;
  abrir: (sub: string) => void;
  anotar: (cartao?: string) => void;
  irMes: (mes: string) => void;
  editar: (id: string) => void;
}

export function Saidas({ mes, aberto, abrir, anotar, irMes, editar }: Props) {
  const meus = cartoes();
  // Um cartão só de débito mora na seção de débito; qualquer outro, na de cartões.
  const secao = SECOES.find(([id]) => id === aberto)?.[0] ?? (!aberto || meus.find((c) => c.id === aberto)?.dados.soDebito ? 'debito' : 'cartoes');
  const todos = gastos();
  const fixos = recorrentes();
  const tudo = [...lancamentosDoMes(todos, mes), ...fixosPagos(fixos, mes, todos)];
  const direto = tudo.filter((l) => l.forma !== 'credito');
  const credito = tudo.filter((l) => l.forma === 'credito');
  const conta = meus.find((c) => c.dados.soDebito)?.id ?? '';
  const semCartao = credito.filter((l) => !meus.some((c) => c.id === l.cartao));
  const previsto = (tipo: 'fixo' | 'assinatura') => fixos.filter((r) => r.dados.tipo === tipo && (!r.dados.ate || mes <= r.dados.ate)).reduce((t, r) => t + minhaParte(r.dados), 0);
  const valores = {
    debito: somar(direto),
    cartoes: somar(credito),
    fixos: previsto('fixo'),
    assinaturas: previsto('assinatura'),
    receber: todos.filter((g) => g.dados.empresa && !g.dados.reembolsado).reduce((t, g) => t + g.dados.valor, 0),
  };

  return (
    <>
      <div className="secoes" role="tablist" aria-label="Seções das saídas">
        {SECOES.map(([id, rotulo, Simbolo]) => (
          <button key={id} type="button" role="tab" aria-selected={secao === id} onClick={() => abrir(id)}>
            <Simbolo size={22} aria-hidden /><span>{rotulo}</span><small>{dinheiro(valores[id])}</small>
          </button>
        ))}
      </div>

      {secao === 'debito' && <Banco key={mes} direto id={conta} nome="Débito, Pix e dinheiro" mes={mes} lista={direto} todosDoMes={tudo} anotar={anotar} irMes={irMes} editar={editar} />}
      {secao === 'cartoes' && (
        <>
          <Bancos mes={mes} aberto={aberto === 'cartoes' ? undefined : aberto} abrir={abrir} anotar={anotar} irMes={irMes} editar={editar} />
          {semCartao.length > 0 && (
            <Cartao titulo="Sem cartão">
              <PorDia itens={[...semCartao].sort((a, b) => b.data.localeCompare(a.data))} chave={(l) => `${l.id}-${l.numero}`}>
                {(l) => <button type="button" onClick={() => editar(l.id)}><span className="gastos__texto"><strong>{l.descricao || 'Gasto'}</strong>{l.detalhe && <small>{l.detalhe}</small>}</span><b>{dinheiro(l.noMes)}</b></button>}
              </PorDia>
            </Cartao>
          )}
        </>
      )}
      {secao === 'fixos' && <Recorrentes tipo="fixo" mes={mes} />}
      {secao === 'assinaturas' && <Recorrentes tipo="assinatura" mes={mes} />}
      {secao === 'receber' && (valores.receber ? <Reembolsos editar={editar} /> : (
        <Cartao titulo="A receber das empresas">
          <p className="fin__nota">Nada para receber. Ao anotar um gasto, marque “Foi gasto da empresa?” e ele aparece aqui.</p>
        </Cartao>
      ))}
    </>
  );
}
