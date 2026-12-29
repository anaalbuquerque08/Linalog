import { obter } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import './CartaoMidia.css';
import { UltimoJogo } from './UltimoJogo';

export const MIDIAS = {
  lendo: { titulo: 'Leitura', vazio: 'Qual livro você está lendo?', capa: 'capa-lendo', nome: 'Livro' },
  jogando: { titulo: 'Jogo', vazio: 'O que você está jogando?', capa: 'capa-jogando', nome: 'Jogo' },
} as const;

export interface Midia {
  titulo: string;
  detalhe: string;
}

export function CartaoMidia({ tipo }: { tipo: keyof typeof MIDIAS }) {
  useVersaoDados();
  const info = MIDIAS[tipo];
  const dados = obter<Midia>('config', tipo);
  const steam = tipo === 'jogando' && !dados?.titulo
    ? obter<{ ultimo?: { appid: number; nome: string; minutos: number } }>('config', 'steam')?.ultimo
    : undefined;

  if (steam) return <UltimoJogo {...steam} />;

  return (
    <Cartao titulo={info.titulo}>
      <div className="midia">
        <ImagemEditavel chave={info.capa} rotulo={`a capa`} className="midia__capa" />
        <div className="midia__texto">
          <strong>{dados?.titulo || info.vazio}</strong>
          <span>{dados?.titulo ? dados.detalhe : 'Preencha em Personalizar.'}</span>
        </div>
      </div>
    </Cartao>
  );
}
