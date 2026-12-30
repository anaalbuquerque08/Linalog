import { Bell, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listar, obter, salvar } from '../../data/armazem';
import { ajustarDatas, trazerDatas, trazerReprises } from './datas';
import { atualizarSerie, faltamDe, marcarEpisodios, novidadesDe, ondeVer, type Serie } from '../../data/seriesModelo';
import { detalhesDaSerie, imagemTmdb } from '../../data/tmdb';
import { useVersaoDados } from '../../data/useDados';
import { Carrossel } from '../Carrossel/Carrossel';
import { mudar } from './FichaSerie';
import './Series.css';

const HORA = 3_600_000;
let atualizando = false;

/** Notificação do aparelho, se a pessoa permitiu. Só funciona com o app aberto. */
async function notificar(titulo: string, texto: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opcoes = { body: texto, tag: titulo };
  // No celular só o service worker pode mostrar.
  const servico = await navigator.serviceWorker?.getRegistration();
  if (servico) await servico.showNotification(titulo, opcoes);
  else new Notification(titulo, opcoes);
}

/** Pergunta ao TMDB o que mudou: episódios novos, datas, plataforma e gênero. */
export function useAtualizarSeries() {
  const [aviso, setAviso] = useState('');
  useEffect(() => {
    if (atualizando) return;
    atualizando = true;
    void (async () => {
      setAviso('');
      await ajustarDatas();
      const falta = await trazerDatas(setAviso);
      if (falta) return setAviso(falta);
      await trazerReprises();
      const agora = Date.now();
      // As que estão no ar, duas vezes por dia; as encerradas, uma vez por semana.
      const vencidas = listar<Serie>('series')
        .filter(({ dados: s }) => !s.temas || !s.plataformas || (s.situacao !== 'parei' && agora - (s.atualizada ?? 0) > (s.encerrada ? 168 : 12) * HORA))
        .map((m) => m.id);
      for (let de = 0; de < vencidas.length; de += 4) {
        setAviso(`Atualizando suas séries: ${de} de ${vencidas.length}…`);
        const antiga = await Promise.all(vencidas.slice(de, de + 4).map(async (id) => {
          try {
            const d = await detalhesDaSerie(Number(id));
            const atual = obter<Serie>('series', id);
            if (!atual) return false;
            const nova = atualizarSerie(atual, d, Date.now());
            await salvar('series', id, nova);
            if (nova.situacao === 'assistindo' && atual.situacao !== 'assistindo') {
              const n = faltamDe(nova);
              void notificar(nova.nome, [`${n} ${n === 1 ? 'episódio novo' : 'episódios novos'}`, ondeVer(nova)].filter(Boolean).join(' · '));
            }
            return !d.temas || !d.plataformas;
          } catch {
            return false; // tenta de novo na próxima visita
          }
        }));
        if (antiga.includes(true)) return setAviso('Para ver gêneros, datas e plataformas, publique o código novo da ponte "tmdb" no Supabase.');
      }
      setAviso('');
    })().finally(() => (atualizando = false));
  }, []);
  return aviso;
}

export function quando(data: string) {
  const dias = Math.round((Date.parse(data) - Date.parse(new Date().toLocaleDateString('sv'))) / (24 * HORA));
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  return new Date(`${data}T12:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

/** O que saiu e ainda não foi visto, e o que vem aí. No Hoje, só das séries em "Assistindo". */
function novidades(soAssistindo?: boolean) {
  const series = listar<Serie>('series').filter((m) => !soAssistindo || m.dados.situacao === 'assistindo');
  return novidadesDe(series, new Date().toLocaleDateString('sv'));
}

export const temNovidades = (soAssistindo?: boolean) => {
  const { sairam, vemAi } = novidades(soAssistindo);
  return sairam.length + vemAi.length > 0;
};

/** Um cartaz por vez, passando: primeiro o que já saiu, depois o que vem aí. */
export function Cartazes({ abrir }: { abrir: (id: string) => void }) {
  useVersaoDados();
  const [permissao, setPermissao] = useState('Notification' in window ? Notification.permission : 'denied');
  const { sairam, vemAi } = novidades();
  const itens = [...sairam.slice(0, 8).map((n) => ({ ...n, saiu: true })), ...vemAi.slice(0, 6).map((n) => ({ ...n, saiu: false }))];

  return (
    <section className="jogos__secao series__novidades">
      <h2>Novidades</h2>
      <Carrossel total={itens.length} porVez={1} className="cartazes" passa>
        {itens.map(({ id, serie, episodio, saiu }) => (
          <li key={`${id}-${saiu}`} className="cartaz">
            <button type="button" className="cartaz__abrir" onClick={() => abrir(id)}>
              {(serie.fundo ?? serie.capa) && <img src={imagemTmdb(serie.fundo ?? serie.capa, 780)} alt="" loading="lazy" />}
              <b>{saiu ? 'Já saiu' : 'Vem aí'}</b>
              <span>
                <strong>{serie.nome}</strong>
                <small>{[`T${episodio.temporada} E${episodio.numero}`, quando(episodio.data), ondeVer(serie)].filter(Boolean).join(' · ')}</small>
              </span>
            </button>
            {saiu && (
              <button type="button" className="cartaz__ok" aria-label={`Já assisti ${serie.nome}, T${episodio.temporada} E${episodio.numero}`} title="Já assisti"
                onClick={() => mudar(id, (s) => marcarEpisodios(s, episodio.temporada, [episodio.numero], true))}>
                <Check size={20} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </Carrossel>
      {permissao === 'default' && (
        <button type="button" className="novidades__avisar" onClick={() => void Notification.requestPermission().then(setPermissao)}>
          <Bell size={15} aria-hidden /> Me avisar neste aparelho
        </button>
      )}
    </section>
  );
}
