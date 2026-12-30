import { lazy, type ComponentType } from 'react';
import { ESTILOS_DE_TEMA, type EstiloDeTema } from '../theme/estilos';
import type { Preferencias } from '../theme/preferencias';
import type { NomeIcone } from '../components/Icone/catalogo';
import { useTema } from '../theme/ContextoTema';

export type IdSecao =
  | 'hoje' | 'agenda' | 'financas' | 'habitos' | 'trabalho'
  | 'saude' | 'midia' | 'metas' | 'diario' | 'personalizar';

export interface Secao {
  id: IdSecao;
  rotulo: string;
  caminho: string;
  icone: NomeIcone;
  /** Aparece no menu mesmo sem ser escolhida no questionário. */
  fixa?: boolean;
  Tela: ComponentType<{ secao: Secao }>;
}

// Cada seção é baixada só quando aberta.
export const SECOES: Secao[] = [
  { id: 'hoje', rotulo: 'Hoje', caminho: '/', icone: 'sol', fixa: true, Tela: lazy(() => import('../sections/Hoje/Hoje')) },
  { id: 'agenda', rotulo: 'Agenda', caminho: '/agenda', icone: 'agenda', Tela: lazy(() => import('../sections/Agenda/Agenda')) },
  { id: 'financas', rotulo: 'Finanças', caminho: '/financas', icone: 'carteira', Tela: lazy(() => import('../sections/Financas/Financas')) },
  { id: 'habitos', rotulo: 'Hábitos', caminho: '/habitos', icone: 'lista', Tela: lazy(() => import('../sections/Habitos/Habitos')) },
  { id: 'trabalho', rotulo: 'Trabalho', caminho: '/trabalho', icone: 'trabalho', Tela: lazy(() => import('../sections/Trabalho/Trabalho')) },
  { id: 'saude', rotulo: 'Saúde', caminho: '/saude', icone: 'saude', Tela: lazy(() => import('../sections/Saude/Saude')) },
  { id: 'midia', rotulo: 'Mídia', caminho: '/midia', icone: 'filme', Tela: lazy(() => import('../sections/Midia/Midia')) },
  { id: 'metas', rotulo: 'Metas', caminho: '/metas', icone: 'alvo', Tela: lazy(() => import('../sections/Metas/Metas')) },
  { id: 'diario', rotulo: 'Diário', caminho: '/diario', icone: 'diario', fixa: true, Tela: lazy(() => import('../sections/Diario/Diario')) },
  { id: 'personalizar', rotulo: 'Personalizar', caminho: '/personalizar', icone: 'paleta', fixa: true, Tela: lazy(() => import('../sections/Personalizar/Personalizar')) },
];

export function useIconeSecao(secao: Secao): NomeIcone {
  return iconeDaSecao(useTema().preferencias, secao);
}

export function useNomeSecao(secao: Secao): string {
  return useTema().preferencias.nomes[secao.id]?.trim() || secao.rotulo;
}

/** O conjunto do tema vale por cima dos ícones escolhidos, que continuam guardados. */
export function iconeDaSecao(p: Pick<Preferencias, 'icones' | 'estiloIcones'>, secao: Secao): NomeIcone {
  return ESTILOS_DE_TEMA[p.estiloIcones as EstiloDeTema]?.icones[secao.id] ?? p.icones[secao.id] ?? secao.icone;
}
