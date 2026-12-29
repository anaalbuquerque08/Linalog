import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Saude({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Peso, alimentação e metas de saúde vão aparecer aqui." />;
}
