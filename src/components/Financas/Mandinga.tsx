// O que vem da Mandinga: o salário do mês e o histórico do que já caiu.
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { dinheiro, entradas, recorrentes } from '../../data/financas';
import { ehDaMandinga, receitasDoMes, somarMeses, type Receita } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { PorDia } from './Conta';
import { EditarEntrada } from './EditarEntrada';
import { Recorrentes } from './Recorrentes';

export function Mandinga({ mes }: { mes: string }) {
  const [editando, setEditando] = useState<Receita>();
  const hoje = dataLocal();
  const todas = entradas();
  const fixas = recorrentes();
  // O último ano, para ver mês a mês o que caiu.
  const recebidas = Array.from({ length: 12 }, (_, i) => somarMeses(mes, -i))
    .flatMap((m) => receitasDoMes(todas, fixas, m, hoje))
    .filter((r) => r.tipo === 'mandinga');
  const noMes = recebidas.filter((r) => r.data.startsWith(mes)).reduce((t, r) => t + r.valor, 0);

  return (
    <>
      <section className="teto">
        <h2>Recebido da Mandinga no mês</h2>
        <strong>{dinheiro(noMes)}</strong>
      </section>
      <Recorrentes tipo="entrada" mes={mes} filtro={ehDaMandinga} titulo="Salário" nomeInicial="Mandinga" />
      <Cartao titulo="Já recebido">
        {recebidas.length === 0 && <p className="fin__nota">Nada recebido ainda.</p>}
        <PorDia itens={recebidas} chave={(r) => `${r.id}-${r.data}`}>
          {(r) => (
            <button type="button" onClick={() => setEditando(r)}>
              <span className="gastos__icone"><Icone nome={r.icone ?? 'dinheiro'} /></span>
              <span className="gastos__texto"><strong>{r.nome}</strong></span>
              <b>{dinheiro(r.valor)}</b>
              <Pencil size={15} className="gastos__lapis" aria-hidden />
            </button>
          )}
        </PorDia>
      </Cartao>
      {editando && <EditarEntrada receita={editando} mes={editando.data.slice(0, 7)} aoFechar={() => setEditando(undefined)} />}
    </>
  );
}
