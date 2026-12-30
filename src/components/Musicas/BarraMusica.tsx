import { Play, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Aviso } from '../Aviso/Aviso';
import { procurar, tocar, type Tocavel } from '../../data/spotify';
import { AcoesMusica } from './AcoesMusica';

type Achados = Awaited<ReturnType<typeof procurar>>;

const GRUPOS = [
  { campo: 'musicas', titulo: 'Músicas', inteiro: false },
  { campo: 'albuns', titulo: 'Álbuns', inteiro: true },
  { campo: 'playlists', titulo: 'Playlists', inteiro: true },
] as const;

/** Procura no Spotify e manda tocar com um toque. */
export function BarraMusica() {
  const [busca, setBusca] = useState('');
  const [achados, setAchados] = useState<Achados>();
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const termo = busca.trim();

  // Espera a pessoa parar de digitar antes de perguntar ao Spotify.
  useEffect(() => {
    setAchados(undefined);
    setAviso('');
    if (termo.length < 2) return;
    let vale = true;
    const espera = setTimeout(() => {
      procurar(termo).then(
        (a) => {
          if (!vale) return;
          setAchados(a);
          if (GRUPOS.every((g) => a[g.campo].length === 0)) setAviso('Nada encontrado.');
        },
        () => vale && setAviso('Não consegui pesquisar agora.'),
      );
    }, 400);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [termo]);

  const escolher = (item: Tocavel, inteiro: boolean) => {
    setErro('');
    tocar(inteiro ? { contexto: item.uri } : { uri: item.uri }).then(() => setBusca(''), (e: Error) => setErro(e.message));
  };

  return (
    <div className="pesquisa" onKeyDown={(e) => e.key === 'Escape' && setBusca('')}>
      <div className="pesquisa__barra">
        <Search size={19} aria-hidden />
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="O que você quer ouvir?"
          aria-label="Pesquisar no Spotify" autoComplete="off" />
        {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar a pesquisa"><X size={16} aria-hidden /></button>}
      </div>
      {termo.length >= 2 && (
        <div className="pesquisa__painel">
          {aviso && <p className="pesquisa__aviso" role="status">{aviso}</p>}
          <Aviso texto={erro} />
          {!achados && !aviso && <div className="pesquisa__espera" role="status" aria-label="Procurando…"><i /><i /><i /></div>}
          {achados && GRUPOS.map((g) => achados[g.campo].length > 0 && (
            <section key={g.campo}>
              <p className="pesquisa__aviso">{g.titulo}</p>
              <ul className="achados achados--disco">
                {achados[g.campo].map((item) => (
                  <li key={item.uri}>
                    <button type="button" onClick={() => escolher(item, g.inteiro)} aria-label={`Tocar ${item.nome}`}>
                      {item.imagem && <img src={item.imagem} alt="" loading="lazy" />}
                      <span>
                        <strong>{item.nome}</strong>
                        {item.detalhe && <small>{item.detalhe}</small>}
                      </span>
                      <b aria-hidden><Play size={16} fill="currentColor" /></b>
                    </button>
                    <AcoesMusica uri={item.uri} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
