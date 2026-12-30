// Escolher a área, ou criar uma na hora.
import { useState } from 'react';
import { areas, salvarArea } from '../../data/financas';
import { sugerirIcone } from '../Icone/catalogo';

const CORES = ['#3b7a8c', '#c4704f', '#7a5aa8', '#6f8f4a', '#c99a3b', '#b84a62', '#4a6a8a', '#8a6b4a'];

/** Com `soCriar`, é só o botão de criar, para ficar ao lado das opções em botões. */
export function SeletorArea({ valor, mudar, soCriar }: { valor?: string; mudar: (id?: string) => void; soCriar?: boolean }) {
  const [nova, setNova] = useState<string>();
  const lista = areas();

  const criar = () => {
    const nome = nova?.trim();
    if (nome) {
      const id = crypto.randomUUID();
      void salvarArea(id, { nome, cor: CORES[lista.length % CORES.length], icone: sugerirIcone(nome) ?? 'estrela' });
      mudar(id);
    }
    setNova(undefined);
  };

  if (nova !== undefined) {
    return (
      <div className="gasto__nome">
        {/* Enter aqui cria a área, não envia o formulário de fora. */}
        <input className="gasto__texto" ref={(e) => e?.focus()} value={nova} maxLength={30} placeholder="Nome da área" aria-label="Nome da nova área" onChange={(e) => setNova(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), criar())} />
        <button type="button" className="fin__icone-botao area__criar" onClick={criar}>{nova.trim() ? 'Criar' : 'Voltar'}</button>
      </div>
    );
  }

  if (soCriar) return <button type="button" onClick={() => setNova('')}>+ Nova área</button>;

  return (
    <select className="gasto__texto" value={valor ?? ''} aria-label="Área" onChange={(e) => (e.target.value === 'nova' ? setNova('') : mudar(e.target.value || undefined))}>
      <option value="">Sem área</option>
      {lista.map((a) => <option key={a.id} value={a.id}>{a.dados.nome}</option>)}
      <option value="nova">+ Criar área nova</option>
    </select>
  );
}
