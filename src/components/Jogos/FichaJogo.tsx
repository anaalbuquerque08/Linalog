import { Bookmark, CircleCheck, Eye, EyeOff, ExternalLink, Gamepad2, Heart, Pencil, Play, RotateCcw, Star, Trash2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apagar, listar, obter, salvar } from '../../data/armazem';
import { removerImagem } from '../../data/imagens';
import { aoDesmarcar, aoMarcar, SITUACOES, type Item, type Marca } from '../../data/jogosModelo';
import { conquistas, lojaDoJogo, type Conquistas, type Loja } from '../../data/steam';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import { ArteTopo, chaveDoBanner } from './ArteTopo';
import { CapaJogo, chaveDaCapa } from './CapaJogo';
import { EditorJanela, lerEstilo, variaveisDaJanela } from './estiloJanela';
import { Janela } from './Janela';
import '../Series/Series.css';
import { PLATAFORMAS } from './NovoJogo';
import { ComQuem, Rostos } from '../Pessoas/Pessoas';
import { CampoData } from '../CampoData/CampoData';

export const horas = (minutos: number) => (minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 60).toLocaleString('pt-BR')} h`);
const data = (segundos: number) => new Date(segundos * 1000).toLocaleDateString('pt-BR');

export function marcar(id: string, mudanca: Partial<Marca>) {
  void salvar('jogos', id, { ...obter<Marca>('jogos', id), ...mudanca });
}

const ICONES = { jogando: Gamepad2, finalizado: CircleCheck, platinado: Trophy, rejogado: RotateCcw, backlog: Bookmark, jogado: Play };
const ROTULOS = { jogando: 'Jogando', finalizado: 'Finalizei', platinado: 'Platinei', rejogado: 'Rejoguei', backlog: 'Quero jogar', jogado: 'Só joguei' };

const DIFICULDADES = ['Fácil', 'Normal', 'Difícil', 'Muito difícil'];
const RECOMENDA = ['Sim, muito', 'Talvez', 'Não'];

function Chips({ titulo, opcoes, valor, aoMudar }: { titulo: string; opcoes: string[]; valor?: string; aoMudar: (v?: string) => void }) {
  return (
    <>
      <h3>{titulo}</h3>
      <div className="ficha__chips">
        {opcoes.map((o) => (
          <button key={o} type="button" aria-pressed={valor === o} onClick={() => aoMudar(valor === o ? undefined : o)}>{o}</button>
        ))}
      </div>
    </>
  );
}

function useLoja(appid?: number) {
  const [loja, setLoja] = useState<Loja>();

  useEffect(() => {
    if (appid) lojaDoJogo(appid).then(setLoja).catch(() => {});
  }, [appid]);

  return loja;
}

/** Tudo sobre um jogo, e onde a pessoa marca situação, favorito, nota, mês e listas. */
export function FichaJogo({ item, aoFechar }: { item: Item; aoFechar: () => void }) {
  const [feitas, setFeitas] = useState<Conquistas>();
  const listas = listar<{ nome: string }>('listas');
  const loja = useLoja(item.appid);
  const estilo = lerEstilo();
  const [editando, setEditando] = useState(false);
  const ano = loja?.lancamento?.match(/\d{4}/)?.[0];
  const resumo = [ano, loja?.generos?.slice(0, 2).join(', '), item.familia && 'Da família'].filter(Boolean).join(' · ') || item.manual?.plataforma;
  const terminou = ['finalizado', 'platinado', 'rejogado', 'jogado'].includes(item.estado ?? '');
  // Só as datas que fazem sentido para a situação; platinado também tem a de quando terminou.
  const porSituacao: Record<string, ['inicio' | 'fim' | 'platinadoEm' | 'rejogadoEm' | 'jogadoEm', string][]> = {
    jogando: [['inicio', 'Comecei em']],
    finalizado: [['inicio', 'Comecei em'], ['fim', 'Finalizei em']],
    platinado: [['inicio', 'Comecei em'], ['fim', 'Finalizei em'], ['platinadoEm', 'Platinei em']],
    rejogado: [['rejogadoEm', 'Rejoguei em']],
    jogado: [['jogadoEm', 'Joguei em']],

  };
  const datas = porSituacao[item.estado ?? ''] ?? [];
  const numeros = [
    item.minutos !== undefined && [horas(item.minutos), 'jogadas'],
    !!feitas?.total && [`${feitas.feitas}/${feitas.total}`, 'conquistas'],
    !!item.ultimo && [data(item.ultimo), 'última vez'],
  ].filter((n): n is string[] => Boolean(n));
  const porcentagem = feitas?.total ? Math.round((feitas.feitas / feitas.total) * 100) : 0;

  useEffect(() => {
    if (item.appid && (item.minutos || item.familia)) conquistas(item.appid).then(setFeitas).catch(() => {});
  }, [item.appid, item.minutos, item.familia]);

  const mudarSituacao = (estado: string) => {
    if (estado !== item.estado) return marcar(item.id, aoMarcar(item, estado));
    // Desfazer a platina leva junto o "finalizei" que ela mesma preencheu.
    marcar(item.id, { ...aoDesmarcar(estado), ...(estado === 'platinado' && item.fim === item.platinadoEm && { fim: undefined }) });
  };

  return (
    <Janela
      titulo={item.nome}
      aoFechar={aoFechar}
      estilo={variaveisDaJanela(estilo)}
    >
      <div className="ficha__dados jogo-ficha">
        <div className={`serie__capa jogo-capa jogo-capa--${estilo.arte}`}>
          <ArteTopo key={item.id} id={item.id} appid={item.appid} arte={estilo.arte} />
          <span className="serie__poster jogo-capa__poster"><CapaJogo item={item} /></span>
          <div className="serie__titulo">
            <strong>{item.nome}</strong>
            {resumo && <small>{resumo}</small>}
            <Rostos ids={item.com ?? []} />
          </div>
          <button type="button" className="serie__coracao jogo-capa__editar" aria-pressed={editando} aria-label="Personalizar esta janela" title="Personalizar esta janela" onClick={() => setEditando((v) => !v)}>
            <Pencil size={18} aria-hidden />
          </button>
          <button type="button" className="serie__coracao" aria-pressed={Boolean(item.favorito)} aria-label="Favorito"
            title={item.favorito ? 'Tirar dos favoritos' : 'Favoritar'} onClick={() => marcar(item.id, { favorito: !item.favorito })}>
            <Heart size={20} fill={item.favorito ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>
        {editando && (
          <EditorJanela estilo={estilo} capa={
            <div className="ficha__imagens">
              <figure>
                <ImagemEditavel editavel chave={chaveDaCapa(item.id)} rotulo="a capa" ladoMaximo={600} className="ficha__capa">
                  <CapaJogo item={item} />
                </ImagemEditavel>
                <figcaption>Capa</figcaption>
              </figure>
              <figure>
                <ImagemEditavel editavel chave={chaveDoBanner(item.id)} rotulo="o banner" ladoMaximo={1920} className="ficha__banner">
                  <ArteTopo id={item.id} appid={item.appid} arte="grande" />
                </ImagemEditavel>
                <figcaption>Banner</figcaption>
              </figure>
            </div>
          } />
        )}
        {numeros.length > 0 && (
          <div className="ficha__numeros">
            {numeros.map(([valor, rotulo]) => (
              <div key={rotulo}>
                <strong>{valor}</strong><span>{rotulo}</span>
                {rotulo === 'conquistas' && <progress value={feitas!.feitas} max={feitas!.total} aria-label={`Conquistas: ${porcentagem}%`} />}
              </div>
            ))}
          </div>
        )}

        <div className="ficha__tipo" role="group" aria-label="Tipo de jogo">
          <button type="button" aria-pressed={!item.continuo} onClick={() => marcar(item.id, { continuo: false })}>Tem final</button>
          <button type="button" aria-pressed={Boolean(item.continuo)} onClick={() => marcar(item.id, { continuo: true })}>Ongoing</button>
        </div>

        <div className="jogo-ficha__colunas">
        <div className="jogo-ficha__coluna">
        <section className="ficha__bloco">
          <h3>O que você fez nesse jogo?</h3>
          <div className="ficha__situacoes">
            {SITUACOES.map((s) => {
              const Icone = ICONES[s.valor];
              return (
                <button key={s.valor} type="button" aria-pressed={item.estado === s.valor} onClick={() => mudarSituacao(s.valor)}>
                  <Icone size={22} aria-hidden />{ROTULOS[s.valor]}
                </button>
              );
            })}
          </div>
          {item.estado ? (
            <div className="ficha__campos">
              {datas.map(([campo, rotulo]) => (
                <label key={campo}>{rotulo}
                  <CampoData value={item[campo] ?? ''}
                    onChange={(d) => marcar(item.id, { [campo]: d || undefined, ...(campo !== 'inicio' && { mes: undefined }) })} />
                </label>
              ))}
              <label>{item.estado === 'backlog' ? 'Onde vou jogar' : 'Onde joguei'}
                <select value={item.plataforma ?? item.manual?.plataforma ?? 'Steam'} onChange={(e) => marcar(item.id, { plataforma: e.target.value })}>
                  {['Steam', ...PLATAFORMAS].map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
            </div>
          ) : (
            <p className="ficha__resumo ficha__dica">Toque em uma opção para anotar as datas.</p>
          )}
        </section>

        <section className="ficha__bloco">
          <h3>Joguei com</h3>
          <ComQuem marcadas={item.com ?? []} mudar={(com) => marcar(item.id, { com })} />
        </section>

        </div>
        <div className="jogo-ficha__coluna">
        <section className="ficha__bloco">
          <h3>O que você achou?</h3>
          <div className="ficha__estrelas" role="group" aria-label="Minha nota">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${n} de 5`} aria-pressed={item.nota === n} onClick={() => marcar(item.id, { nota: item.nota === n ? undefined : n })}>
                <Star size={30} strokeWidth={1.5} fill={n <= (item.nota ?? 0) ? 'currentColor' : 'none'} aria-hidden />
              </button>
            ))}
          </div>
          {terminou && (
            <div className="ficha__par">
              <div><Chips titulo="Dificuldade" opcoes={DIFICULDADES} valor={item.dificuldade} aoMudar={(dificuldade) => marcar(item.id, { dificuldade })} /></div>
              <div><Chips titulo="Recomendaria?" opcoes={RECOMENDA} valor={item.recomenda} aoMudar={(recomenda) => marcar(item.id, { recomenda })} /></div>
            </div>
          )}
          <textarea rows={4} maxLength={5000} aria-label="Minha resenha" placeholder="Minha resenha…" defaultValue={item.comentario ?? ''}
            onChange={(e) => marcar(item.id, { comentario: e.target.value, comentarioEm: Date.now() })} />
        </section>

        </div>
        </div>

        <details className="ficha__mais">
          <summary>Listas e opções</summary>
          <div className="ficha__dados">
            {(item.familia || item.manual) && (
              <label>Horas jogadas
                <input type="number" min="0" max="100000" step="any" defaultValue={item.minutos ? Math.round(item.minutos / 6) / 10 : ''}
                  onChange={(e) => marcar(item.id, { minutos: Math.round(Number(e.target.value) * 60) || undefined })} />
              </label>
            )}
            {listas.length > 0 && (
              <>
                <h3>Minhas listas</h3>
                <div className="ficha__chips">
                  {listas.map((l) => {
                    const dentro = item.listas?.includes(l.id) ?? false;
                    return (
                      <button key={l.id} type="button" aria-pressed={dentro}
                        onClick={() => marcar(item.id, { listas: dentro ? item.listas!.filter((x) => x !== l.id) : [...(item.listas ?? []), l.id] })}>
                        {l.dados.nome}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="ficha__rodape">
              {item.appid && (
                <a href={`https://store.steampowered.com/app/${item.appid}`} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden /> Ver na Steam</a>
              )}
              {item.manual ? (
                <button type="button" onClick={() => {
                  if (!confirm(`Apagar ${item.nome}?`)) return;
                  void removerImagem(chaveDaCapa(item.id));
                  void apagar('jogos', item.id);
                  aoFechar();
                }}><Trash2 size={16} aria-hidden /> Apagar jogo</button>
              ) : (
                <button type="button" onClick={() => { marcar(item.id, { oculto: !item.oculto }); aoFechar(); }}>
                  {item.oculto ? <><Eye size={16} aria-hidden /> Mostrar de novo</> : <><EyeOff size={16} aria-hidden /> Esconder este jogo</>}
                </button>
              )}
            </div>
          </div>
        </details>
      </div>
    </Janela>
  );
}
