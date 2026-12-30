// O cartão "Destaque": um queridinho (série, filme, jogo ou livro) escolhido pela pessoa para a tela Hoje.
import { BookOpen, Clapperboard, Gamepad2, Heart, Tv } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { listar, obter, salvar } from '../../data/armazem';
import type { Filme } from '../../data/filmesModelo';
import { juntar, type Marca } from '../../data/jogosModelo';
import { capaDoLivro, type Livro } from '../../data/livrosModelo';
import type { Serie } from '../../data/seriesModelo';
import { biblioteca, capaReserva, steamDisponivel, steamId, type Biblioteca } from '../../data/steam';
import { imagemTmdb } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';
import './UltimoJogo.css';

const TIPOS = { serie: ['Série', 'Série queridinha'], filme: ['Filme', 'Filme queridinho'], jogo: ['Jogo', 'Jogo queridinho'], livro: ['Livro', 'Livro queridinho'] } as const;
type Tipo = keyof typeof TIPOS;
const ICONES = { serie: Tv, filme: Clapperboard, jogo: Gamepad2, livro: BookOpen };
type Favorito = { id: string; nome: string; arte?: string; link: string };
type Escolha = { tipo?: Tipo; ids?: Partial<Record<Tipo, string>> };

export function Destaque({ editando }: { editando?: boolean }) {
  useVersaoDados();
  const [steam, setSteam] = useState<Biblioteca | null>(null);
  useEffect(() => {
    if (steamDisponivel && steamId()) biblioteca().then(setSteam).catch(() => {});
  }, []);

  const favoritos: Record<Tipo, Favorito[]> = {
    serie: listar<Serie>('series').filter((s) => s.dados.favorita)
      .map((s) => ({ id: s.id, nome: s.dados.nome, arte: imagemTmdb(s.dados.fundo, 780) ?? imagemTmdb(s.dados.capa, 342), link: `/midia?ver=series&serie=${s.id}` })),
    filme: listar<Filme>('filmes').filter((f) => f.dados.favorito)
      .map((f) => ({ id: f.id, nome: f.dados.nome, arte: imagemTmdb(f.dados.fundo, 780) ?? imagemTmdb(f.dados.capa, 342), link: '/midia?ver=filmes' })),
    jogo: juntar(steam?.jogos ?? [], new Map(listar<Marca>('jogos').map((r) => [r.id, r.dados]))).filter((j) => j.favorito && !j.oculto)
      .map((j) => ({ id: j.id, nome: j.nome, arte: j.appid ? capaReserva(j.appid) : undefined, link: '/midia?ver=jogos' })),
    livro: listar<Livro>('livros').filter((l) => l.dados.favorito)
      .map((l) => ({ id: l.id, nome: l.dados.titulo, arte: capaDoLivro(l.dados), link: `/midia?ver=livros&livro=${l.id}` })),
  };

  const escolha = obter<Escolha>('config', 'destaque') ?? {};
  const tipos = (Object.keys(TIPOS) as Tipo[]).filter((t) => favoritos[t].length);
  const tipo = escolha.tipo && TIPOS[escolha.tipo] ? escolha.tipo : tipos[0];
  const lista = tipo ? favoritos[tipo] : [];
  const item = lista.find((f) => f.id === escolha.ids?.[tipo!]) ?? lista[0];
  const gravar = (nova: Escolha) => void salvar('config', 'destaque', { ...escolha, ...nova });

  return (
    <>
    <section className={editando ? 'cartao ultimo-jogo destaque destaque--editando' : 'cartao ultimo-jogo destaque'}>
      {item && tipo === 'livro' ? (
        <Link className="ultima-leitura__arte" to={item.link} aria-label={item.nome} style={item.arte ? ({ '--capa': `url("${item.arte}")` } as CSSProperties) : undefined}>
          {item.arte ? <img src={item.arte} alt="" /> : <Heart size={48} aria-hidden />}
        </Link>
      ) : item?.arte ? (
        <Link to={item.link} aria-label={item.nome}><img src={item.arte} alt="" /></Link>
      ) : (
        <Heart className="ultimo-jogo__icone" size={48} aria-hidden />
      )}
      <div className="ultimo-jogo__texto">
        <span className="ultimo-jogo__selo"><Heart size={18} aria-hidden /> {tipo ? TIPOS[tipo][1] : 'Destaque'}</span>
        {item ? <h2><Link to={item.link}>{item.nome}</Link></h2> : <p>Toque no coração de {tipo === 'serie' ? 'uma série' : tipo ? `um ${TIPOS[tipo][0].toLowerCase()}` : 'uma série, filme, jogo ou livro'} para aparecer aqui.</p>}
      </div>
    </section>
    {/* A escolha só aparece ao editar a tela, por cima do véu de arrastar. */}
    {editando && (
      <div className="destaque__escolha">
        <div className="destaque__tipos">
          {(Object.keys(TIPOS) as Tipo[]).map((t) => {
            const Icone = ICONES[t];
            return (
              <button key={t} type="button" aria-pressed={t === tipo} onClick={() => gravar({ tipo: t })}>
                <Icone size={18} aria-hidden />{TIPOS[t][0]}
              </button>
            );
          })}
        </div>
        {lista.length > 1 && (
          <select aria-label="Qual mostrar" value={item!.id} onChange={(e) => gravar({ tipo, ids: { ...escolha.ids, [tipo!]: e.target.value } })}>
            {lista.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        )}
      </div>
    )}
    </>
  );
}
