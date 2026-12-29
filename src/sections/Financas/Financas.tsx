import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Financas({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Seu registro rápido de gastos vai aparecer aqui." />;
}
