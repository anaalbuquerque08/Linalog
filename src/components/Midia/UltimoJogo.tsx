import { Clock, Gamepad2, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { capaDoJogo, capaReserva, conquistas, faixaDoJogo, type Conquistas } from '../../data/steam';
import { lerImagem } from '../../data/imagens';
import { chaveDoBanner } from '../Jogos/ArteTopo';
import { chaveDaCapa } from '../Jogos/CapaJogo';
import './UltimoJogo.css';

interface Props {
  appid: number;
  nome: string;
  minutos: number;
}

/** A arte do jogo ocupa o cartão, com horas e conquistas por cima. */
export function UltimoJogo({ appid, nome, minutos }: Props) {
  const [feitas, setFeitas] = useState<Conquistas>();
  const [tentativa, setTentativa] = useState(0);
  // A faixa em alta primeiro; a capa escolhida e as da loja ficam de reserva.
  const arte = [lerImagem(chaveDoBanner(String(appid))), faixaDoJogo(appid), lerImagem(chaveDaCapa(String(appid))), capaReserva(appid), capaDoJogo(appid)].filter(Boolean)[tentativa];

  useEffect(() => {
    let vale = true;
    setFeitas(undefined);
    setTentativa(0);
    conquistas(appid).then((c) => vale && setFeitas(c)).catch(() => {});
    return () => void (vale = false);
  }, [appid]);

  return (
    <section className="cartao ultimo-jogo">
      {arte ? <img src={arte} alt="" onError={() => setTentativa((n) => n + 1)} /> : <Gamepad2 className="ultimo-jogo__icone" size={48} aria-hidden />}
      <div className="ultimo-jogo__texto">
        <span className="ultimo-jogo__selo"><Gamepad2 size={18} aria-hidden /> Jogado por último</span>
        <h2>{nome}</h2>
        <p>
          <span><Clock size={14} aria-hidden /> {minutos < 60 ? `${minutos} min` : `${Math.round(minutos / 60).toLocaleString('pt-BR')} h`}</span>
          {feitas && feitas.total > 0 && <span><Trophy size={14} aria-hidden /> {feitas.feitas} de {feitas.total} conquistas</span>}
        </p>
        {feitas && feitas.total > 0 && <progress value={feitas.feitas} max={feitas.total} aria-label="Conquistas" />}
      </div>
    </section>
  );
}
