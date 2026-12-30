import { ImagePlus, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react';
import { Aviso } from '../Aviso/Aviso';
import { lerImagem, removerImagem, salvarImagem } from '../../data/imagens';
import { useVersaoDados } from '../../data/useDados';
import './ImagemEditavel.css';

interface Props {
  chave: string;
  rotulo: string;
  /** Sem isto, só mostra a imagem. */
  editavel?: boolean;
  ladoMaximo?: number;
  className?: string;
  style?: CSSProperties;
  /** Mostrado enquanto não houver imagem. */
  children?: ReactNode;
}

/** Área com uma imagem da pessoa e botões para trocar ou remover. */
export function ImagemEditavel({ chave, rotulo, editavel = false, ladoMaximo = 1600, className = '', style, children }: Props) {
  const [erro, setErro] = useState(false);
  useVersaoDados();
  const url = lerImagem(chave);

  const trocar = async (e: ChangeEvent<HTMLInputElement>) => {
    const campo = e.target;
    const arquivo = campo.files?.[0];
    if (!arquivo) return;
    setErro(false);
    await salvarImagem(chave, arquivo, ladoMaximo).catch(() => setErro(true));
    campo.value = '';
  };

  return (
    <div className={`imagem-editavel ${className}`} style={style}>
      {url ? <img className="imagem-editavel__imagem" src={url} alt="" /> : children}
      {editavel && <div className="imagem-editavel__acoes">
        <label className="imagem-editavel__botao" title={`Trocar ${rotulo}`}>
          <ImagePlus size={16} aria-hidden />
          <input type="file" accept="image/*" aria-label={`Trocar ${rotulo}`} onChange={trocar} />
        </label>
        {url && (
          <button type="button" className="imagem-editavel__botao" aria-label={`Remover ${rotulo}`} onClick={() => void removerImagem(chave)}>
            <Trash2 size={16} aria-hidden />
          </button>
        )}
      </div>}
      <Aviso texto={erro && 'Não consegui usar essa imagem.'} />
    </div>
  );
}
