import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import './src/theme/tokens.css';
import './src/theme/temas.css';
import './src/theme/global.css';
import './src/sections/Financas/Financas.css';
import { ProvedorTema } from './src/theme/ContextoTema';
import { Saidas } from './src/components/Financas/Saidas';
import { SeletorIcone } from './src/components/SeletorIcone/SeletorIcone';
import { abrirArmazem, salvar } from './src/data/armazem';
import { reconhecerGastos } from './src/data/financas';
import { dataLocal } from './src/data/modelos';

await abrirArmazem('previa-m' + Date.now());
const mes = dataLocal().slice(0, 7);
const nomes = ['RENNER LOJA', 'YOUCOM', 'REDE MIX', 'ATACADAO', 'SUBWAY SAVANA', 'SCP - ESTAC COMPLEXO', 'Agua mineral', 'Cerveja', 'DISAL CONSORCIOS', 'IOF compra internacional'];
for (const [n, nome] of nomes.entries()) await salvar('gastos', String(n), { valor: 1000 + n * 137, data: `${mes}-${String(20 - n).padStart(2, '0')}`, forma: 'debito', descricao: nome, icone: 'carteira' });
reconhecerGastos();
createRoot(document.getElementById('root')!).render(<ProvedorTema><MemoryRouter><div style={{ padding: 12 }}><div style={{ height: 130, overflow: 'hidden', marginBottom: 12 }}><SeletorIcone valor="carteira" aoEscolher={() => {}} /></div><Saidas mes={mes} anotar={() => {}} irMes={() => {}} editar={() => {}} editarCartoes={() => {}} /></div></MemoryRouter></ProvedorTema>);
