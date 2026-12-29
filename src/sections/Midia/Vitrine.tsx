import { BookOpen, ChevronRight, Clapperboard, Gamepad2, Music, Tv } from 'lucide-react';
import { useState, type ReactNode } from 'react';

interface Props {
  titulo: string;
  detalhe: string;
  icone: ReactNode;
  /** Em ordem de preferência: se uma não carregar, vai a próxima. */
  imagens?: (string | undefined)[];
  grande?: boolean;
  aoAbrir?: () => void;
}

function Bloco({ titulo, detalhe, icone, imagens = [], grande, aoAbrir }: Props) {
  const [falhas, setFalhas] = useState<string[]>([]);
  const imagem = imagens.find((i) => i && !falhas.includes(i));

  return (
    <button type="button" className={`vitrine__bloco${grande ? ' vitrine__bloco--grande' : ''}`} onClick={aoAbrir} disabled={!aoAbrir}>
      {imagem && <img src={imagem} alt="" onError={() => setFalhas((f) => [...f, imagem])} />}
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
export function Vitrine({ musica, jogo, capaDaMusica, artesDoJogo, abrirMusica, abrirJogos }: {
  musica?: string;
  jogo?: string;
  capaDaMusica?: string;
  artesDoJogo?: (string | undefined)[];
  abrirMusica: () => void;
  abrirJogos: () => void;
}) {
  return (
    <div className="vitrine">
      <Bloco grande titulo="Música" detalhe={musica ?? 'Seu Spotify'} imagens={[capaDaMusica]} icone={<Music size={22} aria-hidden />} aoAbrir={abrirMusica} />
      <Bloco titulo="Séries" detalhe="Em breve" icone={<Tv size={22} aria-hidden />} />
      <Bloco titulo="Filmes" detalhe="Em breve" icone={<Clapperboard size={22} aria-hidden />} />
      <Bloco titulo="Livros" detalhe="Em breve" icone={<BookOpen size={22} aria-hidden />} />
      <Bloco grande titulo="Jogos" detalhe={jogo ?? 'Sua Steam'} imagens={artesDoJogo} icone={<Gamepad2 size={22} aria-hidden />} aoAbrir={abrirJogos} />
    </div>
  );
}
