// O salário em dólar: quanto foi pedido e quanto caiu na conta, em reais.
import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ajustar, apagarEntrada, dinheiro, dolar, entradas, nomeDaInvoice, salarioDolar, salvarEntrada } from '../../data/financas';
import { dolaresDa, escreverValor, lerValor, type Entrada } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { Janela } from '../Jogos/Janela';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';
import '../Jogos/Jogos.css';

const dia = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });
const escrito = (centavos: number) => (centavos / 100).toFixed(2).replace('.', ',');

export function Invoices() {
  const [form, setForm] = useState<{ id?: string; invoice?: Entrada }>();
  const [escolhendo, setEscolhendo] = useState(false);
  const salario = salarioDolar();
  const todas = entradas().filter((e) => e.dados.tipo === 'invoice').sort((a, b) => b.dados.data.localeCompare(a.dados.data));
  const mes = dataLocal().slice(0, 7);
  const noMes = todas.filter((e) => e.dados.recebidoEm?.startsWith(mes)).reduce((t, e) => t + (e.dados.valor ?? 0), 0);
  const grupos = [['A receber', todas.filter((e) => !e.dados.valor)], ['Recebidas', todas.filter((e) => e.dados.valor)]] as const;

  return (
    <>
    <section className="teto">
      <h2>Recebido de {salario.nome} neste mês</h2>
      <strong>{dinheiro(noMes)}</strong>
    </section>
    <Cartao>
      <div className="gasto__linha">
        <button type="button" className="fin__icone-botao" aria-expanded={escolhendo} aria-label="Escolher o ícone do salário" onClick={() => setEscolhendo(!escolhendo)}><Icone nome={salario.icone} /></button>
        <input key={salario.nome} className="gasto__texto salario__nome" defaultValue={salario.nome} maxLength={40} aria-label="Nome do salário" onBlur={(e) => e.target.value.trim() && void ajustar({ salarioDolar: { ...salario, nome: e.target.value.trim() } })} />
      </div>
      {escolhendo && <SeletorIcone valor={salario.icone} aoEscolher={(icone) => { void ajustar({ salarioDolar: { ...salario, icone } }); setEscolhendo(false); }} />}
      <button type="button" className="fin__novo" onClick={() => setForm({})}><Plus size={16} aria-hidden /> Novo salário</button>
      {todas.length === 0 && <p className="fin__nota">Anote quanto pediu em dólar e, quando cair, quanto entrou na conta.</p>}
      {grupos.map(([titulo, lista]) => lista.length > 0 && (
        <section key={titulo}>
          <h3 className="fin__rotulo">{titulo}</h3>
          <ul className="gastos">
            {lista.map(({ id, dados }) => (
              <li key={id}>
                <button type="button" onClick={() => setForm({ id, invoice: dados })}>
                  <span className="gastos__icone"><Icone nome={dados.icone ?? salario.icone} /></span>
                  <span className="gastos__texto">
                    <strong>{nomeDaInvoice(dados.nome)}</strong>
                    <small>{[!dados.recebidoEm && `pedido em ${dia(dados.data)}`, dados.recebidoEm && `recebida em ${dia(dados.recebidoEm)}`].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className="invoice__valores">
                    <b>{dolaresDa(dados) ? dolar(dolaresDa(dados)) : '—'}</b>
                    <small>{dados.valor ? `${dinheiro(dados.valor)}` : 'esperando'}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {form && <FormInvoice {...form} aoFechar={() => setForm(undefined)} />}
    </Cartao>
    </>
  );
}

function FormInvoice({ id, invoice, aoFechar }: { id?: string; invoice?: Entrada; aoFechar: () => void }) {
  const mesAtual = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const antes = invoice ? dolaresDa(invoice) : 0;
  const [pedido, setPedido] = useState(antes ? escrito(antes) : '');
  const [reais, setReais] = useState(invoice?.valor ? escrito(invoice.valor) : '');
  const [recebidoEm, setRecebidoEm] = useState(invoice?.recebidoEm ?? dataLocal());
  const total = lerValor(pedido);
  const centavos = lerValor(reais);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!total && !centavos) return;
    void salvarEntrada(id ?? crypto.randomUUID(), {
      tipo: 'invoice', nome: invoice?.nome ?? `${salarioDolar().nome} de ${mesAtual}`, data: invoice?.data ?? dataLocal(), icone: invoice?.icone,
      itens: total === antes ? invoice?.itens : total ? [{ nome: 'Salário', dolares: total }] : [],
      valor: centavos || undefined,
      recebidoEm: centavos ? recebidoEm : undefined,
    });
    aoFechar();
  };

  return (
    <Janela titulo={salarioDolar().nome} aoFechar={aoFechar}>
      <form className="gasto" onSubmit={guardar}>
        <span className="fin__rotulo">Pedido em dólar</span>
        <input className="gasto__texto" inputMode="decimal" value={pedido} placeholder="US$ 0,00" aria-label="Salário pedido em dólar" onChange={(e) => setPedido(e.target.value)} />
        <span className="fin__rotulo">Recebido na conta, em reais</span>
        <input className="gasto__texto" inputMode="decimal" value={reais} placeholder="Deixe vazio se ainda não caiu" aria-label="Valor recebido em reais" onChange={(e) => setReais(e.target.value)} />
        {centavos > 0 && (
          <>
            {total > 0 && <p className="fin__nota">Saiu a {escreverValor(Math.round((centavos / total) * 100))} por dólar.</p>}
            <span className="fin__rotulo">Caiu em</span>
            <CampoData value={recebidoEm} onChange={setRecebidoEm} />
          </>
        )}
        <Botao type="submit" disabled={!total && !centavos}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={() => { if (window.confirm('Apagar este salário?')) { void apagarEntrada(id); aoFechar(); } }}>Apagar</button>}
      </form>
    </Janela>
  );
}
