import { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Portao } from '../components/Portao/Portao';
import { Painel } from '../components/Painel/Painel';
import { Navegacao } from '../components/Navegacao/Navegacao';
import { ProvedorTema } from '../theme/ContextoTema';
import { SECOES } from './secoes';
import './App.css';

export function App() {
  return (
    <ProvedorTema>
      <Suspense fallback={<p className="app__carregando">Carregando…</p>}>
        <Portao>
          <BrowserRouter>
            <Navegacao />
            <Painel>
              <Suspense fallback={<p className="app__carregando">Carregando…</p>}>
                <Routes>
                  {SECOES.map((secao) => (
                    <Route key={secao.id} path={secao.caminho} element={<secao.Tela secao={secao} />} />
                  ))}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </Painel>
          </BrowserRouter>
        </Portao>
      </Suspense>
    </ProvedorTema>
  );
}
