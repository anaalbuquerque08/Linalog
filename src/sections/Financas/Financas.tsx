import { ArrowDownLeft, ArrowUpRight, ChartColumn, ChevronLeft, ChevronRight, Eye, EyeOff, LayoutDashboard, PiggyBank, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useNomeSecao, type Secao } from '../../app/secoes';
import { Botao } from '../../components/Botao/Botao';
import { Areas } from '../../components/Financas/Areas';
import { Guardar, SUB_GUARDAR } from '../../components/Financas/Guardar';
import { carregarExtratoLocal, lancarSobraLocal, lancarAssinaturasLocal, ocultarProntosLocal, marcarFaturasLocal } from '../../components/Financas/carregarExtrato';
import { Entradas, SUB_ENTRADAS } from '../../components/Financas/Entradas';
import { FormRecorrente } from '../../components/Financas/Recorrentes';
import { Saidas } from '../../components/Financas/Saidas';
import { Relatorios } from '../../components/Financas/Relatorios';
import { Resumo } from '../../components/Financas/Resumo';
import { Adicionar, type Pedido } from '../../components/Financas/Adicionar';
import { Pagina } from '../../components/Pagina/Pagina';
import { ajustar, ajustes, gastos, nomesDosCartoes, recorrentes, acertarRepasses, organizarAreas, reconhecerGastos, vestirMarcas, apagarFixasPedidas, juntarAssinaturas, desfazerFechamento, arrumarCaixinhas, consertarSaldo, marcarComeco, vestirEsfirras } from '../../data/financas';
import { somarMeses, type Recorrente } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import './Financas.css';

const ABAS = [['resumo', 'Resumo', LayoutDashboard], ['entradas', 'Entradas', ArrowDownLeft], ['saidas', 'Saídas', ArrowUpRight], ['guardar', 'Guardar', PiggyBank], ['relatorios', 'Relatórios', ChartColumn]] as const;

export default function Financas({ secao }: { secao: Secao }) {
  useVersaoDados();
  const nome = useNomeSecao(secao);
  const [busca, setBusca] = useSearchParams();
  const aba = ABAS.find(([id]) => id === busca.get('aba'))?.[0] ?? 'resumo';
  const [mes, setMes] = useState(() => dataLocal().slice(0, 7));
  const [form, setForm] = useState<Pedido>();
  const [fixo, setFixo] = useState<{ id: string; dados: Recorrente }>();
  const [anotado, setAnotado] = useState('');
  const conf = ajustes();
  useEffect(() => { vestirMarcas(); apagarFixasPedidas(); organizarAreas(); reconhecerGastos(); juntarAssinaturas(); desfazerFechamento(); arrumarCaixinhas(); consertarSaldo(); marcarComeco(); vestirEsfirras(); void carregarExtratoLocal().then(acertarRepasses).then(lancarSobraLocal).then(lancarAssinaturasLocal).then(ocultarProntosLocal).then(marcarFaturasLocal); }, []);
  const todos = gastos();
  const fixos = recorrentes();
  const sub = busca.get('sub');
  const subEntradas = SUB_ENTRADAS.find(([id]) => id === sub)?.[0] ?? 'mes';
  const subGuardar = SUB_GUARDAR.find(([id]) => id === sub)?.[0] ?? 'caixinhas';
  const irPara = (destino: string, parte?: string) => setBusca({ aba: destino, ...(parte && { sub: parte }) }, { replace: true });
  const nomeDoMes = new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  // Um lançamento é um gasto anotado ou uma conta fixa já paga.
  const editarLancamento = (id: string) => {
    const gasto = todos.find((g) => g.id === id);
    if (gasto) return setForm({ id, gasto: gasto.dados });
    setFixo(fixos.find((r) => r.id === id));
  };

  // Quem acabou de anotar precisa ver o gasto: a tela vai até o mês e o cartão dele.
  const mostrar = (cobrado: string, cartao?: string) => {
    const onde = cartao ? nomesDosCartoes().get(cartao)?.nome : undefined;
    setAnotado(`Anotado${onde ? ` em ${onde}` : ''}, em ${new Date(`${cobrado}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}.`);
    setMes(cobrado);
    if (aba === 'saidas') irPara('saidas', cartao ?? 'cartoes');
  };

  return (
    <Pagina titulo={nome}>
      <div className="fin">
        <div className="fin__topo">
          <div className="fin__mes">
            <button type="button" aria-label="Mês anterior" onClick={() => setMes(somarMeses(mes, -1))}><ChevronLeft size={18} aria-hidden /></button>
            <strong>{nomeDoMes}</strong>
            <button type="button" aria-label="Próximo mês" onClick={() => setMes(somarMeses(mes, 1))}><ChevronRight size={18} aria-hidden /></button>
          </div>
          <button type="button" className="fin__olho" aria-pressed={Boolean(conf.ocultar)} aria-label={conf.ocultar ? 'Mostrar valores' : 'Esconder valores'} onClick={() => void ajustar({ ocultar: !conf.ocultar })}>
            {conf.ocultar ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
          </button>
          <Botao onClick={() => setForm({})}><Plus size={18} aria-hidden /> Adicionar</Botao>
        </div>

        {anotado && <p className="fin__nota" role="status">{anotado}</p>}

        <div className="fin__abas" role="tablist">
          {ABAS.map(([id, rotulo, Simbolo]) => <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => irPara(id)}><Simbolo size={18} aria-hidden />{rotulo}</button>)}
        </div>

        {aba === 'resumo' && <Resumo mes={mes} irPara={irPara} editar={editarLancamento} mover={(reserva, tirar) => setForm({ tipo: 'guardar', reserva, tirar })} />}

        {aba === 'entradas' && <Entradas mes={mes} sub={subEntradas} mudar={(s) => irPara('entradas', s)} />}

        {aba === 'saidas' && (sub === 'areas' ? (
          <>
            <button type="button" className="resumo__mais" onClick={() => irPara('saidas')}>‹ Voltar para as saídas</button>
            <Areas mes={mes} editar={editarLancamento} />
          </>
        ) : (
          <>
            <Saidas mes={mes} aberto={sub ?? undefined} abrir={(s) => irPara('saidas', s)} anotar={(noCartao) => setForm({ noCartao })} irMes={setMes} editar={editarLancamento} />
            <button type="button" className="resumo__mais" onClick={() => irPara('saidas', 'areas')}>Ver os gastos por área</button>
          </>
        ))}

        {aba === 'relatorios' && <Relatorios mes={mes} irMes={setMes} editar={editarLancamento} />}

        {aba === 'guardar' && <Guardar sub={subGuardar} mudar={(s) => irPara('guardar', s)} />}
      </div>
      {form && <Adicionar pedido={form} aoFechar={() => setForm(undefined)} aoSalvar={mostrar} />}
      {fixo && <FormRecorrente id={fixo.id} item={fixo.dados} tipo={fixo.dados.tipo} mes={mes} aoFechar={() => setFixo(undefined)} />}
    </Pagina>
  );
}
