// Se uma tela quebrar, o menu continua funcionando e a pessoa vê um aviso em vez de uma página em branco.
import { Component, type ReactNode } from 'react';
import { useLocation } from 'react-router';

class Guarda extends Component<{ children: ReactNode }, { erro?: string }> {
  state: { erro?: string } = {};

  static getDerivedStateFromError(erro: unknown) {
    return { erro: erro instanceof Error ? erro.message : String(erro) };
  }

  render() {
    if (this.state.erro === undefined) return this.props.children;
    return (
      <div role="alert" style={{ padding: 'var(--espaco-5)', textAlign: 'center' }}>
        <h1>Esta tela deu erro</h1>
        <p>Seus dados continuam guardados. Toque em outra aba do menu ou recarregue.</p>
        <p><small>{this.state.erro}</small></p>
        <button type="button" className="botao botao--principal" onClick={() => window.location.reload()}>Recarregar</button>
      </div>
    );
  }
}

/** Ao trocar de seção, tenta desenhar de novo. */
export function ErroTela({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <Guarda key={pathname}>{children}</Guarda>;
}
