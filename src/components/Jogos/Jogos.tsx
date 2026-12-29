import { ArrowLeft, Gamepad2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { obter, salvar } from '../../data/armazem';
import {
  biblioteca, capaDoJogo, capaReserva, concluirSteam, conectarSteam, conquistas, desconectarSteam, ordenarJogos,
  steamDisponivel, steamId, type Biblioteca, type Conquistas, type Jogo,
} from '../../data/steam';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import './Jogos.css';

const ESTADOS = [
  { valor: '', rotulo: 'Sem marcação' },
  { valor: 'jogando', rotulo: 'Jogando' },
  { valor: 'finalizado', rotulo: 'Finalizado' },
  { valor: 'platinado', rotulo: 'Platinado' },
  { valor: 'jogado', rotulo: 'Jogado' },
];

const POR_VEZ = 12;
const horas = (minutos: number) => (minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 60).toLocaleString('pt-BR')} h`);
const estadoDe = (appid: number) => obter<{ estado: string }>('jogos', String(appid))?.estado ?? '';

function CartaoJogo({ jogo }: { jogo: Jogo }) {
  useVersaoDados();
  const [feitas, setFeitas] = useState<Conquistas>();
  const [capa, setCapa] = useState<string | null>(capaDoJogo(jogo.appid));
  const porcentagem = feitas?.total ? Math.round((feitas.feitas / feitas.total) * 100) : null;
  const marcado = estadoDe(jogo.appid);
  // 100% das conquistas já conta como platinado, se a pessoa não marcou outra coisa.
  const estado = marcado || (porcentagem === 100 ? 'platinado' : '');

  useEffect(() => {
    let vale = true;
    if (jogo.minutos > 0) conquistas(jogo.appid).then((c) => vale && setFeitas(c)).catch(() => {});
    return () => void (vale = false);
  }, [jogo.appid, jogo.minutos]);

  return (
    <li className="jogo">
      <div className="jogo__capa">
        {capa ? (
          <img src={capa} alt="" loading="lazy" onError={() => setCapa((c) => (c === capaDoJogo(jogo.appid) ? capaReserva(jogo.appid) : null))} />
        ) : <Gamepad2 size={32} aria-hidden />}
        {estado === 'platinado' && <span className="jogo__trofeu" title="Platinado"><Trophy size={14} aria-hidden /></span>}
      </div>
      <strong title={jogo.nome}>{jogo.nome}</strong>
      <span>
        {horas(jogo.minutos)}
        {jogo.ultimo > 0 && ` · ${new Date(jogo.ultimo * 1000).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })}`}
      </span>
      {porcentagem !== null && (
        <span className="jogo__conquistas">
          <progress value={feitas!.feitas} max={feitas!.total} aria-label={`Conquistas de ${jogo.nome}`} />
          {feitas!.feitas}/{feitas!.total} · {porcentagem}%
        </span>
      )}
      <select aria-label={`Situação de ${jogo.nome}`} value={estado}
        onChange={(e) => void salvar('jogos', String(jogo.appid), { estado: e.target.value })}>
        {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
      </select>
    </li>
  );
}

export function Jogos({ voltar }: { voltar: () => void }) {
  useVersaoDados();
  const id = steamId();
  const [dados, setDados] = useState<Biblioteca | null>(null);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('');
  const [quantos, setQuantos] = useState(POR_VEZ);

  useEffect(() => {
    if (!steamDisponivel) return;
    let vale = true;
    setErro('');
    concluirSteam()
      .then(biblioteca)
      .then((d) => vale && setDados(d))
      .catch((e: Error) => vale && setErro(e.message));
    return () => void (vale = false);
  }, [id]);

  const todos = dados ? ordenarJogos(dados.jogos) : [];
  const lista = filtro ? todos.filter((j) => estadoDe(j.appid) === filtro) : todos;

  return (
    <div className="jogos">
      <button type="button" className="jogos__voltar" onClick={voltar}>
        <ArrowLeft size={18} aria-hidden /> Voltar
      </button>
      {erro && <p role="alert">{erro}</p>}

      {!steamDisponivel ? (
        <Cartao titulo="Steam"><p>A Steam precisa que o app esteja ligado à sua conta na nuvem.</p></Cartao>
      ) : !id ? (
        <Cartao titulo="Steam">
          <p>Entre com a sua conta da Steam para trazer seus jogos.</p>
          <Botao onClick={conectarSteam}>Entrar com a Steam</Botao>
        </Cartao>
      ) : !dados ? (
        !erro && <p>Carregando seus jogos…</p>
      ) : dados.privado ? (
        <Cartao titulo="Jogos fechados">
          <p>Na Steam, abra Editar perfil → Privacidade e deixe “Detalhes dos jogos” como Público. Depois volte aqui.</p>
        </Cartao>
      ) : (
        <>
          <div className="jogos__topo">
            {dados.perfil.foto && <img src={dados.perfil.foto} alt="" />}
            <p>
              <strong>{dados.perfil.nome}</strong>
              <span>{todos.length} jogos · {horas(todos.reduce((t, j) => t + j.minutos, 0))} jogadas</span>
            </p>
            <select aria-label="Mostrar" value={filtro} onChange={(e) => { setFiltro(e.target.value); setQuantos(POR_VEZ); }}>
              <option value="">Todos</option>
              {ESTADOS.slice(1).map((o) => <option key={o.valor} value={o.valor}>{o.rotulo}</option>)}
            </select>
          </div>
          {lista.length === 0 ? <p>Nenhum jogo marcado assim ainda.</p> : (
            <ul className="jogos__grade">
              {lista.slice(0, quantos).map((j) => <CartaoJogo key={j.appid} jogo={j} />)}
            </ul>
          )}
          {lista.length > quantos && <Botao variante="suave" onClick={() => setQuantos((n) => n + POR_VEZ)}>Mostrar mais</Botao>}
        </>
      )}
      {steamDisponivel && id && <button type="button" className="jogos__sair" onClick={() => void desconectarSteam().then(() => setDados(null))}>Desconectar a Steam</button>}
    </div>
  );
}
