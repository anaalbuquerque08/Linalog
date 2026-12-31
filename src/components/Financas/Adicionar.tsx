// A janela do botão "Adicionar": uma saída, uma entrada ou dinheiro indo para uma caixinha.
import { ArrowDownLeft, ArrowUpRight, PiggyBank } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { dinheiro, reservas, saldoNaConta, salarioDolar, salvarEntrada, salvarReserva } from '../../data/financas';
import { lerValor, saldo, type Gasto } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { JanelaGrana, Resumo } from './JanelaGrana';
import { FormGasto } from './FormGasto';

export interface Pedido {
  tipo?: 'saida' | 'entrada' | 'guardar';
  /** Ao editar uma saída. */
  id?: string;
  gasto?: Gasto;
  noCartao?: string;
  reserva?: string;
  tirar?: boolean;
}

const TIPOS = [['saida', 'Saída', ArrowUpRight], ['entrada', 'Entrada', ArrowDownLeft], ['guardar', 'Guardar', PiggyBank]] as const;

export function Adicionar({ pedido, aoFechar, aoSalvar }: { pedido: Pedido; aoFechar: () => void; aoSalvar: (mes: string, cartao?: string) => void }) {
  const [tipo, setTipo] = useState(pedido.tipo ?? 'saida');
  const escolha = pedido.id ? undefined : (
    <div className="serie__situacao grana__tipos" role="tablist" aria-label="O que adicionar">
      {TIPOS.map(([v, nome, Simbolo]) => <button key={v} type="button" role="tab" aria-selected={tipo === v} aria-pressed={tipo === v} onClick={() => setTipo(v)}><Simbolo size={18} aria-hidden /> {nome}</button>)}
    </div>
  );

  if (tipo === 'saida') return <FormGasto id={pedido.id} gasto={pedido.gasto} noCartao={pedido.noCartao} acima={escolha} aoFechar={aoFechar} aoSalvar={aoSalvar} />;
  return tipo === 'entrada' ? <Entrada escolha={escolha} aoFechar={aoFechar} /> : <Guardar escolha={escolha} pedido={pedido} aoFechar={aoFechar} />;
}

const Valor = ({ valor, mudar }: { valor: string; mudar: (v: string) => void }) => (
  <label className="grana__valor">
    <span>R$</span>
    <input inputMode="decimal" placeholder="0,00" aria-label="Valor em reais" value={valor} onChange={(e) => mudar(e.target.value)} />
  </label>
);

function Entrada({ escolha, aoFechar }: { escolha: ReactNode; aoFechar: () => void }) {
  const [valor, setValor] = useState('');
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<'extra' | 'diaria' | 'invoice'>('extra');
  const [pedidoUS, setPedidoUS] = useState('');
  const [data, setData] = useState(dataLocal());
  const centavos = lerValor(valor);
  const naMao = saldoNaConta();

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos) return;
    const dia = data || dataLocal();
    void salvarEntrada(crypto.randomUUID(), { tipo, data: dia, valor: centavos, ...(nome.trim() && { nome: nome.trim() }), ...(tipo === 'invoice' && lerValor(pedidoUS) > 0 && { itens: [{ nome: 'Salário', dolares: lerValor(pedidoUS) }] }), ...(tipo === 'invoice' && { recebidoEm: dia }) });
    aoFechar();
  };

  return (
    <JanelaGrana titulo="Nova entrada" aoFechar={aoFechar} capa={<Resumo valor={centavos} rotulo="Na conta" antes={naMao} depois={naMao === undefined ? undefined : naMao + centavos} />} lado={(
      <>
        {escolha}
        <section className="grana__caixa">
          <span className="fin__rotulo">Quando</span>
          <CampoData value={data} onChange={setData} />
        </section>
      </>
    )}>
      <form id="form-entrada" className="gasto" onSubmit={salvar}>
        <section className="grana__caixa">
          <span className="fin__rotulo">{tipo === 'invoice' ? 'Recebido na conta' : 'Quanto'}</span>
          <Valor valor={valor} mudar={setValor} />
          {tipo === 'invoice' && <input className="gasto__texto" inputMode="decimal" value={pedidoUS} placeholder="Pedido em dólar: US$ 0,00" aria-label="Salário pedido em dólar" onChange={(e) => setPedidoUS(e.target.value)} />}
          <span className="fin__rotulo">O que entrou</span>
          <div className="fin__chips" role="group" aria-label="O que entrou">
            {([['extra', 'Extra'], ['diaria', 'Diária'], ['invoice', salarioDolar().nome]] as const).map(([v, rotulo]) => <button key={v} type="button" aria-pressed={tipo === v} onClick={() => setTipo(v)}>{rotulo}</button>)}
          </div>
          <input className="gasto__texto" value={nome} maxLength={40} placeholder="De onde veio (opcional)" aria-label="De onde veio" onChange={(e) => setNome(e.target.value)} />
        </section>
      </form>
      <Botao type="submit" form="form-entrada" disabled={!centavos}>Salvar entrada</Botao>
    </JanelaGrana>
  );
}

function Guardar({ escolha, pedido, aoFechar }: { escolha: ReactNode; pedido: Pedido; aoFechar: () => void }) {
  const caixinhas = reservas();
  const [valor, setValor] = useState('');
  const [escolhida, setEscolhida] = useState(pedido.reserva ?? caixinhas[0]?.id);
  const [tirar, setTirar] = useState(Boolean(pedido.tirar));
  const centavos = lerValor(valor);
  const caixinha = caixinhas.find((r) => r.id === escolhida);
  const sinal = tirar ? -1 : 1;

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos || !caixinha) return;
    const { dados } = caixinha;
    const movido = sinal * centavos;
    void salvarReserva(caixinha.id, { ...dados, movimentos: [...dados.movimentos, { data: dataLocal(), valor: movido }], ...(dados.atual !== undefined && { atual: dados.atual + movido }) });
    aoFechar();
  };

  return (
    <JanelaGrana titulo={tirar ? 'Tirar da caixinha' : 'Guardar na caixinha'} aoFechar={aoFechar} imagem={caixinha?.dados.imagem} capa={caixinha && <Resumo valor={centavos} rotulo={caixinha.dados.nome} antes={saldo(caixinha.dados)} depois={saldo(caixinha.dados) + sinal * centavos} />} lado={(
      <>
        {escolha}
        <section className="grana__caixa">
          <span className="fin__rotulo">Para onde vai o dinheiro</span>
          <div className="fin__chips" role="group" aria-label="Sentido">
            <button type="button" aria-pressed={!tirar} onClick={() => setTirar(false)}>Da carteira para a caixinha</button>
            <button type="button" aria-pressed={tirar} onClick={() => setTirar(true)}>Da caixinha para a carteira</button>
          </div>
        </section>
      </>
    )}>
      {!caixinhas.length ? <p className="fin__nota">Crie uma caixinha na aba Guardar.</p> : (
        <form id="form-guardar" className="gasto" onSubmit={salvar}>
          <section className="grana__caixa">
            <span className="fin__rotulo">Quanto</span>
            <Valor valor={valor} mudar={setValor} />
            <span className="fin__rotulo">Qual caixinha</span>
            <div className="grana__cartoes" role="group" aria-label="Caixinha">
              {caixinhas.map(({ id, dados }) => (
                <button key={id} type="button" aria-pressed={escolhida === id} onClick={() => setEscolhida(id)}>
                  <i aria-hidden><Icone nome={dados.icone ?? sugerirIcone(dados.nome) ?? 'cofrinho'} /></i>
                  <strong>{dados.nome}</strong>
                  <b>{dinheiro(saldo(dados))}</b>
                  <small>{dados.meta ? `${Math.round((saldo(dados) / dados.meta) * 100)}% de ${dinheiro(dados.meta)}` : dados.onde ?? 'sem meta'}</small>
                </button>
              ))}
            </div>
          </section>
        </form>
      )}
      <Botao type="submit" form="form-guardar" disabled={!centavos || !caixinha}>{tirar ? 'Tirar' : 'Guardar'}</Botao>
    </JanelaGrana>
  );
}
