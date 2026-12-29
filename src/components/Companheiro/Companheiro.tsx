import dormindo from '../../assets/pets/dormindo.png';
import tricolor from '../../assets/pets/tricolor.png';
import { lerImagem } from '../../data/imagens';
import { useVersaoDados } from '../../data/useDados';
import './Companheiro.css';

// Ilustrações geradas no Canva para o Linalog.
const PETS = { gato: dormindo, tricolor };

/** O petzinho: uma das ilustrações ou uma imagem da pessoa. */
export function Companheiro({ tipo }: { tipo: 'gato' | 'tricolor' | 'foto' }) {
  useVersaoDados();
  const url = tipo === 'foto' ? (lerImagem('pet') ?? dormindo) : PETS[tipo];
  return <img className="companheiro" src={url} alt="" />;
}
