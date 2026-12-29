import { CalendarDays, ChevronLeft, Music, RefreshCw } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { guardarTocadas, historico } from '../../data/musicas';
import { maisRepetidas, minutos, porMes, type Contagem } from '../../data/relatorio';
import {
  conectarSpotify, enderecoAceito, maisOuvidas, spotifyConectado, spotifyConfigurado, spotifyPodeSalvar, spotifyTemPlaylists, spotifyTemRelatorio, tocar,
  type Destaque, type Periodo, type Tocada,
} from '../../data/spotify';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import { Capa } from '../Capa/Capa';
import { Cartao } from '../Cartao/Cartao';
import { Seletor } from '../Seletor/Seletor';
import { TocandoAgora } from '../TocandoAgora/TocandoAgora';
import { BarraMusica } from './BarraMusica';
import { MinhasPlaylists, UmaPlaylist } from './Playlists';
import '../Jogos/Jogos.css';
import './Musicas.css';

export type Vista = 'painel' | 'hoje' | 'top' | 'meses' | 'mes' | 'playlist';

const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: 'short_term', rotulo: 'Último mês' },
  { valor: 'medium_term', rotulo: 'Últimos 6 meses' },
  { valor: 'long_term', rotulo: 'Último ano' },
];

/** De um endereço do Spotify (open.spotify.com/track/…) para o que o tocador entende. */
function uriDoLink(link?: string) {
  const [, tipo, id] = link?.match(/open\.spotify\.com\/(?:[\w-]+\/)?(track|artist|album|playlist)\/(\w+)/) ?? [];
  return id ? `spotify:${tipo}:${id}` : undefined;
}

/** Toca pelo próprio app, sem abrir o Spotify; o aviso explica quando não dá. */
function useTocar() {
  const [aviso, setAviso] = useState('');
  const tocarLink = (link?: string) => {
    const uri = uriDoLink(link);
    if (!uri) return undefined;
    return () => {
      setAviso('');
      // Música vai solta; artista toca as músicas dele.
      tocar(uri.startsWith('spotify:track:') ? { uri } : { contexto: uri }).catch((e: Error) => setAviso(e.message));
    };
  };
  return { tocarLink, aviso: aviso && <p className="musicas__nota" role="alert">{aviso}</p> };
}

function Linha({ imagem, nome, detalhe, lado, aoTocar }: Destaque & { lado?: ReactNode; aoTocar?: () => void }) {
  return (
    <li className="musicas__linha">
      <span className="musicas__capa">{imagem ? <img src={imagem} alt="" loading="lazy" /> : <Music size={16} aria-hidden />}</span>
      <span className="musicas__texto">
        {aoTocar ? <button type="button" onClick={aoTocar} title="Tocar">{nome}</button> : <strong>{nome}</strong>}
        {detalhe && <span>{detalhe}</span>}
      </span>
      {lado !== undefined && <span className="musicas__lado">{lado}</span>}
    </li>
  );
}

const nomeDoMes = (mes: string) => new Date(`${mes}-15`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const primeiroArtista = (artista: string) => artista.split(', ')[0];

/** Capa da música mais repetida de um conjunto. */
function capaDe(ouvidas: Tocada[], nome?: string) {
  const achada = ouvidas.find((m) => (nome ? m.titulo === nome : true));
  return achada?.capaGrande ?? achada?.capa;
}

const quantas = (n: number) => `${n} ${n === 1 ? 'música' : 'músicas'}`;

function Resumo({ ouvidas }: { ouvidas: Tocada[] }) {
  return <p className="musicas__resumo"><strong>{quantas(ouvidas.length)}</strong> · cerca de <strong>{minutos(ouvidas)}</strong> min</p>;
}

const doDia = (lista: Tocada[]) => {
  const dia = new Date().toDateString();
  return lista.filter((m) => new Date(m.em).toDateString() === dia);
};

function Hoje() {
  useVersaoDados();
  const lista = doDia(historico());
  const { tocarLink, aviso } = useTocar();

  return (
    <Cartao titulo="O que você ouviu hoje">
      {lista.length === 0 ? (
        <p className="musicas__nota">Nada ainda. As músicas aparecem aqui depois que você ouve no Spotify.</p>
      ) : (
        <>
          <Resumo ouvidas={lista} />
          {aviso}
          <ul className="musicas__lista">
            {lista.map((m) => (
              <Linha key={m.em} imagem={m.capa} nome={m.titulo} detalhe={m.artista} aoTocar={tocarLink(m.link)}
                lado={new Date(m.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} />
            ))}
          </ul>
        </>
      )}
    </Cartao>
  );
}

interface Top {
  musicas: Destaque[];
  artistas: Destaque[];
}

function useTop(periodo: Periodo) {
  const [dados, setDados] = useState<Top>();
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vale = true;
    setDados(undefined);
    setErro(false);
    Promise.all([maisOuvidas('tracks', periodo), maisOuvidas('artists', periodo)])
      .then(([musicas, artistas]) => vale && setDados({ musicas, artistas }))
      .catch(() => vale && setErro(true));
    return () => void (vale = false);
  }, [periodo]);

  return { dados, erro };
}

function MaisOuvidas() {
  const [periodo, setPeriodo] = useState<Periodo>('short_term');
  const { dados, erro } = useTop(periodo);
  const { tocarLink, aviso } = useTocar();

  return (
    <>
      <Seletor rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} />
      {aviso}
      {erro && <p role="alert">Não consegui falar com o Spotify agora.</p>}
      {!erro && !dados && <p className="musicas__nota">Carregando…</p>}
      {dados && ([['Artistas', dados.artistas], ['Músicas', dados.musicas]] as const).map(([titulo, lista]) => (
        <section key={titulo} className="musicas__secao">
          <h2>{titulo}</h2>
          {lista.length === 0 ? <p className="musicas__nota">O Spotify ainda não tem dados desse período.</p> : (
            <ol className="capas">
              {lista.map((d, i) => (
                <li key={i}><Capa selo={`${i + 1}º`} titulo={d.nome} detalhe={d.detalhe} imagem={d.imagemGrande} aoAbrir={tocarLink(d.link)} /></li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </>
  );
}

function Meses({ abrir }: { abrir: (mes: string) => void }) {
  useVersaoDados();
  const meses = porMes(historico());
  if (meses.length === 0) return <p className="musicas__nota">Seu histórico começa assim que o app guardar a primeira música.</p>;

  return (
    <>
      <p className="musicas__nota">Aqui entra o que o app conseguiu guardar. Toque num mês para ver o resumo.</p>
      <ul className="capas">
        {meses.map(({ mes, ouvidas }) => {
          const favorita = maisRepetidas(ouvidas.map((m) => m.titulo), 1)[0]?.nome;
          return (
            <li key={mes}>
              <Capa titulo={nomeDoMes(mes)} detalhe={quantas(ouvidas.length)} imagem={capaDe(ouvidas, favorita)}
                icone={<CalendarDays size={32} aria-hidden />} aoAbrir={() => abrir(mes)} />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Ranking({ titulo, itens }: { titulo: string; itens: (Contagem & { imagem?: string; link?: string })[] }) {
  const { tocarLink, aviso } = useTocar();
  return (
    <Cartao titulo={titulo}>
      {aviso}
      <ol className="musicas__lista">
        {itens.map((i) => <Linha key={i.nome} nome={i.nome} imagem={i.imagem} aoTocar={tocarLink(i.link)} lado={`${i.vezes}×`} />)}
      </ol>
    </Cartao>
  );
}

function Mes({ mes }: { mes: string }) {
  useVersaoDados();
  const ouvidas = porMes(historico()).find((m) => m.mes === mes)?.ouvidas ?? [];
  const comCapa = (itens: Contagem[], campo: (m: Tocada) => string) =>
    itens.map((i) => ({ ...i, imagem: ouvidas.find((m) => campo(m) === i.nome)?.capa }));

  return (
    <section className="musicas__secao">
      <h2>{nomeDoMes(mes)}</h2>
      <Resumo ouvidas={ouvidas} />
      <div className="musicas__colunas">
        <Ranking titulo="Mais repetidas" itens={comCapa(maisRepetidas(ouvidas.map((m) => m.titulo), 10), (m) => m.titulo)
          .map((i) => ({ ...i, link: ouvidas.find((m) => m.titulo === i.nome)?.link }))} />
        <Ranking titulo="Artistas" itens={comCapa(maisRepetidas(ouvidas.map((m) => primeiroArtista(m.artista)), 10), (m) => primeiroArtista(m.artista))} />
      </div>
    </section>
  );
}

/** Primeira tela: tocando agora e um quadro para cada relatório. */
function Inicio({ abrir, versao }: { abrir: (vista: Vista, item?: string) => void; versao: number }) {
  useVersaoDados();
  const { dados } = useTop('short_term');
  const lista = historico();
  const hoje = doDia(lista);
  const artista = dados?.artistas[0];
  const musica = dados?.musicas[0];

  return (
    <>
      <TocandoAgora />
      {spotifyTemPlaylists() && !spotifyPodeSalvar() && (
        <Botao variante="suave" onClick={() => void conectarSpotify()}>Liberar curtir e adicionar músicas</Botao>
      )}
      {spotifyTemPlaylists() ? (
        <MinhasPlaylists versao={versao} abrir={(id) => abrir('playlist', id)} />
      ) : (
        <Cartao titulo="Suas playlists">
          <p className="musicas__nota">Autorize mais uma vez para o app ler as suas playlists.</p>
          <Botao onClick={() => void conectarSpotify()}>Liberar playlists</Botao>
        </Cartao>
      )}
      <div className="capas">
        <Capa selo="Artista do mês" titulo={artista?.nome ?? '—'} imagem={artista?.imagemGrande} aoAbrir={() => abrir('top')} />
        <Capa selo="Música do mês" titulo={musica?.nome ?? '—'} detalhe={musica?.detalhe} imagem={musica?.imagemGrande} aoAbrir={() => abrir('top')} />
        <Capa selo="Hoje" titulo={quantas(hoje.length)} detalhe={`cerca de ${minutos(hoje)} min`} imagem={capaDe(hoje)} aoAbrir={() => abrir('hoje')} />
        <Capa selo="Saber mais" titulo="Outros meses" imagem={capaDe(lista.filter((m) => !hoje.includes(m)))}
          icone={<CalendarDays size={32} aria-hidden />} aoAbrir={() => abrir('meses')} />
      </div>
    </>
  );
}

export function Musicas({ vista, mes, lista, abrir, voltar }: { vista: Vista; mes: string; lista: string; abrir: (vista: Vista, item?: string) => void; voltar: () => void }) {
  const [erro, setErro] = useState(false);
  const [versao, setVersao] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);

  const atualizar = async () => {
    setSincronizando(true);
    setErro(false);
    setVersao((v) => v + 1);
    await guardarTocadas().catch(() => setErro(true));
    window.dispatchEvent(new Event('spotify:mudou'));
    setSincronizando(false);
  };
  const pronto = spotifyConectado() && spotifyTemRelatorio();

  useEffect(() => {
    if (pronto) void guardarTocadas().catch(() => setErro(true));
  }, [pronto]);

  return (
    <div className="musicas">
      <div className="jogos__barra">
        <button type="button" className="jogos__redondo" onClick={voltar} aria-label="Voltar" title="Voltar"><ChevronLeft size={20} aria-hidden /></button>
        {pronto && (
          <button type="button" className="jogos__redondo jogos__sincronizar" onClick={() => void atualizar()} disabled={sincronizando}
            aria-label="Sincronizar com o Spotify" title="Sincronizar com o Spotify">
            <Music size={20} aria-hidden />
            <RefreshCw size={12} className={sincronizando ? 'gira' : undefined} aria-hidden />
          </button>
        )}
      </div>
      {!pronto ? (
        <Cartao titulo="Seu Spotify">
          {!spotifyConfigurado ? (
            <p>Falta o Client ID do Spotify no arquivo <code>.env.local</code>.</p>
          ) : !enderecoAceito() ? (
            <p>Para conectar, abra o app por <strong>127.0.0.1</strong> em vez de localhost.</p>
          ) : (
            <>
              <p className="musicas__nota">Autorize uma vez para ver o que você anda ouvindo.</p>
              <Botao onClick={() => void conectarSpotify()}>{spotifyConectado() ? 'Autorizar o relatório' : 'Conectar meu Spotify'}</Botao>
            </>
          )}
        </Cartao>
      ) : (
        <>
          {erro && <p role="alert">Não consegui atualizar pelo Spotify agora.</p>}
          <BarraMusica />
          {vista === 'playlist' ? <UmaPlaylist key={lista} id={lista} />
            : vista === 'hoje' ? <Hoje />
            : vista === 'top' ? <MaisOuvidas />
            : vista === 'meses' ? <Meses abrir={(m) => abrir('mes', m)} />
            : vista === 'mes' ? <Mes mes={mes} />
            : <Inicio abrir={abrir} versao={versao} />}
        </>
      )}
    </div>
  );
}
