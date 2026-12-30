// As contas ligadas ao app, uma embaixo da outra.
import { CalendarDays, Check, Gamepad2, Music, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { conectarGoogle, desconectarGoogle, googleConfigurado, googleLigado, prepararGoogle } from '../../data/google';
import { conectarSpotify, desconectarSpotify, enderecoAceito, spotifyConectado, spotifyConfigurado, spotifyControla } from '../../data/spotify';
import { conectarSteam, desconectarSteam, steamDisponivel, steamId } from '../../data/steam';
import { useVersaoDados } from '../../data/useDados';
import { Aviso } from '../Aviso/Aviso';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import './Conexoes.css';

interface Props {
  Icone: LucideIcon;
  nome: string;
  para: string;
  conectada: boolean;
  /** Por que não dá para conectar agora, se for o caso. */
  falta?: string;
  conectar: () => void;
  sair: () => void;
  /** Botão a mais quando a conta está ligada. */
  extra?: ReactNode;
}

function Conexao({ Icone, nome, para, conectada, falta, conectar, sair, extra }: Props) {
  return (
    <li className="conexao">
      <span className="conexao__icone"><Icone size={22} aria-hidden /></span>
      <div className="conexao__texto">
        <strong>{nome}</strong>
        <span>{falta ?? para}</span>
        {conectada && <small><Check size={13} strokeWidth={3} aria-hidden /> Conta conectada</small>}
      </div>
      <div className="conexao__acoes">
        {conectada ? (
          <>
            {extra}
            <Botao variante="suave" onClick={sair}>Desconectar</Botao>
          </>
        ) : !falta && <Botao onClick={conectar}>Conectar</Botao>}
      </div>
    </li>
  );
}

export function Conexoes() {
  useVersaoDados();
  const [spotify, setSpotify] = useState(spotifyConectado);
  const [google, setGoogle] = useState(googleLigado);
  const [erro, setErro] = useState('');

  // O Google precisa estar carregado antes do clique, senão a janela é bloqueada.
  useEffect(() => {
    if (googleConfigurado) void prepararGoogle().catch(() => {});
  }, []);

  return (
    <Cartao titulo="Contas conectadas">
      <ul className="conexoes">
        <Conexao Icone={Music} nome="Spotify" para="Conecte para ouvir e organizar as suas músicas."
          conectada={spotify} conectar={() => void conectarSpotify()} sair={() => { desconectarSpotify(); setSpotify(false); }}
          falta={!spotifyConfigurado ? 'Falta configurar o Spotify no app.' : !spotify && !enderecoAceito() ? 'Para conectar, abra o app por 127.0.0.1 em vez de localhost.' : undefined}
          extra={!spotifyControla() && <Botao onClick={() => void conectarSpotify()}>Liberar os botões</Botao>} />
        <Conexao Icone={Gamepad2} nome="Steam" para="Conecte para trazer os jogos e o último jogado."
          conectada={Boolean(steamId())} conectar={conectarSteam} sair={() => void desconectarSteam()}
          falta={steamDisponivel ? undefined : 'A Steam precisa da sincronização ligada.'} />
        <Conexao Icone={CalendarDays} nome="Google Agenda" para="Conecte para ver os seus compromissos."
          conectada={google} falta={googleConfigurado ? undefined : 'Falta configurar o Google no app.'}
          conectar={() => { setErro(''); conectarGoogle().then(() => setGoogle(true), (e: Error) => setErro(e.message)); }}
          sair={() => { desconectarGoogle(); setGoogle(false); }} />
      </ul>
      <Aviso texto={erro} />
    </Cartao>
  );
}
