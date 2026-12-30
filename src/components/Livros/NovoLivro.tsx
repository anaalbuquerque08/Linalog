import { Search } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { buscarLivros, type Achado } from '../../data/livrosBusca';
import { lerEstilo, variaveisDaJanela } from '../Jogos/estiloJanela';
import { Janela } from '../Jogos/Janela';
import { CapaLivro } from './CapaLivro';

/** Procura o livro na internet e mostra as capas para escolher. */
export function NovoLivro({ inicial, escolher, aoFechar }: { inicial: string; escolher: (livro: Achado) => void; aoFechar: () => void }) {
  const [termo, setTermo] = useState(inicial);
  const [procurado, setProcurado] = useState(inicial);
  const [achados, setAchados] = useState<Achado[]>();
  const [aviso, setAviso] = useState('');

  // Já abre procurando pelo nome do livro.
  useEffect(() => {
    let vale = true;
    setAchados(undefined);
    setAviso('');
    buscarLivros(procurado).then(
      (lista) => {
        if (!vale) return;
        const comCapa = lista.filter((a) => a.capa);
        setAchados(comCapa);
        if (!comCapa.length) setAviso('Não achei capa. Tente só o título, ou o título em inglês.');
      },
      (erro: Error) => vale && setAviso(erro.message),
    );
    return () => void (vale = false);
  }, [procurado]);

  const procurar = (e: FormEvent) => {
    e.preventDefault();
    if (termo.trim()) setProcurado(termo.trim());
  };

  return (
    <Janela titulo="Escolher a capa" aoFechar={aoFechar} estilo={variaveisDaJanela(lerEstilo())}>
      <div className="busca-capa">
        <form className="pesquisa__barra" onSubmit={procurar}>
          <Search size={19} aria-hidden />
          <input type="text" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Título, autor ou ISBN" aria-label="Título, autor ou ISBN" />
          <button type="submit">Procurar</button>
        </form>
        <p>Toque na capa que você quer. Os dados que estiverem vazios são preenchidos junto.</p>
        {aviso && <p role="status">{aviso}</p>}
        {!achados && !aviso && <p role="status">Procurando…</p>}
        <ul>
          {achados?.map((a, n) => (
            <li key={n}>
              <button type="button" onClick={() => escolher(a)} aria-label={`Usar a capa de ${a.titulo}`}>
                <CapaLivro livro={a} />
                <strong>{a.titulo}</strong>
                <small>{[a.autor, a.ano].filter(Boolean).join(' · ')}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Janela>
  );
}
