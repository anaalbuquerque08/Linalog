// Caixinhas, metas e investimentos. Tudo anotado à mão.
import { ImagePlus, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ajustes, apagarReserva, dinheiro, reservas, salvarReserva } from '../../data/financas';
import { guardado, lerValor, porMes, saldo, type Reserva } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { SeletorCor } from '../SeletorCor/SeletorCor';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';
import { enviarImagem } from './enviarImagem';
import { JanelaGrana } from './JanelaGrana';
import { Sub } from './Sub';

export const SUB_GUARDAR = [['caixinhas', 'Caixinhas'], ['metas', 'Metas'], ['investimentos', 'Investimentos']] as const;
export type SubGuardar = (typeof SUB_GUARDAR)[number][0];

const data = (d: string) => new Date(`${d}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

export function Guardar({ sub, mudar }: { sub: SubGuardar; mudar: (s: SubGuardar) => void }) {
  const [form, setForm] = useState<{ id?: string; reserva?: Reserva; tipo: Reserva['tipo'] }>();
  const [aberta, setAberta] = useState<string>();
  const todas = reservas();
  const tipo = sub === 'investimentos' ? 'investimento' : 'caixinha';
  const lista = sub === 'metas'
    ? todas.filter((r) => r.dados.meta).sort((a, b) => (a.dados.prazo ?? '9999').localeCompare(b.dados.prazo ?? '9999'))
    : todas.filter((r) => r.dados.tipo === tipo);
  const total = lista.reduce((t, r) => t + saldo(r.dados), 0);
  const aplicado = lista.reduce((t, r) => t + guardado(r.dados), 0);
  const rendeu = total - aplicado;
  const metas = lista.reduce((t, r) => t + (r.dados.meta ?? 0), 0);
  const escolhida = todas.find((r) => r.id === aberta);

  return (
    <>
      <Sub opcoes={SUB_GUARDAR} atual={sub} mudar={mudar} />
      <section className="teto">
        <h2>{sub === 'investimentos' ? 'Investido' : sub === 'metas' ? 'Juntado para as metas' : 'Nas caixinhas'}</h2>
        <strong>{dinheiro(total)}</strong>
        {sub === 'investimentos' && lista.length > 0 && <span>{dinheiro(aplicado)} colocados · {rendeu >= 0 ? 'rendeu' : 'caiu'} {dinheiro(Math.abs(rendeu))}</span>}
        {sub === 'metas' && metas > 0 && <span>de {dinheiro(metas)}</span>}
      </section>

      <div className="reservas">
        {lista.map(({ id, dados }) => {
          const tem = saldo(dados);
          const parte = dados.meta ? Math.max(0, Math.min(1, tem / dados.meta)) : 0;
          const mensal = porMes(dados, dataLocal());
          return (
            <button key={id} type="button" className="reserva" style={{ '--reserva': dados.cor } as React.CSSProperties} onClick={() => setAberta(id)}>
              <span className="reserva__anel" style={{ '--parte': `${parte * 360}deg` } as React.CSSProperties}>
                <span>{dados.imagem ? <img src={dados.imagem} alt="" /> : <Icone nome={dados.icone ?? sugerirIcone(dados.nome) ?? 'cofrinho'} tamanho={26} />}</span>
              </span>
              <span className="reserva__nome">{dados.nome}</span>
              <strong>{dinheiro(tem)}</strong>
              <small>{dados.meta ? `${Math.round(parte * 100)}% de ${dinheiro(dados.meta)}` : 'sem meta'}</small>
              {dados.onde && <small>{dados.onde}</small>}
              {mensal !== undefined && <small>{dinheiro(mensal)} por mês até {data(dados.prazo!)}</small>}
            </button>
          );
        })}
        <button type="button" className="reserva reserva--nova" onClick={() => setForm({ tipo })}>
          <Plus size={26} aria-hidden />
          {sub === 'metas' ? 'Nova meta' : sub === 'investimentos' ? 'Novo investimento' : 'Nova caixinha'}
        </button>
      </div>

      {escolhida && !form && <Movimentos id={escolhida.id} reserva={escolhida.dados} aoFechar={() => setAberta(undefined)} editar={() => setForm({ id: escolhida.id, reserva: escolhida.dados, tipo: escolhida.dados.tipo })} />}
      {form && <FormReserva {...form} pedeMeta={sub === 'metas'} aoFechar={() => { setForm(undefined); setAberta(undefined); }} />}
    </>
  );
}

function Movimentos({ id, reserva, aoFechar, editar }: { id: string; reserva: Reserva; aoFechar: () => void; editar: () => void }) {
  const [valor, setValor] = useState('');
  const [atual, setAtual] = useState('');
  const centavos = lerValor(valor);
  const investimento = reserva.tipo === 'investimento';
  const tem = saldo(reserva);
  const parte = reserva.meta ? Math.max(0, Math.min(1, tem / reserva.meta)) : 0;
  const esteMes = reserva.movimentos.filter((m) => !m.inicial && m.data.startsWith(dataLocal().slice(0, 7))).reduce((s, m) => s + m.valor, 0);
  const mensal = porMes(reserva, dataLocal());

  const mover = (sinal: number) => {
    if (!centavos) return;
    void salvarReserva(id, {
      ...reserva,
      movimentos: [...reserva.movimentos, { data: dataLocal(), valor: sinal * centavos }],
      // O valor de hoje acompanha o que entra e sai.
      ...(reserva.atual !== undefined && { atual: reserva.atual + sinal * centavos }),
    });
    setValor('');
  };

  const acertar = (e: FormEvent) => {
    e.preventDefault();
    if (!atual.trim()) return;
    const novo = lerValor(atual);
    const diferenca = novo - guardado(reserva);
    if (investimento) void salvarReserva(id, { ...reserva, atual: novo });
    else if (diferenca) void salvarReserva(id, { ...reserva, movimentos: [...reserva.movimentos, { data: dataLocal(), valor: diferenca, inicial: true }] });
    setAtual('');
  };

  return (
    <JanelaGrana titulo={reserva.nome} aoFechar={aoFechar} imagem={reserva.imagem} capa={(
      <>
        <strong className="grana__numero">{dinheiro(tem)}</strong>
        {reserva.meta ? <><progress value={parte} max={1} aria-label={`${Math.round(parte * 100)}% da meta`} /><small>{Math.round(parte * 100)}% de {dinheiro(reserva.meta)} · faltam {dinheiro(Math.max(0, reserva.meta - tem))}{mensal !== undefined && ` · ${dinheiro(mensal)} por mês até ${data(reserva.prazo!)}`}</small></> : null}
        <small>{[reserva.onde, `${esteMes < 0 ? 'saiu' : 'entrou'} ${dinheiro(Math.abs(esteMes))} neste mês`].filter(Boolean).join(' · ')}</small>
      </>
    )} lado={(
      <div className="gasto">
        <section className="grana__caixa">
        <span className="fin__rotulo">{investimento ? 'Aplicar ou resgatar' : 'Guardar ou tirar'}</span>
        <input className="gasto__texto" inputMode="decimal" value={valor} placeholder="Valor" aria-label="Valor" onChange={(e) => setValor(e.target.value)} />
        <div className="reserva__botoes">
          <Botao onClick={() => mover(1)} disabled={!centavos}>{investimento ? 'Apliquei' : 'Guardei'}</Botao>
          <Botao variante="suave" onClick={() => mover(-1)} disabled={!centavos}>{investimento ? 'Resgatei' : 'Tirei'}</Botao>
        </div>
        </section>
        <section className="grana__caixa">
        <span className="fin__rotulo">Acertar o valor</span>
        {/* Acerta o total sem contar como guardado no mês: é o que o banco mostra. */}
        <form className="reserva__botoes" onSubmit={acertar}>
          <input className="gasto__texto" inputMode="decimal" value={atual} placeholder={investimento ? 'Quanto vale hoje' : 'Quanto tem nela hoje'} aria-label={investimento ? 'Quanto vale hoje' : 'Quanto tem nela hoje'} onChange={(e) => setAtual(e.target.value)} />
          <Botao type="submit" variante="suave" disabled={!atual.trim()}>Atualizar</Botao>
        </form>
        </section>
        <button type="button" className="fin__apagar" onClick={editar}>Editar nome, meta e imagem</button>
      </div>
    )}>
      <section className="grana__caixa">
        <span className="fin__rotulo">Histórico</span>
        <ul className="gastos">
          {reserva.movimentos.map((m, i) => ({ ...m, i })).reverse().map((m) => (
            <li key={m.i} className="gastos__linha">
              <span className="gastos__texto"><strong>{m.inicial ? 'Já tinha' : m.valor > 0 ? (investimento ? 'Aplicação' : 'Guardado') : investimento ? 'Resgate' : 'Retirada'}</strong><small>{data(m.data)}</small></span>
              <b>{m.valor < 0 ? '− ' : '+ '}{dinheiro(Math.abs(m.valor))}</b>
              {!ajustes().ocultar && <button type="button" className="fin__apagar" onClick={() => window.confirm('Apagar este lançamento?') && void salvarReserva(id, { ...reserva, movimentos: reserva.movimentos.filter((_, k) => k !== m.i), ...(reserva.atual !== undefined && { atual: reserva.atual - m.valor }) })}>apagar</button>}
            </li>
          ))}
        </ul>
      </section>
    </JanelaGrana>
  );
}

function FormReserva({ id, reserva, tipo, pedeMeta, aoFechar }: { id?: string; reserva?: Reserva; tipo: Reserva['tipo']; pedeMeta: boolean; aoFechar: () => void }) {
  const escrito = (c?: number) => (c ? (c / 100).toFixed(2).replace('.', ',') : '');
  const [nome, setNome] = useState(reserva?.nome ?? '');
  const [onde, setOnde] = useState(reserva?.onde ?? '');
  const [meta, setMeta] = useState(escrito(reserva?.meta));
  const [prazo, setPrazo] = useState(reserva?.prazo ?? '');
  const [inicial, setInicial] = useState('');
  const [cor, setCor] = useState(reserva?.cor ?? '#3b7a8c');
  const [icone, setIcone] = useState(reserva?.icone);
  const [imagem, setImagem] = useState(reserva?.imagem);
  const iconeAtual = icone ?? sugerirIcone(nome) ?? (tipo === 'investimento' ? 'grafico' : 'cofrinho');
  const pronto = Boolean(nome.trim() && (!pedeMeta || id || lerValor(meta)));

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!pronto) return;
    const comeco = lerValor(inicial);
    void salvarReserva(id ?? crypto.randomUUID(), {
      ...reserva, tipo, nome: nome.trim(), cor, icone: iconeAtual, imagem,
      onde: onde.trim() || undefined,
      meta: lerValor(meta) || undefined,
      prazo: lerValor(meta) && prazo ? prazo : undefined,
      movimentos: reserva?.movimentos ?? (comeco ? [{ data: dataLocal(), valor: comeco, inicial: true }] : []),
    });
    aoFechar();
  };

  return (
    <JanelaGrana titulo={id ? 'Editar' : tipo === 'investimento' ? 'Novo investimento' : pedeMeta ? 'Nova meta' : 'Nova caixinha'} aoFechar={aoFechar} imagem={imagem} capa={(
      <>
        <strong className="grana__numero">{nome.trim() || (tipo === 'investimento' ? 'Investimento' : 'Caixinha')}</strong>
        <small>{[onde.trim(), lerValor(meta) > 0 && `meta de ${dinheiro(lerValor(meta))}`].filter(Boolean).join(' · ')}</small>
      </>
    )} lado={(
      <div className="gasto">
        <section className="grana__caixa">
        <div className="gasto__imagem">
          <label>
            {imagem ? <img src={imagem} alt="Imagem escolhida" /> : <><ImagePlus size={22} aria-hidden />Imagem</>}
            <input type="file" accept="image/*" hidden onChange={(e) => void enviarImagem(e, setImagem)} />
          </label>
          {imagem && <button type="button" className="fin__apagar" onClick={() => setImagem(undefined)}>Tirar imagem</button>}
        </div>
        <div className="reserva__cor"><SeletorCor rotulo="Cor" valor={cor} aoMudar={setCor} /><span className="fin__rotulo">Cor</span></div>
        {!imagem && <SeletorIcone valor={iconeAtual} aoEscolher={setIcone} />}
        </section>
        <Botao type="submit" form="form-reserva" disabled={!pronto}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={() => { if (window.confirm(`Apagar “${reserva!.nome}” e o histórico?`)) { void apagarReserva(id); aoFechar(); } }}>Apagar</button>}
      </div>
    )}>
      <form id="form-reserva" className="gasto grana__caixa" onSubmit={guardar}>
        <input className="gasto__texto" value={nome} maxLength={30} placeholder={tipo === 'investimento' ? 'Nome (CDB, Tesouro…)' : 'Nome (viagem, reserva…)'} aria-label="Nome" onChange={(e) => setNome(e.target.value)} />
        <input className="gasto__texto" value={onde} maxLength={30} placeholder="Onde está (opcional)" aria-label="Onde está" onChange={(e) => setOnde(e.target.value)} />
        <input className="gasto__texto" inputMode="decimal" value={meta} placeholder={pedeMeta ? 'Quanto quer juntar' : 'Meta (opcional)'} aria-label="Meta" onChange={(e) => setMeta(e.target.value)} />
        {lerValor(meta) > 0 && <><span className="fin__rotulo">Até quando? (opcional)</span><CampoData value={prazo} onChange={setPrazo} /></>}
        {!id && <input className="gasto__texto" inputMode="decimal" value={inicial} placeholder="Quanto já tem (opcional)" aria-label="Quanto já tem" onChange={(e) => setInicial(e.target.value)} />}
      </form>
    </JanelaGrana>
  );
}
