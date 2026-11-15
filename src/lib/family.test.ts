import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canManage, childrenOf, displayName } from './family.ts';

const lauri = 'lauri.mukkala.fi@gmail.com';
const henna = 'henna.ahlqvist@gmail.com';
const leevi = 'leevi.mukkala@gmail.com';

test('parents manage Leevi, nobody else manages parents', () => {
  assert.equal(canManage(lauri, leevi), true);
  assert.equal(canManage(henna, leevi), true);
  assert.equal(canManage(leevi, leevi), true);
  assert.equal(canManage(leevi, lauri), false);
  assert.equal(canManage(lauri, henna), false);
});

test('children are listed only for guardians', () => {
  assert.deepEqual(childrenOf(lauri), [leevi]);
  assert.deepEqual(childrenOf(leevi), []);
});

test('display names', () => {
  assert.equal(displayName(leevi), 'Leevi');
  assert.equal(displayName('maija.meikalainen@example.com'), 'Maija');
});
