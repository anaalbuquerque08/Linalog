import { Ellipsis } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { SECOES, type Secao } from '../../app/secoes';
import { lerPerfil } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import { DicaDoDia } from '../DicaDoDia/DicaDoDia';
import { IconeSecao } from '../IconeSecao/IconeSecao';
import { useTema } from '../../theme/ContextoTema';
import './Navegacao.css';

function Item({ secao }: { secao: Secao }) {
  return (
    <NavLink to={secao.caminho} end className={`navegacao__item navegacao__item--${secao.id}`}>
      <IconeSecao secao={secao} />
      <span>{secao.rotulo}</span>
    </NavLink>
  );
}

/** Barra inferior no celular (com "Mais") e barra lateral no computador. */
export function Navegacao() {
  const [aberto, setAberto] = useState(false);
  const { preferencias } = useTema();
  const { pathname } = useLocation();
  useVersaoDados();
  const acompanhar = lerPerfil()?.acompanhar;
  const visiveis = SECOES.filter((s) => s.fixa || !acompanhar || acompanhar.includes(s.id));
  const principais = visiveis.slice(0, 4);
  const extras = visiveis.slice(4);
  const emExtra = extras.some((s) => s.caminho === pathname);

  useEffect(() => setAberto(false), [pathname]);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [aberto]);

  return (
    <nav className="navegacao" aria-label="Seções">
      <strong className="navegacao__marca">{preferencias.tituloApp || 'Linalog'}</strong>
      {principais.map((s) => (
        <Item key={s.id} secao={s} />
      ))}
      <button
        type="button"
        className={`navegacao__item navegacao__mais ${emExtra ? 'active' : ''}`}
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        <Ellipsis size={22} aria-hidden />
        <span>Mais</span>
      </button>
      {aberto && <div className="navegacao__veu" onClick={() => setAberto(false)} />}
      <div className={`navegacao__extras ${aberto ? 'navegacao__extras--aberto' : ''}`}>
        {extras.map((s) => (
          <Item key={s.id} secao={s} />
        ))}
      </div>
      <DicaDoDia />
    </nav>
  );
}
