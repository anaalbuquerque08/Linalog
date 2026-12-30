import { Check, Gamepad2, Plus, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { obter, salvar } from '../../data/armazem';
import { appidDe, type Item, type Marca } from '../../data/jogosModelo';
import { buscarJogos, capaReserva, conquistas, lojaDoJogo, steamId, type Achado } from '../../data/steam';
import { enderecoDaCapa } from './CapaJogo';

const PROCURANDO = 'Procurando…';

/** Para comparar nomes sem ligar para maiúsculas nem acentos. */
const simples = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface Props {
  /** Jogos que a pessoa já tem, para abrir em vez de adicionar de novo. */
  itens: Item[];
  lista?: string;
  abrir: (id: string) => void;
  /** Para jogos que não estão na Steam. */
  aMao: (nome: string) => void;
}

/** Procura um jogo pelo nome, ID ou link e adiciona com um toque. */
export function BarraBusca({ itens, lista, abrir, aMao }: Props) {
  const [busca, setBusca] = useState('');
  const [achados, setAchados] = useState<Achado[]>([]);
  const [aviso, setAviso] = useState('');
  const termo = busca.trim();
  // O que já é dela e a Steam não trouxe, como os jogos adicionados à mão.
  const meus = termo.length < 2 ? [] : itens
    .filter((i) => !i.oculto && simples(i.nome).includes(simples(termo)) && !achados.some((j) => j.appid === i.appid))
    .slice(0, 4);

  // Espera a pessoa parar de digitar antes de perguntar à Steam.
  useEffect(() => {
    setAchados([]);
    setAviso('');
    if (!steamId() || termo.length < 2) return;
    let vale = true;
    const espera = setTimeout(async () => {
      setAviso(PROCURANDO);
      try {
        const appid = appidDe(termo);
        const lista = appid ? [{ appid, nome: (await lojaDoJogo(appid)).nome ?? '' }].filter((j) => j.nome) : await buscarJogos(termo);
        if (!vale) return;
        setAchados(lista.slice(0, 6));
        setAviso(lista.length ? '' : 'Nada encontrado na Steam.');
      } catch (e) {
        if (!vale) return;
        const texto = (e as Error).message;
        setAviso(texto === 'Pedido desconhecido.' || texto === 'Conta da Steam inválida.'
          ? 'Para pesquisar, publique o código novo da ponte no Supabase.'
          : texto);
      }
    }, 400);
    return () => {
      vale = false;
      clearTimeout(espera);
    };
  }, [termo]);

  const escolher = (id: string) => {
    setBusca('');
    abrir(id);
  };

  const adicionar = async ({ appid, nome }: Achado) => {
    setAviso('Adicionando…');
    // A data da última conquista é a melhor pista de quando a pessoa jogou um emprestado.
    const ultima = (await conquistas(appid).catch(() => undefined))?.ultima ?? 0;
    const anterior = obter<Marca>('jogos', String(appid));
    await salvar('jogos', String(appid), {
      ...anterior,
      emprestado: { nome, minutos: anterior?.emprestado?.minutos ?? 0, visto: Math.max(anterior?.emprestado?.visto ?? 0, ultima) },
      oculto: false,
      listas: lista ? [...new Set([...(anterior?.listas ?? []), lista])] : anterior?.listas,
    });
    escolher(String(appid));
  };

  return (
    <div className="pesquisa" onKeyDown={(e) => e.key === 'Escape' && setBusca('')}>
      <div className="pesquisa__barra">
        <Search size={19} aria-hidden />
        <input type="text" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Qual jogo você quer adicionar?"
          aria-label="Pesquisar um jogo para adicionar" autoComplete="off" />
        {busca && <button type="button" onClick={() => setBusca('')} aria-label="Limpar a pesquisa"><X size={16} aria-hidden /></button>}
      </div>
      {termo.length >= 2 && (
        <div className="pesquisa__painel">
          {aviso === PROCURANDO ? (
            <div className="pesquisa__espera" role="status" aria-label={PROCURANDO}><i /><i /><i /></div>
          ) : (
            aviso && <p className="pesquisa__aviso" role="status">{aviso}</p>
          )}
          {meus.length + achados.length > 0 && (
            <ul className="achados">
              {meus.map((i) => {
                const capa = enderecoDaCapa(i);
                return (
                  <li key={i.id}>
                    <button type="button" onClick={() => escolher(i.id)} aria-label={`Abrir ${i.nome}`}>
                      {capa ? <img src={capa} alt="" loading="lazy" /> : <i className="achados__semcapa"><Gamepad2 size={20} aria-hidden /></i>}
                      <span>
                        <strong>{i.nome}</strong>
                        <small><Check size={12} aria-hidden /> Na sua biblioteca</small>
                      </span>
                      <b aria-hidden>Abrir</b>
                    </button>
                  </li>
                );
              })}
              {achados.map((j) => {
                const meu = itens.find((i) => i.appid === j.appid && !i.oculto);
                return (
                  <li key={j.appid}>
                    <button type="button" onClick={() => (meu ? escolher(meu.id) : void adicionar(j))}
                      aria-label={`${meu ? 'Abrir' : 'Adicionar'} ${j.nome}`}>
                      <img src={j.imagem ?? capaReserva(j.appid)} alt="" loading="lazy" />
                      <span>
                        <strong>{j.nome}</strong>
                        {meu && <small><Check size={12} aria-hidden /> Na sua biblioteca</small>}
                      </span>
                      <b aria-hidden>{meu ? 'Abrir' : <Plus size={18} />}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button type="button" className="pesquisa__fora" onClick={() => { aMao(termo); setBusca(''); }}>
            Não é da Steam? <strong>Adicionar “{termo}” à mão</strong>
          </button>
        </div>
      )}
    </div>
  );
}
