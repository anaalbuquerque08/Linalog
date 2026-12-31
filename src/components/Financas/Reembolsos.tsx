// O que as empresas ainda têm que devolver, de qualquer mês.
import { dinheiro, gastos, salvarGasto } from '../../data/financas';
import { EMPRESAS, type Empresa } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';

export function Reembolsos({ editar }: { editar: (id: string) => void }) {
  const pendentes = gastos().filter((g) => g.dados.empresa && !g.dados.reembolsado).sort((a, b) => b.dados.data.localeCompare(a.dados.data));
  if (!pendentes.length) return null;
  return (
    <Cartao titulo="A receber das empresas">
      {(Object.keys(EMPRESAS) as Empresa[]).map((e) => {
        const dela = pendentes.filter((g) => g.dados.empresa === e);
        if (!dela.length) return null;
        return (
          <div key={e}>
            <p className="reembolso__total"><strong>{EMPRESAS[e]}</strong><b>{dinheiro(dela.reduce((t, g) => t + g.dados.valor, 0))}</b></p>
            <ul className="gastos">
              {dela.map(({ id, dados: g }) => (
                <li key={id} className="reembolso">
                  <button type="button" onClick={() => editar(id)}>
                    <span className="gastos__icone"><Icone nome={g.icone ?? 'trabalho'} /></span>
                    <span className="gastos__texto"><strong>{g.descricao || 'Gasto'}</strong><small>{new Date(`${g.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}{g.detalhe && ` · ${g.detalhe}`}</small></span>
                    <b>{dinheiro(g.valor)}</b>
                  </button>
                  <button type="button" className="reembolso__recebi" onClick={() => void salvarGasto(id, { ...g, reembolsado: dataLocal() })}>Recebi</button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </Cartao>
  );
}
