import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Metas({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Suas metas do ano vão aparecer aqui." />;
}
