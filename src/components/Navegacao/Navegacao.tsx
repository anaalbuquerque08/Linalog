import { useEffect, useRef } from 'react';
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

/** Barra inferior que se arrasta (celular e tablet em pé) e barra lateral no computador. */
export function Navegacao() {
  const trilho = useRef<HTMLDivElement>(null);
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
  // A seção aberta fica sempre à vista na barra.
  useEffect(() => {
    const barra = trilho.current;
    const ativo = barra?.querySelector<HTMLElement>('.active');
    if (barra && ativo) barra.scrollTo({ left: ativo.offsetLeft - (barra.clientWidth - ativo.offsetWidth) / 2, behavior: 'smooth' });
  }, [pathname, espaco]);

  // Ao trocar de espaço, sai de uma seção que não existe nele.
  useEffect(() => {
    if (espaco !== 'pessoal' && !visiveis.some((s) => s.caminho === pathname)) irPara('/');
  }, [espaco, visiveis, pathname, irPara]);

  return (
    <nav className="navegacao" aria-label="Seções">
      <strong className="navegacao__marca">{preferencias.tituloApp || 'Linalog'}</strong>
      <TrocaEspaco />
      <div className="navegacao__trilho" ref={trilho}>
        {visiveis.map((s) => (
          <Item key={s.id} secao={s} />
        ))}
      </div>
      <MiniTocador />
      <DicaDoDia />
    </nav>
  );
}
