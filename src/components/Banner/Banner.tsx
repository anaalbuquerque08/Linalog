import { lerImagem } from '../../data/imagens';
import { estiloDaMoldura } from '../Moldura/estiloMoldura';
import '../Moldura/Moldura.css';
import { Check, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTema } from '../../theme/ContextoTema';
import { Companheiro } from '../Companheiro/Companheiro';
import { ImagemEditavel } from '../ImagemEditavel/ImagemEditavel';
import './Banner.css';

const periodoDe = (hora: number) => (hora >= 5 && hora < 12 ? 'manha' : hora >= 12 && hora < 18 ? 'tarde' : 'noite');

// Pinheiros em posições fixas: [x %, altura]
const PINHEIROS = [[52, 46], [56, 66], [60, 52], [78, 58], [83, 78], [88, 54], [93, 68], [97, 48]];

const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Só o relógio se redesenha, e só quando o minuto muda. */
function Relogio() {
  const [texto, setTexto] = useState(horaAgora);
  useEffect(() => {
    const intervalo = setInterval(() => setTexto(horaAgora()), 1000);
    return () => clearInterval(intervalo);
  }, []);
  return <time>{texto}</time>;
}

interface Props {
  titulo: string;
  subtitulo: string;
  inicial: string;
  hora: number;
  editando: boolean;
  aoEditar: () => void;
}

/** Topo da tela Hoje: banner (paisagem ou imagem da pessoa), saudação, foto e petzinho. */
export function Banner({ titulo, subtitulo, inicial, hora, editando, aoEditar }: Props) {
  const { preferencias: p } = useTema();

  return (
    <header className="topo">
      <div className={`banner banner--${periodoDe(hora)}`}>
        {p.cantinho && (
          <ImagemEditavel chave="banner" rotulo="o banner" className="banner__imagem">
            <svg className="banner__paisagem" aria-hidden>
              <circle cx="72%" cy="30%" r="22" className="banner__astro" />
              <svg width="100%" height="100%" viewBox="0 0 600 200" preserveAspectRatio="none">
                <path className="banner__serra banner__serra--longe" d="M0 130L90 76L170 122L270 62L380 124L470 82L600 128V200H0Z" />
                <path className="banner__serra banner__serra--meio" d="M0 150q110 -50 230 -12t220 -16t150 8v70H0Z" />
                <path className="banner__serra" d="M0 176q150 -30 300 -8t300 -14v46H0Z" />
              </svg>
              {PINHEIROS.map(([x, h]) => (
                <svg key={x} x={`${x}%`} y="100%" overflow="visible">
                  <path className="banner__pinheiro" transform={`translate(0 ${-h - 14}) scale(${h / 72})`}
                    d="M0 0L14 24H7L19 46H9L23 72H-23L-9 46H-19L-7 24H-14Z" />
                </svg>
              ))}
            </svg>
          </ImagemEditavel>
        )}
        <button type="button" className="banner__editar" aria-pressed={editando}
          aria-label={editando ? 'Concluir edição da tela' : 'Editar tela'} title={editando ? 'Pronto' : 'Editar tela'} onClick={aoEditar}>
          {editando ? <Check size={16} aria-hidden /> : <Pencil size={15} aria-hidden />}
        </button>
        <div className="banner__texto">
          <h1>{titulo}</h1>
          <p>{subtitulo} · <Relogio /></p>
        </div>
        {p.companheiro !== 'nenhum' && (
          <div className="banner__pet" title={p.nomeCompanheiro || undefined}>
            <Companheiro tipo={p.companheiro} />
          </div>
        )}
      </div>
      <ImagemEditavel chave="foto" rotulo="a foto de perfil" className="topo__foto" style={estiloDaMoldura(p)}>
        <span className="topo__inicial" aria-hidden>{inicial}</span>
      </ImagemEditavel>
      {p.molduraEstilo === 'imagem' && lerImagem('moldura-foto') && <img className="topo__moldura" src={lerImagem('moldura-foto')} alt="" />}
    </header>
  );
}
