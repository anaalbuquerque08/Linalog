import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import { cartoesDoPerfil, ordenarCartoes } from '../../data/cartoesHoje';
import { lerPerfil } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import { useTema } from '../../theme/ContextoTema';
import './OrganizarCartoes.css';

/** Lista para mover, esconder e mostrar os cartões da tela Hoje. */
export function OrganizarCartoes() {
  const { preferencias: p, alterar } = useTema();
  useVersaoDados();
  const { visiveis, ocultos } = ordenarCartoes(cartoesDoPerfil(lerPerfil()), p);

  const mover = (indice: number, passo: number) => {
    const ids = visiveis.map((c) => c.id);
    [ids[indice], ids[indice + passo]] = [ids[indice + passo], ids[indice]];
    alterar({ cartoesOrdem: [...ids, ...ocultos.map((c) => c.id)] });
  };

  return (
    <ul className="organizar">
      {visiveis.map((c, i) => (
        <li key={c.id}>
          <span>{c.rotulo}</span>
          <button type="button" aria-label={`Subir ${c.rotulo}`} disabled={i === 0} onClick={() => mover(i, -1)}>
            <ArrowUp size={18} aria-hidden />
          </button>
          <button type="button" aria-label={`Descer ${c.rotulo}`} disabled={i === visiveis.length - 1} onClick={() => mover(i, 1)}>
            <ArrowDown size={18} aria-hidden />
          </button>
          <button type="button" aria-label={`Esconder ${c.rotulo}`} onClick={() => alterar({ cartoesOcultos: [...p.cartoesOcultos, c.id] })}>
            <Eye size={18} aria-hidden />
          </button>
        </li>
      ))}
      {ocultos.map((c) => (
        <li key={c.id} className="organizar__oculto">
          <span>{c.rotulo} (escondido)</span>
          <button type="button" aria-label={`Mostrar ${c.rotulo}`} onClick={() => alterar({ cartoesOcultos: p.cartoesOcultos.filter((id) => id !== c.id) })}>
            <EyeOff size={18} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
