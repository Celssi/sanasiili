import { test } from 'node:test';
import assert from 'node:assert/strict';
import { displayName, firstName, nameForms } from './family.ts';

test('names come from Google or the email address', () => {
  assert.equal(firstName('Child Example', 'child@example.com'), 'Child');
  assert.equal(firstName(null, 'parent.one@example.com'), 'Parent');
  assert.equal(displayName('partner.name@example.com'), 'Partner');
});

test('Finnish name forms', () => {
  assert.deepEqual(nameForms('Leevi'), {
    name: 'Leevi',
    genitive: 'Leevin',
    allative: 'Leeville',
  });
  assert.equal(nameForms('Daniel').genitive, 'Danielin');
});
