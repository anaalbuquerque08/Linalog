// Salário fixo, contas fixas e assinaturas: cadastra uma vez e marca a cada mês.
import { Check, ImagePlus, Pencil, Plus } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { apagarRecorrente, areas, cartoes, dinheiro, gastos, recorrentes, salvarRecorrente, ajustes } from '../../data/financas';
import { chaveDeCobranca, cobrancaAnotada, FORMAS, fixarPassado, lerValor, minhaParte, somarMeses, valeNoMes, valorNoMes, type Forma, type Recorrente } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import { Janela } from '../Jogos/Janela';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';
import { CampoValor } from './CampoValor';
import { SeletorArea } from './SeletorArea';
import '../Jogos/Jogos.css';

type Tipo = Recorrente['tipo'];
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

const TEXTOS = {
  entrada: { titulo: 'Entrada fixa', novo: 'Nova entrada fixa', marcar: 'Recebi', feito: 'Recebido', vazio: 'Cadastre seu salário fixo aqui.' },
  fixo: { titulo: 'Contas fixas', novo: 'Nova conta fixa', marcar: 'Paguei', feito: 'Pago', vazio: 'Energia, consórcio, aluguel, internet…' },
  assinatura: { titulo: 'Assinaturas', novo: 'Nova assinatura', marcar: 'Paguei', feito: 'Pago', vazio: 'Streaming, apps, academia…' },
};

interface Props {
  tipo: Tipo;
  mes: string;
  /** Mostra só parte dos cadastros, com título próprio. */
  filtro?: (nome: string) => boolean;
  titulo?: string;
  nomeInicial?: string;
}

export function Recorrentes({ tipo, mes, filtro, titulo, nomeInicial }: Props) {
  const [form, setForm] = useState<{ id?: string; item?: Recorrente }>();
  const textos = TEXTOS[tipo];
  const lista = recorrentes().filter((r) => r.dados.tipo === tipo && valeNoMes(r.dados, mes) && (!filtro || filtro(r.dados.nome))).sort((a, b) => a.dados.dia - b.dados.dia);
  // Assinatura que só começa a contar num mês adiante aparece mesmo assim.
  const aComecar = tipo !== 'entrada' ? recorrentes().filter((r) => r.dados.tipo === tipo && r.dados.desde > mes && !r.dados.ate && (!filtro || filtro(r.dados.nome))).sort((a, b) => a.dados.dia - b.dados.dia) : [];
  // Quanto custa um mês cheio, contando o que ainda vai começar e só a parte dela.
  const porMes = recorrentes().filter((r) => r.dados.tipo === tipo && !r.dados.ate && (!filtro || filtro(r.dados.nome))).reduce((t, r) => t + minhaParte(r.dados), 0);
  const hoje = dataLocal();
  const anotados = gastos();
  const pagoNoMes = (r: Recorrente) => cobrancaAnotada(r, mes, anotados) ?? valorNoMes(r, mes, hoje);
  const total = lista.reduce((t, r) => t + (pagoNoMes(r.dados) || minhaParte(r.dados)), 0);
  const falta = lista.reduce((t, r) => t + (pagoNoMes(r.dados) ? 0 : minhaParte(r.dados)), 0);
  const [cancelando, setCancelando] = useState<string>();
  const [ultimo, setUltimo] = useState(mes);
  const canceladas = tipo === 'assinatura' ? recorrentes().filter((r) => r.dados.tipo === tipo && r.dados.ate && r.dados.ate < mes) : [];

  const marcar = (id: string, r: Recorrente, valor?: number) => {
    const pagos = { ...r.pagos };
    if (valor) pagos[mes] = valor;
    // Na entrada fixa, zero impede que ela volte a contar sozinha neste mês.
    else if (r.tipo === 'entrada' || r.automatica) pagos[mes] = 0;
    else delete pagos[mes];
    void salvarRecorrente(id, { ...r, pagos });
  };

  return (
    <Cartao titulo={titulo ?? textos.titulo}>
      {tipo !== 'entrada' && porMes > 0 && <p className="resumo__grande"><strong>{dinheiro(porMes)}</strong><small>por mês em {tipo === 'fixo' ? 'contas fixas' : 'assinaturas'}, só a minha parte</small></p>}
      {lista.length === 0 ? (aComecar.length === 0 && <p className="fin__nota">{textos.vazio}</p>) : <p className="fin__nota">{dinheiro(total)} no mês · {falta ? `falta ${dinheiro(falta)}` : 'tudo certo'}</p>}
      <ul className="fixos">
        {lista.map(({ id, dados }) => {
          const anotado = cobrancaAnotada(dados, mes, anotados);
          const pago = anotado ?? valorNoMes(dados, mes, hoje);
          return (
            <li key={id} className={pago ? 'fixos--pago' : ''}>
              <span className="fixos__imagem">{dados.imagem ? <img src={dados.imagem} alt="" /> : <Icone nome={dados.icone ?? sugerirIcone(dados.nome) ?? (dados.tipo === 'entrada' ? 'dinheiro' : dados.tipo === 'fixo' ? 'boleto' : 'repetir')} />}</span>
              <span className="fixos__nome"><strong>{dados.nome}</strong><small>{dados.metade ? `minha metade ${dinheiro(minhaParte(dados))} de ${dinheiro(dados.valor)}` : dinheiro(dados.valor)} · {tipo === 'entrada' ? `entra sozinho no dia ${dados.dia}` : `dia ${dados.dia}`}{dados.forma && ` · ${cartoes().find((c) => c.id === dados.cartao)?.dados.nome ?? FORMAS[dados.forma]}${dados.forma === 'credito' ? ' (crédito)' : ''}`}{dados.automatica && ' · automática'}{anotado !== undefined && ' · já veio nos gastos'}{tipo === 'assinatura' && dados.ate && ` · paga até ${nomeDoMes(dados.ate)}`}</small></span>
              <button type="button" className="fixos__editar" aria-label={`Editar ${dados.nome}`} onClick={() => setForm({ id, item: dados })}><Pencil size={16} aria-hidden /></button>
              {Boolean(pago) && anotado === undefined && !ajustes().ocultar && <CampoValor rotulo={`Valor de ${dados.nome} neste mês`} valor={pago} vazio="0,00" aoMudar={(v) => marcar(id, dados, v)} />}
              <button type="button" className="fixos__marca" aria-pressed={Boolean(pago)} disabled={anotado !== undefined} onClick={() => marcar(id, dados, pago ? undefined : minhaParte(dados))}>
                {pago ? <><Check size={16} aria-hidden /> {textos.feito}</> : textos.marcar}
              </button>
              {tipo === 'assinatura' && (cancelando === id ? (
                <div className="fixos__cancelar">
                  <label>Até que mês você vai pagar?<input className="gasto__texto" type="month" value={ultimo} onChange={(e) => setUltimo(e.target.value)} /></label>
                  <button type="button" className="fixos__marca" disabled={!ultimo} onClick={() => { void salvarRecorrente(id, { ...dados, ate: ultimo }); setCancelando(undefined); }}>Confirmar</button>
                  <button type="button" className="fin__apagar" onClick={() => setCancelando(undefined)}>Voltar</button>
                </div>
              ) : (
                <button type="button" className="fin__apagar" onClick={() => { if (dados.ate) void salvarRecorrente(id, { ...dados, ate: undefined }); else { setUltimo(mes); setCancelando(id); } }}>{dados.ate ? 'Reativar' : 'Cancelar'}</button>
              ))}
            </li>
          );
        })}
      </ul>
      {aComecar.length > 0 && (
        <>
          <span className="fin__rotulo">Começam depois</span>
          <ul className="fixos">
            {aComecar.map(({ id, dados }) => (
              <li key={id}>
                <span className="fixos__imagem">{dados.imagem ? <img src={dados.imagem} alt="" /> : <Icone nome={dados.icone ?? sugerirIcone(dados.nome) ?? 'repetir'} />}</span>
                <span className="fixos__nome"><strong>{dados.nome}</strong><small>{dados.metade ? `minha metade ${dinheiro(minhaParte(dados))} de ${dinheiro(dados.valor)}` : dinheiro(dados.valor)} · dia {dados.dia} · a partir de {nomeDoMes(dados.desde)}</small></span>
                <button type="button" className="fixos__editar" aria-label={`Editar ${dados.nome}`} onClick={() => setForm({ id, item: dados })}><Pencil size={16} aria-hidden /></button>
                {/* Pagou antes do mês em que ia começar: passa a valer já neste. */}
                <button type="button" className="fixos__marca" onClick={() => void salvarRecorrente(id, { ...dados, desde: mes, pagos: { ...dados.pagos, [mes]: minhaParte(dados) } })}>Paguei em {nomeDoMes(mes).split(' ')[0]}</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {canceladas.length > 0 && (
        <>
          <span className="fin__rotulo">Canceladas</span>
          <ul className="fixos">
            {canceladas.map(({ id, dados }) => (
              <li key={id} className="fixos--pago">
                <span className="fixos__nome"><strong>{dados.nome}</strong><small>{dinheiro(dados.valor)} · paga até {nomeDoMes(dados.ate!)}</small></span>
                <button type="button" className="fin__apagar" onClick={() => void salvarRecorrente(id, { ...dados, ate: undefined, desde: mes, pagos: fixarPassado({ ...dados, automatica: false }, hoje) })}>Reativar</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="fin__novo" onClick={() => setForm({})}><Plus size={16} aria-hidden /> {textos.novo}</button>
      {form && <FormRecorrente {...form} nomeInicial={nomeInicial} tipo={tipo} mes={mes} aoFechar={() => setForm(undefined)} />}
    </Cartao>
  );
}

export function FormRecorrente({ id, item, tipo, mes, nomeInicial, aoFechar }: { id?: string; item?: Recorrente; tipo: Tipo; mes: string; nomeInicial?: string; aoFechar: () => void }) {
  const [nome, setNome] = useState(item?.nome ?? nomeInicial ?? '');
  const [valor, setValor] = useState(item ? (item.valor / 100).toFixed(2).replace('.', ',') : '');
  const [dia, setDia] = useState(String(item?.dia ?? Number(dataLocal().slice(8))));
  const [forma, setForma] = useState<Forma>(item?.forma ?? 'pix');
  const [cartao, setCartao] = useState(item?.cartao);
  const [area, setArea] = useState(item?.area);
  const [metade, setMetade] = useState(Boolean(item?.metade));
  const [imagem, setImagem] = useState(item?.imagem);
  const [icone, setIcone] = useState(item?.icone);
  const iconeAtual = icone ?? sugerirIcone(nome);
  const centavos = lerValor(valor);
  const pronto = Boolean(nome.trim() && centavos);

  const escolherImagem = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      setImagem(await paraDataUrl(await comprimirImagem(arquivo, 256)));
    } catch {
      window.alert('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!pronto) return;
    void salvarRecorrente(id ?? crypto.randomUUID(), {
      ...item, ...(item && tipo === 'entrada' && item.valor !== centavos && { pagos: fixarPassado(item, dataLocal()) }),
      // Conta já paga neste mês: o valor corrigido vale para o que foi pago.
      ...(item && tipo !== 'entrada' && (item.valor !== centavos || Boolean(item.metade) !== metade) && item.pagos?.[mes] && { pagos: { ...item.pagos, [mes]: metade ? Math.round(centavos / 2) : centavos } }), tipo, nome: nome.trim(), valor: centavos, dia: Math.min(31, Math.max(1, Number(dia) || 1)),
      desde: item?.desde ?? mes,
      ...(tipo === 'assinatura' && { automatica: item?.automatica ?? !item, chave: item?.chave ?? chaveDeCobranca(nome) }),
      imagem,
      icone: iconeAtual,
      metade: metade || undefined,
      ...(tipo !== 'entrada' && { forma, area, cartao: forma === 'credito' || forma === 'debito' ? cartao : undefined }),
    });
    aoFechar();
  };

  // Encerrar guarda o que já foi pago nos meses anteriores.
  const encerrar = () => {
    if (!id || !item || !window.confirm(`Parar de contar “${item.nome}” a partir deste mês?`)) return;
    const antes = somarMeses(mes, -1);
    if (item.desde > antes) void apagarRecorrente(id);
    else void salvarRecorrente(id, { ...item, ate: antes });
    aoFechar();
  };

  return (
    <Janela titulo={id ? 'Editar' : TEXTOS[tipo].novo} aoFechar={aoFechar}>
      <form className="gasto" onSubmit={guardar}>
        <div className="gasto__imagem">
          <label>
            {imagem ? <img src={imagem} alt="Imagem escolhida" /> : <><ImagePlus size={22} aria-hidden />Imagem</>}
            <input type="file" accept="image/*" hidden onChange={(e) => void escolherImagem(e)} />
          </label>
          {imagem && <button type="button" className="fin__apagar" onClick={() => setImagem(undefined)}>Tirar imagem</button>}
        </div>
        <input className="gasto__texto" value={nome} maxLength={40} placeholder="Nome" aria-label="Nome" onChange={(e) => setNome(e.target.value)} />
        <input className="gasto__texto" inputMode="decimal" value={valor} placeholder="Valor em reais" aria-label="Valor em reais" onChange={(e) => setValor(e.target.value)} />
        {tipo !== 'entrada' && (
          <label className="gasto__linha"><input type="checkbox" checked={metade} onChange={(e) => setMetade(e.target.checked)} /> Divido com alguém: pago metade{metade && centavos ? ` (${dinheiro(Math.round(centavos / 2))})` : ''}</label>
        )}
        {!imagem && (
          <>
            <span className="fin__rotulo">Ou escolha um ícone</span>
            <SeletorIcone valor={iconeAtual ?? 'boleto'} aoEscolher={setIcone} />
          </>
        )}
        <label className="gasto__linha">Todo dia<input className="gasto__texto" type="number" min={1} max={31} value={dia} onChange={(e) => setDia(e.target.value)} /></label>
        {tipo !== 'entrada' && (
          <>
            <div className="fin__chips" role="group" aria-label="Forma de pagar">
              {(Object.keys(FORMAS) as Forma[]).map((f) => <button key={f} type="button" aria-pressed={forma === f} onClick={() => setForma(f)}>{FORMAS[f]}</button>)}
            </div>
            {(forma === 'credito' || forma === 'debito') && (
              <div className="fin__chips" role="group" aria-label="Cartão">
                {cartoes().map((c) => <button key={c.id} type="button" aria-pressed={cartao === c.id} onClick={() => setCartao(cartao === c.id ? undefined : c.id)}><i style={{ background: c.dados.cor }} aria-hidden />{c.dados.nome}</button>)}
              </div>
            )}
            <div className="fin__chips" role="group" aria-label="Área">
              {areas().map((a) => <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(area === a.id ? undefined : a.id)}>{a.dados.nome}</button>)}
              <SeletorArea soCriar mudar={setArea} />
            </div>
          </>
        )}
        <Botao type="submit" disabled={!pronto}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={encerrar}>Encerrar</button>}
      </form>
    </Janela>
  );
}
