import { ICONES, type NomeIcone } from './catalogo';
import './Icone.css';

/** `nome` é um ícone do catálogo ou uma imagem que a pessoa escolheu (data:). */
export function Icone({ nome, tamanho = 22, cor }: { nome: NomeIcone; tamanho?: number; cor?: string }) {
  if (nome.startsWith('data:')) return <img className="icone icone--imagem" src={nome} width={tamanho} height={tamanho} alt="" />;
  const Desenho = ICONES[nome as keyof typeof ICONES] ?? ICONES.estrela;
  return <Desenho className="icone" size={tamanho} strokeWidth={1.8} style={cor ? { color: cor } : undefined} aria-hidden />;
}
