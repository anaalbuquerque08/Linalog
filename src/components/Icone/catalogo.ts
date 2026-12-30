import {
  Apple, Bike, BookOpen, Briefcase, Calendar, CalendarDays, ChartColumn, Coffee, Dumbbell, Film,
  Flower2, Gamepad2, Heart, HeartPulse, House, Leaf, ListChecks, Moon, Music, NotebookPen,
  Palette, PiggyBank, Repeat, Sparkles, Star, Sun, Target, Trophy, Tv, Wallet,
  Baby, Banknote, Bus, Car, CreditCard, Droplet, Flame, Fuel, Gift, GraduationCap, Headphones, Landmark,
  PawPrint, Pill, Plane, Receipt, Scissors, ShieldCheck, Shirt, ShoppingBag, ShoppingCart, Smartphone,
  Sofa, Utensils, Wifi, Wrench, Zap,
  Anchor, Bot, Candy, Cat, Castle, Cherry, Clapperboard, Compass, Cpu, Crown, Feather, Fingerprint, Flag, Gem, Ghost,
  Joystick, Mountain, Orbit, Popcorn, Rocket, ScrollText, Search, Shell, Skull, Swords, Telescope, TreePalm, Wand, Waves,
} from 'lucide-react';
import { MARCAS, PISTAS_DE_MARCA } from './marcas';

/** Ícones disponíveis para o usuário escolher. Importados um a um para o bundle ficar leve. */
export const ICONES = {
  // As marcas primeiro, que são as mais procuradas.
  ...MARCAS,
  casa: House, sol: Sun, lua: Moon, calendario: Calendar, agenda: CalendarDays, trabalho: Briefcase,
  carteira: Wallet, cofrinho: PiggyBank, repetir: Repeat, lista: ListChecks, coracao: Heart,
  saude: HeartPulse, maca: Apple, haltere: Dumbbell, bicicleta: Bike, folha: Leaf, flor: Flower2,
  filme: Film, tv: Tv, livro: BookOpen, jogo: Gamepad2, musica: Music, alvo: Target, trofeu: Trophy,
  estrela: Star, brilho: Sparkles, diario: NotebookPen, grafico: ChartColumn, cafe: Coffee,
  paleta: Palette,
  energia: Zap, agua: Droplet, gas: Flame, internet: Wifi, celular: Smartphone, carro: Car, onibus: Bus,
  combustivel: Fuel, aviao: Plane, comida: Utensils, carrinho: ShoppingCart, sacola: ShoppingBag, roupa: Shirt,
  presente: Gift, pet: PawPrint, remedio: Pill, estudo: GraduationCap, banco: Landmark, cartao: CreditCard,
  dinheiro: Banknote, boleto: Receipt, seguro: ShieldCheck, conserto: Wrench, beleza: Scissors, bebe: Baby,
  sofa: Sofa, fone: Headphones,
  foguete: Rocket, chip: Cpu, robo: Bot, orbita: Orbit, telescopio: Telescope, castelo: Castle, coroa: Crown,
  espadas: Swords, varinha: Wand, joia: Gem, pergaminho: ScrollText, fantasma: Ghost, caveira: Skull, digital: Fingerprint,
  lupa: Search, gato: Cat, doce: Candy, pipoca: Popcorn, claquete: Clapperboard, controle: Joystick, palmeira: TreePalm,
  ondas: Waves, concha: Shell, ancora: Anchor, cereja: Cherry, pena: Feather, bussola: Compass, montanha: Mountain, bandeira: Flag,
};

// Do mais específico para o mais geral: "seguro do carro" é seguro, não carro.
const PISTAS: [RegExp, keyof typeof ICONES][] = [
  [/energia|luz|eletric/, 'energia'], [/\bagua\b|saneamento/, 'agua'], [/\bgas\b/, 'gas'], [/internet|wi-?fi|fibra/, 'internet'],
  [/celular|telefone|chip/, 'celular'], [/seguro/, 'seguro'], [/consorcio|financiamento|emprestimo/, 'banco'], [/gasolina|combustivel|posto/, 'combustivel'],
  [/carro|ipva|uber/, 'carro'], [/aluguel|condominio|\bcasa\b/, 'casa'], [/academia|gym/, 'haltere'], [/netflix|disney|prime|hbo|\bmax\b|globoplay|stream/, 'tv'],
  [/spotify|deezer|musica/, 'musica'], [/game|jogo|xbox|playstation|steam/, 'jogo'], [/faculdade|escola|curso/, 'estudo'],
  [/youcom|renner|riachuelo|roupa/, 'roupa'], [/mercadolivre|shopee|shein|tiktok|amazon/, 'sacola'], [/atakad|atacad/, 'carrinho'], [/^99\b|99\*/, 'carro'],
  [/anthropic|google|apple/, 'celular'], [/saude|plano|medic|dentista|odonto/, 'saude'], [/\bpet\b|gato|cachorro|veterin/, 'pet'], [/mercado|feira/, 'carrinho'],
];

const simples = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** O logo da marca que aparece no nome. */
export const marcaDe = (nome: string): keyof typeof ICONES | undefined => PISTAS_DE_MARCA.find(([pista]) => pista.test(simples(nome)))?.[1];

/** Um ícone comum que combina com o nome, sem contar as marcas. */
export const iconeGenerico = (nome: string): keyof typeof ICONES | undefined => PISTAS.find(([pista]) => pista.test(simples(nome)))?.[1];

/** Um ícone que combina com o nome digitado. */
export function sugerirIcone(nome: string): keyof typeof ICONES | undefined {
  return marcaDe(nome) ?? iconeGenerico(nome);
}

export type NomeIcone = keyof typeof ICONES | `data:${string}`;
