import { logosPorServico, nomeDoServico } from '../../data/seriesModelo';
import { imagemTmdb, type Detalhes } from '../../data/tmdb';
import './Servicos.css';

export interface Logo {
  img: string;
  /** É a marca do canal por extenso, e não o ícone do aplicativo. */
  marca?: boolean;
}

const GUARDADOS = 'linalog-icones';

/**
 * Os logos por serviço. O ícone de um aplicativo visto em qualquer série fica guardado,
 * para as que só têm o canal de origem usarem o mesmo.
 */
export function logosDe(detalhes: Pick<Detalhes, 'logos' | 'logoDoCanal' | 'canal'>[]): Record<string, Logo> {
  const icones: Record<string, string> = JSON.parse(localStorage.getItem(GUARDADOS) ?? '{}');
  const canais: Record<string, Logo> = {};
  // A ponte antiga misturava canal e aplicativo: o que vem dela não serve.
  for (const d of detalhes.filter((d) => d.logoDoCanal !== undefined)) {
    Object.assign(icones, logosPorServico(d.logos));
    if (d.canal && d.logoDoCanal) canais[nomeDoServico(d.canal)] = { img: d.logoDoCanal, marca: true };
  }
  localStorage.setItem(GUARDADOS, JSON.stringify(icones));
  return { ...canais, ...Object.fromEntries(Object.entries(icones).map(([nome, img]) => [nome, { img }])) };
}

/** O ícone de um serviço; sem imagem, a inicial do nome. */
export function Icone({ nome, logo }: { nome: string; logo?: Logo }) {
  return logo
    ? <img className={logo.marca ? 'servico servico--marca' : 'servico'} src={imagemTmdb(logo.img, logo.marca ? 185 : 92)} alt={nome} title={nome} loading="lazy" />
    : <i className="servico" role="img" aria-label={nome} title={nome}>{nome[0]}</i>;
}
