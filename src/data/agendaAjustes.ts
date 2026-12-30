// O que a pessoa mudou em um compromisso, só dentro do app: o Google e as finanças continuam como estão.
import type { Evento } from './google';

export interface Ajuste { titulo?: string; categoria?: string; dia?: string; escondido?: boolean }
export type Ajustes = Record<string, Ajuste>;

/** Nome, categoria e exclusão de uma data das finanças valem para todos os meses. */
export const chaveDoEvento = (e: Pick<Evento, 'id'>) => (e.id.startsWith('financas-') ? e.id.replace(/-\d{4}-\d{2}-\d{2}$/, '') : e.id);

/** O nome sem o "✓" e sem o valor, que as finanças põem sozinhas. */
export const nomeDoEvento = (titulo: string) => titulo.replace(/^✓ /, '').replace(/ · R\$.*$/, '');

export function ajustarEventos(eventos: Evento[], ajustes: Ajustes): Evento[] {
  return eventos.flatMap((e) => {
    const geral = ajustes[chaveDoEvento(e)];
    // A data muda só naquele dia, mesmo nas que se repetem.
    const dia = ajustes[e.id]?.dia;
    if (geral?.escondido) return [];
    let novo = e;
    if (geral?.titulo) {
      const financas = e.id.startsWith('financas-');
      novo = { ...novo, titulo: financas ? e.titulo.replace(nomeDoEvento(e.titulo), () => geral.titulo!) : geral.titulo };
    }
    if (geral?.categoria) novo = { ...novo, categoria: geral.categoria };
    if (dia) {
      const trocar = (iso: string) => dia + iso.slice(10);
      novo = { ...novo, dias: [dia], inicio: trocar(e.inicio), fim: trocar(e.inicio) === e.inicio ? e.fim : trocar(e.fim) };
    }
    return [novo];
  });
}
