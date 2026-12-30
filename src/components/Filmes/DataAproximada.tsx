import { dataDoFilme } from '../../data/filmesModelo';
import { EscolheAno } from '../Series/FichaSerie';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** O ano e, se lembrar, o mês. */
export function DataAproximada({ valor, aoEscolher, aoFechar }: { valor: string; aoEscolher: (data: string) => void; aoFechar: () => void }) {
  const ano = valor.slice(0, 4);
  return (
    <div className="quando">
      <span>Que ano?</span>
      <EscolheAno valor={ano} aoEscolher={aoEscolher} />
      {ano && (
        <>
          <span>Lembra o mês?</span>
          <div className="eps__anos" role="group" aria-label="Escolher o mês">
            {MESES.map((nome, n) => {
              const data = `${ano}-${String(n + 1).padStart(2, '0')}`;
              return <button key={nome} type="button" aria-pressed={valor.slice(0, 7) === data} onClick={() => aoEscolher(data)}>{nome}</button>;
            })}
            <button type="button" className="eps__anos-sem" aria-pressed={valor.length === 4} onClick={() => aoEscolher(ano)}>Só o ano</button>
          </div>
          <button type="button" className="quando__pronto" onClick={aoFechar}>Usar {dataDoFilme(valor)}</button>
        </>
      )}
    </div>
  );
}
