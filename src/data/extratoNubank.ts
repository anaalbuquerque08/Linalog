// Lê o extrato da conta do Nubank e separa o que é gasto, o que é entrada e o que só passou pela conta.
import { lerComSinal, lerValor } from './financasModelo.ts';

export type Classe = 'gasto' | 'fixo' | 'repasse' | 'meu' | 'diaria' | 'salario' | 'invoice' | 'extra' | 'guardar';

export const CLASSES_DE_ENTRADA: [Classe, string][] = [['diaria', 'Diária'], ['salario', 'Salário fixo'], ['invoice', 'Salário em dólar'], ['extra', 'Entrada extra'], ['guardar', 'Tirei da caixinha'], ['repasse', 'Repasse (dinheiro de outros)'], ['meu', 'Não contar']];
export const CLASSES_DE_SAIDA: [Classe, string][] = [['gasto', 'Gasto meu'], ['fixo', 'Conta fixa'], ['guardar', 'Guardei na caixinha'], ['repasse', 'Repasse (dinheiro de outros)'], ['meu', 'Não contar']];

export interface Movimento {
  /** AAAA-MM-DD */
  data: string;
  tipo: string;
  entrada: boolean;
  valor: number;
  /** Quem mandou, quem recebeu ou a loja. */
  nome: string;
  /** Pix, aplicação ou compra que envolve só a própria dona da conta. */
  propria: boolean;
}

const TIPOS = ['Transferência recebida pelo Pix', 'Transferência Recebida', 'Reembolso recebido pelo Pix', 'Transferência enviada pelo Pix', 'Compra no débito', 'Pagamento de boleto efetuado', 'Pagamento de fatura', 'Aplicação RDB', 'Resgate RDB', 'Débito em conta'];
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
const VALOR = /\s([\d.]+,\d{2})$/;

export const nomeSimples = (n: string) => n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\d{4,}/g, '').replace(/[^a-z0-9*]+/g, ' ').trim();

export const ehExtratoNubank = (linhas: string[]) => linhas.some((l) => l.startsWith('Movimentações')) && linhas.some((l) => l.includes('Total de entradas'));

export function lerExtratoNubank(linhas: string[]): Movimento[] {
  // O trecho do CPF mostrado no cabeçalho identifica transferências para a própria pessoa.
  const cpf = linhas.map((l) => /CPF\s+•+\.?(\d{3}\.\d{3})/.exec(l)?.[1]).find(Boolean);
  const brutos: { data: string; tipo: string; primeiro: string; resto: string; valor: number }[] = [];
  let data = '';
  let pulando = false;
  let aberto = false;
  for (const linha of linhas) {
    // Rodapé e cabeçalho de cada página ficam entre os dois marcos.
    if (/^(Tem alguma dúvida|Extrato gerado|O saldo líquido)/.test(linha)) pulando = true;
    if (/VALORES EM R\$$/.test(linha)) {
      pulando = false;
      continue;
    }
    if (pulando) continue;
    const dia = /^(\d{2}) ([A-Z]{3}) (\d{4})\b/.exec(linha);
    if (dia) {
      data = `${dia[3]}-${String(MESES.indexOf(dia[2]) + 1).padStart(2, '0')}-${dia[1]}`;
      aberto = false;
      continue;
    }
    if (/^Total de (entradas|saídas)/.test(linha)) {
      aberto = false;
      continue;
    }
    const tipo = TIPOS.find((t) => linha.startsWith(t));
    const valor = VALOR.exec(linha);
    if (tipo && valor && data) {
      brutos.push({ data, tipo, primeiro: linha.slice(tipo.length, valor.index).trim(), resto: '', valor: lerValor(valor[1]) });
      aberto = true;
    } else if (aberto) brutos.at(-1)!.resto += ` ${linha}`;
  }

  return brutos.map(({ data, tipo, primeiro, resto, valor }) => {
    const tudo = `${primeiro}${resto}`;
    const compra = tipo === 'Compra no débito';
    const nome = (compra ? primeiro : tudo.split(' - ')[0]).replace(/^via\s+/, '').replace(/\(Transferência enviada\)/, '').replace(/\s*\d{8,}\s*$/, '').trim();
    return {
      data,
      tipo,
      entrada: /recebid|Resgate/i.test(tipo),
      valor,
      nome: nome || tipo,
      propria: !compra && Boolean(cpf && tudo.replace(/\s/g, '').includes(cpf)),
    };
  });
}

/** O palpite para quem a pessoa ainda não classificou. */
export function palpiteDeClasse(m: Movimento, todos: Movimento[], diaria?: number): Classe {
  // Aplicar e resgatar é guardar e tirar da caixinha.
  if (/RDB/.test(m.tipo)) return 'guardar';
  if (m.propria || /fatura/i.test(m.tipo) || /\bfatura\b/i.test(m.nome)) return 'meu';
  // Um pix e o reembolso do mesmo valor no mesmo dia se anulam.
  const par = (a: Movimento, b: Movimento) => /^Reembolso/.test(a.tipo) && !b.entrada && a.data === b.data && a.valor === b.valor && nomeSimples(a.nome) === nomeSimples(b.nome);
  if (todos.some((o) => par(m, o) || par(o, m))) return 'meu';
  // Pix para quem manda dinheiro dos outros é o mesmo dinheiro voltando.
  if (!m.entrada && /Pix/.test(m.tipo) && todos.some((o) => o.entrada && nomeSimples(o.nome) === nomeSimples(m.nome) && palpiteDeClasse(o, todos, diaria) === 'repasse')) return 'repasse';
  if (!m.entrada) return /boleto/.test(m.tipo) ? 'fixo' : 'gasto';
  if (/wise|remessa|cambio|câmbio/i.test(m.nome)) return 'invoice';
  if (diaria && m.valor === diaria) return 'diaria';
  if (/studio|games|ltda|tecnologia/i.test(m.nome)) return 'salario';
  // Pix de pessoa costuma ser dinheiro para pagar o que ela usou.
  return 'repasse';
}

/** O que o banco diz que havia na conta antes e depois do período. */
export function lerSaldos(linhas: string[]): { inicial: number; final: number; data: string } | undefined {
  const achar = (re: RegExp) => linhas.map((l) => re.exec(l)).find(Boolean);
  const inicial = achar(/^Saldo inicial\s+(-?[\d.]+,\d{2})/);
  const final = achar(/^Saldo final do per[íi]odo\s+(-?[\d.]+,\d{2})/);
  const ate = achar(/\ba (\d{2}) DE (\p{L}{3})\p{L}* DE (\d{4})/u);
  if (!inicial || !final || !ate) return;
  const mes = String(MESES.indexOf(ate[2].toUpperCase()) + 1).padStart(2, '0');
  return { inicial: lerComSinal(inicial[1]), final: lerComSinal(final[1]), data: `${ate[3]}-${mes}-${ate[1]}` };
}
