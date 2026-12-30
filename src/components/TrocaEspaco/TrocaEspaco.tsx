import { useEffect } from 'react';
import { PESSOAL, trocarEspaco, useEspaco, useEspacos } from '../../data/espaco';
import './TrocaEspaco.css';

/** Só aparece quando há algum espaço além do pessoal. Também pinta o app com a cor do espaço. */
export function TrocaEspaco() {
  const espaco = useEspaco();
  const { espacos } = useEspacos();
  const cor = espacos.find((e) => e.id === espaco)?.cor;

  // No body, para valer sobre o tema escolhido.
  useEffect(() => {
    if (!cor) return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
    const variaveis = {
      '--cor-destaque': cor,
      '--cor-sobre-destaque': r * 0.3 + g * 0.6 + b * 0.1 > 150 ? '#111' : '#fff',
      '--cor-destaque-texto': `color-mix(in srgb, ${cor} 70%, var(--cor-texto))`,
    };
    for (const [nome, valor] of Object.entries(variaveis)) document.body.style.setProperty(nome, valor);
    return () => Object.keys(variaveis).forEach((nome) => document.body.style.removeProperty(nome));
  }, [cor]);

  if (espacos.length === 0) return null;
  return (
    <div className="troca-espaco" role="group" aria-label="Espaço">
      {[{ id: PESSOAL, nome: 'Pessoal' }, ...espacos].map((e) => (
        <button key={e.id} type="button" aria-pressed={espaco === e.id} onClick={() => trocarEspaco(e.id)}>{e.nome}</button>
      ))}
    </div>
  );
}
