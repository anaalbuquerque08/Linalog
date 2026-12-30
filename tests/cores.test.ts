import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deHex, paraHex } from '../src/components/SeletorCor/cores.ts';

test('a cor vai e volta sem mudar', () => {
  for (const cor of ['#3f5a34', '#c4704f', '#ffffff', '#000000', '#3b4f7a', '#6b4a7c']) assert.equal(paraHex(deHex(cor)!), cor);
});

test('código incompleto não vira cor', () => {
  assert.equal(deHex('#3f5'), undefined);
});
