// A Amazon não dá acesso à biblioteca do Kindle: a lista entra por arquivo ou colada aqui.
import { FileUp } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { listar, salvar } from '../../data/armazem';
import { juntarKindle, livrosDoKindle, type Livro } from '../../data/livrosModelo';
import { dataLocal } from '../../data/modelos';

export function ImportarKindle() {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState('');

  const importar = async (conteudo: string) => {
    const lidos = livrosDoKindle(conteudo, dataLocal());
    if (!lidos.length) return setAviso('Não achei nenhum livro. Cole um título por linha.');
    const { criar, marcar } = juntarKindle(listar<Livro>('livros'), lidos);
    for (const m of marcar) await salvar('livros', m.id, m.dados);
    for (const l of criar) await salvar('livros', crypto.randomUUID(), { ...l, mexida: Date.now() });
    setTexto('');
    setAviso(`${criar.length} novos, ${marcar.length} que já estavam no app marcados como Kindle.`);
  };

  const arquivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const escolhido = e.target.files?.[0];
    e.target.value = '';
    if (escolhido) await importar(await escolhido.text()).catch(() => setAviso('Não consegui ler esse arquivo.'));
  };

  return (
    <div className="kindle">
      <button type="button" className="kindle__botao" aria-expanded={aberto} onClick={() => setAberto(!aberto)}><FileUp size={16} aria-hidden /> Trazer do Kindle</button>
      {aberto && (
        <div className="kindle__caixa">
          <p>A Amazon não deixa o app acessar o seu Kindle direto. Dá para trazer assim:</p>
          <ul>
            <li>cole os títulos aqui, um por linha (“Título - Autor”);</li>
            <li>ou envie o arquivo <b>My Clippings.txt</b> do aparelho (só os livros que você grifou);</li>
            <li>ou, se os livros estão no <b>Calibre</b>: selecione todos, clique na setinha de “Converter livros” › “Criar um catálogo”, escolha o formato CSV e envie o arquivo aqui.</li>
          </ul>
          <textarea value={texto} rows={6} placeholder={'Verity - Colleen Hoover\nA hora da estrela - Clarice Lispector'} aria-label="Lista de livros do Kindle" onChange={(e) => setTexto(e.target.value)} />
          <div className="kindle__acoes">
            <button type="button" className="kindle__botao" disabled={!texto.trim()} onClick={() => void importar(texto)}>Adicionar lista</button>
            <label className="kindle__botao">Enviar arquivo<input type="file" accept=".txt,.csv,text/plain,text/csv" hidden onChange={(e) => void arquivo(e)} /></label>
          </div>
        </div>
      )}
      {aviso && <p role="status">{aviso}</p>}
    </div>
  );
}
