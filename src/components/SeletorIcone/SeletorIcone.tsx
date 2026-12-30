import { ImagePlus, Smile } from 'lucide-react';
import { Fragment, useState } from 'react';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { Icone } from '../Icone/Icone';
import { GRUPOS_DE_ICONES, ICONES, type NomeIcone } from '../Icone/catalogo';
import './SeletorIcone.css';

const agrupados = new Set(GRUPOS_DE_ICONES.flatMap(([, nomes]) => nomes));
const GRUPOS: typeof GRUPOS_DE_ICONES = [...GRUPOS_DE_ICONES, ['Outros', (Object.keys(ICONES) as (keyof typeof ICONES)[]).filter((n) => !agrupados.has(n))]];

/** Um emoji vira uma imagem, e passa a valer como qualquer outro ícone. */
function deEmoji(texto: string): NomeIcone | undefined {
  const [primeiro] = new Intl.Segmenter().segment(texto.trim());
  if (!primeiro) return undefined;
  const letra = primeiro.segment.replace(/[<>&]/g, '');
  if (!letra) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><text x="12" y="13" font-size="19" text-anchor="middle" dominant-baseline="central">${letra}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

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

  const [emoji, setEmoji] = useState('');
  const usarEmoji = () => {
    const icone = deEmoji(emoji);
    if (icone) aoEscolher(icone);
    setEmoji('');
  };

  return (
    <div className="seletor-icone">
      <div className="seletor-icone__meu">
        <Smile size={18} aria-hidden />
        <input
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); usarEmoji(); } }}
          placeholder="Ou digite um emoji"
          aria-label="Meu ícone: digite um emoji"
        />
        <button type="button" onClick={usarEmoji} disabled={!emoji.trim()}>Usar</button>
      </div>
      <label className="seletor-icone__item seletor-icone__imagem" title="Usar uma imagem minha">
        {valor.startsWith('data:') ? <Icone nome={valor} /> : <ImagePlus size={22} aria-hidden />}
        <input type="file" accept="image/*" hidden aria-label="Usar uma imagem minha" onChange={(e) => { void enviar(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {GRUPOS.map(([titulo, nomes]) => (
        <Fragment key={titulo}>
          <h4 className="seletor-icone__grupo">{titulo}</h4>
          {nomes.map((nome) => (
            <button
              key={nome}
              type="button"
              className="seletor-icone__item"
              aria-label={nome}
              title={nome}
              aria-pressed={nome === valor}
              onClick={() => aoEscolher(nome)}
            >
              <Icone nome={nome} />
            </button>
          ))}
        </Fragment>
      ))}
    </div>
  );
}
