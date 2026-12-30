import { Link } from 'react-router';
import type { Espaco } from '../../data/espaco';
import { googleLigado } from '../../data/google';
import { dataLocal } from '../../data/modelos';
import { Cartao } from '../Cartao/Cartao';
import { ProximosEventos } from '../Eventos/ProximosEventos';
import { MiniCalendario } from '../MiniCalendario/MiniCalendario';
import { Pagina } from '../Pagina/Pagina';
import { Tarefas } from '../Tarefas/Tarefas';

/** O Hoje de um espaço criado: só o que foi escolhido para ele. */
export function HojeTrabalho({ espaco, agora }: { espaco: Espaco; agora: Date }) {
  const data = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const tem = (item: Espaco['itens'][number]) => espaco.itens.includes(item);

  return (
    <Pagina titulo={espaco.nome} subtitulo={data.charAt(0).toUpperCase() + data.slice(1)}>
      {tem('tarefas') && <Tarefas dia={dataLocal(agora)} colecao={`tarefas-${espaco.id}`} />}
      {tem('compromissos') && (googleLigado() ? <ProximosEventos /> : (
        <Cartao titulo="Próximos compromissos"><Link to="/agenda">Conectar a Google Agenda</Link></Cartao>
      ))}
      {tem('calendario') && <MiniCalendario hoje={agora} />}
    </Pagina>
  );
}
