// Logos de marcas (simple-icons, CC0), sempre num quadrado da cor da marca para aparecer em qualquer tema.
import { createElement, type CSSProperties } from 'react';
import {
  siAliexpress, siAnthropic, siApple, siBurgerking, siClaude, siCrunchyroll, siEpicgames, siGoogle, siHbo, siIfood, siInstagram,
  siKfc, siMcdonalds, siMercadopago, siNetflix, siNubank, siPaypal, siPicpay, siPlaystation, siShopee, siSpotify, siStarbucks,
  siSteam, siTiktok, siUber, siUbereats, siWhatsapp, siWise, siYoutube, siZara, type SimpleIcon,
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

export const MARCAS = {
  uber: marca(siUber), ubereats: marca(siUbereats), ifood: marca(siIfood), mcdonalds: marca(siMcdonalds, '#da291c', '#ffc72c'),
  burgerking: marca(siBurgerking), kfc: marca(siKfc), starbucks: marca(siStarbucks), shopee: marca(siShopee), aliexpress: marca(siAliexpress),
  zara: marca(siZara), netflix: marca(siNetflix, '#111111', '#e50914'), spotify: marca(siSpotify), youtube: marca(siYoutube),
  hbo: marca(siHbo), crunchyroll: marca(siCrunchyroll), steam: marca(siSteam), playstation: marca(siPlaystation), epicgames: marca(siEpicgames),
  google: marca(siGoogle), apple: marca(siApple), claude: marca(siClaude), anthropic: marca(siAnthropic), instagram: marca(siInstagram),
  tiktok: marca(siTiktok), whatsapp: marca(siWhatsapp), nubank: marca(siNubank), mercadopago: marca(siMercadopago), picpay: marca(siPicpay),
  paypal: marca(siPaypal), wise: marca(siWise),
};

/** Como cada marca costuma aparecer no extrato ou no que a pessoa digita, já sem acentos. */
export const PISTAS_DE_MARCA: [RegExp, keyof typeof MARCAS][] = [
  [/uber ?\*? ?eats/, 'ubereats'], [/uber/, 'uber'], [/ifood/, 'ifood'], [/mc ?donald|\bmcd\b|arcos dourados/, 'mcdonalds'],
  [/burger ?king|\bbk\b/, 'burgerking'], [/\bkfc\b/, 'kfc'], [/starbucks/, 'starbucks'], [/shopee/, 'shopee'], [/aliexpress/, 'aliexpress'],
  [/\bzara\b/, 'zara'], [/netflix/, 'netflix'], [/spotify/, 'spotify'], [/youtube/, 'youtube'], [/\bhbo\b/, 'hbo'], [/crunchyroll/, 'crunchyroll'],
  [/steam/, 'steam'], [/playstation|\bpsn\b/, 'playstation'], [/epic ?games/, 'epicgames'], [/google/, 'google'], [/apple/, 'apple'],
  [/claude/, 'claude'], [/anthropic/, 'anthropic'], [/instagram/, 'instagram'], [/tiktok/, 'tiktok'], [/whatsapp/, 'whatsapp'],
  [/nubank/, 'nubank'], [/mercado ?pago/, 'mercadopago'], [/picpay/, 'picpay'], [/paypal/, 'paypal'], [/\bwise\b/, 'wise'],
];
