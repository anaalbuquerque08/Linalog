import { BookOpen, Image, ImagePlus } from 'lucide-react';
import { useState } from 'react';
import '../Arrumar/Arrumar.css';
import { obter, salvar } from '../../data/armazem';
import { lerImagem, salvarImagem } from '../../data/imagens';
import type { Livro } from '../../data/livrosModelo';
import { Capa } from '../Capa/Capa';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';

export interface GeneroDeLivros {
  nome: string;
  detalhe: string;
  livros: Livro[];
}

/** Gênero → capa de um livro (endereço http) ou chave de uma imagem enviada. */
const lerCapas = () => obter<{ capas: Record<string, string> }>('config', 'capasGeneroLivros')?.capas ?? {};
const endereco = (capa: string | undefined) => (capa?.startsWith('http') ? capa : capa ? lerImagem(capa) : undefined);

/** Os quadros dos gêneros dos livros, cada um com o botão de trocar a capa. */
export function CapasGeneros({ generos, abrir }: { generos: GeneroDeLivros[]; abrir: (nome: string) => void }) {
  const [trocando, setTrocando] = useState<GeneroDeLivros>();
  const [erro, setErro] = useState('');
  const capas = lerCapas();

  const fechar = () => { setTrocando(undefined); setErro(''); };
  const escolher = (nome: string, capa: string | undefined) => {
    const { [nome]: _, ...outras } = lerCapas();
    void salvar('config', 'capasGeneroLivros', { capas: capa ? { ...outras, [nome]: capa } : outras });
    fechar();
  };
  const enviar = async (nome: string, arquivo: File | undefined) => {
    if (!arquivo) return;
    const chave = `capa-genero-livro-${Date.now()}`;
    try {
      await salvarImagem(chave, arquivo, 900);
      escolher(nome, chave);
    } catch {
      setErro('Não consegui ler essa imagem. Tente outra.');
    }
  };

  return (
    <>
      <ul className="capas colecao__generos">
        {generos.map((g) => {
          const imagem = endereco(capas[g.nome]);
          return (
            <li key={g.nome}>
              <Capa titulo={g.nome} detalhe={g.detalhe} imagem={imagem} icone={<BookOpen size={28} aria-hidden />} aoAbrir={() => abrir(g.nome)}
                montagem={imagem ? undefined : g.livros.filter((l) => l.capa).slice(0, 1).map((l) => <span key={l.titulo}><img src={l.capa} alt="" loading="lazy" decoding="async" /></span>)} />
              <button type="button" className="colecao__trocar-capa" onClick={() => setTrocando(g)} aria-label={`Escolher a capa de ${g.nome}`} title="Trocar capa">
                <Image size={16} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      {trocando && (
        <Janela titulo={`Capa de ${trocando.nome}`} aoFechar={fechar} estilo={variaveisDaJanela(lerEstilo())}>
          <div className="ficha__dados">
            <div className="generos-acoes escolher-capa__acoes">
              <label className="escolher-capa__enviar">
                <ImagePlus size={16} aria-hidden /> Enviar uma imagem
                <input type="file" accept="image/*" onChange={(e) => void enviar(trocando.nome, e.target.files?.[0])} />
              </label>
              <button type="button" onClick={() => escolher(trocando.nome, undefined)}>Automática</button>
            </div>
            {erro && <p className="jogos__nota" role="alert">{erro}</p>}
            {!trocando.livros.some((l) => l.capa?.startsWith('http')) && <p className="jogos__nota">Nenhum livro deste gênero tem capa ainda. Envie uma imagem sua.</p>}
            <ul className="escolher-capa escolher-capa--livros">
              {trocando.livros.filter((l) => l.capa?.startsWith('http')).map((l) => (
                <li key={l.titulo}>
                  <button type="button" onClick={() => escolher(trocando.nome, l.capa)} aria-label={`Usar a capa de ${l.titulo}`} title={l.titulo}><img src={l.capa} alt="" loading="lazy" decoding="async" /></button>
                  <small>{l.titulo}</small>
                </li>
              ))}
            </ul>
          </div>
        </Janela>
      )}
    </>
  );
}
