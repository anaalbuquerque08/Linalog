import { lazy, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { desconectarGoogle } from '../../data/google';
import { abrirArmazem, aoEscrever, fecharArmazem, listar, localDaSincronizacao, salvar } from '../../data/armazem';
import { lerPerfil } from '../../data/modelos';
import { ContextoSessao } from '../../data/sessao';
import { sincronizar } from '../../data/sincronizar';
import { obterSupabase, remotoSupabase, temNuvem } from '../../data/supabase';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import './Portao.css';

const Entrar = lazy(() => import('../../sections/Entrar/Entrar'));
const Questionario = lazy(() => import('../../sections/Questionario/Questionario'));

const SO_LOCAL = 'local';
const CHAVE_ULTIMO = 'linalog:ultimo-usuario';

interface Conta {
  id: string;
  email: string | null;
}

const lerUltimaConta = (): Conta | null => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_ULTIMO) ?? 'null');
  } catch {
    return null;
  }
};

const CHAVE_ADOTADO = 'linalog:dados-locais-adotados';

/**
 * Leva para a conta o que foi registrado antes de existir login, se a conta estiver vazia.
 * Acontece uma única vez por aparelho, para não copiar os dados de uma pessoa para outra conta.
 */
async function adotarDadosLocais(conta: string) {
  if (localStorage.getItem(CHAVE_ADOTADO)) return;
  await abrirArmazem(SO_LOCAL);
  const colecoes = ['config', 'cartoes', 'areas', 'habitos', 'agua', 'tarefas', 'tocadas', 'jogos', 'listas'];
  const antigos = colecoes.flatMap((c) => listar(c).map((r) => ({ colecao: c, ...r })));
  await abrirArmazem(conta);
  if (antigos.length > 0 && !lerPerfil()) await Promise.all(antigos.map((r) => salvar(r.colecao, r.id, r.dados)));
  localStorage.setItem(CHAVE_ADOTADO, '1');
}

/** Decide o que mostrar: entrada, carregamento, questionário ou o app. */
export function Portao({ children }: { children: ReactNode }) {
  // undefined: ainda verificando; null: precisa entrar
  const [conta, setConta] = useState<Conta | null | undefined>(temNuvem ? undefined : { id: SO_LOCAL, email: null });
  const [pronto, setPronto] = useState(false);
  /** Já houve um download bem-sucedido nesta abertura. */
  const [baixou, setBaixou] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [erroSincronizacao, setErro] = useState('');
  const [refazendo, setRefazendo] = useState(false);
  const fila = useRef<Promise<boolean>>(Promise.resolve(false));
  useVersaoDados();

  useEffect(() => {
    if (!temNuvem) return;
    let cancelar = () => {};
    let ativo = true;
    void obterSupabase().then((supabase) => {
      if (!ativo) return;
      const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
        if (sessao) {
          const nova = { id: sessao.user.id, email: sessao.user.email ?? null };
          localStorage.setItem(CHAVE_ULTIMO, JSON.stringify(nova));
          setConta((atual) => (atual?.id === nova.id ? atual : nova));
        } else if (evento === 'SIGNED_OUT') {
          localStorage.removeItem(CHAVE_ULTIMO);
          setConta(null);
        } else {
          // Sem rede a sessão pode não renovar; os dados do aparelho continuam acessíveis.
          setConta(navigator.onLine ? null : lerUltimaConta());
        }
      });
      cancelar = () => data.subscription.unsubscribe();
    });
    return () => {
      ativo = false;
      cancelar();
    };
  }, []);

  const idConta = conta?.id;

  /** Uma sincronização de cada vez. */
  const sincronizarAgora = useCallback(() => {
    if (!temNuvem || !idConta) return Promise.resolve(false);
    fila.current = fila.current.then(async () => {
      if (!navigator.onLine) return false;
      setSincronizando(true);
      try {
        const supabase = await obterSupabase();
        await sincronizar(localDaSincronizacao(), remotoSupabase(supabase, idConta));
        setErro('');
        setBaixou(true);
        return true;
      } catch (erro) {
        setErro(erro instanceof Error ? erro.message : String(erro));
        return false;
      } finally {
        setSincronizando(false);
      }
    });
    return fila.current;
  }, [idConta]);

  useEffect(() => {
    setPronto(false);
    setRefazendo(false);
    setBaixou(false);
    if (!idConta) {
      fecharArmazem();
      return;
    }
    let ativo = true;
    void (async () => {
      await abrirArmazem(idConta);
      // Conta sem dados no aparelho: baixa antes de decidir se mostra o questionário.
      if (idConta !== SO_LOCAL && !lerPerfil() && (await sincronizarAgora())) await adotarDadosLocais(idConta);
      if (ativo) setPronto(true);
    })().catch((erro) => setErro(String(erro)));
    return () => {
      ativo = false;
    };
  }, [idConta, sincronizarAgora]);

  useEffect(() => {
    if (!temNuvem || !pronto) return;
    let espera = 0;
    const agendar = () => {
      clearTimeout(espera);
      espera = window.setTimeout(() => void sincronizarAgora(), 2000);
    };
    const aoVoltar = () => document.visibilityState === 'visible' && agendar();
    const cancelar = aoEscrever(agendar);
    window.addEventListener('online', agendar);
    document.addEventListener('visibilitychange', aoVoltar);
    agendar();
    return () => {
      clearTimeout(espera);
      cancelar();
      window.removeEventListener('online', agendar);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [pronto, sincronizarAgora]);

  const sair = async () => {
    const supabase = await obterSupabase();
    desconectarGoogle();
    await supabase.auth.signOut({ scope: 'local' });
  };

  const carregando = <p className="portao">Carregando…</p>;
  if (conta === undefined) return carregando;
  if (conta === null) return <Entrar />;
  if (!pronto) return erroSincronizacao ? <p className="portao" role="alert">{erroSincronizacao}</p> : carregando;

  const perfil = lerPerfil();
  // Se não deu para baixar os dados, não mostra o questionário: ele poderia sobrescrever os da conta.
  if (temNuvem && !perfil?.concluido && !baixou) {
    return (
      <div className="portao" role="alert">
        <p>Não consegui buscar seus dados. {erroSincronizacao || 'Confira sua conexão.'}</p>
        <Botao disabled={sincronizando} onClick={async () => (await sincronizarAgora()) && adotarDadosLocais(conta.id)}>
          Tentar de novo
        </Botao>
        <Botao variante="suave" onClick={() => void sair()}>Sair</Botao>
      </div>
    );
  }

  const sessao = {
    email: conta.email,
    sincronizando,
    erroSincronizacao,
    sincronizarAgora,
    sair,
    refazerQuestionario: () => setRefazendo(true),
  };

  return (
    <ContextoSessao value={sessao}>
      {!perfil?.concluido || refazendo ? (
        <Questionario aoConcluir={() => setRefazendo(false)} podeCancelar={refazendo} />
      ) : (
        children
      )}
    </ContextoSessao>
  );
}
