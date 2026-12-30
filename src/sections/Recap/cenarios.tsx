export type Cenario = 'cinema' | 'casa' | 'viagem' | 'sozinha' | 'amigos' | 'dupla' | 'gente';

/** O cenário da tela: um desenho discreto atrás do texto. */
export function Enfeites({ tipo }: { tipo: Cenario }) {
  return <div className={`recap-cenario recap-cenario--${tipo}`} aria-hidden />;
}
