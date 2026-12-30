import { Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { listar, obter, salvar } from '../../data/armazem';
import { trocarTag, type Livro } from '../../data/livrosModelo';

export const lerTags = () => obter<{ lista: string[] }>('config', 'tagsLivros')?.lista ?? [];
const guardar = (lista: string[]) => void salvar('config', 'tagsLivros', { lista });

/** Renomeia (ou, sem `para`, apaga) a tag na lista e em todos os livros. */
export function mudarTag(de: string, para?: string) {
  guardar([...new Set(lerTags().flatMap((t) => (t !== de ? [t] : para ? [para] : [])))]);
  for (const { id, dados } of listar<Livro>('livros')) {
    if (dados.tags?.includes(de)) void salvar('livros', id, { ...dados, tags: trocarTag(dados.tags, de, para) });
  }
}

/** As tags de um livro: toca para marcar, escreve para criar. */
export function Tags({ marcadas, mudar }: { marcadas: string[]; mudar: (tags: string[]) => void }) {
  const [nova, setNova] = useState('');
  const todas = lerTags();

  const criar = (e: FormEvent) => {
    e.preventDefault();
    const nome = nova.trim().slice(0, 30);
    if (!nome) return;
    const tag = todas.find((t) => t.toLowerCase() === nome.toLowerCase()) ?? nome;
    if (!todas.includes(tag)) guardar([...todas, tag]);
    if (!marcadas.includes(tag)) mudar([...marcadas, tag]);
    setNova('');
  };

  return (
    <section className="livro__tags">
      <h3>Minhas tags</h3>
      {todas.length === 0 && <p>Crie a primeira para filtrar seus livros.</p>}
      {todas.length > 0 && (
        <div className="ficha__chips" role="group" aria-label="Minhas tags">
          {todas.map((t) => <button key={t} type="button" aria-pressed={marcadas.includes(t)} onClick={() => mudar(marcadas.includes(t) ? marcadas.filter((x) => x !== t) : [...marcadas, t])}># {t}</button>)}
        </div>
      )}
      <form onSubmit={criar}>
        <input type="text" maxLength={30} value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova tag…" aria-label="Nova tag" />
        <button type="submit" aria-label="Criar tag"><Plus size={18} aria-hidden /></button>
      </form>
    </section>
  );
}
