import { useCallback, useEffect, useState } from 'react';
import { ajustarEventos, type Ajustes } from '../../data/agendaAjustes';
import { eventosDasFinancas } from '../../data/agendaFinancas';
import { obter } from '../../data/armazem';
import { useVersaoDados } from '../../data/useDados';
import { algumaContaEmDia, eventosEntre, eventosGuardados, type Evento } from '../../data/google';

/** Eventos de um intervalo: mostra o que está no aparelho e atualiza se o acesso estiver valendo. */
export function useEventos(de: Date, ate: Date) {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const inicio = de.getTime();
  const fim = ate.getTime();

  const carregar = useCallback((forcar = false) => {
    setErro('');
    setEventos(eventosGuardados(new Date(inicio), new Date(fim)) ?? []);
    if (!algumaContaEmDia()) return () => {};
    let vale = true;
    setBuscando(true);
    eventosEntre(new Date(inicio), new Date(fim), forcar)
      .then((e) => vale && setEventos(e), (e: Error) => {
        if (!vale) return;
        setErro(e.message);
        setEventos(eventosGuardados(new Date(inicio), new Date(fim)) ?? []);
      })
      .finally(() => vale && setBuscando(false));
    return () => void (vale = false);
  }, [inicio, fim]);

  useEffect(() => carregar(), [carregar]);

  // As datas das finanças entram junto, com ou sem o Google.
  useVersaoDados();
  const ajustes = obter<Ajustes>('config', 'agendaAjustes') ?? {};
  const juntos = ajustarEventos([...eventos, ...eventosDasFinancas(new Date(inicio), new Date(fim))], ajustes).sort((a, b) => a.dias[0].localeCompare(b.dias[0]) || a.inicio.localeCompare(b.inicio));

  return { eventos: juntos, erro, buscando, atualizar: () => void carregar(true) };
}
