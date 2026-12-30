import { ImagePlus, Search } from 'lucide-react';
import { useState } from 'react';
import '../Jogos/Jogos.css';
import '../Series/Series.css';
import './Arrumar.css';
import { listar } from '../../data/armazem';
import { salvarImagem } from '../../data/imagens';
import { categoriasDe, type Serie } from '../../data/seriesModelo';
import { imagemTmdb } from '../../data/tmdb';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';

type Titulo = Pick<Serie, 'nome' | 'fundo' | 'capa' | 'categorias' | 'temas' | 'generos'>;
const simples = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const ABAS = { genero: 'Deste gênero', series: 'Séries', filmes: 'Filmes' };
type Aba = keyof typeof ABAS;
/** Quantos aparecem por vez. */
const LEVA = 12;

/** Os banners de uma aba, por nome e sem repetir. */
function banners(aba: Aba, genero: string) {
  const vistos = new Set<string>();
  const de = aba === 'series' ? listar<Titulo>('series') : aba === 'filmes' ? listar<Titulo>('filmes') : [...listar<Titulo>('series'), ...listar<Titulo>('filmes')];
  return de
    .filter(({ dados }) => aba !== 'genero' || categoriasDe(dados).includes(genero))
    .map(({ dados }) => ({ nome: dados.nome, caminho: dados.fundo ?? dados.capa ?? '' }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .filter((x) => x.caminho && !vistos.has(x.caminho) && vistos.add(x.caminho));
}

/** A capa de um gênero: o banner de qualquer série ou filme, uma imagem enviada ou a automática. */
export function EscolherCapa({ genero, escolher, aoFechar }: { genero: string; escolher: (capa: string | undefined) => void; aoFechar: () => void }) {
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [aba, setAba] = useState<Aba>('genero');
  const [quantos, setQuantos] = useState(LEVA);
  const achados = banners(aba, genero).filter((x) => simples(x.nome).includes(simples(busca)));
  const pronto = (capa: string | undefined) => {
    escolher(capa);
    aoFechar();
  };
  const enviar = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    const chave = `capa-genero-${Date.now()}`;
    try {
      await salvarImagem(chave, arquivo, 900);
      pronto(chave);
    } catch {
      setErro('Não consegui ler essa imagem. Tente outra.');
    }
  };
  return (
    <Janela titulo={`Capa de ${genero}`} aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <div className="ficha__dados">
        <div className="generos-acoes escolher-capa__acoes">
          <label className="escolher-capa__enviar">
            <ImagePlus size={16} aria-hidden /> Enviar uma imagem
            <input type="file" accept="image/*" onChange={(e) => void enviar(e.target.files?.[0])} />
          </label>
          <button type="button" onClick={() => pronto(undefined)}>Automática</button>
        </div>
        {erro && <p className="jogos__nota" role="alert">{erro}</p>}
        <div className="serie__abas" role="tablist">
          {(Object.keys(ABAS) as Aba[]).map((a) => <button key={a} type="button" role="tab" aria-selected={aba === a} onClick={() => { setAba(a); setQuantos(LEVA); }}>{ABAS[a]}</button>)}
        </div>
        <div className="escolher__topo"><label className="escolher__busca">
          <Search size={18} aria-hidden />
          <input type="text" value={busca} onChange={(e) => { setBusca(e.target.value); setQuantos(LEVA); }} placeholder="Procurar série ou filme…" aria-label="Procurar série ou filme" />
        </label></div>
        {achados.length === 0 && <p className="jogos__nota">Nenhum banner aqui.</p>}
        <ul className="escolher-capa">
          {achados.slice(0, quantos).map(({ caminho, nome }) => (
            <li key={caminho}>
              <button type="button" onClick={() => pronto(caminho)} aria-label={`Usar o banner de ${nome}`} title={nome}><img src={imagemTmdb(caminho, 342)} alt="" loading="lazy" decoding="async" /></button>
              <small>{nome}</small>
            </li>
          ))}
        </ul>
        {achados.length > quantos && <div className="generos-acoes escolher-capa__acoes"><button type="button" onClick={() => setQuantos((n) => n + LEVA)}>Mostrar mais</button></div>}
      </div>
    </Janela>
  );
}
