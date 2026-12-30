import { Award, BookOpen, CalendarDays, Check, Crown, FileText, Flag, Flame, Footprints, Gauge, Hourglass, Layers, Library, Lock, Medal, Mountain, PenLine, RotateCcw, Plus, Route, Search, Shapes, Sparkles, Sprout, Star, Target, Timer, Trophy, X, Zap } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { obter, salvar } from '../../data/armazem';
import { andamentoDaMeta, anoDaMeta, type Livro, type Meta } from '../../data/livrosModelo';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { CapaLivro } from './CapaLivro';
import { Confete } from '../Jogos/Sorteio';

type Guardado = { id: string; dados: Livro };

const lerMetas = () => obter<{ anos: Record<string, Meta> }>('config', 'metasLeitura')?.anos ?? {};
const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const numero = (n: number) => n.toLocaleString('pt-BR');

function marcar(id: string, ano: string | undefined) {
  const atual = obter<Livro>('livros', id);
  if (atual) void salvar('livros', id, { ...atual, meta: ano });
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const CORES = ['#7fd18b', '#ff9a5c', '#6fb6ff', '#c99bff', '#ffd166', '#ff7a8a'];
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000);
const fatia = (parte: number) => ({ '--alvo': `${Math.min(1, parte) * 100}%` }) as CSSProperties;

/** O recado muda conforme a pessoa avança. */
function recado(lidos: number, alvo: number) {
  if (!alvo) return 'Coloque os livros que quer ler e comece a sua jornada.';
  if (!lidos) return 'Toda grande leitura começa na primeira página. A sua está te esperando!';
  if (lidos >= alvo) return 'Você conseguiu! Meta cumprida. Que ano de histórias!';
  if (lidos >= alvo * 0.75) return 'Reta final! Falta muito pouco.';
  if (lidos >= alvo / 2) return 'Passou da metade. Continue assim!';
  return 'Já começou! Um capítulo por dia leva longe.';
}

function Titulo({ icone, nome, detalhe, children }: { icone: ReactNode; nome: string; detalhe?: string; children?: ReactNode }) {
  return <div className="metas__titulo"><i aria-hidden>{icone}</i><h4>{nome} {detalhe && <small>{detalhe}</small>}</h4>{children}</div>;
}

/** Meta do ano: quanto ler, quanto já foi, conquistas e os livros escolhidos. */
export function MetasLeitura({ livros, abrir }: { livros: Guardado[]; abrir: (id: string) => void }) {
  const hoje = new Date().toLocaleDateString('sv');
  const ano = anoDaMeta(hoje);
  const [colocando, setColocando] = useState(false);
  const [busca, setBusca] = useState('');
  const [aba, setAba] = useState<'jornada' | 'conquistas' | 'livros'>('jornada');

  const metas = lerMetas();
  const meta = metas[ano] ?? {};
  const atual = Number(hoje.slice(0, 4));
  const a = andamentoDaMeta(livros, ano, meta);
  const parte = a.alvoLivros ? Math.min(1, a.lidos.length / a.alvoLivros) : 0;
  const mesesQueFaltam = Number(ano) > atual ? 12 : Number(ano) < atual ? 0 : 13 - Number(hoje.slice(5, 7));
  const guardar = (mudanca: Meta) => void salvar('config', 'metasLeitura', { anos: { ...lerMetas(), [ano]: { ...meta, ...mudanca } } });

  // nome, o que precisa, quanto já tem, quanto pede
  const conquistas = [
    ['Primeira página virada', 'Termine 1 livro', a.lidos.length, 1, Sprout],
    ['Pegando o ritmo', 'Termine 3 livros', a.lidos.length, 3, Flame],
    ['Devoradora de histórias', 'Termine 10 livros', a.lidos.length, 10, BookOpen],
    ['Rumo ao topo', 'Termine 25 livros', a.lidos.length, 25, Mountain],
    ['Metade do caminho', 'Chegue à metade da meta', a.lidos.length, Math.ceil(a.alvoLivros / 2), Flag],
    ['Meta cumprida', 'Leia tudo o que planejou', a.lidos.length, a.alvoLivros, Trophy],
    ['Mini caminhada', '100 páginas num dia', a.maiorDia, 100, Footprints],
    ['Mini maratona', '200 páginas num dia', a.maiorDia, 200, Timer],
    ['Maratonista', '300 páginas num dia', a.maiorDia, 300, Zap],
    ['Mil páginas', 'Some 1.000 páginas', a.paginasLidas, 1000, FileText],
    ['Cinco mil páginas', 'Some 5.000 páginas', a.paginasLidas, 5000, Layers],
    ['Calhamaço vencido', 'Termine um livro de 500+ páginas', a.calhamacos, 1, Crown],
    ['Paladar variado', 'Leia 5 gêneros diferentes', a.generos, 5, Shapes],
    ['Meio ano lendo', 'Termine livros em 6 meses diferentes', a.meses, 6, CalendarDays],
    ['O ano inteiro', 'Termine um livro em cada mês', a.meses, 12, Award],
    ['Déjà-vu', 'Releia um livro', a.releituras, 1, RotateCcw],
    ['Cinco estrelas', 'Ache um livro nota 5', a.cincoEstrelas, 1, Star],
    ['Crítica literária', 'Escreva 5 resenhas', a.resenhas, 5, PenLine],
  ] as const;
  const ganhas = conquistas.filter(([, , tem, pede]) => pede > 0 && tem >= pede).length;
  // A que está mais perto de sair.
  const proxima = conquistas.filter(([, , tem, pede]) => pede > 0 && tem < pede).sort((x, y) => y[2] / y[3] - x[2] / x[3])[0];
  const porMes = MESES.map((_, n) => a.lidos.reduce((t, m) => t + m.dados.lidas.filter((d) => d.startsWith(`${ano}-${String(n + 1).padStart(2, '0')}`)).length, 0));
  const maiorMes = Math.max(1, ...porMes, Math.ceil(a.alvoLivros / 12));
  const comecaEm = dias(hoje, `${ano}-01-01`);
  const contagem = comecaEm > 0 ? `${comecaEm === 1 ? 'Falta 1 dia' : `Faltam ${comecaEm} dias`} para começar` : `${dias(hoje, `${ano}-12-31`) + 1} dias para o ano acabar`;
  // O que já foi feito: médias sobre o tempo que passou desde 1º de janeiro.
  const passados = comecaEm > 0 ? 0 : Math.min(dias(`${ano}-01-01`, hoje) + 1, dias(`${ano}-01-01`, `${ano}-12-31`) + 1);
  const mesesPassados = comecaEm > 0 ? 0 : passados >= 365 ? 12 : Number(hoje.slice(5, 7));
  const virgula = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const esperado = Math.floor((a.alvoLivros * passados) / 365);
  const situacao = !passados ? `Seu ano de leitura ainda não começou. Os números sobem a partir de 1º de janeiro de ${ano}.`
    : a.lidos.length > esperado ? 'Você está adiantada! 🎉'
    : a.lidos.length === esperado ? 'Você está no ritmo certo. 💪'
    : `Faltam ${esperado - a.lidos.length} para alcançar o ritmo da meta. Dá para recuperar!`;
  const medias = [
    ['livros por mês', mesesPassados ? a.lidos.length / mesesPassados : 0, a.alvoLivros / 12, CORES[1]],
    ['páginas por dia', passados ? Math.round(a.paginasLidas / passados) : 0, Math.ceil(a.alvoPaginas / 365), CORES[3]],
  ] as const;
  const capas = a.lista.filter((m) => m.dados.capa).slice(0, 12);
  const numeros = [
    [Library, a.faltamLivros, 'livros faltando', CORES[0]],
    [FileText, numero(a.faltamPaginas), 'páginas faltando', CORES[2]],
    [Gauge, mesesQueFaltam ? (a.faltamLivros / mesesQueFaltam).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—', 'livros por mês', CORES[1]],
    [Hourglass, mesesQueFaltam ? numero(Math.ceil(a.faltamPaginas / (mesesQueFaltam * 30))) : '—', 'páginas por dia', CORES[3]],
  ] as const;

  const paraColocar = livros.filter((m) => !m.dados.lidas.length || m.dados.meta === ano)
    .filter((m) => simples(`${m.dados.titulo} ${m.dados.autor ?? ''}`).includes(simples(busca)))
    .sort((x, y) => Number(y.dados.meta === ano) - Number(x.dados.meta === ano) || Number(y.dados.situacao === 'quero') - Number(x.dados.situacao === 'quero') || x.dados.titulo.localeCompare(y.dados.titulo, 'pt-BR'));

  return (
    <div className="metas">
      <section className="metas__capa">
        {capas.length > 0 && <div className="metas__fundo" aria-hidden>{capas.map((m) => <img key={m.id} src={m.dados.capa} alt="" />)}</div>}
        {[[8, 12], [52, 6], [62, 78], [34, 88], [92, 16]].map(([x, y], n) => <Sparkles key={n} className="metas__estrelinha" size={14 + (n % 3) * 6} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${n * 0.5}s` }} aria-hidden />)}
        <div className="metas__texto">
          <span className="metas__contagem"><Sparkles size={14} aria-hidden /> {contagem}</span>
          <h3>{a.alvoLivros ? <>Rumo a <em>{a.alvoLivros} {a.alvoLivros === 1 ? 'livro' : 'livros'}</em> em {ano}</> : <>Sua meta de <em>{ano}</em></>}</h3>
          <p>{recado(a.lidos.length, a.alvoLivros)}</p>
        </div>
        <div className="metas__anel" style={fatia(parte)}>
          <div><strong>{a.lidos.length}</strong><small>de {a.alvoLivros || '?'} lidos</small></div>
        </div>
        {a.alvoLivros > 0 && a.lidos.length >= a.alvoLivros && <div className="metas__festa"><Confete /></div>}
      </section>

      <div className="serie__abas metas__menu" role="tablist" aria-label="Partes da meta">
        {([['jornada', 'Minha jornada', Route], ['conquistas', 'Conquistas', Medal], ['livros', `Livros de ${ano}`, BookOpen]] as const).map(([v, nome, Icone]) => (
          <button key={v} type="button" role="tab" aria-selected={aba === v} onClick={() => setAba(v)}><Icone size={17} aria-hidden /> {nome}</button>
        ))}
      </div>

      <div className="metas__aba" key={aba}>
      {aba === 'jornada' && <>
      <section className="metas__secao">
        <Titulo icone={<Route size={18} />} nome="Sua jornada" detalhe={`${Math.round(parte * 100)}% do caminho`} />
        <div className="metas__trilha" style={fatia(parte)}>
          <span className="metas__corredor" aria-hidden>{parte >= 1 ? '🏆' : '📖'}</span>
          <div><i /></div>
          {([[0, 'Largada'], [0.25, 'Aquecendo'], [0.5, 'Metade'], [0.75, 'Reta final'], [1, 'Chegada']] as const).map(([onde, nome]) => (
            <span key={nome} className={parte >= onde && (onde > 0 || a.lidos.length > 0) ? 'metas__marco metas__marco--feito' : 'metas__marco'} style={{ '--onde': `${onde * 100}%` } as CSSProperties}>
              <b>{onde === 1 ? <Flag size={11} aria-hidden /> : Math.ceil(a.alvoLivros * onde)}</b><span>{nome}</span>
            </span>
          ))}
        </div>
      </section>

      <ul className="metas__numeros">
        {numeros.map(([Icone, n, nome, tom]) => <li key={nome} style={{ '--tom': tom } as CSSProperties}><Icone size={20} aria-hidden /><strong>{n}</strong><span>{nome}</span></li>)}
      </ul>

      <section className="metas__secao metas__feito">
        <Titulo icone={<Check size={18} />} nome="O que eu já fiz" detalhe={`${a.lidos.length} ${a.lidos.length === 1 ? 'livro' : 'livros'} · ${numero(a.paginasLidas)} páginas`} />
        <div className="metas__medidores">
          {medias.map(([nome, tem, pede, tom]) => (
            <figure key={nome} style={{ '--tom': tom, ...fatia(pede ? tem / pede : 0) } as CSSProperties}>
              <svg viewBox="0 0 120 66" aria-hidden>
                <path d="M10 60a50 50 0 0 1 100 0" pathLength={100} />
                {tem > 0 && <path d="M10 60a50 50 0 0 1 100 0" pathLength={100} />}
              </svg>
              <strong>{virgula(tem)}</strong>
              <figcaption>{nome}<small>a meta pede {virgula(pede)}</small></figcaption>
            </figure>
          ))}
        </div>
        <p className="metas__situacao" role="status">{situacao}</p>
        <ul className="metas__meses">
          {MESES.map((m, n) => <li key={m}><b>{porMes[n]}</b><div><i style={{ ...fatia(porMes[n]! / maiorMes), animationDelay: `${n * 50}ms` }} /></div>{m}</li>)}
        </ul>
        <div className="metas__barra" style={fatia(a.alvoPaginas ? a.paginasLidas / a.alvoPaginas : 0)}><i /></div>
        <div className="metas__paginas">
          <small>{numero(a.paginasLidas)} de {a.alvoPaginas ? numero(a.alvoPaginas) : '?'} páginas{!meta.paginas && a.semPaginas > 0 && ` · ${a.semPaginas} livros sem número de páginas`}</small>
          <label>
            Quero ler
            <input type="number" inputMode="numeric" min={0} value={meta.paginas ?? ''} placeholder={a.alvoPaginas ? String(a.alvoPaginas) : '6000'} onChange={(e) => guardar({ paginas: Math.max(0, Number(e.target.value)) || undefined })} aria-label="Total de páginas que quero ler" />
            páginas
          </label>
        </div>
      </section>

      </>}

      {aba === 'conquistas' && <section className="metas__secao">
        <Titulo icone={<Medal size={18} />} nome="Conquistas" detalhe={`${ganhas} de ${conquistas.length}`} />
        <p className="jogos__nota">As conquistas de um dia contam entre as atualizações da mesma data: anote a página ao começar (220) e de novo ao parar (320), e são 100 páginas.</p>
        {proxima && (
          <div className="metas__proxima">
            <i aria-hidden><Target size={24} /></i>
            <div>
              <small>Próxima conquista</small>
              <strong>{proxima[0]}</strong>
              <div className="metas__barra" style={fatia(proxima[2] / proxima[3])}><i /></div>
              <small>{proxima[1]} · {numero(proxima[2])} de {numero(proxima[3])}</small>
            </div>
          </div>
        )}
        <ul className="metas__conquistas">
          {conquistas.map(([nome, como, tem, pede, Icone], n) => {
            const ganhou = pede > 0 && tem >= pede;
            return (
              <li key={nome} className={ganhou ? 'metas__ganha' : undefined} style={{ '--vez': n } as CSSProperties}>
                <i aria-hidden>{ganhou ? <Icone size={22} /> : <Lock size={18} />}</i>
                <strong>{nome}</strong>
                <small>{como}</small>
                <progress value={Math.min(tem, pede || 1)} max={pede || 1} />
                <small>{ganhou ? 'Conquistada' : pede ? `${numero(tem)} de ${numero(pede)}` : 'Coloque livros'}</small>
              </li>
            );
          })}
        </ul>
      </section>}

      {aba === 'livros' && <section className="metas__secao">
        <Titulo icone={<BookOpen size={18} />} nome={`Livros de ${ano}`} detalhe={String(a.lista.length)}>
          {a.lista.length > 0 && <button type="button" className="metas__discreto" onClick={() => confirm(`Tirar todos os livros da meta de ${ano}? Eles continuam guardados.`) && a.lista.forEach((m) => marcar(m.id, undefined))}>Tirar todos</button>}
          <button type="button" onClick={() => { setBusca(''); setColocando(true); }}><Plus size={15} aria-hidden /> Colocar livros</button>
        </Titulo>
        {a.lista.length === 0 ? <p className="jogos__nota">Toque em “Colocar livros” e escolha o que quer ler em {ano}.</p> : (
          <ul className="series__grade">
            {a.lista.map(({ id, dados }) => (
              <li key={id} className="metas__livro">
                <button type="button" onClick={() => abrir(id)} title={dados.titulo}>
                  <CapaLivro livro={dados} />
                  <strong>{dados.titulo}</strong>
                  <small>{dados.paginas ? `${dados.paginas} páginas` : dados.autor}</small>
                </button>
                <button type="button" className="metas__tirar" onClick={() => marcar(id, undefined)} aria-label={`Tirar ${dados.titulo} da meta`} title="Tirar da meta"><X size={14} aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
      </section>}
      </div>

      {colocando && (
        <Janela titulo={`Livros de ${ano}`} aoFechar={() => setColocando(false)} estilo={variaveisDaJanela(lerEstilo())}>
          <div className="ficha__dados">
            <label className="livros__procurar">
              <Search size={18} aria-hidden />
              <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar…" aria-label="Pesquisar livro" />
            </label>
            <ul className="metas__escolher">
              {paraColocar.map(({ id, dados }) => (
                <li key={id}>
                  <button type="button" aria-pressed={dados.meta === ano} onClick={() => marcar(id, dados.meta === ano ? undefined : ano)}>
                    <span><strong>{dados.titulo}</strong><small>{[dados.autor, dados.paginas && `${dados.paginas} p.`].filter(Boolean).join(' · ')}</small></span>
                    {dados.meta === ano ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Janela>
      )}
    </div>
  );
}
