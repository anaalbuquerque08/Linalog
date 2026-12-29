import { Music } from 'lucide-react';
import type { Tocavel } from '../../data/spotify';
import { AcoesMusica } from './AcoesMusica';

const tempo = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export function Faixas({ itens, aoTocar }: { itens: Tocavel[]; aoTocar: (item: Tocavel) => void }) {
  return (
    <ul className="faixas">
      {itens.map((m, n) => (
        <li key={`${m.uri}-${n}`}>
          <button type="button" onClick={() => aoTocar(m)} aria-label={`Tocar ${m.nome}`}>
            {m.imagem ? <img src={m.imagem} alt="" loading="lazy" /> : <i><Music size={18} aria-hidden /></i>}
            <span className="musicas__texto">
              <strong>{m.nome}</strong>
              {m.detalhe && <span>{m.detalhe}</span>}
            </span>
            {m.duracao !== undefined && <span className="musicas__lado">{tempo(m.duracao)}</span>}
          </button>
          <AcoesMusica uri={m.uri} />
        </li>
      ))}
    </ul>
  );
}
