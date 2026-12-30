import { Cake, CreditCard, DollarSign, Drama, Flame, Ghost, Gift, Heart, PartyPopper, Rabbit, Star, TreePine, type LucideIcon } from 'lucide-react';
import { especialDe, type Categoria, type Especial, type Simbolo } from '../../data/agendaModelo';

export const SIMBOLOS: { valor: Simbolo; rotulo: string; Icone?: LucideIcon }[] = [
  { valor: '', rotulo: 'Bolinha' },
  { valor: 'cifrao', rotulo: 'Cifrão', Icone: DollarSign },
  { valor: 'cartao', rotulo: 'Cartão', Icone: CreditCard },
  { valor: 'bolo', rotulo: 'Bolo', Icone: Cake },
  { valor: 'presente', rotulo: 'Presente', Icone: Gift },
  { valor: 'coracao', rotulo: 'Coração', Icone: Heart },
  { valor: 'estrela', rotulo: 'Estrela', Icone: Star },
];

const DESENHOS: Record<Especial, LucideIcon> = { natal: TreePine, anonovo: PartyPopper, halloween: Ghost, carnaval: Drama, pascoa: Rabbit, junina: Flame };

/** O sinal de um grupo no calendário e na legenda: bolinha ou desenho, na cor dele. */
export function Marca({ categoria, titulo }: { categoria: Categoria; titulo?: string }) {
  // Uma data especial vale mais que o desenho do grupo.
  const especial = titulo ? especialDe(titulo) : undefined;
  if (especial) {
    const Desenho = DESENHOS[especial.id];
    return <Desenho className="marca" size={16} strokeWidth={2.5} color={especial.cor} aria-hidden />;
  }
  const Icone = SIMBOLOS.find((s) => s.valor === (categoria.simbolo ?? ''))?.Icone;
  return Icone
    ? <Icone className="marca" size={16} strokeWidth={3} color={categoria.cor} aria-hidden />
    : <i className="marca marca--bolinha" style={{ background: categoria.cor }} />;
}
