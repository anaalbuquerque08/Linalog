import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sincronizar, type Local, type RegistroLocal, type RegistroRemoto, type Remoto } from '../src/data/sincronizar.ts';

/** Servidor de mentira com a mesma regra do SQL: a alteração mais recente vence. */
function servidor() {
  const linhas = new Map<string, RegistroRemoto>();
  let relogio = Date.parse('2027-01-01T00:00:00Z');
  const remoto: Remoto = {
    async enviar(lista) {
      for (const r of lista) {
        const atual = linhas.get(r.id);
        if (atual && r.atualizado_em < atual.atualizado_em) continue;
        linhas.set(r.id, { ...r, sincronizado_em: new Date((relogio += 1000)).toISOString() });
      }
    },
    async baixar(desde, inicio, quantidade) {
      return [...linhas.values()]
        .filter((r) => !desde || r.sincronizado_em >= desde)
        .sort((a, b) => a.sincronizado_em.localeCompare(b.sincronizado_em))
        .slice(inicio, inicio + quantidade);
    },
  };
  return { remoto, linhas };
}

function aparelho() {
  const dados = new Map<string, RegistroLocal>();
  let cursor: string | null = null;
  const local: Local = {
    todos: () => [...dados.values()],
    obter: (_, id) => dados.get(id),
    gravar: async (lista) => lista.forEach((r) => dados.set(r.id, r)),
    lerCursor: () => cursor,
    salvarCursor: (c) => void (cursor = c),
  };
  const editar = (id: string, valor: unknown, minuto: number, apagado = false) =>
    dados.set(id, { colecao: 'x', id, dados: valor, apagado, pendente: true, atualizado_em: `2027-01-01T00:${String(minuto).padStart(2, '0')}:00.000Z` });
  return { local, dados, editar };
}

test('o que um aparelho grava chega ao outro, inclusive exclusões', async () => {
  const { remoto } = servidor();
  const a = aparelho();
  const b = aparelho();
  a.editar('1', 'oi', 1);
  await sincronizar(a.local, remoto);
  await sincronizar(b.local, remoto);
  assert.equal(b.dados.get('1')?.dados, 'oi');
  assert.equal(a.dados.get('1')?.pendente, false);

  b.editar('1', null, 2, true);
  await sincronizar(b.local, remoto);
  await sincronizar(a.local, remoto);
  assert.equal(a.dados.get('1')?.apagado, true);
});

test('uma edição antiga feita offline não sobrescreve uma mais nova', async () => {
  const { remoto, linhas } = servidor();
  const a = aparelho();
  const b = aparelho();
  a.editar('1', 'antiga', 1);
  b.editar('1', 'nova', 5);
  await sincronizar(b.local, remoto);
  await sincronizar(a.local, remoto);
  assert.equal(linhas.get('1')?.dados, 'nova');
  assert.equal(a.dados.get('1')?.dados, 'nova');
});

test('edição feita durante o envio continua pendente', async () => {
  const { remoto, linhas } = servidor();
  const a = aparelho();
  a.editar('1', 'primeira', 1);
  await sincronizar(a.local, {
    ...remoto,
    async enviar(lista) {
      await remoto.enviar(lista);
      a.editar('1', 'segunda', 2);
    },
  });
  assert.equal(a.dados.get('1')?.dados, 'segunda');
  assert.equal(a.dados.get('1')?.pendente, true);
  await sincronizar(a.local, remoto);
  assert.equal(linhas.get('1')?.dados, 'segunda');
});

test('baixa mais de uma página', async () => {
  const { remoto } = servidor();
  const a = aparelho();
  const b = aparelho();
  for (let i = 0; i < 1234; i++) a.editar(String(i), i, 1);
  await sincronizar(a.local, remoto);
  await sincronizar(b.local, remoto);
  assert.equal(b.dados.size, 1234);
});

test('exclusão nunca manda dados nulos, que o banco recusa', async () => {
  const { remoto, linhas } = servidor();
  const a = aparelho();
  a.editar('1', null, 1, true);
  await sincronizar(a.local, remoto);
  assert.deepEqual(linhas.get('1')?.dados, {});
});
