import { Download } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { desenharCartaz, type Cartaz } from './imagem';

const PEDACOS = Array.from({ length: 36 }, (_, i) => i);

/** A última tela: o cartaz com os tops de tudo, para salvar. */
export function CartazFinal({ cartaz }: { cartaz: Cartaz }) {
  const [imagem, setImagem] = useState<{ url: string; arquivo: File }>();
  const [erro, setErro] = useState('');
  // O Recap se redesenha enquanto os stories estão abertos: o cartaz é feito uma vez só.
  const dados = useRef(cartaz);

  useEffect(() => {
    let vale = true;
    let url = '';
    desenharCartaz(dados.current).then((blob) => {
      if (!vale) return;
      url = URL.createObjectURL(blob);
      setImagem({ url, arquivo: new File([blob], `linalog-recap-${dados.current.ano}.png`, { type: 'image/png' }) });
    }).catch((e: Error) => vale && setErro(e.message));
    return () => {
      vale = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  async function salvar() {
    if (!imagem) return;
    // No celular, a folha de compartilhar é que leva a imagem para as fotos.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [imagem.arquivo] })) {
      await navigator.share({ files: [imagem.arquivo] }).catch(() => {});
      return;
    }
    const link = document.createElement('a');
    link.href = imagem.url;
    link.download = imagem.arquivo.name;
    // Dentro do diálogo, para o clique valer também com ele aberto.
    document.querySelector('.stories')?.append(link);
    link.click();
    link.remove();
  }

  return (
    <>
      <div className="recap-confete" aria-hidden>{PEDACOS.map((i) => <i key={i} style={{ '--x': (i * 37) % 100, '--t': i % 9 } as CSSProperties} />)}</div>
      {imagem
        ? <img className="recap-cartaz" src={imagem.url} alt={`Cartaz com os seus favoritos de ${dados.current.ano}`} />
        : <p>{erro || 'Montando o seu cartaz…'}</p>}
      <button type="button" className="recap-salvar" onClick={salvar} disabled={!imagem}><Download size={18} aria-hidden /> Salvar imagem</button>
    </>
  );
}
