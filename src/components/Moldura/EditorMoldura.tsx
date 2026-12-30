// Montar a moldura da foto de perfil, ou enviar uma pronta (PNG com o meio transparente).
import { ImagePlus, Trash2 } from 'lucide-react';
import { useState, type ChangeEvent, type CSSProperties } from 'react';
import { apagar, salvar } from '../../data/armazem';
import { lerImagem } from '../../data/imagens';
import { useVersaoDados } from '../../data/useDados';
import { useTema } from '../../theme/ContextoTema';
import { ACABAMENTOS, ESTILOS_DE_MOLDURA, type Preferencias } from '../../theme/preferencias';
import { Aviso } from '../Aviso/Aviso';
import { Campo } from '../Campo/Campo';
import { Cartao } from '../Cartao/Cartao';
import { estiloDaMoldura } from './estiloMoldura';
import './Moldura.css';

/** Em PNG, para o meio continuar transparente (o compressor comum pode virar JPEG). */
async function emPng(arquivo: File): Promise<string> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 360 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement('canvas');
  tela.width = Math.round(imagem.width * escala);
  tela.height = Math.round(imagem.height * escala);
  tela.getContext('2d')!.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  return tela.toDataURL('image/png');
}

export function EditorMoldura() {
  const { preferencias: p, alterar } = useTema();
  const [erro, setErro] = useState(false);
  useVersaoDados();
  const foto = lerImagem('foto');
  const propria = lerImagem('moldura-foto');
  const desenhada = p.molduraEstilo !== 'nenhuma' && p.molduraEstilo !== 'imagem';

  const enviar = async (e: ChangeEvent<HTMLInputElement>) => {
    const campo = e.target;
    const arquivo = campo.files?.[0];
    campo.value = '';
    if (!arquivo) return;
    setErro(false);
    try {
      await salvar('config', 'moldura-foto', { url: await emPng(arquivo) });
    } catch {
      setErro(true);
    }
  };

  return (
    <Cartao titulo="Moldura da foto">
      <div className="moldura__previa">
        <div className="moldura__foto" style={estiloDaMoldura(p)}>{foto && <img src={foto} alt="" />}</div>
        {p.molduraEstilo === 'imagem' && propria && <img className="moldura__enfeite" src={propria} alt="" />}
      </div>

      <div className="moldura__opcoes" role="group" aria-label="Estilo da moldura">
        {Object.entries(ESTILOS_DE_MOLDURA).map(([id, e]) => (
          <button key={id} type="button" aria-pressed={p.molduraEstilo === id} onClick={() => alterar({ molduraEstilo: id as Preferencias['molduraEstilo'] })}>{e.rotulo}</button>
        ))}
      </div>

      {desenhada && (
        <>
          <div className="moldura__opcoes" role="group" aria-label="Acabamento">
            {Object.entries(ACABAMENTOS).map(([id, a]) => (
              <button key={id} type="button" aria-pressed={p.molduraAcabamento === id} onClick={() => alterar({ molduraAcabamento: id as Preferencias['molduraAcabamento'] })}>{a.rotulo}</button>
            ))}
          </div>
          <Campo rotulo="Cor" type="color" value={p.molduraCor} onChange={(e) => alterar({ molduraCor: e.target.value })} />
          {(p.molduraEstilo === 'degrade' || p.molduraEstilo === 'dupla') && (
            <Campo rotulo="Segunda cor" type="color" value={p.molduraCor2} onChange={(e) => alterar({ molduraCor2: e.target.value })} />
          )}
          <Campo rotulo={`Grossura: ${p.molduraGrossura}px`} type="range" min={2} max={14} value={p.molduraGrossura}
            style={{ '--feito': `${((p.molduraGrossura - 2) / 12) * 100}%` } as CSSProperties}
            onChange={(e) => alterar({ molduraGrossura: Number(e.target.value) })} />
        </>
      )}

      {p.molduraEstilo === 'imagem' && (
        <>
          <div className="moldura__opcoes">
            <label><ImagePlus size={16} aria-hidden /> {propria ? 'Trocar' : 'Enviar'} moldura<input type="file" accept="image/png,image/webp,image/gif" hidden onChange={(e) => void enviar(e)} /></label>
            {propria && <button type="button" onClick={() => void apagar('config', 'moldura-foto')}><Trash2 size={16} aria-hidden /> Remover</button>}
          </div>
          <small className="moldura__nota">Use um PNG com o meio transparente. Dá para desenhar no Canva e baixar assim.</small>
        </>
      )}
      <Aviso texto={erro && 'Não consegui usar essa imagem.'} />
    </Cartao>
  );
}
