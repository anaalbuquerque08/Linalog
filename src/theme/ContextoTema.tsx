import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { apagar, obter, salvar } from '../data/armazem';
import { resolverArte } from '../data/arteDoSlot';
import { lerCache, salvarCache, validar } from '../data/preferencias';
import { useVersaoDados } from '../data/useDados';
import { aplicarTema } from './aplicarTema';
import { FUNDOS_DE_TEMA } from './temasProntos';
import { PREFERENCIAS_PADRAO, type Preferencias } from './preferencias';

interface Tema {
  preferencias: Preferencias;
  alterar: (mudanca: Partial<Preferencias>) => void;
  restaurar: () => Promise<void>;
  temImagemFundo: boolean;
  definirImagemFundo: (imagem: Blob | null) => Promise<void>;
}

const paraDataUrl = (blob: Blob) =>
  new Promise<string>((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(leitor.result as string);
    leitor.onerror = () => falha(leitor.error);
    leitor.readAsDataURL(blob);
  });

const Contexto = createContext<Tema | null>(null);
const consultaEscuro = window.matchMedia('(prefers-color-scheme: dark)');

export function ProvedorTema({ children }: { children: ReactNode }) {
  const [cache, setCache] = useState(lerCache);
  const [sistemaEscuro, setSistemaEscuro] = useState(consultaEscuro.matches);
  const versao = useVersaoDados();
  const gravadas = obter('config', 'preferencias');
  const preferencias = useMemo(() => (gravadas ? validar(gravadas) : cache), [gravadas, cache]);
  const imagem = obter<{ url: string }>('config', 'fundo')?.url;

  useEffect(() => {
    const ouvir = (e: MediaQueryListEvent) => setSistemaEscuro(e.matches);
    consultaEscuro.addEventListener('change', ouvir);
    return () => consultaEscuro.removeEventListener('change', ouvir);
  }, []);

  useLayoutEffect(() => aplicarTema(preferencias, sistemaEscuro), [preferencias, sistemaEscuro]);

  // A cópia local garante o tema certo na próxima abertura, antes de os dados carregarem.
  useEffect(() => salvarCache(preferencias), [preferencias, versao]);

  const arte = resolverArte(preferencias.fundoArte) || preferencias.temaArte;

  useEffect(() => {
    const estilo = document.documentElement.style;
    // Num tema pronto o desenho do tema aparece; a imagem enviada continua guardada.
    if (arte) estilo.setProperty('--imagem-fundo', `url("${arte}")`);
    else if (imagem?.startsWith('data:image/') && !FUNDOS_DE_TEMA.includes(preferencias.fundo)) estilo.setProperty('--imagem-fundo', `url("${imagem}")`);
    else estilo.removeProperty('--imagem-fundo');
  }, [imagem, preferencias.fundo, arte]);

  const alterar = (mudanca: Partial<Preferencias>) => {
    const atuais = obter('config', 'preferencias');
    const novas = { ...(atuais ? validar(atuais) : lerCache()), ...mudanca };
    salvarCache(novas);
    setCache(novas);
    void salvar('config', 'preferencias', novas);
  };

  const definirImagemFundo = async (nova: Blob | null) => {
    if (nova) {
      await salvar('config', 'fundo', { url: await paraDataUrl(nova) });
      alterar({ temaArte: '', fundoArte: '' });
    } else await apagar('config', 'fundo');
  };

  const restaurar = async () => {
    alterar(PREFERENCIAS_PADRAO);
    await definirImagemFundo(null);
  };

  return (
    <Contexto value={{ preferencias, alterar, restaurar, temImagemFundo: Boolean(imagem), definirImagemFundo }}>
      {children}
    </Contexto>
  );
}

export function useTema(): Tema {
  const tema = useContext(Contexto);
  if (!tema) throw new Error('useTema precisa estar dentro de ProvedorTema');
  return tema;
}
