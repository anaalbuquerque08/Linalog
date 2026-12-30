import { useIconeSecao, type Secao } from '../../app/secoes';
import { useTema } from '../../theme/ContextoTema';
import { lerImagem } from '../../data/imagens';
import { useVersaoDados } from '../../data/useDados';
import { Icone } from '../Icone/Icone';
import './IconeSecao.css';

/** Ícone de uma seção: a imagem da pessoa, se houver, ou o desenho escolhido. */
export function IconeSecao({ secao, tamanho = 22 }: { secao: Secao; tamanho?: number }) {
  const nome = useIconeSecao(secao);
  useVersaoDados();
  const p = useTema().preferencias;
  const url = lerImagem(`icone-${secao.id}`);
  return url ? <img className="icone-secao" src={url} width={tamanho} height={tamanho} alt="" /> : <Icone nome={nome} tamanho={tamanho} cor={p.coresIcones[secao.id] || p.corIcones || undefined} />;
}
