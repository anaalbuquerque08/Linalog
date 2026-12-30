// O salário em dólar: o que veio na invoice e quanto virou em reais.
import { Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ajustar, apagarEntrada, dinheiro, dolar, entradas, nomeDaInvoice, salarioDolar, salvarEntrada } from '../../data/financas';
import { dolaresDa, escreverValor, lerComSinal, lerValor, type Entrada } from '../../data/financasModelo';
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
  const grupos = [['A receber', todas.filter((e) => !e.dados.valor)], ['Recebidas', todas.filter((e) => e.dados.valor)]] as const;

  return (
    <Cartao>
      <div className="gasto__linha">
        <button type="button" className="fin__icone-botao" aria-expanded={escolhendo} aria-label="Escolher o ícone do salário" onClick={() => setEscolhendo(!escolhendo)}><Icone nome={salario.icone} /></button>
        <input key={salario.nome} className="gasto__texto salario__nome" defaultValue={salario.nome} maxLength={40} aria-label="Nome do salário" onBlur={(e) => e.target.value.trim() && void ajustar({ salarioDolar: { ...salario, nome: e.target.value.trim() } })} />
      </div>
      {escolhendo && <SeletorIcone valor={salario.icone} aoEscolher={(icone) => { void ajustar({ salarioDolar: { ...salario, icone } }); setEscolhendo(false); }} />}
      <button type="button" className="fin__novo" onClick={() => setForm({})}><Plus size={16} aria-hidden /> Nova invoice</button>
      {todas.length === 0 && <p className="fin__nota">Anote a invoice em dólar quando enviar e, quando o dinheiro cair, o valor em reais.</p>}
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
                    <small>{[`enviada em ${dia(dados.data)}`, dados.recebidoEm && `recebida em ${dia(dados.recebidoEm)}`, (dados.itens?.length ?? 0) > 1 && `${dados.itens!.length} itens`].filter(Boolean).join(' · ')}</small>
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
  );
}

function FormInvoice({ id, invoice, aoFechar }: { id?: string; invoice?: Entrada; aoFechar: () => void }) {
  const mesAtual = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const [nome, setNome] = useState(invoice?.nome && !/^invoice\b/i.test(invoice.nome) ? invoice.nome : `${salarioDolar().nome} de ${mesAtual}`);
  const [data, setData] = useState(invoice?.data ?? dataLocal());
  const [itens, setItens] = useState(invoice?.itens?.map((i) => ({ nome: i.nome, valor: escrito(i.dolares) })) ?? [{ nome: 'Salário', valor: '' }]);
  const [reais, setReais] = useState(invoice?.valor ? escrito(invoice.valor) : '');
  const [recebidoEm, setRecebidoEm] = useState(invoice?.recebidoEm ?? dataLocal());
  const total = itens.reduce((t, i) => t + lerComSinal(i.valor), 0);
  const centavos = lerValor(reais);
  const mudar = (n: number, campo: 'nome' | 'valor', texto: string) => setItens(itens.map((i, k) => (k === n ? { ...i, [campo]: texto } : i)));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!total && !centavos) return;
    void salvarEntrada(id ?? crypto.randomUUID(), {
      tipo: 'invoice', nome: nome.trim() || salarioDolar().nome, data, icone: invoice?.icone,
      itens: itens.filter((i) => lerComSinal(i.valor)).map((i) => ({ nome: i.nome.trim(), dolares: lerComSinal(i.valor) })),
      valor: centavos || undefined,
      recebidoEm: centavos ? recebidoEm : undefined,
    });
    aoFechar();
  };

  return (
    <Janela titulo={id ? 'Editar invoice' : 'Nova invoice'} aoFechar={aoFechar}>
      <form className="gasto" onSubmit={guardar}>
        <input className="gasto__texto" value={nome} maxLength={60} aria-label="Nome da invoice" onChange={(e) => setNome(e.target.value)} />
        <span className="fin__rotulo">Enviada em</span>
        <CampoData value={data} onChange={setData} />

        <span className="fin__rotulo">O que veio nela, em dólar (desconto com o sinal de menos)</span>
        {itens.map((item, n) => (
          <div className="invoice__item" key={n}>
            <input className="gasto__texto" value={item.nome} maxLength={40} placeholder="O que é" aria-label={`Item ${n + 1}`} onChange={(e) => mudar(n, 'nome', e.target.value)} />
            <input className="gasto__texto" value={item.valor} placeholder="US$" aria-label={`Valor do item ${n + 1} em dólar`} onChange={(e) => mudar(n, 'valor', e.target.value)} />
            <button type="button" aria-label={`Tirar item ${n + 1}`} disabled={itens.length === 1} onClick={() => setItens(itens.filter((_, k) => k !== n))}><X size={16} aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="fin__novo" onClick={() => setItens([...itens, { nome: '', valor: '' }])}><Plus size={16} aria-hidden /> Outro item</button>
        <p className="invoice__total">Total <b>{(total / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'USD' })}</b></p>

        <span className="fin__rotulo">Já caiu? Quanto você recebeu em reais</span>
        <input className="gasto__texto" inputMode="decimal" value={reais} placeholder="Deixe vazio se ainda não recebeu" aria-label="Valor recebido em reais" onChange={(e) => setReais(e.target.value)} />
        {centavos > 0 && (
          <>
            {total > 0 && <p className="fin__nota">Saiu a {escreverValor(Math.round((centavos / total) * 100))} por dólar.</p>}
            <span className="fin__rotulo">Recebida em</span>
            <CampoData value={recebidoEm} onChange={setRecebidoEm} />
          </>
        )}

        <Botao type="submit" disabled={!total && !centavos}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={() => { if (window.confirm('Apagar esta invoice?')) { void apagarEntrada(id); aoFechar(); } }}>Apagar invoice</button>}
      </form>
    </Janela>
  );
}
