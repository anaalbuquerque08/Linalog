import { Camera, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, UsersRound } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { apagar, listar, salvar } from '../../data/armazem';
import { contatos } from '../../data/companhia';
import type { Filme } from '../../data/filmesModelo';
import type { Marca } from '../../data/jogosModelo';
import type { Serie } from '../../data/seriesModelo';
import { comprimirImagem, paraDataUrl } from '../../data/comprimirImagem';
import { useVersaoDados } from '../../data/useDados';
import { Carrossel } from '../Carrossel/Carrossel';
import { Cartao } from '../Cartao/Cartao';
import './Pessoas.css';

export interface Pessoa {
  nome: string;
  foto?: string;
  criada: number;
  /** Lugar escolhido à mão; sem ele, a ordem é a de quem mais fez companhia. */
  posicao?: number;
}

/** A ordem da pessoa, se ela arrumou à mão; senão, quem mais fez companhia vem primeiro. */
export function todasPessoas() {
  const quanto = contatos(
    listar<Filme>('filmes').map((r) => r.dados),
    listar<Serie>('series').map((r) => r.dados),
    listar<Marca>('jogos').map((r) => r.dados),
  );
  return listar<Pessoa>('pessoas').sort((a, b) => (a.dados.posicao ?? Infinity) - (b.dados.posicao ?? Infinity) || (quanto.get(b.id) ?? 0) - (quanto.get(a.id) ?? 0) || a.dados.criada - b.dados.criada);
}

/** A foto da pessoa; sem foto, a primeira letra do nome. */
export function Rosto({ pessoa }: { pessoa: Pessoa }) {
  return (
    <span className="rosto" title={pessoa.nome} role="img" aria-label={pessoa.nome}>
      {pessoa.foto?.startsWith('data:image/') ? <img src={pessoa.foto} alt="" /> : pessoa.nome.charAt(0).toUpperCase()}
    </span>
  );
}

/** Os rostinhos de quem estava junto. */
export function Rostos({ ids }: { ids: string[] }) {
  useVersaoDados();
  const juntas = todasPessoas().filter((p) => ids.includes(p.id));
  if (!juntas.length) return null;
  return <span className="rostos">{juntas.map((p) => <Rosto key={p.id} pessoa={p.dados} />)}</span>;
}

export interface Grupo {
  nome: string;
  membros: string[];
  criada: number;
}

const todosGrupos = () => listar<Grupo>('grupos').sort((a, b) => a.dados.criada - b.dados.criada);

function NovaPessoa({ aoCriar }: { aoCriar?: (id: string) => void }) {
  const [nome, setNome] = useState('');
  const criar = async () => {
    if (!nome.trim()) return;
    const id = crypto.randomUUID();
    await salvar('pessoas', id, { nome: nome.trim(), criada: Date.now() } satisfies Pessoa);
    setNome('');
    aoCriar?.(id);
  };
  return (
    <span className="pessoas__nova">
      <input type="text" value={nome} maxLength={30} placeholder="Nome da pessoa…" aria-label="Nome da pessoa" onChange={(e) => setNome(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void criar(); } }} />
      <button type="button" onClick={() => void criar()} aria-label="Adicionar pessoa"><Plus size={16} aria-hidden /></button>
    </span>
  );
}

/** O selinho das capas: isso foi com companhia. */
export const SeloCompanhia = () => <i className="selo-com" title="Com companhia" role="img" aria-label="Com companhia"><UsersRound size={12} aria-hidden /></i>;

/** Uma fileira de rostos que se arrasta, com o "+" no fim. */
export function Faces({ pessoas, marcadas, tocar, aoMais, classe = '' }: { pessoas: { id: string; dados: Pessoa }[]; marcadas: string[]; tocar: (id: string) => void; aoMais?: () => void; classe?: string }) {
  return (
    <Carrossel total={pessoas.length + (aoMais ? 1 : 0)} porVez={5} className={`faces ${classe}`}>
      {pessoas.map(({ id, dados }) => (
        <li key={id}>
          <button type="button" aria-pressed={marcadas.includes(id)} onClick={() => tocar(id)}>
            <Rosto pessoa={dados} />
            {marcadas.includes(id) && <i aria-hidden><Check size={11} strokeWidth={3} /></i>}
            <small>{dados.nome}</small>
          </button>
        </li>
      ))}
      {aoMais && (
        <li>
          <button type="button" onClick={aoMais}>
            <span className="rosto rosto--mais"><Plus size={18} aria-hidden /></span>
            <small>Nova</small>
          </button>
        </li>
      )}
    </Carrossel>
  );
}

const alternar = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id]);

/** Marca quem estava junto: uma pessoa, um grupo inteiro, ou alguém novo na hora. */
export function ComQuem({ marcadas, mudar }: { marcadas: string[]; mudar: (ids: string[]) => void }) {
  useVersaoDados();
  // A ordem vale a do momento em que abriu: tocar num nome não o faz pular de lugar.
  const [ordem] = useState(() => todasPessoas().map((p) => p.id));
  const [nova, setNova] = useState(false);
  const lugar = (id: string) => (ordem.includes(id) ? ordem.indexOf(id) : ordem.length);
  const pessoas = todasPessoas().sort((a, b) => lugar(a.id) - lugar(b.id));
  const existe = new Set(pessoas.map((p) => p.id));
  const grupos = todosGrupos().map((g) => ({ ...g, membros: g.dados.membros.filter((id) => existe.has(id)) })).filter((g) => g.membros.length);
  return (
    <div className="com-quem">
      {grupos.length > 0 && (
        <div className="com-quem__grupos" role="group" aria-label="Grupos">
          {grupos.map((g) => {
            const todos = g.membros.every((id) => marcadas.includes(id));
            return (
              <button key={g.id} type="button" aria-pressed={todos}
                onClick={() => mudar(todos ? marcadas.filter((id) => !g.membros.includes(id)) : [...new Set([...marcadas, ...g.membros])])}>
                <Rostos ids={g.membros.slice(0, 3)} />
                <span>{g.dados.nome}</span>
              </button>
            );
          })}
        </div>
      )}
      {pessoas.length > 0 && <Faces pessoas={pessoas} marcadas={marcadas} tocar={(id) => mudar(alternar(marcadas, id))} aoMais={() => setNova((v) => !v)} />}
      {(nova || !pessoas.length) && <NovaPessoa aoCriar={(id) => { mudar([...marcadas, id]); setNova(false); }} />}
    </div>
  );
}

/** O cartão de Personalizar: as pessoas e os grupos, sem virar uma lista comprida. */
export function GerenciarPessoas() {
  useVersaoDados();
  const pessoas = todasPessoas();
  const grupos = todosGrupos();
  // O que está aberto embaixo de cada fileira.
  const [aberta, setAberta] = useState('');
  const [aberto, setAberto] = useState('');
  const pessoa = pessoas.find((p) => p.id === aberta);
  const grupo = grupos.find((g) => g.id === aberto);

  const trocarFoto = async (id: string, dados: Pessoa, e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    try {
      await salvar('pessoas', id, { ...dados, foto: await paraDataUrl(await comprimirImagem(arquivo, 256)) });
    } catch {
      window.alert('Não consegui usar essa imagem. Tente um arquivo JPG, PNG ou WebP.');
    }
  };
  /** Troca de lugar com o vizinho e passa a valer a ordem escolhida. */
  const mover = (id: string, passo: number) => {
    const lista = [...pessoas];
    const de = lista.findIndex((p) => p.id === id);
    const para = de + passo;
    if (para < 0 || para >= lista.length) return;
    [lista[de], lista[para]] = [lista[para], lista[de]];
    lista.forEach((p, posicao) => void salvar('pessoas', p.id, { ...p.dados, posicao }));
  };
  const manual = pessoas.some((p) => p.dados.posicao !== undefined);
  const novoGrupo = async () => {
    const nome = window.prompt('Nome do grupo')?.trim();
    if (!nome) return;
    const id = crypto.randomUUID();
    await salvar('grupos', id, { nome: nome.slice(0, 30), membros: [], criada: Date.now() } satisfies Grupo);
    setAberto(id);
  };

  return (
    <Cartao titulo="Pessoas da minha vida">
      <Faces pessoas={pessoas} marcadas={aberta ? [aberta] : []} tocar={(id) => setAberta(aberta === id ? '' : id)} aoMais={() => setAberta(aberta === 'nova' ? '' : 'nova')} />
      {(aberta === 'nova' || !pessoas.length) && <NovaPessoa aoCriar={setAberta} />}
      {pessoa && (
        <div className="pessoas__painel">
          <button type="button" className="pessoas__acao" disabled={pessoas[0]?.id === pessoa.id} onClick={() => mover(pessoa.id, -1)}><ChevronLeft size={15} aria-hidden /> Antes</button>
          <button type="button" className="pessoas__acao" disabled={pessoas.at(-1)?.id === pessoa.id} onClick={() => mover(pessoa.id, 1)}>Depois <ChevronRight size={15} aria-hidden /></button>
          <label className="pessoas__acao">
            <Camera size={15} aria-hidden /> Foto
            <input type="file" accept="image/*" aria-label={`Foto de ${pessoa.dados.nome}`} onChange={(e) => void trocarFoto(pessoa.id, pessoa.dados, e)} />
          </label>
          <button type="button" className="pessoas__acao" onClick={() => {
            const nome = window.prompt('Nome', pessoa.dados.nome)?.trim();
            if (nome) void salvar('pessoas', pessoa.id, { ...pessoa.dados, nome: nome.slice(0, 30) });
          }}><Pencil size={15} aria-hidden /> Nome</button>
          <button type="button" className="pessoas__acao" onClick={() => window.confirm(`Apagar ${pessoa.dados.nome}?`) && void apagar('pessoas', pessoa.id)}>
            <Trash2 size={15} aria-hidden /> Apagar
          </button>
        </div>
      )}

      {manual && (
        <button type="button" className="pessoas__acao" onClick={() => pessoas.forEach((p) => void salvar('pessoas', p.id, { ...p.dados, posicao: undefined }))}>
          Voltar à ordem automática
        </button>
      )}

      <h3 className="pessoas__titulo">Grupos</h3>
      <div className="com-quem__grupos">
        {grupos.map((g) => (
          <button key={g.id} type="button" aria-pressed={aberto === g.id} onClick={() => setAberto(aberto === g.id ? '' : g.id)}>
            <Rostos ids={g.dados.membros.slice(0, 3)} />
            <span>{g.dados.nome} · {g.dados.membros.filter((id) => pessoas.some((p) => p.id === id)).length}</span>
          </button>
        ))}
        <button type="button" onClick={() => void novoGrupo()}><UsersRound size={16} aria-hidden /> Novo grupo</button>
      </div>
      {grupo && (
        <div className="pessoas__painel pessoas__painel--grupo">
          <p className="pessoas__dica">Toque em quem faz parte de {grupo.dados.nome}.</p>
          <Faces pessoas={pessoas} marcadas={grupo.dados.membros} tocar={(id) => void salvar('grupos', grupo.id, { ...grupo.dados, membros: alternar(grupo.dados.membros, id) })} />
          <button type="button" className="pessoas__acao" onClick={() => window.confirm(`Apagar o grupo ${grupo.dados.nome}? As pessoas continuam.`) && void apagar('grupos', grupo.id)}>
            <Trash2 size={15} aria-hidden /> Apagar grupo
          </button>
        </div>
      )}
    </Cartao>
  );
}
