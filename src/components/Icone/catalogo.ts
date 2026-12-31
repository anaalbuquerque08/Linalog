import {
  Apple, Bike, BookOpen, Briefcase, Calendar, CalendarDays, ChartColumn, Coffee, Dumbbell, Film,
  Flower2, Gamepad2, Heart, HeartPulse, House, Leaf, ListChecks, Moon, Music, NotebookPen,
  Palette, PiggyBank, Repeat, Sparkles, Star, Sun, Target, Trophy, Tv, Wallet,
  Baby, Banknote, Bus, Car, CreditCard, Droplet, Flame, Fuel, Gift, GraduationCap, Headphones, Landmark,
  PawPrint, Pill, Plane, Receipt, Scissors, ShieldCheck, Shirt, ShoppingBag, ShoppingCart, Smartphone,
  Sofa, Utensils, Wifi, Wrench, Zap,
  Anchor, Bot, Candy, Cat, Castle, Cherry, Clapperboard, Compass, Cpu, Crown, Feather, Fingerprint, Flag, Gem, Ghost,
  Joystick, Mountain, Orbit, Popcorn, Rocket, ScrollText, Search, Shell, Skull, Swords, Telescope, TreePalm, Wand, Waves,
  Store, TrainFront, CarTaxiFront, CircleParking, Hotel, Luggage, Cloud, Laptop, Camera, Newspaper, Package, ShoppingBasket, Ticket,
  Pizza, IceCreamCone, Croissant, Sandwich, Beer, Wine, SprayCan, Brush, Glasses, Watch, Footprints, Stethoscope, Syringe,
  Lamp, Hammer, WashingMachine, KeyRound, Umbrella, Dog, Percent, HandCoins, Coins, Calculator,
  Hand, Monitor, Keyboard, Mouse, Tablet, Cable, HardDrive, Printer, Speaker,
} from 'lucide-react';
import { PROPRIOS } from './proprios';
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
  loja: Store, metro: TrainFront, taxi: CarTaxiFront, estacionamento: CircleParking, hotel: Hotel, mala: Luggage, nuvem: Cloud,
  notebook: Laptop, camera: Camera, jornal: Newspaper, pacote: Package, cesta: ShoppingBasket, ingresso: Ticket, pizza: Pizza,
  sorvete: IceCreamCone, padaria: Croissant, lanche: Sandwich, bar: Beer, vinho: Wine, perfume: SprayCan, maquiagem: Brush,
  oculos: Glasses, relogio: Watch, sapato: Footprints, medico: Stethoscope, vacina: Syringe, luminaria: Lamp, obra: Hammer,
  lavanderia: WashingMachine, chave: KeyRound, guardachuva: Umbrella, cachorro: Dog, juros: Percent, emprestimo: HandCoins,
  moedas: Coins, calculadora: Calculator,
  ...PROPRIOS, mao: Hand, monitor: Monitor, teclado: Keyboard, mouse: Mouse, tablet: Tablet, cabo: Cable, hd: HardDrive,
  impressora: Printer, caixadesom: Speaker,
  foguete: Rocket, chip: Cpu, robo: Bot, orbita: Orbit, telescopio: Telescope, castelo: Castle, coroa: Crown,
  espadas: Swords, varinha: Wand, joia: Gem, pergaminho: ScrollText, fantasma: Ghost, caveira: Skull, digital: Fingerprint,
  lupa: Search, gato: Cat, doce: Candy, pipoca: Popcorn, claquete: Clapperboard, controle: Joystick, palmeira: TreePalm,
  ondas: Waves, concha: Shell, ancora: Anchor, cereja: Cherry, pena: Feather, bussola: Compass, montanha: Mountain, bandeira: Flag,
};

// Do mais específico para o mais geral: "seguro do carro" é seguro, não carro.
const PISTAS: [RegExp, keyof typeof ICONES][] = [
  [/cerveja|\bchopp?\b|\bdrinks?\b|vodka|whisk|\bgin\b|alcool|adega|\bbar\b/, 'bar'], [/vinho|espumante/, 'vinho'],
  [/conta de agua|embasa|saneamento/, 'agua'], [/\bagua\b|\bsuco\b|refrigerante|\brefri\b|bebida/, 'comida'],
  [/brigadeiro|\bdoces?\b|chocolate/, 'doce'], [/acai|sorvete/, 'sorvete'], [/esfi(r|h)a/, 'esfirra'], [/empada|lanch|coxinha|pastel/, 'lanche'],
  [/farma|drogaria|drogasil|ultrapopular/, 'remedio'], [/odonto|dentista|clinica/, 'medico'],
  [/\bunhas?\b|manicure|esmalte/, 'esmalte'], [/cabelo|cabeleireir|salao/, 'secador'], [/maquiagem|batom/, 'batom'], [/skin ?care|hidratante|shampoo|creme/, 'creme'],
  [/teclado/, 'teclado'], [/\bmouse\b/, 'mouse'], [/monitor/, 'monitor'], [/tablet|ipad/, 'tablet'], [/impressora/, 'impressora'],
  [/\bmetro\b|\btrem\b/, 'metro'], [/estacionamento/, 'estacionamento'], [/\bloja\b/, 'loja'], [/padaria/, 'padaria'], [/pizz/, 'pizza'],
  [/energia|luz|eletric/, 'energia'], [/\bagua\b|saneamento/, 'agua'], [/\bgas\b/, 'gas'], [/internet|wi-?fi|fibra/, 'internet'],
  [/celular|telefone|chip/, 'celular'], [/seguro/, 'seguro'], [/consorcio|financiamento|emprestimo/, 'banco'], [/gasolina|combustivel|posto/, 'combustivel'],
  [/carro|ipva|uber/, 'carro'], [/aluguel|condominio|\bcasa\b/, 'casa'], [/academia|gym/, 'haltere'], [/netflix|disney|prime|hbo|\bmax\b|globoplay|stream/, 'tv'],
  [/spotify|deezer|musica/, 'musica'], [/game|jogo|xbox|playstation|steam/, 'jogo'], [/faculdade|escola|curso/, 'estudo'],
  [/youcom|renner|riachuelo|roupa/, 'roupa'], [/mercadolivre|shopee|shein|tiktok|amazon/, 'sacola'], [/atakad|atacad/, 'carrinho'], [/^99\b|99\*/, 'carro'],
  [/anthropic|google|apple/, 'celular'], [/saude|plano|medic|dentista|odonto/, 'saude'], [/\bpet\b|gato|cachorro|veterin/, 'pet'], [/mercado|feira/, 'carrinho'],
];

type Chave = keyof typeof ICONES;
/** Como o seletor separa os ícones; o que não estiver em nenhum grupo vai para "Outros". */
export const GRUPOS_DE_ICONES: [string, Chave[]][] = [
  ['Assinaturas e plataformas', ['netflix', 'primevideo', 'disney', 'max', 'hbo', 'paramount', 'globoplay', 'appletv', 'crunchyroll', 'youtube', 'youtubemusic', 'spotify', 'deezer', 'twitch', 'audible', 'kindle', 'google', 'googledrive', 'googleplay', 'gemini', 'chatgpt', 'claude', 'anthropic', 'apple', 'icloud', 'dropbox', 'microsoft', 'adobe', 'canva', 'notion', 'figma', 'github', 'duolingo', 'instagram', 'whatsapp', 'telegram', 'discord', 'nuvem', 'tv', 'musica', 'jornal']],
  ['Compras e mercado', ['renner', 'youcom', 'riachuelo', 'redemix', 'atacadao', 'shopee', 'mercadolivre', 'amazon', 'shein', 'tiktok', 'aliexpress', 'temu', 'carrefour', 'zara', 'nike', 'adidas', 'ikea', 'loja', 'sacola', 'carrinho', 'cesta', 'pacote', 'roupa', 'sapato', 'oculos', 'presente']],
  ['Comida e delivery', ['ifood', 'ubereats', 'rappi', 'mcdonalds', 'burgerking', 'kfc', 'starbucks', 'comida', 'esfirra', 'lanche', 'pizza', 'padaria', 'cafe', 'sorvete', 'doce', 'bar', 'vinho', 'maca']],
  ['Transporte e viagem', ['consorcio', 'uber', 'noventaenove', 'taxi', 'metro', 'onibus', 'carro', 'combustivel', 'estacionamento', 'bicicleta', 'aviao', 'latam', 'gol', 'azul', 'airbnb', 'booking', 'hotel', 'mala']],
  ['Cartões e bancos', ['nubank', 'inter', 'itau', 'bradesco', 'santander', 'bb', 'caixa', 'c6', 'mercadopago', 'picpay', 'paypal', 'wise', 'visa', 'mastercard', 'amex', 'elo', 'cartao', 'banco', 'dinheiro', 'moedas', 'cofrinho', 'carteira', 'boleto', 'emprestimo', 'juros', 'calculadora']],
  ['Tecnologia', ['celular', 'notebook', 'monitor', 'tablet', 'teclado', 'mouse', 'fone', 'caixadesom', 'relogio', 'camera', 'cabo', 'hd', 'impressora', 'chip']],
  ['Beleza e saúde', ['esmalte', 'mao', 'secador', 'pente', 'beleza', 'creme', 'batom', 'maquiagem', 'perfume', 'sephora', 'boticario', 'natura', 'saude', 'medico', 'remedio', 'vacina', 'haltere', 'wellhub', 'smartfit']],
  ['Casa e contas', ['casa', 'energia', 'agua', 'gas', 'internet', 'vivo', 'claro', 'tim', 'sofa', 'luminaria', 'lavanderia', 'conserto', 'obra', 'chave', 'seguro', 'pet', 'cachorro', 'gato', 'bebe']],
  ['Jogos e lazer', ['steam', 'playstation', 'xbox', 'nintendo', 'epicgames', 'roblox', 'jogo', 'controle', 'filme', 'claquete', 'pipoca', 'ingresso', 'livro']],
];

const simples = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** O que vale mais que o nome de uma marca: o IOF de uma compra não é a própria compra. */
const ANTES: [RegExp, keyof typeof ICONES][] = [[/\biof\b/, 'juros'], [/consorcio|\bdisal\b/, 'consorcio'], [/\bestac|estacionamento/, 'estacionamento']];

/** O logo da marca que aparece no nome. */
export const marcaDe = (nome: string): keyof typeof ICONES | undefined => [...ANTES, ...PISTAS_DE_MARCA].find(([pista]) => pista.test(simples(nome)))?.[1];

/** Um ícone comum que combina com o nome, sem contar as marcas. */
export const iconeGenerico = (nome: string): keyof typeof ICONES | undefined => PISTAS.find(([pista]) => pista.test(simples(nome)))?.[1];

/** Um ícone que combina com o nome digitado. */
export function sugerirIcone(nome: string): keyof typeof ICONES | undefined {
  return marcaDe(nome) ?? iconeGenerico(nome);
}

export type NomeIcone = keyof typeof ICONES | `data:${string}`;
