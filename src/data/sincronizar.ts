// Lógica de sincronização, sem dependência de navegador ou Supabase para poder ser testada.

export interface Registro {
  colecao: string;
  id: string;
  dados: unknown;
  atualizado_em: string;
  apagado: boolean;
}

export interface RegistroLocal extends Registro {
  /** Ainda não foi enviado ao servidor. */
  pendente: boolean;
}

export interface RegistroRemoto extends Registro {
  sincronizado_em: string;
}

export interface Local {
  todos(): RegistroLocal[];
  obter(colecao: string, id: string): RegistroLocal | undefined;
  gravar(registros: RegistroLocal[]): Promise<void>;
  lerCursor(): string | null;
  salvarCursor(cursor: string): void;
}

export interface Remoto {
  enviar(registros: Registro[]): Promise<void>;
  /** Página de registros gravados no servidor a partir de `desde`, em ordem estável. */
  baixar(desde: string | null, inicio: number, quantidade: number): Promise<RegistroRemoto[]>;
}

const LOTE = 500;
/** Relê um pouco antes do cursor para não perder gravações que terminaram fora de ordem. */
const FOLGA_MS = 60_000;

export async function sincronizar(local: Local, remoto: Remoto): Promise<void> {
  const pendentes = local.todos().filter((r) => r.pendente);
  for (let i = 0; i < pendentes.length; i += LOTE) {
    const lote = pendentes.slice(i, i + LOTE);
    // Exclusão não tem conteúdo, mas a coluna do banco não aceita nulo.
    await remoto.enviar(lote.map(({ pendente: _, ...r }) => ({ ...r, dados: r.dados ?? {} })));
    // Só deixa de ser pendente o que não mudou enquanto era enviado.
    await local.gravar(
      lote
        .filter((r) => local.obter(r.colecao, r.id)?.atualizado_em === r.atualizado_em)
        .map((r) => ({ ...r, pendente: false })),
    );
  }

  const cursor = local.lerCursor();
  const desde = cursor && new Date(Date.parse(cursor) - FOLGA_MS).toISOString();
  let maisNovo = cursor;
  for (let inicio = 0; ; inicio += LOTE) {
    const pagina = await remoto.baixar(desde, inicio, LOTE);
    const aplicar: RegistroLocal[] = [];
    for (const { sincronizado_em, ...r } of pagina) {
      if (!maisNovo || Date.parse(sincronizado_em) > Date.parse(maisNovo)) maisNovo = sincronizado_em;
      const atual = local.obter(r.colecao, r.id);
      const localVence = atual?.pendente && Date.parse(atual.atualizado_em) > Date.parse(r.atualizado_em);
      const igual = atual && !atual.pendente && Date.parse(atual.atualizado_em) === Date.parse(r.atualizado_em);
      if (!localVence && !igual) aplicar.push({ ...r, pendente: false });
    }
    await local.gravar(aplicar);
    if (pagina.length < LOTE) break;
  }
  if (maisNovo) local.salvarCursor(maisNovo);
}
