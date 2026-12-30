import { CalendarDays, Check, Circle, Film, Bookmark, CalendarCheck, CalendarOff, ChevronDown, CircleCheck, Heart, RotateCcw, Trash2, UsersRound, X, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apagar } from '../../data/armazem';
import { dataDoFilme, marcarCompanhia, marcarVisto, revistoVezes, tirarVez, type Filme } from '../../data/filmesModelo';
import { CATEGORIAS_EXTRAS, categoriasDe, ESCOLHAS, lugaresDe } from '../../data/seriesModelo';
import { detalhesDoFilme, imagemTmdb, type DetalhesFilme } from '../../data/tmdb';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { DataAproximada } from './DataAproximada';
import { lerGeneros } from '../../data/generos';
import { aplicarTrocas } from '../../data/generosModelo';
import { Generos } from '../Series/Generos';
import { ComQuem, Rostos } from '../Pessoas/Pessoas';
import { Opiniao } from '../Series/Opiniao';
import { Icone, logosDe } from '../Series/Servicos';
import '../Series/Series.css';
import '../Series/Servicos.css';
import './Filmes.css';
import { Desfazer } from '../Desfazer/Desfazer';
import { duracao, mudarFilme, todosFilmes } from './guardar';
import { CampoData } from '../CampoData/CampoData';

const PERGUNTAS = [
  ESCOLHAS[0],
  { chave: 'ritmo', pergunta: 'Onde você assistiu?', opcoes: ['No cinema', 'Em casa', 'Viajando'] },
  ESCOLHAS[2],
] as const;

const ABAS = [['vezes', 'Vezes que vi'], ['sobre', 'Sobre'], ['opiniao', 'Minha opinião']] as const;


export function FichaFilme({ id, filme, aoFechar }: { id: string; filme: Filme; aoFechar: () => void }) {
  const [detalhes, setDetalhes] = useState<DetalhesFilme>();
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('vezes');
  const [quando, setQuando] = useState('hoje');
  const [anos, setAnos] = useState(false);
  /** Qual das vezes está com a data aberta para corrigir. */
  const [corrigindo, setCorrigindo] = useState<number>();
  const [marcando, setMarcando] = useState<number>();
  const hoje = new Date().toLocaleDateString('sv');
  const outra = quando !== 'hoje' && quando !== '';
  const vezes = revistoVezes(filme);
  const lugares = lugaresDe(filme);
  const logos = logosDe(detalhes ? [detalhes] : []);
  const categorias = categoriasDe(filme);
  const arte = filme.fundo ?? filme.capa;

  useEffect(() => {
    let vale = true;
    detalhesDoFilme(Number(id)).then((d) => vale && setDetalhes(d)).catch(() => {});
    return () => void (vale = false);
  }, [id]);

  const trocarData = (indice: number, data: string) => mudarFilme(id, (f) => ({ ...f, vistas: f.vistas.map((d, i) => (i === indice ? data : d)) }));
  const marcar = () => mudarFilme(id, (f) => marcarVisto(f, quando === 'hoje' ? new Date().toLocaleDateString('sv') : quando));

  return (
    <Janela titulo={filme.nome} aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
        <div className="serie__capa">
          {(filme.fundo ?? filme.capa) && <img className="serie__fundo" src={imagemTmdb(filme.fundo ?? filme.capa, 780)} alt="" />}
          {filme.capa && <img className="serie__poster" src={imagemTmdb(filme.capa, 342)} alt="" />}
          <div className="serie__titulo">
            <strong aria-hidden>{filme.nome}</strong>
            <small>{[filme.ano, duracao(filme.minutos)].filter(Boolean).join(' · ')}</small>
            <small>{filme.situacao === 'quero' ? 'Quero ver' : filme.situacao === 'assistindo' ? 'Assistindo' : vezes > 0 ? `Visto ${filme.vistas.length} vezes` : 'Visto'}</small>
          </div>
          <button type="button" className="serie__coracao" aria-pressed={Boolean(filme.favorito)} aria-label="Queridinho" title="Queridinho"
            onClick={() => mudarFilme(id, (f) => ({ ...f, favorito: !f.favorito }))}>
            <Heart size={18} fill={filme.favorito ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>

      <div className="ficha__dados serie">
        <aside className="serie__lado">
          <div className="serie__situacao filme__situacao" role="group" aria-label="Situação">
            <button type="button" aria-pressed={filme.situacao === 'quero'} disabled={filme.vistas.length > 0} onClick={() => mudarFilme(id, (f) => ({ ...f, situacao: 'quero' }))}>
              <Bookmark size={18} aria-hidden /> Quero ver
            </button>
            <button type="button" aria-pressed={filme.situacao === 'assistindo'} disabled={filme.vistas.length > 0} onClick={() => mudarFilme(id, (f) => ({ ...f, situacao: 'assistindo' }))}>
              <Play size={18} aria-hidden /> Assistindo
            </button>
            <button type="button" aria-pressed={filme.situacao === 'visto'} onClick={() => !filme.vistas.length && marcar()}>
              <CircleCheck size={18} aria-hidden /> Vi
            </button>
          </div>
          {filme.vistas.length > 0 && <button type="button" className="serie__reassistindo" onClick={marcar}><RotateCcw size={16} aria-hidden /> Revi</button>}

          <div className="eps__quando" role="group" aria-label="Com que data marcar">
            <span>Marcar com a data de</span>
            <div>
              <button type="button" aria-pressed={quando === 'hoje'} onClick={() => setQuando('hoje')}><CalendarCheck size={15} aria-hidden /> Hoje</button>
              <button type="button" aria-expanded={anos} aria-pressed={outra} onClick={() => setAnos((v) => !v)}>
                {outra ? dataDoFilme(quando) : 'Outra data'} <ChevronDown size={14} aria-hidden />
              </button>
              <button type="button" aria-pressed={quando === ''} onClick={() => setQuando('')}><CalendarOff size={15} aria-hidden /> Sem data</button>
            </div>
          </div>
          {anos && <DataAproximada valor={outra ? quando : ''} aoEscolher={setQuando} aoFechar={() => setAnos(false)} />}

          {lugares.length > 0 && (
            <section className="onde">
              <h3>Onde assistir</h3>
              <ul>{lugares.map((nome) => <li key={nome}><Icone nome={nome} logo={logos[nome]} /><span>{nome}</span></li>)}</ul>
            </section>
          )}

          <Generos meus={categorias} todos={[...new Set([...aplicarTrocas(CATEGORIAS_EXTRAS, lerGeneros().trocas), ...todosFilmes().flatMap((m) => categoriasDe(m.dados))])]}
            mudar={(lista) => mudarFilme(id, (f) => ({ ...f, categorias: lista }))} />

          <button type="button" className="serie__lixo" aria-label="Tirar dos meus filmes" title="Tirar dos meus filmes" onClick={() => {
            if (!confirm(`Tirar ${filme.nome} dos seus filmes? As marcações serão apagadas.`)) return;
            void apagar('filmes', id);
            aoFechar();
          }}><Trash2 size={18} aria-hidden /></button>
        </aside>

        <div className="serie__meio">
          <div className="serie__abas" role="tablist">
            {ABAS.map(([valor, rotulo]) => <button key={valor} type="button" role="tab" aria-selected={aba === valor} onClick={() => setAba(valor)}>{rotulo}</button>)}
          </div>

          {aba === 'vezes' && (
            <ul className="eps filme__vezes">
              {(filme.vistas.length ? filme.vistas : [undefined]).map((data, n) => (
                <li key={n} className={data === undefined ? 'ep' : 'ep ep--visto'}>
                  <div className="ep__cena">
                    {arte ? <img src={imagemTmdb(arte, 780)} alt="" decoding="async" /> : <span className="ep__numero" aria-hidden><Film size={32} /></span>}
                    {data !== undefined && <span className="ep__selo">{n === 0 ? <><Check size={12} strokeWidth={3} aria-hidden /> Visto</> : <><RotateCcw size={12} aria-hidden /> Revi · {n + 1}ª vez</>}</span>}
                    <span className="junto"><Rostos ids={filme.com?.[n] ?? []} /></span>
                    <div className="ep__legenda">
                      <div>
                        <small>{data === undefined ? 'Ainda não assistido' : data ? dataDoFilme(data) : 'Sem data'}</small>
                        <strong>{filme.nome}</strong>
                      </div>
                      <div className="ep__botoes">
                        {data === undefined ? (
                          <button type="button" className="ep__acao ep__acao--ver" onClick={marcar}><Circle size={15} aria-hidden /> Marcar como visto</button>
                        ) : (
                          <>
                            <button type="button" className="ep__acao" aria-expanded={corrigindo === n} onClick={() => { setMarcando(undefined); setCorrigindo(corrigindo === n ? undefined : n); }}>
                              <CalendarDays size={15} aria-hidden /> Data
                            </button>
                            <button type="button" className="ep__acao" aria-expanded={marcando === n} onClick={() => { setCorrigindo(undefined); setMarcando(marcando === n ? undefined : n); }}>
                              <UsersRound size={15} aria-hidden /> Com quem
                            </button>
                            <button type="button" className="ep__acao ep__acao--datas" aria-label="Tirar esta vez" title="Tirar esta vez" onClick={() => { setCorrigindo(undefined); setMarcando(undefined); mudarFilme(id, (f) => tirarVez(f, n)); }}>
                              <X size={15} aria-hidden />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {data !== undefined && marcando === n && (
                    <div className="filme__corrigir">
                      <ComQuem marcadas={filme.com?.[n] ?? []} mudar={(ids) => mudarFilme(id, (f) => marcarCompanhia(f, n, ids))} />
                    </div>
                  )}
                  {data !== undefined && corrigindo === n && (
                    <div className="filme__corrigir">
                      <label>Lembro o dia<CampoData max={hoje} value={data.length === 10 ? data : ''} onChange={(d) => d && trocarData(n, d)} /></label>
                      <DataAproximada valor={data} aoEscolher={(d) => trocarData(n, d)} aoFechar={() => setCorrigindo(undefined)} />
                      <button type="button" className="quando__pronto" onClick={() => { trocarData(n, ''); setCorrigindo(undefined); }}>Deixar sem data</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {aba === 'sobre' && (
            <>
              <p className="serie__sinopse">{detalhes?.sinopse || 'Sem sinopse por enquanto.'}</p>
            </>
          )}

          {aba === 'opiniao' && <Opiniao dados={filme} mudar={(como) => mudarFilme(id, como)} escolhas={PERGUNTAS} obra="ele" sobre="o filme" />}
        </div>
      </div>
      <Desfazer colecao="filmes" id={id} />
    </Janela>
  );
}
