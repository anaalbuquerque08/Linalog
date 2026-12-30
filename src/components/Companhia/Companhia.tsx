// Filtra filmes, séries e jogos por quem estava junto, no mesmo desenho das telas de séries e jogos.
import { ChevronLeft, Clapperboard, Tv } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listar, obter } from '../../data/armazem';
import { episodiosCom, filmeComGente, juntosNasSeries, juntosNosFilmes, serieComGente, vezesNoFilme } from '../../data/companhia';
import { lerImagem } from '../../data/imagens';
import { dataDoFilme, type Filme } from '../../data/filmesModelo';
import { juntar, type Marca } from '../../data/jogosModelo';
import type { Serie } from '../../data/seriesModelo';
import { biblioteca, faixaDoJogo, steamDisponivel, steamId, type Biblioteca } from '../../data/steam';
import { imagemTmdb } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';
import { Carrossel } from '../Carrossel/Carrossel';
import { FichaFilme } from '../Filmes/FichaFilme';
import { CapaJogo, chaveDaCapa, enderecoDaCapa } from '../Jogos/CapaJogo';
import { FichaJogo } from '../Jogos/FichaJogo';
import { Faces, todasPessoas } from '../Pessoas/Pessoas';
import { FichaSerie } from '../Series/FichaSerie';
import '../Jogos/Jogos.css';
import '../Series/Series.css';
import { Maratona } from './Maratona';
import './Companhia.css';

const TIPOS = [['tudo', 'Tudo'], ['filme', 'Filmes'], ['serie', 'Séries'], ['jogo', 'Jogos']] as const;
type Tipo = 'filme' | 'serie' | 'jogo';

interface Visto {
  tipo: Tipo;
  id: string;
  nome: string;
  capa?: string;
  detalhe: string;
  /** A última vez juntos, quando há data. */
  data: string;
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const ultima = (datas: { data: string }[]) => datas.map((j) => j.data).sort().at(-1) ?? '';

export function Companhia({ voltar, inicial = '' }: { voltar?: () => void; inicial?: string }) {
  useVersaoDados();
  const pessoas = todasPessoas();
  const [escolhida, setEscolhida] = useState(inicial);
  const [tipo, setTipo] = useState<(typeof TIPOS)[number][0]>('tudo');
  const [aberto, setAberto] = useState<{ tipo: Tipo; id: string }>();
  const [dados, setDados] = useState<Biblioteca | null>(null);
  const pessoa = pessoas.find((p) => p.id === escolhida) ?? pessoas[0];

  // Os nomes dos jogos da Steam vêm da biblioteca guardada.
  useEffect(() => {
    if (steamDisponivel && steamId()) biblioteca().then(setDados).catch(() => {});
  }, []);

  const jogos = juntar(dados?.jogos ?? [], new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados])));
  const filmes = listar<Filme>('filmes');
  const series = listar<Serie>('series');
  const quem = pessoa?.id ?? '';
  const nosFilmes = juntosNosFilmes(filmes, '').filter((j) => j.pessoa === quem);
  const nasSeries = juntosNasSeries(series, '').filter((j) => j.pessoa === quem);

  const itens: Visto[] = [
    ...filmes.flatMap(({ id, dados: f }) => {
      const vezes = vezesNoFilme(f, quem);
      return vezes ? [{ tipo: 'filme' as const, id, nome: f.nome, capa: f.capa, detalhe: contar(vezes, 'vez', 'vezes'), data: ultima(nosFilmes.filter((j) => j.id === id)) }] : [];
    }),
    ...series.flatMap(({ id, dados: s }) => {
      const episodios = episodiosCom(s, quem);
      return episodios ? [{ tipo: 'serie' as const, id, nome: s.nome, capa: s.capa, detalhe: contar(episodios, 'episódio', 'episódios'), data: ultima(nasSeries.filter((j) => j.id === id)) }] : [];
    }),
    ...jogos.filter((j) => j.com?.includes(quem)).map((j) => ({ tipo: 'jogo' as const, id: j.id, nome: j.nome, detalhe: 'Jogamos', data: '' })),
  ].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const mostrados = itens.filter((i) => tipo === 'tudo' || i.tipo === tipo);
  const porUltimo = itens.filter((i) => i.data).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12);
  const quantos = (t: Tipo) => itens.filter((i) => i.tipo === t).length;
  const episodios = series.reduce((n, m) => n + episodiosCom(m.dados, quem), 0);
  // Contando todo mundo.
  const titulos = filmes.filter((m) => filmeComGente(m.dados)).length + series.filter((m) => serieComGente(m.dados)).length + jogos.filter((j) => j.com?.length).length;
  const comAlgo = pessoas.filter((p) => filmes.some((m) => vezesNoFilme(m.dados, p.id)) || series.some((m) => episodiosCom(m.dados, p.id)) || jogos.some((j) => j.com?.includes(p.id))).length;

  // O destaque junta filmes, séries e jogos; o tipo vai no id para um não se confundir com o outro.
  const maratona = [...nosFilmes.map((j) => ({ ...j, id: `filme:${j.id}` })), ...nasSeries.map((j) => ({ ...j, id: `serie:${j.id}` })),
    // Jogo não tem data: conta uma vez, sem entrar nos dias nem no recorde.
    ...jogos.filter((j) => j.com?.includes(quem)).map((j) => ({ pessoa: quem, id: `jogo:${j.id}`, data: '' }))];
  const artes = new Map<string, { nome: string; capa?: string; fundo?: string }>([
    ...filmes.map((m) => [`filme:${m.id}`, m.dados] as const),
    ...series.map((m) => [`serie:${m.id}`, m.dados] as const),
    ...jogos.map((j) => {
      // A capa escolhida pela pessoa vale também para a versão deitada.
      const faixa = j.appid && !lerImagem(chaveDaCapa(j.id)) ? faixaDoJogo(j.appid) : undefined;
      return [`jogo:${j.id}`, { nome: j.nome, capa: enderecoDaCapa(j), fundo: faixa }] as const;
    }),
  ]);
  const abrirArte = (chave: string) => {
    const [t, ...id] = chave.split(':');
    setAberto({ tipo: t as Tipo, id: id.join(':') });
  };
  const verTudo = () => {
    setTipo('tudo');
    document.querySelector('.companhia__tudo')?.scrollIntoView({ behavior: 'smooth' });
  };

  const destaque = Boolean(voltar) && maratona.length > 0;
  const midias: [number, string][] = [
    [quantos('filme'), quantos('filme') === 1 ? 'filme' : 'filmes'],
    [quantos('serie'), quantos('serie') === 1 ? 'série' : 'séries'],
    [quantos('jogo'), quantos('jogo') === 1 ? 'jogo' : 'jogos'],
  ];

  const filme = aberto?.tipo === 'filme' ? obter<Filme>('filmes', aberto.id) : undefined;
  const serie = aberto?.tipo === 'serie' ? obter<Serie>('series', aberto.id) : undefined;
  const jogo = aberto?.tipo === 'jogo' ? jogos.find((j) => j.id === aberto.id) : undefined;
  const fechar = () => setAberto(undefined);

  const capa = (i: Visto) => (i.tipo === 'jogo' ? <CapaJogo item={jogos.find((j) => j.id === i.id)!} /> : (
    <span className="jogo__capa">
      {i.capa ? <img src={imagemTmdb(i.capa, 342)} alt="" loading="lazy" /> : i.tipo === 'filme' ? <Clapperboard size={28} aria-hidden /> : <Tv size={28} aria-hidden />}
    </span>
  ));
  const numero = (n: number, um: string, varios: string, filtro?: Tipo) => {
    const texto = <><strong>{n.toLocaleString('pt-BR')}</strong> {n === 1 ? um : varios}</>;
    return <li>{filtro ? <button type="button" onClick={() => setTipo(filtro)}>{texto}</button> : texto}</li>;
  };

  return (
    <div className="series companhia">
      {voltar && (
        <div className="jogos__barra">
          <button type="button" className="jogos__redondo" onClick={voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
        </div>
      )}

      {!pessoa ? (
        <p className="jogos__nota">Cadastre as pessoas em Personalizar, em “Pessoas da minha vida”.</p>
      ) : (
        <>
          <ul className="resumo">
            {numero(comAlgo, 'pessoa já fez companhia', 'pessoas já fizeram companhia')}
            {numero(titulos, 'título com companhia', 'títulos com companhia')}
          </ul>

          <Faces classe="faces--palco" pessoas={pessoas} marcadas={[quem]} tocar={setEscolhida} />

          {/* A chave faz a tela da pessoa entrar de novo a cada troca. */}
          <div className="companhia__dela" key={quem}>
            {/* Na janela aberta pelo recap o quadro já está atrás; aqui só na tela cheia. */}
            {destaque && <Maratona numeros={midias} juntos={maratona} quem={quem} titulos={artes} um="vez" varios="vezes" abrir={abrirArte} verMais={verTudo} />}

            {/* Com o destaque na tela, estes números já estão nele. */}
            {!destaque && (
              <section className="jogos__secao">
                <h2>Você e {pessoa.dados.nome}</h2>
                <ul className="resumo">
                  {numero(quantos('filme'), 'filme', 'filmes', 'filme')}
                  {numero(quantos('serie'), 'série', 'séries', 'serie')}
                  {numero(episodios, 'episódio', 'episódios', 'serie')}
                  {numero(quantos('jogo'), 'jogo', 'jogos', 'jogo')}
                </ul>
              </section>
            )}

            {porUltimo.length > 0 && (
              <section className="jogos__secao">
                <h2>Juntos por último</h2>
                <Carrossel total={porUltimo.length} porVez={3} className="destaques__fila">
                  {porUltimo.map((i) => (
                    <li key={`${i.tipo}-${i.id}`}>
                      <button type="button" className="destaque" onClick={() => setAberto({ tipo: i.tipo, id: i.id })}>
                        {capa(i)}
                        <span>
                          <strong>{i.nome}</strong>
                          <span>{dataDoFilme(i.data)}</span>
                          <span>{i.detalhe}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </Carrossel>
              </section>
            )}

            <section className="jogos__secao companhia__tudo">
              <h2>Tudo o que vocês viram e jogaram</h2>
              <div className="serie__abas" role="tablist">
                {TIPOS.map(([valor, rotulo]) => (
                  <button key={valor} type="button" role="tab" aria-selected={tipo === valor} onClick={() => setTipo(valor)}>{rotulo}</button>
                ))}
              </div>
              {mostrados.length === 0 && <p className="jogos__nota">Nada marcado com {pessoa.dados.nome} por aqui ainda. Use “Com quem” na ficha do filme, do episódio ou do jogo.</p>}
              <ul className="series__grade">
                {mostrados.map((i) => (
                  <li key={`${i.tipo}-${i.id}`}>
                    <button type="button" onClick={() => setAberto({ tipo: i.tipo, id: i.id })} title={i.nome}>
                      {capa(i)}
                      <strong>{i.nome}</strong>
                      <small>{i.detalhe}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}

      {filme && <FichaFilme id={aberto!.id} filme={filme} aoFechar={fechar} />}
      {serie && <FichaSerie id={aberto!.id} serie={serie} aoFechar={fechar} />}
      {jogo && <FichaJogo item={jogo} aoFechar={fechar} />}
    </div>
  );
}
