// Antecipar parcelas: cada uma pode ser trazida para uma fatura mais cedo, ou voltar para a sua.
import { FastForward } from 'lucide-react';
import { useState } from 'react';
import { cartoes, dinheiro, gastos, salvarGasto } from '../../data/financas';
import { mesDaCobranca } from '../../data/faturaBB';
import { parcelas, somarMeses, type Gasto } from '../../data/financasModelo';
import { dataLocal } from '../../data/modelos';
import { Botao } from '../Botao/Botao';
import { JanelaGrana } from './JanelaGrana';

const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

interface Props {
  id: string;
  /** A posição da parcela que foi tocada. */
  numero: number;
  aoFechar: () => void;
  editar: (id: string) => void;
}

export function Antecipar({ id, numero, aoFechar, editar }: Props) {
  const gasto = gastos().find((g) => g.id === id)?.dados;
  const banco = cartoes().find((c) => c.id === gasto?.cartao)?.dados;
  const hoje = dataLocal();
  const faturaAtual = banco?.fecha && banco.vence ? mesDaCobranca(hoje, banco.fecha, banco.vence) : hoje.slice(0, 7);
  const [destino, setDestino] = useState(faturaAtual);
  if (!gasto) return null;

  const todas = parcelas(gasto);
  const mudar = (antecipadas: NonNullable<Gasto['antecipadas']>) =>
    void salvarGasto(id, { ...gasto, antecipadas: Object.keys(antecipadas).length ? antecipadas : undefined });
  const trazer = (posicoes: number[]) => mudar({ ...gasto.antecipadas, ...Object.fromEntries(posicoes.map((p) => [p, destino])) });
  const devolver = (posicao: number) => {
    const resto = { ...gasto.antecipadas };
    delete resto[posicao];
    mudar(resto);
  };
  const fila = todas.filter((p) => p.antecipada || p.mes > destino);
  const podem = fila.filter((p) => !p.antecipada);
  const de = todas[0]?.de ?? 1;

  return (
    <JanelaGrana titulo={gasto.descricao || 'Compra parcelada'} aoFechar={aoFechar}
      capa={(
        <>
          <dl className="grana__numeros">
            <div><dt>Compra</dt><dd>{dinheiro(gasto.valor)}</dd></div>
            <div><dt>Falta</dt><dd>{dinheiro(podem.reduce((t, p) => t + p.valor, 0))}</dd></div>
            <div><dt>Parcelas</dt><dd>{de - podem.length} de {de}</dd></div>
          </dl>
          <progress value={de - podem.length} max={de} aria-label="Parcelas já cobradas" />
        </>
      )}
      lado={(
        <>
          <section className="grana__caixa">
            <span className="fin__rotulo">Trazer para a fatura de</span>
            <div className="fin__chips" role="group" aria-label="Fatura">
              {[...new Set([hoje.slice(0, 7), faturaAtual, somarMeses(faturaAtual, 1), somarMeses(faturaAtual, 2)])].map((m) => <button key={m} type="button" aria-pressed={destino === m} onClick={() => setDestino(m)}>{nomeDoMes(m)}</button>)}
            </div>
          </section>
          {podem.length > 1 && <Botao onClick={() => trazer(podem.map((p) => p.posicao))}>Antecipar todas as {podem.length}</Botao>}
          <button type="button" className="fin__apagar" onClick={() => { aoFechar(); editar(id); }}>Editar a compra</button>
        </>
      )}>
      <section className="grana__caixa">
        <span className="fin__rotulo">Parcelas</span>
        {fila.length === 0 ? <p className="fin__nota">Não há parcela depois de {nomeDoMes(destino)} para antecipar.</p> : (
          <ul className="antecipar">
            {fila.map((p) => (
              <li key={p.posicao} className={p.numero === numero ? 'antecipar--tocada' : ''}>
                <span><strong>{p.numero}/{p.de}</strong> · {dinheiro(p.valor)}<small>{p.antecipada ? <><FastForward size={11} aria-hidden /> Antecipada para {nomeDoMes(p.mes)}</> : `cai em ${nomeDoMes(p.mes)}`}</small></span>
                <button type="button" onClick={() => (p.antecipada ? devolver(p.posicao) : trazer([p.posicao]))}>{p.antecipada ? 'Desfazer' : 'Antecipar'}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </JanelaGrana>
  );
}
