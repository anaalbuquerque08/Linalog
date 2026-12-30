// Google Agenda. O login usa o Google Identity Services: não há segredo no app, e o acesso vence em uma hora.
import { dataLocal } from './modelos';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const CHAVE = 'linalog:google';
const GUARDADO = 'linalog:agenda';
const LER = 'https://www.googleapis.com/auth/calendar.readonly';
const ESCREVER = 'https://www.googleapis.com/auth/calendar.events';
const VALIDADE_MS = 5 * 60 * 1000;

export interface Evento {
  id: string;
  titulo: string;
  /** Dias (AAAA-MM-DD) em que o evento aparece */
  dias: string[];
  /** ISO; nos eventos de dia inteiro, só a data */
  inicio: string;
  fim: string;
  diaInteiro: boolean;
  agenda: string;
  /** Grupo escolhido ao criar pelo Linalog */
  categoria?: string;
  local?: string;
  link?: string;
}

export const googleConfigurado = Boolean(CLIENT_ID);

/** A conta pessoal lê e cria; a outra (do trabalho) só é lida. */
export type Conta = 'pessoal' | 'extra';
const CONTAS: Conta[] = ['pessoal', 'extra'];
const chaveConta = (c: Conta) => (c === 'pessoal' ? CHAVE : `${CHAVE}:extra`);

interface Acesso { acesso: string; expira: number; escreve?: boolean; email?: string }

const ler = (conta: Conta = 'pessoal'): Acesso | null => {
  try {
    return JSON.parse(localStorage.getItem(chaveConta(conta)) ?? 'null');
  } catch {
    return null;
  }
};
const gravar = (conta: Conta, a: Acesso) => localStorage.setItem(chaveConta(conta), JSON.stringify(a));

/** Já autorizou alguma vez neste aparelho. */
export const googleLigado = () => ler() !== null;
/** O acesso desta hora ainda vale. */
export const googleEmDia = (conta: Conta = 'pessoal') => (ler(conta)?.expira ?? 0) > Date.now();
export const algumaContaEmDia = () => CONTAS.some((c) => googleEmDia(c));

export const googlePodeEscrever = () => ler()?.escreve ?? false;

/** A segunda conta, se houver. */
export function contaExtra(): { email: string; emDia: boolean } | null {
  const a = ler('extra');
  return a && { email: a.email ?? 'outra conta', emDia: googleEmDia('extra') };
}

export function desconectarExtra(): void {
  localStorage.removeItem(chaveConta('extra'));
  const resto = Object.entries(guardado()).filter(([k]) => !k.startsWith('extra:'));
  localStorage.setItem(GUARDADO, JSON.stringify(Object.fromEntries(resto)));
}

export function desconectarGoogle(): void {
  CONTAS.forEach((c) => localStorage.removeItem(chaveConta(c)));
  localStorage.removeItem(GUARDADO);
}

let script: Promise<void> | undefined;

/** Carregado antes do clique, para a janela do Google não ser bloqueada pelo navegador. */
export function prepararGoogle(): Promise<void> {
  script ??= new Promise<void>((pronto, falhou) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => pronto();
    s.onerror = () => {
      script = undefined;
      s.remove();
      falhou(new Error('Não consegui falar com o Google. Confira a internet.'));
    };
    document.body.append(s);
  });
  return script;
}

/** Abre a janela do Google. Precisa vir direto de um clique. */
export function conectarGoogle(conta: Conta = 'pessoal'): Promise<void> {
  return new Promise((pronto, falhou) => {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const oauth = (window as any).google?.accounts?.oauth2;
    if (!oauth) return falhou(new Error('O Google ainda está carregando. Tente de novo.'));
    const antes = ler(conta);
    const escrever = conta === 'pessoal';
    // Com duas contas, o e-mail guardado evita que o Google devolva a conta errada.
    const escolher = !antes?.email && (conta === 'extra' || ler('extra') !== null);
    oauth.initTokenClient({
      client_id: CLIENT_ID,
      scope: escrever ? `${LER} ${ESCREVER}` : LER,
      include_granted_scopes: escrever,
      login_hint: antes?.email,
      callback: async (r: any) => {
        if (!r.access_token) return falhou(new Error('O Google não liberou o acesso.'));
        if (!oauth.hasGrantedAllScopes(r, LER)) return falhou(new Error('Faltou marcar a permissão da agenda.'));
        // O endereço da agenda principal é o e-mail da conta.
        const email: string | undefined = await fetch('https://www.googleapis.com/calendar/v3/users/me/calendarList/primary', { headers: { Authorization: `Bearer ${r.access_token}` } })
          .then((x) => x.json()).then((d) => d.id, () => undefined);
        const outra = ler(conta === 'pessoal' ? 'extra' : 'pessoal');
        if (email && outra?.email === email) return falhou(new Error(`A conta ${email} já está conectada. Escolha a outra.`));
        gravar(conta, { acesso: r.access_token, expira: Date.now() + (r.expires_in - 60) * 1000, escreve: escrever && oauth.hasGrantedAllScopes(r, ESCREVER), email: email ?? antes?.email });
        pronto();
      },
      error_callback: () => falhou(new Error('A janela do Google fechou antes de terminar.')),
    }).requestAccessToken({ prompt: escolher ? 'select_account' : antes && (antes.escreve || !escrever) ? '' : escrever ? 'consent' : 'select_account' });
  });
}

async function consultar(conta: Conta, caminho: string, corpo?: unknown): Promise<any> {
  const token = ler(conta);
  if (!token || token.expira <= Date.now()) throw new Error('O acesso ao Google venceu. Toque em Reconectar.');
  const resposta = await fetch(`https://www.googleapis.com/calendar/v3/${caminho}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token.acesso}`, ...(corpo ? { 'Content-Type': 'application/json' } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.ok) return resposta.json();
  if (resposta.status === 401) gravar(conta, { ...token, expira: 0 });
  const dito = await resposta.json().then((d) => d?.error?.message, () => undefined);
  throw new Error(`Não consegui ${corpo ? 'salvar na' : 'ler a'} agenda${conta === 'extra' ? ' da outra conta' : ''}. (${resposta.status}${dito ? `: ${dito}` : ''})`);
}

/** Todos os dias entre o começo e o fim, sem passar do intervalo pedido. */
function diasDe(inicio: Date, fim: Date, de: Date, ate: Date): string[] {
  const dias: string[] = [];
  const dia = new Date(Math.max(inicio.getTime(), de.getTime()));
  dia.setHours(0, 0, 0, 0);
  do {
    dias.push(dataLocal(dia));
    dia.setDate(dia.getDate() + 1);
  } while (dia < fim && dia < ate);
  return dias;
}

async function buscar(conta: Conta, de: Date, ate: Date): Promise<Evento[]> {
  const { items: agendas = [] } = await consultar(conta, 'users/me/calendarList');
  const parametros = new URLSearchParams({ timeMin: de.toISOString(), timeMax: ate.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '2500' });
  // Só as agendas marcadas como visíveis no próprio Google.
  const listas = await Promise.all(agendas.filter((a: any) => a.selected && !(conta === 'extra' && a.id.includes('#holiday@'))).map(async (a: any) => {
    const { items = [] } = await consultar(conta, `calendars/${encodeURIComponent(a.id)}/events?${parametros}`);
    return items.filter((e: any) => e.status !== 'cancelled' && e.start).map((e: any): Evento => {
      const diaInteiro = Boolean(e.start.date);
      // Data sem hora é lida no fuso daqui; o fim de um dia inteiro já vem como o dia seguinte.
      const quando = (p: any) => new Date(p.dateTime ?? `${p.date}T00:00:00`);
      return {
        id: `${a.id}:${e.id}`,
        titulo: e.summary ?? '(sem título)',
        dias: diasDe(quando(e.start), quando(e.end), de, ate),
        inicio: e.start.dateTime ?? e.start.date,
        fim: e.end.dateTime ?? e.end.date,
        diaInteiro,
        agenda: a.summaryOverride ?? a.summary,
        // O que vem da segunda conta entra no grupo BA.
        categoria: conta === 'extra' ? 'ba' : e.extendedProperties?.private?.linalogCategoria,
        local: e.location,
        link: e.htmlLink,
      };
    });
  }));
  return listas.flat();
}

type Guardado = Record<string, { em: number; eventos: Evento[] }>;

const guardado = (): Guardado => {
  try {
    return JSON.parse(localStorage.getItem(GUARDADO) ?? '{}');
  } catch {
    return {};
  }
};

const chaveDe = (de: Date, ate: Date) => `${dataLocal(de)}_${dataLocal(ate)}`;

/** Junta as contas: sem repetir o convite que está nas duas, dia inteiro primeiro, depois pela hora. */
function juntar(listas: Evento[][]): Evento[] {
  const [minhas = [], outras = []] = listas;
  const ja = new Set(minhas.map((e) => `${e.titulo}|${Date.parse(e.inicio)}`));
  return [...minhas, ...outras.filter((e) => !ja.has(`${e.titulo}|${Date.parse(e.inicio)}`))]
    .sort((a, b) => Number(b.diaInteiro) - Number(a.diaInteiro) || Date.parse(a.inicio) - Date.parse(b.inicio));
}

/** O que já está no aparelho, para mostrar sem esperar e mesmo com o acesso vencido. */
export function eventosGuardados(de: Date, ate: Date): Evento[] | undefined {
  const tudo = guardado();
  const listas = CONTAS.map((c) => tudo[`${c}:${chaveDe(de, ate)}`]?.eventos);
  return listas.some(Boolean) ? juntar(listas.map((l) => l ?? [])) : undefined;
}

export async function eventosEntre(de: Date, ate: Date, forcar = false): Promise<Evento[]> {
  const falhas = await Promise.allSettled(CONTAS.filter((c) => googleEmDia(c)).map(async (conta) => {
    const chave = `${conta}:${chaveDe(de, ate)}`;
    const antes = guardado()[chave];
    if (antes && !forcar && Date.now() - antes.em < VALIDADE_MS) return;
    const eventos = await buscar(conta, de, ate);
    // Guarda só os últimos intervalos, para não encher o aparelho.
    const resto = Object.entries(guardado()).filter(([k]) => k !== chave).sort((a, b) => b[1].em - a[1].em).slice(0, 11);
    localStorage.setItem(GUARDADO, JSON.stringify(Object.fromEntries([[chave, { em: Date.now(), eventos }], ...resto])));
  }));
  // Se uma conta falhar, a outra já ficou guardada.
  const falha = falhas.find((f) => f.status === 'rejected');
  if (falha) throw falha.reason;
  return eventosGuardados(de, ate) ?? [];
}

export type Repeticao = '' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

/** Cria na agenda principal. Sem horas, é de dia inteiro. */
export async function criarEvento({ titulo, data, horas, repete, categoria }: {
  titulo: string; data: string; horas?: [string, string]; repete: Repeticao; categoria?: string;
}): Promise<void> {
  const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const seguinte = new Date(`${data}T12:00`);
  seguinte.setDate(seguinte.getDate() + 1);
  await consultar('pessoal', 'calendars/primary/events', {
    summary: titulo,
    start: horas ? { dateTime: `${data}T${horas[0]}:00`, timeZone: fuso } : { date: data },
    end: horas ? { dateTime: `${data}T${horas[1]}:00`, timeZone: fuso } : { date: dataLocal(seguinte) },
    ...(repete && { recurrence: [`RRULE:FREQ=${repete}`] }),
    ...(categoria && { extendedProperties: { private: { linalogCategoria: categoria } } }),
  });
  // O que estava guardado ficou velho.
  localStorage.removeItem(GUARDADO);
}
