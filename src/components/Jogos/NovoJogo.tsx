import { useState, type FormEvent } from 'react';
import { Aviso } from '../Aviso/Aviso';
import { salvar } from '../../data/armazem';
import { salvarImagem } from '../../data/imagens';
import { CAMPO_DA_DATA, diaDe, SITUACOES } from '../../data/jogosModelo';
import { Botao } from '../Botao/Botao';
import { chaveDaCapa } from './CapaJogo';
import { Janela } from './Janela';
import { CampoData } from '../CampoData/CampoData';

export const PLATAFORMAS = ['PlayStation', 'Nintendo Switch', 'Xbox', 'PC (fora da Steam)', 'Celular', 'Outro'];

/** Para jogos de fora da Steam. */
export function NovoJogo({ nomeInicial, mesInicial, listaInicial, aoFechar }: { nomeInicial: string; mesInicial?: string; listaInicial?: string; aoFechar: () => void }) {
  const [erro, setErro] = useState('');

  const criar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    const nome = String(dados.get('nome')).trim();
    setErro('');
    if (!nome) return setErro('Escreva o nome do jogo.');
    const id = `m-${crypto.randomUUID()}`;
    const estado = String(dados.get('estado'));
    const quando = String(dados.get('quando')) || diaDe(new Date());
    const capa = dados.get('capa') as File;
    if (capa.size > 0) {
      try {
        await salvarImagem(chaveDaCapa(id), capa, 600);
      } catch {
        setErro('Não consegui usar essa imagem. Tente outra.');
        return;
      }
    }
    const minutos = Math.round(Number(dados.get('horas') || 0) * 60);
    await salvar('jogos', id, {
      manual: { nome, plataforma: String(dados.get('plataforma')) },
      plataforma: String(dados.get('plataforma')),
      estado: estado || undefined,
      ...(estado && (estado === 'backlog'
        ? { mes: quando.slice(0, 7) }
        : { [CAMPO_DA_DATA[estado as keyof typeof CAMPO_DA_DATA]]: quando })),
      listas: listaInicial ? [listaInicial] : undefined,
      minutos: minutos || undefined,
    });
    aoFechar();
  };

  return (
    <Janela titulo="Adicionar jogo" aoFechar={aoFechar}>
      <form className="ficha__dados" onSubmit={criar}>
        <label>Nome<input name="nome" maxLength={100} defaultValue={nomeInicial} /></label>
        <label>Horas jogadas (opcional)<input name="horas" type="number" min="0" max="100000" step="0.5" /></label>
        <label>Onde jogou
          <select name="plataforma">{PLATAFORMAS.map((p) => <option key={p}>{p}</option>)}</select>
        </label>
        <label>Situação
          <select name="estado" defaultValue={mesInicial ? 'finalizado' : ''}>
            <option value="">Sem marcação</option>
            {SITUACOES.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
          </select>
        </label>
        <label>Quando<CampoData name="quando" defaultValue={mesInicial ? `${mesInicial}-01` : diaDe(new Date())} /></label>
        <label>Capa (opcional)<input name="capa" type="file" accept="image/*" /></label>
        <Aviso texto={erro} />
        <Botao type="submit">Adicionar</Botao>
      </form>
    </Janela>
  );
}
