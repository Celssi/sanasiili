import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkParents } from './family.ts';

const kid = 'leevi.mukkala@gmail.com';

test('checkParents cleans and validates parent addresses', () => {
  assert.deepEqual(checkParents([' Lauri.Mukkala.fi@gmail.com ', ''], kid), {
    parents: ['lauri.mukkala.fi@gmail.com'],
  });
  assert.ok('error' in checkParents(['', ''], kid));
  assert.ok('error' in checkParents(['not-an-email'], kid));
  assert.ok('error' in checkParents([kid], kid));
  assert.ok('error' in checkParents(['a@b.fi', 'c@d.fi', 'e@f.fi'], kid));
  assert.deepEqual(checkParents(['a@b.fi', 'A@B.fi'], kid), {
    parents: ['a@b.fi'],
  });
});
