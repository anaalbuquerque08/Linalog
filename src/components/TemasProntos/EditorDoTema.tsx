// O tema em uso: salvar, desfazer e escolher a imagem do fundo, do banner, do mural e do perfil.
import { RotateCcw, Save, Undo2, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { obter } from '../../data/armazem';
import { artesEnviadas, enviarArte, resolverArte } from '../../data/arteDoSlot';
import { capturasDaLoja, lojaDoJogo, steamDisponivel } from '../../data/steam';
import { useTema } from '../../theme/ContextoTema';
import { useOpcoesDeTema } from './useOpcoesDeTema';

const LUGARES = [['fundoArte', 'Fundo'], ['bannerArte', 'Banner', 'banner'], ['muralArte', 'Mural', 'mural'], ['fotoArte', 'Perfil', 'foto']] as const;

interface Props {
  nome: string;
  mexido: boolean;
  temSalvo: boolean;
  salvar: () => void;
  desfazer: () => void;
  original: () => void;
}

export function EditorDoTema({ nome, mexido, temSalvo, salvar, desfazer, original }: Props) {
  const { preferencias: p, alterar } = useTema();
  const listas = useOpcoesDeTema();
  const item = [...listas.series, ...listas.filmes, ...listas.jogos].find((o) => o.arte === p.temaArte);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState(0);

  // Nos jogos, as capturas de tela da loja também viram opções.
  const [capturas, setCapturas] = useState<{ appid: number; imagens: string[] }>();
  const appid = item?.appid;
  useEffect(() => {
    if (appid && steamDisponivel) lojaDoJogo(appid).then((l) => setCapturas({ appid, imagens: capturasDaLoja(l) })).catch(() => {});
  }, [appid]);

  const doItem = item ? [item.arte, ...item.extras, ...(capturas && capturas.appid === appid ? capturas.imagens : [])] : [];
  const enviadas = artesEnviadas();

  const escolher = (chave: (typeof LUGARES)[number][0], lugar: string | undefined, valor: string) =>
    alterar({ [chave]: valor, ...(lugar && { artes: [...new Set([...p.artes, lugar])] }) });

  const enviar = (chave: (typeof LUGARES)[number][0], lugar: string | undefined, arquivo: File | undefined) => {
    if (!arquivo) return;
    setErro('');
    enviarArte(arquivo).then((v) => escolher(chave, lugar, v), () => setErro('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.'));
  };

  const [chave, rotulo, lugar] = LUGARES[aba]!;
  const perfil = lugar === 'foto';
  const minhaFoto = obter<{ url: string }>('config', 'foto')?.url;

  return (
    <div className="temas-prontos__atual">
      <p className="temas-prontos__nome">
        <strong>{nome}</strong>
        <small>{mexido ? 'Alterações não salvas' : 'Em uso'}</small>
      </p>
      <div className="temas-prontos__abas" role="tablist">
        {LUGARES.map(([, r], n) => <button key={r} type="button" role="tab" aria-selected={aba === n} onClick={() => setAba(n)}>{r}</button>)}
      </div>
      <ul className={perfil ? 'temas-prontos__imagens temas-prontos__imagens--perfil' : 'temas-prontos__imagens'}>
        {perfil && (
          <li>
            <button type="button" aria-pressed={!p.artes.includes('foto')} aria-label="Usar a minha foto" onClick={() => alterar({ fotoArte: '', artes: p.artes.filter((c) => c !== 'foto') })}>
              {minhaFoto?.startsWith('data:image/') ? <img src={minhaFoto} alt="" /> : 'Minha foto'}
            </button>
          </li>
        )}
        {[...doItem, ...enviadas].map((u) => {
          // Vazio quer dizer a própria arte do tema.
          const marcada = (p[chave] || (perfil ? '' : p.temaArte)) === u && (!lugar || p.artes.includes(lugar));
          return (
            <li key={u}>
              <button type="button" aria-pressed={marcada} aria-label={`Usar esta imagem no ${rotulo.toLowerCase()}`} onClick={() => escolher(chave, lugar, u)}>
                <img src={resolverArte(u)} alt="" loading="lazy" onError={(e) => (e.currentTarget.hidden = true)} />
              </button>
            </li>
          );
        })}
        <li>
          <label className="temas-prontos__enviar">
            <Upload size={16} aria-hidden />{perfil ? 'Outra foto' : 'Minha imagem'}
            <input type="file" accept="image/*" onChange={(e) => { enviar(chave, lugar, e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </li>
      </ul>
      {erro && <p role="alert">{erro}</p>}
      <div className="temas-prontos__acoes">
        {mexido && <button type="button" className="temas-prontos__discreto" onClick={desfazer}><Undo2 size={14} aria-hidden /> Desfazer</button>}
        {(mexido || temSalvo) && <button type="button" className="temas-prontos__discreto" onClick={original}><RotateCcw size={14} aria-hidden /> Original</button>}
        <button type="button" className="temas-prontos__salvar" onClick={salvar} disabled={!mexido}><Save size={14} aria-hidden /> {mexido ? 'Salvar' : 'Salvo'}</button>
      </div>
    </div>
  );
}
