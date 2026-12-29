// Dados do usuário: ficam em memória, gravados no IndexedDB (um banco por conta).
import type { Local, RegistroLocal } from './sincronizar';

const LOJA = 'registros';

let banco: IDBDatabase | null = null;
let usuarioAtual = '';
let canal: BroadcastChannel | null = null;
const registros = new Map<string, RegistroLocal>();
const ouvintes = new Set<() => void>();
const ouvintesEscrita = new Set<() => void>();
let versao = 0;

const chave = (colecao: string, id: string) => `${colecao}/${id}`;

function avisar() {
  versao++;
  ouvintes.forEach((f) => f());
}

function carregar(): Promise<void> {
  return new Promise((ok, falha) => {
    const pedido = banco!.transaction(LOJA).objectStore(LOJA).getAll();
    pedido.onsuccess = () => {
      registros.clear();
      for (const r of pedido.result as RegistroLocal[]) registros.set(chave(r.colecao, r.id), r);
      avisar();
      ok();
    };
    pedido.onerror = () => falha(pedido.error);
  });
}

let abertura: Promise<void> = Promise.resolve();

/** Aberturas em sequência, para duas chamadas simultâneas não deixarem conexões soltas. */
export function abrirArmazem(usuario: string): Promise<void> {
  abertura = abertura.catch(() => {}).then(() => abrir(usuario));
  return abertura;
}

async function abrir(usuario: string): Promise<void> {
  if (usuario === usuarioAtual && banco) return;
  fecharArmazem();
  const novo = await new Promise<IDBDatabase>((ok, falha) => {
    const pedido = indexedDB.open(`linalog-dados-${usuario}`, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(LOJA, { keyPath: ['colecao', 'id'] });
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  });
  banco = novo;
  usuarioAtual = usuario;
  canal = new BroadcastChannel(`linalog-${usuario}`);
  canal.onmessage = () => void carregar();
  await carregar();
}

export function fecharArmazem(): void {
  banco?.close();
  canal?.close();
  banco = null;
  canal = null;
  usuarioAtual = '';
  registros.clear();
  avisar();
}

async function gravar(lista: RegistroLocal[]): Promise<void> {
  if (!banco || lista.length === 0) return;
  for (const r of lista) registros.set(chave(r.colecao, r.id), r);
  avisar();
  const transacao = banco.transaction(LOJA, 'readwrite');
  for (const r of lista) transacao.objectStore(LOJA).put(r);
  await new Promise<void>((ok, falha) => {
    transacao.oncomplete = () => ok();
    transacao.onabort = () => falha(transacao.error);
  });
  canal?.postMessage('mudou');
}

function escrever(colecao: string, id: string, dados: unknown, apagado: boolean): Promise<void> {
  const promessa = gravar([
    { colecao, id, dados, apagado, atualizado_em: new Date().toISOString(), pendente: true },
  ]).catch((erro) => console.error('Não foi possível gravar', erro));
  ouvintesEscrita.forEach((f) => f());
  return promessa;
}

export const salvar = (colecao: string, id: string, dados: unknown) => escrever(colecao, id, dados, false);

/** Apagar é uma marca, para que a exclusão também chegue aos outros aparelhos. */
export const apagar = (colecao: string, id: string) => escrever(colecao, id, null, true);

export function obter<T>(colecao: string, id: string): T | undefined {
  const r = registros.get(chave(colecao, id));
  return r && !r.apagado ? (r.dados as T) : undefined;
}

export function listar<T>(colecao: string): { id: string; dados: T; atualizado_em: string }[] {
  return [...registros.values()]
    .filter((r) => r.colecao === colecao && !r.apagado)
    .map((r) => ({ id: r.id, dados: r.dados as T, atualizado_em: r.atualizado_em }));
}

export const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
export const aoEscrever = (f: () => void) => {
  ouvintesEscrita.add(f);
  return () => void ouvintesEscrita.delete(f);
};
export const lerVersao = () => versao;
export const contarPendentes = () => [...registros.values()].filter((r) => r.pendente).length;

export function localDaSincronizacao(): Local {
  const usuario = usuarioAtual;
  const chaveCursor = `linalog:${usuario}:cursor`;
  // Se a conta trocar no meio de uma sincronização, nada é gravado na conta errada.
  const conferir = () => {
    if (usuario !== usuarioAtual) throw new Error('A conta mudou durante a sincronização');
  };
  return {
    todos: () => (conferir(), [...registros.values()]),
    obter: (colecao, id) => (conferir(), registros.get(chave(colecao, id))),
    gravar: async (lista) => (conferir(), gravar(lista)),
    lerCursor: () => localStorage.getItem(chaveCursor),
    salvarCursor: (c) => localStorage.setItem(chaveCursor, c),
  };
}
