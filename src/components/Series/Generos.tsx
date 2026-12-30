import { Check, Paintbrush, Plus } from 'lucide-react';
import { useState } from 'react';
import { guardarGeneros, lerGeneros } from '../../data/generos';
import { liberar } from '../../data/generosModelo';

/** Os gêneros de uma série ou de um filme; o pincel abre a edição. */
export function Generos({ meus, todos, mudar }: { meus: string[]; todos: string[]; mudar: (lista: string[]) => void }) {
  const [escolhendo, setEscolhendo] = useState(false);
  const [novo, setNovo] = useState('');
  const criar = () => {
    const nome = novo.trim();
    if (!nome) return;
    const { trocas } = lerGeneros();
    if (nome in trocas) guardarGeneros({ trocas: liberar(trocas, nome) });
    mudar([...new Set([...meus, nome])]);
    setNovo('');
  };

  return (
    <section className="genero">
      <div className="genero__topo">
        <h3>Gêneros</h3>
        <button type="button" aria-expanded={escolhendo} aria-label={escolhendo ? 'Pronto' : 'Editar gêneros'} title={escolhendo ? 'Pronto' : 'Editar gêneros'} onClick={() => setEscolhendo((v) => !v)}>
          {escolhendo ? <Check size={15} aria-hidden /> : <Paintbrush size={15} aria-hidden />}
        </button>
      </div>
      {escolhendo ? (
        <>
          <div className="genero__opcoes" role="group" aria-label="Escolher gêneros">
            {[...new Set([...todos, ...meus])].map((c) => (
              <button key={c} type="button" aria-pressed={meus.includes(c)} onClick={() => mudar(meus.includes(c) ? meus.filter((x) => x !== c) : [...meus, c])}>
                <i aria-hidden><Check size={12} strokeWidth={3} /></i> <span>{c}</span>
              </button>
            ))}
          </div>
          <span className="serie__novo">
            <input type="text" value={novo} maxLength={30} placeholder="Criar um gênero…" aria-label="Nome do novo gênero" onChange={(e) => setNovo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && criar()} />
            <button type="button" onClick={criar} aria-label="Criar gênero"><Plus size={16} aria-hidden /></button>
          </span>
        </>
      ) : meus.length ? (
        <ul>{meus.map((g) => <li key={g}>{g}</li>)}</ul>
      ) : <p>Nenhum gênero ainda.</p>}
    </section>
  );
}
