import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkParents } from './family.ts';

const kid = 'child@example.com';

test('checkParents cleans and validates parent addresses', () => {
  assert.deepEqual(checkParents([' Parent.One@example.com ', ''], kid), {
    parents: ['parent.one@example.com'],
  });
  assert.ok('error' in checkParents(['', ''], kid));
  assert.ok('error' in checkParents(['not-an-email'], kid));
  assert.ok('error' in checkParents([kid], kid));
  assert.ok('error' in checkParents(['a@b.fi', 'c@d.fi', 'e@f.fi'], kid));
  assert.deepEqual(checkParents(['a@b.fi', 'A@B.fi'], kid), {
    parents: ['a@b.fi'],
  });
});
