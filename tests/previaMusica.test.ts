import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escolherPrevia } from '../src/data/previaMusica.ts';

const achados = [
  { trackName: 'Canção', artistName: 'Outra Banda', previewUrl: 'errada' },
  { trackName: 'Cancao (Ao Vivo)', artistName: 'Banda Um & Convidada', previewUrl: 'certa' },
];

test('prévia: mesma música e mesmo artista, sem ligar para acentos e complementos', () => {
  assert.equal(escolherPrevia(achados, 'Canção - Remastered', 'Banda Um, Convidada'), 'certa');
});

test('prévia: na dúvida, não toca nada', () => {
  assert.equal(escolherPrevia(achados, 'Canção', 'Ninguém'), undefined);
});
