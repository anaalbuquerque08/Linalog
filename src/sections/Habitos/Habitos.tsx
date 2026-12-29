import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Habitos({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Seus hábitos e o calendário vão aparecer aqui." />;
}
