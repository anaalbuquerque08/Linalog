import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Diario({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Os dias fechados e os resumos vão aparecer aqui." />;
}
