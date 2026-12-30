// Volta atrás em um toque errado nas fichas. Vale enquanto o app está aberto.
import { obter, salvar } from './armazem';

/** Texto digitado não entra: o desfazer voltaria letra por letra. */
type Registro = { resenha?: unknown; opiniao?: unknown; mexida?: number; vistoEm?: number };

const LIMITE = 30;
const pilhas = new Map<string, Registro[]>();

const marcacoes = ({ resenha: _r, opiniao: _o, mexida: _m, vistoEm: _v, ...resto }: Registro) => JSON.stringify(resto);

/** Chamar antes de salvar, com o que estava guardado e o que vai ficar. */
export function lembrar(colecao: string, id: string, antes: object, depois: object) {
  if (marcacoes(antes) === marcacoes(depois)) return;
  const chave = `${colecao}/${id}`;
  pilhas.set(chave, [...(pilhas.get(chave) ?? []), antes].slice(-LIMITE));
}

export const podeDesfazer = (colecao: string, id: string) => !!pilhas.get(`${colecao}/${id}`)?.length;

export function desfazer(colecao: string, id: string) {
  const antes = pilhas.get(`${colecao}/${id}`)?.pop();
  const atual = obter<Registro>(colecao, id);
  if (!antes || !atual) return;
  void salvar(colecao, id, { ...antes, resenha: atual.resenha, opiniao: atual.opiniao, mexida: Date.now() });
}
