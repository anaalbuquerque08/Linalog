import { Pencil, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { comAtualizacoes, porcentoDe, comecouEm, HUMORES, type Atualizacao, type Livro } from '../../data/livrosModelo';
import { Postagem } from './Postagem';

const hoje = () => new Date().toLocaleDateString('sv');
const vazio = () => ({ id: '', data: hoje(), numero: '', humor: '', texto: '' });

/** "Estou em 25%, e estou achando isso": várias por livro, separadas da resenha. */
export function Atualizacoes({ livro, mudar }: { livro: Livro; mudar: (m: Partial<Livro>) => void }) {
  const [rascunho, setRascunho] = useState(vazio);
  const [emPorcento, setEmPorcento] = useState(!livro.paginas);
  const lista = livro.atualizacoes ?? [];
  const porPagina = Boolean(livro.paginas) && !emPorcento;
  // A barra acompanha o número enquanto a pessoa digita.
  const digitado = Math.max(0, Number(rascunho.numero) || 0);
  const previa = rascunho.numero === '' ? porcentoDe(livro) : Math.min(100, Math.round(porPagina ? (digitado / livro.paginas!) * 100 : digitado));

  const postar = (e: FormEvent) => {
    e.preventDefault();
    const n = Math.max(0, Number(rascunho.numero) || 0);
    const pagina = porPagina ? Math.min(n, livro.paginas!) : undefined;
    const nova: Atualizacao = {
      id: rascunho.id || crypto.randomUUID(),
      data: rascunho.data || hoje(),
      porcento: pagina === undefined ? Math.min(100, Math.round(n)) : Math.round((pagina / livro.paginas!) * 100),
      ...(pagina !== undefined && { pagina }),
      ...(rascunho.humor && { humor: rascunho.humor }),
      ...(rascunho.texto.trim() && { texto: rascunho.texto.trim() }),
    };
    mudar({
      ...comAtualizacoes(livro, [nova, ...lista.filter((a) => a.id !== nova.id)]),
      // A primeira atualização é o dia em que começou.
      ...(!comecouEm(livro) && { inicioEm: nova.data }),
      // Postar uma atualização é sinal de que começou a ler.
      ...(['quero', 'nenhum', 'abandonado'].includes(livro.situacao) && { situacao: 'lendo' as const }),
    });
    setRascunho(vazio());
  };

  /** Anota onde está sem data e sem virar postagem. */
  const soGuardar = () => {
    const n = Math.max(0, Number(rascunho.numero) || 0);
    mudar({
      paginaAtual: porPagina ? Math.min(n, livro.paginas!) : livro.paginas ? Math.round((Math.min(n, 100) / 100) * livro.paginas) : undefined,
      porcento: porPagina ? undefined : Math.min(100, Math.round(n)),
      paradoEm: undefined,
      ...(['quero', 'nenhum', 'abandonado'].includes(livro.situacao) && { situacao: 'lendo' as const }),
    });
    setRascunho(vazio());
  };

  const trocar = (porcento: boolean) => {
    setEmPorcento(porcento);
    setRascunho({ ...rascunho, numero: '' });
  };

  const editar = (a: Atualizacao) => {
    setEmPorcento(a.pagina === undefined);
    setRascunho({ id: a.id, data: a.data, numero: String(a.pagina ?? a.porcento), humor: a.humor ?? '', texto: a.texto ?? '' });
  };

  return (
    <section className="atualizacoes">
      <form className="compor" onSubmit={postar}>
        <div className="compor__onde">
          <label>
            <span>{porPagina ? 'Estou na página' : 'Já li'}</span>
            <span className="compor__numero">
              <input type="number" required min={0} max={porPagina ? livro.paginas : 100} placeholder={String(porPagina ? livro.paginaAtual ?? 0 : porcentoDe(livro))} value={rascunho.numero} onChange={(e) => setRascunho({ ...rascunho, numero: e.target.value })} />
              <em>{porPagina ? `de ${livro.paginas}` : '%'}</em>
            </span>
          </label>
          <strong>{previa}%</strong>
          <progress value={previa} max={100} aria-hidden />
        </div>
        <textarea rows={2} maxLength={280} placeholder="Quer comentar alguma coisa? (opcional)" aria-label="Comentário" value={rascunho.texto} onChange={(e) => setRascunho({ ...rascunho, texto: e.target.value })} />
        <div className="compor__humor" role="group" aria-label="Meu humor">
          {HUMORES.map((h) => <button key={h} type="button" aria-pressed={rascunho.humor === h} onClick={() => setRascunho({ ...rascunho, humor: rascunho.humor === h ? '' : h })}>{h}</button>)}
        </div>
        <div className="compor__pe">
          <input type="date" aria-label="Data" value={rascunho.data} onChange={(e) => setRascunho({ ...rascunho, data: e.target.value })} />
          {livro.paginas && <button type="button" className="compor__link" onClick={() => trocar(porPagina)}>{porPagina ? 'Anotar em %' : 'Anotar em página'}</button>}
          {rascunho.id && <button type="button" className="compor__link" onClick={() => setRascunho(vazio())}>Cancelar</button>}
          {!rascunho.id && <button type="button" className="compor__link" disabled={rascunho.numero === ''} title="Atualiza o quanto você leu, sem data e sem postagem" onClick={soGuardar}>Só guardar, sem postar</button>}
          <button type="submit" className="compor__postar">{rascunho.id ? 'Salvar' : 'Postar'}</button>
        </div>
      </form>
      <ul className="resenhas">
        {lista.map((a) => (
          <Postagem key={a.id} livro={livro} atualizacao={a} acoes={(
            <>
              <button type="button" aria-label="Editar atualização" onClick={() => editar(a)}><Pencil size={15} aria-hidden /></button>
              <button type="button" aria-label="Apagar atualização" onClick={() => confirm('Apagar esta atualização?') && mudar(comAtualizacoes(livro, lista.filter((x) => x.id !== a.id)))}><Trash2 size={15} aria-hidden /></button>
            </>
          )} />
        ))}
      </ul>
    </section>
  );
}
