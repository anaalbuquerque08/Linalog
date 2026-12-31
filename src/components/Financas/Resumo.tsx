// A página inicial das finanças: a sobra do mês e os blocos que a pessoa escolher, na ordem dela.
import { ArrowDown, ArrowDownLeft, ArrowUp, ArrowUpRight, Check, CircleAlert, CircleCheck, Eye, EyeOff, Pencil, Settings2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ajustar, ajustes, cartoes, dinheiro, entradas, fatura, informarSaldo, saldoNaConta, gastos, nomesDasAreas, recorrentes, reservas, salvarFatura, salvarRecorrente } from '../../data/financas';
import { diaNoMes, ehMeu, fixosPagos, guardadoNoMes, lerValor, lancamentosDoMes, minhaParte, ordenarBlocos, receitasDoMes, saldo, somar, somarMeses, totaisPor, valeNoMes, type Lancamento } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { CampoValor } from './CampoValor';
import { IconeGasto } from './IconeGasto';
import { Reembolsos } from './Reembolsos';
import { SobraDoMes } from './SobraDoMes';
import { Conquista } from './Conquista';
import '../OrganizarCartoes/OrganizarCartoes.css';

const BLOCOS = [
  ['pagar', 'Contas para pagar'],
  ['limites', 'Quanto ainda posso gastar'],
  ['gastos', 'Últimos gastos'],
  ['areas', 'Para onde foi'],
  ['cartoes', 'Cartões'],
  ['entradas', 'O que entrou'],
  ['guardado', 'Guardado'],
  ['receber', 'A receber das empresas'],
  ['lojas', 'Onde mais gastei'],
  ['meses', 'Últimos meses'],
] as const;
type Bloco = (typeof BLOCOS)[number][0];
const ESCONDIDOS: Bloco[] = ['lojas', 'meses'];

interface Props {
  mes: string;
  irPara: (aba: string, sub?: string) => void;
  editar: (id: string) => void;
  /** Abre a janela de pôr ou tirar dinheiro da caixinha. */
  mover: (reserva: string, tirar: boolean) => void;
}

const diaCurto = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long' });

export function Resumo({ mes, irPara, editar, mover: moverNaCaixinha }: Props) {
  const [organizando, setOrganizando] = useState(false);
  const [informando, setInformando] = useState(false);
  const [editandoTeto, setEditandoTeto] = useState(false);
  const [naConta, setNaConta] = useState('');
  const conf = ajustes();
  const todos = gastos();
  const fixos = recorrentes();
  const saidas = (m: string): Lancamento[] => [...lancamentosDoMes(todos, m).filter(ehMeu), ...fixosPagos(fixos, m, todos)];
  const receitas = (m: string) => receitasDoMes(entradas(), fixos, m, dataLocal());
  const total = (lista: { valor: number }[]) => lista.reduce((t, r) => t + r.valor, 0);

  const meus = saidas(mes).sort((a, b) => b.data.localeCompare(a.data));
  const entrou = total(receitas(mes));
  const saiu = somar(meus);
  const sobrou = entrou - saiu;
  const guardadas = reservas();
  const naMao = saldoNaConta();
  const centavos = lerValor(naConta);
  const guardouNoMes = guardadoNoMes(guardadas.map((r) => r.dados), mes);
  const areas = nomesDasAreas();

  const { visiveis, ocultos } = ordenarBlocos(BLOCOS.map(([id]) => id), conf.blocos, conf.blocosOcultos ?? ESCONDIDOS);
  const rotulos = new Map<string, string>(BLOCOS);

  const mais = (rotulo: string, aoTocar: () => void) => <button type="button" className="resumo__mais" onClick={aoTocar}>{rotulo}</button>;

  const linha = (chave: string, nome: string, valor: number, parte: number, cor?: string, detalhe?: string) => (
    <li key={chave}>
      <span>{nome}{detalhe && <small> {detalhe}</small>}</span>
      <b>{dinheiro(valor)}</b>
      <div className="barra"><i style={{ width: `${Math.min(100, parte * 100)}%`, ...(cor && { background: cor }) }} /></div>
    </li>
  );

  const limite = (titulo: string, lista: Lancamento[], teto: number | undefined, mudar: (v?: number) => void) => {
    const gasto = somar(lista);
    const resta = (teto ?? 0) - gasto;
    return (
      <div className={`limite ${teto && resta < 0 ? 'limite--passou' : ''}`}>
        <p><span>{titulo}</span><b>{teto ? dinheiro(Math.abs(resta)) : dinheiro(gasto)}</b></p>
        <div className="barra"><i style={{ width: `${teto ? Math.min(100, (gasto / teto) * 100) : 0}%` }} /></div>
        <small>{!teto ? 'gasto no mês' : `${resta < 0 ? 'acima do teto' : 'ainda dá'} · ${dinheiro(gasto)} de ${dinheiro(teto)}`}</small>
        {editandoTeto && !conf.ocultar && <label><small>Teto:</small><CampoValor rotulo={`Teto de ${titulo}`} valor={teto} vazio="0,00" aoMudar={mudar} /></label>}
      </div>
    );
  };

  const conteudo: Record<Bloco, () => ReactNode> = {
    pagar: () => {
      const aPagar = fixos.filter((r) => r.dados.tipo !== 'entrada' && !r.dados.automatica && valeNoMes(r.dados, mes) && !r.dados.pagos?.[mes]).sort((a, b) => a.dados.dia - b.dados.dia);
      return (
        <Cartao titulo="Contas para pagar">
          {aPagar.length === 0 ? <p className="fin__nota">Nenhuma conta esperando neste mês.</p> : (
            <ul className="gastos">
              {aPagar.map(({ id, dados }) => (
                <li key={id} className="gastos__linha">
                  <span className="gastos__texto"><strong>{dados.nome}</strong><small>vence {diaCurto(diaNoMes(mes, dados.dia))}</small></span>
                  <b>{dinheiro(minhaParte(dados))}</b>
                  <button type="button" className="resumo__paguei" onClick={() => void salvarRecorrente(id, { ...dados, pagos: { ...dados.pagos, [mes]: minhaParte(dados) } })}>Paguei</button>
                </li>
              ))}
            </ul>
          )}
          {mais('Ver fixos e assinaturas', () => irPara('saidas', 'fixos'))}
        </Cartao>
      );
    },
    limites: () => (
      <div className="canto">
        <Cartao titulo="Quanto ainda posso gastar">
          {limite('Crédito', meus.filter((l) => l.forma === 'credito'), conf.tetoCredito, (tetoCredito) => void ajustar({ tetoCredito }))}
          {limite('Débito, Pix e dinheiro', meus.filter((l) => l.forma !== 'credito'), conf.tetoDebito, (tetoDebito) => void ajustar({ tetoDebito }))}
        </Cartao>
        <button type="button" className="canto__lapis" aria-pressed={editandoTeto} aria-label={editandoTeto ? 'Pronto' : 'Editar os tetos'} title={editandoTeto ? 'Pronto' : 'Editar os tetos'} onClick={() => setEditandoTeto(!editandoTeto)}>
          {editandoTeto ? <Check size={14} aria-hidden /> : <Pencil size={14} aria-hidden />}
        </button>
      </div>
    ),
    gastos: () => (
      <Cartao titulo="Últimos gastos">
        {meus.length === 0 ? <p className="fin__nota">Nada anotado neste mês.</p> : (
          <ul className="gastos">
            {meus.slice(0, 6).map((l) => {
              const area = areas.get(l.area ?? '');
              const nome = l.descricao || area?.nome || 'Gasto';
              return (
                <li key={`${l.id}-${l.numero}`}>
                  <button type="button" onClick={() => editar(l.id)}>
                    <IconeGasto nome={l.icone ?? area?.icone ?? sugerirIcone(nome) ?? 'carteira'} cor={area?.cor} />
                    <span className="gastos__texto"><strong>{nome}</strong><small>{diaCurto(l.data)}{l.de > 1 && ` · parcela ${l.numero} de ${l.de}`}{l.detalhe && ` · ${l.detalhe}`}</small></span>
                    <b>{dinheiro(l.noMes)}</b>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {mais('Ver todos os gastos', () => irPara('saidas'))}
      </Cartao>
    ),
    areas: () => saiu > 0 && (
      <Cartao titulo="Para onde foi">
        <ul className="torres">
          {totaisPor(meus, (l) => (areas.has(l.area ?? '') ? l.area! : '')).map(([id, valor], _, lista) => {
            const area = areas.get(id);
            return (
              <li key={id} style={{ '--area': area?.cor ?? '#8a8a80' } as React.CSSProperties}>
                <b>{Math.round((valor / saiu) * 100)}%</b>
                <span className="torres__haste"><i style={{ height: `${Math.max(6, (valor / lista[0]![1]) * 100)}%` }} /></span>
                <span className="torres__icone"><Icone nome={area?.icone ?? 'carteira'} /></span>
                <span>{area?.nome ?? 'Sem área'}</span>
                <small>{dinheiro(valor)}</small>
              </li>
            );
          })}
        </ul>
        {mais('Organizar áreas', () => irPara('saidas', 'areas'))}
      </Cartao>
    ),
    cartoes: () => {
      const doMes = [...lancamentosDoMes(todos, mes), ...fixosPagos(fixos, mes, todos)];
      return (
        <Cartao titulo="Cartões">
          <ul className="gastos">
            {cartoes().map((c) => {
              const f = fatura(c.id, mes);
              const lancado = somar(doMes.filter((l) => l.cartao === c.id));
              return (
                <li key={c.id} className="resumo__cartao">
                  <button type="button" onClick={() => irPara('saidas', c.id)}>
                    <i className="resumo__cor" style={{ background: c.dados.cor }} aria-hidden />
                    <span className="gastos__texto"><strong>{c.dados.nome}</strong><small>{c.dados.soDebito ? 'débito e Pix' : f.paga ? 'paga' : f.vence ? `vence ${diaCurto(f.vence)}` : 'a pagar'}</small></span>
                    <b>{dinheiro(f.valor ?? lancado)}</b>
                  </button>
                  {!c.dados.soDebito && (
                    <label className="resumo__tique">
                      <input type="checkbox" checked={Boolean(f.paga)} onChange={(ev) => void salvarFatura(c.id, mes, { ...f, paga: ev.target.checked })} />
                      <small>Paga</small>
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        </Cartao>
      );
    },
    entradas: () => {
      const lista = receitas(mes);
      return (
        <Cartao titulo="O que entrou">
          {lista.length === 0 ? <p className="fin__nota">Nada entrou ainda neste mês.</p> : (
            <ul className="gastos">
              {/* Várias diárias viram uma linha só. */}
              {[...lista.reduce((grupos, r) => grupos.set(r.nome, { valor: (grupos.get(r.nome)?.valor ?? 0) + r.valor, vezes: (grupos.get(r.nome)?.vezes ?? 0) + 1 }), new Map<string, { valor: number; vezes: number }>())].map(([nome, g]) => (
                <li key={nome} className="gastos__linha">
                  <span className="gastos__texto"><strong>{nome}</strong>{g.vezes > 1 && <small>{g.vezes} vezes</small>}</span>
                  <b>{dinheiro(g.valor)}</b>
                </li>
              ))}
            </ul>
          )}
          {mais('Ver entradas', () => irPara('entradas'))}
        </Cartao>
      );
    },
    guardado: () => (
      <Cartao titulo="Guardado">
        <p className="resumo__grande"><strong>{dinheiro(total(guardadas.map((r) => ({ valor: saldo(r.dados) }))))}</strong><small>{dinheiro(guardouNoMes)} neste mês</small></p>
        <ul className="caixinhas">
          {guardadas.map(({ id, dados }) => {
            const tem = saldo(dados);
            const parte = dados.meta ? Math.max(0, Math.min(1, tem / dados.meta)) : 0;
            return (
              <li key={id} style={{ '--reserva': dados.cor } as React.CSSProperties}>
                <span className="reserva__anel" style={{ '--parte': `${parte * 360}deg` } as React.CSSProperties}><span><Icone nome={dados.icone ?? sugerirIcone(dados.nome) ?? 'cofrinho'} /></span></span>
                <strong>{dados.nome}</strong>
                <b>{dinheiro(tem)}</b>
                <small>{dados.meta ? `${Math.round(parte * 100)}% de ${dinheiro(dados.meta)}` : dados.onde ?? 'sem meta'}</small>
                <span className="caixinhas__botoes">
                  <button type="button" className="resumo__paguei" onClick={() => moverNaCaixinha(id, false)}>Guardar</button>
                  <button type="button" className="resumo__paguei" onClick={() => moverNaCaixinha(id, true)}>Tirar</button>
                </span>
              </li>
            );
          })}
        </ul>
        {mais('Abrir caixinhas e metas', () => irPara('guardar'))}
      </Cartao>
    ),
    receber: () => <Reembolsos editar={editar} />,
    lojas: () => {
      const lojas = new Map<string, number>();
      for (const l of meus) lojas.set(l.descricao || 'Sem nome', (lojas.get(l.descricao || 'Sem nome') ?? 0) + l.noMes);
      const top = [...lojas].sort((a, b) => b[1] - a[1]).slice(0, 5);
      return top.length > 0 && (
        <Cartao titulo="Onde mais gastei">
          <ul className="linhas">{top.map(([nome, valor]) => linha(nome, nome, valor, valor / top[0][1]))}</ul>
        </Cartao>
      );
    },
    meses: () => (
      <Cartao titulo="Últimos meses">
        <table className="resumo__meses">
          <thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Sobrou</th></tr></thead>
          <tbody>
            {Array.from({ length: 6 }, (_, i) => somarMeses(mes, -i)).filter((m) => m >= (conf.relatoriosDesde ?? m)).map((m) => {
              const e = total(receitas(m));
              const s = somar(saidas(m));
              return <tr key={m}><th>{nomeDoMes(m)}</th><td>{dinheiro(e)}</td><td>{dinheiro(s)}</td><td className={e < s ? 'balanco--faltou' : ''}>{e < s ? '−' : ''}{dinheiro(Math.abs(e - s))}</td></tr>;
            })}
          </tbody>
        </table>
      </Cartao>
    ),
  };

  const guardarOrdem = (ordem: string[], escondidos: string[]) => void ajustar({ blocos: ordem, blocosOcultos: escondidos });
  const mover = (indice: number, passo: number) => {
    const ids = [...visiveis];
    [ids[indice], ids[indice + passo]] = [ids[indice + passo], ids[indice]];
    guardarOrdem([...ids, ...ocultos], ocultos);
  };

  return (
    <>
      <section className={`sobra canto ${(naMao ?? sobrou) < 0 ? 'sobra--atencao' : 'sobra--certo'}`}>
        <small>{naMao !== undefined ? 'Na sua conta agora' : `${sobrou < 0 ? 'Faltou' : 'Sobrou'} em ${nomeDoMes(mes)}`}</small>
        <strong className={(naMao ?? sobrou) < 0 ? 'balanco--faltou' : ''}>{naMao !== undefined && naMao < 0 ? '−' : ''}{dinheiro(Math.abs(naMao ?? sobrou))}</strong>
        <button type="button" className="canto__lapis" aria-label={naMao !== undefined ? 'Corrigir o saldo' : 'Informar quanto tenho na conta'} title={naMao !== undefined ? 'Corrigir o saldo' : 'Informar quanto tenho na conta'} aria-expanded={informando} onClick={() => setInformando(!informando)}><Pencil size={14} aria-hidden /></button>
        <span className="sobra__selo">{(naMao ?? sobrou) < 0 ? <><CircleAlert size={15} aria-hidden /> Atenção: está negativo</> : <><CircleCheck size={15} aria-hidden /> Tudo certo</>}</span>
        <div>
          <button type="button" className="sinal--bom" onClick={() => irPara('entradas')}><small><ArrowDownLeft size={14} aria-hidden /> Entrou</small><b>{dinheiro(entrou)}</b></button>
          <button type="button" className="sinal--ruim" onClick={() => irPara('saidas')}><small><ArrowUpRight size={14} aria-hidden /> Saiu</small><b>{dinheiro(saiu)}</b></button>
        </div>
      </section>

      {informando && (
        <form className="fechar" onSubmit={(e) => { e.preventDefault(); if (centavos === undefined || !naConta.trim()) return; informarSaldo(centavos); setInformando(false); setNaConta(''); }}>
          <label>Quanto você tem na conta agora?<input className="gasto__texto" inputMode="decimal" value={naConta} placeholder="0,00" autoFocus onChange={(e) => setNaConta(e.target.value)} /></label>
          <p className="fin__nota">Daqui em diante, o que entrar soma e o que você anotar de gasto sai desse valor, inclusive no crédito.</p>
          <div className="saidas__botoes">
            <button type="submit" className="resumo__paguei" disabled={!naConta.trim()}>Salvar</button>
            <button type="button" className="resumo__mais" onClick={() => setInformando(false)}>Cancelar</button>
          </div>
        </form>
      )}

      <Conquista mes={mes} guardado={guardouNoMes} sobrou={sobrou} naConta={mes === dataLocal().slice(0, 7) ? naMao : undefined} />
      <SobraDoMes key={mes} mes={mes} sobrou={sobrou} />

      <button type="button" className="resumo__organizar" aria-expanded={organizando} onClick={() => setOrganizando(!organizando)}>
        <Settings2 size={16} aria-hidden /> {organizando ? 'Pronto' : 'Organizar esta página'}
      </button>

      {organizando && (
        <ul className="organizar">
          {visiveis.map((id, i) => (
            <li key={id}>
              <span>{rotulos.get(id)}</span>
              <button type="button" aria-label={`Subir ${rotulos.get(id)}`} disabled={i === 0} onClick={() => mover(i, -1)}><ArrowUp size={18} aria-hidden /></button>
              <button type="button" aria-label={`Descer ${rotulos.get(id)}`} disabled={i === visiveis.length - 1} onClick={() => mover(i, 1)}><ArrowDown size={18} aria-hidden /></button>
              <button type="button" aria-label={`Esconder ${rotulos.get(id)}`} onClick={() => guardarOrdem([...visiveis, ...ocultos], [...ocultos, id])}><Eye size={18} aria-hidden /></button>
            </li>
          ))}
          {ocultos.map((id) => (
            <li key={id} className="organizar__oculto">
              <span>{rotulos.get(id)} (escondido)</span>
              <button type="button" aria-label={`Mostrar ${rotulos.get(id)}`} onClick={() => guardarOrdem([...visiveis, id, ...ocultos.filter((o) => o !== id)], ocultos.filter((o) => o !== id))}><EyeOff size={18} aria-hidden /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="resumo__blocos">
        {visiveis.map((id) => <div key={id}>{conteudo[id as Bloco]()}</div>)}
      </div>
    </>
  );
}
