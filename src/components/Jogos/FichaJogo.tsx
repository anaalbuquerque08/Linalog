import { Eye, EyeOff, ExternalLink, Heart, Pencil, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apagar, listar, obter, salvar } from '../../data/armazem';
import { removerImagem } from '../../data/imagens';
import { aoDesmarcar, aoMarcar, SITUACOES, type Item, type Marca } from '../../data/jogosModelo';
import { capaReserva, conquistas, lojaDoJogo, type Conquistas, type Loja } from '../../data/steam';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import { CapaJogo, chaveDaCapa } from './CapaJogo';
import { EditorJanela, lerEstilo, variaveisDaJanela } from './estiloJanela';
import { Janela } from './Janela';
import { PLATAFORMAS } from './NovoJogo';

export const horas = (minutos: number) => (minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 60).toLocaleString('pt-BR')} h`);
const data = (segundos: number) => new Date(segundos * 1000).toLocaleDateString('pt-BR');

export function marcar(id: string, mudanca: Partial<Marca>) {
  void salvar('jogos', id, { ...obter<Marca>('jogos', id), ...mudanca });
}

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
  const [semArte, setSemArte] = useState(false);
  const listas = listar<{ nome: string }>('listas');
  const loja = useLoja(item.appid);
  const estilo = lerEstilo();
  const [editando, setEditando] = useState(false);
  const ano = loja?.lancamento?.match(/\d{4}/)?.[0];
  const resumo = [ano, loja?.generos?.slice(0, 2).join(', '), item.familia && 'Da família'].filter(Boolean).join(' · ') || item.manual?.plataforma;
  const terminou = ['finalizado', 'platinado', 'rejogado', 'jogado'].includes(item.estado ?? '');
  const dataDaSituacao = ({ finalizado: ['fim', 'Terminei em'], platinado: ['platinadoEm', 'Platinado em'], rejogado: ['rejogadoEm', 'Rejoguei em'], jogado: ['jogadoEm', 'Joguei em'] } as const)[
    item.estado as 'finalizado'
  ];
  const numeros = [
    item.minutos !== undefined && [horas(item.minutos), 'jogadas'],
    !!feitas?.total && [`${feitas.feitas}/${feitas.total}`, 'conquistas'],
    !!item.ultimo && [data(item.ultimo), 'última vez'],
  ].filter((n): n is string[] => Boolean(n));
  const porcentagem = feitas?.total ? Math.round((feitas.feitas / feitas.total) * 100) : 0;

  useEffect(() => {
    if (item.appid && (item.minutos || item.familia)) conquistas(item.appid).then(setFeitas).catch(() => {});
  }, [item.appid, item.minutos, item.familia]);

  const mudarSituacao = (estado: string) => marcar(item.id, estado === item.estado ? aoDesmarcar(estado) : aoMarcar(item, estado));

  return (
    <Janela
      titulo={item.nome}
      aoFechar={aoFechar}
      estilo={variaveisDaJanela(estilo)}
      topo={item.appid && !semArte && estilo.arte !== 'sem' ? <img className={`ficha__arte ficha__arte--${estilo.arte}`} src={capaReserva(item.appid)} alt="" onError={() => setSemArte(true)} /> : undefined}
      acao={
        <>
        <button type="button" aria-pressed={editando} aria-label="Personalizar esta janela" title="Personalizar esta janela" onClick={() => setEditando((v) => !v)}>
          <Pencil size={16} aria-hidden />
        </button>
        <button type="button" className="ficha__coracao" aria-pressed={Boolean(item.favorito)} aria-label="Favorito"
          title={item.favorito ? 'Tirar dos favoritos' : 'Favoritar'} onClick={() => marcar(item.id, { favorito: !item.favorito })}>
          <Heart size={18} fill={item.favorito ? 'currentColor' : 'none'} aria-hidden />
        </button>
        </>
      }
    >
      <div className="ficha__dados">
        {editando && (
          <EditorJanela estilo={estilo} capa={
            <ImagemEditavel editavel chave={chaveDaCapa(item.id)} rotulo="a capa" ladoMaximo={600} className="ficha__capa">
              <CapaJogo item={item} />
            </ImagemEditavel>
          } />
        )}
        {resumo && <p className="ficha__resumo">{resumo}</p>}


        {numeros.length > 0 && (
          <div className="ficha__numeros">
            {numeros.map(([valor, rotulo]) => (
              <div key={rotulo}><strong>{valor}</strong><span>{rotulo}</span></div>
            ))}
          </div>
        )}
        {!!feitas?.total && <progress value={feitas.feitas} max={feitas.total} aria-label={`Conquistas: ${porcentagem}%`} />}

        <div className="ficha__chips" role="group" aria-label="Situação">
          {SITUACOES.map((s) => (
            <button key={s.valor} type="button" aria-pressed={item.estado === s.valor} onClick={() => mudarSituacao(s.valor)}>
              {s.valor === 'backlog' ? 'Backlog' : s.rotulo}
            </button>
          ))}
        </div>

        {item.estado ? (
          <div className="ficha__situacao">
            <div className="ficha__campos">
              {['jogando', 'finalizado', 'platinado'].includes(item.estado) && (
                <label>Comecei em
                  <input type="date" value={item.inicio ?? ''} onChange={(e) => marcar(item.id, { inicio: e.target.value || undefined })} />
                </label>
              )}
              {dataDaSituacao && (
                <label>{dataDaSituacao[1]}
                  <input type="date" value={item[dataDaSituacao[0]] ?? ''} onChange={(e) => marcar(item.id, { [dataDaSituacao[0]]: e.target.value || undefined, mes: undefined })} />
                </label>
              )}
              <label>{item.estado === 'backlog' ? 'Onde vou jogar' : 'Onde joguei'}
                <select value={item.plataforma ?? item.manual?.plataforma ?? 'Steam'} onChange={(e) => marcar(item.id, { plataforma: e.target.value })}>
                  {['Steam', ...PLATAFORMAS].map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
            </div>
            {terminou && (
              <div className="ficha__par">
                <div><Chips titulo="Dificuldade" opcoes={DIFICULDADES} valor={item.dificuldade} aoMudar={(dificuldade) => marcar(item.id, { dificuldade })} /></div>
                <div><Chips titulo="Recomendaria?" opcoes={RECOMENDA} valor={item.recomenda} aoMudar={(recomenda) => marcar(item.id, { recomenda })} /></div>
              </div>
            )}
          </div>
        ) : (
          <p className="ficha__resumo ficha__dica">Marque a situação para preencher datas, onde jogou e o resto.</p>
        )}

        <div className="ficha__estrelas" role="group" aria-label="Minha nota">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} de 5`} aria-pressed={item.nota === n} onClick={() => marcar(item.id, { nota: item.nota === n ? undefined : n })}>
              <Star size={24} strokeWidth={1.5} fill={n <= (item.nota ?? 0) ? 'currentColor' : 'none'} aria-hidden />
            </button>
          ))}
        </div>

        <textarea rows={4} maxLength={5000} aria-label="Minha resenha" placeholder="Minha resenha…" defaultValue={item.comentario ?? ''}
          onChange={(e) => marcar(item.id, { comentario: e.target.value, comentarioEm: Date.now() })} />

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
