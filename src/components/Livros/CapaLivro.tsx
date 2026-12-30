import { BookOpen, Tablet } from 'lucide-react';
import { useState } from 'react';
import { capaDoLivro, foiRelido, SITUACOES_LIVRO, type Livro } from '../../data/livrosModelo';

/** A capa; sem imagem (ou se ela não carregar), o nome do livro. */
export function CapaLivro({ livro }: { livro: Pick<Livro, 'titulo' | 'capa' | 'isbn'> & Partial<Pick<Livro, 'situacao' | 'lidas' | 'tenho' | 'formatos'>> }) {
  const endereco = capaDoLivro(livro);
  const [falhou, setFalhou] = useState<string>();
  // Vermelho para o que está sendo relido ou já foi lido mais de uma vez.
  const relido = livro.situacao === 'lido' && foiRelido({ situacao: 'lido', lidas: livro.lidas ?? [] });
  const marca = relido ? 'relendo' : livro.situacao;
  const soKindle = !livro.tenho && livro.formatos?.includes('Kindle');
  return (
    <span className="livro__capa">
      {marca && marca !== 'nenhum' && <i className={`livro__tag livro__tag--${marca}`} title={relido ? 'Relido' : SITUACOES_LIVRO[marca]} />}
      {soKindle && <i className="livro__kindle" title="Só no Kindle" role="img" aria-label="Só no Kindle"><Tablet size={11} aria-hidden /></i>}
      {endereco && endereco !== falhou
        ? <img src={endereco} alt="" loading="lazy" decoding="async" onError={() => setFalhou(endereco)} />
        : <span><BookOpen size={20} aria-hidden />{livro.titulo}</span>}
    </span>
  );
}
