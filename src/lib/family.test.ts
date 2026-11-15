import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayName, firstName, nameForms } from './family.ts';

test('names come from Google or the email address', () => {
  assert.equal(firstName('Leevi Mukkala', 'leevi.mukkala@gmail.com'), 'Leevi');
  assert.equal(firstName(null, 'lauri.mukkala.fi@gmail.com'), 'Lauri');
  assert.equal(displayName('henna.ahlqvist@gmail.com'), 'Henna');
});

test('Finnish name forms', () => {
  assert.deepEqual(nameForms('Leevi'), {
    name: 'Leevi',
    genitive: 'Leevin',
    allative: 'Leeville',
  });
  assert.equal(nameForms('Daniel').genitive, 'Danielin');
});
