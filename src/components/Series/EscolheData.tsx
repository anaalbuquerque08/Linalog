import { CampoData } from '../CampoData/CampoData';
import { DataAproximada } from '../Filmes/DataAproximada';
import '../Filmes/Filmes.css';

/** O quanto a pessoa lembrar: o dia, o mês, só o ano, ou nada. */
export function EscolheData({ valor, aoEscolher, aoFechar }: { valor: string; aoEscolher: (data: string) => void; aoFechar: () => void }) {
  return (
    <>
      <label>Sei o dia<CampoData max={new Date().toLocaleDateString('sv')} value={valor.length === 10 ? valor : ''} onChange={(d) => d && aoEscolher(d)} /></label>
      <DataAproximada valor={valor} aoEscolher={aoEscolher} aoFechar={aoFechar} />
      <button type="button" className="quando__pronto" onClick={() => { aoEscolher(''); aoFechar(); }}>Deixar sem data</button>
    </>
  );
}
