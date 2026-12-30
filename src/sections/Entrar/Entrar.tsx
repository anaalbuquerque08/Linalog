import { useEffect, useState, type FormEvent } from 'react';
import { Aviso } from '../../components/Aviso/Aviso';
import { Botao } from '../../components/Botao/Botao';
import { Campo } from '../../components/Campo/Campo';
import { Cartao } from '../../components/Cartao/Cartao';
import { entrarComGoogle, googleDisponivel, obterSupabase } from '../../data/supabase';
import './Entrar.css';

const MENSAGENS: Record<string, string> = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  user_already_exists: 'Já existe uma conta com esse e-mail.',
  weak_password: 'Senha fraca. Use pelo menos 8 caracteres.',
  email_not_confirmed: 'Confirme seu e-mail antes de entrar.',
  signup_disabled: 'A criação de novas contas está desativada.',
};

export default function Entrar() {
  const [criando, setCriando] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [temGoogle, setTemGoogle] = useState(false);

  useEffect(() => {
    void googleDisponivel().then(setTemGoogle);
    // Se o Google devolver um erro, ele vem no endereço.
    const erro = new URLSearchParams(location.hash.slice(1)).get('error_description');
    if (erro) setAviso(`Não foi possível entrar com o Google: ${erro}`);
  }, []);

  const comGoogle = async () => {
    const erro = await entrarComGoogle().catch(() => 'Confira sua conexão.');
    if (erro) setAviso(`Não foi possível entrar com o Google. ${erro}`);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setAviso('');
    try {
      const supabase = await obterSupabase();
      const credenciais = { email, password: senha };
      const { data, error } = criando
        ? await supabase.auth.signUp(credenciais)
        : await supabase.auth.signInWithPassword(credenciais);
      if (error) setAviso(MENSAGENS[error.code ?? ''] ?? 'Não foi possível entrar. Confira sua conexão.');
      else if (criando && !data.session) setAviso('Conta criada. Confirme pelo link enviado ao seu e-mail.');
    } catch {
      setAviso('Não foi possível entrar. Confira sua conexão.');
    }
    setEnviando(false);
  };

  return (
    <main className="entrar">
      <header className="entrar__marca">
        <h1>Linalog</h1>
        <p>Seu planner e diário, do seu jeito.</p>
      </header>
      <Cartao titulo={criando ? 'Criar conta' : 'Entrar'}>
        <form className="entrar__formulario" onSubmit={enviar}>
          {temGoogle && (
            <>
              <Botao variante="suave" onClick={() => void comGoogle()}>Entrar com Google</Botao>
              <p className="entrar__ou">ou com e-mail e senha</p>
            </>
          )}
          <Campo rotulo="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo rotulo="Senha" type="password" autoComplete={criando ? 'new-password' : 'current-password'} required minLength={8}
            value={senha} onChange={(e) => setSenha(e.target.value)} />
          <Aviso texto={aviso} />
          <Botao type="submit" disabled={enviando}>{criando ? 'Criar conta' : 'Entrar'}</Botao>
          <button type="button" className="entrar__trocar" onClick={() => { setCriando(!criando); setAviso(''); }}>
            {criando ? 'Já tenho conta' : 'Criar uma conta'}
          </button>
        </form>
      </Cartao>
    </main>
  );
}
