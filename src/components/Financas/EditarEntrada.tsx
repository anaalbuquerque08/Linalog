// Mexer em qualquer entrada do mês: nome, valor, data, o que ela é, ou tirar.
import { useState, type FormEvent } from 'react';
import { apagarEntrada, apagarRecorrente, entradas, recorrentes, salvarEntrada, salvarRecorrente, salvarRepasse } from '../../data/financas';
import { escreverValor, fixarPassado, lerValor, type Receita } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { CampoData } from '../CampoData/CampoData';
import { Janela } from '../Jogos/Janela';
import { FotoOuIcone } from './FotoOuIcone';
import { SeletorArea } from './SeletorArea';
import '../Jogos/Jogos.css';

type Tipo = Receita['tipo'] | 'repasse';
const TIPOS: [Tipo, string][] = [['diaria', 'Diária'], ['invoice', 'Salário em dólar'], ['extra', 'Extra'], ['repasse', 'Não é meu: dinheiro de outra pessoa']];

export function EditarEntrada({ receita, mes, aoFechar }: { receita: Receita; mes: string; aoFechar: () => void }) {
  const fixa = recorrentes().find((r) => r.id === receita.id);
  const solta = entradas().find((e) => e.id === receita.id)?.dados;
  const [nome, setNome] = useState(receita.nome);
  const [valor, setValor] = useState(escreverValor(receita.valor));
  const [data, setData] = useState(receita.data);
  const [tipo, setTipo] = useState<Tipo>(solta?.tipo ?? receita.tipo);
  const [sempre, setSempre] = useState(false);
  const centavos = lerValor(valor);
  const [icone, setIcone] = useState(receita.icone ?? 'dinheiro');
  const [area, setArea] = useState(receita.area);

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!centavos) return;
    const rotulo = nome.trim() || receita.nome;
    if (fixa) {
      const r = fixa.dados;
      const base = sempre ? { valor: centavos, pagos: fixarPassado(r, dataLocal()) } : { valor: r.valor, pagos: { ...r.pagos } };
      void salvarRecorrente(fixa.id, { ...r, nome: rotulo, icone, area, dia: Number(data.slice(8)), valor: base.valor, pagos: { ...base.pagos, [mes]: centavos } });
    } else if (tipo === 'repasse') {
      void salvarRepasse(crypto.randomUUID(), { data, valor: centavos, nome: rotulo });
      void apagarEntrada(receita.id);
    } else if (tipo !== 'fixa' && tipo !== 'mandinga') {
      const invoice = tipo === 'invoice';
      // Diária que muda de dia ganha outro registro: o antigo leva a data no código.
      const novoId = receita.tipo === 'diaria' && (tipo !== 'diaria' || data !== receita.data);
      if (novoId) void apagarEntrada(receita.id);
      void salvarEntrada(novoId ? crypto.randomUUID() : receita.id, { ...solta, tipo, icone, area, nome: rotulo, valor: centavos, data: invoice ? solta?.data ?? data : data, recebidoEm: invoice ? data : undefined });
    }
    aoFechar();
  };

  const tirar = () => {
    if (!window.confirm(`Tirar "${receita.nome}" das entradas deste mês?`)) return;
    if (fixa) void salvarRecorrente(fixa.id, { ...fixa.dados, pagos: { ...fixa.dados.pagos, [mes]: 0 } });
    // Uma invoice com itens continua existindo, só volta a ficar a receber.
    else if (solta?.itens?.length) void salvarEntrada(receita.id, { ...solta, valor: undefined, recebidoEm: undefined });
    else void apagarEntrada(receita.id);
    aoFechar();
  };

  const nuncaMais = () => {
    if (!fixa || !window.confirm(`Apagar "${fixa.dados.nome}" de todos os meses?`)) return;
    void apagarRecorrente(fixa.id);
    aoFechar();
  };

  return (
    <Janela titulo="Editar entrada" aoFechar={aoFechar}>
      <form className="gasto" onSubmit={guardar}>
        <FotoOuIcone valor={icone} mudar={setIcone} />
        <label className="campo-linha">Nome<input className="gasto__texto" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} /></label>
        <label className="campo-linha">Valor em reais<input className="gasto__texto" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} /></label>
        <div className="campo-linha">{fixa ? 'Dia em que cai (vale para todo mês)' : 'Dia em que entrou'}<CampoData value={data} onChange={setData} /></div>
        <div className="campo-linha">Área<SeletorArea valor={area} mudar={setArea} /></div>
        {!fixa && (
          <label className="campo-linha">O que é
            <select className="gasto__texto" value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)}>
              {TIPOS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
            </select>
          </label>
        )}
        {fixa && <label className="gasto__linha"><input type="checkbox" checked={sempre} onChange={(e) => setSempre(e.target.checked)} /> Usar este valor também nos próximos meses</label>}
        <Botao type="submit" disabled={!centavos}>Salvar</Botao>
        <button type="button" className="fin__apagar" onClick={tirar}>Tirar deste mês</button>
        {fixa && <button type="button" className="fin__apagar" onClick={nuncaMais}>Apagar de todos os meses</button>}
      </form>
    </Janela>
  );
}
