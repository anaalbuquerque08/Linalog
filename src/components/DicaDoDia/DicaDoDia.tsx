import { useTema } from '../../theme/ContextoTema';
import { Companheiro } from '../Companheiro/Companheiro';
import './DicaDoDia.css';

const DICAS = [
  'Deixe uma garrafa à vista: a gente bebe o que vê.',
  'Escolha só três coisas importantes para hoje.',
  'Uma caminhada curta já muda o humor.',
  'Anote uma coisa boa antes de dormir.',
  'Começou pequeno? Também conta.',
  'Arrume um cantinho, não a casa toda.',
  'Faça uma pausa longe da tela.',
];

/** Cartão no rodapé da barra lateral do visual Floresta. */
export function DicaDoDia() {
  const { preferencias: p } = useTema();
  if (p.visual !== 'floresta') return null;
  const dia = Math.floor(Date.now() / 86_400_000);

  return (
    <aside className="dica">
      {p.companheiro !== 'nenhum' && (
        <div className="dica__amigo">
          <Companheiro tipo={p.companheiro} />
        </div>
      )}
      <strong>Dica do dia</strong>
      <p>{DICAS[dia % DICAS.length]}</p>
    </aside>
  );
}
