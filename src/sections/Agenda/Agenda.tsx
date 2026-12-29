import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Agenda({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Seus eventos vão aparecer aqui." />;
}
