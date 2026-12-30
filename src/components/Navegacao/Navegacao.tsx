import { Ellipsis } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { SECOES, useNomeSecao, type Secao } from '../../app/secoes';
import { useEspaco, useEspacos } from '../../data/espaco';
import { lerPerfil } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import { DicaDoDia } from '../DicaDoDia/DicaDoDia';
import { IconeSecao } from '../IconeSecao/IconeSecao';
import { MiniTocador } from '../MiniTocador/MiniTocador';
import { TrocaEspaco } from '../TrocaEspaco/TrocaEspaco';
import { useTema } from '../../theme/ContextoTema';
import './Navegacao.css';

function Item({ secao }: { secao: Secao }) {
  const nome = useNomeSecao(secao);
  return (
    <NavLink to={secao.caminho} end className={`navegacao__item navegacao__item--${secao.id}`}>
      <IconeSecao secao={secao} />
      <span>{nome}</span>
    </NavLink>
  );
}

/** Barra inferior no celular (com "Mais") e barra lateral no computador. */
export function Navegacao() {
  const [aberto, setAberto] = useState(false);
  const { preferencias } = useTema();
  const { pathname } = useLocation();
  useVersaoDados();
  const espaco = useEspaco();
  const criado = useEspacos().espacos.find((e) => e.id === espaco);
  const doEspaco = criado?.itens.includes('agenda') ? ['hoje', 'agenda', 'personalizar'] : ['hoje', 'personalizar'];
  const acompanhar = lerPerfil()?.acompanhar;
  // Nos espaços criados, só o que foi escolhido para eles.
  const visiveis = espaco === 'pessoal'
    ? SECOES.filter((s) => s.fixa || !acompanhar || acompanhar.includes(s.id))
    : SECOES.filter((s) => doEspaco.includes(s.id));
  const irPara = useNavigate();
  const principais = visiveis.slice(0, 4);
  const extras = visiveis.slice(4);
  const emExtra = extras.some((s) => s.caminho === pathname);

  useEffect(() => setAberto(false), [pathname]);

  // Ao trocar de espaço, sai de uma seção que não existe nele.
  useEffect(() => {
    if (espaco !== 'pessoal' && !visiveis.some((s) => s.caminho === pathname)) irPara('/');
  }, [espaco, visiveis, pathname, irPara]);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [aberto]);

  return (
    <nav className="navegacao" aria-label="Seções">
      <strong className="navegacao__marca">{preferencias.tituloApp || 'Linalog'}</strong>
      <TrocaEspaco />
      {principais.map((s) => (
        <Item key={s.id} secao={s} />
      ))}
      {extras.length > 0 && <button
        type="button"
        className={`navegacao__item navegacao__mais ${emExtra ? 'active' : ''}`}
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        <Ellipsis size={22} aria-hidden />
        <span>Mais</span>
      </button>}
      {aberto && <div className="navegacao__veu" onClick={() => setAberto(false)} />}
      <div className={`navegacao__extras ${aberto ? 'navegacao__extras--aberto' : ''}`}>
        {extras.map((s) => (
          <Item key={s.id} secao={s} />
        ))}
      </div>
      <MiniTocador />
      <DicaDoDia />
    </nav>
  );
}
