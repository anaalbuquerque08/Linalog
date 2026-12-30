import { Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Item } from '../../data/jogosModelo';
import { lojaDoJogo, resenhasDaSteam, resenhasGuardadas, type Resenha } from '../../data/steam';
import { CapaJogo } from './CapaJogo';
import { horas } from './FichaJogo';
import { TituloDobravel, useDobra } from './TituloDobravel';

const A_VISTA = 3;

function Texto({ texto }: { texto: string }) {
  const [inteiro, setInteiro] = useState(false);
  return (
    <>
      <p className={inteiro ? undefined : 'resenha__curta'}>{texto}</p>
      {(texto.length > 240 || texto.split('\n').length > 3) && <button type="button" className="resenha__mais" onClick={() => setInteiro((v) => !v)}>{inteiro ? 'Ver menos' : 'Ler tudo'}</button>}
    </>
  );
}

/** Nome do jogo que não está na biblioteca vem da loja. */
function Nome({ appid }: { appid: number }) {
  const [nome, setNome] = useState('');
  useEffect(() => {
    lojaDoJogo(appid).then((l) => setNome(l.nome ?? '')).catch(() => {});
  }, [appid]);
  return <>{nome || 'Jogo da Steam'}</>;
}

/** O que a pessoa escreveu aqui e o que já publicou na Steam. */
export function Resenhas({ itens, conectada, versao, abrir }: { itens: Item[]; conectada: boolean; versao: number; abrir: (id: string) => void }) {
  const [daSteam, setDaSteam] = useState<Resenha[]>(resenhasGuardadas);
  const [aviso, setAviso] = useState('');
  const [limite, setLimite] = useState(A_VISTA);
  const [aberta, alternar] = useDobra('resenhas');

  // `versao` muda quando a pessoa toca em sincronizar.
  useEffect(() => {
    if (!conectada) return;
    let vale = true;
    setAviso('');
    resenhasDaSteam(versao > 0)
      .then((lista) => vale && setDaSteam(lista))
      .catch((e: Error) => vale && setAviso(e.message === 'Pedido desconhecido.'
        ? 'Para trazer as resenhas da Steam, publique o código novo da ponte no Supabase.'
        : e.message));
    return () => void (vale = false);
  }, [conectada, versao]);

  // As escritas por último vêm primeiro; as da Steam já chegam nessa ordem.
  const daqui = itens.filter((i) => i.comentario?.trim()).sort((a, b) => (b.comentarioEm ?? 0) - (a.comentarioEm ?? 0));
  const total = daqui.length + daSteam.length;
  const item = (appid: number) => itens.find((i) => i.appid === appid);

  return (
    <section className="jogos__secao">
      <TituloDobravel aberta={aberta} alternar={alternar}>Minhas resenhas · {total}</TituloDobravel>
      {aberta && (
        <>
          {aviso && <p className="jogos__nota" role="status">{aviso}</p>}
          {total === 0 && !aviso && <p className="jogos__nota">Abra um jogo e escreva a sua resenha.</p>}
          <ul className="resenhas">
            {daqui.slice(0, limite).map((i) => (
              <li key={i.id} className="resenha">
                <button type="button" className="resenha__capa" onClick={() => abrir(i.id)} aria-label={`Abrir ${i.nome}`}>
                  <CapaJogo item={i} />
                </button>
                <div className="resenha__corpo">
                  <h3>{i.nome}</h3>
                  <p className="resenha__ficha">
                    {i.nota && (
                      <span className="resenha__nota" aria-label={`${i.nota} de 5`}>
                        {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} fill={n <= i.nota! ? 'currentColor' : 'none'} aria-hidden />)}
                      </span>
                    )}
                    {i.minutos !== undefined && <span>{horas(i.minutos)}</span>}
                  </p>
                  <Texto texto={i.comentario!.trim()} />
                </div>
              </li>
            ))}
            {daSteam.slice(0, Math.max(0, limite - daqui.length)).map((r) => {
              const meu = item(r.appid);
              return (
                <li key={`steam-${r.appid}`} className="resenha">
                  <button type="button" className="resenha__capa" disabled={!meu} onClick={() => abrir(meu!.id)} aria-label="Abrir o jogo">
                    <CapaJogo item={meu ?? { id: String(r.appid), appid: r.appid, nome: '' }} />
                  </button>
                  <div className="resenha__corpo">
                    <h3>{meu?.nome ?? <Nome appid={r.appid} />}</h3>
                    <p className="resenha__ficha">
                      <span className={`resenha__voto${r.recomenda ? '' : ' resenha__voto--nao'}`}>
                        {r.recomenda ? <ThumbsUp size={13} aria-hidden /> : <ThumbsDown size={13} aria-hidden />}
                        {r.recomenda ? 'Recomendado' : 'Não recomendado'}
                      </span>
                      {r.horas && <span>{r.horas} h</span>}
                    </p>
                    <Texto texto={r.texto} />
                    <small>Steam{r.data && ` · ${r.data.replace(/\.$/, '')}`}</small>
                  </div>
                </li>
              );
            })}
          </ul>
          {total > A_VISTA && (
            <button type="button" className="jogos__link" onClick={() => setLimite(limite < total ? total : A_VISTA)}>
              {limite < total ? `Ver todas (${total})` : 'Ver menos'}
            </button>
          )}
        </>
      )}
    </section>
  );
}

