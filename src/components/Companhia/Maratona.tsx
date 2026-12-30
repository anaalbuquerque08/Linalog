// O quadro "Maratona com": a pessoa de um lado e o que vocês mais viram do outro.
import type { ReactNode } from 'react';
import { comAPessoa, type Junto } from '../../data/companhia';
import { imagemTmdb } from '../../data/tmdb';
import { todasPessoas } from '../Pessoas/Pessoas';
import '../Series/Recap.css';
import './Companhia.css';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

interface Props {
  juntos: Junto[];
  quem: string;
  titulos: Map<string, { nome: string; capa?: string; fundo?: string }>;
  um: string;
  varios: string;
  abrir: (id: string) => void;
  verMais: () => void;
  classe?: string;
  /** Os números prontos, quando a tela mistura mídias (número, rótulo). */
  numeros?: [number, string][];
  /** O seletor de pessoa, quando a tela não tem o dela. */
  children?: ReactNode;
}

export function Maratona({ juntos: validos, quem, titulos, um, varios, abrir, verMais, classe = '', numeros, children }: Props) {
  // Filmes e séries vêm como caminho do TMDB; os jogos, com o endereço inteiro.
  const arte = (caminho: string | undefined, largura: 185 | 780) => (caminho?.startsWith('/') ? imagemTmdb(caminho, largura) : caminho);
  const pessoa = todasPessoas().find((p) => p.id === quem)?.dados;
  if (!pessoa) return null;
  const com = comAPessoa(validos, quem);
  const titulo = com.titulo && titulos.get(com.titulo[0]);
  const dela = validos.filter((j) => j.pessoa === quem);
  // Os outros títulos, dos mais vistos juntos para os menos.
  const vezesDe = (id: string) => dela.filter((j) => j.id === id).length;
  const outros = [...new Set(dela.map((j) => j.id))].filter((id) => id !== com.titulo?.[0] && titulos.has(id)).sort((a, b) => vezesDe(b) - vezesDe(a));

  // Dias juntos não entra: muita coisa não tem data (jogo nenhum tem) e a conta saía errada.
  const distintos = new Set(dela.map((j) => j.id)).size;
  const padrao: [number, string][] = [[com.vezes, com.vezes === 1 ? um : varios], [distintos, distintos === 1 ? 'título' : 'títulos']];
  if (com.maratona) padrao.push([com.maratona[1], `recorde em ${Number(com.maratona[0].slice(8))} ${MESES[Number(com.maratona[0].slice(5, 7)) - 1].slice(0, 3)}`]);

  return (
    <section className={`dupla ${classe}`}>
      <div className="dupla__caixa">
        <div className="dupla__pessoa" key={quem}>
          <h3><small>Maratona com</small>{pessoa.nome}</h3>
          <div className="dupla__foto">
            {pessoa.foto?.startsWith('data:image/') ? <img src={pessoa.foto} alt="" /> : <span aria-hidden>{pessoa.nome.charAt(0).toUpperCase()}</span>}
          </div>
          <dl className="dupla__numeros">
            {(numeros ?? padrao).map(([n, rotulo]) => <div key={rotulo}><dt>{rotulo}</dt><dd>{n.toLocaleString('pt-BR')}</dd></div>)}
          </dl>
        </div>
        {children}
      </div>
      <div className="dupla__caixa dupla__caixa--titulo" key={`lado-${quem}`}>
        {titulo && (
          <button type="button" className="dupla__destaque" onClick={() => abrir(com.titulo![0])} aria-label={`Abrir ${titulo.nome}`}>
            {(titulo.capa ?? titulo.fundo) && (
              <picture>
                {/* Em tela larga a arte deitada cabe melhor que o pôster. */}
                {titulo.fundo && <source media="(min-width: 46rem)" srcSet={arte(titulo.fundo, 780)} />}
                <img src={arte(titulo.capa ?? titulo.fundo, 780)} alt="" loading="lazy" />
              </picture>
            )}
          </button>
        )}
        <div className="dupla__base">
          {titulo && <p><span>O queridinho de vocês</span><strong>{titulo.nome}</strong></p>}
          {outros.length > 0 && <span className="dupla__rotulo">Entre outros</span>}
          <div className="dupla__outros">
            <ul>
              {outros.slice(0, 4).map((id) => {
                const t = titulos.get(id)!;
                return (
                  <li key={id}>
                    <button type="button" className="recap__poster" onClick={() => abrir(id)} title={t.nome} aria-label={t.nome}>
                      {t.capa ? <img src={arte(t.capa, 185)} alt="" loading="lazy" /> : <span>{t.nome}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" className="dupla__mais" onClick={verMais}>Ver mais</button>
          </div>
        </div>
      </div>
    </section>
  );
}
