import { useSearchParams } from 'react-router';
import type { Secao } from '../../app/secoes';
import { Jogos } from '../../components/Jogos/Jogos';
import { Musicas, type Vista } from '../../components/Musicas/Musicas';
import { Pagina } from '../../components/Pagina/Pagina';
import { obter } from '../../data/armazem';
import { historico } from '../../data/musicas';
import { chaveDoBanner } from '../../components/Jogos/ArteTopo';
import { capaReserva, faixaDoJogo } from '../../data/steam';
import { lerImagem } from '../../data/imagens';
import { chaveDaCapa } from '../../components/Jogos/CapaJogo';
import { useVersaoDados } from '../../data/useDados';
import { Vitrine } from './Vitrine';
import './Midia.css';

export default function Midia({ secao }: { secao: Secao }) {
  // O endereço guarda onde a pessoa está, para o botão de voltar do navegador funcionar.
  const [busca, setBusca] = useSearchParams();
  const vista = busca.get('ver') as Vista | 'jogos' | null;
  useVersaoDados();
  const ultima = historico()[0];
  const jogo = obter<{ ultimo?: { appid: number; nome: string } }>('config', 'steam')?.ultimo;

  const abrir = (ver: Vista, item?: string) => setBusca(item ? { ver, [ver === 'playlist' ? 'lista' : 'mes']: item } : { ver });
  const voltar = () => setBusca(vista === 'mes' ? { ver: 'meses' } : vista === 'painel' ? {} : { ver: 'painel' });

  return (
    <Pagina titulo={vista === 'jogos' ? 'Jogos' : vista ? 'Música' : secao.rotulo}>
      <div className="secao-midia">
        {vista === 'jogos' ? (
          <Jogos voltar={() => setBusca({})} />
        ) : vista ? (
          <Musicas vista={vista} mes={busca.get('mes') ?? ''} lista={busca.get('lista') ?? ''} abrir={abrir} voltar={voltar} />
        ) : (
          <Vitrine musica={ultima && `${ultima.titulo} · ${ultima.artista}`} capaDaMusica={ultima?.capaGrande} abrirMusica={() => abrir('painel')}
            jogo={jogo?.nome} artesDoJogo={jogo && [lerImagem(chaveDoBanner(String(jogo.appid))), faixaDoJogo(jogo.appid), lerImagem(chaveDaCapa(String(jogo.appid))), capaReserva(jogo.appid)]}
            abrirJogos={() => setBusca({ ver: 'jogos' })} />
        )}
      </div>
    </Pagina>
  );
}
