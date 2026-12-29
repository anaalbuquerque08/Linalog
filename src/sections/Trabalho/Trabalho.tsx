import type { Secao } from '../../app/secoes';
import { SecaoVazia } from '../../components/SecaoVazia/SecaoVazia';

export default function Trabalho({ secao }: { secao: Secao }) {
  return <SecaoVazia secao={secao} texto="Tarefas e metas das duas empresas vão aparecer aqui." />;
}
