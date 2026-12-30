import { SeletorCor } from '../SeletorCor/SeletorCor';
import { BookMarked, Gift, HandHelping, Heart, ImagePlus, RotateCcw, Search, Tablet, Target, Trash2, X, CalendarDays } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { apagar, listar, obter, salvar } from '../../data/armazem';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { anoDaMeta, comecouEm, estaLendo, FORA, FORMATOS, irPara, lerDataDigitada, lugarFora, GENEROS_LIVRO, mudarSituacaoLivro, ORIGENS, porcentoDe, type Livro, type SituacaoLivro } from '../../data/livrosModelo';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { ComQuem, type Pessoa } from '../Pessoas/Pessoas';
import '../Series/Series.css';
import './Livros.css';
import { Atualizacoes } from './Atualizacoes';
import { CapaLivro } from './CapaLivro';
import { Estrelas } from './Estrelas';
import { Tags } from './Tags';
import { Generos } from '../Series/Generos';
import { lerPrateleiras } from './Estante';
import { NovoLivro } from './NovoLivro';
import { dataDoFilme } from '../../data/filmesModelo';
import { EscolheData } from '../Series/EscolheData';

const hoje = () => new Date().toLocaleDateString('sv');
/** O dia, o mês ou só o ano, como foi anotado. */
const dia = dataDoFilme;
const NOMES: Record<SituacaoLivro, string> = { lendo: 'Lendo', quero: 'Quero ler', lido: 'Li', relendo: 'Relendo', abandonado: 'Abandonei', nenhum: 'Sem marcar' };
/** A ficha mostra uma parte de cada vez, como a das séries. */
const ABAS = [['leitura', 'Atualizações'], ['resenha', 'Resenha'], ['copia', 'Meu exemplar'], ['dados', 'Dados']] as const;

/** Uma data de leitura: dá para digitar ou escolher, como nas séries. */
function DataDeLeitura({ nome, valor, mudar, tirar }: { nome: string; valor: string; mudar: (d: string) => void; tirar?: () => void }) {
  const [aberta, setAberta] = useState(false);
  const [errada, setErrada] = useState(false);
  const escrita = valor.split('-').reverse().join('/');
  const gravar = (campo: HTMLInputElement) => {
    if (campo.value === escrita) return setErrada(false);
    const data = lerDataDigitada(campo.value, hoje());
    setErrada(data === undefined);
    if (data !== undefined) mudar(data);
  };
  return (
    <div className={aberta ? 'livro__quando livro__quando--aberta' : 'livro__quando'}>
      <span>{nome}</span>
      <span className="livro__data">
        {/* A chave recomeça o campo quando a data é escolhida nos botões. */}
        <input key={valor} type="text" inputMode="numeric" maxLength={10} aria-label={nome} aria-invalid={errada} placeholder="dia/mês/ano" defaultValue={escrita}
          onBlur={(e) => gravar(e.currentTarget)} onKeyDown={(e) => e.key === 'Enter' && gravar(e.currentTarget)} />
        <button type="button" aria-label={`Escolher: ${nome}`} aria-expanded={aberta} onClick={() => setAberta(!aberta)}><CalendarDays size={16} aria-hidden /></button>
        {tirar && <button type="button" aria-label="Tirar esta leitura" onClick={tirar}><X size={14} aria-hidden /></button>}
      </span>
      {errada && <small role="alert">Escreva como 12/03/2024, 03/2024 ou 2024.</small>}
      {aberta && <EscolheData valor={valor} aoEscolher={(d) => { setErrada(false); mudar(d); }} aoFechar={() => setAberta(false)} />}
    </div>
  );
}

/** Um "tenho assim" grande, com o que aparece quando está ligado. */
function Opcao({ icone, titulo, detalhe, ligada, trocar, children }: { icone: ReactNode; titulo: string; detalhe: string; ligada: boolean; trocar: () => void; children?: ReactNode }) {
  return (
    <section className={ligada ? 'livro__opcao livro__opcao--ligada' : 'livro__opcao'}>
      <button type="button" role="switch" aria-checked={ligada} onClick={trocar}>
        {icone}
        <span><strong>{titulo}</strong><small>{detalhe}</small></span>
        <i aria-hidden />
      </button>
      {ligada && children}
    </section>
  );
}

export function FichaLivro({ id, livro, aoFechar }: { id: string; livro: Livro; aoFechar: () => void }) {
  const [buscando, setBuscando] = useState(false);
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('leitura');
  const mudar = (m: Partial<Livro>) => void salvar('livros', id, { ...livro, ...m, mexida: Date.now() });
  const situar = (situacao: SituacaoLivro) => mudar(mudarSituacaoLivro(livro, situacao, hoje()));
  const trocarCapa = async (arquivo: File | undefined) => {
    if (arquivo) mudar({ capa: await paraDataUrl(await comprimirImagem(arquivo, 600)) });
  };
  const porcento = porcentoDe(livro);
  const formatos = livro.formatos ?? [];
  const andando = estaLendo(livro) || livro.situacao === 'abandonado';
  const alternar = (f: string) => mudar({ formatos: formatos.includes(f) ? formatos.filter((x) => x !== f) : [...formatos, f] });
  const emprestimo = livro.emprestimo;
  const comQuem = emprestimo?.para ? obter<Pessoa>('pessoas', emprestimo.para) : undefined;
  const quemDeu = livro.presenteDe ? obter<Pessoa>('pessoas', livro.presenteDe) : undefined;
  const capa = livro.capa;

  return (
    <>
    <Janela titulo={livro.titulo} aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}
      topo={(
        <div className="serie__capa livro__topo">
          {capa && <img className="serie__fundo" src={capa} alt="" />}
          <div className="livro__coluna">
            <span className="serie__poster"><CapaLivro livro={livro} /></span>
            {/* Só depois de ler é que tem nota. */}
            {(livro.situacao === 'lido' || livro.situacao === 'relendo') && <Estrelas nota={livro.nota} tamanho={24} mudar={(nota) => mudar({ nota })} />}
          </div>
          <div className="serie__titulo">
            <strong aria-hidden>{livro.titulo}</strong>
            <small>{[livro.autor, livro.ano, livro.paginas && `${livro.paginas} páginas`].filter(Boolean).join(' · ')}</small>
            {comecouEm(livro) && <small>Comecei em {dia(comecouEm(livro)!)}</small>}
            {andando && (
              <>
                <progress value={porcento} max={100} aria-label={`${porcento}% lido`} />
                <small>{[`${porcento}% lido`, livro.paginaAtual && `página ${livro.paginaAtual}`, livro.paradoEm && `em ${dia(livro.paradoEm)}`].filter(Boolean).join(' · ')}</small>
              </>
            )}
            {emprestimo && <small>Emprestado{comQuem ? ` para ${comQuem.nome}` : ''}</small>}
          </div>
          <button type="button" className="serie__coracao" aria-pressed={Boolean(livro.favorito)} aria-label="Queridinho" title="Queridinho" onClick={() => mudar({ favorito: !livro.favorito })}>
            <Heart size={18} fill={livro.favorito ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>
      )}>
      <div className="ficha__dados serie livro__ficha">
        <aside className="serie__lado">
          <div className="serie__situacao livro__situacao" role="group" aria-label="Situação">
            {(['lendo', 'quero', 'lido', 'relendo', 'abandonado', 'nenhum'] as const).map((s) => (
              <button key={s} type="button" aria-pressed={livro.situacao === s} onClick={() => situar(s)}>
                <i className={`livro__cor livro__tag--${s}`} aria-hidden />{NOMES[s]}
              </button>
            ))}
          </div>
          <Generos meus={livro.generos ?? []} todos={[...new Set([...GENEROS_LIVRO, ...listar<Livro>('livros').flatMap((m) => m.dados.generos ?? [])])]} mudar={(generos) => mudar({ generos })} />
          <Tags marcadas={livro.tags ?? []} mudar={(tags) => mudar({ tags })} />
          <button type="button" className="livro__apagar" onClick={() => {
            if (!confirm(`Apagar "${livro.titulo}"? A resenha e a nota serão apagadas.`)) return;
            void apagar('livros', id);
            aoFechar();
          }}><Trash2 size={16} aria-hidden /> Apagar livro</button>
        </aside>

        <div className="serie__meio">
          <div className="serie__abas" role="tablist">
            {ABAS.map(([v, nome]) => <button key={v} type="button" role="tab" aria-selected={aba === v} onClick={() => setAba(v)}>{nome}</button>)}
          </div>

          {aba === 'leitura' && (
            <div className="livro__parte">
              <Atualizacoes livro={livro} mudar={mudar} />
            </div>
          )}

          {aba === 'resenha' && (
            <div className="livro__parte">
              <label>Título da resenha<input type="text" maxLength={120} value={livro.resenhaTitulo ?? ''} placeholder="Opcional" onChange={(e) => mudar({ resenhaTitulo: e.target.value || undefined })} /></label>
              <label>Minha resenha<textarea rows={9} value={livro.resenha ?? ''} placeholder="O que você achou do livro?" onChange={(e) => mudar({
                resenha: e.target.value,
                // A primeira letra da resenha já anota o dia; dá para trocar.
                ...(!livro.resenha && e.target.value && !livro.resenhaEm && { resenhaEm: hoje() }),
              })} /></label>
              <DataDeLeitura nome="Escrita em" valor={livro.resenhaEm ?? ''} mudar={(d) => mudar({ resenhaEm: d || undefined })} />
            </div>
          )}

          {aba === 'copia' && (
            <div className="livro__parte">
              {!livro.tenho && (
                <div className="ficha__chips" role="group" aria-label="Onde está">
                  {(Object.keys(FORA) as (keyof typeof FORA)[]).map((f) => <button key={f} type="button" aria-pressed={lugarFora(livro) === f} onClick={() => mudar(lugarFora(livro) === f ? { fora: undefined, formatos: livro.formatos?.filter((x) => x !== 'Emprestado') } : irPara(livro, f))}>{FORA[f]}</button>)}
                </div>
              )}
              <Opcao icone={<BookMarked size={22} aria-hidden />} titulo="Na minha estante" detalhe="Tenho o livro em casa" ligada={Boolean(livro.tenho)} trocar={() => mudar({ tenho: !livro.tenho, fora: undefined })}>
                {lerPrateleiras().length > 0 ? (
                  <label>Em qual estante
                    <select value={livro.estante ?? ''} onChange={(e) => mudar({ estante: e.target.value || undefined, posicao: undefined })}>
                      <option value="">Sem lugar ainda</option>
                      {lerPrateleiras().map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                  </label>
                ) : <p className="jogos__nota">Crie suas estantes em Livros › Minha estante.</p>}
                <div className="estante__cor">
                  <span>Cor da lombada</span>
                  <SeletorCor rotulo="Cor da lombada" valor={livro.lombada ?? '#7c2d12'} aoMudar={(lombada) => mudar({ lombada })} />
                  {livro.lombada && <button type="button" onClick={() => mudar({ lombada: undefined })}>Automática</button>}
                </div>
              </Opcao>
              <Opcao icone={<Tablet size={22} aria-hidden />} titulo="No meu Kindle" detalhe="Tenho a versão digital lá" ligada={formatos.includes('Kindle')} trocar={() => alternar('Kindle')} />
              <Opcao icone={<HandHelping size={22} aria-hidden />} titulo="Emprestei" detalhe={comQuem ? `Está com ${comQuem.nome}` : 'O livro está com outra pessoa'} ligada={Boolean(emprestimo)}
                trocar={() => mudar({ emprestimo: emprestimo ? undefined : { para: '', desde: hoje() } })}>
                <p className="jogos__nota">Para quem? Toque na pessoa, ou no + para cadastrar.</p>
                {/* Um livro só está com uma pessoa: vale a última tocada. */}
                <ComQuem marcadas={emprestimo?.para ? [emprestimo.para] : []} mudar={(ids) => mudar({ emprestimo: { ...emprestimo, para: ids.filter((x) => x !== emprestimo?.para).at(-1) ?? '' } })} />
                <label>Desde<input type="date" value={emprestimo?.desde ?? ''} onChange={(e) => mudar({ emprestimo: { para: emprestimo?.para ?? '', desde: e.target.value || undefined } })} /></label>
                <button type="button" className="livro__botao" onClick={() => mudar({ emprestimo: undefined })}>Já me devolveram</button>
              </Opcao>

              <Opcao icone={<Gift size={22} aria-hidden />} titulo="Desejado" detalhe="Quero ter este livro" ligada={Boolean(livro.desejado)} trocar={() => mudar({ desejado: !livro.desejado })} />
              <Opcao icone={<Target size={22} aria-hidden />} titulo="Na meta de leitura" detalhe={`Quero ler em ${livro.meta ?? anoDaMeta(hoje())}`} ligada={Boolean(livro.meta)} trocar={() => mudar({ meta: livro.meta ? undefined : anoDaMeta(hoje()) })} />

              <h4>Como chegou até mim</h4>
              <div className="ficha__chips" role="group" aria-label="Como chegou até mim">
                {ORIGENS.map((o) => <button key={o} type="button" aria-pressed={livro.origem === o} onClick={() => mudar({ origem: livro.origem === o ? undefined : o, presenteDe: undefined })}>{o}</button>)}
              </div>
              {livro.origem === ORIGENS[1] && (
                <section className="livro__cartao">
                  <p className="jogos__nota">{quemDeu ? `Presente de ${quemDeu.nome}.` : 'Quem te deu? Toque na pessoa, ou no + para cadastrar.'}</p>
                  <ComQuem marcadas={livro.presenteDe ? [livro.presenteDe] : []} mudar={(ids) => mudar({ presenteDe: ids.filter((x) => x !== livro.presenteDe).at(-1) })} />
                </section>
              )}

              <h4>Como eu li</h4>
              <div className="ficha__chips" role="group" aria-label="Como eu li">
                {FORMATOS.filter((f) => f !== 'Kindle').map((f) => <button key={f} type="button" aria-pressed={formatos.includes(f)} onClick={() => alternar(f)}>{f === 'Emprestado' ? 'Peguei emprestado' : f}</button>)}
              </div>
            </div>
          )}

          {aba === 'dados' && (
            <div className="livro__parte">
              <section className="livro__cartao">
                <h4>Capa</h4>
                <div className="livro__acoes">
                  <button type="button" onClick={() => setBuscando(true)}>
                    <Search size={20} aria-hidden /><span><strong>Buscar capa e dados</strong><small>Procura o livro na internet</small></span>
                  </button>
                  <label>
                    <ImagePlus size={20} aria-hidden /><span><strong>Enviar capa</strong><small>Uma imagem do seu aparelho</small></span>
                    <input type="file" accept="image/*" onChange={(e) => void trocarCapa(e.target.files?.[0])} />
                  </label>
                  <button type="button" disabled={!livro.capa} onClick={() => mudar({ capa: undefined })}>
                    <RotateCcw size={20} aria-hidden /><span><strong>Capa automática</strong><small>Desfaz a capa escolhida</small></span>
                  </button>
                </div>
                <label>Ou cole o link de uma imagem<input type="url" value={livro.capa?.startsWith('data:') ? '' : livro.capa ?? ''} placeholder="https://…" onChange={(e) => mudar({ capa: e.target.value.trim() || undefined })} /></label>
              </section>

              <section className="livro__cartao">
                <h4>Datas de leitura</h4>
                <div className="livro__campos">
                  <DataDeLeitura nome="Comecei em" valor={comecouEm(livro) ?? ''} mudar={(d) => mudar({ inicioEm: d || undefined })} />
                  <DataDeLeitura nome="Parei em" valor={livro.paradoEm ?? ''} mudar={(d) => mudar({ paradoEm: d || undefined })} />
                  {livro.lidas.map((data, n) => (
                    <DataDeLeitura key={n} nome={n === 0 ? 'Terminei em' : `Reli (${n}ª vez) em`} valor={data}
                      mudar={(d) => mudar({ lidas: livro.lidas.map((x, i) => (i === n ? d : x)) })} tirar={() => mudar({ lidas: livro.lidas.filter((_, i) => i !== n) })} />
                  ))}
                </div>
                {livro.situacao === 'lido' && <button type="button" className="jogos__link" onClick={() => mudar({ lidas: [...livro.lidas, hoje()] })}>{livro.lidas.length ? 'Li de novo' : 'Anotar quando li'}</button>}
              </section>

              <section className="livro__cartao">
                <h4>Sobre o livro</h4>
                <label>Título<input type="text" value={livro.titulo} onChange={(e) => mudar({ titulo: e.target.value })} /></label>
                <label>Autor<input type="text" value={livro.autor ?? ''} onChange={(e) => mudar({ autor: e.target.value })} /></label>
                <div className="livro__campos">
                  <label>Páginas<input type="number" min={0} value={livro.paginas ?? ''} onChange={(e) => mudar({ paginas: Number(e.target.value) || undefined })} /></label>
                  <label>Ano<input type="text" inputMode="numeric" value={livro.ano ?? ''} onChange={(e) => mudar({ ano: e.target.value })} /></label>
                  <label>Editora<input type="text" value={livro.editora ?? ''} onChange={(e) => mudar({ editora: e.target.value })} /></label>
                  <label>ISBN<input type="text" value={livro.isbn ?? ''} onChange={(e) => mudar({ isbn: e.target.value.trim() || undefined })} /></label>
                </div>
                <label>Sinopse<textarea rows={5} value={livro.sinopse ?? ''} onChange={(e) => mudar({ sinopse: e.target.value })} /></label>
              </section>
            </div>
          )}
        </div>
      </div>
    </Janela>
    {buscando && <NovoLivro inicial={[livro.titulo.replace(/\s*\(.*\)\s*$/, ''), livro.autor?.split(',')[0]].filter(Boolean).join(' ')}
      aoFechar={() => setBuscando(false)} escolher={(a) => {
        // A capa escolhida vale; o resto só preenche o que está vazio.
        const vazios = Object.fromEntries((['autor', 'isbn', 'editora', 'ano', 'paginas', 'sinopse', 'generos'] as const).flatMap((k) => (!livro[k] && a[k] ? [[k, a[k]]] : [])));
        mudar({ ...vazios, ...(a.capa && { capa: a.capa }) });
        setBuscando(false);
      }} />}
    </>
  );
}
