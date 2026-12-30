import { Image, Pencil, Trash2 } from 'lucide-react';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import '../Capa/Capa.css';
import './Arrumar.css';
import { EscolherCapa } from './EscolherCapa';
import { enderecoDaCapa, guardarGeneros, lerGeneros } from '../../data/generos';
import { apagarGenero, liberar, naOrdem, renomear } from '../../data/generosModelo';
import { imagemTmdb } from '../../data/tmdb';

export interface LinhaGenero {
  nome: string;
  detalhe: string;
  imagem?: string;
}

/** Os próprios quadros: arrastar (ou usar as setas do teclado) muda a ordem; o lápis renomeia e a lixeira apaga. */
export function OrganizarGeneros({ linhas }: { linhas: LinhaGenero[] }) {
  const { ordem, trocas, capas } = lerGeneros();
  const [trocandoCapa, setTrocandoCapa] = useState<string>();
  const [arrastando, setArrastando] = useState<string[]>();
  const nomes = arrastando ?? linhas.map((l) => l.nome);
  const [levado, setLevado] = useState<string>();
  const apagados = Object.keys(trocas).filter((n) => trocas[n] === null);

  // Os que não aparecem nesta lista guardam o lugar que tinham.
  const guardarOrdem = (nova: string[]) => guardarGeneros({ ordem: [...nova, ...ordem.filter((n) => !nova.includes(n))] });
  const mover = (lista: string[], nome: string, para: number) => {
    const nova = lista.filter((x) => x !== nome);
    nova.splice(para, 0, nome);
    return nova;
  };

  const arrastar = (nome: string) => (e: PointerEvent) => {
    e.preventDefault();
    let atual = nomes;
    const inicio = { x: e.clientX, y: e.clientY };
    setLevado(nome);
    const aoMover = (ev: globalThis.PointerEvent) => {
      // Perto da borda, a página rola junto.
      if (ev.clientY < 80) window.scrollBy(0, -12);
      if (ev.clientY > window.innerHeight - 80) window.scrollBy(0, 12);
      const alvo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-genero]')?.dataset.genero;
      if (!alvo || alvo === nome) return;
      atual = mover(atual, nome, atual.indexOf(alvo));
      setArrastando(atual);
    };
    const soltar = (ev: globalThis.PointerEvent) => {
      if (ev.type === 'pointerup' && Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) < 6) setTrocandoCapa(nome);
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      guardarOrdem(atual);
      setArrastando(undefined);
      setLevado(undefined);
    };
    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  };

  const teclar = (nome: string, n: number) => (e: KeyboardEvent) => {
    const passo = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    if (!passo || n + passo < 0 || n + passo >= nomes.length) return;
    e.preventDefault();
    guardarOrdem(mover(nomes, nome, n + passo));
  };

  const trocarNome = (de: string) => {
    const para = prompt('Novo nome do gênero', de)?.trim().slice(0, 30);
    if (!para || para === de) return;
    if (nomes.includes(para) && !confirm(`Já existe "${para}". Juntar os dois?`)) return;
    const { [de]: minha, ...outras } = capas;
    guardarGeneros({ trocas: renomear(trocas, de, para), ordem: naOrdem(nomes, ordem).map((n) => (n === de ? para : n)), capas: minha ? { [para]: minha, ...outras } : outras });
  };

  const apagar = (nome: string) => {
    if (confirm(`Apagar o gênero "${nome}"? As séries e os filmes continuam guardados.`)) guardarGeneros({ trocas: apagarGenero(trocas, nome) });
  };

  return (
    <>
      <p className="jogos__nota">Arraste um quadro para mudar de lugar, ou toque nele para escolher a capa. Renomear ou apagar vale para séries e filmes.</p>
      <ul className="capas arrumar-quadros">
        {nomes.map((nome, n) => {
          const linha = linhas.find((l) => l.nome === nome);
          const imagem = enderecoDaCapa(capas[nome]) ?? (linha?.imagem ? imagemTmdb(linha.imagem, 780) : undefined);
          return linha && (
            <li key={nome} data-genero={nome} className={nome === levado ? 'capa arrumar-quadro arrumar-quadro--levado' : 'capa arrumar-quadro'}>
              {imagem && <img src={imagem} alt="" draggable={false} />}
              <button type="button" className="arrumar-quadro__pega" onPointerDown={arrastar(nome)} onClick={(e) => e.detail === 0 && setTrocandoCapa(nome)} onKeyDown={teclar(nome, n)} aria-label={`Mover ${nome}`} />
              <span className="arrumar-quadro__acoes">
                <button type="button" onClick={() => setTrocandoCapa(nome)} aria-label={`Escolher a capa de ${nome}`} title="Escolher capa"><Image size={16} aria-hidden /></button>
                <button type="button" onClick={() => trocarNome(nome)} aria-label={`Renomear ${nome}`} title="Renomear"><Pencil size={16} aria-hidden /></button>
                <button type="button" onClick={() => apagar(nome)} aria-label={`Apagar ${nome}`} title="Apagar"><Trash2 size={16} aria-hidden /></button>
              </span>
              <span className="capa__texto">
                <strong>{nome}</strong>
                <span>{linha.detalhe}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {trocandoCapa && (
        <EscolherCapa genero={trocandoCapa} aoFechar={() => setTrocandoCapa(undefined)}
          escolher={(capa) => {
            const { [trocandoCapa]: _, ...outras } = lerGeneros().capas;
            guardarGeneros({ capas: capa ? { ...outras, [trocandoCapa]: capa } : outras });
          }} />
      )}
      {apagados.length > 0 && (
        <div className="ficha__chips" role="group" aria-label="Gêneros apagados">
          {apagados.map((n) => <button key={n} type="button" onClick={() => guardarGeneros({ trocas: liberar(trocas, n) })}>Trazer de volta: {n}</button>)}
        </div>
      )}
    </>
  );
}
