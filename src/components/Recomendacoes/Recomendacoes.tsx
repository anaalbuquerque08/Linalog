import { Bookmark, EyeOff, RefreshCw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { obter, salvar } from '../../data/armazem';
import { juntarSugestoes, type Fonte, type Sugestao } from '../../data/sugestoes';
import { CATEGORIAS_EXTRAS } from '../../data/seriesModelo';
import { descobrir, imagemTmdb, recomendadosDe } from '../../data/tmdb';
import { Carrossel } from '../Carrossel/Carrossel';
import './Recomendacoes.css';

/** De quantos títulos partem as sugestões. */
const FONTES = 20;
/** Quantas sugestões aparecem de cada vez. */
const LEVA = 12;

export function Recomendacoes({ tipo, minhas, querer, genero, de }: {
  tipo: 'serie' | 'filme';
  /** Os títulos vistos, já na ordem de quem mais importa. */
  minhas: { id: string; nome: string; peso: number }[];
  /** Guarda em "Quero ver". */
  querer: (id: number) => Promise<void>;
  /** Só recomendações deste gênero. */
  genero?: string;
  /** Os ids de onde partir quando há gênero; o resto continua servindo para não repetir. */
  de?: Set<string>;
}) {
  const [fontes, setFontes] = useState<Fonte[]>();
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState<number>();
  const [leva, setLeva] = useState(0);
  const chave = `recusadas-${tipo}`;
  const recusadas = obter<{ ids: string[] }>('config', chave)?.ids ?? [];
  // GL, BL, LGBT e Terror saem direto do tema no TMDB; os outros, do que se parece com os seus.
  const especial = genero && CATEGORIAS_EXTRAS.includes(genero) ? genero : undefined;
  const escolhidas = especial ? [] : minhas.filter((m) => m.peso > 0.1 && (!de || de.has(m.id))).sort((a, b) => b.peso - a.peso).slice(0, FONTES);
  const assinatura = escolhidas.map((m) => m.id).join();

  useEffect(() => {
    let vale = true;
    const pedidos = especial
      ? [descobrir(tipo, especial).then((parecidos) => ({ nome: especial, peso: 1, parecidos }))]
      : escolhidas.map(async (m) => ({ nome: m.nome, peso: m.peso, parecidos: await recomendadosDe(tipo, Number(m.id)) }));
    if (!pedidos.length) return;
    void Promise.allSettled(pedidos).then((tudo) => {
      if (!vale) return;
      const boas = tudo.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      setFontes(boas);
      const erro = tudo.find((r) => r.status === 'rejected');
      setAviso(boas.length || !erro ? '' : String((erro.reason as Error).message) === 'Pedido desconhecido.'
        ? 'Para receber recomendações, publique o código novo da ponte "tmdb" no Supabase.' : (erro.reason as Error).message);
    });
    return () => void (vale = false);
  }, [tipo, especial, assinatura]);

  // O que já está nas listas, ou foi recusado, não volta.
  const sugestoes: Sugestao[] = juntarSugestoes(fontes ?? [], new Set([...minhas.map((m) => m.id), ...recusadas]), 400);
  const levas = Math.max(1, Math.ceil(sugestoes.length / LEVA));
  const daVez = sugestoes.slice((leva % levas) * LEVA, (leva % levas) * LEVA + LEVA);

  return (
    <section className="jogos__secao">
      <div className="listas__topo">
        <h2><Sparkles size={18} aria-hidden /> {genero ? `Recomendados de ${genero}` : 'Recomendados para você'}</h2>
        {levas > 1 && <button type="button" className="recomendados__outras" onClick={() => setLeva((n) => n + 1)}><RefreshCw size={16} aria-hidden /> Outras</button>}
      </div>
      {!escolhidas.length && !especial && <p className="jogos__nota">Marque o que você já viu para receber recomendações.</p>}
      {aviso && <p className="jogos__nota" role="status">{aviso}</p>}
      {(escolhidas.length > 0 || especial) && !fontes && !aviso && <p className="jogos__nota">Procurando o que combina com você…</p>}
      {sugestoes.length > 0 && (
        <Carrossel key={leva} total={daVez.length} porVez={6} className="recomendados">
          {daVez.map((s) => (
            <li key={s.id}>
              <span className="recomendados__capa">{s.capa && <img src={imagemTmdb(s.capa, 342)} alt="" loading="lazy" decoding="async" />}</span>
              <strong>{s.nome}</strong>
              <small>{[s.ano, especial ? undefined : `porque você viu ${s.porCausaDe}`].filter(Boolean).join(' · ')}</small>
              <span className="recomendados__botoes">
                <button type="button" disabled={guardando === s.id} onClick={() => {
                  setGuardando(s.id);
                  querer(s.id).catch((e: Error) => setAviso(e.message)).finally(() => setGuardando(undefined));
                }}><Bookmark size={15} aria-hidden /> Quero ver</button>
                <button type="button" aria-label={`Não tenho interesse em ${s.nome}`} title="Não tenho interesse" onClick={() => void salvar('config', chave, { ids: [...recusadas, String(s.id)] })}>
                  <EyeOff size={15} aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </Carrossel>
      )}
    </section>
  );
}
