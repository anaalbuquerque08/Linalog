// Os gráficos da página inicial das finanças, desenhados em HTML e SVG.
import { useState } from 'react';
import { dinheiro, entradas, gastos, nomeDaInvoice, nomesDasAreas, recorrentes } from '../../data/financas';
import { fixosPagos, ehMeu, lancamentosDoMes, receitasDoMes, somar, somarMeses, totaisPor, type Lancamento, type Receita } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';

/** Só o que é meu: compras de outras pessoas no cartão ficam de fora. */
const saidas = (mes: string): Lancamento[] => [...lancamentosDoMes(gastos(), mes).filter(ehMeu), ...fixosPagos(recorrentes(), mes, gastos())];
const receitas = (mes: string) => receitasDoMes(entradas(), recorrentes(), mes, dataLocal());
const total = (lista: { valor: number }[]) => lista.reduce((t, r) => t + r.valor, 0);
const nomeCurto = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
const diasDoMes = (mes: string) => new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)), 0).getDate();

/** Rosca das áreas, com a lista ao lado. As cores são as que a pessoa deu a cada área. */
export function ParaOndeFoi({ mes, abrir }: { mes: string; abrir: () => void }) {
  const lista = saidas(mes);
  const tudo = somar(lista);
  if (!tudo) return null;
  const nomes = nomesDasAreas();
  const grupos = totaisPor(lista, (l) => (nomes.has(l.area ?? '') ? l.area! : ''));
  const partes = grupos.map(([id, valor]) => ({ id, valor, nome: nomes.get(id)?.nome ?? 'Sem área', cor: nomes.get(id)?.cor ?? '#8a8a80' }));
  let antes = 0;

  return (
    <Cartao titulo="Para onde foi">
      <div className="rosca">
        <svg viewBox="0 0 42 42" role="img" aria-label={`Gastos por área, total ${dinheiro(tudo)}`}>
          {partes.map((p) => {
            const parte = (p.valor / tudo) * 100;
            const inicio = antes;
            antes += parte;
            // Um pequeno vão separa as fatias.
            return <circle key={p.id} cx="21" cy="21" r="15.9155" stroke={p.cor} strokeDasharray={`${Math.max(0.5, parte - 0.8)} ${100 - Math.max(0.5, parte - 0.8)}`} strokeDashoffset={25 - inicio}><title>{`${p.nome}: ${dinheiro(p.valor)}`}</title></circle>;
          })}
        </svg>
        <span><small>gastei</small><b>{dinheiro(tudo)}</b></span>
      </div>
      <ul className="fatias__lista">
        {partes.map((p) => <li key={p.id}><i style={{ background: p.cor }} /><span>{p.nome}</span><small>{Math.round((p.valor / tudo) * 100)}%</small><b>{dinheiro(p.valor)}</b></li>)}
      </ul>
      <button type="button" className="fin__novo" onClick={abrir}>Organizar áreas</button>
    </Cartao>
  );
}

/** Quanto saiu em cada dia. Tocar num dia mostra o que foi. */
export function DiaADia({ mes }: { mes: string }) {
  const [escolhido, setEscolhido] = useState<number>();
  const lista = saidas(mes);
  const dias = Array.from({ length: diasDoMes(mes) }, (_, i) => {
    // Parcela de uma compra antiga aparece no dia 1.
    const itens = lista.filter((l) => (l.data.startsWith(mes) ? Number(l.data.slice(8)) : 1) === i + 1);
    return { dia: i + 1, itens, total: somar(itens) };
  });
  const maior = dias.reduce((m, d) => (d.total > m.total ? d : m), dias[0]);
  if (!maior.total) return null;
  const atual = dias.find((d) => d.dia === escolhido) ?? maior;

  return (
    <Cartao titulo="Dia a dia">
      <div className="dias">
        {dias.map((d) => (
          <button key={d.dia} type="button" aria-pressed={d.dia === atual.dia} aria-label={`Dia ${d.dia}: ${dinheiro(d.total)}`} onClick={() => setEscolhido(d.dia)}>
            <i style={{ height: d.total ? `${Math.max(3, (d.total / maior.total) * 100)}%` : 0 }} />
          </button>
        ))}
      </div>
      <p className="ritmo__eixo"><small>dia 1</small><small>{Math.ceil(dias.length / 2)}</small><small>{dias.length}</small></p>
      <p className="dias__titulo"><b>Dia {atual.dia}</b><b>{dinheiro(atual.total)}</b></p>
      <ul className="dias__itens">
        {atual.itens.map((l) => <li key={`${l.id}-${l.numero}`}><span>{l.descricao || 'Gasto'}</span><span>{dinheiro(l.noMes)}</span></li>)}
      </ul>
    </Cartao>
  );
}

/** Seis meses, entrada ao lado de saída. Tocar num mês mostra os valores. */
export function EntrouESaiu({ mes }: { mes: string }) {
  const meses = Array.from({ length: 6 }, (_, i) => somarMeses(mes, i - 5)).map((m) => ({ m, entrou: total(receitas(m)), saiu: somar(saidas(m)) }));
  const [escolhido, setEscolhido] = useState<string>();
  const atual = meses.find((x) => x.m === escolhido) ?? meses[5];
  const teto = Math.max(1, ...meses.flatMap((x) => [x.entrou, x.saiu]));

  return (
    <Cartao titulo="Entrou e saiu">
      <p className="legenda">
        <span><i className="serie-1" />Entrou <b>{dinheiro(atual.entrou)}</b></span>
        <span><i className="serie-2" />Saiu <b>{dinheiro(atual.saiu)}</b></span>
      </p>
      <div className="colunas">
        {meses.map((x) => (
          <button key={x.m} type="button" aria-pressed={x.m === atual.m} aria-label={`${nomeCurto(x.m)}: entrou ${dinheiro(x.entrou)}, saiu ${dinheiro(x.saiu)}`} onClick={() => setEscolhido(x.m)} onPointerEnter={() => setEscolhido(x.m)}>
            <span className="colunas__par">
              <i className="serie-1" style={{ height: `${(x.entrou / teto) * 100}%` }} />
              <i className="serie-2" style={{ height: `${(x.saiu / teto) * 100}%` }} />
            </span>
            <small>{nomeCurto(x.m)}</small>
          </button>
        ))}
      </div>
    </Cartao>
  );
}

const FONTES: [Receita['tipo'], string][] = [['diaria', 'Diárias'], ['invoice', ''], ['mandinga', 'Mandinga'], ['fixa', 'Fixa'], ['extra', 'Extras']];

/** Uma barra inteira dividida pelas fontes. A cor é sempre da fonte, mesmo quando falta alguma. */
export function DeOndeVeio({ mes }: { mes: string }) {
  const lista = receitas(mes);
  const tudo = total(lista);
  if (!tudo) return null;
  const partes = FONTES.map(([tipo, nome], i) => ({ cor: `serie-${i + 1}`, nome: nome || nomeDaInvoice(), valor: total(lista.filter((r) => r.tipo === tipo)) })).filter((p) => p.valor);

  return (
    <Cartao titulo="De onde veio o dinheiro">
      <div className="fatias" aria-hidden>
        {partes.map((p) => <i key={p.nome} className={p.cor} style={{ flexGrow: p.valor }} title={`${p.nome}: ${dinheiro(p.valor)}`} />)}
      </div>
      <ul className="fatias__lista">
        {partes.map((p) => <li key={p.nome}><i className={p.cor} /><span>{p.nome}</span><small>{Math.round((p.valor / tudo) * 100)}%</small><b>{dinheiro(p.valor)}</b></li>)}
      </ul>
    </Cartao>
  );
}

/** As cinco lojas ou contas que mais pesaram. */
export function OndeMaisGastou({ mes }: { mes: string }) {
  const grupos = new Map<string, { valor: number; vezes: number; icone?: Lancamento['icone'] }>();
  for (const l of saidas(mes)) {
    const nome = l.descricao || 'Sem nome';
    const g = grupos.get(nome) ?? { valor: 0, vezes: 0, icone: l.icone };
    grupos.set(nome, { ...g, valor: g.valor + l.noMes, vezes: g.vezes + 1 });
  }
  const top = [...grupos].sort((a, b) => b[1].valor - a[1].valor).slice(0, 5);
  if (!top.length) return null;

  return (
    <Cartao titulo="Onde você mais gastou">
      <ul className="ranking">
        {top.map(([nome, g]) => (
          <li key={nome}>
            <span className="gastos__icone"><Icone nome={g.icone ?? sugerirIcone(nome) ?? 'carteira'} /></span>
            <span className="ranking__nome">{nome}{g.vezes > 1 && <small> {g.vezes} vezes</small>}</span>
            <b>{dinheiro(g.valor)}</b>
            <span className="ranking__barra"><i style={{ width: `${(g.valor / top[0][1].valor) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
