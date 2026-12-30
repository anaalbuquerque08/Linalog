import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, CreditCard, Eye, EyeOff, LayoutDashboard, PiggyBank, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useNomeSecao, type Secao } from '../../app/secoes';
import { Botao } from '../../components/Botao/Botao';
import { Cartao } from '../../components/Cartao/Cartao';
import { Bancos } from '../../components/Financas/Bancos';
import { Areas } from '../../components/Financas/Areas';
import { DeOndeVeio, DiaADia, EntrouESaiu, OndeMaisGastou, ParaOndeFoi } from '../../components/Financas/Graficos';
import { Guardar, ResumoGuardado, SUB_GUARDAR } from '../../components/Financas/Guardar';
import { CampoValor } from '../../components/Financas/CampoValor';
import { carregarExtratoLocal } from '../../components/Financas/carregarExtrato';
import { Conta } from '../../components/Financas/Conta';
import { Entradas, SUB_ENTRADAS } from '../../components/Financas/Entradas';
import { FormRecorrente, Recorrentes } from '../../components/Financas/Recorrentes';
import { Saidas } from '../../components/Financas/Saidas';
import { Sub } from '../../components/Financas/Sub';
import { FormGasto } from '../../components/Financas/FormGasto';
import { Pagina } from '../../components/Pagina/Pagina';
import { ajustar, ajustes, dinheiro, reservas, entradas, gastos, recorrentes, acertarRepasses, organizarAreas, reconhecerGastos, vestirMarcas, apagarFixasPedidas } from '../../data/financas';
import { diaNoMes, fixosPagos, guardadoNoMes, saldo, ehMeu, lancamentosDoMes, receitasDoMes, somar, somarMeses, valeNoMes, type Gasto, type Lancamento, type Recorrente } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import './Financas.css';

const ABAS = [['resumo', 'Resumo', LayoutDashboard], ['entradas', 'Entradas', ArrowDownLeft], ['saidas', 'Saídas', ArrowUpRight], ['cartoes', 'Cartões', CreditCard], ['guardar', 'Guardar', PiggyBank]] as const;
const SUB_SAIDAS = [['gastos', 'Gastos'], ['fixos', 'Fixos e assinaturas'], ['areas', 'Áreas']] as const;

export default function Financas({ secao }: { secao: Secao }) {
  useVersaoDados();
  const nome = useNomeSecao(secao);
  const [busca, setBusca] = useSearchParams();
  const aba = ABAS.find(([id]) => id === busca.get('aba'))?.[0] ?? 'resumo';
  const [mes, setMes] = useState(() => dataLocal().slice(0, 7));
  const [form, setForm] = useState<{ id?: string; gasto?: Gasto; noCartao?: string }>();
  const [fixo, setFixo] = useState<{ id: string; dados: Recorrente }>();
  const conf = ajustes();
  useEffect(() => { vestirMarcas(); apagarFixasPedidas(); organizarAreas(); reconhecerGastos(); void carregarExtratoLocal().then(acertarRepasses); }, []);
  const todos = gastos();
  const doMes = lancamentosDoMes(todos, mes);
  const fixos = recorrentes();
  // As contas fixas marcadas como pagas também são saída e contam no teto.
  const meus = [...doMes.filter(ehMeu), ...fixosPagos(fixos, mes, todos)];
  const entrou = receitasDoMes(entradas(), fixos, mes, dataLocal()).reduce((t, r) => t + r.valor, 0);
  const aPagar = fixos.filter((r) => r.dados.tipo !== 'entrada' && !r.dados.automatica && valeNoMes(r.dados, mes) && !r.dados.pagos?.[mes]).sort((a, b) => a.dados.dia - b.dados.dia);
  const sub = busca.get('sub');
  const subEntradas = SUB_ENTRADAS.find(([id]) => id === sub)?.[0] ?? 'mes';
  const subSaidas = SUB_SAIDAS.find(([id]) => id === sub)?.[0] ?? 'gastos';
  const subGuardar = SUB_GUARDAR.find(([id]) => id === sub)?.[0] ?? 'caixinhas';
  const guardadas = reservas();
  const guardou = guardadoNoMes(guardadas.map((r) => r.dados), mes);
  const irPara = (destino: string, parte?: string) => setBusca({ aba: destino, ...(parte && { sub: parte }) }, { replace: true });
  const nomeDoMes = new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  // Um lançamento é um gasto anotado ou uma conta fixa já paga.
  const editarLancamento = (id: string) => {
    const gasto = todos.find((g) => g.id === id);
    if (gasto) return setForm({ id, gasto: gasto.dados });
    setFixo(fixos.find((r) => r.id === id));
  };

  const teto = (titulo: string, lista: Lancamento[], limite: number | undefined, mudar: (v?: number) => void) => {
    const gasto = somar(lista);
    const resta = (limite ?? 0) - gasto;
    return (
      <section className={`teto ${limite && resta < 0 ? 'teto--passou' : ''}`}>
        <h2>{titulo}</h2>
        <strong>{limite ? dinheiro(Math.abs(resta)) : dinheiro(gasto)}</strong>
        <span>{!limite ? 'gasto no mês' : resta < 0 ? 'acima do teto' : 'ainda dá para gastar'}</span>
        <div className="barra"><i style={{ width: `${limite ? Math.min(100, (gasto / limite) * 100) : 0}%` }} /></div>
        <label>
          <span>{limite ? `${dinheiro(gasto)} de` : 'Definir teto:'}</span>
          {conf.ocultar ? <span>R$ ••••</span> : <CampoValor rotulo={`Teto de ${titulo}`} valor={limite} vazio="0,00" aoMudar={mudar} />}
        </label>
      </section>
    );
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
          <Botao onClick={() => setForm({})}><Plus size={18} aria-hidden /> Anotar gasto</Botao>
        </div>

        <div className="fin__abas" role="tablist">
          {ABAS.map(([id, rotulo, Simbolo]) => <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => irPara(id)}><Simbolo size={18} aria-hidden />{rotulo}</button>)}
        </div>

        {aba === 'resumo' && (
          <>
            <Conta
              linhas={[
                { rotulo: 'Meus ganhos', valor: dinheiro(entrou), abrir: () => irPara('entradas') },
                { rotulo: 'Meus gastos', valor: dinheiro(somar(meus)), abrir: () => irPara('saidas') },
              ]}
              total={{ rotulo: `Sobrou em ${nomeDoMes.split(' ')[0]}`, valor: dinheiro(entrou - somar(meus)), falta: entrou < somar(meus) }}
            />
            {guardou > 0 && <p className="fin__nota">Dessa sobra, {dinheiro(guardou)} foram para a caixinha.</p>}
            <div className="fin__colunas fin__graficos">
              <ParaOndeFoi mes={mes} abrir={() => irPara('saidas', 'areas')} />
              <OndeMaisGastou mes={mes} />
              <DiaADia mes={mes} />
              <DeOndeVeio mes={mes} />
              <EntrouESaiu mes={mes} />
              <ResumoGuardado total={guardadas.reduce((t, r) => t + saldo(r.dados), 0)} noMes={guardou} abrir={() => irPara('guardar')} />
            </div>
            {aPagar.length > 0 && (
              <Cartao titulo="Contas para pagar">
                <ul className="gastos">
                  {aPagar.map(({ id, dados }) => (
                    <li key={id} className="gastos__linha">
                      <span className="gastos__texto"><strong>{dados.nome}</strong><small>vence {new Date(`${diaNoMes(mes, dados.dia)}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</small></span>
                      <b>{dinheiro(dados.valor)}</b>
                    </li>
                  ))}
                </ul>
                <button type="button" className="fin__novo" onClick={() => irPara('saidas', 'fixos')}>Marcar como pago</button>
              </Cartao>
            )}
            <div className="fin__tetos">
              {teto('Crédito', meus.filter((l) => l.forma === 'credito'), conf.tetoCredito, (tetoCredito) => void ajustar({ tetoCredito }))}
              {teto('Débito, Pix e dinheiro', meus.filter((l) => l.forma !== 'credito'), conf.tetoDebito, (tetoDebito) => void ajustar({ tetoDebito }))}
            </div>
          </>
        )}

        {aba === 'entradas' && <Entradas mes={mes} sub={subEntradas} mudar={(s) => irPara('entradas', s)} />}

        {aba === 'saidas' && <Sub opcoes={SUB_SAIDAS} atual={subSaidas} mudar={(s) => irPara('saidas', s)} />}
        {aba === 'saidas' && subSaidas === 'fixos' && (
          <>
            <Recorrentes tipo="fixo" mes={mes} />
            <Recorrentes tipo="assinatura" mes={mes} />
          </>
        )}
        {aba === 'saidas' && subSaidas === 'gastos' && (
          <Saidas mes={mes} anotar={(noCartao) => setForm({ noCartao })} irMes={setMes} editar={editarLancamento} editarCartoes={() => irPara('cartoes', 'editar')} />
        )}

        {aba === 'saidas' && subSaidas === 'areas' && <Areas mes={mes} editar={editarLancamento} />}

        {aba === 'cartoes' && <Bancos mes={mes} aberto={sub ?? undefined} abrir={(id) => irPara('cartoes', id)} anotar={(noCartao) => setForm({ noCartao })} irMes={setMes} editar={editarLancamento} />}

        {aba === 'guardar' && <Guardar sub={subGuardar} mudar={(s) => irPara('guardar', s)} />}
      </div>
      {form && <FormGasto {...form} aoFechar={() => setForm(undefined)} />}
      {fixo && <FormRecorrente id={fixo.id} item={fixo.dados} tipo={fixo.dados.tipo} mes={mes} aoFechar={() => setFixo(undefined)} />}
    </Pagina>
  );
}
