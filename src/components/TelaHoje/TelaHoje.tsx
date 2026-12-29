import { obter, salvar } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { MIDIAS, type Midia } from '../Midia/CartaoMidia';
import { Campo } from '../Campo/Campo';
import { Cartao } from '../Cartao/Cartao';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import { OrganizarCartoes } from '../OrganizarCartoes/OrganizarCartoes';
import './TelaHoje.css';

/** Tudo o que se edita na tela Hoje fica aqui, em Personalizar. */
export function TelaHoje() {
  useVersaoDados();
  const legenda = obter<{ texto: string }>('config', 'legenda')?.texto ?? '';

  return (
    <>
      <Cartao titulo="Fotos da tela Hoje">
        <span className="tela-hoje__rotulo">Banner</span>
        <ImagemEditavel editavel chave="banner" rotulo="o banner" ladoMaximo={1600} className="tela-hoje__banner">
          <span>Paisagem ilustrada</span>
        </ImagemEditavel>
        <span className="tela-hoje__rotulo">Foto de perfil</span>
        <ImagemEditavel editavel chave="foto" rotulo="a foto de perfil" ladoMaximo={320} className="tela-hoje__perfil">
          <span>Sem foto</span>
        </ImagemEditavel>
        <span className="tela-hoje__rotulo">Foto do mural</span>
        <ImagemEditavel editavel chave="mural" rotulo="a foto do mural" ladoMaximo={1200} className="tela-hoje__banner">
          <span>Sem foto</span>
        </ImagemEditavel>
        <Campo rotulo="Legenda da foto" value={legenda} maxLength={80} onChange={(e) => void salvar('config', 'legenda', { texto: e.target.value })} />
      </Cartao>

      {(['lendo', 'jogando'] as const).map((tipo) => {
        const info = MIDIAS[tipo];
        const dados = obter<Midia>('config', tipo) ?? { titulo: '', detalhe: '' };
        const mudar = (m: Partial<Midia>) => void salvar('config', tipo, { ...dados, ...m });
        return (
          <Cartao key={tipo} titulo={info.titulo}>
            <Campo rotulo={info.nome} value={dados.titulo} maxLength={80} onChange={(e) => mudar({ titulo: e.target.value })} />
            <Campo rotulo="Situação (ex.: lendo, página 40, terminei)" value={dados.detalhe} maxLength={80} onChange={(e) => mudar({ detalhe: e.target.value })} />
            <ImagemEditavel editavel chave={info.capa} rotulo={`a capa (${info.nome.toLowerCase()})`} ladoMaximo={500} className="tela-hoje__capa">
              <span>Capa</span>
            </ImagemEditavel>
          </Cartao>
        );
      })}

      <Cartao titulo="Cartões da tela Hoje">
        <OrganizarCartoes />
      </Cartao>
    </>
  );
}
