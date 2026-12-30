// A cara de um lançamento: uma foto enviada pela pessoa ou um ícone do catálogo.
import { ImagePlus, Shapes } from 'lucide-react';
import { useState } from 'react';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { Icone } from '../Icone/Icone';
import type { NomeIcone } from '../Icone/catalogo';
import { SeletorIcone } from '../SeletorIcone/SeletorIcone';

export function FotoOuIcone({ valor, mudar }: { valor: NomeIcone; mudar: (v: NomeIcone) => void }) {
  const [escolhendo, setEscolhendo] = useState(false);
  const enviar = async (arquivo?: File) => {
    if (!arquivo) return;
    try {
      mudar((await paraDataUrl(await comprimirImagem(arquivo, 160))) as NomeIcone);
    } catch {
      window.alert('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
  };

  return (
    <>
      <div className="foto">
        <span className="foto__amostra"><Icone nome={valor} tamanho={valor.startsWith('data:') ? 72 : 36} /></span>
        <label className="fixos__marca">
          <ImagePlus size={16} aria-hidden /> Foto
          <input type="file" accept="image/*" hidden onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <button type="button" className="fixos__marca" aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)}><Shapes size={16} aria-hidden /> Ícone</button>
      </div>
      {escolhendo && <SeletorIcone valor={valor} aoEscolher={(v) => { mudar(v); setEscolhendo(false); }} />}
    </>
  );
}
