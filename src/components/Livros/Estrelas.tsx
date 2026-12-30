import { Star } from 'lucide-react';

/** As cinco estrelas amarelas, com meia. Com `mudar`, dá para tocar: de novo na mesma vira meia; mais uma vez, tira. */
export function Estrelas({ nota = 0, tamanho = 14, mudar }: { nota?: number; tamanho?: number; mudar?: (nota: number | undefined) => void }) {
  const estrela = (n: number) => {
    const cheio = Math.max(0, Math.min(1, nota - (n - 1)));
    return (
      <span className="estrela" style={{ width: tamanho, height: tamanho }}>
        <Star size={tamanho} aria-hidden />
        {cheio > 0 && <span style={{ width: `${cheio * 100}%` }}><Star size={tamanho} fill="currentColor" aria-hidden /></span>}
      </span>
    );
  };
  if (!mudar) {
    const rotulo = nota ? `${nota.toLocaleString('pt-BR')} de 5 estrelas` : 'Sem nota';
    return <span className="estrelas" role="img" aria-label={rotulo} title={rotulo}>{[1, 2, 3, 4, 5].map((n) => <span key={n}>{estrela(n)}</span>)}</span>;
  }
  return (
    <span className="estrelas" role="group" aria-label="Minha nota">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} estrelas`} aria-pressed={nota >= n - 0.5} onClick={() => mudar(nota === n ? n - 0.5 : nota === n - 0.5 ? undefined : n)}>{estrela(n)}</button>
      ))}
    </span>
  );
}
