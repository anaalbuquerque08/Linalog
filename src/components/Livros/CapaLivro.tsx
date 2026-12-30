import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { capaDoLivro, foiRelido, SITUACOES_LIVRO, type Livro } from '../../data/livrosModelo';

/** A capa; sem imagem (ou se ela não carregar), o nome do livro. */
export function CapaLivro({ livro }: { livro: Pick<Livro, 'titulo' | 'capa' | 'isbn'> & Partial<Pick<Livro, 'situacao' | 'lidas'>> }) {
  const endereco = capaDoLivro(livro);
  const [falhou, setFalhou] = useState<string>();
  // Vermelho para o que está sendo relido ou já foi lido mais de uma vez.
  const relido = livro.situacao === 'lido' && foiRelido({ situacao: 'lido', lidas: livro.lidas ?? [] });
  const marca = relido ? 'relendo' : livro.situacao;
  return (
    <span className="livro__capa">
      {marca && marca !== 'nenhum' && <i className={`livro__tag livro__tag--${marca}`} title={relido ? 'Relido' : SITUACOES_LIVRO[marca]} />}
      {endereco && endereco !== falhou
        ? <img src={endereco} alt="" loading="lazy" decoding="async" onError={() => setFalhou(endereco)} />
        : <span><BookOpen size={20} aria-hidden />{livro.titulo}</span>}
    </span>
  );
}
