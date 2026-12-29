import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/nunito';
import '@fontsource-variable/quicksand';
import '@fontsource-variable/lora';
import '@fontsource-variable/inter';
import './theme/tokens.css';
import './theme/temas.css';
import './theme/global.css';
import './theme/floresta.css';
import { App } from './app/App';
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

// Se a página está voltando do Spotify, termina a conexão antes de desenhar.
concluirConexao().catch(console.error).finally(desenhar);
