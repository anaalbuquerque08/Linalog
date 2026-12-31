// A aba de entradas: o que entrou no mês e cada fonte em sua divisão.
import { Pencil, Plus, X } from 'lucide-react';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { useState, type FormEvent } from 'react';
import { apagarEntrada, dinheiro, entradas, nomesDasAreas, nomeDaInvoice, recorrentes, salarioDolar, salvarEntrada } from '../../data/financas';
import { ehDaMandinga, lerValor, receitasDoMes, type Receita } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Cartao } from '../Cartao/Cartao';
import { Conta, PorDia } from './Conta';
import { Diarias } from './Diarias';
import { EditarEntrada } from './EditarEntrada';
import { Mandinga } from './Mandinga';
import { Invoices } from './Invoices';
import { Recorrentes } from './Recorrentes';
import { Sub } from './Sub';

export const SUB_ENTRADAS = [['mes', 'Do mês'], ['diarias', 'Diárias'], ['invoices', 'Salário em dólar'], ['mandinga', 'Mandinga'], ['fixa', 'Fixa e extras']] as const;
export type SubEntradas = (typeof SUB_ENTRADAS)[number][0];

const fontes = (): Record<Receita['tipo'], string> => ({ diaria: 'Diárias', invoice: salarioDolar().nome, mandinga: 'Mandinga', fixa: 'Fixa', extra: 'Extras' });
const iconeDe = (r: Receita) => r.icone ?? (r.tipo === 'invoice' ? salarioDolar().icone : r.tipo === 'diaria' ? 'sol' : sugerirIcone(r.nome) ?? 'dinheiro');
const dia = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

export function Entradas({ mes, sub, mudar }: { mes: string; sub: SubEntradas; mudar: (s: SubEntradas) => void }) {
  const FONTES = fontes();
  const areasPorId = nomesDasAreas();
  const receitas = receitasDoMes(entradas(), recorrentes(), mes, dataLocal()).map((r) => (r.tipo === 'invoice' ? { ...r, nome: nomeDaInvoice(r.nome) } : r));
  const total = receitas.reduce((t, r) => t + r.valor, 0);
  // Mesmo valor vindo de duas fontes diferentes: provavelmente anotado duas vezes.
  const repetida = (r: Receita) => receitas.some((o) => o.valor === r.valor && o.tipo !== r.tipo);

  const [editando, setEditando] = useState<Receita>();

  return (
    <>
      <Sub opcoes={SUB_ENTRADAS.map(([id, rotulo]) => [id, id === 'invoices' ? FONTES.invoice : rotulo] as const)} atual={sub} mudar={mudar} />
      {sub === 'mes' && (
        <>
          <Conta
            linhas={(Object.keys(FONTES) as Receita['tipo'][]).map((tipo) => ({ rotulo: FONTES[tipo], valor: dinheiro(receitas.filter((r) => r.tipo === tipo).reduce((t, r) => t + r.valor, 0)) }))}
            total={{ rotulo: 'Entrou no mês', valor: dinheiro(total) }}
          />
          <Cartao titulo="Uma por uma">
            {receitas.length === 0 && <p className="fin__nota">Nada entrou neste mês ainda.</p>}
            <PorDia itens={receitas} chave={(r) => `${r.tipo}-${r.id}`}>
              {(r) => (
                <button type="button" onClick={() => setEditando(r)}>
                  <span className="gastos__icone"><Icone nome={iconeDe(r)} /></span>
                  <span className="gastos__texto">
                    <strong>{r.nome}</strong>
                    <small>{r.nome === FONTES[r.tipo] ? 'Em dólar' : FONTES[r.tipo]}{areasPorId.has(r.area ?? '') && ` · ${areasPorId.get(r.area!)!.nome}`}{r.tipo === 'fixa' && ', conta sozinha'}{repetida(r) && <em className="balanco--faltou"> · parece repetida</em>}</small>
                  </span>
                  <b>{dinheiro(r.valor)}</b>
                  <Pencil size={15} className="gastos__lapis" aria-hidden />
                </button>
              )}
            </PorDia>
          </Cartao>
          {editando && <EditarEntrada receita={{ ...editando, icone: iconeDe(editando) }} mes={mes} aoFechar={() => setEditando(undefined)} />}
        </>
      )}
      {sub === 'mandinga' && <Mandinga mes={mes} />}
      {sub === 'diarias' && <Diarias mes={mes} />}
      {sub === 'invoices' && <Invoices />}
      {sub === 'fixa' && (
        <>
          <Recorrentes tipo="entrada" mes={mes} filtro={(nome) => !ehDaMandinga(nome)} />
          <Extras mes={mes} />
        </>
      )}
    </>
  );
}

function Extras({ mes }: { mes: string }) {
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(dataLocal());
  const centavos = lerValor(valor);
  const lista = entradas().filter((e) => e.dados.tipo === 'extra' && e.dados.data.startsWith(mes));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos) return;
    void salvarEntrada(crypto.randomUUID(), { tipo: 'extra', nome: nome.trim() || undefined, valor: centavos, data });
    setNome('');
    setValor('');
  };

  return (
    <Cartao titulo="Entradas extras">
      <p className="fin__nota">Um pix que chegou, uma venda, um presente.</p>
      <form className="gasto" onSubmit={guardar}>
        <input className="gasto__texto" value={nome} maxLength={40} placeholder="O que foi" aria-label="O que foi" onChange={(e) => setNome(e.target.value)} />
        <input className="gasto__texto" inputMode="decimal" value={valor} placeholder="Valor em reais" aria-label="Valor em reais" onChange={(e) => setValor(e.target.value)} />
        <CampoData value={data} onChange={setData} />
        <Botao type="submit" disabled={!centavos}><Plus size={16} aria-hidden /> Anotar entrada</Botao>
      </form>
      <ul className="gastos">
        {lista.map(({ id, dados }) => (
          <li key={id} className="gastos__linha">
            <span className="gastos__texto"><strong>{dados.nome || 'Entrada'}</strong><small>{dia(dados.data)}</small></span>
            <b>{dinheiro(dados.valor ?? 0)}</b>
            <button type="button" className="fixos__editar" aria-label={`Apagar ${dados.nome || 'entrada'}`} onClick={() => window.confirm('Apagar esta entrada?') && void apagarEntrada(id)}><X size={16} aria-hidden /></button>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
