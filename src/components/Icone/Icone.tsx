import { ICONES, type NomeIcone } from './catalogo';
import './Icone.css';

export function Icone({ nome, tamanho = 22 }: { nome: NomeIcone; tamanho?: number }) {
  const Desenho = ICONES[nome] ?? ICONES.estrela;
  return <Desenho className="icone" size={tamanho} strokeWidth={1.8} aria-hidden />;
}
