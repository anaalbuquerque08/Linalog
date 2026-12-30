import { Banknote, CreditCard, FastForward, Landmark, QrCode, Repeat } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { apagarGasto, areas, cartoes, dinheiro, lembrarLoja, repetirNasCompras, salvarGasto, recorrentes, salvarRecorrente } from '../../data/financas';
import { areaDaLoja, mesDaCobranca } from '../../data/faturaBB';
import { chaveDeCobranca, EMPRESAS, escreverValor, FORMAS, lerValor, parcelas as parcelasDe, somarMeses, type Empresa, type Forma, type Gasto } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { FotoOuIcone } from './FotoOuIcone';
import { SeletorArea } from './SeletorArea';
import { Janela } from '../Jogos/Janela';
import { Faces, todasPessoas } from '../Pessoas/Pessoas';
import '../Jogos/Jogos.css';

// O último jeito de pagar volta marcado, para anotar em poucos toques.
const ULTIMO = 'linalog-gasto';
const ultimo = (): { forma?: Forma; cartao?: string } => {
  try {
    return JSON.parse(localStorage.getItem(ULTIMO) ?? '{}');
  } catch {
    return {};
  }
};

const DESENHOS = { credito: CreditCard, debito: Landmark, pix: QrCode, dinheiro: Banknote };
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

export function FormGasto({ id, gasto, noCartao, aoFechar }: { id?: string; gasto?: Gasto; noCartao?: string; aoFechar: () => void }) {
  const meus = cartoes();
  const listaAreas = areas();
  const [valor, setValor] = useState(gasto ? (gasto.valor / 100).toFixed(2).replace('.', ',') : '');
  const [forma, setForma] = useState<Forma>(gasto?.forma ?? (noCartao ? 'credito' : ultimo().forma) ?? 'credito');
  const [cartao, setCartao] = useState(gasto ? gasto.cartao : noCartao ?? ultimo().cartao);
  // `null` é "ainda não escolhi": aí vale o que o nome sugerir.
  const [escolhida, setArea] = useState<string | undefined | null>(gasto ? gasto.area : null);
  const [pessoa, setPessoa] = useState(gasto?.pessoa);
  const [empresa, setEmpresa] = useState(gasto?.empresa);
  const [reembolsado, setReembolsado] = useState(gasto?.reembolsado);
  const [parcelas, setParcelas] = useState(gasto?.parcelas ?? 1);
  const [antecipadas, setAntecipadas] = useState(gasto?.antecipadas);
  const [data, setData] = useState(gasto?.data ?? dataLocal());
  const [descricao, setDescricao] = useState(gasto?.descricao ?? '');
  const [icone, setIcone] = useState(gasto?.icone);
  const [repetir, setRepetir] = useState(true);
  const centavos = lerValor(valor);
  // Pix também sai de uma conta.
  const comCartao = forma !== 'dinheiro';
  const pessoas = todasPessoas();
  const area = escolhida === null ? areaDaLoja(descricao, listaAreas) : escolhida;
  const iconeAtual = icone ?? sugerirIcone(descricao) ?? listaAreas.find((a) => a.id === area)?.dados.icone ?? 'carteira';

  const banco = meus.find((c) => c.id === cartao)?.dados;
  const cobrancaDe = (dia: string) => (forma === 'credito' && banco?.fecha && banco.vence ? mesDaCobranca(dia, banco.fecha, banco.vence) : undefined);
  const faturaAtual = cobrancaDe(dataLocal()) ?? dataLocal().slice(0, 7);
  const [destino, setDestino] = useState(faturaAtual);
  // Só dá para antecipar o que já está gravado e não mudou de tamanho.
  const fila = gasto && gasto.forma === 'credito' && forma === 'credito' && parcelas === (gasto.parcelas ?? 1) && parcelas > 1
    ? parcelasDe({ ...gasto, antecipadas })
    : [];

  const antecipar = (posicao: number, mes?: string) => {
    const novas = { ...antecipadas };
    if (mes) novas[posicao] = mes;
    else delete novas[posicao];
    setAntecipadas(Object.keys(novas).length ? novas : undefined);
  };

  const nomeDaCobranca = descricao.trim() || gasto?.origem || '';
  const chave = chaveDeCobranca(nomeDaCobranca);
  const jaAssina = recorrentes().some((r) => r.dados.tipo === 'assinatura' && !r.dados.ate && chaveDeCobranca(r.dados.nome) === chave);
  const assinar = () => {
    const hoje = dataLocal().slice(0, 7);
    const doGasto = gasto?.fatura ?? data.slice(0, 7);
    void salvarRecorrente(crypto.randomUUID(), {
      tipo: 'assinatura', nome: nomeDaCobranca.slice(0, 40), valor: centavos, dia: Number(data.slice(8)),
      // Não inventa cobranças nos meses que já passaram.
      desde: doGasto > hoje ? doGasto : hoje,
      forma, cartao: comCartao ? cartao : undefined, area, icone: iconeAtual, automatica: true, chave,
    });
  };

  const escolherCartao = (novo: string) => {
    setCartao(novo === cartao ? undefined : novo);
    // Um cartão que outra pessoa usa já vem com ela marcada.
    const dono = meus.find((c) => c.id === novo)?.dados.usadoPor;
    if (dono) setPessoa(dono);
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos) return;
    localStorage.setItem(ULTIMO, JSON.stringify({ forma, cartao }));
    const dia = data || dataLocal();
    // Se a compra não mudou de dia nem de cartão, continua na fatura em que já estava.
    const mesmaCobranca = gasto && gasto.data === dia && gasto.cartao === cartao && gasto.forma === forma;
    const cobranca = mesmaCobranca ? gasto.fatura : cobrancaDe(dia);
    if (gasto?.origem) {
      const loja = { nome: descricao.trim() || undefined, icone, area, pessoa };
      void lembrarLoja(gasto.origem, loja);
      if (repetir) repetirNasCompras(gasto.origem, id ?? '', loja);
    }
    const mudouParcelas = gasto && parcelas !== (gasto.parcelas ?? 1);
    void salvarGasto(id ?? crypto.randomUUID(), {
      ...gasto,
      icone,
      fatura: cobranca,
      ...(mudouParcelas && { parcelaInicial: undefined, totalParcelas: undefined }),
      antecipadas: fila.length ? antecipadas : undefined,
      empresa, reembolsado: empresa ? reembolsado : undefined,
      valor: centavos, data: dia, forma,
      cartao: comCartao ? cartao : undefined, area, pessoa,
      descricao: descricao.trim() || undefined,
      parcelas: forma === 'credito' && parcelas > 1 ? parcelas : undefined,
    });
    aoFechar();
  };

  return (
    <Janela titulo={id ? 'Editar gasto' : 'Anotar gasto'} aoFechar={aoFechar}>
      <form className="gasto" onSubmit={guardar}>
        <input className="gasto__valor" inputMode="decimal" ref={(campo) => { if (!id) campo?.setAttribute('autofocus', ''); }} placeholder="0,00" aria-label="Valor em reais" value={valor} onChange={(e) => setValor(e.target.value)} />

        <section className="gasto__bloco">
          <span className="fin__rotulo">No que gastei</span>
          <input className="gasto__texto" value={descricao} maxLength={60} placeholder="Ex.: unha, teclado, iFood" aria-label="Descrição" onChange={(e) => setDescricao(e.target.value)} />
          <div className="gasto__areas" role="group" aria-label="Área">
            {listaAreas.map((a) => (
              <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(area === a.id ? undefined : a.id)}>
                <Icone nome={a.dados.icone} tamanho={20} cor={a.dados.cor} /><span>{a.dados.nome}</span>
              </button>
            ))}
          </div>
          <div className="fin__chips"><SeletorArea soCriar mudar={setArea} /></div>
          <FotoOuIcone valor={iconeAtual} mudar={setIcone} />
        </section>

        <section className="gasto__bloco">
          <span className="fin__rotulo">Como paguei</span>
          <div className="gasto__formas" role="group" aria-label="Forma de pagar">
            {(Object.keys(FORMAS) as Forma[]).map((f) => {
              const Desenho = DESENHOS[f];
              return <button key={f} type="button" aria-pressed={forma === f} onClick={() => setForma(f)}><Desenho size={20} aria-hidden />{FORMAS[f]}</button>;
            })}
          </div>

          {comCartao && meus.length > 0 && (
            <div className="fin__chips" role="group" aria-label="Cartão">
              {meus.map((c) => (
                <button key={c.id} type="button" aria-pressed={cartao === c.id} onClick={() => escolherCartao(c.id)}>
                  {c.dados.imagem ? <img src={c.dados.imagem} alt="" /> : <i style={{ background: c.dados.cor }} aria-hidden />}{c.dados.nome}
                </button>
              ))}
            </div>
          )}

          {forma === 'credito' && (
            <div className="gasto__parcelas">
              <span>Em quantas vezes</span>
              <button type="button" aria-label="Menos uma parcela" onClick={() => setParcelas(Math.max(1, parcelas - 1))}>−</button>
              <output>{parcelas}×</output>
              <button type="button" aria-label="Mais uma parcela" onClick={() => setParcelas(Math.min(48, parcelas + 1))}>+</button>
              {parcelas > 1 && centavos > 0 && <small>cerca de {escreverValor(Math.floor(centavos / parcelas))} por mês</small>}
            </div>
          )}

          <CampoData value={data} onChange={setData} />
        </section>

        {fila.length > 0 && (
          <section className="gasto__bloco">
            <span className="fin__rotulo">Antecipar parcela</span>
            <label className="gasto__linha">Trazer para
              <select className="gasto__texto" value={destino} onChange={(e) => setDestino(e.target.value)}>
                {[...new Set([dataLocal().slice(0, 7), faturaAtual, somarMeses(faturaAtual, 1)])].map((m) => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
              </select>
            </label>
            <ul className="antecipar">
              {fila.filter((p) => p.antecipada || p.mes > destino).map((p) => (
                <li key={p.posicao}>
                  <span><strong>{p.numero}/{p.de}</strong> · {dinheiro(p.valor)}<small>{p.antecipada ? <><FastForward size={11} aria-hidden /> Antecipada para {nomeDoMes(p.mes)}</> : nomeDoMes(p.mes)}</small></span>
                  <button type="button" onClick={() => antecipar(p.posicao, p.antecipada ? undefined : destino)}>{p.antecipada ? 'Desfazer' : 'Antecipar'}</button>
                </li>
              ))}
            </ul>
            <p className="fin__nota">Vale depois de salvar.</p>
          </section>
        )}

        {id && chave && (
          <section className="gasto__bloco">
            <span className="fin__rotulo">Se repete todo mês?</span>
            <div className="fin__chips">
              <button type="button" disabled={jaAssina || !centavos} onClick={assinar}><Repeat size={16} aria-hidden /> {jaAssina ? 'Está em Assinaturas' : 'Mandar para Assinaturas'}</button>
            </div>
            {jaAssina && <p className="fin__nota">Veja em Saídas, na aba Fixos e assinaturas.</p>}
          </section>
        )}

        <section className="gasto__bloco">
          <span className="fin__rotulo">Foi gasto da empresa?</span>
          <div className="fin__chips" role="group" aria-label="Gasto da empresa">
            <button type="button" aria-pressed={!empresa} onClick={() => setEmpresa(undefined)}>Não, é meu</button>
            {(Object.keys(EMPRESAS) as Empresa[]).map((e) => <button key={e} type="button" aria-pressed={empresa === e} onClick={() => setEmpresa(e)}>{EMPRESAS[e]}</button>)}
          </div>
          {empresa && (
            <label className="gasto__linha"><input type="checkbox" checked={!!reembolsado} onChange={(e) => setReembolsado(e.target.checked ? dataLocal() : undefined)} /> Já me reembolsaram</label>
          )}
        </section>

        {pessoas.length > 0 && (
          <section className="gasto__bloco">
            <span className="fin__rotulo">{pessoa ? 'Quem gastou' : 'Quem gastou: eu (toque se foi outra pessoa)'}</span>
            <Faces pessoas={pessoas} marcadas={pessoa ? [pessoa] : []} tocar={(p) => setPessoa(p === pessoa ? undefined : p)} />
          </section>
        )}

        {gasto?.origem && (
          <>
            <p className="fin__nota">Na fatura: {gasto.origem}</p>
            <label className="gasto__linha"><input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} /> Usar nome, ícone e área nas outras compras desta loja</label>
          </>
        )}

        <Botao type="submit" disabled={!centavos}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={() => { if (window.confirm('Apagar este gasto?')) { void apagarGasto(id); aoFechar(); } }}>Apagar gasto</button>}
      </form>
    </Janela>
  );
}
