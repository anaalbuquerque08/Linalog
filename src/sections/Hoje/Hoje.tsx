import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Botao } from '../../components/Botao/Botao';
import { Banner } from '../../components/Banner/Banner';
import { CartaoJogo } from '../../components/Midia/CartaoMidia';
import { ContasAPagar } from '../../components/Financas/ContasAPagar';
import { cartoes as cartoesDoBanco, recorrentes } from '../../data/financas';
import { Tarefas } from '../../components/Tarefas/Tarefas';
import { Destaque } from '../../components/Midia/Destaque';
import { TocandoAgora } from '../../components/TocandoAgora/TocandoAgora';
import { Cartao } from '../../components/Cartao/Cartao';
import { ProximosEventos } from '../../components/Eventos/ProximosEventos';
import { CartoesHoje } from '../../components/CartoesHoje/CartoesHoje';
import { ContadorAgua } from '../../components/ContadorAgua/ContadorAgua';
import { Mural } from '../../components/Mural/Mural';
import { Recado } from '../../components/Recado/Recado';
import { MiniCalendario } from '../../components/MiniCalendario/MiniCalendario';
import { Pagina } from '../../components/Pagina/Pagina';
import { HojeTrabalho } from '../../components/HojeTrabalho/HojeTrabalho';
import { NovidadesDoDia, useNovidadesDoDia } from '../../components/Midia/NovidadesDoDia';
import { UltimaSerie, ultimaVista } from '../../components/Midia/UltimaSerie';
import { UltimaLeitura } from '../../components/Midia/UltimaLeitura';
import { carregarEstante } from '../../components/Livros/carregarEstante';
import { ultimaLeitura, type Livro } from '../../data/livrosModelo';
import { useAtualizarSeries } from '../../components/Series/Novidades';
import { useEspaco, useEspacos } from '../../data/espaco';
import { googleLigado } from '../../data/google';
import { dataLocal, lerPerfil } from '../../data/modelos';
import { listar } from '../../data/armazem';
import type { Serie } from '../../data/seriesModelo';
import { useVersaoDados } from '../../data/useDados';
import { useTema } from '../../theme/ContextoTema';
import './Hoje.css';

/** Mantém a data certa se o app ficar aberto de um dia para o outro. */
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const atualizar = () => setAgora(new Date());
    const relogio = setInterval(atualizar, 60_000);
    document.addEventListener('visibilitychange', atualizar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', atualizar);
    };
  }, []);
  return agora;
}

export default function Hoje() {
  const agora = useAgora();
  const id = useEspaco();
  const espaco = useEspacos().espacos.find((e) => e.id === id);
  return espaco ? <HojeTrabalho key={id} espaco={espaco} agora={agora} /> : <HojePessoal agora={agora} />;
}

function HojePessoal({ agora }: { agora: Date }) {
  const [editando, setEditando] = useState(false);
  const perfil = lerPerfil();
  const { preferencias } = useTema();
  const navegar = useNavigate();
  useAtualizarSeries();
  useVersaoDados();
  useEffect(() => void carregarEstante(), []);
  const leitura = ultimaLeitura(listar<Livro>('livros'));
  const novidades = useNovidadesDoDia();
  const serie = ultimaVista(listar<Serie>('series'));
  const hora = agora.getHours();
  const saudacao = hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite';
  const data = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  const cartoes = [
    { id: 'tarefas', conteudo: <Tarefas dia={dataLocal(agora)} /> },
    ...(cartoesDoBanco().length || recorrentes().length ? [{ id: 'contas', conteudo: <ContasAPagar mini mes={dataLocal(agora).slice(0, 7)} irPara={(aba, sub) => navegar(`/financas?aba=${aba}${sub ? `&sub=${sub}` : ''}`)} /> }] : []),
    { id: 'jogando', conteudo: <CartaoJogo /> },
    ...(serie ? [{ id: 'assistindo', conteudo: <UltimaSerie {...serie} /> }] : []),
    ...(leitura ? [{ id: 'lendo', conteudo: <UltimaLeitura {...leitura} /> }] : []),
    ...(novidades.length ? [{ id: 'novidades', conteudo: <NovidadesDoDia itens={novidades} abrirSerie={(id) => navegar(`/midia?ver=series&serie=${id}`)} /> }] : []),
    { id: 'destaque', conteudo: <Destaque editando={editando} /> },
    { id: 'agua', conteudo: <ContadorAgua dia={dataLocal(agora)} /> },
    { id: 'calendario', conteudo: <MiniCalendario hoje={agora} /> },
    { id: 'mural', conteudo: <Mural /> },
    { id: 'recado', conteudo: <Recado /> },
    ...(googleLigado()
      ? [{ id: 'agenda', conteudo: <ProximosEventos /> }]
      : perfil?.acompanhar.includes('agenda')
        ? [{
            id: 'agenda',
            conteudo: (
              <Cartao titulo="Agenda do dia">
                <p className="hoje__vazio"><Link to="/agenda">Conectar a Google Agenda</Link></p>
              </Cartao>
            ),
          }]
        : []),
    ...(perfil?.acompanhar.includes('trabalho')
      ? [{
          id: 'trabalho',
          conteudo: (
            <Cartao titulo="Tarefas do trabalho">
              <p className="hoje__vazio">As tarefas do ClickUp entram aqui quando a integração ficar pronta.</p>
            </Cartao>
          ),
        }]
      : []),
  ];

  return (
    <Pagina
      titulo={preferencias.mensagem || (perfil?.nome ? `${saudacao}, ${perfil.nome}` : saudacao)}
      cabecalho={(titulo) => (
        <Banner editando={editando} aoEditar={() => setEditando((v) => !v)} titulo={titulo} subtitulo={data.charAt(0).toUpperCase() + data.slice(1)} hora={hora}
          inicial={perfil?.nome.charAt(0).toUpperCase() || '☺'} />
      )}
    >
      <TocandoAgora />
      <CartoesHoje cartoes={cartoes} editando={editando} />
      <div className="hoje__finalizar">
        <Botao disabled>Finalizar o dia</Botao>
        <p className="hoje__vazio">O ritual de fechar o dia chega na próxima etapa.</p>
      </div>
    </Pagina>
  );
}
