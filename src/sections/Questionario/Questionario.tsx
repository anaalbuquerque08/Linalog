import { useState, type ReactNode } from 'react';
import type { IdSecao } from '../../app/secoes';
import { Botao } from '../../components/Botao/Botao';
import { Campo } from '../../components/Campo/Campo';
import { Cartao } from '../../components/Cartao/Cartao';
import { ListaEditavel } from '../../components/ListaEditavel/ListaEditavel';
import { Marcador } from '../../components/Marcador/Marcador';
import { salvar } from '../../data/armazem';
import { lerPerfil, listarItens, salvarItens, type Perfil } from '../../data/modelos';
import './Questionario.css';

const AREAS_APP: { id: IdSecao; rotulo: string }[] = [
  { id: 'agenda', rotulo: 'Agenda' },
  { id: 'trabalho', rotulo: 'Trabalho' },
  { id: 'financas', rotulo: 'Finanças' },
  { id: 'habitos', rotulo: 'Hábitos' },
  { id: 'saude', rotulo: 'Saúde' },
  { id: 'midia', rotulo: 'Séries, livros e jogos' },
  { id: 'metas', rotulo: 'Metas' },
];

const HABITOS_INICIAIS = ['Academia', 'Doce', 'Álcool'];

interface Passo {
  id: string;
  titulo: string;
  texto: string;
  conteudo: ReactNode;
}

interface Props {
  aoConcluir: () => void;
  podeCancelar: boolean;
}

export default function Questionario({ aoConcluir, podeCancelar }: Props) {
  const [perfil, setPerfil] = useState<Perfil>(
    () => lerPerfil() ?? { concluido: false, nome: '', acompanhar: AREAS_APP.map((a) => a.id), empresas: ['', ''], integracoes: [] },
  );
  const [cartoes, setCartoes] = useState(() => listarItens('cartoes'));
  const [areas, setAreas] = useState(() => listarItens('areas'));
  const [habitos, setHabitos] = useState(() =>
    lerPerfil() ? listarItens('habitos') : HABITOS_INICIAIS.map((nome) => ({ id: crypto.randomUUID(), nome })),
  );
  const [indice, setIndice] = useState(0);
  const [salvando, setSalvando] = useState(false);

  const mudar = (mudanca: Partial<Perfil>) => setPerfil((p) => ({ ...p, ...mudanca }));
  const quer = (id: IdSecao) => perfil.acompanhar.includes(id);
  const alternar = <T,>(lista: T[], item: T, incluir: boolean) =>
    incluir ? [...lista.filter((i) => i !== item), item] : lista.filter((i) => i !== item);
  const empresa = (i: 0 | 1) => perfil.empresas[i].trim() || `Empresa ${i + 1}`;

  const concluir = async (final: Perfil) => {
    setSalvando(true);
    await salvarItens('cartoes', cartoes);
    await salvarItens('areas', areas);
    await salvarItens('habitos', habitos);
    await salvar('config', 'perfil', { ...final, concluido: true });
    aoConcluir();
  };

  const integracao = (id: string, titulo: string, texto: string): Passo => ({
    id,
    titulo,
    texto,
    conteudo: null,
  });

  const passos: (Passo | false)[] = [
    {
      id: 'ola', titulo: 'Boas-vindas ao Linalog', texto: 'Vamos deixar tudo do seu jeito. Leva poucos minutos.',
      conteudo: <Campo rotulo="Como quer ser chamado(a)?" value={perfil.nome} maxLength={40} onChange={(e) => mudar({ nome: e.target.value })} />,
    },
    {
      id: 'acompanhar', titulo: 'O que você quer acompanhar?', texto: 'O que ficar desmarcado some do menu.',
      conteudo: (
        <div className="questionario__opcoes">
          {AREAS_APP.map((a) => (
            <Marcador key={a.id} rotulo={a.rotulo} marcado={quer(a.id)}
              aoMudar={(v) => mudar({ acompanhar: alternar(perfil.acompanhar, a.id, v) })} />
          ))}
        </div>
      ),
    },
    quer('trabalho') && {
      id: 'empresas', titulo: 'Suas duas empresas', texto: 'Cada uma terá suas próprias tarefas.',
      conteudo: ([0, 1] as const).map((i) => (
        <Campo key={i} rotulo={`Nome da empresa ${i + 1}`} value={perfil.empresas[i]} maxLength={40}
          onChange={(e) => mudar({ empresas: perfil.empresas.map((n, j) => (j === i ? e.target.value : n)) as Perfil['empresas'] })} />
      )),
    },
    quer('financas') && {
      id: 'cartoes', titulo: 'Quais cartões você usa?', texto: 'Só um apelido. Nunca digite o número do cartão.',
      conteudo: <ListaEditavel rotulo="Novo cartão" itens={cartoes} aoMudar={setCartoes} />,
    },
    quer('financas') && {
      id: 'areas', titulo: 'Áreas de gasto', texto: 'Toque nas sugestões ou crie as suas.',
      conteudo: (
        <ListaEditavel rotulo="Nova área" itens={areas} aoMudar={setAreas}
          sugestoes={['Mercado', 'Alimentação', 'Transporte', 'Casa', 'Saúde', 'Lazer', 'Assinaturas', 'Compras']} />
      ),
    },
    quer('habitos') && {
      id: 'habitos', titulo: 'Hábitos para rastrear', texto: 'Cada um vira um check por dia.',
      conteudo: <ListaEditavel rotulo="Novo hábito" itens={habitos} aoMudar={setHabitos} sugestoes={['Leitura', 'Meditação', 'Estudo']} />,
    },
    quer('agenda') && integracao('google-calendar', 'Google Calendar', 'Importa seus eventos para a agenda.'),
    quer('trabalho') && integracao('clickup-1', `ClickUp de ${empresa(0)}`, 'Traz as tarefas deste workspace.'),
    quer('trabalho') && integracao('clickup-2', `ClickUp de ${empresa(1)}`, 'Traz as tarefas deste workspace.'),
    quer('midia') && integracao('steam', 'Steam', 'Traz seus jogos, capas e conquistas.'),
    quer('midia') && integracao('spotify', 'Spotify', 'Guarda o que você mais ouve em cada mês.'),
  ];

  const visiveis = passos.filter((p): p is Passo => Boolean(p));
  const posicao = Math.min(indice, visiveis.length - 1);
  const passo = visiveis[posicao];
  const ultimo = posicao === visiveis.length - 1;
  const ehIntegracao = passo.conteudo === null;

  const avancar = (final = perfil) => (ultimo ? void concluir(final) : setIndice(posicao + 1));

  const decidir = (querConectar: boolean) => {
    const novo = { ...perfil, integracoes: alternar(perfil.integracoes, passo.id, querConectar) };
    setPerfil(novo);
    avancar(novo);
  };

  return (
    <main className="questionario">
      <progress className="questionario__progresso" value={posicao + 1} max={visiveis.length} aria-label="Progresso" />
      <Cartao titulo={passo.titulo}>
        <p className="questionario__texto">{passo.texto}</p>
        <div key={passo.id} className="questionario__opcoes">{passo.conteudo}</div>
        {ehIntegracao && (
          <>
            <p className="questionario__texto">A conexão em si será liberada quando essa parte do app ficar pronta.</p>
            <Botao disabled={salvando} onClick={() => decidir(true)}>Quero conectar</Botao>
            <Botao variante="suave" disabled={salvando} onClick={() => decidir(false)}>Fazer depois</Botao>
          </>
        )}
      </Cartao>
      <div className="questionario__rodape">
        {posicao > 0 && <Botao variante="suave" onClick={() => setIndice(posicao - 1)}>Voltar</Botao>}
        {podeCancelar && <Botao variante="suave" onClick={aoConcluir}>Cancelar</Botao>}
        {!ehIntegracao && (
          <Botao className="questionario__avancar" disabled={salvando} onClick={() => avancar()}>
            {ultimo ? 'Concluir' : 'Continuar'}
          </Botao>
        )}
      </div>
    </main>
  );
}
