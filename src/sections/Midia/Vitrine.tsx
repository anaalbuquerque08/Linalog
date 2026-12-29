import { BookOpen, ChevronRight, Clapperboard, Gamepad2, Music, Tv } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  titulo: string;
  detalhe: string;
  icone: ReactNode;
  imagem?: string;
  grande?: boolean;
  aoAbrir?: () => void;
}

function Bloco({ titulo, detalhe, icone, imagem, grande, aoAbrir }: Props) {
  return (
    <button type="button" className={`vitrine__bloco${grande ? ' vitrine__bloco--grande' : ''}`} onClick={aoAbrir} disabled={!aoAbrir}>
      {imagem && <img src={imagem} alt="" />}
      <span className="vitrine__marca">{icone}</span>
      <span className="vitrine__texto">
        <strong>{titulo}</strong>
        <small>{detalhe}</small>
      </span>
      {aoAbrir && <ChevronRight className="vitrine__seta" size={20} aria-hidden />}
    </button>
  );
}

/** A entrada da Mídia: música, séries, filmes, livros e jogos. */
export function Vitrine({ musica, jogo, capaDaMusica, capaDoJogo, abrirMusica, abrirJogos }: {
  musica?: string;
  jogo?: string;
  capaDaMusica?: string;
  capaDoJogo?: string;
  abrirMusica: () => void;
  abrirJogos: () => void;
}) {
  return (
    <div className="vitrine">
      <Bloco grande titulo="Música" detalhe={musica ?? 'Seu Spotify'} imagem={capaDaMusica} icone={<Music size={22} aria-hidden />} aoAbrir={abrirMusica} />
      <Bloco titulo="Séries" detalhe="Em breve" icone={<Tv size={22} aria-hidden />} />
      <Bloco titulo="Filmes" detalhe="Em breve" icone={<Clapperboard size={22} aria-hidden />} />
      <Bloco titulo="Livros" detalhe="Em breve" icone={<BookOpen size={22} aria-hidden />} />
      <Bloco grande titulo="Jogos" detalhe={jogo ?? 'Sua Steam'} imagem={capaDoJogo} icone={<Gamepad2 size={22} aria-hidden />} aoAbrir={abrirJogos} />
    </div>
  );
}
