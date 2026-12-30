import { useState, type FormEvent } from 'react';
import { apagarGasto, areas, cartoes, lembrarLoja, repetirNasCompras, salvarGasto } from '../../data/financas';
import { mesDaCobranca } from '../../data/faturaBB';
import { escreverValor, FORMAS, lerValor, type Forma, type Gasto } from '../../data/financasModelo';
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

export function FormGasto({ id, gasto, noCartao, aoFechar }: { id?: string; gasto?: Gasto; noCartao?: string; aoFechar: () => void }) {
  const meus = cartoes();
  const [valor, setValor] = useState(gasto ? (gasto.valor / 100).toFixed(2).replace('.', ',') : '');
  const [forma, setForma] = useState<Forma>(gasto?.forma ?? (noCartao ? 'credito' : ultimo().forma) ?? 'credito');
  const [cartao, setCartao] = useState(gasto ? gasto.cartao : noCartao ?? ultimo().cartao);
  const [area, setArea] = useState(gasto?.area);
  const [pessoa, setPessoa] = useState(gasto?.pessoa);
  const [parcelas, setParcelas] = useState(gasto?.parcelas ?? 1);
  const [data, setData] = useState(gasto?.data ?? dataLocal());
  const [descricao, setDescricao] = useState(gasto?.descricao ?? '');
  const [icone, setIcone] = useState(gasto?.icone);
  const [repetir, setRepetir] = useState(true);
  const centavos = lerValor(valor);
  // Pix também sai de uma conta.
  const comCartao = forma !== 'dinheiro';
  const pessoas = todasPessoas();
  const iconeAtual = icone ?? sugerirIcone(descricao) ?? areas().find((a) => a.id === area)?.dados.icone ?? 'carteira';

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
    const banco = meus.find((c) => c.id === cartao)?.dados;
    // Se a compra não mudou de dia nem de cartão, continua na fatura em que já estava.
    const mesmaCobranca = gasto && gasto.data === dia && gasto.cartao === cartao && gasto.forma === forma;
    const cobranca = mesmaCobranca ? gasto.fatura : forma === 'credito' && banco?.fecha && banco.vence ? mesDaCobranca(dia, banco.fecha, banco.vence) : undefined;
    if (gasto?.origem) {
      const escolhido = { nome: descricao.trim() || undefined, icone, area, pessoa };
      void lembrarLoja(gasto.origem, escolhido);
      if (repetir) repetirNasCompras(gasto.origem, id ?? '', escolhido);
    }
    void salvarGasto(id ?? crypto.randomUUID(), {
      ...gasto,
      icone,
      fatura: cobranca,
      ...(gasto && parcelas !== (gasto.parcelas ?? 1) && { parcelaInicial: undefined, totalParcelas: undefined }),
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

        <div className="fin__chips" role="group" aria-label="Forma de pagar">
          {(Object.keys(FORMAS) as Forma[]).map((f) => <button key={f} type="button" aria-pressed={forma === f} onClick={() => setForma(f)}>{FORMAS[f]}</button>)}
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

        <div className="fin__chips" role="group" aria-label="Área">
          {areas().map((a) => (
            <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(area === a.id ? undefined : a.id)}>
              <Icone nome={a.dados.icone} tamanho={16} cor={a.dados.cor} />{a.dados.nome}
            </button>
          ))}
          <SeletorArea soCriar mudar={setArea} />
        </div>

        {pessoas.length > 0 && (
          <div>
            <span className="fin__rotulo">{pessoa ? 'Quem gastou' : 'Quem gastou: eu (toque se foi outra pessoa)'}</span>
            <Faces pessoas={pessoas} marcadas={pessoa ? [pessoa] : []} tocar={(p) => setPessoa(p === pessoa ? undefined : p)} />
          </div>
        )}

        {forma === 'credito' && (
          <div className="gasto__parcelas">
            <span className="fin__rotulo">Parcelas</span>
            <button type="button" aria-label="Menos uma parcela" onClick={() => setParcelas(Math.max(1, parcelas - 1))}>−</button>
            <output>{parcelas}×</output>
            <button type="button" aria-label="Mais uma parcela" onClick={() => setParcelas(Math.min(48, parcelas + 1))}>+</button>
            {parcelas > 1 && centavos > 0 && <small>cerca de {escreverValor(Math.floor(centavos / parcelas))} por mês</small>}
          </div>
        )}

        <FotoOuIcone valor={iconeAtual} mudar={setIcone} />
        <div className="gasto__nome">
          <input className="gasto__texto" value={descricao} maxLength={60} placeholder="O que foi? (opcional)" aria-label="Descrição" onChange={(e) => setDescricao(e.target.value)} />
        </div>
        {gasto?.origem && (
          <>
            <p className="fin__nota">Na fatura: {gasto.origem}</p>
            <label className="gasto__linha"><input type="checkbox" checked={repetir} onChange={(e) => setRepetir(e.target.checked)} /> Usar nome, ícone e área nas outras compras desta loja</label>
          </>
        )}
        <CampoData value={data} onChange={setData} />

        <Botao type="submit" disabled={!centavos}>Salvar</Botao>
        {id && <button type="button" className="fin__apagar" onClick={() => { if (window.confirm('Apagar este gasto?')) { void apagarGasto(id); aoFechar(); } }}>Apagar gasto</button>}
      </form>
    </Janela>
  );
}
