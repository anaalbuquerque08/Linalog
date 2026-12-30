import { useNomeSecao } from '../../app/secoes';
import { obter, salvar } from '../../data/armazem';
import type { Ajustes } from '../../data/agendaAjustes';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Secao } from '../../app/secoes';
import { Aviso } from '../../components/Aviso/Aviso';
import { Botao } from '../../components/Botao/Botao';
import { Cartao } from '../../components/Cartao/Cartao';
import { useBalao } from '../../components/Eventos/Balao';
import { Eventos } from '../../components/Eventos/Eventos';
import { Legenda } from '../../components/Eventos/Legenda';
import { Marca } from '../../components/Eventos/Marca';
import { NovoEvento } from '../../components/Eventos/NovoEvento';
import { useCategorias } from '../../components/Eventos/useCategorias';
import { useEventos } from '../../components/Eventos/useEventos';
import { Pagina } from '../../components/Pagina/Pagina';
import { algumaContaEmDia, conectarGoogle, contaExtra, desconectarExtra, desconectarGoogle, googleConfigurado, googleEmDia, googleLigado, googlePodeEscrever, prepararGoogle } from '../../data/google';
import { categoriaDe } from '../../data/agendaModelo';
import { useEspaco, useEspacos } from '../../data/espaco';
import { dataLocal } from '../../data/modelos';
import '../../components/Jogos/Jogos.css';
import './Agenda.css';

function Mes({ aoLiberar, aoOutra, aoSairOutra, aoSair }: { aoLiberar: () => void; aoOutra: () => void; aoSairOutra: () => void; aoSair: () => void }) {
  const [hoje] = useState(() => new Date());
  const [dia, setDia] = useState(hoje);
  const ano = dia.getFullYear();
  const mes = dia.getMonth();
  // A grade começa no domingo da primeira semana e vai até fechar a última.
  const primeiro = 1 - new Date(ano, mes, 1).getDay();
  const quadros = Math.ceil((1 - primeiro + new Date(ano, mes + 1, 0).getDate()) / 7) * 7;
  const dias = Array.from({ length: quadros }, (_, i) => new Date(ano, mes, primeiro + i));
  const { eventos, erro, buscando, atualizar } = useEventos(dias[0], new Date(ano, mes, primeiro + quadros));
  const { categorias, visivel } = useCategorias();
  const espaco = useEspaco();
  const outra = contaExtra();
  const [novo, setNovo] = useState(false);
  const { aoPassar, balao } = useBalao();
  const [filtro, setFiltro] = useState('');
  // Com um filtro, aparece só o grupo escolhido, mesmo que ele esteja oculto na legenda.
  const visiveis = eventos.filter((e) => { const c = categoriaDe(e, categorias); return espaco === 'pessoal' && filtro ? c.id === filtro : visivel(e); });
  const doDia = (d: string) => visiveis.filter((e) => e.dias.includes(d));
  const escolhido = dataLocal(dia);
  const ajustes = obter<Ajustes>('config', 'agendaAjustes') ?? {};
  const excluidos = Object.values(ajustes).filter((a) => a.escondido).length;
  const restaurar = () => void salvar('config', 'agendaAjustes', Object.fromEntries(Object.entries(ajustes).map(([k, a]) => [k, { ...a, escondido: undefined }])));
  const nome = dia.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="agenda__colunas">
    <div className="agenda">
      <div className="agenda__barra">
        <button type="button" onClick={() => setDia(new Date(ano, mes - 1, 1))} aria-label="Mês anterior"><ChevronLeft size={20} aria-hidden /></button>
        <h2>{nome}</h2>
        <button type="button" onClick={() => setDia(new Date(ano, mes + 1, 1))} aria-label="Próximo mês"><ChevronRight size={20} aria-hidden /></button>
        <Botao variante="suave" onClick={() => setDia(new Date())}>Hoje</Botao>
        <button type="button" onClick={atualizar} disabled={buscando || !algumaContaEmDia()} aria-label="Sincronizar com o Google" title="Sincronizar com o Google">
          <RefreshCw size={18} className={buscando ? 'gira' : undefined} aria-hidden />
        </button>
      </div>
      <Aviso texto={erro} />

      <div className="agenda__grade">
        {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((s) => <span key={s} className="agenda__semana" aria-hidden>{s}</span>)}
        {dias.map((d) => {
          const chave = dataLocal(d);
          const itens = doDia(chave);
          return (
            <button key={chave} type="button" className={`agenda__dia${d.getMonth() === mes ? '' : ' agenda__dia--fora'}`}
              aria-pressed={chave === escolhido} aria-current={chave === dataLocal(hoje) ? 'date' : undefined}
              aria-label={`${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, ${itens.length} compromisso(s)`}
              onClick={() => setDia(d)}
              {...aoPassar(itens)}>
              <b>{d.getDate()}</b>
              <span className="agenda__bolinhas">
                {itens.map((e) => <Marca key={e.id} categoria={categoriaDe(e, categorias)} titulo={e.titulo} />)}
              </span>
            </button>
          );
        })}
      </div>

      <Cartao titulo={dia.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}>
        {doDia(escolhido).length > 0 ? <Eventos editavel itens={doDia(escolhido)} /> : <p className="agenda__nota">Nada marcado neste dia.</p>}
      </Cartao>
      {balao}
    </div>
    <aside className="agenda">
      {googlePodeEscrever()
        ? <Botao onClick={() => setNovo(true)} disabled={!googleEmDia()}><Plus size={16} aria-hidden /> Novo compromisso</Botao>
        : <Botao onClick={aoLiberar}>Liberar para adicionar</Botao>}
      {espaco === 'pessoal' && <Legenda />}
      {excluidos > 0 && <Botao variante="suave" onClick={restaurar}>Trazer de volta os excluídos ({excluidos})</Botao>}
      <Cartao titulo="Outra conta">
        {outra ? (
          <>
            <p className="agenda__nota">{outra.email} · só leitura{outra.emDia ? '' : ' · acesso vencido'}</p>
            {!outra.emDia && <Botao onClick={aoOutra}>Reconectar</Botao>}
            <Botao variante="suave" onClick={aoSairOutra}>Desconectar</Botao>
          </>
        ) : (
          <Botao variante="suave" onClick={aoOutra}>Conectar outra conta</Botao>
        )}
      </Cartao>
      {espaco === 'pessoal' && <Cartao titulo="Filtro">
        <div className="agenda__filtro">
          {[{ id: '', nome: 'Tudo', cor: '' }, ...categorias].map((c) => (
            <button key={c.id} type="button" aria-pressed={filtro === c.id} onClick={() => setFiltro(c.id)}>
              {c.cor && <i style={{ background: c.cor }} />}{c.nome}
            </button>
          ))}
        </div>
      </Cartao>}
      <Botao variante="suave" onClick={aoSair}>Desconectar o Google</Botao>
    </aside>
    {novo && <NovoEvento dia={dia} categorias={categorias} grupoInicial={espaco === 'pessoal' ? '' : espaco} aoCriar={atualizar} aoFechar={() => setNovo(false)} />}
    </div>
  );
}

export default function Agenda({ secao }: { secao: Secao }) {
  const nomeSecao = useNomeSecao(secao);
  const [ligado, setLigado] = useState(googleLigado);
  const [emDia, setEmDia] = useState(googleEmDia);
  const [erro, setErro] = useState('');
  const espaco = useEspaco();
  const nomeEspaco = useEspacos().espacos.find((e) => e.id === espaco)?.nome;
  const [outra, setOutra] = useState(() => JSON.stringify(contaExtra()));

  useEffect(() => {
    if (googleConfigurado) void prepararGoogle().catch((e: Error) => setErro(e.message));
    const relogio = setInterval(() => { setEmDia(googleEmDia()); setOutra(JSON.stringify(contaExtra())); }, 60_000);
    return () => clearInterval(relogio);
  }, []);

  const conectar = () => {
    setErro('');
    conectarGoogle().then(() => { setLigado(true); setEmDia(true); }, (e: Error) => setErro(e.message));
  };

  const conectarOutra = () => {
    setErro('');
    conectarGoogle('extra').then(() => setOutra(JSON.stringify(contaExtra())), (e: Error) => setErro(e.message));
  };
  const sairOutra = () => { desconectarExtra(); setOutra(JSON.stringify(contaExtra())); };

  return (
    <Pagina titulo={nomeEspaco ? `${nomeSecao} · ${nomeEspaco}` : nomeSecao}>
      <div className="agenda__tudo">
        <Aviso texto={erro} />
        {!ligado ? (
          <Cartao titulo="Sua Google Agenda">
            {!googleConfigurado ? (
              <p>Falta o Client ID do Google no arquivo <code>.env.local</code>.</p>
            ) : (
              <>
                <p className="agenda__nota">Conecte para ver seus compromissos aqui. O Linalog mostra a agenda e adiciona o que você pedir.</p>
                <Botao onClick={conectar}><CalendarDays size={16} aria-hidden /> Conectar Google Agenda</Botao>
              </>
            )}
          </Cartao>
        ) : (
          <>
            {!emDia && (
              <Cartao>
                <p className="agenda__nota">O acesso ao Google venceu. Reconecte para atualizar os compromissos.</p>
                <Botao onClick={conectar}>Reconectar</Botao>
              </Cartao>
            )}
            <Mes key={`${espaco}${emDia}${googlePodeEscrever()}${outra}`} aoLiberar={conectar} aoOutra={conectarOutra} aoSairOutra={sairOutra}
              aoSair={() => { desconectarGoogle(); setLigado(false); setEmDia(false); }} />
          </>
        )}
      </div>
    </Pagina>
  );
}
