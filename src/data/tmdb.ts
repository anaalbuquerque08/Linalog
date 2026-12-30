// TMDB: as consultas passam pela função "tmdb" do Supabase, onde fica a chave.
import type { Estreia, Temporada } from './seriesModelo';
import { obterSupabase } from './supabase';

/** Endereço das imagens; a largura segue os tamanhos que o TMDB oferece. */
export const imagemTmdb = (caminho: string | undefined, largura: 92 | 185 | 300 | 342 | 780 | 1280) => (caminho ? `https://image.tmdb.org/t/p/w${largura}${caminho}` : undefined);

export interface Achada {
  id: number;
  nome: string;
  original?: string;
  ano?: string;
  capa?: string;
}

export interface Detalhes {
  id: number;
  nome: string;
  ano?: string;
  capa?: string;
  fundo?: string;
  sinopse?: string;
  generos: string[];
  /** Falta quando a ponte publicada é a antiga */
  temas?: string[];
  plataformas?: string[];
  canal?: string;
  /** Nome do serviço → imagem. Falta quando a ponte publicada é a antiga */
  logos?: Record<string, string>;
  /** null quando o canal não tem imagem; falta quando a ponte é a antiga */
  logoDoCanal?: string | null;
  ultimo?: Estreia;
  proximo?: Estreia;
  encerrada: boolean;
  temporadas: Temporada[];
}

export interface Episodio {
  numero: number;
  nome: string;
  data?: string;
  imagem?: string;
  minutos?: number;
}

async function chamar<T>(corpo: Record<string, unknown>): Promise<T> {
  const supabase = await obterSupabase();
  const { data, error } = await supabase.functions.invoke('tmdb', { body: corpo });
  if (!error) return data as T;
  const resposta = (error as { context?: unknown }).context;
  if (resposta instanceof Response) {
    const detalhe = await resposta.json().catch(() => null);
    if (detalhe?.erro) throw new Error(detalhe.erro);
  }
  throw new Error('Não consegui falar com o TMDB. Confira se a ponte "tmdb" foi publicada no Supabase.');
}

export const buscarSeries = async (termo: string) => (await chamar<{ series: Achada[] }>({ acao: 'buscar', termo })).series;
/** O número da série no TMDB a partir do código do TheTVDB. */
export const idDoTvdb = async (id: number) => (await chamar<{ id: number | null }>({ acao: 'tvdb', id })).id;
export const detalhesDaSerie = (id: number) => chamar<Detalhes>({ acao: 'serie', id });
const SEIS_HORAS = 6 * 3_600_000;

/** A temporada guardada no aparelho, para a janela abrir na hora. */
export function episodiosGuardados(id: number, numero: number): { quando: number; episodios: Episodio[] } | undefined {
  try {
    return JSON.parse(localStorage.getItem(`linalog-temporada-${id}-${numero}`) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
}

/** Só vai à rede quando o que está guardado passou de seis horas. */
export async function episodiosDaTemporada(id: number, numero: number): Promise<Episodio[]> {
  const guardado = episodiosGuardados(id, numero);
  if (guardado && Date.now() - guardado.quando < SEIS_HORAS) return guardado.episodios;
  try {
    const { episodios } = await chamar<{ episodios: Episodio[] }>({ acao: 'temporada', id, numero });
    try {
      localStorage.setItem(`linalog-temporada-${id}-${numero}`, JSON.stringify({ quando: Date.now(), episodios }));
    } catch { /* sem espaço: segue sem guardar */ }
    return episodios;
  } catch (e) {
    if (guardado) return guardado.episodios;
    throw e;
  }
}

export interface DetalhesFilme {
  id: number;
  nome: string;
  ano?: string;
  lancamento?: string;
  capa?: string;
  fundo?: string;
  sinopse?: string;
  minutos?: number;
  generos: string[];
  temas?: string[];
  plataformas?: string[];
  canal?: string;
  logos?: Record<string, string>;
  logoDoCanal?: string | null;
}

export interface Titulo {
  id: number;
  nome: string;
  ano?: string;
  capa?: string;
}

export const buscarFilmes = async (termo: string) => (await chamar<{ filmes: Achada[] }>({ acao: 'buscarFilmes', termo })).filmes;
export const detalhesDoFilme = (id: number) => chamar<DetalhesFilme>({ acao: 'filme', id });
const UMA_SEMANA = 7 * 24 * 3_600_000;

/** O que o TMDB sugere a partir de um título; guardado por uma semana. */
/** Guarda a resposta por uma semana no aparelho. */
async function titulosDaSemana(chave: string, pedido: Record<string, unknown>): Promise<Titulo[]> {
  try {
    const guardado = JSON.parse(localStorage.getItem(chave) ?? 'null');
    if (guardado && Date.now() - guardado.quando < UMA_SEMANA) return guardado.titulos;
  } catch { /* guardado estragado: busca de novo */ }
  const { titulos } = await chamar<{ titulos: Titulo[] }>(pedido);
  try {
    localStorage.setItem(chave, JSON.stringify({ quando: Date.now(), titulos }));
  } catch { /* sem espaço: segue sem guardar */ }
  return titulos;
}

export const recomendadosDe = (tipo: 'serie' | 'filme', id: number) => titulosDaSemana(`linalog-parecidos-${tipo}-${id}`, { acao: 'recomendacoes', tipo, id });
/** Títulos de um gênero especial (GL, BL, LGBT, Terror). */
export const descobrir = (tipo: 'serie' | 'filme', genero: string) => titulosDaSemana(`linalog-tema-${tipo}-${genero}`, { acao: 'descobrir', tipo, genero });
