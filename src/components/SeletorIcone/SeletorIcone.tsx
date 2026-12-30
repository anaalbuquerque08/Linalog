import { ImagePlus } from 'lucide-react';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { Icone } from '../Icone/Icone';
import { ICONES, type NomeIcone } from '../Icone/catalogo';
import './SeletorIcone.css';

export function SeletorIcone({ valor, aoEscolher }: { valor: NomeIcone; aoEscolher: (nome: NomeIcone) => void }) {
  const enviar = async (arquivo?: File) => {
    if (!arquivo) return;
    try {
      // Pequena: vai junto de cada registro que a usa.
      aoEscolher((await paraDataUrl(await comprimirImagem(arquivo, 96))) as NomeIcone);
    } catch {
      window.alert('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
  };

  return (
    <div className="seletor-icone">
      <label className="seletor-icone__item seletor-icone__imagem" title="Usar uma imagem minha">
        {valor.startsWith('data:') ? <Icone nome={valor} /> : <ImagePlus size={22} aria-hidden />}
        <input type="file" accept="image/*" hidden aria-label="Usar uma imagem minha" onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {(Object.keys(ICONES) as NomeIcone[]).map((nome) => (
        <button
          key={nome}
          type="button"
          className="seletor-icone__item"
          aria-label={nome}
          aria-pressed={nome === valor}
          onClick={() => aoEscolher(nome)}
        >
          <Icone nome={nome} />
        </button>
      ))}
    </div>
  );
}
