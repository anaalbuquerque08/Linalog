// A lista do que veio na fatura, para ajustar linha por linha antes de salvar.
import { useState } from 'react';
import { areas, cartoes, fatura, gastos, lembrarLoja, lojaLembrada, recorrentes, salvarCartao, salvarFatura, salvarGasto } from '../../data/financas';
import { areaDaLoja, chaveDaLoja, type FaturaLida } from '../../data/faturaBB';
import { escreverValor, fixosPagos, lancamentosDoMes } from '../../data/financasModelo';
import { Botao } from '../Botao/Botao';
import { Janela } from '../Jogos/Janela';
import { Icone } from '../Icone/Icone';
import { sugerirIcone } from '../Icone/catalogo';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';
import { todasPessoas } from '../Pessoas/Pessoas';
import '../Jogos/Jogos.css';


interface Props {
  cartao: string;
  lida: FaturaLida & { vence: string };
  arquivo?: { nome: string; dados: string };
  aoFechar: () => void;
  aoSalvar: (mes: string) => void;
}

function montar(cartao: string, lida: Props['lida']) {
  const mes = lida.vence.slice(0, 7);
  const anotados = gastos();
  const noMes = [...lancamentosDoMes(anotados, mes), ...fixosPagos(recorrentes(), mes, anotados)].filter((l) => l.cartao === cartao);
  const usados = new Set<string>();
  const listaAreas = areas();
  const dono = cartoes().find((c) => c.id === cartao)?.dados.usadoPor;

  return lida.itens.map((item) => {
    const antes = lojaLembrada(item.origem);
    // O que já está anotado: mesmo valor no mês da fatura, ou mesma compra pela data.
    const igual = noMes.find((l) => !usados.has(l.id) && l.noMes === item.valor)
      ?? anotados.find((g) => !usados.has(g.id) && g.dados.cartao === cartao && g.dados.data === item.data && g.dados.valor === item.valor);
    if (igual && !item.estornada) usados.add(igual.id);
    const area = antes?.area ?? areaDaLoja(item.origem, listaAreas);
    return {
      ...item,
      incluir: !item.estornada && !igual,
      jaAnotado: Boolean(igual) && !item.estornada,
      nome: antes?.nome ?? item.nome,
      icone: antes?.icone ?? sugerirIcone(item.origem),
      lembrada: Boolean(antes),
      area: area ?? '',
      pessoa: antes?.pessoa ?? dono ?? '',
    };
  });
}

export function ConferirFatura({ cartao, lida, arquivo, aoFechar, aoSalvar }: Props) {
  const [linhas, setLinhas] = useState(() => montar(cartao, lida));
  const listaAreas = areas();
  const pessoas = todasPessoas();
  const mes = lida.vence.slice(0, 7);
  const [escolhendo, setEscolhendo] = useState<number>();
  const mudar = (n: number, m: Partial<(typeof linhas)[number]>) => {
    // Nome, ícone, área e pessoa valem para as linhas da mesma loja.
    const loja = chaveDaLoja(linhas[n].origem);
    const junto = !('incluir' in m);
    setLinhas(linhas.map((l, k) => (k === n || (junto && chaveDaLoja(l.origem) === loja) ? { ...l, ...m } : l)));
  };
  const marcadas = linhas.filter((l) => l.incluir);
  const soma = marcadas.reduce((t, l) => t + l.valor, 0);

  const salvar = () => {
    for (const l of marcadas) {
      void lembrarLoja(l.origem, { nome: l.nome.trim() || undefined, icone: l.icone, area: l.area || undefined, pessoa: l.pessoa || undefined });
      // Numa compra parcelada, guarda o que ainda falta, contando esta.
      const faltam = l.parcela ? l.parcela.de - l.parcela.numero + 1 : 1;
      void salvarGasto(crypto.randomUUID(), {
        valor: l.valor * faltam, data: l.data, forma: 'credito', cartao, fatura: mes, origem: l.origem,
        area: l.area || undefined, pessoa: l.pessoa || undefined, descricao: l.nome.trim() || undefined, icone: l.icone,
        ...(faltam > 1 && { parcelas: faltam }),
        ...(l.parcela && { parcelaInicial: l.parcela.numero, totalParcelas: l.parcela.de }),
      });
    }
    void salvarFatura(cartao, mes, { ...fatura(cartao, mes), valor: lida.total, vence: lida.vence, ...(arquivo && { arquivo }) });
    // Com o dia de fechar e de vencer, o que for anotado à mão cai na fatura certa.
    const dados = cartoes().find((c) => c.id === cartao)?.dados;
    if (dados && lida.proximoFechamento) void salvarCartao(cartao, { ...dados, fecha: lida.proximoFechamento, vence: Number(lida.vence.slice(8)) });
    aoSalvar(mes);
    aoFechar();
  };

  const nomeDoMes = new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long' });

  return (
    <Janela titulo={`Fatura de ${nomeDoMes}`} aoFechar={aoFechar}>
      <div className="gasto">
        <p className="fin__nota">{lida.total !== undefined && `Total do banco: ${escreverValor(lida.total)}. `}Confira, ajuste e desmarque o que não quiser.</p>
        <ul className="conferir">
          {linhas.map((l, n) => {
            const area = listaAreas.find((a) => a.id === l.area)?.dados;
            const icone = l.icone ?? area?.icone ?? 'cartao';
            return (
            <li key={n} className={l.incluir ? '' : 'conferir--fora'}>
              <button type="button" className="fin__icone-botao" aria-expanded={escolhendo === n} aria-label={`Ícone de ${l.nome}`} onClick={() => setEscolhendo(escolhendo === n ? undefined : n)}><Icone nome={icone} cor={area?.cor} /></button>
              <input type="checkbox" checked={l.incluir} aria-label={`Incluir ${l.nome}`} onChange={(e) => mudar(n, { incluir: e.target.checked })} />
              <input className="gasto__texto" value={l.nome} aria-label="Nome da compra" onChange={(e) => mudar(n, { nome: e.target.value })} />
              <b>{escreverValor(l.valor)}</b>
              <small>
                {new Date(`${l.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
                {l.parcela && ` · parcela ${l.parcela.numero} de ${l.parcela.de}`}
                {l.jaAnotado && ' · já anotado'}
                {l.estornada && ' · estornada'}
                {l.lembrada && ' · como da última vez'}
              </small>
              <select value={l.area} aria-label={`Área de ${l.nome}`} onChange={(e) => mudar(n, { area: e.target.value })}>
                <option value="">Sem área</option>
                {listaAreas.map((a) => <option key={a.id} value={a.id}>{a.dados.nome}</option>)}
              </select>
              <select value={l.pessoa} aria-label={`Quem gastou em ${l.nome}`} onChange={(e) => mudar(n, { pessoa: e.target.value })}>
                <option value="">Eu</option>
                {pessoas.map((p) => <option key={p.id} value={p.id}>{p.dados.nome}</option>)}
              </select>
              {escolhendo === n && <SeletorIcone valor={icone} aoEscolher={(i) => { mudar(n, { icone: i }); setEscolhendo(undefined); }} />}
            </li>
            );
          })}
        </ul>
        <Botao onClick={salvar}>{marcadas.length ? `Salvar ${marcadas.length} ${marcadas.length === 1 ? 'compra' : 'compras'} · ${escreverValor(soma)}` : 'Nada novo: só guardar a fatura'}</Botao>
      </div>
    </Janela>
  );
}
