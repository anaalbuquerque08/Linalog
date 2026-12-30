// Um calendário onde se toca nos dias trabalhados.
import { apagarEntrada, ajustar, dinheiro, entradas, salvarEntrada, valorDaDiaria } from '../../data/financas';
import { diaNoMes } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import { CampoValor } from './CampoValor';

export function Diarias({ mes }: { mes: string }) {
  const valor = valorDaDiaria();
  const doMes = entradas().filter((e) => e.dados.tipo === 'diaria' && e.dados.data.startsWith(mes));
  // Pode haver mais de uma no mesmo dia, quando vêm do extrato.
  const marcadas = new Set(doMes.map((e) => e.dados.data));
  const total = doMes.reduce((t, e) => t + (e.dados.valor ?? 0), 0);
  const hoje = dataLocal();
  const vazios = new Date(`${mes}-01T12:00`).getDay();
  const dias = Number(diaNoMes(mes, 31).slice(8));

  const tocar = (data: string) => {
    if (marcadas.has(data)) doMes.filter((e) => e.dados.data === data).forEach((e) => void apagarEntrada(e.id));
    else if (valor) void salvarEntrada(`diaria-${data}`, { tipo: 'diaria', data, valor });
  };

  return (
    <Cartao titulo="Diárias">
      <div className="diarias__topo">
        <div><strong>{dinheiro(total)}</strong><small>{doMes.length} {doMes.length === 1 ? 'diária' : 'diárias'} neste mês</small></div>
        <label>Valor da diária <CampoValor rotulo="Valor da diária" valor={valor} vazio="0,00" aoMudar={(diaria) => void ajustar({ diaria })} /></label>
      </div>
      {!valor && <p className="fin__nota">Preencha o valor da diária para começar a marcar os dias.</p>}
      <div className="diarias">
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} aria-hidden>{d}</span>)}
        {Array.from({ length: vazios }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: dias }, (_, i) => {
          const data = diaNoMes(mes, i + 1);
          return (
            <button key={data} type="button" className={data === hoje ? 'diarias--hoje' : ''} aria-pressed={marcadas.has(data)} aria-label={`Dia ${i + 1}`} disabled={data > hoje || !valor} onClick={() => tocar(data)}>{i + 1}</button>
          );
        })}
      </div>
      {hoje.startsWith(mes) && !marcadas.has(hoje) && <Botao onClick={() => tocar(hoje)} disabled={!valor}>Trabalhei hoje</Botao>}
    </Cartao>
  );
}
