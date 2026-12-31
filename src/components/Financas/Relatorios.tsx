// O relatório geral (desde o começo) e o de cada mês, mais as metas para marcar.
import { ArrowDownLeft, ArrowUpRight, Check, CircleAlert, CircleCheck, PiggyBank, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { obter, salvar } from '../../data/armazem';
import { ajustes, dinheiro, entradas, gastos, nomesDasAreas, nomesDosCartoes, recorrentes, reservas } from '../../data/financas';
import { chaveDeCobranca, cobrancaAnotada, diaNoMes, minhaParte, valeNoMes, ehMeu, EMPRESAS, fixosPagos, FORMAS, guardadoNoMes, lancamentosDoMes, receitasDoMes, saldo, somar, somarMeses, totaisPor, type Lancamento } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { Antecipar } from './Antecipar';
import { Conquista } from './Conquista';
import { Colunas, Pizza } from './Graficos';

interface Meta {
  id: string;
  texto: string;
  feita?: boolean;
}

const emData = (mes: string) => new Date(`${mes}-15T12:00`);
const nomeDoMes = (mes: string) => emData(mes).toLocaleDateString('pt-BR', { month: 'long' });
const mesEAno = (mes: string) => emData(mes).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const diaCurto = (data: string) => new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const comSinal = (v: number) => `${v < 0 ? '−' : ''}${dinheiro(Math.abs(v))}`;

function numeros(mes: string) {
  const fixos = recorrentes();
  const todos = gastos();
  const receitas = receitasDoMes(entradas(), fixos, mes, dataLocal());
  const contas = fixosPagos(fixos, mes, todos);
  const saidas = [...lancamentosDoMes(todos, mes).filter(ehMeu), ...contas];
  const ganhei = receitas.reduce((t, r) => t + r.valor, 0);
  const gastei = somar(saidas);
  return { mes, receitas, saidas, contas, ganhei, gastei, juntei: ganhei - gastei, caixinha: guardadoNoMes(reservas().map((r) => r.dados), mes) };
}
type Mes = ReturnType<typeof numeros>;

const QUADROS = [['ganhei', 'Ganhei'], ['gastei', 'Gastei'], ['juntei', 'Sobrou'], ['caixinha', 'Pus na caixinha']] as const;

/** O desenho e a cor de cada número: verde é bom, vermelho pede atenção, dourado é conquista. */
function sinal(chave: (typeof QUADROS)[number][0], valor: number) {
  if (chave === 'ganhei') return ['sinal--bom', ArrowDownLeft] as const;
  if (chave === 'gastei') return ['sinal--ruim', ArrowUpRight] as const;
  if (chave === 'caixinha') return [valor > 0 ? 'sinal--bom' : '', PiggyBank] as const;
  return valor < 0 ? (['sinal--ruim', CircleAlert] as const) : (['sinal--bom', CircleCheck] as const);
}

/** Uma lista de nomes e valores com barra, do maior para o menor. */
function Barras({ itens, total }: { itens: { nome: string; valor: number; cor?: string; detalhe?: string }[]; total: number }) {
  return (
    <ul className="linhas">
      {itens.map((i) => (
        <li key={i.nome}>
          <span>{i.nome}{i.detalhe && <small> {i.detalhe}</small>}</span>
          <b>{dinheiro(i.valor)}</b>
          <div className="barra"><i style={{ width: `${total ? Math.min(100, (i.valor / total) * 100) : 0}%`, ...(i.cor && { background: i.cor }) }} /></div>
        </li>
      ))}
    </ul>
  );
}

function agrupar(lista: { nome: string; valor: number }[]) {
  const grupos = new Map<string, { valor: number; vezes: number }>();
  for (const { nome, valor } of lista) grupos.set(nome, { valor: (grupos.get(nome)?.valor ?? 0) + valor, vezes: (grupos.get(nome)?.vezes ?? 0) + 1 });
  return [...grupos].map(([nome, g]) => ({ nome, ...g })).sort((a, b) => b.valor - a.valor);
}

/** O corpo do relatório, para um mês só ou para vários juntos. */
function Corpo({ meses, anterior }: { meses: Mes[]; anterior?: Mes }) {
  const areas = nomesDasAreas();
  const nomes = nomesDosCartoes();
  const geral = meses.length > 1 || !anterior;
  const soma = (chave: (typeof QUADROS)[number][0]) => meses.reduce((t, m) => t + m[chave], 0);
  const receitas = meses.flatMap((m) => m.receitas);
  const saidas: Lancamento[] = meses.flatMap((m) => m.saidas);
  const ganhei = soma('ganhei');
  const gastei = soma('gastei');
  const fixos = new Set(meses.flatMap((m) => m.contas));
  const nomeDe = (l: Lancamento) => l.descricao || areas.get(l.area ?? '')?.nome || 'Gasto';

  const tipos = [
    { nome: 'Contas fixas e assinaturas', valor: somar(saidas.filter((l) => fixos.has(l))) },
    ...Object.entries(FORMAS).map(([forma, rotulo]) => ({ nome: rotulo, valor: somar(saidas.filter((l) => !fixos.has(l) && l.forma === forma)) })),
  ].filter((t) => t.valor > 0).sort((a, b) => b.valor - a.valor);

  const porArea = totaisPor(saidas, (l) => (areas.has(l.area ?? '') ? l.area! : '')).map(([id, valor]) => {
    const passado = anterior && somar(anterior.saidas.filter((l) => (areas.has(l.area ?? '') ? l.area! : '') === id));
    const diferenca = passado === undefined ? 0 : valor - passado;
    return {
      nome: areas.get(id)?.nome ?? 'Sem área', valor, cor: areas.get(id)?.cor,
      detalhe: `${Math.round((valor / gastei) * 100)}%${diferenca ? ` · ${dinheiro(Math.abs(diferenca))} ${diferenca > 0 ? 'a mais' : 'a menos'}` : ''}`,
    };
  });

  const lugares = agrupar(saidas.map((l) => ({ nome: nomeDe(l), valor: l.noMes })));
  const porCartao = agrupar(saidas.map((l) => ({ nome: nomes.get(l.cartao ?? '')?.nome ?? 'Sem cartão', valor: l.noMes })));

  const dias = agrupar(saidas.filter((l) => !fixos.has(l)).map((l) => ({ nome: l.data, valor: l.noMes })));
  const curiosidades = [
    ['Gastos anotados', String(saidas.length - fixos.size)],
    ...(geral ? [['Média gasta por mês', dinheiro(Math.round(gastei / meses.length))], ['Média ganha por mês', dinheiro(Math.round(ganhei / meses.length))]] : []),
    ...(dias[0] ? [['Dia em que mais gastou', `${diaCurto(dias[0].nome)} · ${dinheiro(dias[0].valor)}`]] : []),
    ...(lugares.length ? [['Onde mais voltou', (() => { const l = [...lugares].sort((a, b) => b.vezes - a.vezes)[0]; return `${l.nome} · ${l.vezes} ${l.vezes === 1 ? 'vez' : 'vezes'}`; })()]] : []),
    ...(ganhei > 0 ? [['Do que ganhou, gastou', `${Math.round((gastei / ganhei) * 100)}%`]] : []),
  ];

  const doPeriodo = new Set(meses.map((m) => m.mes));
  const caixinhas = reservas().map(({ dados }) => {
    const mov = dados.movimentos.filter((m) => !m.inicial && doPeriodo.has(m.data.slice(0, 7)));
    const pus = mov.filter((m) => m.valor > 0).reduce((t, m) => t + m.valor, 0);
    const tirei = mov.filter((m) => m.valor < 0).reduce((t, m) => t - m.valor, 0);
    return { dados, pus, tirei, tem: saldo(dados) };
  });

  const empresas = gastos().filter((g) => g.dados.empresa && doPeriodo.has(g.dados.data.slice(0, 7)));

  return (
    <>
      <div className="relatorio">
        {QUADROS.map(([chave, rotulo]) => {
          const valor = soma(chave);
          const diferenca = anterior ? valor - anterior[chave] : 0;
          const [classe, Desenho] = sinal(chave, valor);
          return (
            <section key={chave} className={classe}>
              <small><Desenho size={15} aria-hidden /> {rotulo}</small>
              <strong>{comSinal(valor)}</strong>
              {anterior && <span>{diferenca === 0 ? 'igual a' : `${dinheiro(Math.abs(diferenca))} ${diferenca > 0 ? 'a mais que' : 'a menos que'}`} {nomeDoMes(anterior.mes)}</span>}
            </section>
          );
        })}
      </div>

      <Conquista mes={meses.length === 1 ? meses[0].mes : undefined} guardado={soma('caixinha')} sobrou={meses.length === 1 ? meses[0].juntei : undefined} />

      <div className="resumo__blocos">
        <div>
          <Cartao titulo="De onde veio o dinheiro">
            {receitas.length === 0 ? <p className="fin__nota">Nada entrou neste período.</p> : <Barras total={ganhei} itens={agrupar(receitas).map((g) => ({ ...g, detalhe: g.vezes > 1 ? `${g.vezes} vezes` : undefined }))} />}
          </Cartao>
        </div>
        {saidas.length > 0 && (
          <>
            <div><Cartao titulo="Como gastei"><Colunas itens={tipos.map((x) => ({ ...x, nome: x.nome === 'Contas fixas e assinaturas' ? 'Fixas' : x.nome }))} /></Cartao></div>
            <div><Cartao titulo="Para onde foi"><Pizza itens={porArea} /></Cartao></div>
            <div><Cartao titulo="Por cartão"><Barras total={gastei} itens={porCartao} /></Cartao></div>
            <div><Cartao titulo="Maiores gastos"><Pizza itens={lugares.map(({ nome, valor }) => ({ nome, valor }))} /></Cartao></div>
            <div><Cartao titulo="Onde mais gastei"><Barras total={lugares[0].valor} itens={lugares.slice(0, 8).map((g) => ({ ...g, detalhe: g.vezes > 1 ? `${g.vezes} vezes` : undefined }))} /></Cartao></div>
          </>
        )}
        {fixos.size > 0 && (
          <div>
            <Cartao titulo="Contas fixas e assinaturas">
              <Barras total={gastei} itens={agrupar([...fixos].map((l) => ({ nome: nomeDe(l), valor: l.noMes })))} />
            </Cartao>
          </div>
        )}
        {caixinhas.length > 0 && (
          <div>
            <Cartao titulo="Caixinhas">
              <ul className="gastos">
                {caixinhas.map((c) => (
                  <li key={c.dados.nome} className="gastos__linha">
                    <span className="gastos__texto"><strong>{c.dados.nome}</strong><small>pus {dinheiro(c.pus)} · tirei {dinheiro(c.tirei)}{c.dados.meta ? ` · ${Math.round((c.tem / c.dados.meta) * 100)}% da meta` : ''}</small></span>
                    <b>{dinheiro(c.tem)}</b>
                  </li>
                ))}
              </ul>
            </Cartao>
          </div>
        )}
        {empresas.length > 0 && (
          <div>
            <Cartao titulo="Gastos para empresas">
              <ul className="gastos">
                {Object.entries(EMPRESAS).map(([id, nome]) => {
                  const dela = empresas.filter((g) => g.dados.empresa === id);
                  if (!dela.length) return null;
                  const total = dela.reduce((t, g) => t + g.dados.valor, 0);
                  const falta = dela.filter((g) => !g.dados.reembolsado).reduce((t, g) => t + g.dados.valor, 0);
                  return (
                    <li key={id} className="gastos__linha">
                      <span className="gastos__texto"><strong>{nome}</strong><small>{falta ? `falta receber ${dinheiro(falta)}` : 'tudo devolvido'}</small></span>
                      <b>{dinheiro(total)}</b>
                    </li>
                  );
                })}
              </ul>
            </Cartao>
          </div>
        )}
        <div>
          <Cartao titulo="Em números">
            <dl className="relatorio__numeros">
              {curiosidades.map(([rotulo, valor]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}
            </dl>
          </Cartao>
        </div>
      </div>
    </>
  );
}

/** O que já está no crédito para os próximos meses, com o que há em cada um. */
function PorVir({ depoisDe, editar }: { depoisDe: string; editar: (id: string) => void }) {
  const [escolhido, setEscolhido] = useState<string>();
  const [antecipando, setAntecipando] = useState<{ id: string; numero: number }>();
  const todos = gastos();
  const nomes = nomesDosCartoes();
  const areas = nomesDasAreas();
  const contas = recorrentes().filter((r) => r.dados.tipo !== 'entrada');
  const chaves = new Set(contas.map((r) => chaveDeCobranca(r.dados.chave ?? r.dados.nome)).filter(Boolean));
  /** Assinatura ou conta fixa: se repete todo mês, então não é compra à vista. */
  const fixa = (l: Lancamento) => l.de === 1 && (l.area === 'assinaturas' || contas.some((r) => r.id === l.id) || chaves.has(chaveDeCobranca(l.descricao ?? l.origem ?? '')));
  const proximos = Array.from({ length: 6 }, (_, i) => somarMeses(depoisDe, i + 1)).map((mes) => {
    // As que são no cartão e ainda não foram cobradas entram pelo valor cadastrado.
    const previstas: Lancamento[] = contas
      .filter(({ dados: r }) => r.forma === 'credito' && valeNoMes(r, mes) && cobrancaAnotada(r, mes, todos) === undefined)
      .map(({ id, dados: r }) => ({ id, valor: minhaParte(r), noMes: minhaParte(r), numero: 1, de: 1, data: diaNoMes(mes, r.dia), forma: 'credito', cartao: r.cartao, area: r.area, descricao: r.nome }));
    const compras = [...lancamentosDoMes(todos, mes).filter((l) => ehMeu(l) && l.forma === 'credito'), ...previstas];
    return { mes, nome: emData(mes).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '').replace(' de ', '/'), compras, valor: somar(compras), forte: somar(compras.filter((l) => l.de > 1)), fixas: somar(compras.filter(fixa)) };
  });
  const total = proximos.reduce((s, m) => s + m.valor, 0);
  const aberto = proximos.find((m) => m.nome === escolhido) ?? proximos.find((m) => m.valor > 0) ?? proximos[0];
  const cartaoDe = (l: Lancamento) => nomes.get(l.cartao ?? '')?.nome ?? 'Sem cartão';
  const parceladas = proximos.reduce((s, m) => s + m.forte, 0);
  const assinadas = proximos.reduce((s, m) => s + m.fixas, 0);

  /** As compras de um tipo, separadas por cartão. */
  const lista = (compras: Lancamento[]) => agrupar(compras.map((l) => ({ nome: cartaoDe(l), valor: l.noMes }))).map((c) => (
    <section key={c.nome} className="porvir">
      <h3><span>{c.nome}</span><b>{dinheiro(c.valor)}</b></h3>
      <ul className="gastos">
        {compras.filter((l) => cartaoDe(l) === c.nome).sort((a, b) => b.noMes - a.noMes).map((l) => (
          <li key={`${l.id}-${l.numero}`}>
            {/* Parcelada abre a antecipação; o resto abre para editar. */}
            <button type="button" onClick={() => (l.de > 1 ? setAntecipando({ id: l.id, numero: l.numero }) : editar(l.id))}>
            <span className="gastos__texto">
              <strong>{l.descricao || areas.get(l.area ?? '')?.nome || 'Compra'}</strong>
              <small>{fixa(l) ? 'cobrança em' : 'comprado em'} {diaCurto(l.data)}{l.de > l.numero && ` · ${l.de - l.numero === 1 ? 'falta' : 'faltam'} ${l.de - l.numero} depois`}{l.detalhe && ` · ${l.detalhe}`}</small>
            </span>
            {l.de > 1 && (l.numero === l.de
              ? <span className="porvir__parcela porvir__parcela--ultima"><Check size={14} aria-hidden /> Última {l.numero}/{l.de}</span>
              : <span className="porvir__parcela">{l.numero}/{l.de}</span>)}
            <b>{dinheiro(l.noMes)}</b>
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));

  return (
    <Cartao titulo="No crédito para os próximos meses">
      {total === 0 ? <p className="fin__nota">Nada parcelado para os próximos meses.</p> : (
        <>
          <p className="resumo__grande"><strong>{dinheiro(parceladas)}</strong><small>em parcelas nos próximos seis meses · {dinheiro(assinadas)} em assinaturas e fixas · {dinheiro(total - parceladas - assinadas)} à vista</small></p>
          <Colunas itens={proximos} atual={aberto.nome} escolher={setEscolhido} />
          <p className="porvir__legenda"><span><i /> Parcelado</span><span><i className="colunas__fraco" /> Assinaturas e à vista</span></p>
          <p className="resumo__grande"><span>Em {mesEAno(aberto.mes)}</span><strong>{dinheiro(aberto.valor)}</strong></p>
          {aberto.forte > 0 && (
            <div className="porvir__bloco porvir__bloco--parcelas">
              <h4><span>Parceladas</span><b>{dinheiro(aberto.forte)}</b></h4>
              {lista(aberto.compras.filter((l) => l.de > 1))}
            </div>
          )}
          {aberto.fixas > 0 && (
            <div className="porvir__bloco porvir__bloco--avista">
              <h4><span>Assinaturas e contas fixas</span><b>{dinheiro(aberto.fixas)}</b></h4>
              {lista(aberto.compras.filter(fixa))}
            </div>
          )}
          {aberto.valor > aberto.forte + aberto.fixas && (
            <div className="porvir__bloco porvir__bloco--avista">
              <h4><span>À vista</span><b>{dinheiro(aberto.valor - aberto.forte - aberto.fixas)}</b></h4>
              {lista(aberto.compras.filter((l) => l.de === 1 && !fixa(l)))}
            </div>
          )}
        </>
      )}
      {antecipando && <Antecipar {...antecipando} editar={editar} aoFechar={() => setAntecipando(undefined)} />}
    </Cartao>
  );
}

export function Relatorios({ mes, irMes, editar }: { mes: string; irMes: (mes: string) => void; editar: (id: string) => void }) {
  const [ver, setVer] = useState<'geral' | 'mes'>('geral');
  const [texto, setTexto] = useState('');
  const hoje = dataLocal().slice(0, 7);
  // Antes do começo não há informação: mostrar zero ou negativo seria inventar.
  const desde = ajustes().relatoriosDesde ?? hoje;
  const lista: string[] = [];
  for (let m = desde; m <= hoje; m = somarMeses(m, 1)) lista.push(m);
  const meses = lista.map(numeros);
  const doMes = meses.find((m) => m.mes === mes);
  const anterior = meses.find((m) => m.mes === somarMeses(mes, -1));
  const metas = obter<{ lista: Meta[] }>('config', 'metasFinancas')?.lista ?? [];
  const guardar = (novas: Meta[]) => void salvar('config', 'metasFinancas', { lista: novas });

  const criar = (e: FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    guardar([...metas, { id: crypto.randomUUID(), texto: texto.trim().slice(0, 80) }]);
    setTexto('');
  };

  return (
    <>
      <div className="relatorio__ver">
        <button type="button" aria-pressed={ver === 'geral'} onClick={() => setVer('geral')}>Geral</button>
        <button type="button" aria-pressed={ver === 'mes'} onClick={() => { setVer('mes'); if (!doMes) irMes(hoje); }}>Por mês</button>
      </div>

      <PorVir depoisDe={hoje} editar={editar} />

      {ver === 'geral' ? (
        <>
          <p className="fin__nota">Tudo desde {mesEAno(desde)}.</p>
          <Corpo meses={meses} />
          <Cartao titulo="Mês a mês">
            <div className="relatorio__rolar">
              <table className="resumo__meses">
                <thead><tr><th>Mês</th>{QUADROS.map(([chave, rotulo]) => <th key={chave}>{chave === 'caixinha' ? 'Caixinha' : rotulo}</th>)}</tr></thead>
                <tbody>
                  {[...meses].reverse().map((m) => (
                    <tr key={m.mes}>
                      <th><button type="button" className="resumo__mais" onClick={() => { irMes(m.mes); setVer('mes'); }}>{mesEAno(m.mes)}</button></th>
                      {QUADROS.map(([chave]) => <td key={chave} className={m[chave] < 0 ? 'balanco--faltou' : ''}>{comSinal(m[chave])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Cartao>
        </>
      ) : (
        <>
          <div className="relatorio__meses">
            {[...lista].reverse().map((m) => <button key={m} type="button" aria-pressed={m === mes} onClick={() => irMes(m)}>{mesEAno(m)}</button>)}
          </div>
          {doMes ? (
            <>
              <p className="fin__nota">{mes === hoje ? `${nomeDoMes(mes)} ainda está em andamento.` : `Fechamento de ${mesEAno(mes)}.`}</p>
              <Corpo meses={[doMes]} anterior={anterior} />
            </>
          ) : (
            <Cartao titulo={mesEAno(mes)}><p className="fin__nota">Sem informação. Os relatórios vão de {mesEAno(desde)} até o mês atual.</p></Cartao>
          )}
        </>
      )}

      <Cartao titulo={`Metas financeiras${metas.length ? ` · ${metas.filter((m) => m.feita).length} de ${metas.length}` : ''}`}>
        {metas.length === 0 && <p className="fin__nota">Escreva o que você quer cumprir e marque quando conseguir.</p>}
        <ul className="metas-fin">
          {metas.map((m) => (
            <li key={m.id}>
              <label><input type="checkbox" checked={Boolean(m.feita)} onChange={(e) => guardar(metas.map((o) => (o.id === m.id ? { ...o, feita: e.target.checked } : o)))} /><span>{m.texto}</span></label>
              <button type="button" aria-label={`Apagar a meta ${m.texto}`} onClick={() => confirm(`Apagar a meta "${m.texto}"?`) && guardar(metas.filter((o) => o.id !== m.id))}><Trash2 size={15} aria-hidden /></button>
            </li>
          ))}
        </ul>
        <form className="metas-fin__nova" onSubmit={criar}>
          <input className="gasto__texto" value={texto} maxLength={80} placeholder="Ex.: guardar R$ 500 este mês" aria-label="Nova meta" onChange={(e) => setTexto(e.target.value)} />
          <button type="submit" className="resumo__paguei" aria-label="Criar meta" disabled={!texto.trim()}><Plus size={16} aria-hidden /></button>
        </form>
      </Cartao>
    </>
  );
}
