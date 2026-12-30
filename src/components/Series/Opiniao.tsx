import { Star } from 'lucide-react';
import { DESTAQUES, ESCOLHAS, RECOMENDA, SENTIMENTOS, type Opiniao as Respostas, type Serie } from '../../data/seriesModelo';

const PERGUNTAS = [
  { chave: 'personagem', pergunta: 'Personagem favorito', exemplo: 'Quem ganhou seu coração?' },
  { chave: 'casal', pergunta: 'Casal ou dupla favorita', exemplo: 'Por quem você torceu?' },
] as const;

type Avaliavel = Pick<Serie, 'opiniao' | 'nota' | 'resenha'>;

/** Nota, perguntas e resenha: cada uma no seu cartão. Serve a séries e filmes. */
export function Opiniao<T extends Avaliavel>({ dados, mudar, escolhas = ESCOLHAS, obra = 'ela', sobre = 'a série' }: {
  dados: T;
  mudar: (como: (a: T) => T) => void;
  escolhas?: readonly { chave: 'final' | 'ritmo' | 'deNovo'; pergunta: string; opcoes: readonly string[] }[];
  /** Como chamar nas perguntas: "ela", a série; "ele", o filme. */
  obra?: string;
  sobre?: string;
}) {
  const o: Respostas = dados.opiniao ?? {};
  const responder = (mudanca: (o: Respostas) => Respostas) => mudar((a) => ({ ...a, opiniao: { ...a.opiniao, ...mudanca(a.opiniao ?? {}) } }));
  return (
    <div className="opiniao">
      <section>
        <h3>Sua nota</h3>
        <div className="ficha__estrelas" role="group" aria-label="Minha nota">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} de 5`} aria-pressed={dados.nota === n} onClick={() => mudar((a) => ({ ...a, nota: a.nota === n ? undefined : n }))}>
              <Star size={32} strokeWidth={1.5} fill={n <= (dados.nota ?? 0) ? 'currentColor' : 'none'} aria-hidden />
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>Você recomenda?</h3>
        <div className="opiniao__opcoes" role="group" aria-label="Você recomenda?">
          {RECOMENDA.map((r) => (
            <button key={r.valor} type="button" aria-pressed={o.recomenda === r.valor} onClick={() => responder((a) => ({ recomenda: a.recomenda === r.valor ? undefined : r.valor }))}>{r.rotulo}</button>
          ))}
        </div>
      </section>

      <section>
        <h3>O que {obra} te fez sentir?</h3>
        <div className="opiniao__opcoes" role="group" aria-label="Sentimentos">
          {SENTIMENTOS.map((s) => (
            <button key={s} type="button" aria-pressed={o.sentimentos?.includes(s) ?? false}
              onClick={() => responder((a) => ({ sentimentos: a.sentimentos?.includes(s) ? a.sentimentos.filter((x) => x !== s) : [...(a.sentimentos ?? []), s] }))}>{s}</button>
          ))}
        </div>
      </section>

      <section>
        <h3>O que {obra} tem de melhor?</h3>
        <div className="opiniao__opcoes" role="group" aria-label="O que tem de melhor">
          {DESTAQUES.map((d) => (
            <button key={d} type="button" aria-pressed={o.destaques?.includes(d) ?? false}
              onClick={() => responder((a) => ({ destaques: a.destaques?.includes(d) ? a.destaques.filter((x) => x !== d) : [...(a.destaques ?? []), d] }))}>{d}</button>
          ))}
        </div>
      </section>

      {escolhas.map((p) => (
        <section key={p.chave}>
          <h3>{p.pergunta}</h3>
          <div className="opiniao__opcoes" role="group" aria-label={p.pergunta}>
            {p.opcoes.map((op) => (
              <button key={op} type="button" aria-pressed={o[p.chave] === op} onClick={() => responder((a) => ({ [p.chave]: a[p.chave] === op ? undefined : op }))}>{op}</button>
            ))}
          </div>
        </section>
      ))}

      {PERGUNTAS.map((p) => (
        <label key={p.chave}>
          <h3>{p.pergunta}</h3>
          <input type="text" maxLength={200} placeholder={p.exemplo} defaultValue={o[p.chave] ?? ''} onChange={(e) => responder(() => ({ [p.chave]: e.target.value }))} />
        </label>
      ))}

      <label>
        <h3>Minha resenha</h3>
        <textarea rows={5} maxLength={5000} placeholder={`Escreva o que quiser sobre ${sobre}…`} defaultValue={dados.resenha ?? ''}
          onChange={(e) => mudar((a) => ({ ...a, resenha: e.target.value }))} />
      </label>
    </div>
  );
}
