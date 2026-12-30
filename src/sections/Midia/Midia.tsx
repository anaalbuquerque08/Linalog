import { useNomeSecao } from '../../app/secoes';
import { useSearchParams } from 'react-router';
import type { Secao } from '../../app/secoes';
import { Jogos } from '../../components/Jogos/Jogos';
import { Companhia } from '../../components/Companhia/Companhia';
import { Rostos, todasPessoas } from '../../components/Pessoas/Pessoas';
import { Filmes } from '../../components/Filmes/Filmes';
import { Livros } from '../../components/Livros/Livros';
import { capaDoLivro, type Livro } from '../../data/livrosModelo';
import { ultimaVez, type Filme } from '../../data/filmesModelo';
import { Musicas, type Vista } from '../../components/Musicas/Musicas';
import { Pagina } from '../../components/Pagina/Pagina';
import { Series } from '../../components/Series/Series';
import { listar, obter } from '../../data/armazem';
import { recencia, type Serie, acompanhando } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import { historico } from '../../data/musicas';
import { chaveDoBanner } from '../../components/Jogos/ArteTopo';
import { capaReserva, faixaDoJogo } from '../../data/steam';
import { lerImagem } from '../../data/imagens';
import { chaveDaCapa } from '../../components/Jogos/CapaJogo';
import { useVersaoDados } from '../../data/useDados';
import { Vitrine } from './Vitrine';
import { Recap } from '../Recap/Recap';
import { anoDoRecap } from '../../data/recapGeral';
import { Sparkles, UsersRound } from 'lucide-react';
import './Midia.css';

export default function Midia({ secao }: { secao: Secao }) {
  const nomeSecao = useNomeSecao(secao);
  // O endereço guarda onde a pessoa está, para o botão de voltar do navegador funcionar.
  const [busca, setBusca] = useSearchParams();
  const vista = busca.get('ver') as Vista | 'jogos' | 'series' | 'filmes' | 'livros' | 'pessoas' | 'recap' | null;
  useVersaoDados();
  const ultima = historico()[0];
  const anoRecap = anoDoRecap(new Date().toLocaleDateString('sv'));
  const jogo = obter<{ ultimo?: { appid: number; nome: string } }>('config', 'steam')?.ultimo;

  const assistindo = listar<Serie>('series').map((r) => r.dados).filter(acompanhando).sort((a, b) => recencia(b) - recencia(a));

  const filme = listar<Filme>('filmes').map((r) => r.dados).filter((f) => f.situacao === 'visto').sort((a, b) => ultimaVez(b) - ultimaVez(a))[0];

  const livros = listar<Livro>('livros').map((r) => r.dados);
  const lendo = livros.filter((l) => l.situacao === 'lendo' || l.situacao === 'relendo').sort((a, b) => b.mexida - a.mexida)[0];

  const abrir = (ver: Vista, item?: string) => setBusca(item ? { ver, [ver === 'playlist' ? 'lista' : 'mes']: item } : { ver });
  const voltar = () => setBusca(vista === 'mes' ? { ver: 'meses' } : vista === 'painel' ? {} : { ver: 'painel' });

  return (
    <Pagina titulo={vista === 'jogos' ? 'Jogos' : vista === 'series' ? 'Séries' : vista === 'filmes' ? 'Filmes' : vista === 'livros' ? 'Livros' : vista === 'pessoas' ? 'Com quem' : vista === 'recap' ? `Recap ${anoRecap}` : vista ? 'Música' : nomeSecao}>
      {/* Jogos, Séries e Filmes animam por dentro, a cada tela. */}
      <div key={vista ?? 'vitrine'} className={vista === 'jogos' || vista === 'series' || vista === 'filmes' ? 'secao-midia' : 'secao-midia tela'}>
        {vista === 'jogos' ? (
          <Jogos voltar={() => setBusca({})} />
        ) : vista === 'series' ? (
          <Series voltar={() => setBusca({})} />
        ) : vista === 'filmes' ? (
          <Filmes voltar={() => setBusca({})} />
        ) : vista === 'livros' ? (
          <Livros voltar={() => setBusca({})} />
        ) : vista === 'pessoas' ? (
          <Companhia voltar={() => setBusca({})} />
        ) : vista === 'recap' ? (
          <Recap voltar={() => setBusca({})} />
        ) : vista ? (
          <Musicas vista={vista} mes={busca.get('mes') ?? ''} lista={busca.get('lista') ?? ''} abrir={abrir} voltar={voltar} />
        ) : (
          <>
          <div className="midia__atalhos">
            <button type="button" className="midia__com" onClick={() => setBusca({ ver: 'pessoas' })}>
              <UsersRound size={18} aria-hidden /> Com quem
              <span className="midia__faces"><Rostos ids={todasPessoas().slice(0, 3).map((p) => p.id)} /></span>
            </button>
            <button type="button" className="midia__recap" onClick={() => setBusca({ ver: 'recap' })}><Sparkles size={18} aria-hidden /> Recap {anoRecap}</button>
          </div>
          <Vitrine musica={ultima && `${ultima.titulo} · ${ultima.artista}`} capaDaMusica={ultima?.capaGrande} abrirMusica={() => abrir('painel')}
            jogo={jogo?.nome} artesDoJogo={jogo && [lerImagem(chaveDoBanner(String(jogo.appid))), faixaDoJogo(jogo.appid), lerImagem(chaveDaCapa(String(jogo.appid))), capaReserva(jogo.appid)]}
            abrirJogos={() => setBusca({ ver: 'jogos' })}
            serie={assistindo[0]?.nome} arteDaSerie={imagemTmdb(assistindo[0]?.fundo, 780)} abrirSeries={() => setBusca({ ver: 'series' })}
            filme={filme?.nome} arteDoFilme={imagemTmdb(filme?.fundo, 780)} abrirFilmes={() => setBusca({ ver: 'filmes' })}
            livro={lendo?.titulo} arteDoLivro={lendo && capaDoLivro(lendo)} abrirLivros={() => setBusca({ ver: 'livros' })} />
          </>
        )}
      </div>
    </Pagina>
  );
}
