import { Check, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { SECOES } from '../../app/secoes';
import { apagar, listar, obter, salvar } from '../../data/armazem';
import { validar } from '../../data/preferencias';
import { useVersaoDados } from '../../data/useDados';
import { useTema } from '../../theme/ContextoTema';
import type { Preferencias } from '../../theme/preferencias';
import { Botao } from '../Botao/Botao';
import { Campo } from '../Campo/Campo';
import { Cartao } from '../Cartao/Cartao';
import './Visuais.css';

/** Tudo o que faz parte da aparência e é guardado fora das preferências. */
const IMAGENS = ['fundo', 'banner', 'foto', 'mural', 'pet', ...SECOES.map((s) => `icone-${s.id}`)];

interface Visual {
  nome: string;
  preferencias: Preferencias;
  imagens: Record<string, string>;
  legenda: string;
  criado: number;
}

/** Uma foto do visual que está na tela agora. */
function agora(preferencias: Preferencias) {
  const imagens: Record<string, string> = {};
  for (const chave of IMAGENS) {
    const url = obter<{ url: string }>('config', chave)?.url;
    if (url) imagens[chave] = url;
  }
  return { preferencias, imagens, legenda: obter<{ texto: string }>('config', 'legenda')?.texto ?? '' };
}

const igual = (a: ReturnType<typeof agora>, b: Visual) =>
  a.legenda === b.legenda && IMAGENS.every((c) => a.imagens[c] === b.imagens[c]) && JSON.stringify(a.preferencias) === JSON.stringify(validar(b.preferencias));

export function Visuais() {
  useVersaoDados();
  const { preferencias, alterar } = useTema();
  const [nome, setNome] = useState('');
  const atual = agora(preferencias);
  const visuais = listar<Visual>('visuais').sort((a, b) => a.dados.criado - b.dados.criado);
  const emUso = visuais.find((v) => igual(atual, v.dados))?.id;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    await salvar('visuais', crypto.randomUUID(), { ...atual, nome: nome.trim(), criado: Date.now() } satisfies Visual);
    setNome('');
  };

  const usar = async (v: Visual) => {
    if (!emUso && !window.confirm(`O visual de agora não está salvo e vai ser trocado. Usar “${v.nome}” mesmo assim?`)) return;
    alterar(validar(v.preferencias));
    for (const chave of IMAGENS) {
      const url = v.imagens[chave];
      if (url) await salvar('config', chave, { url });
      else if (obter('config', chave)) await apagar('config', chave);
    }
    await salvar('config', 'legenda', { texto: v.legenda });
  };

  const renomear = (id: string, v: Visual) => {
    const novo = window.prompt('Novo nome do visual', v.nome)?.trim();
    if (novo) void salvar('visuais', id, { ...v, nome: novo.slice(0, 30) });
  };

  return (
    <Cartao titulo="Meus visuais">
      <p className="visuais__dica">Salve o visual de agora, com cores e fotos, e troque quando quiser.</p>
      <form className="visuais__novo" onSubmit={guardar}>
        <Campo rotulo="Nome do visual" value={nome} maxLength={30} placeholder="Ex.: Floresta, Halloween, Trabalho" onChange={(e) => setNome(e.target.value)} />
        <Botao type="submit" disabled={!nome.trim()}>Salvar o visual de agora</Botao>
      </form>
      {visuais.length > 0 && (
        <ul className="visuais__lista">
          {visuais.map(({ id, dados }) => {
            const arte = dados.preferencias.temaArte;
            const capa = arte || (dados.imagens.banner ?? dados.imagens.fundo ?? dados.imagens.mural);
            return (
              <li key={id} aria-current={id === emUso ? 'true' : undefined}>
                <button type="button" className="visuais__usar" onClick={() => void usar(dados)}>
                  <span className="visuais__amostra" style={{ background: dados.preferencias.corDestaque }}>
                    {(capa === arte ? arte : capa?.startsWith('data:image/')) && <img src={capa} alt="" />}
                    <i style={{ background: dados.preferencias.corBarra }} />
                  </span>
                  <strong>{dados.nome}</strong>
                  <small>{id === emUso ? <><Check size={13} aria-hidden /> Em uso</> : 'Usar'}</small>
                </button>
                <span className="visuais__acoes">
                  <button type="button" aria-label={`Guardar o visual de agora em ${dados.nome}`} title="Guardar o visual de agora aqui"
                    onClick={() => window.confirm(`Trocar “${dados.nome}” pelo visual de agora?`) && void salvar('visuais', id, { ...dados, ...atual })}>
                    <RefreshCw size={15} aria-hidden />
                  </button>
                  <button type="button" aria-label={`Renomear ${dados.nome}`} title="Renomear" onClick={() => renomear(id, dados)}><Pencil size={15} aria-hidden /></button>
                  <button type="button" aria-label={`Apagar ${dados.nome}`} title="Apagar" onClick={() => window.confirm(`Apagar o visual “${dados.nome}”?`) && void apagar('visuais', id)}>
                    <Trash2 size={15} aria-hidden />
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Cartao>
  );
}
