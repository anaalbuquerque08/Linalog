import { Bookmark, CalendarCheck, CalendarClock, CalendarDays, CalendarOff, Check, ChevronDown, Circle, CheckCheck, Heart, Pause, Play, RotateCcw, Trash2, Trophy, UsersRound } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { apagar, listar, obter, salvar } from '../../data/armazem';
import { acompanharEpisodios, apagarVez, atualizarSerie, dataDaVez, datarVez, CATEGORIAS_EXTRAS, categoriasDe, lugaresDe,  exibidosDe, marcadosEm, redatar, marcarEpisodios, mudarSituacao, ondeVer, recencia, rever, SITUACOES_SERIE, vezesRevista, viASerieToda, vistosDe, type Serie, type Temporada } from '../../data/seriesModelo';
import { detalhesDaSerie, episodiosDaTemporada, episodiosGuardados, imagemTmdb, type Detalhes, type Episodio } from '../../data/tmdb';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { dataDoFilme } from '../../data/filmesModelo';
import { lembrar } from '../../data/desfazer';
import { Desfazer } from '../Desfazer/Desfazer';
import { ComQuem, Rostos } from '../Pessoas/Pessoas';
import { lerGeneros } from '../../data/generos';
import { aplicarTrocas } from '../../data/generosModelo';
import { Generos } from './Generos';
import { Opiniao } from './Opiniao';
import { EscolheData } from './EscolheData';
import { Icone, logosDe } from './Servicos';

/** Parte sempre do que está guardado, para dois toques seguidos não se atropelarem. */
export function mudar(id: string, como: (s: Serie) => Serie) {
  const atual = obter<Serie>('series', id);
  if (!atual) return;
  const nova = como(atual);
  const agora = Date.now();
  // Marcar coisa antiga, ou sem data, não faz a série passar na frente.
  const hoje = new Date(agora).toLocaleDateString('sv');
  const assistiu = marcadosEm(nova, hoje) > marcadosEm(atual, hoje);
  lembrar('series', id, atual, nova);
  void salvar('series', id, { ...nova, vistoEm: assistiu ? agora : recencia(atual), mexida: agora });
}

const ABAS = [
  { valor: 'episodios', rotulo: 'Episódios' },
  { valor: 'sobre', rotulo: 'Sobre' },
  { valor: 'opiniao', rotulo: 'Minha opinião' },
] as const;

const ICONES = { assistindo: Play, quero: Bookmark, emdia: CheckCheck, finalizada: Trophy, parei: Pause };

const ESTE_ANO = new Date().getFullYear();
const ANOS = Array.from({ length: 12 }, (_, n) => String(ESTE_ANO - n));
/** "hoje", "amanhã", "em 12 dias". */
const quandoSai = (data: string) => {
  const dias = Math.round((Date.parse(data) - Date.parse(new Date().toLocaleDateString('sv'))) / 86_400_000);
  return dias <= 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`;
};
const dia = dataDoFilme;

/** Os anos em botões, no lugar da lista do navegador. */
export function EscolheAno({ valor, semData, aoEscolher }: { valor?: string; semData?: boolean; aoEscolher: (ano: string) => void }) {
  return (
    <div className="eps__anos" role="group" aria-label="Escolher o ano">
      {ANOS.map((a) => <button key={a} type="button" aria-pressed={valor === a} onClick={() => aoEscolher(a)}>{a}</button>)}
      <label className="eps__anos-outro">Outro ano
        <input type="text" inputMode="numeric" maxLength={4} placeholder="Ex.: 2012" defaultValue={valor && !ANOS.includes(valor) ? valor : ''} onChange={(e) => {
          const ano = Number(e.target.value);
          if (ano >= 1900 && ano <= new Date().getFullYear()) aoEscolher(e.target.value);
        }} />
      </label>
      {semData && <button type="button" className="eps__anos-sem" onClick={() => aoEscolher('')}>Deixar sem data</button>}
    </div>
  );
}

/** Um toque para a série inteira, com quem estava junto. */
function SerieToda({ id, serie }: { id: string; serie: Serie }) {
  const [aberta, setAberta] = useState(false);
  const [quem, setQuem] = useState<string[]>([]);
  const [data, setData] = useState('');
  const [escolhendo, setEscolhendo] = useState(false);
  return (
    <>
      <button type="button" className="serie__reassistindo" aria-expanded={aberta} onClick={() => setAberta(!aberta)}><CheckCheck size={16} aria-hidden /> Vi a série toda</button>
      {aberta && (
        <div className="filme__corrigir">
          <span>Com quem? (pode deixar em branco)</span>
          <ComQuem marcadas={quem} mudar={setQuem} />
          <button type="button" className="quando__pronto" aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)}>Data: {dia(data)}</button>
          {escolhendo && <EscolheData valor={data} aoEscolher={setData} aoFechar={() => setEscolhendo(false)} />}
          <button type="button" className="quando__pronto" onClick={() => {
            if (!confirm(`Marcar todas as temporadas de ${serie.nome} como vistas${quem.length ? ', com quem você escolheu' : ''}${data ? `, em ${dia(data)}` : ''}?`)) return;
            mudar(id, (s) => viASerieToda(s, quem, data));
            setAberta(false);
          }}>Marcar a série toda</button>
        </div>
      )}
    </>
  );
}

/** Cada vez que a pessoa assistiu vira um botão com a data; toca nele para mudar. */
function DatasDasVezes({ id, serie, temporada, numeros, aoFechar }: { id: string; serie: Serie; temporada: number; numeros: number[]; aoFechar: () => void }) {
  const [escolhida, setVez] = useState(0);
  const total = 1 + Math.max(0, ...numeros.map((n) => serie.revisoes?.[`${temporada}:${n}`]?.length ?? 0));
  const vez = Math.min(escolhida, total - 1);
  const datasDe = (v: number) => [...new Set(numeros.map((n) => dataDaVez(serie, temporada, n, v)).filter((d) => d !== undefined))];
  const datas = datasDe(vez);
  /** Põe a data escolhida aqui em tudo o que já foi visto: na temporada ou na série inteira. */
  const repetir = (serieToda: boolean) => {
    if (!confirm(`Colocar ${dia(datas[0]!)} em todos os episódios vistos ${serieToda ? 'da série' : 'desta temporada'}? As datas que já existem serão trocadas.`)) return;
    mudar(id, (s) => Object.entries(s.vistos).filter(([t]) => serieToda || Number(t) === temporada)
      .reduce((nova, [t, numerosDaTemporada]) => datarVez(nova, Number(t), numerosDaTemporada, vez, datas[0]!), s));
  };

  return (
    <>
      <div className="vezes" role="group" aria-label="Qual das vezes">
        {Array.from({ length: total }, (_, v) => {
          const d = datasDe(v);
          return (
            <button key={v} type="button" aria-pressed={v === vez} onClick={() => setVez(v)}>
              <small>{v + 1}ª vez</small>
              <strong>{d.length > 1 ? 'várias datas' : dia(d[0] ?? '')}</strong>
            </button>
          );
        })}
      </div>
      {datas.length === 1 && datas[0] && (
        <div className="vezes__tudo">
          <span>Assistiu tudo em {dia(datas[0])}?</span>
          {Object.values(serie.vistos).flat().length > (serie.vistos[temporada]?.length ?? 0) && <button type="button" onClick={() => repetir(true)}>Na série toda</button>}
          {(serie.vistos[temporada]?.length ?? 0) > numeros.length && <button type="button" onClick={() => repetir(false)}>Na temporada toda</button>}
        </div>
      )}
      <EscolheData key={vez} valor={datas.length === 1 ? datas[0]! : ''} aoEscolher={(d) => mudar(id, (s) => datarVez(s, temporada, numeros, vez, d))} aoFechar={aoFechar} />
      {vez > 0 && (
        <button type="button" className="vezes__apagar" onClick={() => {
          if (!confirm(`Apagar a ${vez + 1}ª vez${numeros.length > 1 ? ' desta temporada' : ' deste episódio'}?`)) return;
          mudar(id, (s) => apagarVez(s, temporada, numeros, vez));
          setVez(vez - 1);
        }}><Trash2 size={14} aria-hidden /> Apagar a {vez + 1}ª vez</button>
      )}
    </>
  );
}

function Episodios({ id, serie, temporada, quando, setQuando, temporadas }: { id: string; serie: Serie; temporada: Temporada; quando: string; setQuando: (q: string) => void; temporadas: ReactNode }) {
  const [episodios, setEpisodios] = useState<Episodio[] | undefined>(() => episodiosGuardados(Number(id), temporada.numero)?.episodios);
  const [erro, setErro] = useState('');
  const [corrigindo, setCorrigindo] = useState<number>();
  // Qual episódio está com o "com quem" aberto, e de qual das vezes.
  const [junto, setJunto] = useState<{ numero: number; vez: number }>();
  // Qual das escolhas de ano está aberta.
  const [anos, setAnos] = useState('');
  const t = temporada.numero;
  const vistos = serie.vistos[t] ?? [];
  const completa = temporada.exibidos > 0 && vistos.length >= temporada.exibidos;
  const hoje = new Date().toLocaleDateString('sv');
  const data = quando === 'hoje' ? hoje : quando;
  const deHoje = marcadosEm(serie, hoje);
  // O primeiro que já saiu e ainda não foi visto ganha destaque.
  const seguinte = episodios?.find((e) => e.data && e.data <= hoje && !vistos.includes(e.numero))?.numero;
  // A ponte antiga não manda foto nem duração de nenhum episódio.
  const pontevelha = Boolean(episodios?.some((e) => e.data && e.data <= hoje)) && !episodios!.some((e) => e.imagem || e.minutos);

  useEffect(() => {
    episodiosDaTemporada(Number(id), t).then(setEpisodios, (e: Error) => setErro(e.message));
  }, []);

  // Com a lista carregada usa os números reais; sem ela, de 1 até o último exibido.
  const noAr = episodios?.filter((e) => e.data && e.data <= hoje).map((e) => e.numero)
    ?? Array.from({ length: temporada.exibidos }, (_, n) => n + 1);
  const lista: Episodio[] = episodios ?? (erro ? Array.from({ length: temporada.episodios }, (_, n) => ({ numero: n + 1, nome: 'Episódio', data: n < temporada.exibidos ? hoje : undefined }) as Episodio) : []);

  return (
    <>
      <div className="eps__quando" role="group" aria-label="Com que data marcar">
        <span>Marcar com a data de</span>
        <div>
          <button type="button" aria-pressed={quando === 'hoje'} onClick={() => setQuando('hoje')}><CalendarCheck size={15} aria-hidden /> Hoje</button>
          <button type="button" aria-expanded={anos === 'marcar'} aria-pressed={quando !== '' && quando !== 'hoje'} onClick={() => setAnos(anos === 'marcar' ? '' : 'marcar')}>
            {quando !== '' && quando !== 'hoje' ? dia(quando) : 'Outra data'} <ChevronDown size={14} aria-hidden />
          </button>
          <button type="button" aria-pressed={quando === ''} onClick={() => setQuando('')}><CalendarOff size={15} aria-hidden /> Sem data</button>
        </div>
      </div>
      {anos === 'marcar' && (
        <div className="filme__corrigir">
          <EscolheData valor={quando === 'hoje' ? '' : quando} aoEscolher={setQuando} aoFechar={() => setAnos('')} />
        </div>
      )}
      {temporadas}
      <div className="eps__topo">
        <span>{vistos.length} de {temporada.episodios} vistos</span>
        {!completa && <button type="button" disabled={temporada.exibidos === 0} onClick={() => mudar(id, (s) => marcarEpisodios(s, t, noAr, true, data))}><Check size={15} aria-hidden /> Vi todos</button>}
        {vistos.length > 0 && <button type="button" onClick={() => mudar(id, (s) => rever(s, t, vistos, data))}><RotateCcw size={15} aria-hidden /> Revi a temporada</button>}
        {vistos.length > 0 && <button type="button" aria-expanded={anos === 'temporada'} onClick={() => setAnos(anos === 'temporada' ? '' : 'temporada')}><CalendarDays size={15} aria-hidden /> Data da temporada</button>}
      </div>
      {anos === 'temporada' && (
        <div className="filme__corrigir">
          <span>Datas da temporada ({vistos.length} {vistos.length === 1 ? 'episódio visto' : 'episódios vistos'})</span>
          <DatasDasVezes id={id} serie={serie} temporada={t} numeros={vistos} aoFechar={() => setAnos('')} />
        </div>
      )}
      {deHoje > 0 && (
        <div className="eps__corrigir">
          <button type="button" aria-expanded={anos === 'corrigir'} onClick={() => setAnos(anos === 'corrigir' ? '' : 'corrigir')}>
            {deHoje} com a data de hoje · corrigir
          </button>
          {anos === 'corrigir' && <EscolheAno semData aoEscolher={(a) => { mudar(id, (s) => redatar(s, hoje, a)); setAnos(''); }} />}
        </div>
      )}
      {!episodios && !erro && <p className="jogos__nota">Carregando…</p>}
      {erro && <p className="jogos__nota">{erro}</p>}
      {pontevelha && <p className="jogos__nota">Para ver as fotos dos episódios, publique o código novo da ponte “tmdb” no Supabase.</p>}
      {episodios?.length === 0 && <p className="jogos__nota">O TMDB ainda não anunciou os episódios desta temporada.</p>}
      <ul className="eps">
        {lista.map((e, ordem) => {
          const visto = vistos.includes(e.numero);
          const futuro = !e.data || e.data > hoje;
          const revisoes = serie.revisoes?.[`${t}:${e.numero}`] ?? [];
          const proximo = e.numero === seguinte;
          const vezesCom = serie.comEps?.[`${t}:${e.numero}`];
          const aberto = visto && junto?.numero === e.numero ? Math.min(junto.vez, revisoes.length) : undefined;
          const comAberto = aberto === undefined ? [] : vezesCom?.[aberto] ?? [];
          return (
            <li key={e.numero} className={['ep', visto && 'ep--visto', futuro && 'ep--futuro', proximo && 'ep--proximo'].filter(Boolean).join(' ')}
              style={{ '--n': Math.min(ordem, 8) } as CSSProperties}>
              <div className="ep__cena">
                {e.imagem ? <img src={imagemTmdb(e.imagem, 300)} srcSet={`${imagemTmdb(e.imagem, 300)} 300w, ${imagemTmdb(e.imagem, 780)} 780w`} sizes="(min-width: 56rem) 24rem, 90vw"
                  alt="" loading={ordem < 4 ? 'eager' : 'lazy'} decoding="async" /> : <span className="ep__numero" aria-hidden>{e.numero}</span>}
                {proximo && <span className="ep__selo"><Play size={11} fill="currentColor" aria-hidden /> Próximo</span>}
                {futuro && <span className="ep__selo"><CalendarClock size={12} aria-hidden /> {e.data ? `Estreia ${quandoSai(e.data)}` : 'Sem data'}</span>}
                {visto && revisoes.length > 0 && <span className="ep__selo"><RotateCcw size={12} aria-hidden /> Revisto {revisoes.length}×</span>}
                {visto && <span className="junto"><Rostos ids={vezesCom?.[revisoes.length] ?? []} /></span>}
                <div className="ep__legenda">
                  <div>
                    <small>Episódio {e.numero}{!visto && !futuro ? ' · não assistido' : futuro && e.data ? ` · ${dia(e.data)}` : ''}</small>
                    <strong>{e.nome}</strong>
                  </div>
                  <div className="ep__botoes">
                    {visto ? (
                      <>
                        <button type="button" className="ep__acao ep__acao--visto" aria-pressed title="Tocar para desmarcar"
                          onClick={() => {
                            if (revisoes.length && !confirm('Desmarcar apaga também as reprises deste episódio. Continuar?')) return;
                            mudar(id, (s) => marcarEpisodios(s, t, [e.numero], false));
                          }}><Check size={15} strokeWidth={3} aria-hidden /> Visto</button>
                        <button type="button" className="ep__acao" onClick={() => mudar(id, (s) => rever(s, t, [e.numero], data))}><RotateCcw size={15} aria-hidden /> Revi</button>
                        <button type="button" className="ep__acao ep__acao--datas" aria-expanded={corrigindo === e.numero} aria-label="Ver e mudar as datas" title="Datas"
                          onClick={() => { setJunto(undefined); setCorrigindo(corrigindo === e.numero ? undefined : e.numero); }}><CalendarDays size={15} aria-hidden /></button>
                        <button type="button" className="ep__acao ep__acao--datas" aria-expanded={aberto !== undefined} aria-label="Com quem" title="Com quem"
                          onClick={() => { setCorrigindo(undefined); setJunto(aberto === undefined ? { numero: e.numero, vez: revisoes.length } : undefined); }}><UsersRound size={15} aria-hidden /></button>
                      </>
                    ) : !futuro && (
                      <button type="button" className="ep__acao ep__acao--ver" onClick={() => mudar(id, (s) => marcarEpisodios(s, t, [e.numero], true, data))}><Circle size={15} aria-hidden /> Marcar como visto</button>
                    )}
                  </div>
                </div>
              </div>
              {aberto !== undefined && (
                <div className="junto__painel">
                  {revisoes.length > 0 && (
                    <div className="junto__vezes" role="group" aria-label="Qual das vezes">
                      {Array.from({ length: revisoes.length + 1 }, (_, v) => <button key={v} type="button" aria-pressed={aberto === v} onClick={() => setJunto({ numero: e.numero, vez: v })}>{v + 1}ª vez</button>)}
                    </div>
                  )}
                  <ComQuem marcadas={comAberto} mudar={(ids) => mudar(id, (s) => acompanharEpisodios(s, t, [e.numero], ids, aberto))} />
                  {comAberto.length > 0 && vistos.length > 1 && (
                    <button type="button" className="junto__todos" onClick={() => {
                      if (!confirm(`Colocar essas pessoas nos ${vistos.length} episódios vistos desta temporada?`)) return;
                      mudar(id, (s) => acompanharEpisodios(s, t, vistos, comAberto));
                    }}>Usar na temporada toda</button>
                  )}
                </div>
              )}
              {visto && corrigindo === e.numero && (
                <div className="filme__corrigir">
                  <DatasDasVezes id={id} serie={serie} temporada={t} numeros={[e.numero]} aoFechar={() => setCorrigindo(undefined)} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function FichaSerie({ id, serie, aoFechar }: { id: string; serie: Serie; aoFechar: () => void }) {
  const [detalhes, setDetalhes] = useState<Detalhes>();
  const estilo = lerEstilo();
  // Vale para todas as temporadas enquanto a janela está aberta.
  const [quando, setQuando] = useState('hoje');
  const [aba, setAba] = useState<(typeof ABAS)[number]['valor']>('episodios');
  // Abre na primeira temporada que ainda tem o que ver.
  const [numero, setNumero] = useState(() => (serie.temporadas.find((t) => (serie.vistos[t.numero]?.length ?? 0) < t.exibidos) ?? serie.temporadas[0])?.numero);
  const temporada = serie.temporadas.find((t) => t.numero === numero) ?? serie.temporadas[0];
  const meus = categoriasDe(serie);
  // Os gêneros que já existem na lista, para poder encaixar a série em qualquer um.
  const generos = [...new Set([...aplicarTrocas(CATEGORIAS_EXTRAS, lerGeneros().trocas), ...meus, ...listar<Serie>('series').flatMap((m) => categoriasDe(m.dados))])];
  const vistos = vistosDe(serie);
  const exibidos = exibidosDe(serie);
  const vezes = vezesRevista(serie);

  // Ao abrir, atualiza temporadas e episódios exibidos: é assim que os novos aparecem.
  useEffect(() => {
    detalhesDaSerie(Number(id)).then((d) => {
      setDetalhes(d);
      const atual = obter<Serie>('series', id);
      if (atual) void salvar('series', id, atualizarSerie(atual, d, Date.now()));
    }).catch(() => {});
  }, [id]);

  return (
    <Janela titulo={serie.nome} aoFechar={aoFechar} estilo={variaveisDaJanela(estilo)}
      topo={(
        <div className="serie__capa">
          {serie.fundo && <img className="serie__fundo" src={imagemTmdb(serie.fundo, 780)} alt="" />}
          {serie.capa && <img className="serie__poster" src={imagemTmdb(serie.capa, 342)} alt="" />}
          <div className="serie__titulo">
            <strong aria-hidden>{serie.nome}</strong>
            {serie.ano && <small>{serie.ano}</small>}
            <progress max={exibidos || 1} value={Math.min(vistos, exibidos)} aria-label="Quanto você já viu" />
            <small>{vistos} de {exibidos} episódios{vezes > 0 && ` · revista ${vezes}×`}</small>
          </div>
          <button type="button" className="serie__coracao" aria-pressed={Boolean(serie.favorita)} aria-label="Queridinha" title="Queridinha"
            onClick={() => mudar(id, (a) => ({ ...a, favorita: !a.favorita }))}>
            <Heart size={18} fill={serie.favorita ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>
      )}>
      <div className="ficha__dados serie">
        <aside className="serie__lado">
        {serie.proximo && serie.proximo.data >= new Date().toLocaleDateString('sv') ? (
          <p className="serie__proximo">
            <CalendarClock size={20} aria-hidden />
            <span><strong>T{serie.proximo.temporada} E{serie.proximo.numero} estreia {quandoSai(serie.proximo.data)}</strong><small>{dia(serie.proximo.data)}</small></span>
          </p>
        ) : !serie.encerrada && vistos >= exibidos && exibidos > 0 && (
          <p className="serie__proximo"><CalendarClock size={20} aria-hidden /><span><strong>Próximo episódio ainda sem data</strong></span></p>
        )}

        <div className="serie__situacao" role="group" aria-label="Situação">
          {SITUACOES_SERIE.map((s) => {
            const Icone = ICONES[s.valor];
            return (
              <button key={s.valor} type="button" aria-pressed={serie.situacao === s.valor} onClick={() => mudar(id, (a) => ({ ...mudarSituacao(a, s.valor), reassistindo: s.valor === 'parei' ? false : a.reassistindo }))}>
                <Icone size={18} aria-hidden /> {s.rotulo}
              </button>
            );
          })}
        </div>

        {exibidos > 0 && <SerieToda id={id} serie={serie} />}

        {vistos > 0 && (
          <button type="button" className="serie__reassistindo" aria-pressed={Boolean(serie.reassistindo)}
            onClick={() => {
              mudar(id, (a) => ({ ...a, reassistindo: !a.reassistindo }));
              // Quem acabou de voltar para a série aparece primeiro em "Assistindo agora".
              const atual = obter<Serie>('series', id);
              if (atual?.reassistindo) void salvar('series', id, { ...atual, vistoEm: Date.now() });
            }}>
            <RotateCcw size={16} aria-hidden /> Reassistindo
          </button>
        )}

        {lugaresDe(serie).length > 0 && (
          <section className="onde">
            <h3>Onde assistir</h3>
            <ul>
              {lugaresDe(serie).map((nome) => <li key={nome}><Icone nome={nome} logo={logosDe(detalhes ? [detalhes] : [])[nome]} /><span>{nome}</span></li>)}
            </ul>
          </section>
        )}
        <Generos meus={meus} todos={generos} mudar={(categorias) => mudar(id, (a) => ({ ...a, categorias }))} />
        <button type="button" className="serie__lixo" aria-label="Tirar das minhas séries" title="Tirar das minhas séries" onClick={() => {
          if (!confirm(`Tirar ${serie.nome} das suas séries? As marcações serão apagadas.`)) return;
          void apagar('series', id);
          aoFechar();
        }}><Trash2 size={18} aria-hidden /></button>
        </aside>
        <div className="serie__meio">
        <div className="serie__abas" role="tablist">
          {ABAS.map((a) => <button key={a.valor} type="button" role="tab" aria-selected={aba === a.valor} onClick={() => setAba(a.valor)}>{a.rotulo}</button>)}
        </div>

        {aba === 'episodios' && temporada && (
          <>
            <Episodios key={temporada.numero} id={id} serie={serie} temporada={temporada} quando={quando} setQuando={setQuando} temporadas={serie.temporadas.length > 1 && (
              <div className="serie__temporadas" role="group" aria-label="Temporada">
                {serie.temporadas.map((t) => (
                  <button key={t.numero} type="button" aria-pressed={t.numero === temporada.numero} onClick={() => setNumero(t.numero)}>
                    Temporada {t.numero}{t.exibidos > 0 && (serie.vistos[t.numero]?.length ?? 0) >= t.exibidos && <Check size={13} aria-label="completa" />}
                  </button>
                ))}
              </div>
            )} />
          </>
        )}

        {aba === 'sobre' && (
          <>
            <p className="serie__sinopse">{detalhes?.sinopse || 'Sem sinopse por enquanto.'}</p>
            <dl className="serie__fatos">
              {[['Estreou em', serie.ano], ['Onde ver', ondeVer(serie)], ['Temporadas', String(serie.temporadas.length)], ['Produção', serie.encerrada ? 'Encerrada' : 'Continua']]
                .filter(([, v]) => v).map(([nome, v]) => <div key={nome}><dt>{nome}</dt><dd>{v}</dd></div>)}
            </dl>
          </>
        )}

        {aba === 'opiniao' && <Opiniao dados={serie} mudar={(como) => mudar(id, como)} />}
        </div>
      </div>
      <Desfazer colecao="series" id={id} />
    </Janela>
  );
}
