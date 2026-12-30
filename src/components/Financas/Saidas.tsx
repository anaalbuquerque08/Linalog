// As saídas do mês: o geral e, em um toque, a fatura de cada cartão.
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { cartoes, dinheiro, gastos, nomesDasAreas, nomesDosCartoes, recorrentes } from '../../data/financas';
import { FORMAS, fixosPagos, lancamentosDoMes, somar } from '../../data/financasModelo';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { todasPessoas } from '../Pessoas/Pessoas';
import { Banco } from './Bancos';
import { Conta, PorDia } from './Conta';

interface Props {
  mes: string;
  anotar: (cartao?: string) => void;
  irMes: (mes: string) => void;
  editar: (id: string) => void;
  editarCartoes: () => void;
}

const SEM = 'sem-cartao';

export function Saidas({ mes, anotar, irMes, editar, editarCartoes }: Props) {
  const [qual, setQual] = useState('geral');
  const meus = cartoes();
  const tudo = [...lancamentosDoMes(gastos(), mes), ...fixosPagos(recorrentes(), mes)];
  const areas = nomesDasAreas();
  const nomes = nomesDosCartoes();
  const pessoas = new Map(todasPessoas().map((p) => [p.id, p.dados.nome]));
  const semCartao = tudo.filter((l) => !meus.some((c) => c.id === l.cartao));
  const atual = meus.find((c) => c.id === qual);
  const lista = qual === SEM ? semCartao : tudo;
  const dosOutros = somar(tudo.filter((l) => l.pessoa));

  const opcoes: [string, string][] = [['geral', 'Geral'], ...meus.map((c): [string, string] => [c.id, c.dados.nome]), ...(semCartao.length ? [[SEM, 'Sem cartão'] as [string, string]] : [])];

  return (
    <>
      <div className="fin__sub" role="tablist" aria-label="Qual cartão">
        {opcoes.map(([id, rotulo]) => <button key={id} type="button" role="tab" aria-selected={qual === id} onClick={() => setQual(id)}>{rotulo}</button>)}
      </div>

      {atual ? (
        <>
          <Banco key={`${atual.id}-${mes}`} id={atual.id} nome={atual.dados.nome} mes={mes} lista={tudo.filter((l) => l.cartao === atual.id)} todosDoMes={tudo} anotar={anotar} irMes={irMes} editar={editar} />
          <button type="button" className="fin__apagar" onClick={editarCartoes}>Mudar nome, cor, foto ou fechamento do cartão</button>
        </>
      ) : (
        <>
          {qual === 'geral' && (
            <Conta
              linhas={[
                ...meus.map((c) => ({ rotulo: c.dados.nome, valor: dinheiro(somar(tudo.filter((l) => l.cartao === c.id))), abrir: () => setQual(c.id) })),
                ...(semCartao.length ? [{ rotulo: 'Sem cartão', valor: dinheiro(somar(semCartao)), abrir: () => setQual(SEM) }] : []),
              ]}
              total={{ rotulo: 'Saiu no mês', valor: dinheiro(somar(tudo)) }}
            />
          )}
          {qual === 'geral' && dosOutros > 0 && <p className="fin__nota">{dinheiro(dosOutros)} são de outras pessoas e não contam como gasto seu.</p>}
          <Cartao titulo="Tudo o que saiu">
            <button type="button" className="fin__novo" onClick={() => anotar()}>Anotar gasto</button>
            {lista.length === 0 && <p className="fin__nota">Nada anotado neste mês ainda.</p>}
            <PorDia itens={[...lista].sort((a, b) => b.data.localeCompare(a.data))} chave={(l) => l.id}>
              {(l) => {
                const area = areas.get(l.area ?? '');
                return (
                  <button type="button" onClick={() => editar(l.id)}>
                    <span className="gastos__icone"><Icone nome={l.icone ?? area?.icone ?? 'carteira'} cor={area?.cor} /></span>
                    <span className="gastos__texto">
                      <strong>{l.descricao || area?.nome || 'Gasto'}</strong>
                      <small>{[FORMAS[l.forma], nomes.get(l.cartao ?? '')?.nome, area?.nome, l.de > 1 && `${l.numero}/${l.de}`, l.pessoa && pessoas.get(l.pessoa)].filter(Boolean).join(' · ')}</small>
                    </span>
                    <b>{dinheiro(l.noMes)}</b>
                    <Pencil size={14} className="gastos__lapis" aria-hidden />
                  </button>
                );
              }}
            </PorDia>
          </Cartao>
        </>
      )}
    </>
  );
}
