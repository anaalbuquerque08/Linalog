import { useState, type ChangeEvent } from 'react';
import { SECOES, type IdSecao } from '../../app/secoes';
import { Alternador } from '../../components/Alternador/Alternador';
import { Botao } from '../../components/Botao/Botao';
import { Campo } from '../../components/Campo/Campo';
import { CorOpcional } from '../../components/CorOpcional/CorOpcional';
import { Conta } from '../../components/Conta/Conta';
import { ImagemEditavel } from '../../components/ImagemEditavel/ImagemEditavel';
import { Marcador } from '../../components/Marcador/Marcador';
import { Cartao } from '../../components/Cartao/Cartao';
import { Pagina } from '../../components/Pagina/Pagina';
import { TelaHoje } from '../../components/TelaHoje/TelaHoje';
import { Spotify } from '../../components/Spotify/Spotify';
import { Seletor } from '../../components/Seletor/Seletor';
import { SeletorIcone } from '../../components/SeletorIcone/SeletorIcone';
import { comprimirImagem } from '../../data/comprimirImagem';
import { useTema } from '../../theme/ContextoTema';
import { COMPANHEIROS, DENSIDADES, ESTILOS, FONTES, FUNDOS, TEMAS, VISUAIS, type Preferencias } from '../../theme/preferencias';
import './Personalizar.css';

const opcoes = <T extends string>(mapa: Record<T, string | { rotulo: string }>) =>
  (Object.keys(mapa) as T[]).map((valor) => {
    const item = mapa[valor];
    return { valor, rotulo: typeof item === 'string' ? item : item.rotulo };
  });

type ChaveNumerica = { [K in keyof Preferencias]: Preferencias[K] extends number ? K : never }[keyof Preferencias];

export default function Personalizar() {
  const { preferencias: p, alterar, restaurar, temImagemFundo, definirImagemFundo } = useTema();
  const [secaoIcone, setSecaoIcone] = useState<IdSecao>('hoje');
  const [erro, setErro] = useState('');
  /** Controle deslizante; `escala` 100 mostra em %, e `inverso` mostra transparência em vez de opacidade. */
  const deslizante = (chave: ChaveNumerica, rotulo: string, max: number, { escala = 1, inverso = false, unidade = 'px' } = {}) => {
    const mostrado = Math.round((inverso ? 1 - p[chave] : p[chave]) * escala);
    return (
      <Campo rotulo={`${rotulo}: ${mostrado}${unidade}`} type="range" min={0} max={max} value={mostrado}
        onChange={(e) => {
          const v = Number(e.target.value) / escala;
          alterar({ [chave]: inverso ? 1 - v : v });
        }} />
    );
  };
  const porcento = { escala: 100, unidade: '%' };
  const secao = SECOES.find((s) => s.id === secaoIcone)!;

  const trocarImagem = async (e: ChangeEvent<HTMLInputElement>) => {
    const campo = e.target;
    const arquivo = campo.files?.[0];
    if (!arquivo) return;
    setErro('');
    try {
      await definirImagemFundo(await comprimirImagem(arquivo));
    } catch {
      setErro('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
    campo.value = '';
  };

  return (
    <Pagina titulo="Personalizar" subtitulo="Deixe o Linalog com a sua cara.">
      <Cartao titulo="Cores">
        <Alternador rotulo="Visual" valor={p.visual} opcoes={opcoes(VISUAIS)} aoMudar={(visual) => alterar({ visual })} />
        {p.visual === 'floresta' && (
          <Campo rotulo="Cor da barra lateral (computador)" type="color" value={p.corBarra} onChange={(e) => alterar({ corBarra: e.target.value })} />
        )}
        <CorOpcional rotulo="Cor das letras da barra lateral" valor={p.corTextoLateral} sugestao="#f5f1dc" aoMudar={(corTextoLateral) => alterar({ corTextoLateral })} />
        <CorOpcional rotulo="Cor das letras do banner" valor={p.corTextoBanner} sugestao="#ffffff" aoMudar={(corTextoBanner) => alterar({ corTextoBanner })} />
        <CorOpcional rotulo="Cor das letras do restante" valor={p.corTexto} sugestao="#3b3524" aoMudar={(corTexto) => alterar({ corTexto })} />
        <Alternador rotulo="Tema" valor={p.tema} opcoes={opcoes(TEMAS)} aoMudar={(tema) => alterar({ tema })} />
        <Campo rotulo="Cor de destaque" type="color" value={p.corDestaque} onChange={(e) => alterar({ corDestaque: e.target.value })} />
      </Cartao>

      <TelaHoje />

      <Cartao titulo="Textos">
        <Campo rotulo="Nome na plaquinha do menu" value={p.tituloApp} maxLength={20} onChange={(e) => alterar({ tituloApp: e.target.value })} />
        <Campo rotulo="Frase no topo da tela Hoje (vazio mostra a saudação)" value={p.mensagem} maxLength={60}
          onChange={(e) => alterar({ mensagem: e.target.value })} />
      </Cartao>

      <Cartao titulo="Banner e petzinho">
        <Marcador rotulo="Mostrar o banner na tela Hoje" marcado={p.cantinho} aoMudar={(cantinho) => alterar({ cantinho })} />
        <Alternador rotulo="Petzinho" valor={p.companheiro} opcoes={opcoes(COMPANHEIROS)} aoMudar={(companheiro) => alterar({ companheiro })} />
        {p.companheiro === 'foto' && (
          <ImagemEditavel editavel chave="pet" rotulo="a imagem do petzinho" ladoMaximo={500} className="personalizar__pet">
            <span>Envie a foto do seu pet (PNG sem fundo fica ótimo)</span>
          </ImagemEditavel>
        )}
        {p.companheiro !== 'nenhum' && (
          <Campo rotulo="Nome do petzinho" value={p.nomeCompanheiro} maxLength={20} onChange={(e) => alterar({ nomeCompanheiro: e.target.value })} />
        )}
        <Marcador rotulo="Ícones coloridos no menu" marcado={p.iconesColoridos} aoMudar={(iconesColoridos) => alterar({ iconesColoridos })} />
      </Cartao>

      <Cartao titulo="Vidro e moldura">
        <div className="personalizar__estilos">
          {Object.values(ESTILOS).map((e) => (
            <Botao key={e.rotulo} variante="suave" onClick={() => alterar(e.valores)}>{e.rotulo}</Botao>
          ))}
        </div>
        {deslizante('opacidadePainel', 'Transparência do painel (computador)', 100, { ...porcento, inverso: true })}
        {deslizante('opacidadeCartao', 'Transparência dos cartões', 100, { ...porcento, inverso: true })}
        {deslizante('desfoqueVidro', 'Desfoque do vidro', 60)}
        {deslizante('contorno', 'Contorno', 100, porcento)}
        {deslizante('moldura', 'Moldura (computador)', 32)}
        {deslizante('raio', 'Arredondamento das bordas', 32)}
      </Cartao>

      <Cartao titulo="Texto e espaço">
        <Seletor rotulo="Fonte" valor={p.fonte} opcoes={opcoes(FONTES)} aoMudar={(fonte) => alterar({ fonte })} />
        <Alternador rotulo="Densidade" valor={p.densidade} opcoes={opcoes(DENSIDADES)} aoMudar={(densidade) => alterar({ densidade })} />
      </Cartao>

      <Cartao titulo="Fundo">
        {p.visual === 'vidro' && (
          <Alternador rotulo="Degradê" valor={p.fundo} opcoes={opcoes(FUNDOS)}
            aoMudar={(fundo) => { alterar({ fundo }); if (temImagemFundo) void definirImagemFundo(null); }} />
        )}
        <Campo rotulo="Imagem de fundo" type="file" accept="image/*" onChange={trocarImagem} />
        {erro && <p role="alert">{erro}</p>}
        {temImagemFundo && <Botao variante="suave" onClick={() => definirImagemFundo(null)}>Remover imagem</Botao>}
        {deslizante('desfoqueFundo', 'Desfoque do fundo', 60)}
        {deslizante('opacidadeVeu', 'Suavizar o fundo', 95, porcento)}
      </Cartao>

      <Cartao titulo="Ícones">
        <Seletor rotulo="Seção" valor={secaoIcone} aoMudar={setSecaoIcone}
          opcoes={SECOES.map((s) => ({ valor: s.id, rotulo: s.rotulo }))} />
        <ImagemEditavel editavel key={secao.id} chave={`icone-${secao.id}`} rotulo="o ícone por uma imagem sua" ladoMaximo={128} className="personalizar__icone">
          <span>Ou use uma imagem sua →</span>
        </ImagemEditavel>
        <SeletorIcone valor={p.icones[secao.id] ?? secao.icone}
          aoEscolher={(icone) => alterar({ icones: { ...p.icones, [secao.id]: icone } })} />
      </Cartao>

      <Spotify />

      <Conta />

      <div className="personalizar__rodape">
        <Botao variante="suave" onClick={() => window.confirm('Voltar ao visual original?') && restaurar()}>
          Restaurar o visual original
        </Botao>
      </div>
    </Pagina>
  );
}
