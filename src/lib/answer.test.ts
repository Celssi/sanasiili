import assert from 'node:assert/strict';
import test from 'node:test';
import { answersMatch, normalizeAnswer } from './answer.ts';

test('normalizeAnswer trims, collapses spaces and ignores case', () => {
  assert.equal(normalizeAnswer('  Äiti   TERVE  '), 'äiti terve');
  assert.equal(answersMatch('Cat', '  cat '), true);
  assert.equal(answersMatch('kissa', 'koira'), false);
});
