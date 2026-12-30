import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/nunito';
import '@fontsource-variable/quicksand';
import '@fontsource-variable/lora';
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource-variable/raleway';
import '@fontsource-variable/josefin-sans';
import '@fontsource-variable/outfit';
import '@fontsource-variable/exo-2';
import '@fontsource-variable/merriweather';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/dancing-script';
import '@fontsource-variable/cinzel';
import './theme/tokens.css';
import './theme/temas.css';
import './theme/global.css';
import './theme/floresta.css';
import './theme/fundos.css';
import { App } from './app/App';
import { ligarToque, religarImagens } from './app/toque';
import { concluirConexao } from './data/spotify';
import { receberRetornoSteam } from './data/steam';

registerSW({ immediate: true });

const desenhar = () =>
  createRoot(document.getElementById('raiz')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );

receberRetornoSteam();
ligarToque();
religarImagens();

// Se a página está voltando do Spotify, termina a conexão antes de desenhar.
concluirConexao().catch(console.error).finally(desenhar);
