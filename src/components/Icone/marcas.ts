// Logos de marcas (simple-icons, CC0), sempre num quadrado da cor da marca para aparecer em qualquer tema.
import { createElement, type CSSProperties } from 'react';
import { Handshake } from 'lucide-react';
import {
  siAliexpress, siAnthropic, siApple, siBurgerking, siClaude, siCrunchyroll, siEpicgames, siHbo, siIfood, siInstagram,
  siKfc, siMcdonalds, siMercadopago, siNetflix, siNubank, siPaypal, siPicpay, siPlaystation, siShopee, siSpotify, siStarbucks,
  siSteam, siTiktok, siUber, siUbereats, siWhatsapp, siWise, siYoutube, siZara,
  siAdidas, siAirbnb, siAmericanexpress, siAppletv, siAudible, siBookingdotcom, siCarrefour, siDeezer, siDiscord, siDropbox,
  siDuolingo, siFigma, siGithub, siGoogledrive, siGooglegemini, siGoogleplay, siIcloud, siIkea, siMastercard, siMax, siNike,
  siNotion, siParamountplus, siRoblox, siTelegram, siTwitch, siVisa, siVivo, siYoutubemusic, type SimpleIcon,
} from 'simple-icons';

interface Props {
  className?: string;
  size?: number;
}

function marca(logo: SimpleIcon, fundo = `#${logo.hex}`, traco?: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fundo.slice(i, i + 2), 16));
  const cor = traco ?? (r * 0.3 + g * 0.6 + b * 0.1 > 160 ? '#111111' : '#ffffff');
  return ({ className, size = 22 }: Props & { strokeWidth?: number; style?: CSSProperties }) =>
    createElement('svg', { className, width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true },
      createElement('rect', { width: 24, height: 24, rx: 6, fill: fundo }),
      createElement('path', { d: logo.path, fill: cor, transform: 'translate(3.6 3.6) scale(0.7)' }));
}

/** Para quem não tem logo na biblioteca: a sigla na cor da marca. */
function sigla(texto: string, fundo: string, cor = '#ffffff') {
  return ({ className, size = 22 }: Props & { strokeWidth?: number; style?: CSSProperties }) =>
    createElement('svg', { className, width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true },
      createElement('rect', { width: 24, height: 24, rx: 6, fill: fundo }),
      createElement('text', { x: 12, y: 12.5, fill: cor, textAnchor: 'middle', dominantBaseline: 'central', fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: texto.length > 2 ? Math.min(11, 34 / texto.length) : texto.length > 1 ? 11 : 14 }, texto));
}

type Desenho = [string, Record<string, string | number>];

/** Logos de várias cores, que o quadrado de uma cor só não dá conta. */
function colorido(caixa: string, fundo: string, partes: Desenho[]) {
  return ({ className, size = 22 }: Props & { strokeWidth?: number; style?: CSSProperties }) =>
    createElement('svg', { className, width: size, height: size, viewBox: caixa, 'aria-hidden': true },
      createElement('rect', { width: '100%', height: '100%', rx: '25%', fill: fundo }),
      ...partes.map(([tag, props], i) => createElement(tag, { key: i, ...props })));
}

// A caixa é maior que o desenho (48) para sobrar margem.
const google = colorido('0 0 64 64', '#ffffff', ([
  ['#EA4335', 'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z'],
  ['#4285F4', 'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z'],
  ['#FBBC05', 'M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z'],
  ['#34A853', 'M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z'],
] as const).map(([fill, d]) => ['path', { d, fill, transform: 'translate(8 8)' }]));

const disney = colorido('0 0 24 24', '#0b1a5c', [
  ['path', { d: 'M3 10C6.5 2.5 17 2.5 21 11', fill: 'none', stroke: '#35e0e8', strokeWidth: 1.6, strokeLinecap: 'round' }],
  ['text', { x: 9.5, y: 17.5, fill: '#ffffff', textAnchor: 'middle', fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 700, fontSize: 11, children: 'D' }],
  ['path', { d: 'M17 12.5v5M14.5 15h5', stroke: '#ffffff', strokeWidth: 1.6, strokeLinecap: 'round' }],
]);

// O aperto de mãos no amarelo.
const aperto = colorido('0 0 24 24', '#ffe600', [[Handshake as unknown as string, { x: 3, y: 3, width: 18, height: 18, color: '#2d3277' }]]);

export const MARCAS = {
  renner: sigla('R', '#d5001c'), youcom: sigla('youcom', '#111111'), riachuelo: sigla('R', '#111111'),
  redemix: sigla('mix', '#e30613', '#ffffff'), atacadao: sigla('AT', '#00703c', '#ff8a00'),
  paramount: marca(siParamountplus), max: marca(siMax), appletv: marca(siAppletv, '#111111'), youtubemusic: marca(siYoutubemusic),
  deezer: marca(siDeezer), twitch: marca(siTwitch), primevideo: sigla('prime', '#1399ff'), disney,
  globoplay: sigla('glo', '#fa2e46'), gemini: marca(siGooglegemini), chatgpt: sigla('AI', '#10a37f'), googledrive: marca(siGoogledrive, '#ffffff', '#1a73e8'),
  googleplay: marca(siGoogleplay, '#111111'), icloud: marca(siIcloud), dropbox: marca(siDropbox), microsoft: sigla('MS', '#2f6fd0'),
  adobe: sigla('A', '#eb1000'), canva: sigla('Cv', '#00c4cc'), notion: marca(siNotion), figma: marca(siFigma), github: marca(siGithub),
  discord: marca(siDiscord), telegram: marca(siTelegram), xbox: sigla('X', '#107c10'), nintendo: sigla('N', '#e60012'), roblox: marca(siRoblox),
  kindle: sigla('K', '#232f3e'), audible: marca(siAudible), duolingo: marca(siDuolingo),
  amazon: sigla('a', '#232f3e', '#ff9900'), mercadolivre: aperto, shein: sigla('SH', '#111111'), temu: sigla('T', '#fb7701'),
  carrefour: marca(siCarrefour), ikea: marca(siIkea), nike: marca(siNike), adidas: marca(siAdidas), sephora: sigla('S', '#111111'),
  boticario: sigla('oB', '#00483a'), natura: sigla('Na', '#f26b21'), rappi: sigla('R', '#ff441f'),
  noventaenove: sigla('99', '#ffd100', '#111111'), airbnb: marca(siAirbnb), booking: marca(siBookingdotcom),
  latam: sigla('LA', '#1b0088'), gol: sigla('GOL', '#ff7020'), azul: sigla('Az', '#0033a0'),
  visa: marca(siVisa), mastercard: marca(siMastercard, '#111111', '#f79e1b'), amex: marca(siAmericanexpress), elo: sigla('elo', '#111111'),
  inter: sigla('in', '#ff7a00'), itau: sigla('itaú', '#ec7000'), bradesco: sigla('B', '#cc092f'), santander: sigla('S', '#ec0000'),
  bb: sigla('BB', '#f9dd16', '#003da5'), caixa: sigla('CX', '#005ca9'), c6: sigla('C6', '#242424'),
  vivo: marca(siVivo), claro: sigla('C', '#da291c'), tim: sigla('TIM', '#004691'), wellhub: sigla('W', '#d8385e'), smartfit: sigla('SF', '#ffb612', '#111111'),

  uber: marca(siUber), ubereats: marca(siUbereats), ifood: marca(siIfood), mcdonalds: marca(siMcdonalds, '#da291c', '#ffc72c'),
  burgerking: marca(siBurgerking), kfc: marca(siKfc), starbucks: marca(siStarbucks), shopee: marca(siShopee), aliexpress: marca(siAliexpress),
  zara: marca(siZara), netflix: marca(siNetflix, '#111111', '#e50914'), spotify: marca(siSpotify), youtube: marca(siYoutube),
  hbo: marca(siHbo), crunchyroll: marca(siCrunchyroll), steam: marca(siSteam), playstation: marca(siPlaystation), epicgames: marca(siEpicgames),
  google, apple: marca(siApple), claude: marca(siClaude), anthropic: marca(siAnthropic), instagram: marca(siInstagram),
  tiktok: marca(siTiktok), whatsapp: marca(siWhatsapp), nubank: marca(siNubank), mercadopago: marca(siMercadopago), picpay: marca(siPicpay),
  paypal: marca(siPaypal), wise: marca(siWise),
};

/** Como cada marca costuma aparecer no extrato ou no que a pessoa digita, já sem acentos. */
export const PISTAS_DE_MARCA: [RegExp, keyof typeof MARCAS][] = [
  [/subway/, 'ifood'], [/renner/, 'renner'], [/you ?com|yukon/, 'youcom'], [/riachuelo/, 'riachuelo'], [/rede ?mix/, 'redemix'], [/ata[ck]ad[ao]o/, 'atacadao'],
  // Os nomes compridos antes dos curtos que estão dentro deles.
  [/youtube ?music/, 'youtubemusic'], [/prime ?video|amazon ?prime/, 'primevideo'], [/google ?drive|google ?one/, 'googledrive'], [/google ?play/, 'googleplay'],
  [/gemini/, 'gemini'], [/apple ?tv/, 'appletv'], [/icloud/, 'icloud'], [/kindle/, 'kindle'], [/amazon|amzn/, 'amazon'],
  [/mercado ?livre|mercadolivre/, 'mercadolivre'], [/paramount/, 'paramount'], [/disney/, 'disney'], [/globoplay/, 'globoplay'], [/hbo ?max/, 'max'],
  [/deezer/, 'deezer'], [/twitch/, 'twitch'], [/chat ?gpt|openai/, 'chatgpt'], [/dropbox/, 'dropbox'], [/microsoft|office ?365/, 'microsoft'],
  [/adobe/, 'adobe'], [/canva/, 'canva'], [/notion/, 'notion'], [/figma/, 'figma'], [/github/, 'github'], [/discord/, 'discord'], [/telegram/, 'telegram'],
  [/xbox/, 'xbox'], [/nintendo/, 'nintendo'], [/roblox/, 'roblox'], [/audible/, 'audible'], [/duolingo/, 'duolingo'],
  [/shein/, 'shein'], [/\btemu\b/, 'temu'], [/carrefour/, 'carrefour'], [/\bikea\b/, 'ikea'], [/\bnike\b/, 'nike'], [/adidas/, 'adidas'], [/sephora/, 'sephora'],
  [/boticario/, 'boticario'], [/\bnatura\b/, 'natura'], [/rappi/, 'rappi'], [/^99\b|99 ?\*|99 ?(app|pop|taxi|food)/, 'noventaenove'],
  [/airbnb/, 'airbnb'], [/booking/, 'booking'], [/latam/, 'latam'], [/\bamex\b|american express/, 'amex'], [/banco inter|\binter\b/, 'inter'], [/\bitau\b/, 'itau'],
  [/bradesco/, 'bradesco'], [/santander/, 'santander'], [/banco do brasil/, 'bb'], [/\bcaixa\b/, 'caixa'], [/\bc6\b/, 'c6'],
  [/\bvivo\b/, 'vivo'], [/\bclaro\b/, 'claro'], [/wellhub|gympass/, 'wellhub'], [/smart ?fit/, 'smartfit'],
  [/uber ?\*? ?eats/, 'ubereats'], [/uber/, 'uber'], [/ifood/, 'ifood'], [/mc ?donald|\bmcd\b|arcos dourados/, 'mcdonalds'],
  [/burger ?king|\bbk\b/, 'burgerking'], [/\bkfc\b/, 'kfc'], [/starbucks/, 'starbucks'], [/shopee/, 'shopee'], [/aliexpress/, 'aliexpress'],
  [/\bzara\b/, 'zara'], [/netflix/, 'netflix'], [/spotify/, 'spotify'], [/youtube/, 'youtube'], [/\bhbo\b/, 'hbo'], [/crunchyroll/, 'crunchyroll'],
  [/steam/, 'steam'], [/playstation|\bpsn\b/, 'playstation'], [/epic ?games/, 'epicgames'], [/google/, 'google'], [/apple/, 'apple'],
  [/claude/, 'claude'], [/anthropic/, 'anthropic'], [/instagram/, 'instagram'], [/tiktok/, 'tiktok'], [/whatsapp/, 'whatsapp'],
  [/nubank/, 'nubank'], [/mercado ?pago/, 'mercadopago'], [/picpay/, 'picpay'], [/paypal/, 'paypal'], [/\bwise\b/, 'wise'],
];
