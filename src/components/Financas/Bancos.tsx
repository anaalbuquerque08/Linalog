// Uma página para cada cartão: a fatura do mês, o que foi anotado nele e quem gastou.
import { Check, FileUp, Pencil, Plus, Search, Settings2 } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { combina } from '../../data/busca';
import { paraDataUrl } from '../../data/comprimirImagem';
import { lerFaturaBB, type FaturaLida } from '../../data/faturaBB';
import { linhasDoPdf } from '../../data/lerPdf';
import { ConferirFatura } from './ConferirFatura';
import { ConferirExtrato } from './ConferirExtrato';
import { Repasses } from './Repasses';
import { ehExtratoNubank, lerExtratoNubank, lerSaldos, type Movimento } from '../../data/extratoNubank';
import { cartoes, dinheiro, fatura, gastos, nomesDasAreas, recorrentes, salvarCartao, salvarFatura, ajustes } from '../../data/financas';
import { fixosPagos, lancamentosDoMes, somar, totaisPor, type Fatura } from '../../data/financasModelo';
import { CampoData } from '../CampoData/CampoData';
import { Cartao } from '../Cartao/Cartao';
import { todasPessoas } from '../Pessoas/Pessoas';
import { Cartoes } from './Cadastros';
import { CampoValor } from './CampoValor';
import { Selos } from './Selos';
import { IconeGasto } from './IconeGasto';

interface Props {
  mes: string;
  aberto: string | undefined;
  abrir: (id: string) => void;
  anotar: (cartao: string) => void;
  irMes: (mes: string) => void;
  editar: (id: string) => void;
}

// Cabe folgado numa fatura em PDF sem pesar a sincronização.
const MAIOR_ARQUIVO = 2 * 1024 * 1024;

export function Bancos({ mes, aberto, abrir, anotar, irMes, editar }: Props) {
  // Aqui só o crédito; débito e Pix têm a seção deles.
  const lista = cartoes().filter((c) => !c.dados.soDebito);
  const todos = gastos();
  const doMes = [...lancamentosDoMes(todos, mes), ...fixosPagos(recorrentes(), mes, todos)].filter((l) => l.forma === 'credito');
  const atual = lista.find((c) => c.id === aberto) ?? (aberto === 'editar' ? undefined : lista[0]);

  return (
    <>
      <div className="carteira" role="tablist" aria-label="Cartões">
        {lista.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={atual?.id === c.id} aria-label={c.dados.nome} onClick={() => abrir(c.id)}>
            {c.dados.imagem ? <img src={c.dados.imagem} alt="" /> : <i style={{ background: c.dados.cor }} aria-hidden />}
            <span>{c.dados.nome}</span>
            <strong>{dinheiro(somar(doMes.filter((l) => l.cartao === c.id)))}</strong>
            <small>{c.dados.soDebito ? 'débito e Pix' : 'crédito'}</small>
          </button>
        ))}
        <button type="button" role="tab" aria-selected={!atual} className="carteira__editar" onClick={() => abrir('editar')}>
          <Settings2 size={20} aria-hidden /> Editar cartões
        </button>
      </div>
      {atual ? <Banco key={`${atual.id}-${mes}`} id={atual.id} nome={atual.dados.nome} mes={mes} lista={doMes.filter((l) => l.cartao === atual.id)} todosDoMes={doMes} anotar={anotar} irMes={irMes} editar={editar} /> : <Cartoes />}
    </>
  );
}

const noCreditoDe = (lista: ReturnType<typeof fixosPagos>) => somar(lista.filter((l) => l.forma === 'credito'));

export function Banco({ id, nome, mes, lista, todosDoMes, anotar, irMes, editar, direto }: { direto?: boolean; id: string; nome: string; mes: string; lista: ReturnType<typeof fixosPagos>; todosDoMes: ReturnType<typeof fixosPagos>; anotar: (c: string) => void; irMes: (mes: string) => void; editar: (id: string) => void }) {
  const [erro, setErro] = useState('');
  const [procura, setProcura] = useState('');
  const [lendo, setLendo] = useState(false);
  /** PDF com senha esperando a pessoa digitar. A senha não é guardada. */
  const [trancado, setTrancado] = useState<File>();
  const [senha, setSenha] = useState('');
  const [extrato, setExtrato] = useState<Movimento[]>();
  const soDebito = direto || (Boolean(cartoes().find((c) => c.id === id)?.dados.soDebito) && noCreditoDe(lista) === 0);
  const [conferir, setConferir] = useState<{ lida: FaturaLida & { vence: string }; arquivo?: { nome: string; dados: string } }>();
  const f = fatura(id, mes);
  const mudar = (m: Partial<Fatura>) => void salvarFatura(id, mes, { ...f, ...m });
  // Só o que é do crédito vem na fatura.
  const noCredito = noCreditoDe(lista);
  const diferenca = (f.valor ?? 0) - noCredito;
  const areas = nomesDasAreas();
  const pessoas = new Map(todasPessoas().map((p) => [p.id, p.dados.nome]));

  const guardarSaldo = (saldos: ReturnType<typeof lerSaldos>, movimentos: Movimento[]) => {
    const dados = cartoes().find((c) => c.id === id)?.dados;
    if (!saldos || !dados) return;
    const soma = (entrada: boolean) => movimentos.filter((m) => m.entrada === entrada).reduce((t, m) => t + m.valor, 0);
    void salvarCartao(id, { ...dados, soDebito: true, extratos: { ...dados.extratos, [saldos.data.slice(0, 7)]: { ...saldos, entrou: soma(true), saiu: soma(false) } } });
  };

  const anexar = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    await receber(arquivo);
  };

  const receber = async (arquivo: File, comSenha?: string) => {
    setErro('');
    const guardavel = arquivo.size <= MAIOR_ARQUIVO ? { nome: arquivo.name, dados: await paraDataUrl(arquivo) } : undefined;
    const soGuardar = (aviso: string) => {
      if (guardavel) mudar({ arquivo: guardavel });
      setErro(guardavel ? aviso : 'O arquivo passa de 2 MB e não foi guardado.');
    };
    if (arquivo.type !== 'application/pdf') return soGuardar('');
    setLendo(true);
    try {
      const linhas = await linhasDoPdf(arquivo, comSenha);
      setTrancado(undefined);
      setSenha('');
      // O extrato da conta não é guardado como fatura: tem dados de outras pessoas.
      if (ehExtratoNubank(linhas)) {
        const movimentos = lerExtratoNubank(linhas);
        guardarSaldo(lerSaldos(linhas), movimentos);
        return setExtrato(movimentos);
      }
      const lida = lerFaturaBB(linhas);
      if (lida.vence && lida.itens.length) setConferir({ lida: { ...lida, vence: lida.vence }, arquivo: guardavel });
      else soGuardar('Guardei o arquivo, mas ainda não sei ler as compras desse banco.');
    } catch (e) {
      if (e instanceof Error && e.name === 'PasswordException') {
        setTrancado(arquivo);
        if (comSenha) setErro('Senha errada.');
      } else {
        console.error(e);
        soGuardar('Não consegui ler este PDF. O arquivo ficou guardado.');
      }
    } finally {
      setLendo(false);
    }
  };

  return (
    <>
      <section className={`teto ${f.paga ? 'fatura--paga' : ''}`}>
        <h2>{direto ? 'Saiu direto da conta' : soDebito ? 'Saiu da conta' : 'Fatura'} · {nome}</h2>
        <strong>{dinheiro(soDebito ? somar(lista) : (f.valor ?? noCredito) - (f.adiantado?.valor ?? 0))}</strong>
        <span>{soDebito ? 'no débito e no pix, este mês' : f.adiantado ? `o que falta: a fatura de ${dinheiro(f.valor ?? noCredito)} menos o adiantamento` : f.valor ? 'valor do banco' : 'pelo que está anotado'}</span>
        {!soDebito && <div className="fatura__campos">
          {!ajustes().ocultar && <label>Valor da fatura <CampoValor rotulo={`Valor da fatura de ${nome}`} valor={f.valor} vazio="0,00" aoMudar={(valor) => mudar({ valor })} /></label>}
          <label>Vence em <CampoData value={f.vence ?? ''} onChange={(vence) => mudar({ vence })} /></label>
        </div>}
        {!soDebito && Boolean(f.valor) && <span className="fatura__conferencia">{diferenca === 0 ? 'Bate certinho com o que você anotou.' : diferenca > 0 ? `Faltam anotar ${dinheiro(diferenca)}.` : `Há ${dinheiro(-diferenca)} anotados a mais.`}</span>}
        <div className="fatura__botoes">
          {!soDebito && <button type="button" className="fixos__marca" aria-pressed={Boolean(f.paga)} onClick={() => mudar({ paga: !f.paga })}>{f.paga ? <><Check size={16} aria-hidden /> Paga</> : 'Marcar como paga'}</button>}
          <label className="fixos__marca"><FileUp size={16} aria-hidden /> {lendo ? 'Lendo…' : soDebito ? 'Enviar extrato' : f.arquivo ? 'Enviar outra' : 'Anexar fatura ou extrato'}<input type="file" accept="application/pdf,image/*" hidden onChange={(e) => void anexar(e)} /></label>
          {f.arquivo && <a className="fixos__marca" href={f.arquivo.dados} download={f.arquivo.nome}>Abrir {f.arquivo.nome.length > 18 ? `${f.arquivo.nome.slice(0, 15)}…` : f.arquivo.nome}</a>}
        </div>
        {trancado && (
          <form className="fatura__senha" onSubmit={(e) => { e.preventDefault(); void receber(trancado, senha); }}>
            <input className="gasto__texto" type="password" autoComplete="off" value={senha} placeholder="Senha do PDF" aria-label="Senha do PDF" onChange={(e) => setSenha(e.target.value)} />
            <button type="submit" className="fixos__marca" disabled={!senha}>Abrir</button>
          </form>
        )}
        {erro && <span role="alert">{erro}</span>}
      </section>
      {extrato && <ConferirExtrato cartao={id} movimentos={extrato} aoFechar={() => setExtrato(undefined)} aoSalvar={irMes} />}
      {conferir && <ConferirFatura cartao={id} {...conferir} aoFechar={() => setConferir(undefined)} aoSalvar={irMes} />}

      {soDebito && <Repasses mes={mes} lancamentos={todosDoMes} />}

      <div className="fin__colunas">
        <Cartao titulo="Lançamentos">
          <button type="button" className="fin__novo" onClick={() => anotar(id)}><Plus size={16} aria-hidden /> {direto ? 'Anotar saída' : 'Anotar neste cartão'}</button>
          {lista.length === 0 && <p className="fin__nota">Nada anotado neste mês.</p>}
          {lista.length > 5 && <label className="fin__procura"><Search size={16} aria-hidden /><input value={procura} onChange={(e) => setProcura(e.target.value)} placeholder="Procurar neste cartão..." aria-label="Procurar neste cartão" /></label>}
          <ul className="gastos">
            {f.adiantado && !soDebito && (
              <li className="gastos__linha">
                <span className="gastos__icone"><Check size={18} aria-hidden /></span>
                <span className="gastos__texto"><strong>Adiantamento da fatura</strong><small>{new Date(`${f.adiantado.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</small></span>
                <b>− {dinheiro(f.adiantado.valor)}</b>
              </li>
            )}
            {[...lista].filter((l) => !procura.trim() || combina(procura, [l.descricao, l.detalhe, l.origem, areas.get(l.area ?? '')?.nome].filter(Boolean).join(' '))).sort((a, b) => b.data.localeCompare(a.data)).map((l) => {
              const area = areas.get(l.area ?? '');
              return (
                <li key={`${l.id}-${l.numero}`}>
                  <button type="button" onClick={() => editar(l.id)}>
                    <IconeGasto nome={l.icone ?? area?.icone ?? 'cartao'} cor={area?.cor} />
                    <span className="gastos__texto"><strong>{l.descricao || area?.nome || 'Gasto'}</strong><small>{[new Date(`${l.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }), l.de > 1 && `parcela ${l.numero} de ${l.de}`, l.pessoa && pessoas.get(l.pessoa), l.detalhe].filter(Boolean).join(' · ')}</small><Selos l={l} /></span>
                    <b>{dinheiro(l.noMes)}</b>
                    <Pencil size={14} className="gastos__lapis" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </Cartao>
        {lista.length > 0 && (
          <Cartao titulo="Quem gastou">
            <ul className="gastos">
              {totaisPor(lista, (l) => l.pessoa ?? '').map(([p, total]) => (
                <li key={p} className="gastos__linha"><span className="gastos__texto"><strong>{p ? pessoas.get(p) ?? 'Alguém' : 'Eu'}</strong></span><b>{dinheiro(total)}</b></li>
              ))}
            </ul>
          </Cartao>
        )}
      </div>
    </>
  );
}
