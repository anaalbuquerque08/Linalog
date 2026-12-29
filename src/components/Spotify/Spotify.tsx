import { useState } from 'react';
import { conectarSpotify, desconectarSpotify, enderecoAceito, redirecionamento, spotifyConectado, spotifyConfigurado, spotifyControla } from '../../data/spotify';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import './Spotify.css';

export function Spotify() {
  const [conectado, setConectado] = useState(spotifyConectado);

  return (
    <Cartao titulo="Spotify">
      {!spotifyConfigurado ? (
        <p>Falta o Client ID do seu app do Spotify no arquivo <code>.env.local</code>.</p>
      ) : conectado ? (
        <>
        {!spotifyControla() && <Botao onClick={() => void conectarSpotify()}>Reconectar para liberar os botões</Botao>}
        <Botao variante="suave" onClick={() => { desconectarSpotify(); setConectado(false); }}>Desconectar</Botao>
        </>
      ) : enderecoAceito() ? (
        <Botao onClick={() => void conectarSpotify()}>Conectar meu Spotify</Botao>
      ) : (
        <p>Para conectar, abra o app por <strong>127.0.0.1</strong> em vez de localhost.</p>
      )}
      <p className="spotify__dica">Endereço de retorno para cadastrar no Spotify: <code>{redirecionamento()}</code></p>
    </Cartao>
  );
}
