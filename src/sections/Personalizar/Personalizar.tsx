import { EditorMoldura } from '../../components/Moldura/EditorMoldura';
import { Database, House, ImagePlus, Link2, Palette, Users } from 'lucide-react';
import { useState, type ChangeEvent, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { Aviso } from '../../components/Aviso/Aviso';
import { SECOES, type IdSecao, iconeDaSecao } from '../../app/secoes';
import { Icone } from '../../components/Icone/Icone';
import { ligarSom, somLigado, tocarClique } from '../../app/toque';
import { Alternador } from '../../components/Alternador/Alternador';
import { Botao } from '../../components/Botao/Botao';
import { Campo } from '../../components/Campo/Campo';
import { CorOpcional } from '../../components/CorOpcional/CorOpcional';
import { Conta } from '../../components/Conta/Conta';
import { Conexoes } from '../../components/Conexoes/Conexoes';
import { Espacos } from '../../components/Espacos/Espacos';
import { ImagemEditavel } from '../../components/ImagemEditavel/ImagemEditavel';
import { Marcador } from '../../components/Marcador/Marcador';
import { Cartao } from '../../components/Cartao/Cartao';
import { Pagina } from '../../components/Pagina/Pagina';
import { TelaHoje } from '../../components/TelaHoje/TelaHoje';
import { GerenciarPessoas } from '../../components/Pessoas/Pessoas';
import { TemasProntos } from '../../components/TemasProntos/TemasProntos';
import { Visuais } from '../../components/Visuais/Visuais';
import { FUNDOS_DE_TEMA } from '../../theme/temasProntos';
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

const ABAS = [
  ['aparencia', 'Aparência', Palette],
  ['hoje', 'Tela Hoje', House],
  ['pessoas', 'Pessoas', Users],
  ['conexoes', 'Conexões', Link2],
  ['conta', 'Conta e dados', Database],
] as const;

type ChaveNumerica = { [K in keyof Preferencias]: Preferencias[K] extends number ? K : never }[keyof Preferencias];

export default function Personalizar() {
  const { preferencias: p, alterar, restaurar, temImagemFundo, definirImagemFundo } = useTema();
  const [secaoIcone, setSecaoIcone] = useState<IdSecao>('hoje');
  const [erro, setErro] = useState('');
  const [som, setSom] = useState(somLigado);
  // A aba fica no endereço: voltar de um login cai no mesmo lugar.
  const [busca, setBusca] = useSearchParams();
  const aba = ABAS.find(([id]) => id === busca.get('aba'))?.[0] ?? 'aparencia';
  /** Controle deslizante; `escala` 100 mostra em %, e `inverso` mostra transparência em vez de opacidade. */
  const deslizante = (chave: ChaveNumerica, rotulo: string, max: number, { escala = 1, inverso = false, unidade = 'px', min = 0 } = {}) => {
    const mostrado = Math.round((inverso ? 1 - p[chave] : p[chave]) * escala);
    return (
      <Campo rotulo={`${rotulo}: ${mostrado}${unidade}`} type="range" min={min} max={max} value={mostrado}
        style={{ '--feito': `${((mostrado - min) / (max - min)) * 100}%` } as CSSProperties}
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
      alterar({ corFundo: '' });
      // A imagem nova passa na frente do desenho de um tema.
      if (FUNDOS_DE_TEMA.includes(p.fundo)) alterar({ fundo: 'aurora' });
    } catch {
      setErro('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
    campo.value = '';
  };

  return (
    <Pagina titulo="Personalizar" subtitulo="Deixe o Linalog com a sua cara.">
      <div className="personalizar__abas" role="tablist" aria-label="Partes do personalizar">
        {ABAS.map(([id, rotulo, Icone]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setBusca({ aba: id }, { replace: true })}>
            <Icone size={18} aria-hidden />
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'aparencia' && (
        <div className="aparencia">
        <div className="aparencia__largo">
          <TemasProntos />
        </div>

        <div className="aparencia__largo">
          <Visuais />
        </div>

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
          <CorOpcional rotulo="Cor dos ícones" valor={p.corIcones} sugestao={p.corDestaque} aoMudar={(corIcones) => alterar({ corIcones })} />
          <CorOpcional rotulo="Cor dos cartões" valor={p.corCartao} sugestao="#273326" aoMudar={(corCartao) => alterar({ corCartao })} />
        </Cartao>

        <Cartao titulo="Vidro e moldura">
          <div className="personalizar__estilos">
            {Object.values(ESTILOS).map((e) => (
              <Botao key={e.rotulo} variante="suave" aria-pressed={Object.entries(e.valores).every(([k, v]) => p[k as ChaveNumerica] === v)} onClick={() => alterar(e.valores)}>{e.rotulo}</Botao>
            ))}
          </div>
          {deslizante('opacidadePainel', 'Transparência do painel (computador)', 100, { ...porcento, inverso: true })}
          {deslizante('opacidadeCartao', 'Transparência dos cartões', 100, { ...porcento, inverso: true })}
          {deslizante('desfoqueVidro', 'Desfoque do vidro', 60)}
          {deslizante('contorno', 'Contorno', 100, porcento)}
          {deslizante('moldura', 'Moldura (computador)', 32)}
          {deslizante('raio', 'Arredondamento das bordas', 32)}
        </Cartao>

        <Cartao titulo="Letra e espaço">
          <div className="aparencia__fontes" role="radiogroup" aria-label="Fonte">
            {Object.entries(FONTES).map(([id, f]) => (
              <button key={id} type="button" role="radio" aria-checked={p.fonte === id} onClick={() => alterar({ fonte: id as Preferencias['fonte'] })}>
                <b style={{ fontFamily: f.familia }} aria-hidden>Aa</b>
                <small>{f.rotulo}</small>
              </button>
            ))}
          </div>
          {deslizante('escalaLetra', 'Tamanho da letra', 125, { escala: 100, unidade: '%', min: 85 })}
          <Alternador rotulo="Densidade" valor={p.densidade} opcoes={opcoes(DENSIDADES)} aoMudar={(densidade) => alterar({ densidade })} />
        </Cartao>

        <EditorMoldura />

        <Cartao titulo="Fundo">
          {p.visual === 'vidro' && (
            <Alternador rotulo="Degradê" valor={p.fundo} opcoes={opcoes(FUNDOS)}
              aoMudar={(fundo) => { alterar({ fundo, corFundo: '', temaArte: '', fundoArte: '' }); if (temImagemFundo) void definirImagemFundo(null); }} />
          )}
          <CorOpcional rotulo="Fundo de uma cor só" valor={p.corFundo} sugestao="#1f2a22" aoMudar={(corFundo) => alterar({ corFundo })} />
          <div className="aparencia__imagem">
            <label className="aparencia__arquivo">
              <ImagePlus size={18} aria-hidden />
              {temImagemFundo ? 'Trocar a imagem de fundo' : 'Escolher imagem de fundo'}
              <input type="file" accept="image/*" onChange={trocarImagem} />
            </label>
            {temImagemFundo && <Botao variante="suave" onClick={() => definirImagemFundo(null)}>Remover imagem</Botao>}
          </div>
          <Aviso texto={erro} />
          {deslizante('desfoqueFundo', 'Desfoque do fundo', 60)}
          {deslizante('opacidadeVeu', 'Suavizar o fundo', 95, porcento)}
        </Cartao>

        <div className="aparencia__largo">
          <Cartao titulo="Seções do menu">
            <div className="aparencia__secoes">
              <ul>
                {SECOES.map((sec) => (
                  <li key={sec.id}>
                    <button type="button" aria-pressed={sec.id === secaoIcone} onClick={() => setSecaoIcone(sec.id)}>
                      <Icone nome={iconeDaSecao(p, sec)} cor={p.coresIcones[sec.id] || p.corIcones || undefined} />
                      <span>{p.nomes[sec.id]?.trim() || sec.rotulo}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="aparencia__editor">
                <Campo rotulo="Nome desta seção" value={p.nomes[secao.id] ?? ''} placeholder={secao.rotulo} maxLength={18}
                  onChange={(e) => alterar({ nomes: { ...p.nomes, [secao.id]: e.target.value } })} />
                <CorOpcional rotulo="Cor do ícone desta seção" valor={p.coresIcones[secao.id] ?? ''} sugestao={p.corIcones || p.corDestaque}
                  aoMudar={(cor) => alterar({ coresIcones: { ...p.coresIcones, [secao.id]: cor } })} />
                <SeletorIcone valor={iconeDaSecao(p, secao)}
                  aoEscolher={(icone) => alterar({ icones: { ...Object.fromEntries(SECOES.map((s) => [s.id, iconeDaSecao(p, s)])), [secao.id]: icone }, estiloIcones: '' })} />
                <ImagemEditavel editavel key={secao.id} chave={`icone-${secao.id}`} rotulo="o ícone por uma imagem sua" ladoMaximo={128} className="personalizar__icone">
                  <span>Ou use uma imagem sua →</span>
                </ImagemEditavel>
              </div>
            </div>
          </Cartao>
        </div>

        <div className="aparencia__largo">
          <Cartao titulo="Som">
            <Marcador rotulo="Barulhinho ao clicar (neste aparelho)" marcado={som}
              aoMudar={(ligado) => { ligarSom(ligado); setSom(ligado); if (ligado) tocarClique(); }} />
          </Cartao>
        </div>

        <div className="aparencia__largo personalizar__rodape">
          <Botao variante="suave" onClick={() => window.confirm('Voltar ao visual original?') && restaurar()}>
            Restaurar o visual original
          </Botao>
        </div>
        </div>
      )}

      {aba === 'hoje' && (
        <div className="aparencia">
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
        </div>
      )}

      {aba === 'pessoas' && (
        <>
        <GerenciarPessoas />
        </>
      )}

      {aba === 'conexoes' && (
        <div className="aparencia">
          <div className="aparencia__largo">
            <Conexoes />
          </div>
        </div>
      )}

      {aba === 'conta' && (
        <>
        <Conta />

        <Espacos />
        </>
      )}
    </Pagina>
  );
}
