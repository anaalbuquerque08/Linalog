import { BookOpen, ChevronLeft, Clapperboard, Gamepad2, Music, Play, RotateCcw, Sparkles, Tv } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useFichas } from '../../components/Jogos/useFichas';
import { Rosto, todasPessoas } from '../../components/Pessoas/Pessoas';
import { juntosNasSeries, juntosNosFilmes, resumoDaCompanhia } from '../../data/companhia';
import { minutosDoAno, type BaseDoAno } from '../../data/anoNaSteam';
import { listar, obter } from '../../data/armazem';
import type { Filme } from '../../data/filmesModelo';
import { filtrarBacklog, juntar, type JogoSteam, type Marca, type Modo } from '../../data/jogosModelo';
import type { Livro } from '../../data/livrosModelo';
import { historico } from '../../data/musicas';
import { previaDaMusica } from '../../data/previaMusica';
import { anoDoRecap, jogosDoAno, recapGeral } from '../../data/recapGeral';
import type { Serie } from '../../data/seriesModelo';
import { biblioteca, capaDoJogo, capaReserva, faixaDoJogo, steamDisponivel, steamDoAno, type DoAno } from '../../data/steam';
import { imagemTmdb } from '../../data/tmdb';
import { chaveDoBanner } from '../../components/Jogos/ArteTopo';
import { lerImagem } from '../../data/imagens';
import { useVersaoDados } from '../../data/useDados';
import { CartazFinal } from './CartazFinal';
import { Enfeites, type Cenario } from './cenarios';
import type { Cartaz } from './imagem';
import { Banner, Contando, Stories, type Tela } from './Stories';
import './Recap.css';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const dia = (d: string) => d.split('-').reverse().join('/');
const s = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
const nesta = (i: number) => ({ '--vez': i }) as CSSProperties;
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const horas = (min: number) => Math.round(min / 60).toLocaleString('pt-BR');

/** Os detalhes de cada assunto, em quadrinhos; o que não se sabe não aparece. */
function Fatos({ itens }: { itens: (readonly [string, string | number | false | undefined])[] }) {
  const tem = itens.filter(([, v]) => v);
  return tem.length > 0 && <dl className="recap-fatos">{tem.map(([nome, v], i) => <div key={nome} style={nesta(i + 4)}><dt>{nome}</dt><dd>{v}</dd></div>)}</dl>;
}

/** Uma imagem que some se não carregar, para não aparecer quebrada. */
function Capa({ src, nome }: { src?: string; nome: string }) {
  const [falhou, setFalhou] = useState(false);
  return <span className="recap-capa">{src && !falhou ? <img src={src} alt="" onError={() => setFalhou(true)} /> : <b>{nome}</b>}</span>;
}

function Podio({ itens }: { itens: { nome: string; detalhe: string; capa?: string }[] }) {
  return (
    <ol className="recap-lista">
      {itens.map((x, i) => (
        <li key={x.nome} style={nesta(i + 2)}>
          <em>{i + 1}</em>
          <Capa src={x.capa} nome={x.nome.charAt(0)} />
          <span><strong>{x.nome}</strong><small>{x.detalhe}</small></span>
        </li>
      ))}
    </ol>
  );
}

function Grande({ selo, numero, depois, children }: { selo: string; numero: number; depois: string; children?: ReactNode }) {
  return (
    <>
      <p className="recap-selo" style={nesta(0)}>{selo}</p>
      <p className="recap-numero" style={nesta(1)}><strong><Contando ate={numero} /></strong><span>{depois}</span></p>
      {children}
    </>
  );
}

/** Onde viu os filmes: o que a pessoa responde em "Minha opinião". */
const LUGARES: { opcao: string; cenario: Cenario; titulo: string; frase: string; cores: [string, string] }[] = [
  { opcao: 'No cinema', cenario: 'cinema', titulo: 'Você é de cinema', frase: 'Luz apagada, telão e pipoca.', cores: ['#2b0306', '#8a0f1a'] },
  { opcao: 'Em casa', cenario: 'casa', titulo: 'Seu cinema é o sofá', frase: 'Cobertor, controle na mão e pausa quando quiser.', cores: ['#2a1a3e', '#a2572b'] },
  { opcao: 'Viajando', cenario: 'viagem', titulo: 'Cinema com rodinhas', frase: 'Seus filmes foram passear com você.', cores: ['#0b3866', '#3aa6dd'] },
];
const MODOS: { valor: Cenario & Modo; rotulo: string; titulo: string; cores: [string, string] }[] = [
  { valor: 'sozinha', rotulo: 'Single player', titulo: 'Modo história: você', cores: ['#0d0b2e', '#4b2e83'] },
  { valor: 'amigos', rotulo: 'Multiplayer', titulo: 'Com a galera é melhor', cores: ['#3b0764', '#db2777'] },
  { valor: 'dupla', rotulo: 'Cooperativo', titulo: 'Jogar junto é o seu forte', cores: ['#064e3b', '#0891b2'] },
];

/** O ano em stories: músicas, séries, filmes, livros e jogos. */
export function Recap({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const ano = anoDoRecap(new Date().toLocaleDateString('sv'));
  const [aberto, setAberto] = useState(false);
  const [steam, setSteam] = useState<JogoSteam[]>([]);

  useEffect(() => {
    if (!steamDisponivel) return;
    let vale = true;
    biblioteca().then((b) => vale && b && setSteam(b.jogos)).catch(() => {});
    return () => void (vale = false);
  }, []);

  const jogos = juntar(steam, new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados])));
  // O que se sabe de dentro do ano: a retrospectiva da Steam, as conquistas com data e o total guardado em janeiro.
  const [daSteam, setDaSteam] = useState<DoAno>();
  const candidatos = jogosDoAno(jogos, ano).jogados.flatMap((j) => (j.appid ? [j.appid] : [])).slice(0, 40);
  const quais = candidatos.join();
  useEffect(() => {
    let vale = true;
    // Enquanto a ponte do Supabase for a antiga, o pedido falha e o recap segue sem isso.
    steamDoAno(ano, candidatos).then((d) => vale && setDaSteam(d)).catch(() => {});
    return () => void (vale = false);
  }, [ano, quais]);
  const guardadas = minutosDoAno(jogos, obter<BaseDoAno>('config', `jogosBase-${ano}`), obter<BaseDoAno>('config', `jogosBase-${Number(ano) + 1}`));
  const noAno = daSteam && Object.keys(daSteam.minutos).length ? daSteam.minutos : guardadas;
  const conquistas = daSteam?.conquistas;
  const r = recapGeral({ tocadas: historico(), series: listar<Serie>('series'), filmes: listar<Filme>('filmes'), livros: listar<Livro>('livros'), jogos, peso: { minutos: noAno, conquistas } }, ano);
  const { musica, serie, filme, livro, jogo, curiosidades } = r;

  // As mais ouvidas do ano viram a trilha; busca antes para já tocar no clique.
  const primeira = musica.faixas[0];
  const [trilhas, setTrilhas] = useState<(string | undefined)[]>([]);
  const nomes = musica.faixas.map((x) => x.nome).join('|');
  useEffect(() => {
    let vale = true;
    Promise.all(musica.faixas.map((x) => previaDaMusica(x.exemplo.titulo, x.exemplo.artista).catch(() => undefined)))
      .then((urls) => vale && setTrilhas(urls));
    return () => void (vale = false);
  }, [nomes]);

  const { fichas } = useFichas(jogo.jogados);
  const lugares = LUGARES.map((l) => ({ ...l, filmes: filme.doAno.filter((x) => x.item.dados.opiniao?.ritmo === l.opcao) })).sort((a, b) => b.filmes.length - a.filmes.length);
  const marcadosComLugar = lugares.reduce((n, l) => n + l.filmes.length, 0);
  const modos = MODOS.map((m) => ({ ...m, jogos: filtrarBacklog(jogo.jogados, { min: 0, max: Infinity }, '', m.valor, fichas) })).sort((a, b) => b.jogos.length - a.jogos.length);

  const sentidos = new Map<string, number>();
  const assistidos = [...filme.doAno.map((x) => x.item.dados), ...listar<Serie>('series').map((x) => x.dados).filter((x) => serie.top.some((t) => t.item.dados.nome === x.nome))];
  for (const x of assistidos) for (const v of x.opiniao?.sentimentos ?? []) sentidos.set(v, (sentidos.get(v) ?? 0) + 1);
  const sentimentos = [...sentidos].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const pessoas = new Map(todasPessoas().map((p) => [p.id, p.dados]));
  const companhia = resumoDaCompanhia([
    ...juntosNosFilmes(listar<Filme>('filmes'), ano),
    ...juntosNasSeries(listar<Serie>('series'), ano),
    ...jogo.jogados.flatMap((j) => (j.com ?? []).map((pessoa) => ({ pessoa, id: j.id, data: ano }))),
  ]).ranking.filter((x) => pessoas.has(x.pessoa)).slice(0, 4);

  const local = (em: string) => new Date(em).toLocaleDateString('sv');
  const ouvidas = historico().filter((t) => local(t.em).startsWith(ano));
  const porDia = new Map<string, number>();
  for (const t of ouvidas) porDia.set(local(t.em), (porDia.get(local(t.em)) ?? 0) + 1);
  const diaDeMusica = [...porDia].sort((a, b) => b[1] - a[1])[0];
  const diaDeSerie = Math.max(...curiosidades.semana);
  const minutosDeJogo = jogo.jogados.reduce((n, x) => n + (noAno?.[x.id] ?? 0), 0);
  const primeiroJogo = jogo.jogados[0];
  const minutosDoPrimeiro = (primeiroJogo && noAno?.[primeiroJogo.id]) || 0;
  const conquistasDoPrimeiro = (primeiroJogo && conquistas?.[primeiroJogo.id]) || 0;
  const conquistasDoAno = jogo.jogados.reduce((n, x) => n + (conquistas?.[x.id] ?? 0), 0);

  const resumo = [
    [Music, musica.total, s(musica.total, 'música', 'músicas')],
    [Tv, serie.episodios, s(serie.episodios, 'episódio', 'episódios')],
    [Clapperboard, filme.doAno.length, s(filme.doAno.length, 'filme', 'filmes')],
    [BookOpen, livro.doAno.length, s(livro.doAno.length, 'livro', 'livros')],
    [Gamepad2, jogo.jogados.length, s(jogo.jogados.length, 'jogo', 'jogos')],
  ] as const;
  const capaSerie = (x: Serie) => (x.capa ? imagemTmdb(x.capa, 342) : undefined);
  const capaFilme = (x: Filme) => (x.capa ? imagemTmdb(x.capa, 342) : undefined);
  const capaJogo = (appid?: number) => (appid ? capaDoJogo(appid) : undefined);
  // Banners deitados: o que a pessoa escolheu para o jogo, a faixa da Steam, o fundo da série e do filme.
  const bannerDoJogo = (appid?: number) => (appid ? [lerImagem(chaveDoBanner(String(appid))), faixaDoJogo(appid), capaReserva(appid)] : []);
  const bannerDe = (x?: Serie | Filme) => (x ? [x.fundo ? imagemTmdb(x.fundo, 780) : undefined, x.capa ? imagemTmdb(x.capa, 342) : undefined] : []);
  const dosJogos = jogo.jogados.slice(0, 3).flatMap((x) => bannerDoJogo(x.appid));
  const dasSeries = serie.top.slice(0, 3).flatMap((x) => bannerDe(x.item.dados));
  const dosFilmes = filme.doAno.slice(0, 3).flatMap((x) => bannerDe(x.item.dados));
  const destaques = [...dosJogos, ...dasSeries, ...dosFilmes];
  const doDisco = [primeira?.exemplo.capaGrande, primeira?.exemplo.capa];

  const telas: Tela[] = [{
    id: 'abertura', cores: ['#3b1d8f', '#e0457b'], fundos: destaques, conteudo: (
      <>
        <p className="recap-selo" style={nesta(0)}><Sparkles size={14} aria-hidden /> Chegou o seu recap</p>
        <h2 className="recap-titulo" style={nesta(1)}>Seu<br /><em>{ano}</em></h2>
        <p style={nesta(2)}>Tudo o que você ouviu, assistiu, leu e jogou.</p>
      </>
    ),
  }];

  if (r.total > 0) telas.push({
    id: 'numeros', cores: ['#0f3d3e', '#1db954'], fundos: [...dasSeries, ...destaques], conteudo: (
      <>
        <p className="recap-selo" style={nesta(0)}>Em números</p>
        <ul className="recap-blocos">
          {resumo.filter(([, n]) => n > 0).map(([Icone, n, nome], i) => <li key={nome} style={nesta(i + 1)}><Icone size={26} aria-hidden /><strong><Contando ate={n} /></strong><span>{nome}</span></li>)}
        </ul>
      </>
    ),
  });

  if (musica.total > 0) {
    telas.push({
      id: 'musica', cores: ['#161616', '#d9480f'], fundos: doDisco, conteudo: (
        <Grande selo="Você ouviu" numero={musica.minutos} depois="minutos de música">
          <p style={nesta(2)}>{musica.total.toLocaleString('pt-BR')} {s(musica.total, 'música', 'músicas')} desde {dia(musica.desde!)}, quando o app começou a guardar.</p>
          <div className="recap-barrinhas" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 5) * -0.23}s` }} />)}</div>
          <Fatos itens={[
            ['Artistas diferentes', new Set(ouvidas.map((t) => t.artista)).size],
            ['Músicas diferentes', new Set(ouvidas.map((t) => `${t.titulo} · ${t.artista}`)).size],
            ['Dia com mais música', diaDeMusica && `${dia(diaDeMusica[0])} · ${diaDeMusica[1]}`],
          ]} />
        </Grande>
      ),
    }, {
      id: 'aMusica', cores: ['#1a0536', '#d6336c'], fundos: doDisco, conteudo: (
        <>
          <p className="recap-selo" style={nesta(0)}>A sua música do ano</p>
          <div className="recap-disco" style={nesta(1)}><Capa src={primeira!.exemplo.capaGrande ?? primeira!.exemplo.capa} nome={primeira!.exemplo.titulo} /></div>
          <h2 className="recap-faixa" style={nesta(2)}>{primeira!.exemplo.titulo}</h2>
          <p style={nesta(3)}>{primeira!.exemplo.artista}</p>
          <p className="recap-destaque" style={nesta(4)}>Tocou <strong>{primeira!.vezes} {s(primeira!.vezes, 'vez', 'vezes')}</strong>{trilhas[0] && ' · tocando agora ♪'}</p>
        </>
      ),
    }, {
      id: 'artistas', cores: ['#5f0f40', '#9a031e'], fundos: [musica.artistas[0]?.exemplo.capaGrande, ...doDisco], conteudo: (
        <>
          <p className="recap-selo" style={nesta(0)}>Quem não saiu do fone</p>
          <Podio itens={musica.artistas.map((x) => ({ nome: x.nome, detalhe: `${x.vezes} ${s(x.vezes, 'vez', 'vezes')}`, capa: x.exemplo.capa }))} />
        </>
      ),
    }, {
      id: 'faixas', cores: ['#03045e', '#0096c7'], fundos: doDisco, conteudo: (
        <>
          <p className="recap-selo" style={nesta(0)}>No repeat</p>
          <Podio itens={musica.faixas.map((x) => ({ nome: x.exemplo.titulo, detalhe: `${x.exemplo.artista} · ${x.vezes}x`, capa: x.exemplo.capa }))} />
        </>
      ),
    });
  }

  if (serie.episodios > 0) {
    telas.push({
      id: 'series', cores: ['#240046', '#7b2cbf'], fundos: dasSeries, conteudo: (
        <Grande selo="Na frente da TV" numero={serie.episodios} depois={s(serie.episodios, 'episódio', 'episódios')}>
          <p style={nesta(2)}>de {serie.series} {s(serie.series, 'série', 'séries')}{serie.finalizadas.length > 0 && `, ${serie.finalizadas.length} até o fim`}.</p>
          {curiosidades.recorde && curiosidades.recorde.episodios > 1 && <p className="recap-destaque" style={nesta(3)}>Seu recorde: <strong>{curiosidades.recorde.episodios} episódios</strong> em {dia(curiosidades.recorde.dia)}.</p>}
          <Fatos itens={[
            ['A mais assistida', serie.top[0]?.item.dados.nome],
            ['Dias com série', curiosidades.dias],
            ['Dias seguidos', curiosidades.maratona > 1 && curiosidades.maratona],
            ['Dia preferido', diaDeSerie > 0 && DIAS[curiosidades.semana.indexOf(diaDeSerie)]],
            ['Gênero favorito', serie.generos[0]?.[0]],
          ]} />
        </Grande>
      ),
    }, {
      id: 'topseries', cores: ['#10002b', '#c9184a'], fundos: [...bannerDe(serie.top[1]?.item.dados), ...dasSeries], conteudo: (
        <>
          <p className="recap-selo" style={nesta(0)}>Suas séries do ano</p>
          <Podio itens={serie.top.map((x) => ({ nome: x.item.dados.nome, detalhe: `${x.episodios} ${s(x.episodios, 'episódio', 'episódios')}`, capa: capaSerie(x.item.dados) }))} />
        </>
      ),
    });
  }

  if (filme.doAno.length > 0) telas.push({
    id: 'filmes', cores: ['#1b1b1e', '#b08900'], fundos: dosFilmes, conteudo: (
      <Grande selo="Luz, câmera" numero={filme.doAno.length} depois={s(filme.doAno.length, 'filme', 'filmes')}>
        {filme.minutos > 0 && <p style={nesta(2)}>Cerca de {Math.round(filme.minutos / 60).toLocaleString('pt-BR')} horas de cinema.</p>}
        <div className="recap-fileira" style={nesta(3)}>{filme.doAno.slice(0, 3).map((x) => <Capa key={x.item.id} src={capaFilme(x.item.dados)} nome={x.item.dados.nome} />)}</div>
        <p style={nesta(4)}>O filme do ano: <strong>{filme.doAno[0]!.item.dados.nome}</strong></p>
        <Fatos itens={[
          ['Sessões', filme.sessoes > filme.doAno.length && filme.sessoes],
          ['Revistos', filme.revistos],
          ['Gênero favorito', filme.generos[0]?.[0]],
          ['Primeiro do ano', filme.primeira?.item.dados.nome],
          ['Último do ano', filme.doAno.length > 1 && filme.ultima?.item.dados.nome],
        ]} />
      </Grande>
    ),
  });

  const lugar = lugares[0]!;
  if (lugar.filmes.length > 0) telas.push({
    id: 'lugar', cores: lugar.cores, fundos: [...lugar.filmes.flatMap((x) => bannerDe(x.item.dados))], conteudo: (
      <>
        <Enfeites tipo={lugar.cenario} />
        <p className="recap-selo" style={nesta(0)}>Onde você assistiu</p>
        <h2 className="recap-mes" style={nesta(1)}>{lugar.titulo}</h2>
        <p style={nesta(2)}>{lugar.frase}</p>
        <div className="recap-fileira">{lugar.filmes.slice(0, 3).map((x) => <Capa key={x.item.id} src={capaFilme(x.item.dados)} nome={x.item.dados.nome} />)}</div>
        <ul className="recap-medidas">
          {lugares.filter((l) => l.filmes.length).map((l, i) => <li key={l.opcao} style={nesta(i + 3)}><span>{l.opcao}</span><i><b style={{ width: `${(l.filmes.length / marcadosComLugar) * 100}%` }} /></i><strong>{l.filmes.length}</strong></li>)}
        </ul>
      </>
    ),
  });

  if (sentimentos.length > 0) telas.push({
    id: 'sentimentos', cores: ['#1e1b4b', '#be185d'], fundos: [...bannerDe(filme.doAno[1]?.item.dados), ...dosFilmes, ...dasSeries], conteudo: (
      <>
        <p className="recap-selo" style={nesta(0)}>O que te fizeram sentir</p>
        <h2 className="recap-faixa" style={nesta(2)}>{sentimentos[0]![0]}</h2>
        <ul className="recap-medidas">
          {sentimentos.map(([nome, n], i) => <li key={nome} style={nesta(i + 3)}><span>{nome}</span><i><b style={{ width: `${(n / sentimentos[0]![1]) * 100}%` }} /></i><strong>{n}</strong></li>)}
        </ul>
      </>
    ),
  });

  if (livro.doAno.length > 0) telas.push({
    id: 'livros', cores: ['#3e2008', '#bc6c25'], fundos: [livro.doAno[0]?.dados.capa], conteudo: (
      <Grande selo="Entre páginas" numero={livro.doAno.length} depois={s(livro.doAno.length, 'livro lido', 'livros lidos')}>
        {livro.paginas > 0 && <p style={nesta(2)}>{livro.paginas.toLocaleString('pt-BR')} páginas viradas.</p>}
        <div className="recap-fileira" style={nesta(3)}>{livro.doAno.slice(0, 3).map((x) => <Capa key={x.id} src={x.dados.capa} nome={x.dados.titulo} />)}</div>
        {livro.autores[0] && <p style={nesta(4)}>Autoria que mais apareceu: <strong>{livro.autores[0][0]}</strong></p>}
        <Fatos itens={[
          ['O favorito', livro.doAno[0]?.dados.titulo],
          ['Média de páginas', livro.paginas > 0 && Math.round(livro.paginas / livro.doAno.length)],
          ['Cinco estrelas', livro.doAno.filter((x) => x.dados.nota === 5).length],
          ['Ganhos de presente', livro.doAno.filter((x) => x.dados.origem === 'Ganhei de presente').length],
          ['Primeiro do ano', livro.primeiro?.item.dados.titulo],
          ['Último do ano', livro.doAno.length > 1 && livro.ultimo?.item.dados.titulo],
        ]} />
      </Grande>
    ),
  });

  if (jogo.jogados.length > 0) telas.push({
    id: 'jogos', cores: ['#001219', '#005f73'], fundos: dosJogos, conteudo: (
      <Grande selo="Apertando o play" numero={jogo.jogados.length} depois={s(jogo.jogados.length, 'jogo', 'jogos')}>
        {(jogo.terminados.length > 0 || jogo.platinados.length > 0) && (
          <p style={nesta(2)}>{[jogo.terminados.length && `${jogo.terminados.length} ${s(jogo.terminados.length, 'terminado', 'terminados')}`, jogo.platinados.length && `${jogo.platinados.length} ${s(jogo.platinados.length, 'platinado', 'platinados')}`].filter(Boolean).join(' · ')}</p>
        )}
        <div className="recap-fileira" style={nesta(3)}>{jogo.jogados.slice(0, 3).map((x) => <Capa key={x.id} src={capaJogo(x.appid)} nome={x.nome} />)}</div>
        <Fatos itens={[
          [minutosDoPrimeiro > 0 ? 'O mais jogado do ano' : 'Onde mais conquistou', (minutosDoPrimeiro > 0 || conquistasDoPrimeiro > 0) && primeiroJogo?.nome],
          ['Conquistas nele este ano', conquistasDoPrimeiro],
          ['Conquistas no ano', conquistasDoAno > conquistasDoPrimeiro && conquistasDoAno],
          ['Horas nele este ano', minutosDoPrimeiro >= 60 && horas(minutosDoPrimeiro)],
          ['Horas jogadas este ano', minutosDeJogo >= 60 && horas(minutosDeJogo)],
          ['Terminado', jogo.terminados[0]?.nome],
        ]} />
      </Grande>
    ),
  });

  const modo = modos[0]!;
  if (modo.jogos.length > 0) telas.push({
    id: 'modo', cores: modo.cores, fundos: modo.jogos.flatMap((x) => bannerDoJogo(x.appid)), conteudo: (
      <>
        <Enfeites tipo={modo.valor} />
        <p className="recap-selo" style={nesta(0)}>Seu jeito de jogar</p>
        <h2 className="recap-mes" style={nesta(1)}>{modo.titulo}</h2>
        <ul className="recap-medidas">
          {modos.map((m, i) => <li key={m.valor} style={nesta(i + 2)}><span>{m.rotulo}</span><i><b style={{ width: `${(m.jogos.length / modo.jogos.length) * 100}%` }} /></i><strong>{m.jogos.length}</strong></li>)}
        </ul>
        <div className="recap-fileira">{modo.jogos.slice(0, 3).map((x) => <Capa key={x.id} src={capaJogo(x.appid)} nome={x.nome} />)}</div>
        <p style={nesta(5)}>Um jogo pode contar em mais de um jeito.</p>
      </>
    ),
  });

  if (companhia.length > 0) telas.push({
    id: 'gente', cores: ['#4a044e', '#f97316'], fundos: [...dosFilmes, ...destaques], conteudo: (
      <>
        <Enfeites tipo="gente" />
        <p className="recap-selo" style={nesta(0)}>Quem esteve junto</p>
        <div className="recap-pessoa" style={nesta(1)}><Rosto pessoa={pessoas.get(companhia[0]!.pessoa)!} /></div>
        <h2 className="recap-faixa" style={nesta(2)}>{pessoas.get(companhia[0]!.pessoa)!.nome}</h2>
        <p style={nesta(3)}>foi a sua maior companhia: <strong>{companhia[0]!.vezes} {s(companhia[0]!.vezes, 'vez', 'vezes')}</strong> entre filmes, episódios e jogos.</p>
        {companhia.length > 1 && (
          <ul className="recap-lista">
            {companhia.slice(1).map((x, i) => <li key={x.pessoa} style={nesta(i + 4)}><em>{i + 2}</em><Rosto pessoa={pessoas.get(x.pessoa)!} /><span><strong>{pessoas.get(x.pessoa)!.nome}</strong><small>{x.vezes} {s(x.vezes, 'vez', 'vezes')}</small></span></li>)}
          </ul>
        )}
      </>
    ),
  });

  const maior = Math.max(...r.meses);
  if (maior > 0) telas.push({
    id: 'meses', cores: ['#14213d', '#e85d04'], fundos: [...destaques].reverse(), conteudo: (
      <>
        <p className="recap-selo" style={nesta(0)}>Seu mês mais movimentado</p>
        <h2 className="recap-mes" style={nesta(1)}>{MESES[r.meses.indexOf(maior)]}</h2>
        <ul className="recap-meses" style={nesta(2)}>
          {r.meses.map((n, i) => <li key={MESES[i]}><i style={{ height: `${(n / maior) * 100}%`, animationDelay: `${i * 60 + 400}ms` }} />{MESES[i]!.charAt(0)}</li>)}
        </ul>
        <p style={nesta(3)}>Somando músicas, episódios, filmes e livros com data.</p>
      </>
    ),
  });

  const cartaz: Cartaz = {
    ano,
    destaques: [...destaques, ...doDisco].filter((x): x is string => Boolean(x)),
    categorias: [
      { titulo: 'Top artistas', nomes: musica.artistas.map((x) => x.nome), capa: musica.artistas[0]?.exemplo.capaGrande ?? musica.artistas[0]?.exemplo.capa, quadrada: true },
      { titulo: 'Top músicas', nomes: musica.faixas.map((x) => x.exemplo.titulo), capa: primeira?.exemplo.capaGrande ?? primeira?.exemplo.capa, quadrada: true },
      { titulo: 'Top séries', nomes: serie.top.map((x) => x.item.dados.nome), capa: serie.top[0] && capaSerie(serie.top[0].item.dados) },
      { titulo: 'Top filmes', nomes: filme.doAno.slice(0, 3).map((x) => x.item.dados.nome), capa: filme.doAno[0] && capaFilme(filme.doAno[0].item.dados) },
      { titulo: 'Top livros', nomes: livro.doAno.slice(0, 3).map((x) => x.dados.titulo), capa: livro.doAno[0]?.dados.capa },
      { titulo: noAno || conquistasDoAno ? 'Top jogos' : 'Jogos do ano', nomes: jogo.jogados.slice(0, 3).map((x) => x.nome), capa: capaJogo(jogo.jogados[0]?.appid) },
    ].filter((x) => x.nomes.length > 0),
    numeros: resumo.filter(([, n]) => n > 0).map(([, n, nome]) => `${n.toLocaleString('pt-BR')} ${nome}`),
  };

  if (r.total > 0) telas.push({ id: 'fim', cores: ['#2d0036', '#ff5d8f'], fundos: destaques, conteudo: <CartazFinal cartaz={cartaz} /> });

  // Uma música por assunto: a parte de música fica com a primeira; as outras se revezam nas demais.
  function comSom(): Tela[] {
    const ASSUNTO: Record<string, string> = { numeros: 'abertura', aMusica: 'musica', artistas: 'musica', faixas: 'musica', topseries: 'series', lugar: 'filmes', sentimentos: 'filmes', modo: 'jogos', meses: 'gente' };
    const achadas = trilhas.filter((u): u is string => Boolean(u));
    const resto = achadas.length > 1 ? achadas.slice(1) : achadas;
    let vez = 0;
    const dele = new Map<string, string | undefined>([['musica', achadas[0]]]);
    return telas.map((t) => {
      const assunto = ASSUNTO[t.id] ?? t.id;
      if (!dele.has(assunto)) dele.set(assunto, resto[vez++ % resto.length]);
      return { ...t, som: dele.get(assunto) };
    });
  }

  return (
    <>
      <div className="recap-acoes">
        <button type="button" className="jogos__redondo" onClick={voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
      </div>
      <div className="recap-entrada">
        <Banner classe="recap-entrada__banner" fontes={destaques} />
        <p><Sparkles size={16} aria-hidden /> Seu ano em stories</p>
        <strong>{ano}</strong>
        <ul>{resumo.filter(([, n]) => n > 0).map(([Icone, n, nome]) => <li key={nome}><Icone size={16} aria-hidden /> {n.toLocaleString('pt-BR')} {nome}</li>)}</ul>
        <button type="button" onClick={() => setAberto(true)}>{aberto ? <RotateCcw size={18} aria-hidden /> : <Play size={18} aria-hidden />} Assistir meu recap</button>
      </div>
      {aberto && <Stories telas={comSom()} aoFechar={() => setAberto(false)} />}
    </>
  );
}
