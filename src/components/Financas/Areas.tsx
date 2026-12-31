// As áreas em cartões: quanto saiu em cada uma, e tudo dela editável num toque.
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { areas, dinheiro, gastos, recorrentes, salvarArea, ajustes } from '../../data/financas';
import { escreverValor, fixosPagos, ehMeu, lancamentosDoMes, somar, type Lancamento } from '../../data/financasModelo';
import { Cartao } from '../Cartao/Cartao';
import { Icone } from '../Icone/Icone';
import { Janela } from '../Jogos/Janela';
import { SeletorCor } from '../SeletorCor/SeletorCor';
import { CampoValor } from './CampoValor';
import { FotoOuIcone } from './FotoOuIcone';
import '../Jogos/Jogos.css';

const CORES = ['#3b7a8c', '#c4704f', '#7a5aa8', '#6f8f4a', '#c99a3b', '#b84a62', '#4a6a8a', '#8a6b4a'];

export function Areas({ mes, editar }: { mes: string; editar: (id: string) => void }) {
  const [aberta, setAberta] = useState<string>();
  const lista = areas();
  const meus = [...lancamentosDoMes(gastos(), mes).filter(ehMeu), ...fixosPagos(recorrentes(), mes, gastos())];
  const daArea = (id: string) => meus.filter((l) => (id ? l.area === id : !lista.some((a) => a.id === l.area)));
  const soltos = daArea('');
  const escolhida = lista.find((a) => a.id === aberta);

  const nova = () => {
    const id = crypto.randomUUID();
    void salvarArea(id, { nome: 'Nova área', cor: CORES[lista.length % CORES.length], icone: 'estrela' });
    setAberta(id);
  };

  return (
    <>
      <div className="areas">
        {lista.map(({ id, dados }) => {
          const total = somar(daArea(id));
          return (
            <button key={id} type="button" className="area" style={{ '--area': dados.cor } as React.CSSProperties} onClick={() => setAberta(id)}>
              <span className="area__icone"><Icone nome={dados.icone} tamanho={dados.icone.startsWith('data:') ? 48 : 26} /></span>
              <span className="area__nome">{dados.nome}</span>
              <strong>{dinheiro(total)}</strong>
              <small>{dados.teto && !ajustes().ocultar ? `de ${escreverValor(dados.teto)}` : `${daArea(id).length} no mês`}</small>
              {dados.teto ? <span className="barra"><i style={{ width: `${Math.min(100, (total / dados.teto) * 100)}%`, background: total > dados.teto ? '#d9534f' : dados.cor }} /></span> : null}
            </button>
          );
        })}
        <button type="button" className="area area--nova" onClick={nova}><Plus size={24} aria-hidden />Nova área</button>
      </div>

      {soltos.length > 0 && (
        <Cartao titulo={`Sem área · ${dinheiro(somar(soltos))}`}>
          <p className="fin__nota">Toque em um para escolher a área.</p>
          <Itens lista={soltos} editar={editar} />
        </Cartao>
      )}

      {escolhida && (
        <Janela titulo={escolhida.dados.nome || 'Área'} aoFechar={() => setAberta(undefined)}>
          <div className="gasto">
            <FotoOuIcone valor={escolhida.dados.icone} mudar={(icone) => void salvarArea(escolhida.id, { ...escolhida.dados, icone })} />
            <label className="campo-linha">Nome<input className="gasto__texto" value={escolhida.dados.nome} maxLength={24} onChange={(e) => void salvarArea(escolhida.id, { ...escolhida.dados, nome: e.target.value })} /></label>
            <div className="gasto__linha">Cor<SeletorCor rotulo={`Cor de ${escolhida.dados.nome}`} valor={escolhida.dados.cor} aoMudar={(cor) => void salvarArea(escolhida.id, { ...escolhida.dados, cor })} /></div>
            <div className="gasto__linha">Teto por mês<CampoValor rotulo={`Teto de ${escolhida.dados.nome}`} valor={escolhida.dados.teto} vazio="Sem teto" aoMudar={(teto) => void salvarArea(escolhida.id, { ...escolhida.dados, teto })} /></div>
            {daArea(escolhida.id).length > 0 && <Itens lista={daArea(escolhida.id)} editar={(id) => { setAberta(undefined); editar(id); }} />}
            <button type="button" className="fin__apagar" onClick={() => { if (window.confirm(`Apagar a área “${escolhida.dados.nome}”? Os gastos continuam anotados.`)) { void salvarArea(escolhida.id, { ...escolhida.dados, oculto: true }); setAberta(undefined); } }}>Apagar área</button>
          </div>
        </Janela>
      )}
    </>
  );
}

function Itens({ lista, editar }: { lista: Lancamento[]; editar: (id: string) => void }) {
  return (
    <ul className="gastos">
      {[...lista].sort((a, b) => b.noMes - a.noMes).map((l) => (
        <li key={`${l.id}-${l.numero}`}>
          <button type="button" onClick={() => editar(l.id)}>
            <span className="gastos__icone"><Icone nome={l.icone ?? 'carteira'} /></span>
            <span className="gastos__texto"><strong>{l.descricao || 'Gasto'}</strong><small>{`${l.data.slice(8)}/${l.data.slice(5, 7)}`}{l.detalhe && ` · ${l.detalhe}`}</small></span>
            <b>{dinheiro(l.noMes)}</b>
          </button>
        </li>
      ))}
    </ul>
  );
}
