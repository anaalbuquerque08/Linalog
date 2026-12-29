import { BookOpen, Clapperboard, Gamepad2 } from 'lucide-react';
import { useSearchParams } from 'react-router';
import type { Secao } from '../../app/secoes';
import { Capa } from '../../components/Capa/Capa';
import { Jogos } from '../../components/Jogos/Jogos';
import { Musicas, type Vista } from '../../components/Musicas/Musicas';
import { Pagina } from '../../components/Pagina/Pagina';
import { historico } from '../../data/musicas';
import { useVersaoDados } from '../../data/useDados';
import './Midia.css';

export default function Midia({ secao }: { secao: Secao }) {
  // O endereço guarda onde a pessoa está, para o botão de voltar do navegador funcionar.
  const [busca, setBusca] = useSearchParams();
  const vista = busca.get('ver') as Vista | 'jogos' | null;
  useVersaoDados();
  const ultima = historico()[0];

  const abrir = (ver: Vista, mes?: string) => setBusca(mes ? { ver, mes } : { ver });
  const voltar = () => setBusca(vista === 'mes' ? { ver: 'meses' } : vista === 'painel' ? {} : { ver: 'painel' });

  return (
    <Pagina titulo={vista === 'jogos' ? 'Jogos' : vista ? 'Música' : secao.rotulo}>
      <div className="secao-midia">
        {vista === 'jogos' ? (
          <Jogos voltar={() => setBusca({})} />
        ) : vista ? (
          <Musicas vista={vista} mes={busca.get('mes') ?? ''} abrir={abrir} voltar={voltar} />
        ) : (
          <div className="capas">
            <Capa titulo="Música" detalhe="Seu Spotify" imagem={ultima?.capaGrande} aoAbrir={() => abrir('painel')} />
            <Capa titulo="Séries e filmes" detalhe="Em breve" icone={<Clapperboard size={32} aria-hidden />} />
            <Capa titulo="Livros" detalhe="Em breve" icone={<BookOpen size={32} aria-hidden />} />
            <Capa titulo="Jogos" detalhe="Sua Steam" icone={<Gamepad2 size={32} aria-hidden />} aoAbrir={() => setBusca({ ver: 'jogos' })} />
          </div>
        )}
      </div>
    </Pagina>
  );
}
