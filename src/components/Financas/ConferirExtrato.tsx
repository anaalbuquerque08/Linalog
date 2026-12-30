// O extrato agrupado por pessoa ou loja: cada grupo se classifica uma vez só, e o app lembra.
import { useState } from 'react';
import { salvar } from '../../data/armazem';
import { areas } from '../../data/financas';
import { CLASSES_DE_ENTRADA, CLASSES_DE_SAIDA, type Classe, type Movimento } from '../../data/extratoNubank';
import { escreverValor } from '../../data/financasModelo';
import { Botao } from '../Botao/Botao';
import { Icone } from '../Icone/Icone';
import { Janela } from '../Jogos/Janela';
import { todasPessoas } from '../Pessoas/Pessoas';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';
import { montar, salvarExtrato, type Grupo } from './importarExtrato';
import '../Jogos/Jogos.css';

const total = (g: Grupo) => g.itens.reduce((t, i) => t + i.valor, 0);
const dia = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;

export function ConferirExtrato({ cartao, movimentos, aoFechar, aoSalvar }: { cartao: string; movimentos: Movimento[]; aoFechar: () => void; aoSalvar: (mes: string) => void }) {
  const [grupos, setGrupos] = useState(() => montar(movimentos));
  const [escolhendo, setEscolhendo] = useState<string>();
  const listaAreas = areas();
  const pessoas = todasPessoas();
  const mudar = (chave: string, m: Partial<Grupo>) => setGrupos((atual) => atual.map((g) => (g.chave === chave ? { ...g, ...m } : g)));
  const novos = grupos.filter((g) => g.itens.length);
  const soma = (classes: Classe[], entrada?: boolean) => novos.filter((g) => g.incluir && classes.includes(g.classe) && (entrada === undefined || g.entrada === entrada)).reduce((t, g) => t + total(g), 0);
  const quantos = novos.filter((g) => g.incluir).reduce((t, g) => t + g.itens.length, 0);
  const repetidos = grupos.reduce((t, g) => t + g.repetidos, 0);

  const criarPessoa = async (chave: string, nome: string) => {
    const id = crypto.randomUUID();
    await salvar('pessoas', id, { nome: nome.split(' ')[0] });
    mudar(chave, { pessoa: id });
  };

  const guardar = () => {
    salvarExtrato(cartao, novos);
    aoSalvar(movimentos.map((m) => m.data.slice(0, 7)).sort().at(-1)!);
    aoFechar();
  };

  const linha = (g: Grupo) => {
    const area = listaAreas.find((a) => a.id === g.area)?.dados;
    const icone = g.icone ?? area?.icone ?? (g.entrada ? 'dinheiro' : 'carteira');
    const gasto = g.classe === 'gasto' || g.classe === 'fixo';
    return (
      <li key={g.chave} className={g.incluir ? '' : 'conferir--fora'}>
        <button type="button" className="fin__icone-botao" aria-expanded={escolhendo === g.chave} aria-label={`Ícone de ${g.nome}`} onClick={() => setEscolhendo(escolhendo === g.chave ? undefined : g.chave)}><Icone nome={icone} cor={area?.cor} /></button>
        <input className="gasto__texto" value={g.nome} aria-label="Nome" onChange={(e) => mudar(g.chave, { nome: e.target.value })} />
        <input type="checkbox" checked={g.incluir} aria-label={`Incluir ${g.nome}`} onChange={(e) => mudar(g.chave, { incluir: e.target.checked })} />
        <b>{g.entrada ? '+ ' : '− '}{escreverValor(total(g))}</b>
        <small>{g.itens.length > 1 ? `${g.itens.length}×: ` : ''}{g.itens.map((i) => dia(i.data)).join(', ')}{g.lembrada && ' · como da última vez'}</small>
        <select value={g.classe} aria-label={`O que é ${g.nome}`} onChange={(e) => mudar(g.chave, { classe: e.target.value as Classe })}>
          {(g.entrada ? CLASSES_DE_ENTRADA : CLASSES_DE_SAIDA).map(([v, r]) => <option key={v} value={v}>{r}</option>)}
        </select>
        {gasto && (
          <select value={g.area ?? ''} aria-label={`Área de ${g.nome}`} onChange={(e) => mudar(g.chave, { area: e.target.value || undefined })}>
            <option value="">Sem área</option>
            {listaAreas.map((a) => <option key={a.id} value={a.id}>{a.dados.nome}</option>)}
          </select>
        )}
        {(g.classe === 'gasto' || g.classe === 'repasse') && (
          <select value={g.pessoa ?? ''} aria-label={`De quem é ${g.nome}`} onChange={(e) => (e.target.value === 'nova' ? void criarPessoa(g.chave, g.itens[0].nome) : mudar(g.chave, { pessoa: e.target.value || undefined }))}>
            <option value="">{g.classe === 'repasse' ? 'De quem?' : 'Eu gastei'}</option>
            {pessoas.map((p) => <option key={p.id} value={p.id}>{p.dados.nome}</option>)}
            <option value="nova">+ Criar “{g.itens[0].nome.split(' ')[0]}”</option>
          </select>
        )}
        {escolhendo === g.chave && <SeletorIcone valor={icone} aoEscolher={(i) => { mudar(g.chave, { icone: i }); setEscolhendo(undefined); }} />}
      </li>
    );
  };

  const meus = novos.filter((g) => g.classe === 'meu');
  return (
    <Janela titulo="Extrato do Nubank" aoFechar={aoFechar}>
      <div className="gasto">
        <ul className="extrato__resumo">
          <li><small>Entrou de verdade</small><b>{escreverValor(soma(['diaria', 'salario', 'invoice', 'extra']))}</b></li>
          <li><small>Gastos seus</small><b>{escreverValor(soma(['gasto', 'fixo']))}</b></li>
          <li><small>Repasse recebido</small><b>{escreverValor(soma(['repasse'], true))}</b></li>
          <li><small>Repasse enviado</small><b>{escreverValor(soma(['repasse'], false))}</b></li>
          <li><small>Guardou</small><b>{escreverValor(soma(['guardar'], false))}</b></li>
          <li><small>Tirou do guardado</small><b>{escreverValor(soma(['guardar'], true))}</b></li>
        </ul>
        <p className="fin__nota">Escolha o que é cada um. Vale para os próximos extratos.{repetidos > 0 && ` ${repetidos} já estavam anotados e ficaram de fora.`}</p>
        <ul className="conferir extrato">{novos.filter((g) => g.classe !== 'meu').map(linha)}</ul>
        {meus.length > 0 && (
          <details className="extrato__meus">
            <summary>Não contados: seu dinheiro indo e voltando ({meus.length})</summary>
            <ul className="conferir extrato">{meus.map(linha)}</ul>
          </details>
        )}
        <Botao onClick={guardar}>{quantos ? `Salvar ${quantos} movimentações` : 'Nada novo para salvar'}</Botao>
      </div>
    </Janela>
  );
}
