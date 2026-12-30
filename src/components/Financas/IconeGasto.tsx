// O ícone de um lançamento: logo como é, e desenho dentro de uma bolinha colorida.
import { Icone } from '../Icone/Icone';
import type { NomeIcone } from '../Icone/catalogo';
import { MARCAS } from '../Icone/marcas';

const CORES: Partial<Record<string, string>> = {
  estacionamento: '#1565c0', comida: '#e07a3f', lanche: '#e07a3f', pizza: '#d9534f', doce: '#c2577e', sorvete: '#8e5bb5',
  bar: '#c28a12', vinho: '#8c2f4b', juros: '#b23b3b', consorcio: '#2f6f8f', remedio: '#2e8b6f', medico: '#2e8b6f',
};

export function IconeGasto({ nome, cor }: { nome: NomeIcone; cor?: string }) {
  if (nome.startsWith('data:') || nome in MARCAS) return <span className="gastos__icone"><Icone nome={nome} /></span>;
  return (
    <span className="gastos__icone gastos__icone--bola" style={{ background: CORES[nome] ?? cor ?? '#6d645b' }}>
      {nome === 'estacionamento' ? <b aria-hidden>P</b> : <Icone nome={nome} />}
    </span>
  );
}
