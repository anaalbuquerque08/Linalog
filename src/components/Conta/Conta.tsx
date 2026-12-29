import { contarPendentes } from '../../data/armazem';
import { useSessao } from '../../data/sessao';
import { useVersaoDados } from '../../data/useDados';
import { Botao } from '../Botao/Botao';
import { Cartao } from '../Cartao/Cartao';
import './Conta.css';

export function Conta() {
  const sessao = useSessao();
  useVersaoDados();
  const pendentes = contarPendentes();

  const estado = sessao.sincronizando
    ? 'Sincronizando…'
    : sessao.erroSincronizacao
      ? `Falha ao sincronizar: ${sessao.erroSincronizacao}`
      : pendentes > 0
        ? `${pendentes} alteração(ões) esperando para enviar.`
        : 'Tudo sincronizado.';

  return (
    <Cartao titulo="Conta e dados">
      {sessao.email ? (
        <>
          <p className="conta__texto">{sessao.email}</p>
          <p role="status">{estado}</p>
          <Botao variante="suave" onClick={() => void sessao.sincronizarAgora()}>Sincronizar agora</Botao>
          <Botao variante="suave" onClick={() => void sessao.sair()}>Sair</Botao>
        </>
      ) : (
        <p>Seus dados estão salvos só neste aparelho. A sincronização liga quando o Supabase for configurado.</p>
      )}
      <Botao variante="suave" onClick={sessao.refazerQuestionario}>Refazer o questionário</Botao>
    </Cartao>
  );
}
