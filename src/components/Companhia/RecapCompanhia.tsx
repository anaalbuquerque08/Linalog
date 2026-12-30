// Os quadros do Recap sobre quem estava junto.
import { useState } from 'react';
import { resumoDaCompanhia, type Junto } from '../../data/companhia';
import { Janela } from '../Jogos/Janela';
import { Faces, Rosto, todasPessoas } from '../Pessoas/Pessoas';
import { Companhia } from './Companhia';
import { Maratona } from './Maratona';
import './Companhia.css';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

interface Props {
  juntos: Junto[];
  titulos: Map<string, { nome: string; capa?: string; fundo?: string }>;
  um: string;
  varios: string;
  abrir: (id: string) => void;
}

export function RecapCompanhia({ juntos, titulos, um, varios, abrir }: Props) {
  const [escolhida, setEscolhida] = useState('');
  // De quem está aberta a lista de tudo o que viram juntos.
  const [vendo, setVendo] = useState('');
  const pessoas = new Map(todasPessoas().map((p) => [p.id, p.dados]));
  // Quem foi apagado do cadastro não entra.
  const validos = juntos.filter((j) => pessoas.has(j.pessoa));
  if (!validos.length) return null;

  const { ranking, meses } = resumoDaCompanhia(validos);
  const quem = ranking.some((r) => r.pessoa === escolhida) ? escolhida : ranking[0].pessoa;
  const contar = (n: number) => `${n} ${n === 1 ? um : varios}`;
  const campea = pessoas.get(ranking[0].pessoa)!;

  return (
    <>
      <section className="recap__quadro parceria">
        <h3>Sua companhia do ano</h3>
        <button type="button" className="parceria__abrir" onClick={() => setVendo(ranking[0].pessoa)}>
          <Rosto pessoa={campea} />
          <span className="recap__grande">{campea.nome}</span>
          <span>{contar(ranking[0].vezes)} juntos · ver tudo</span>
        </button>
      </section>

      {meses.some(Boolean) && (
        <section className="recap__quadro">
          <h3>Companhia de cada mês</h3>
          <ol className="parceria__meses">
            {meses.map((id, m) => {
              const pessoa = id ? pessoas.get(id) : undefined;
              return (
                <li key={MESES[m]} aria-label={`${MESES[m]}: ${pessoa?.nome ?? 'ninguém'}`}>
                  {pessoa ? <button type="button" className="parceria__rosto" aria-label={`Ver o que viu com ${pessoa.nome}`} onClick={() => setVendo(id!)}><Rosto pessoa={pessoa} /></button> : <span className="parceria__vago" />}
                  <small aria-hidden>{MESES[m].slice(0, 3)}</small>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <Maratona classe="recap__quadro" juntos={validos} quem={quem} titulos={titulos} um={um} varios={varios} abrir={abrir} verMais={() => setVendo(quem)}>
        <div className="dupla__escolha">
          <Faces classe="faces--duplo" pessoas={ranking.map((r) => ({ id: r.pessoa, dados: pessoas.get(r.pessoa)! }))} marcadas={[quem]} tocar={setEscolhida} />
        </div>
      </Maratona>

      {vendo && pessoas.has(vendo) && (
        <Janela titulo={`Com ${pessoas.get(vendo)!.nome}`} aoFechar={() => setVendo('')}>
          <Companhia inicial={vendo} />
        </Janela>
      )}
    </>
  );
}
