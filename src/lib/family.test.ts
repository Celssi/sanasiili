import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canAddMaterials,
  canManage,
  childrenOf,
  displayName,
  roleOf,
} from './family.ts';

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

test('only parents add materials, for themselves or their child', () => {
  assert.equal(roleOf(lauri), 'parent');
  assert.equal(roleOf(leevi), 'child');
  assert.equal(roleOf('someone@example.com'), 'child');
  assert.equal(canAddMaterials(lauri, leevi), true);
  assert.equal(canAddMaterials(henna, henna), true);
  assert.equal(canAddMaterials(leevi, leevi), false);
  assert.equal(canAddMaterials(lauri, henna), false);
});
