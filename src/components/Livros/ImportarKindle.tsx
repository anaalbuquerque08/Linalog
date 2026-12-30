// Traz do Calibre, uma vez só, as capas e as etiquetas; depois o botão some.
import { useState, type ChangeEvent } from 'react';
import { listar, obter, salvar } from '../../data/armazem';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { acharPorTitulo, generosComCalibre, paginasDoCalibre, quemRecebeCapa, tituloDoOpf, type Livro } from '../../data/livrosModelo';
import { dataLocal } from '../../data/modelos';

export function ImportarKindle() {
  const [aviso, setAviso] = useState('');

  /** Cada livro do Calibre tem uma pasta com "cover.jpg" e "metadata.opf": as capas e as etiquetas saem de lá. */
  const capas = async (e: ChangeEvent<HTMLInputElement>) => {
    const pastas = new Map<string, { capa?: File; opf?: File }>();
    for (const f of e.target.files ?? []) {
      const pasta = f.webkitRelativePath.slice(0, -f.name.length);
      if (f.name === 'cover.jpg') pastas.set(pasta, { ...pastas.get(pasta), capa: f });
      if (f.name === 'metadata.opf') pastas.set(pasta, { ...pastas.get(pasta), opf: f });
    }
    e.target.value = '';
    const completas = [...pastas.values()].filter((p) => p.capa && p.opf);
    if (!completas.length) return setAviso('Não achei capas aí. Escolha a pasta “Biblioteca do calibre”.');
    let postas = 0;
    let marcados = 0;
    for (const [n, { capa, opf }] of completas.entries()) {
      setAviso(`Lendo o Calibre… ${n + 1} de ${completas.length}`);
      const texto = await opf!.text();
      const titulo = tituloDoOpf(texto);
      if (!titulo) continue;
      const livros = listar<Livro>('livros');
      const dono = acharPorTitulo(livros, titulo);
      if (!dono) continue;
      const generos = generosComCalibre(dono.dados.generos, texto);
      const mudanca: Partial<Livro> = {};
      if (generos.join() !== (dono.dados.generos ?? []).join()) mudanca.generos = generos;
      const paginas = !dono.dados.paginas && paginasDoCalibre(texto);
      if (paginas) mudanca.paginas = paginas;
      if (quemRecebeCapa(livros, titulo)?.id === dono.id) {
        try {
          mudanca.capa = await paraDataUrl(await comprimirImagem(capa!, 360));
          postas++;
        } catch { /* capa estragada: segue para a próxima */ }
      }
      if (mudanca.generos) marcados++;
      if (Object.keys(mudanca).length) await salvar('livros', dono.id, { ...dono.dados, ...mudanca });
    }
    await salvar('config', 'calibreTrazido', { quando: dataLocal() });
    setAviso(`Coloquei ${postas} ${postas === 1 ? 'capa' : 'capas'} e etiquetas em ${marcados} ${marcados === 1 ? 'livro' : 'livros'}.`);
  };

  const feito = Boolean(obter('config', 'calibreTrazido'));
  if (feito && !aviso) return null;
  return (
    <div className="kindle">
      {!feito && <label className="kindle__botao">Pegar capas, etiquetas e páginas do Calibre<input type="file" hidden {...{ webkitdirectory: '' }} onChange={(e) => void capas(e)} /></label>}
      {aviso && <p role="status">{aviso}</p>}
    </div>
  );
}
