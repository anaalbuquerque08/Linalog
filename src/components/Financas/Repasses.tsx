// O dinheiro dos outros que passou pela conta, pessoa por pessoa.
import { X } from 'lucide-react';
import { apagarRepasse, dinheiro, repasses } from '../../data/financas';
import type { Lancamento } from '../../data/financasModelo';
import { Cartao } from '../Cartao/Cartao';
import { todasPessoas } from '../Pessoas/Pessoas';

export function Repasses({ mes, lancamentos }: { mes: string; lancamentos: Lancamento[] }) {
  const doMes = repasses().filter((r) => r.dados.data.startsWith(mes));
  if (!doMes.length) return null;
  const nomes = new Map(todasPessoas().map((p) => [p.id, p.dados.nome]));
  const grupos = new Map<string, typeof doMes>();
  for (const r of doMes) {
    const chave = r.dados.pessoa ?? r.dados.nome;
    grupos.set(chave, [...(grupos.get(chave) ?? []), r]);
  }

  return (
    <Cartao titulo="Repasses">
      <ul className="gastos">
        {[...grupos].map(([chave, lista]) => {
          const recebido = lista.reduce((t, r) => t + Math.max(0, r.dados.valor), 0);
          const enviado = lista.reduce((t, r) => t + Math.max(0, -r.dados.valor), 0);
          const gastou = lancamentos.filter((l) => l.pessoa === chave).reduce((t, l) => t + l.noMes, 0);
          const falta = gastou + enviado - recebido;
          return (
            <li key={chave}>
              <details className="repasse">
                <summary>
                  <span className="gastos__texto">
                    <strong>{nomes.get(chave) ?? chave}</strong>
                    <small>mandou {dinheiro(recebido)}{enviado > 0 && ` · você mandou ${dinheiro(enviado)}`}{gastou > 0 && ` · gastou nos cartões ${dinheiro(gastou)}`}</small>
                  </span>
                  {nomes.has(chave) && <b className={falta > 0 ? 'balanco--faltou' : ''}>{falta > 0 ? `falta ${dinheiro(falta)}` : `sobra ${dinheiro(-falta)}`}</b>}
                </summary>
                <ul className="gastos">
                  {lista.sort((a, b) => b.dados.data.localeCompare(a.dados.data)).map(({ id, dados }) => (
                    <li key={id} className="gastos__linha">
                      <span className="gastos__texto"><small>{new Date(`${dados.data}T12:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}</small></span>
                      <b>{dados.valor > 0 ? '+ ' : '− '}{dinheiro(Math.abs(dados.valor))}</b>
                      <button type="button" className="fixos__editar" aria-label="Apagar repasse" onClick={() => window.confirm('Apagar este repasse?') && void apagarRepasse(id)}><X size={16} aria-hidden /></button>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </Cartao>
  );
}
