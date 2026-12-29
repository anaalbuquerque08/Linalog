import { Plus } from 'lucide-react';
import { desfazerGarrafa, garrafasDoDia, META_GARRAFAS, ML_POR_GARRAFA, somarGarrafa } from '../../data/modelos';
import { useVersaoDados } from '../../data/useDados';
import { Cartao } from '../Cartao/Cartao';
import './ContadorAgua.css';

const litros = (ml: number) => (ml / 1000).toLocaleString('pt-BR');

export function ContadorAgua({ dia }: { dia: string }) {
  useVersaoDados();
  const total = garrafasDoDia(dia).length;
  const bateu = total >= META_GARRAFAS;

  return (
    <Cartao titulo="Água">
      <div className="agua">
        <p className="agua__marca" aria-live="polite">
          <strong>{litros(total * ML_POR_GARRAFA)} L</strong>
          <span>{bateu ? 'meta batida!' : `de ${litros(META_GARRAFAS * ML_POR_GARRAFA)} L`}</span>
        </p>
        <div className="agua__garrafas">
          {Array.from({ length: Math.max(META_GARRAFAS, total) }, (_, i) => {
            const cheia = i < total;
            return (
              <button
                key={i}
                type="button"
                className={`agua__garrafa ${cheia ? 'agua__garrafa--cheia' : ''}`}
                aria-label={cheia ? `Garrafa ${i + 1}, bebida. Tocar para desfazer uma` : `Garrafa ${i + 1}. Tocar para marcar`}
                onClick={() => (cheia ? desfazerGarrafa(dia) : void somarGarrafa(dia))}
              >
                <span className="agua__liquido" />
              </button>
            );
          })}
          {bateu && (
            <button type="button" className="agua__mais" aria-label="Mais uma garrafa" onClick={() => void somarGarrafa(dia)}>
              <Plus size={16} aria-hidden />
            </button>
          )}
        </div>
        <p className="agua__dica">{total === 0 ? 'Toque numa garrafa quando beber.' : `${total} de ${META_GARRAFAS} garrafas de ${ML_POR_GARRAFA} ml`}</p>
      </div>
    </Cartao>
  );
}
